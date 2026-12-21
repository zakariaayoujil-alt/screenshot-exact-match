import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { ArrowLink, Container, PageHero, sectionTitle } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { eventsQuery, splitEvents, type EventRow } from "@/lib/data";
import { formatDate, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/events/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery),
  head: () => ({ meta: seo("Events", "Evenings, performances and gatherings organised by Teatro Del Alma.") }),
  component: Events,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function EventCard({ event }: { event: EventRow }) {
  const { t, locale } = useI18n();
  const date = formatDate(locale, event.starts_at, true);
  return (
    <Link to="/events/$slug" params={{ slug: event.slug }} className="group grid gap-6 border-t border-border py-8 first:border-t-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-10">
      <div className="aspect-square w-32 overflow-hidden bg-card sm:w-auto">
        {event.poster_url && <img src={event.poster_url} alt="" loading="lazy" className="size-full object-contain" />}
      </div>
      <div className="min-w-0 self-center">
        <p className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
          <span className={event.status === "upcoming" ? "text-gold" : event.status === "cancelled" ? "text-ember" : undefined}>
            {t.events.status[event.status as keyof typeof t.events.status] ?? event.status}
          </span>
          <span>{t.events.domain[event.domain as keyof typeof t.events.domain] ?? event.domain}</span>
        </p>
        <h3 className="mt-4 text-2xl leading-tight transition-colors group-hover:text-gold lg:text-3xl">{pick(locale, event.title, event.title_fr)}</h3>
        <dl className="mt-5 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t.events.date}</dt>
          <dd>{date ?? t.events.dateTbc}</dd>
          <dt className="text-muted-foreground">{t.events.location}</dt>
          <dd>{event.location ?? t.events.locationTbc}</dd>
        </dl>
        <ArrowLink className="mt-6 text-foreground group-hover:text-gold">{t.events.details}</ArrowLink>
      </div>
    </Link>
  );
}

function Events() {
  const { t } = useI18n();
  const { data: events } = useSuspenseQuery(eventsQuery);
  const { upcoming, past } = splitEvents(events);

  return (
    <>
      <PageHero image={media.darkTexture} eyebrow={t.events.eyebrow} title={t.events.title} lead={t.events.intro} />
      <Container className="pb-20 pt-10 lg:pb-28">
      <section id="upcoming" className="scroll-mt-24">
        <h2 className={sectionTitle}>{t.events.upcoming}</h2>
        {upcoming.length === 0 ? (
          <p className="py-10 font-display text-xl text-muted-foreground lg:text-2xl">{t.events.none}</p>
        ) : (
          <div className="mt-6 border-b border-border">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
        )}
      </section>

      {past.length > 0 && (
        <section id="past" className="mt-14 scroll-mt-24 border-t border-border pt-12">
          <h2 className={sectionTitle}>{t.events.past}</h2>
          <div className="mt-6 border-b border-border">{past.map((e) => <EventCard key={e.id} event={e} />)}</div>
        </section>
      )}
      </Container>
    </>
  );
}
