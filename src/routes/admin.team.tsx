import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, ConfirmDelete, describeError, Empty, LoadError, Loading, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_ERRORS, MIN_PASSWORD, type AccountResult } from "@/lib/accounts";
import { createAccount, deleteAccount, updateAccount } from "@/lib/accounts.functions";
import { useAuth } from "@/lib/auth";
import { ALL_ROLES, type ActiveRole, type AppRole } from "@/lib/permissions";

export const Route = createFileRoute("/admin/team")({
  component: () => (
    <RequireArea area="team">
      <Team />
    </RequireArea>
  ),
});

const ROLE_INFO: Record<ActiveRole, { label: string; body: string }> = {
  super_admin: { label: "President", body: "Everything, including accounts and settings." },
  theatre_manager: { label: "Theatre manager", body: "Theatre publications, photographs and events." },
  music_manager: { label: "Music manager", body: "Music publications and events." },
  events_manager: { label: "Events manager", body: "All events and announcements." },
  media_editor: { label: "Media editor", body: "All publications and community submissions." },
  application_manager: { label: "Application manager", body: "Membership applications." },
  technical_maintainer: { label: "Technical maintainer", body: "System health figures only. No content or personal data." },
};

type Person = { id: string; email: string | null; full_name: string | null; roles: AppRole[] };

/** Adds an account, or changes the name, email and password of an existing one. */
function AccountDialog({ account, trigger }: { account?: Person; trigger: ReactNode }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const create = useServerFn(createAccount);
  const update = useServerFn(updateAccount);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<ActiveRole[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const onOpenChange = (next: boolean) => {
    if (next) {
      setFullName(account?.full_name ?? "");
      setEmail(account?.email ?? "");
      setPassword("");
      setRoles([]);
      setProblem(null);
    }
    setOpen(next);
  };

  const save = useMutation({
    mutationFn: (): Promise<AccountResult> => {
      const base = { email: email.trim(), fullName: fullName.trim() };
      return account
        ? update({ data: { id: account.id, ...base, ...(password ? { password } : {}) } })
        : create({ data: { ...base, password, roles } });
    },
    onSuccess: async (res) => {
      if (!res.ok) {
        setProblem(ACCOUNT_ERRORS[res.reason]);
        return;
      }
      toast.success(account ? "Account updated." : "Account added.");
      setOpen(false);
      if (account && account.id === user?.id) await supabase.auth.refreshSession();
      await qc.invalidateQueries({ queryKey: ["admin", "team"] });
    },
    onError: () => setProblem(ACCOUNT_ERRORS.failed),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem("Enter a valid email address.");
      return;
    }
    if ((!account || password !== "") && password.length < MIN_PASSWORD) {
      setProblem(`The password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setProblem(null);
    save.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-sans text-base normal-case tracking-normal">{account ? "Edit account" : "Add an account"}</DialogTitle>
          <DialogDescription>
            {account
              ? "Change the name, the sign-in email or the password of this account."
              : "The person signs in with this email and password. Give them the password yourself."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-4">
          <TextField label="Name" value={fullName} onChange={setFullName} />
          <TextField label="Sign-in email" type="email" value={email} onChange={setEmail} required />
          <TextField
            label={account ? "New password" : "Password"}
            type="password"
            value={password}
            onChange={setPassword}
            required={!account}
            hint={account ? `Leave empty to keep the current password. At least ${MIN_PASSWORD} characters.` : `At least ${MIN_PASSWORD} characters.`}
          />
          {!account && (
            <fieldset>
              <legend className="mb-2 text-xs font-medium uppercase tracking-[0.14em]">What this account may manage</legend>
              <ul className="grid gap-3 sm:grid-cols-2">
                {ALL_ROLES.map((role) => {
                  const id = `new-${role}`;
                  return (
                    <li key={role} className="flex items-start gap-3">
                      <Checkbox
                        id={id}
                        checked={roles.includes(role)}
                        onCheckedChange={(v) => setRoles((prev) => (v === true ? [...prev, role] : prev.filter((r) => r !== role)))}
                        className="mt-0.5"
                      />
                      <label htmlFor={id} className="text-sm">
                        {ROLE_INFO[role].label}
                        <span className="block text-xs text-muted-foreground">{ROLE_INFO[role].body}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}
          {problem && (
            <p role="alert" className="border border-ember/50 bg-ember/10 px-4 py-3 text-sm">
              {problem}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : account ? "Save changes" : "Add account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Team() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const removeAccount = useServerFn(deleteAccount);
  const [search, setSearch] = useState("");
  const term = search.trim();

  const list = useQuery({
    queryKey: ["admin", "team", term],
    queryFn: async (): Promise<Person[]> => {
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
      toast.success("Permissions updated.");
      await qc.invalidateQueries({ queryKey: ["admin", "team"] });
      await qc.invalidateQueries({ queryKey: ["my-roles"] });
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeAccount({ data: { id } }),
    onSuccess: async (res) => {
      if (res.ok) toast.success("Account deleted.");
      else toast.error(ACCOUNT_ERRORS[res.reason]);
      await qc.invalidateQueries({ queryKey: ["admin", "team"] });
    },
    onError: () => toast.error(ACCOUNT_ERRORS.failed),
  });

  return (
    <>
      <AdminHeader
        title="Access Management"
        description="Add an account for each bureau member, then tick exactly what it may manage. An account with nothing ticked cannot open the dashboard."
      >
        <AccountDialog
          trigger={
            <Button>
              <Plus aria-hidden="true" />
              Add account
            </Button>
          }
        />
      </AdminHeader>
      <div className="mt-6 max-w-sm">
        <label htmlFor="team-search" className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em]">Find by email</label>
        <Input id="team-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="name@example.com" />
      </div>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.length === 0 ? (
        <Empty>No account matches.</Empty>
      ) : (
        <ul className="mt-6 space-y-4">
          {list.data.map((p) => {
            const self = p.id === user?.id;
            return (
              <li key={p.id} className="border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.email ?? "No email"}{self && <span className="text-muted-foreground"> (you)</span>}</p>
                    {p.full_name && <p className="truncate text-sm text-muted-foreground">{p.full_name}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    <AccountDialog
                      account={p}
                      trigger={
                        <Button size="sm" variant="ghost">
                          <Pencil aria-hidden="true" />
                          Edit
                          <span className="sr-only">: {p.email}</span>
                        </Button>
                      }
                    />
                    {!self && <ConfirmDelete what={p.email ?? "this account"} onConfirm={() => remove.mutate(p.id)} />}
                  </div>
                </div>
                <fieldset className="mt-4">
                  <legend className="sr-only">Permissions of {p.email}</legend>
                  <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {ALL_ROLES.map((role) => {
                      const id = `${p.id}-${role}`;
                      const on = p.roles.includes(role);
                      const locked = self && role === "super_admin";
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
                            <span className="block text-xs text-muted-foreground">{locked ? "You can't remove your own president access." : ROLE_INFO[role].body}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
