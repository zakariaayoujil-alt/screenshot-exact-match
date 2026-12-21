import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";

import { check, compact, Field, FormError, type ErrorCode, type FieldErrors } from "@/components/site/form";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { media } from "@/lib/assets";
import { useI18n } from "@/lib/i18n";
import { ARTISTIC_DOMAINS, MEMBERSHIP_TYPES, type ArtisticDomain, type MembershipType } from "@/lib/permissions";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: seo("Join", "Apply to join Theatro Del Alma as an ENSA member, a student member or a global member."),
  }),
  component: Join,
});

type Fields =
  | "firstName" | "lastName" | "email" | "country" | "city" | "institution" | "age"
  | "skills" | "experience" | "domain" | "motivation" | "links";
const EMPTY: Record<Fields, string> = {
  firstName: "", lastName: "", email: "", country: "", city: "", institution: "", age: "",
  skills: "", experience: "", domain: "", motivation: "", links: "",
};

function checkAge(v: string): ErrorCode | undefined {
  if (v.trim() === "") return "required";
  const n = Number(v);
  return Number.isInteger(n) && n >= 13 && n <= 110 ? undefined : "age";
}

function Join() {
  const { t, locale } = useI18n();
  const [type, setType] = useState<MembershipType>("ensa");
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const set = (k: Fields) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const apply = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("membership_applications").insert({
        membership_type: type,
        first_name: values.firstName.trim(),
        last_name: values.lastName.trim(),
        email: values.email.trim(),
        country: values.country.trim(),
        city: values.city.trim(),
        institution: values.institution.trim() || null,
        age: Number(values.age),
        skills: values.skills.trim(),
        experience: values.experience.trim() || null,
        preferred_domain: values.domain as ArtisticDomain,
        motivation: values.motivation.trim(),
        links: values.links.trim() || null,
        locale,
      });
      if (error) throw error;
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = compact<Fields>({
      firstName: check.text(values.firstName, 1, 80),
      lastName: check.text(values.lastName, 1, 80),
      email: check.email(values.email),
      country: check.text(values.country, 2, 80),
      city: check.text(values.city, 1, 80),
      institution: check.text(values.institution, 0, 160, false),
      age: checkAge(values.age),
      skills: check.text(values.skills, 2, 600),
      experience: check.text(values.experience, 0, 1500, false),
      domain: values.domain ? undefined : "required",
      motivation: check.text(values.motivation, 20, 2000),
      links: check.text(values.links, 0, 500, false),
    });
    setErrors(found);
    if (Object.keys(found).length === 0) apply.mutate();
    else document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  };

  return (
    <div className="bg-cover bg-top bg-no-repeat" style={{ backgroundImage: `url(${media.darkTexture})` }}>
      <Container className="grid gap-12 py-16 lg:grid-cols-[4fr_6fr] lg:gap-24 lg:py-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow text-gold">{t.join.eyebrow}</p>
          <h1 className="mt-5 text-4xl leading-[1.08] uppercase sm:text-5xl lg:text-6xl">{t.join.title}</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">{t.join.intro}</p>
        </div>

        {apply.isSuccess ? (
          <div role="status" className="self-start border border-gold/50 bg-card p-8 lg:p-12">
            <h2 className="text-3xl uppercase">{t.join.doneTitle}</h2>
            <p className="mt-5 text-base leading-relaxed text-foreground/85">{t.join.doneBody}</p>
            <Button
              variant="outline"
              className="mt-8"
              onClick={() => {
                setValues(EMPTY);
                apply.reset();
              }}
            >
              {t.join.another}
            </Button>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="space-y-7 bg-background/80 p-6 sm:p-10">
            <fieldset>
              <legend className="mb-3 text-xs font-medium uppercase tracking-[0.16em]">{t.join.type}</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {MEMBERSHIP_TYPES.map((m) => (
                  <label
                    key={m}
                    className={cn(
                      "cursor-pointer border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-gold",
                      type === m ? "border-gold bg-gold/10" : "border-border hover:border-foreground/50",
                    )}
                  >
                    <input type="radio" name="membership" value={m} checked={type === m} onChange={() => setType(m)} className="sr-only" />
                    <span className="block font-display text-base tracking-[0.06em]">{t.join.types[m].title}</span>
                    <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">{t.join.types[m].body}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label={t.join.firstName} error={errors.firstName}>
                {(p) => <Input {...p} autoComplete="given-name" value={values.firstName} onChange={set("firstName")} />}
              </Field>
              <Field label={t.join.lastName} error={errors.lastName}>
                {(p) => <Input {...p} autoComplete="family-name" value={values.lastName} onChange={set("lastName")} />}
              </Field>
            </div>
            <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
              <Field label={t.join.email} error={errors.email}>
                {(p) => <Input {...p} type="email" autoComplete="email" value={values.email} onChange={set("email")} />}
              </Field>
              <Field label={t.join.age} error={errors.age}>
                {(p) => <Input {...p} type="number" inputMode="numeric" min={13} max={110} value={values.age} onChange={set("age")} />}
              </Field>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label={t.join.country} error={errors.country}>
                {(p) => <Input {...p} autoComplete="country-name" value={values.country} onChange={set("country")} />}
              </Field>
              <Field label={t.join.city} error={errors.city}>
                {(p) => <Input {...p} autoComplete="address-level2" value={values.city} onChange={set("city")} />}
              </Field>
            </div>
            <Field label={t.join.institution} error={errors.institution} optional>
              {(p) => <Input {...p} autoComplete="organization" value={values.institution} onChange={set("institution")} />}
            </Field>
            <Field label={t.join.domain} error={errors.domain}>
              {(p) => (
                <Select value={values.domain} onValueChange={(v) => setValues((s) => ({ ...s, domain: v }))}>
                  <SelectTrigger {...p}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {ARTISTIC_DOMAINS.map((d) => (
                      <SelectItem key={d} value={d}>{t.join.domains[d]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label={t.join.skills} error={errors.skills} hint={t.join.skillsHint}>
              {(p) => <Textarea {...p} rows={2} value={values.skills} onChange={set("skills")} />}
            </Field>
            <Field label={t.join.experience} error={errors.experience} optional>
              {(p) => <Textarea {...p} rows={3} value={values.experience} onChange={set("experience")} />}
            </Field>
            <Field label={t.join.motivation} error={errors.motivation} hint={t.join.motivationHint}>
              {(p) => <Textarea {...p} rows={5} value={values.motivation} onChange={set("motivation")} />}
            </Field>
            <Field label={t.join.links} error={errors.links} optional>
              {(p) => <Input {...p} value={values.links} onChange={set("links")} />}
            </Field>

            {apply.isError && <FormError>{t.errors.generic}</FormError>}
            <Button type="submit" size="lg" disabled={apply.isPending}>
              {apply.isPending ? t.join.sending : t.join.submit}
            </Button>
          </form>
        )}
      </Container>
    </div>
  );
}
