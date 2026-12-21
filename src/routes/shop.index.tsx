import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, ProductCard } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { productsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/lib/permissions";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

function isCategory(v: unknown): v is ProductCategory {
  return typeof v === "string" && (PRODUCT_CATEGORIES as readonly string[]).includes(v);
}

export const Route = createFileRoute("/shop/")({
  validateSearch: (s: Record<string, unknown>): { category?: ProductCategory } => {
    const c = s["category"];
    return isCategory(c) ? { category: c } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: seo(
      "Shop",
      "The first Theatro Del Alma collection: hoodies, T-shirts and caps. Cash on delivery in Morocco.",
    ),
  }),
  component: Shop,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Shop() {
  const { t } = useI18n();
  const { category } = Route.useSearch();
  const { data: products } = useSuspenseQuery(productsQuery);
  const shown = category ? products.filter((p) => p.category === category) : products;

  return (
    <>
      <section className="border-b border-border">
        <Container className="grid items-stretch gap-0 md:grid-cols-2">
          <div className="flex flex-col justify-center py-16 md:py-24 md:pr-12">
            <p className="eyebrow text-gold">{t.shop.eyebrow}</p>
            <h1 className="mt-5 text-4xl leading-[1.05] uppercase sm:text-5xl lg:text-7xl">{t.shop.title}</h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">{t.shop.intro}</p>
          </div>
          <img
            src={media.flatlay}
            alt={t.shop.collectionCaption}
            fetchPriority="high"
            width={864}
            height={1152}
            className="aspect-[4/3] size-full object-cover md:aspect-auto md:max-h-[34rem]"
          />
        </Container>
      </section>

      <Container className="py-14 lg:py-20">
        <nav aria-label={t.nav.shop} className="-mx-5 overflow-x-auto px-5">
          <ul className="flex min-w-max gap-2 border-b border-border">
            {([undefined, ...PRODUCT_CATEGORIES] as const).map((c) => {
              const active = c === category;
              return (
                <li key={c ?? "all"}>
                  <Link
                    to="/shop"
                    search={c ? { category: c } : {}}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "-mb-px flex min-h-12 items-center border-b-2 px-4 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-colors",
                      active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.shop.categories[c ?? "all"]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {shown.length === 0 ? (
          <div className="mt-12">
            <EmptyState title={t.shop.empty} hint={t.shop.emptyHint} />
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:gap-x-8 xl:grid-cols-4">
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
