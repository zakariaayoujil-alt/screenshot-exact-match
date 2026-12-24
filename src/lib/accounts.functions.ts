import { createServerFn } from "@tanstack/react-start";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountChangeInput, accountIdInput, canDeleteAccount, newAccountInput, type AccountResult } from "./accounts";

/** Only the president manages accounts; checked with the caller's own session, never the admin client. */
async function assertPresident(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "super_admin").limit(1);
  if (error || data.length === 0) throw new Error("Forbidden");
}

const taken = (message: string | undefined) => /already|registered|exists|duplicate/i.test(message ?? "");

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => newAccountInput.parse(d))
  .handler(async ({ data, context }): Promise<AccountResult> => {
    await assertPresident(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const created = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: data.fullName ? { full_name: data.fullName } : {},
    });
    if (created.error || !created.data.user) {
      if (taken(created.error?.message)) return { ok: false, reason: "emailTaken" };
      console.error("createAccount failed", created.error?.message);
      return { ok: false, reason: "failed" };
    }
    const id = created.data.user.id;
    if (data.roles.length > 0) {
      const roles = await supabaseAdmin.from("user_roles").insert(data.roles.map((role) => ({ user_id: id, role })));
      if (roles.error) {
        console.error("createAccount roles failed", roles.error.message);
        await supabaseAdmin.auth.admin.deleteUser(id);
        return { ok: false, reason: "failed" };
      }
    }
    return { ok: true };
  });

export const updateAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => accountChangeInput.parse(d))
  .handler(async ({ data, context }): Promise<AccountResult> => {
    await assertPresident(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const updated = await supabaseAdmin.auth.admin.updateUserById(data.id, {
      email: data.email,
      email_confirm: true,
      ...(data.password ? { password: data.password } : {}),
    });
    if (updated.error) {
      if (taken(updated.error.message)) return { ok: false, reason: "emailTaken" };
      console.error("updateAccount failed", updated.error.message);
      return { ok: false, reason: "failed" };
    }
    const profile = await supabaseAdmin.from("profiles").update({ email: data.email, full_name: data.fullName || null }).eq("id", data.id);
    if (profile.error) {
      console.error("updateAccount profile failed", profile.error.message);
      return { ok: false, reason: "failed" };
    }
    return { ok: true };
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => accountIdInput.parse(d))
  .handler(async ({ data, context }): Promise<AccountResult> => {
    await assertPresident(context.supabase, context.userId);
    if (!canDeleteAccount(context.userId, data.id)) return { ok: false, reason: "self" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const removed = await supabaseAdmin.auth.admin.deleteUser(data.id);
    if (removed.error) {
      console.error("deleteAccount failed", removed.error.message);
      return { ok: false, reason: "failed" };
    }
    return { ok: true };
  });
