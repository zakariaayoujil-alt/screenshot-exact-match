import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { check, compact, Field, FormError, type FieldErrors } from "@/components/site/form";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [...seo("Staff sign in", "Sign in for the Teatro Del Alma bureau and managers."), { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});

type Fields = "email" | "password";

function AuthPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/admin" });
  }, [loading, user, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    const found = compact<Fields>({
      email: check.email(email),
      password: password === "" ? "required" : undefined,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setFormError(t.auth.invalid);
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setFormError(null);
    setNotice(null);
    const problem = check.email(email);
    if (problem) {
      setErrors({ email: problem });
      setFormError(t.auth.enterEmailFirst);
      return;
    }
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setNotice(t.auth.resetSent);
  };

  return (
    <div className="bg-cover bg-center" style={{ backgroundImage: `url(${media.darkTexture})` }}>
      <Container className="flex min-h-[80svh] items-center justify-center py-16">
        <div className="w-full max-w-md bg-background/90 p-7 sm:p-10">
          <h1 className="text-3xl uppercase">{t.auth.title}</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t.auth.intro}</p>

          <form noValidate onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-5">
            <Field label={t.auth.email} error={errors.email}>
              {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <Field label={t.auth.password} error={errors.password}>
              {(p) => (
                <Input
                  {...p}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </Field>
            {formError && <FormError>{formError}</FormError>}
            {notice && (
              <p role="status" className="border border-gold/50 bg-gold/10 px-4 py-3 text-sm">
                {notice}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? t.auth.signingIn : t.auth.signIn}
            </Button>
          </form>

          <button type="button" onClick={() => void forgot()} className="mt-6 min-h-9 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {t.auth.forgot}
          </button>
        </div>
      </Container>
    </div>
  );
}
