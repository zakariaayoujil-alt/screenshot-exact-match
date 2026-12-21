import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { ArrowLink, Container, ProductCard, PublicationCard } from "@/components/site/parts";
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
  const [first, second, third] = publications;

  return (
    <>
      {/* The empty stage: name, slogan, one way in */}
      <section className="relative isolate -mt-16 flex min-h-svh flex-col justify-end overflow-hidden lg:-mt-20">
        <img
          src={media.stageSpotlight}
          alt=""
          fetchPriority="high"
          width={1920}
          height={1080}
          className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-scrim-hero" />
        <Container className="pb-10 lg:pb-14">
          <h1 className="rise-in text-[clamp(3.4rem,8.6vw,8.5rem)] leading-[0.95] uppercase sm:whitespace-nowrap">
            Teatro <br className="sm:hidden" />
            Del Alma
          </h1>
          <div className="rise-in mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-foreground/25 pt-6 [animation-delay:200ms]">
            <p className="font-display text-lg tracking-[0.08em] sm:text-2xl">
              One Soul. <span className="text-ember">Many Expressions.</span>
            </p>
            <a href="#collection" className="group inline-flex min-h-11 items-center gap-4 text-xs font-medium uppercase tracking-[0.32em] transition-colors hover:text-gold">
              {t.home.explore}
              <span className="flex size-11 items-center justify-center rounded-full border border-foreground/40 transition-colors group-hover:border-gold">
                <ArrowDown aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" />
              </span>
            </a>
          </div>
        </Container>
      </section>

      {featured.length > 0 && (
        <section id="collection" className="scroll-mt-20 py-24 lg:py-32">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="text-4xl leading-none uppercase sm:text-5xl lg:text-6xl">{t.home.collectionTitle}</h2>
              <Link to="/shop" className="text-foreground transition-colors hover:text-gold">
                <ArrowLink>{t.home.collectionCta}</ArrowLink>
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-16 lg:grid-cols-4 lg:gap-x-6">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {first && (
        <section className="border-t border-border py-24 lg:py-32">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="text-4xl leading-none uppercase sm:text-5xl lg:text-6xl">{t.home.worldTitle}</h2>
              <Link to="/discover" className="text-foreground transition-colors hover:text-gold">
                <ArrowLink>{t.home.worldCta}</ArrowLink>
              </Link>
            </div>
            <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-12 lg:gap-x-12">
              <PublicationCard publication={first} className="sm:col-span-2 lg:col-span-5" />
              {second && <PublicationCard publication={second} className="lg:col-span-4 lg:mt-28" />}
              {third && <PublicationCard publication={third} className="lg:col-span-3 lg:mt-12" />}
            </div>
          </Container>
        </section>
      )}

      {/* One image, one line, one door */}
      <section className="relative isolate flex min-h-[78svh] items-center overflow-hidden">
        <img
          src={media.candleHall}
          alt=""
          loading="lazy"
          width={1200}
          height={1600}
          className="absolute inset-0 -z-20 size-full object-cover object-[center_62%]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-background/55" />
        <Container className="py-24 text-center">
          <h2 className="text-5xl leading-none uppercase sm:text-7xl lg:text-8xl">{t.home.communityTitle}</h2>
          <p className="mt-7 font-display text-base tracking-[0.14em] text-gold sm:text-lg">{t.home.communityLine}</p>
          <div className="mt-12">
            <Button asChild size="lg" variant="outline">
              <Link to="/community">{t.home.communityCta}</Link>
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
