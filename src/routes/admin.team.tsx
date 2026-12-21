import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, describeError, Empty, LoadError, Loading } from "@/components/admin/ui";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ALL_ROLES, type AppRole } from "@/lib/permissions";

export const Route = createFileRoute("/admin/team")({
  component: () => (
    <RequireArea area="team">
      <Team />
    </RequireArea>
  ),
});

const ROLE_INFO: Record<AppRole, { label: string; body: string }> = {
  super_admin: { label: "President", body: "Everything, including roles and settings." },
  theatre_manager: { label: "Theatre manager", body: "Theatre publications and events." },
  music_manager: { label: "Music manager", body: "Music publications and events." },
  store_manager: { label: "Store manager", body: "Products, stock and orders." },
  media_editor: { label: "Media editor", body: "All publications and community submissions." },
  application_manager: { label: "Application manager", body: "Membership applications." },
  technical_maintainer: { label: "Technical maintainer", body: "System health figures only. No content, orders or personal data." },
};

function Team() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const term = search.trim();

  const list = useQuery({
    queryKey: ["admin", "team", term],
    queryFn: async () => {
      let q = supabase.from("profiles").select("id, email, full_name, created_at");
      if (term) q = q.ilike("email", `%${term.replace(/[%_\\]/g, "\\$&")}%`);
      const people = await q.order("created_at", { ascending: false }).order("id").limit(50);
      if (people.error) throw people.error;
      const ids = people.data.map((p) => p.id);
      const roles = ids.length ? await supabase.from("user_roles").select("user_id, role").in("user_id", ids) : { data: [], error: null };
      if (roles.error) throw roles.error;
      return people.data.map((p) => ({ ...p, roles: (roles.data ?? []).filter((r) => r.user_id === p.id).map((r) => r.role) }));
    },
    placeholderData: (prev) => prev,
  });

  const toggle = useMutation({
    mutationFn: async ({ userId, role, on }: { userId: string; role: AppRole; on: boolean }) => {
      const res = on
        ? await supabase.from("user_roles").insert({ user_id: userId, role })
        : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (res.error) throw res.error;
    },
    onSuccess: async () => {
      toast.success("Roles updated.");
      await qc.invalidateQueries({ queryKey: ["admin", "team"] });
      await qc.invalidateQueries({ queryKey: ["my-roles"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  return (
    <>
      <AdminHeader
        title="Team & roles"
        description="To add a manager: ask them to create an account on the staff sign-in page, then find them here and tick their role. People without a role cannot open the dashboard."
      />
      <div className="mt-6 max-w-sm">
        <label htmlFor="team-search" className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em]">Find by email</label>
        <Input id="team-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="name@example.com" />
      </div>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.length === 0 ? (
        <Empty>No account matches.</Empty>
      ) : (
        <ul className="mt-6 space-y-4">
          {list.data.map((p) => (
            <li key={p.id} className="border border-border bg-card p-5">
              <p className="truncate font-medium">{p.email ?? "No email"}{p.id === user?.id && <span className="text-muted-foreground"> (you)</span>}</p>
              {p.full_name && <p className="text-sm text-muted-foreground">{p.full_name}</p>}
              <fieldset className="mt-4">
                <legend className="sr-only">Roles of {p.email}</legend>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {ALL_ROLES.map((role) => {
                    const id = `${p.id}-${role}`;
                    const on = p.roles.includes(role);
                    const locked = p.id === user?.id && role === "super_admin";
                    return (
                      <li key={role} className="flex items-start gap-3">
                        <Checkbox
                          id={id}
                          checked={on}
                          disabled={locked || toggle.isPending}
                          onCheckedChange={(v) => toggle.mutate({ userId: p.id, role, on: v === true })}
                          className="mt-0.5"
                        />
                        <label htmlFor={id} className="text-sm">
                          {ROLE_INFO[role].label}
                          <span className="block text-xs text-muted-foreground">{locked ? "You can't remove your own president role." : ROLE_INFO[role].body}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
