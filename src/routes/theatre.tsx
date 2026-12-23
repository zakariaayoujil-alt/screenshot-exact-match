import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EventRowLink, PageHero, PublicationCard, publicationGrid, sectionTitle } from "@/components/site/parts";
import { media, theatreGallery } from "@/lib/assets";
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

      <Container className="py-16 lg:py-24">
        <p className="max-w-3xl text-xl font-light leading-relaxed text-foreground/90 lg:text-2xl lg:leading-[1.55]">{t.theatre.body}</p>
      </Container>

      <section className="border-t border-border py-16 lg:py-20">
        <Container>
          <h2 className={sectionTitle}>{t.theatre.gallery}</h2>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-5">
            {theatreGallery.map((src, i) => (
              <li key={src} className="border border-border bg-card p-1.5 transition-colors hover:border-gold/60">
                <img
                  src={src}
                  alt={`${t.theatre.galleryPhoto} ${i + 1}`}
                  loading="lazy"
                  width={576}
                  height={1024}
                  className="aspect-[9/16] w-full object-cover brightness-90 saturate-[0.85] transition duration-500 hover:brightness-100 hover:saturate-100"
                />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {evts.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className={sectionTitle}>{t.theatre.events}</h2>
            <div className="mt-6">{evts.map((e) => <EventRowLink key={e.id} event={e} />)}</div>
          </Container>
        </section>
      )}

      {pubs.length > 0 && (
        <section className="border-t border-border py-16 lg:py-20">
          <Container>
            <h2 className={sectionTitle}>{t.theatre.publications}</h2>
            <div className={`${publicationGrid} mt-10`}>
              {pubs.map((p) => <PublicationCard key={p.id} publication={p} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
