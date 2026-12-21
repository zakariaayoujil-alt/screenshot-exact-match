import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";

import { check, compact, Field, FormError, type FieldErrors } from "@/components/site/form";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { eventQuery } from "@/lib/data";
import { formatDate, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/events/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventQuery(params.slug)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(loaderData.title, loaderData.description || "An event by Teatro Del Alma.", loaderData.poster_url ?? undefined)
      : [...seo("Events", "Events by Teatro Del Alma."), { name: "robots", content: "noindex" }],
  }),
  component: EventPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Fields = "fullName" | "email" | "phone" | "message";
const EMPTY: Record<Fields, string> = { fullName: "", email: "", phone: "", message: "" };

function Registration({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const set = (k: Fields) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const register = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("event_registrations").insert({
        event_id: eventId,
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || null,
        message: values.message.trim() || null,
      });
      if (error) throw error;
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = compact<Fields>({
      fullName: check.text(values.fullName, 2, 120),
      email: check.email(values.email),
      phone: check.phone(values.phone, false),
      message: check.text(values.message, 0, 1000, false),
    });
    setErrors(found);
    if (Object.keys(found).length === 0) register.mutate();
  };

  if (register.isSuccess) {
    return (
      <p role="status" className="border border-gold/50 bg-gold/10 px-5 py-4 text-sm">
        {t.events.registered}
      </p>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <Field label={t.events.fullName} error={errors.fullName}>
        {(p) => <Input {...p} autoComplete="name" value={values.fullName} onChange={set("fullName")} />}
      </Field>
      <Field label={t.events.email} error={errors.email}>
        {(p) => <Input {...p} type="email" autoComplete="email" value={values.email} onChange={set("email")} />}
      </Field>
      <Field label={t.events.phone} error={errors.phone} optional>
        {(p) => <Input {...p} type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} />}
      </Field>
      <Field label={t.events.message} error={errors.message} optional>
        {(p) => <Textarea {...p} rows={3} value={values.message} onChange={set("message")} />}
      </Field>
      {register.isError && <FormError>{t.errors.generic}</FormError>}
      <Button type="submit" disabled={register.isPending} className="w-full">
        {register.isPending ? t.events.registering : t.events.register}
      </Button>
    </form>
  );
}

function EventPage() {
  const { slug } = Route.useParams();
  const { t, locale } = useI18n();
  const { data: event } = useSuspenseQuery(eventQuery(slug));
  const date = formatDate(locale, event.starts_at, true);
  const description = pick(locale, event.description, event.description_fr);
  const info = event.registration_info ? pick(locale, event.registration_info, event.registration_info_fr) : null;
  const canRegister = event.status === "upcoming" && event.registration_open;

  return (
    <Container className="py-10 lg:py-16">
      <Link to="/events" className="inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t.events.back}
      </Link>
      <div className="mt-6 grid gap-12 md:grid-cols-[4fr_7fr] lg:gap-20">
        <div className="mx-auto w-full max-w-xs overflow-hidden bg-card shadow-stage md:sticky md:top-28 md:max-w-none md:self-start">
          {event.poster_url && <img src={event.poster_url} alt="" fetchPriority="high" className="w-full object-cover" />}
        </div>
        <div>
          <p className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
            <span className={event.status === "upcoming" ? "text-gold" : event.status === "cancelled" ? "text-ember" : undefined}>
              {t.events.status[event.status as keyof typeof t.events.status] ?? event.status}
            </span>
            <span>{t.events.domain[event.domain as keyof typeof t.events.domain] ?? event.domain}</span>
          </p>
          <h1 className="mt-5 text-3xl leading-[1.15] uppercase sm:text-4xl lg:text-5xl">{pick(locale, event.title, event.title_fr)}</h1>
          <dl className="mt-10 grid grid-cols-[auto_1fr] gap-x-10 gap-y-4 border-y border-border py-7 text-sm">
            <dt className="eyebrow self-center text-muted-foreground">{t.events.date}</dt>
            <dd className="text-base">{date ?? t.events.dateTbc}</dd>
            <dt className="eyebrow self-center text-muted-foreground">{t.events.location}</dt>
            <dd className="text-base">{event.location ?? t.events.locationTbc}</dd>
          </dl>
          {description && <p className="mt-8 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground/85">{description}</p>}

          <section className="mt-12 bg-card p-7">
            <h2 className="font-sans text-sm font-medium uppercase tracking-[0.2em] text-gold">{t.events.registration}</h2>
            {info && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground/85">{info}</p>}
            <div className="mt-6">
              {canRegister ? <Registration eventId={event.id} /> : <p className="text-sm text-muted-foreground">{t.events.registrationClosed}</p>}
            </div>
          </section>
        </div>
      </div>
    </Container>
  );
}
