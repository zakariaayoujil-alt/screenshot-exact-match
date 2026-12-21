import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth";
import type { AdminArea } from "@/lib/permissions";

/** Keeps a dashboard page closed to roles that don't manage it. The database refuses them too. */
export function RequireArea({ area, children }: { area: AdminArea; children: ReactNode }) {
  const { can } = useAuth();
  if (!can(area)) {
    return (
      <div role="alert" className="border border-ember/50 bg-ember/10 p-6 text-sm">
        Your role doesn't include this part of the dashboard.
      </div>
    );
  }
  return <>{children}</>;
}
