import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { ArrowLink, Container, EmptyState, PageHero } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { eventsQuery, splitEvents, type EventRow } from "@/lib/data";
import { formatDate, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/events/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery),
  head: () => ({ meta: seo("Events", "Evenings, performances and gatherings organised by Theatro Del Alma.") }),
  component: Events,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function EventCard({ event }: { event: EventRow }) {
  const { t, locale } = useI18n();
  const date = formatDate(locale, event.starts_at, true);
  return (
    <Link to="/events/$slug" params={{ slug: event.slug }} className="group grid gap-6 border-t border-border py-8 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-10">
      <div className="aspect-[4/5] w-40 overflow-hidden bg-card sm:w-auto">
        {event.poster_url && <img src={event.poster_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />}
      </div>
      <div className="min-w-0 self-center">
        <p className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
          <span className={event.status === "upcoming" ? "text-gold" : event.status === "cancelled" ? "text-ember" : undefined}>
            {t.events.status[event.status as keyof typeof t.events.status] ?? event.status}
          </span>
          <span>{t.events.domain[event.domain as keyof typeof t.events.domain] ?? event.domain}</span>
        </p>
        <h3 className="mt-4 text-3xl leading-tight transition-colors group-hover:text-gold lg:text-4xl">{pick(locale, event.title, event.title_fr)}</h3>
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
      <PageHero image={media.candleHall} position="center 70%" align="center" eyebrow={t.events.eyebrow} title={t.events.title} lead={t.events.intro} />
      <Container className="py-16 lg:py-24">
        <h2 className="text-3xl uppercase lg:text-4xl">{t.events.upcoming}</h2>
        <div className="mt-8">
          {upcoming.length === 0 ? (
            <EmptyState title={t.events.none} hint={t.events.noneHint} />
          ) : (
            <div className="border-b border-border">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
          )}
        </div>

        <h2 className="mt-20 text-3xl uppercase lg:text-4xl">{t.events.past}</h2>
        <div className="mt-8">
          {past.length === 0 ? (
            <EmptyState title={t.events.nonePast} />
          ) : (
            <div className="border-b border-border">{past.map((e) => <EventCard key={e.id} event={e} />)}</div>
          )}
        </div>
      </Container>
    </>
  );
}
