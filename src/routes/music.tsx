import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EventRowLink, PageHero, PublicationCard, publicationGrid, sectionTitle } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { eventsQuery, publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/music")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(publicationsQuery), context.queryClient.ensureQueryData(eventsQuery)]),
  head: () => ({ meta: seo("Music", "Music at Teatro Del Alma: oud, violin, keys and voice, played live at the club's evenings.") }),
  component: Music,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Music() {
  const { t } = useI18n();
  const { data: publications } = useSuspenseQuery(publicationsQuery);
  const { data: events } = useSuspenseQuery(eventsQuery);
  const pubs = publications.filter((p) => p.category === "music").slice(0, 3);
  const evts = events.filter((e) => e.domain === "music").slice(0, 3);

  return (
    <>
      <PageHero image={media.darkTexture} eyebrow={t.music.eyebrow} title={t.music.title} lead={t.music.lead} />

      <Container className="grid items-center gap-12 py-16 md:grid-cols-2 lg:gap-24 lg:py-24">
        <div>
          <p className="text-xl font-light leading-relaxed text-foreground/90 lg:text-2xl lg:leading-[1.55]">{t.music.body}</p>
          <p className="eyebrow mt-8 text-muted-foreground">{t.music.performancesBody}</p>
        </div>
        <div className="mx-auto grid w-full max-w-lg grid-cols-2 items-start gap-4 md:mr-0 lg:gap-6">
          <img src={media.singerTrio} alt="" loading="lazy" width={1200} height={1600} className="aspect-[3/4] w-full object-cover shadow-stage" />
          <img src={media.violin} alt="" loading="lazy" width={1200} height={1600} className="mt-10 aspect-[3/4] w-full object-cover shadow-stage" />
        </div>
      </Container>

      {evts.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className={sectionTitle}>{t.music.events}</h2>
            <div className="mt-6">{evts.map((e) => <EventRowLink key={e.id} event={e} />)}</div>
          </Container>
        </section>
      )}

      {pubs.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className={sectionTitle}>{t.music.publications}</h2>
            <div className={`${publicationGrid} mt-10`}>
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
