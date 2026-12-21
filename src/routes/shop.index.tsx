import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, PageHero, ProductCard } from "@/components/site/parts";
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
      "The first Teatro Del Alma collection: hoodies, T-shirts and caps. Cash on delivery in Morocco.",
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
      <PageHero image={media.darkTexture} eyebrow={t.shop.eyebrow} title={t.shop.title} lead={t.shop.intro} />
      <Container className="pb-20 pt-4 lg:pb-28">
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
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
