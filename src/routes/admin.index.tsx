import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AdminHeader } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin/")({ component: Overview });

type CountTable = "orders" | "membership_applications" | "submissions" | "publications" | "events" | "products";

async function countWhere(table: CountTable, column: string, value: string | boolean): Promise<number> {
  const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq(column, value);
  if (error) throw error;
  return count ?? 0;
}

type TileTo = "/admin/orders" | "/admin/applications" | "/admin/submissions" | "/admin/publications" | "/admin/events" | "/admin/products";

function Tile({ to, label, queryKey, load }: { to: TileTo; label: string; queryKey: string; load: () => Promise<number> }) {
  const { data, isPending, isError } = useQuery({ queryKey: ["admin", "count", queryKey], queryFn: load });
  return (
    <Link to={to} className="group block border border-border bg-card p-6 transition-colors hover:border-gold/60">
      <p className="font-display text-4xl">{isPending ? "…" : isError ? "—" : data}</p>
      <p className="mt-3 text-sm text-muted-foreground group-hover:text-foreground">{label}</p>
    </Link>
  );
}

function Overview() {
  const { can } = useAuth();
  return (
    <>
      <AdminHeader title="Overview" description="What is waiting for you right now." />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {can("orders") && <Tile to="/admin/orders" label="Orders to confirm" queryKey="orders-pending" load={() => countWhere("orders", "status", "pending")} />}
        {can("applications") && (
          <Tile to="/admin/applications" label="Membership applications to review" queryKey="applications-pending" load={() => countWhere("membership_applications", "status", "pending")} />
        )}
        {can("submissions") && <Tile to="/admin/submissions" label="Submissions to review" queryKey="submissions-pending" load={() => countWhere("submissions", "status", "pending")} />}
        {can("publications") && <Tile to="/admin/publications" label="Publication drafts" queryKey="publications-draft" load={() => countWhere("publications", "status", "draft")} />}
        {can("events") && <Tile to="/admin/events" label="Upcoming events" queryKey="events-upcoming" load={() => countWhere("events", "status", "upcoming")} />}
        {can("products") && <Tile to="/admin/products" label="Products on sale" queryKey="products-published" load={() => countWhere("products", "is_published", true)} />}
      </div>
      {can("system") && !can("orders") && !can("publications") && (
        <p className="mt-8 text-sm text-muted-foreground">
          Your role covers the technical side only. Open <Link to="/admin/system" className="text-gold underline underline-offset-4">System</Link> for the site's health figures.
        </p>
      )}
    </>
  );
}
