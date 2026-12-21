import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, dateTime, LoadError, Loading } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/system")({
  component: () => (
    <RequireArea area="system">
      <System />
    </RequireArea>
  ),
});

const LABELS: Record<string, string> = {
  products: "Products",
  orders: "Orders",
  publications: "Publications",
  events: "Events",
  event_registrations: "Event registrations",
  membership_applications: "Membership applications",
  submissions: "Community submissions",
  accounts: "Accounts",
  staff: "People with a role",
};

function System() {
  const stats = useQuery({
    queryKey: ["admin", "system"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_system_stats");
      if (error) throw error;
      return (data ?? {}) as Record<string, unknown>;
    },
  });

  const bytes = typeof stats.data?.["database_bytes"] === "number" ? stats.data["database_bytes"] : null;
  const checkedAt = typeof stats.data?.["checked_at"] === "string" ? stats.data["checked_at"] : null;

  return (
    <>
      <AdminHeader title="System" description="How much the site holds, as numbers only. This page never shows content, orders or personal details.">
        <Button variant="outline" onClick={() => void stats.refetch()} disabled={stats.isFetching}>
          {stats.isFetching ? "Checking…" : "Check again"}
        </Button>
      </AdminHeader>
      {stats.isPending ? <Loading /> : stats.isError ? <LoadError retry={() => void stats.refetch()} /> : (
        <>
          <dl className="mt-8 grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(LABELS).map(([key, label]) => (
              <div key={key} className="bg-background p-6">
                <dd className="font-display text-3xl">{String(stats.data[key] ?? "—")}</dd>
                <dt className="mt-2 text-sm text-muted-foreground">{label}</dt>
              </div>
            ))}
            <div className="bg-background p-6">
              <dd className="font-display text-3xl">{bytes === null ? "—" : `${(bytes / 1024 / 1024).toFixed(1)} MB`}</dd>
              <dt className="mt-2 text-sm text-muted-foreground">Database size</dt>
            </div>
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">Database reachable. Last checked {dateTime(checkedAt)}.</p>
        </>
      )}
    </>
  );
}
