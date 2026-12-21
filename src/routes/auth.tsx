import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

import { check, compact, Field, FormError, type FieldErrors } from "@/components/site/form";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [...seo("Staff sign in", "Sign in for the Theatro Del Alma bureau and managers."), { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});

type Fields = "email" | "password";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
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
      password: password === "" ? "required" : mode === "signUp" && password.length < 8 ? "password" : undefined,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      if (mode === "signIn") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setFormError(t.auth.invalid);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) setFormError(error.message);
        else if (!data.session) setNotice(t.auth.checkEmail);
      }
    } finally {
      setBusy(false);
    }
  };

  const oauth = async (provider: "google" | "lovable") => {
    setFormError(null);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) setFormError(t.errors.generic);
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

          <div className="mt-8 grid gap-3">
            <Button
              type="button"
              onClick={() => void oauth("google")}
              className="h-11 gap-2.5 border border-(--google-border) bg-(--google-surface) px-3 text-sm font-medium normal-case tracking-normal text-(--google-text) hover:bg-(--google-surface)/80"
            >
              <GoogleLogo />
              {t.auth.google}
            </Button>
            <Button type="button" variant="outline" onClick={() => void oauth("lovable")} className="h-11 gap-2.5 px-3 text-sm normal-case tracking-normal">
              <LovableMark className="size-[18px]!" />
              {t.auth.lovable}
            </Button>
          </div>

          <p className="my-7 flex items-center gap-4 text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            {t.auth.or}
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </p>

          <form noValidate onSubmit={(e) => void onSubmit(e)} className="space-y-5">
            <Field label={t.auth.email} error={errors.email}>
              {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <Field label={t.auth.password} error={errors.password}>
              {(p) => (
                <Input
                  {...p}
                  type="password"
                  autoComplete={mode === "signIn" ? "current-password" : "new-password"}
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
              {busy ? t.auth.signingIn : mode === "signIn" ? t.auth.signIn : t.auth.signUp}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-start gap-1">
            <button type="button" onClick={() => { setMode((m) => (m === "signIn" ? "signUp" : "signIn")); setFormError(null); setNotice(null); }} className="min-h-9 text-sm text-gold underline-offset-4 hover:underline">
              {mode === "signIn" ? t.auth.toSignUp : t.auth.toSignIn}
            </button>
            {mode === "signIn" && (
              <button type="button" onClick={() => void forgot()} className="min-h-9 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {t.auth.forgot}
              </button>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
