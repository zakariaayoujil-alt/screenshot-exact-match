import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { ArrowLink, Container, ProductCard, PublicationCard, SectionHeading } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { media } from "@/lib/assets";
import { featuredProducts, productsQuery, publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(publicationsQuery),
    ]),
  head: () => ({
    meta: seo(
      "Teatro Del Alma",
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
  const featured = featuredProducts(products);
  const stories = publications.slice(0, 3);

  return (
    <>
      {/* The empty stage under a single light: name, slogan, one way in */}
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
        <Container className="pb-20 pt-32">
          <p className="eyebrow rise-in flex items-center gap-3 text-gold">
            <span aria-hidden="true" className="h-px w-10 bg-gold/70" />
            {t.home.eyebrow}
          </p>
          <h1 className="rise-in mt-7 text-[clamp(2.75rem,8.5vw,6.75rem)] leading-[0.98] uppercase [animation-delay:120ms]">
            Teatro
            <br />
            Del Alma
          </h1>
          <p className="rise-in mt-7 font-display text-xl tracking-[0.06em] [animation-delay:240ms] sm:text-2xl lg:text-3xl">
            One Soul. <span className="text-ember">Many Expressions.</span>
          </p>
          <div className="rise-in mt-10 [animation-delay:360ms]">
            <Button asChild size="lg">
              <a href="#collection">{t.home.explore}</a>
            </Button>
          </div>
        </Container>
      </section>

      {featured.length > 0 && (
        <section id="collection" className="scroll-mt-20 py-20 lg:py-24">
          <Container>
            <SectionHeading eyebrow={t.shop.eyebrow} title={t.home.collectionTitle}>
              <Link to="/shop" className="text-foreground transition-colors hover:text-gold">
                <ArrowLink>{t.home.collectionCta}</ArrowLink>
              </Link>
            </SectionHeading>
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 lg:gap-x-8">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {stories.length > 0 && (
        <section className="border-t border-border bg-card py-20 lg:py-24">
          <Container className="grid gap-12 lg:grid-cols-4 lg:gap-8">
            <div>
              <p className="eyebrow flex items-center gap-3 text-gold">
                <span aria-hidden="true" className="h-px w-8 bg-gold/70" />
                {t.discover.eyebrow}
              </p>
              <h2 className="mt-4 text-3xl leading-tight uppercase sm:text-4xl">{t.home.worldTitle}</h2>
              <Link to="/discover" className="mt-8 inline-block text-foreground transition-colors hover:text-gold">
                <ArrowLink>{t.home.worldCta}</ArrowLink>
              </Link>
            </div>
            <div className="grid gap-y-7 sm:grid-cols-3 sm:gap-x-6 lg:col-span-3 lg:gap-x-8">
              {stories.map((p) => (
                <PublicationCard key={p.id} publication={p} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* One image, one line, one door */}
      <section className="bg-cover bg-center" style={{ backgroundImage: `url(${media.darkTexture})` }}>
        <Container className="grid items-center gap-12 py-20 sm:grid-cols-[2fr_3fr] lg:gap-24 lg:py-28">
          <img
            src={media.candleHall}
            alt=""
            loading="lazy"
            width={1200}
            height={1600}
            className="mx-auto aspect-[3/4] w-full max-w-[15rem] object-cover shadow-stage sm:max-w-xs"
          />
          <div>
            <p className="eyebrow flex items-center gap-3 text-gold">
              <span aria-hidden="true" className="h-px w-8 bg-gold/70" />
              {t.nav.community}
            </p>
            <h2 className="mt-5 text-3xl leading-tight uppercase sm:text-4xl lg:text-5xl">{t.home.communityTitle}</h2>
            <p className="mt-6 font-display text-base tracking-[0.12em] text-ember sm:text-lg">{t.home.communityLine}</p>
            <div className="mt-10">
              <Button asChild size="lg">
                <Link to="/community">{t.home.communityCta}</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
