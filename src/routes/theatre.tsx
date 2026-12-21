import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, EventRowLink, PageHero, PublicationCard } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { bureau, media } from "@/lib/assets";
import { eventsQuery, publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/theatre")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(publicationsQuery), context.queryClient.ensureQueryData(eventsQuery)]),
  head: () => ({ meta: seo("Theatre", "Theatre at Theatro Del Alma: sketches, performances, publications and events from the stage.") }),
  component: Theatre,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Theatre() {
  const { t } = useI18n();
  const { data: publications } = useSuspenseQuery(publicationsQuery);
  const { data: events } = useSuspenseQuery(eventsQuery);
  const pubs = publications.filter((p) => p.category === "theatre");
  const evts = events.filter((e) => e.domain === "theatre");
  const lead = bureau.find((b) => b.role === "Chef de théâtre");

  return (
    <>
      <PageHero image={media.stageFront} eyebrow={t.theatre.eyebrow} title={t.theatre.title} lead={t.theatre.lead} />

      <Container className="grid gap-14 py-20 lg:grid-cols-[5fr_4fr] lg:gap-24 lg:py-28">
        <div>
          <p className="text-xl font-light leading-relaxed text-foreground/90 sm:text-2xl lg:text-[1.7rem] lg:leading-[1.5]">{t.theatre.body}</p>
          {lead && (
            <div className="mt-12 flex items-center gap-5 border-t border-border pt-8">
              <img src={lead.image} alt="" loading="lazy" className="aspect-[3/4] w-24 object-cover" />
              <div>
                <p className="eyebrow text-muted-foreground">{t.theatre.lead2}</p>
                <p className="mt-2 font-display text-2xl">{lead.name}</p>
                <p className="mt-1 text-sm text-gold" lang="fr">{lead.role}</p>
              </div>
            </div>
          )}
        </div>
        <figure className="mx-auto w-full max-w-sm">
          <video controls playsInline preload="none" poster={media.reelPoster} aria-label={t.theatre.playVideo} className="aspect-[9/16] w-full bg-card object-cover shadow-stage">
            <source src={media.reel} type="video/mp4" />
          </video>
          <figcaption className="mt-4">
            <p className="eyebrow text-gold">{t.theatre.onCamera}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t.theatre.onCameraBody}</p>
          </figcaption>
        </figure>
      </Container>

      <section className="border-t border-border py-20">
        <Container>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.theatre.publications}</h2>
          {pubs.length === 0 ? (
            <div className="mt-10"><EmptyState title={t.theatre.publicationsEmpty} /></div>
          ) : (
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          )}
        </Container>
      </section>

      <section className="border-t border-border py-20">
        <Container>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.theatre.events}</h2>
          <div className="mt-10">
            {evts.length === 0 ? <EmptyState title={t.theatre.eventsEmpty} /> : evts.map((e) => <EventRowLink key={e.id} event={e} />)}
          </div>
        </Container>
      </section>

      <section className="bg-card py-20">
        <Container className="grid items-center gap-8 md:grid-cols-[2fr_1fr]">
          <div>
            <h2 className="text-3xl uppercase lg:text-4xl">{t.theatre.opportunities}</h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">{t.theatre.opportunitiesBody}</p>
          </div>
          <div className="flex flex-wrap gap-4 md:justify-end">
            <Button asChild><Link to="/join">{t.home.communityJoin}</Link></Button>
            <Button asChild variant="outline"><Link to="/events">{t.home.eventsAll}</Link></Button>
          </div>
        </Container>
      </section>
    </>
  );
}
