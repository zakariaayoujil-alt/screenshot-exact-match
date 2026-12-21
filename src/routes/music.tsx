import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EventRowLink, PageHero, PublicationCard } from "@/components/site/parts";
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
      <PageHero image={media.ensemble} position="center 60%" eyebrow={t.music.eyebrow} title={t.music.title} lead={t.music.lead} />

      <Container className="grid gap-14 py-20 lg:grid-cols-12 lg:gap-12 lg:py-28">
        <div className="lg:col-span-5 lg:pt-10">
          <p className="text-2xl font-light leading-relaxed text-foreground/90 lg:text-[2rem] lg:leading-[1.45]">{t.music.body}</p>
          <p className="eyebrow mt-10 text-muted-foreground">{t.music.performancesBody}</p>
        </div>
        <div className="grid grid-cols-12 items-start gap-4 lg:col-span-7 lg:gap-6">
          <img src={media.singerTrio} alt="" loading="lazy" width={1200} height={1600} className="col-span-7 aspect-[4/5] w-full object-cover" />
          <img src={media.oud} alt="" loading="lazy" width={1200} height={1600} className="col-span-5 mt-16 aspect-[3/4] w-full object-cover lg:mt-28" />
        </div>
      </Container>

      {evts.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className="eyebrow text-gold">{t.music.events}</h2>
            <div className="mt-6">{evts.map((e) => <EventRowLink key={e.id} event={e} />)}</div>
          </Container>
        </section>
      )}

      {pubs.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className="eyebrow text-gold">{t.music.publications}</h2>
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
