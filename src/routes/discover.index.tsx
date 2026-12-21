import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, PublicationCard } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { publicationsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { PUBLICATION_CATEGORIES, type PublicationCategory } from "@/lib/permissions";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

function isCategory(v: unknown): v is PublicationCategory {
  return typeof v === "string" && (PUBLICATION_CATEGORIES as readonly string[]).includes(v);
}

export const Route = createFileRoute("/discover/")({
  validateSearch: (s: Record<string, unknown>): { category?: PublicationCategory } => {
    const c = s["category"];
    return isCategory(c) ? { category: c } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(publicationsQuery),
  head: () => ({
    meta: seo("Discover", "The Theatro Del Alma journal: theatre, music, photography, poetry, interviews and community creations."),
  }),
  component: Discover,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Discover() {
  const { t } = useI18n();
  const { category } = Route.useSearch();
  const { data: all } = useSuspenseQuery(publicationsQuery);
  const shown = category ? all.filter((p) => p.category === category) : all;
  const [lead, second, third, ...rest] = shown;

  return (
    <Container className="py-14 lg:py-20">
      <header className="border-b border-foreground/30 pb-10 text-center">
        <p className="eyebrow text-gold">{t.discover.eyebrow}</p>
        <h1 className="mt-5 text-6xl uppercase tracking-[0.08em] sm:text-7xl lg:text-9xl">{t.discover.title}</h1>
        <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground">{t.discover.intro}</p>
      </header>

      <nav aria-label={t.nav.discover} className="-mx-5 overflow-x-auto border-b border-border px-5">
        <ul className="flex min-w-max justify-start gap-1 lg:justify-center">
          {([undefined, ...PUBLICATION_CATEGORIES] as const).map((c) => {
            const active = c === category;
            return (
              <li key={c ?? "all"}>
                <Link
                  to="/discover"
                  search={c ? { category: c } : {}}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-13 items-center px-4 text-[0.7rem] font-medium uppercase tracking-[0.2em] transition-colors",
                    active ? "text-gold" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.discover.categories[c ?? "all"]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {!lead ? (
        <div className="mt-14">
          <EmptyState title={t.discover.empty} hint={t.discover.emptyHint}>
            <Button asChild variant="outline">
              <Link to="/submit">{t.home.communitySubmit}</Link>
            </Button>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-14 grid gap-x-12 gap-y-14 lg:grid-cols-12">
            <PublicationCard publication={lead} size="lg" className="lg:col-span-7" />
            <div className="grid content-start gap-12 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:border-l lg:border-border lg:pl-12">
              {second && <PublicationCard publication={second} />}
              {third && <PublicationCard publication={third} />}
            </div>
          </div>
          {rest.length > 0 && (
            <div className="mt-16 grid gap-x-8 gap-y-14 border-t border-border pt-16 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <PublicationCard key={p.id} publication={p} />
              ))}
            </div>
          )}
        </>
      )}
    </Container>
  );
}
