import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, EventRowLink, PageHero, PublicationCard } from "@/components/site/parts";
import { bureau, media } from "@/lib/assets";
import { eventsQuery, publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/music")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(publicationsQuery), context.queryClient.ensureQueryData(eventsQuery)]),
  head: () => ({ meta: seo("Music", "Music at Theatro Del Alma: oud, violin, keys and voice, played live at the club's evenings.") }),
  component: Music,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Music() {
  const { t } = useI18n();
  const { data: publications } = useSuspenseQuery(publicationsQuery);
  const { data: events } = useSuspenseQuery(eventsQuery);
  const pubs = publications.filter((p) => p.category === "music");
  const evts = events.filter((e) => e.domain === "music");
  const lead = bureau.find((b) => b.role === "Chef de musique");
  const instruments = [
    { key: "oud", image: media.oud },
    { key: "violin", image: media.violin },
    { key: "keyboard", image: media.keyboard },
    { key: "saxophone", image: media.saxophone },
    { key: "guitar", image: media.guitarSinger },
    { key: "voice", image: media.singer },
  ] as const;

  return (
    <>
      <PageHero image={media.ensemble} position="center 60%" eyebrow={t.music.eyebrow} title={t.music.title} lead={t.music.lead} />

      <Container className="grid gap-12 py-20 lg:grid-cols-[4fr_5fr] lg:gap-24 lg:py-28">
        {lead && (
          <div className="flex items-end gap-6 lg:order-2 lg:justify-end">
            <img src={lead.image} alt="" loading="lazy" className="aspect-[3/4] w-40 object-cover shadow-stage sm:w-52" />
            <div className="pb-2">
              <p className="eyebrow text-muted-foreground">{t.music.lead2}</p>
              <p className="mt-2 font-display text-3xl">{lead.name}</p>
              <p className="mt-1 text-sm text-gold" lang="fr">{lead.role}</p>
            </div>
          </div>
        )}
        <div>
          <p className="text-xl font-light leading-relaxed text-foreground/90 sm:text-2xl lg:text-[1.7rem] lg:leading-[1.5]">{t.music.body}</p>
          <p className="mt-8 border-l-2 border-gold pl-5 text-sm leading-relaxed text-muted-foreground">{t.music.ambience}</p>
        </div>
      </Container>

      <section className="border-t border-border py-20">
        <Container>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.music.instruments}</h2>
          <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {instruments.map((i) => (
              <li key={i.key} className="group relative aspect-[3/4] overflow-hidden bg-card">
                <img src={i.image} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div aria-hidden="true" className="absolute inset-0 bg-scrim-card" />
                <p className="absolute inset-x-4 bottom-4 font-display text-lg tracking-[0.08em] uppercase">{t.music.instrumentList[i.key]}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-t border-border py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl uppercase lg:text-4xl">{t.music.performances}</h2>
            <p className="text-sm text-muted-foreground">{t.music.performancesBody}</p>
          </div>
          <div className="mt-10 grid gap-3 md:grid-cols-12 lg:gap-4">
            <img src={media.singerTrio} alt="" loading="lazy" className="aspect-[4/5] size-full object-cover md:col-span-5" />
            <img src={media.guitarViolin} alt="" loading="lazy" className="aspect-[4/5] size-full object-cover md:col-span-4 md:mt-16" />
            <img src={media.candleHall} alt="" loading="lazy" className="aspect-[4/5] size-full object-cover md:col-span-3" />
          </div>
        </Container>
      </section>

      <section className="border-t border-border py-20">
        <Container>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.music.publications}</h2>
          {pubs.length === 0 ? (
            <div className="mt-10"><EmptyState title={t.music.publicationsEmpty} /></div>
          ) : (
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          )}
        </Container>
      </section>

      <section className="border-t border-border py-20">
        <Container>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.music.events}</h2>
          <div className="mt-10">
            {evts.length === 0 ? <EmptyState title={t.music.eventsEmpty} /> : evts.map((e) => <EventRowLink key={e.id} event={e} />)}
          </div>
        </Container>
      </section>
    </>
  );
}
