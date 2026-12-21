import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Field, FormError } from "@/components/site/form";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [...seo("Reset password", "Choose a new password."), { name: "robots", content: "noindex" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const { t } = useI18n();
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setState("ready");
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      setState((prev) => (prev !== "checking" ? prev : s.session && isRecovery ? "ready" : s.session ? "ready" : "invalid"));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFailed(false);
    if (password.length < 8) {
      setTooShort(true);
      return;
    }
    setTooShort(false);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setFailed(true);
    else setState("done");
  };

  return (
    <Container className="flex min-h-[70svh] items-center justify-center py-16">
      <div className="w-full max-w-md bg-card p-7 sm:p-10">
        <h1 className="text-3xl uppercase">{t.auth.resetTitle}</h1>
        {state === "checking" && <p className="mt-6 text-sm text-muted-foreground">{t.common.loading}</p>}
        {state === "invalid" && (
          <>
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{t.auth.resetInvalid}</p>
            <Button asChild variant="outline" className="mt-6"><Link to="/auth">{t.auth.backToSignIn}</Link></Button>
          </>
        )}
        {state === "done" && (
          <>
            <p role="status" className="mt-6 text-sm">{t.auth.passwordUpdated}</p>
            <Button asChild className="mt-6"><Link to="/admin">{t.nav.dashboard}</Link></Button>
          </>
        )}
        {state === "ready" && (
          <form noValidate onSubmit={(e) => void onSubmit(e)} className="mt-6 space-y-5">
            <Field label={t.auth.newPassword} error={tooShort ? "password" : undefined}>
              {(p) => <Input {...p} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
            </Field>
            {failed && <FormError>{t.errors.generic}</FormError>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? t.common.saving : t.auth.updatePassword}
            </Button>
          </form>
        )}
      </div>
    </Container>
  );
}
