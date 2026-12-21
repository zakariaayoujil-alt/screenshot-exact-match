import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EventRowLink, PageHero, PublicationCard } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { eventsQuery, publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/theatre")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(publicationsQuery), context.queryClient.ensureQueryData(eventsQuery)]),
  head: () => ({ meta: seo("Theatre", "Theatre at Teatro Del Alma: sketches, performances, publications and events from the stage.") }),
  component: Theatre,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Theatre() {
  const { t } = useI18n();
  const { data: publications } = useSuspenseQuery(publicationsQuery);
  const { data: events } = useSuspenseQuery(eventsQuery);
  const pubs = publications.filter((p) => p.category === "theatre").slice(0, 3);
  const evts = events.filter((e) => e.domain === "theatre").slice(0, 3);

  return (
    <>
      <PageHero image={media.stageFront} eyebrow={t.theatre.eyebrow} title={t.theatre.title} lead={t.theatre.lead} />

      <Container className="grid items-center gap-14 py-20 lg:grid-cols-[3fr_2fr] lg:gap-28 lg:py-28">
        <p className="text-2xl font-light leading-relaxed text-foreground/90 lg:text-[2rem] lg:leading-[1.45]">{t.theatre.body}</p>
        <figure className="mx-auto w-full max-w-[18rem] lg:mr-0">
          <video controls playsInline preload="none" poster={media.reelPoster} aria-label={t.theatre.playVideo} className="aspect-[9/16] w-full bg-card object-cover shadow-stage">
            <source src={media.reel} type="video/mp4" />
          </video>
          <figcaption className="mt-4">
            <p className="eyebrow text-gold">{t.theatre.onCamera}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t.theatre.onCameraBody}</p>
          </figcaption>
        </figure>
      </Container>

      {evts.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className="eyebrow text-gold">{t.theatre.events}</h2>
            <div className="mt-6">{evts.map((e) => <EventRowLink key={e.id} event={e} />)}</div>
          </Container>
        </section>
      )}

      {pubs.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className="eyebrow text-gold">{t.theatre.publications}</h2>
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
