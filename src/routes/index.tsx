import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import {
  ArrowLink,
  Container,
  EmptyState,
  EventRowLink,
  ProductCard,
  PublicationCard,
  SectionHeading,
} from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { media } from "@/lib/assets";
import { eventsQuery, productsQuery, publicationsQuery, splitEvents } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(publicationsQuery),
      context.queryClient.ensureQueryData(eventsQuery),
    ]),
  head: () => ({
    meta: seo(
      "Theatro Del Alma",
      "One Soul. Many Expressions. A creative family and an independent artistic brand: theatre, music, fashion and culture.",
    ),
  }),
  component: Home,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Home() {
  const { t } = useI18n();
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: publications } = useSuspenseQuery(publicationsQuery);
  const { data: events } = useSuspenseQuery(eventsQuery);
  const { upcoming, past } = splitEvents(events);
  const lead = publications[0];
  const rest = publications.slice(1, 4);

  return (
    <>
      {/* Hero: the empty stage under a single spotlight */}
      <section className="relative isolate -mt-16 flex min-h-svh items-center overflow-hidden lg:-mt-20">
        <img
          src={media.stageSpotlight}
          alt=""
          fetchPriority="high"
          width={1920}
          height={1080}
          className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-scrim-hero" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-scrim-bottom" />
        <Container className="pb-24 pt-36">
          <p className="eyebrow rise-in flex items-center gap-3 text-gold">
            <span aria-hidden="true" className="h-px w-10 bg-gold/70" />
            {t.home.eyebrow}
          </p>
          <h1 className="rise-in mt-7 text-[clamp(2.6rem,9vw,7.5rem)] leading-[0.98] uppercase [animation-delay:120ms]">
            Theatro
            <br />
            Del Alma
          </h1>
          <p className="rise-in mt-7 font-display text-xl tracking-[0.06em] [animation-delay:240ms] sm:text-2xl lg:text-3xl">
            One Soul. <span className="text-ember">Many Expressions.</span>
          </p>
          <p className="rise-in mt-5 max-w-md text-base leading-relaxed text-foreground/80 [animation-delay:320ms]">{t.home.lead}</p>
          <div className="rise-in mt-10 flex flex-wrap gap-4 [animation-delay:420ms]">
            <Button asChild size="lg">
              <a href="#collection">{t.home.cta}</a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/shop">{t.home.shopCta}</Link>
            </Button>
          </div>
        </Container>
      </section>

      {/* Fashion comes straight after the hero */}
      <section id="collection" className="scroll-mt-20 py-20 lg:py-28">
        <Container>
          <SectionHeading eyebrow={t.home.collectionEyebrow} title={t.home.collectionTitle}>
            <Link to="/shop" className="text-foreground hover:text-gold">
              <ArrowLink>{t.home.collectionAll}</ArrowLink>
            </Link>
          </SectionHeading>
          {products.length === 0 ? (
            <div className="mt-12">
              <EmptyState title={t.shop.empty} hint={t.shop.emptyHint} />
            </div>
          ) : (
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6 xl:grid-cols-5">
              {products.slice(0, 5).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
          <div className="mt-16 grid overflow-hidden bg-card md:grid-cols-[5fr_7fr]">
            <img
              src={media.flatlay}
              alt={t.shop.collectionCaption}
              loading="lazy"
              width={864}
              height={1152}
              className="aspect-[4/3] size-full object-cover md:aspect-auto md:max-h-[30rem]"
            />
            <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-20">
              <p className="eyebrow text-gold">{t.shop.collectionCaption}</p>
              <p className="mt-5 text-xl font-light leading-relaxed sm:text-2xl">{t.home.collectionBody}</p>
              <p className="mt-5 text-sm text-muted-foreground">{t.shop.codBody}</p>
              <div className="mt-8">
                <Button asChild variant="ivory">
                  <Link to="/shop">{t.home.shopCta}</Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Discover preview: one lead story, three beside it */}
      <section className="border-t border-border py-20 lg:py-28">
        <Container>
          <SectionHeading eyebrow={t.home.discoverEyebrow} title={t.home.discoverTitle}>
            <Link to="/discover" className="text-foreground hover:text-gold">
              <ArrowLink>{t.home.discoverAll}</ArrowLink>
            </Link>
          </SectionHeading>
          {lead ? (
            <div className="mt-12 grid gap-x-16 gap-y-10 lg:grid-cols-[6fr_5fr]">
              <PublicationCard publication={lead} size="lg" />
              <div className="divide-y divide-border border-y border-border lg:self-start">
                {rest.map((p) => (
                  <PublicationCard key={p.id} publication={p} size="row" />
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-12">
              <EmptyState title={t.discover.empty} />
            </div>
          )}
        </Container>
      </section>

      {/* Community */}
      <section
        className="relative bg-cover bg-center"
        style={{ backgroundImage: `url(${media.darkTexture})` }}
      >
        <Container className="grid items-center gap-14 py-20 lg:grid-cols-2 lg:gap-24 lg:py-32">
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <img
              src={media.candleGroup}
              alt=""
              loading="lazy"
              width={1200}
              height={1600}
              className="aspect-[4/5] w-4/5 object-cover shadow-stage"
            />
            <img
              src={media.candleFloor}
              alt=""
              loading="lazy"
              width={1086}
              height={1448}
              className="absolute -bottom-8 right-0 aspect-[3/4] w-2/5 border-4 border-background object-cover shadow-stage"
            />
          </div>
          <div>
            <p className="eyebrow flex items-center gap-3 text-gold">
              <span aria-hidden="true" className="h-px w-8 bg-gold/70" />
              {t.home.communityEyebrow}
            </p>
            <h2 className="mt-5 text-3xl leading-tight uppercase sm:text-4xl lg:text-5xl">{t.home.communityTitle}</h2>
            <p className="mt-7 max-w-lg text-base leading-relaxed text-foreground/80">{t.home.communityBody}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button asChild>
                <Link to="/join">{t.home.communityJoin}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/submit">{t.home.communitySubmit}</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Events: only what has really been announced */}
      <section className="py-20 lg:py-28">
        <Container>
          <SectionHeading eyebrow={t.home.eventsEyebrow} title={t.home.eventsTitle}>
            <Link to="/events" className="text-foreground hover:text-gold">
              <ArrowLink>{t.home.eventsAll}</ArrowLink>
            </Link>
          </SectionHeading>
          <div className="mt-12">
            {upcoming.length > 0 ? (
              upcoming.slice(0, 3).map((e) => <EventRowLink key={e.id} event={e} />)
            ) : (
              <EmptyState title={t.home.eventsNone} hint={t.home.eventsNoneHint} />
            )}
          </div>
          {past.length > 0 && (
            <div className="mt-16">
              <p className="eyebrow mb-2 text-muted-foreground">{t.home.eventsPast}</p>
              {past.slice(0, 3).map((e) => (
                <EventRowLink key={e.id} event={e} />
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
