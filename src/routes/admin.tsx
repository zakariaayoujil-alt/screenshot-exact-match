import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

import { Loading } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { allowedAreas, type AdminArea } from "@/lib/permissions";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Dashboard | Theatro Del Alma" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const AREAS = [
  { area: "orders", to: "/admin/orders", label: "Orders" },
  { area: "products", to: "/admin/products", label: "Products" },
  { area: "publications", to: "/admin/publications", label: "Publications" },
  { area: "events", to: "/admin/events", label: "Events" },
  { area: "applications", to: "/admin/applications", label: "Applications" },
  { area: "submissions", to: "/admin/submissions", label: "Submissions" },
  { area: "team", to: "/admin/team", label: "Team & roles" },
  { area: "settings", to: "/admin/settings", label: "Settings" },
  { area: "system", to: "/admin/system", label: "System" },
] as const satisfies readonly { area: AdminArea; to: string; label: string }[];

const ROLE_LABELS: Record<string, string> = {
  super_admin: "President",
  theatre_manager: "Theatre manager",
  music_manager: "Music manager",
  store_manager: "Store manager",
  media_editor: "Media editor",
  application_manager: "Application manager",
  technical_maintainer: "Technical maintainer",
};

function Gate({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl uppercase">{title}</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {children && <div className="mt-8">{children}</div>}
    </div>
  );
}

/**
 * The dashboard only renders its pages once the person is signed in and holds a role.
 * This decides what is shown; every read and write is checked again by the database.
 */
function AdminLayout() {
  const { user, loading, roles, signOut } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-5 py-24">
        <Loading />
      </div>
    );
  }
  if (!user) {
    return (
      <Gate title="Staff only" body="Sign in with your staff account to open the dashboard.">
        <Button asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </Gate>
    );
  }
  const areas = allowedAreas(roles);
  if (areas.length === 0) {
    return (
      <Gate
        title="No role yet"
        body={`You are signed in as ${user.email ?? "this account"}, but no role has been given to it. Ask the president to add your role under Team & roles.`}
      >
        <Button variant="outline" onClick={() => void signOut()}>
          Sign out
        </Button>
      </Gate>
    );
  }

  const links = AREAS.filter((a) => areas.includes(a.area));
  const linkClass =
    "flex min-h-11 items-center whitespace-nowrap px-3 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground";

  return (
    <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:px-10 lg:py-12">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow text-gold">Dashboard</p>
        <p className="mt-2 truncate text-sm">{user.email}</p>
        <p className="mt-1 text-xs text-muted-foreground">{roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")}</p>
        <nav aria-label="Dashboard" className="-mx-5 mt-6 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            <li>
              <Link to="/admin" activeOptions={{ exact: true }} className={linkClass}>
                Overview
              </Link>
            </li>
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0 pb-16">
        <Outlet />
      </div>
    </div>
  );
}
