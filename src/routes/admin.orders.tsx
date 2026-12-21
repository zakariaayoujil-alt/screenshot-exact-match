import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, Badge, ConfirmDelete, dateTime, describeError, Empty, LoadError, Loading } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/permissions";

export const Route = createFileRoute("/admin/orders")({
  component: () => (
    <RequireArea area="orders">
      <Orders />
    </RequireArea>
  ),
});

const PAGE = 30;
const TONE = { pending: "gold", confirmed: "good", shipped: "good", delivered: "neutral", cancelled: "bad" } as const;

function Orders() {
  const qc = useQueryClient();
  const { roles } = useAuth();
  const [limit, setLimit] = useState(PAGE);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  const list = useQuery({
    queryKey: ["admin", "orders", filter, limit],
    queryFn: async () => {
      let q = supabase.from("orders").select("*, order_items(*)", { count: "exact" });
      if (filter !== "all") q = q.eq("status", filter);
      const { data, error, count } = await q.order("created_at", { ascending: false }).order("id").range(0, limit - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: (prev) => prev,
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Order updated.");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Order deleted.");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  return (
    <>
      <AdminHeader title="Orders" description="Cash on delivery orders. Call the customer to confirm, then move the order along.">
        <div className="w-44">
          <Select value={filter} onValueChange={(v) => { setFilter(v as OrderStatus | "all"); setLimit(PAGE); }}>
            <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All orders</SelectItem>
              {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.rows.length === 0 ? (
        <Empty>No order here yet.</Empty>
      ) : (
        <>
          <ul className="mt-6 space-y-4">
            {list.data.rows.map((o) => (
              <li key={o.id} className="border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-3">
                      <span className="font-display text-lg tracking-[0.08em]">{o.order_number}</span>
                      <Badge tone={TONE[o.status as OrderStatus] ?? "neutral"}>{o.status}</Badge>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{dateTime(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-40">
                      <Select value={o.status} onValueChange={(v) => setStatus.mutate({ id: o.id, status: v as OrderStatus })}>
                        <SelectTrigger aria-label={`Status of ${o.order_number}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    {roles.includes("super_admin") && <ConfirmDelete what={o.order_number} onConfirm={() => remove.mutate(o.id)} />}
                  </div>
                </div>
                <div className="mt-5 grid gap-6 text-sm md:grid-cols-2">
                  <div>
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="mt-1"><a href={`tel:${o.phone}`} className="text-gold underline underline-offset-4">{o.phone}</a></p>
                    {o.email && <p className="mt-1 break-all text-muted-foreground">{o.email}</p>}
                    <p className="mt-2 text-muted-foreground">{o.address}, {o.city}</p>
                    {o.notes && <p className="mt-2 border-l-2 border-border pl-3 text-muted-foreground">{o.notes}</p>}
                  </div>
                  <div>
                    <ul className="divide-y divide-border">
                      {o.order_items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-4 py-2">
                          <span>{i.product_name} <span className="text-muted-foreground">{[i.color, i.size, `× ${i.quantity}`].filter(Boolean).join(" · ")}</span></span>
                          <span>{i.unit_price_mad * i.quantity} DH</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 flex justify-between gap-4 text-muted-foreground">
                      <span>Delivery</span>
                      <span>{o.delivery_fee_mad === null ? "To confirm by phone" : `${o.delivery_fee_mad} DH`}</span>
                    </p>
                    <p className="mt-2 flex justify-between gap-4 border-t border-border pt-2 font-medium">
                      <span>Total to collect</span>
                      <span>{o.total_mad} DH</span>
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">Showing {list.data.rows.length} of {list.data.total}.</p>
          {list.data.rows.length < list.data.total && (
            <Button variant="outline" className="mt-3" onClick={() => setLimit((l) => l + PAGE)} disabled={list.isFetching}>
              {list.isFetching ? "Loading…" : "Show more"}
            </Button>
          )}
        </>
      )}
    </>
  );
}
