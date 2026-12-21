import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, Badge, ConfirmDelete, dateTime, describeError, Empty, LoadError, Loading, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import type { MembershipApplication } from "@/lib/data";

export const Route = createFileRoute("/admin/applications")({
  component: () => (
    <RequireArea area="applications">
      <Applications />
    </RequireArea>
  ),
});

type Status = "pending" | "accepted" | "rejected";
const TONE = { pending: "gold", accepted: "good", rejected: "bad" } as const;
const TYPE_LABEL: Record<string, string> = { ensa: "ENSA member", student: "Student member", global: "Global member" };
const PAGE = 40;

function Row({ label, value }: { label: string; value: string | number | null }) {
  if (value === null || value === "") return null;
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <dt className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line break-words text-sm">{value}</dd>
    </div>
  );
}

function Applications() {
  const qc = useQueryClient();
  const { user, roles } = useAuth();
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<MembershipApplication | null>(null);
  const [note, setNote] = useState("");

  const list = useQuery({
    queryKey: ["admin", "applications", filter, limit],
    queryFn: async () => {
      let q = supabase.from("membership_applications").select("*", { count: "exact" });
      if (filter !== "all") q = q.eq("status", filter);
      const { data, error, count } = await q.order("created_at", { ascending: false }).order("id").range(0, limit - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: (prev) => prev,
  });

  const decide = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase
        .from("membership_applications")
        .update({ status, admin_note: note.trim() || null, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setOpen(null);
      toast.success("Application updated.");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("membership_applications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setOpen(null);
      toast.success("Application deleted.");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  return (
    <>
      <AdminHeader title="Membership applications" description="Read each application, then accept or reject it. You can change a decision later.">
        <div className="w-44">
          <Select value={filter} onValueChange={(v) => { setFilter(v as Status | "all"); setLimit(PAGE); }}>
            <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">To review</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.rows.length === 0 ? (
        <Empty>No application here.</Empty>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {list.data.rows.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.first_name} {a.last_name}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <Badge tone={TONE[a.status as Status] ?? "neutral"}>{a.status}</Badge>
                    <span>{TYPE_LABEL[a.membership_type] ?? a.membership_type}</span>
                    <span>{a.city}, {a.country}</span>
                    <span>{a.preferred_domain}</span>
                    <span>{dateTime(a.created_at)}</span>
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setOpen(a); setNote(a.admin_note ?? ""); }}>
                  Open<span className="sr-only">: {a.first_name} {a.last_name}</span>
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">Showing {list.data.rows.length} of {list.data.total}.</p>
          {list.data.rows.length < list.data.total && (
            <Button variant="outline" className="mt-3" onClick={() => setLimit((l) => l + PAGE)}>Show more</Button>
          )}
        </>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-sans text-lg normal-case tracking-normal">{open.first_name} {open.last_name}</DialogTitle>
                <DialogDescription>
                  {TYPE_LABEL[open.membership_type] ?? open.membership_type} · received {dateTime(open.created_at)} · currently {open.status}
                </DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-border border-y border-border">
                <Row label="Email" value={open.email} />
                <Row label="Age" value={open.age} />
                <Row label="Lives in" value={`${open.city}, ${open.country}`} />
                <Row label="Institution" value={open.institution} />
                <Row label="Preferred domain" value={open.preferred_domain} />
                <Row label="Skills" value={open.skills} />
                <Row label="Experience" value={open.experience} />
                <Row label="Motivation" value={open.motivation} />
                <Row label="Links" value={open.links} />
                <Row label="Language used" value={open.locale === "fr" ? "French" : "English"} />
              </dl>
              <TextField label="Internal note" multiline rows={2} value={note} onChange={setNote} hint="Only staff can read this." />
              <DialogFooter className="flex-wrap gap-2">
                {roles.includes("super_admin") && <ConfirmDelete what={`${open.first_name} ${open.last_name}`} onConfirm={() => remove.mutate(open.id)} />}
                <Button variant="ghost" disabled={decide.isPending} onClick={() => decide.mutate({ id: open.id, status: "pending" })}>Back to review</Button>
                <Button variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: open.id, status: "rejected" })}>Reject</Button>
                <Button disabled={decide.isPending} onClick={() => decide.mutate({ id: open.id, status: "accepted" })}>Accept</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
