import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, PageTitle, PublicationCard } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { publicationsQuery, type Publication } from "@/lib/data";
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
    meta: seo("Discover", "The Teatro Del Alma journal: theatre, music, photography, poetry, interviews and community creations."),
  }),
  component: Discover,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const PAGE = 6;

function Library({ items }: { items: readonly Publication[] }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(PAGE);
  const [lead, second, third, ...rest] = items.slice(0, visible);

  if (!lead) {
    return (
      <div className="mt-14">
        <EmptyState title={t.discover.empty} hint={t.discover.emptyHint}>
          <Button asChild variant="outline">
            <Link to="/submit">{t.community.submit}</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  return (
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
      {items.length > visible && (
        <div className="mt-16 flex justify-center">
          <Button variant="outline" size="lg" onClick={() => setVisible((v) => v + PAGE)}>
            {t.common.loadMore}
          </Button>
        </div>
      )}
    </>
  );
}

function Discover() {
  const { t } = useI18n();
  const { category } = Route.useSearch();
  const { data: all } = useSuspenseQuery(publicationsQuery);
  const shown = category ? all.filter((p) => p.category === category) : all;

  return (
    <Container className="pb-20 lg:pb-28">
      <PageTitle title={t.discover.title} lead={t.discover.intro} align="center" />

      <nav aria-label={t.nav.discover} className="-mx-5 overflow-x-auto border-y border-foreground/30 px-5">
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

      <Library key={category ?? "all"} items={shown} />
    </Container>
  );
}
