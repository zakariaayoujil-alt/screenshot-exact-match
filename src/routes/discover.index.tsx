import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, EmptyState, PageHero, PublicationCard, publicationGrid } from "@/components/site/parts";
import { media } from "@/lib/assets";
import { Button } from "@/components/ui/button";
import { publicationsQuery, type Publication } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { PUBLICATION_CATEGORIES, type PublicationCategory } from "@/lib/permissions";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

/** The sections a visitor can filter by. Poetry and interviews are not offered on the site. */
const FILTERS: readonly PublicationCategory[] = PUBLICATION_CATEGORIES.filter((c) => c !== "poetry" && c !== "interviews");

function isCategory(v: unknown): v is PublicationCategory {
  return typeof v === "string" && (FILTERS as readonly string[]).includes(v);
}

export const Route = createFileRoute("/discover/")({
  validateSearch: (s: Record<string, unknown>): { category?: PublicationCategory } => {
    const c = s["category"];
    return isCategory(c) ? { category: c } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(publicationsQuery),
  head: () => ({
    meta: seo("Discover", "The Teatro Del Alma journal: theatre, music, photography, artistic stories and community creations."),
  }),
  component: Discover,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const PAGE = 8;

function Library({ items }: { items: readonly Publication[] }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(PAGE);
  const shown = items.slice(0, visible);

  if (shown.length === 0) {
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
      <div className={cn(publicationGrid, "mt-12")}>
        {shown.map((p) => (
          <PublicationCard key={p.id} publication={p} />
        ))}
      </div>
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
    <>
      <PageHero image={media.darkTexture} eyebrow={t.discover.eyebrow} title={t.discover.title} lead={t.discover.intro} />
      <Container className="pb-20 pt-4 lg:pb-28">
      <nav aria-label={t.nav.discover} className="-mx-5 overflow-x-auto px-5">
        <ul className="flex min-w-max justify-start gap-1 border-b border-border">
          {[undefined, ...FILTERS].map((c) => {
            const active = c === category;
            return (
              <li key={c ?? "all"}>
                <Link
                  to="/discover"
                  search={c ? { category: c } : {}}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "-mb-px flex min-h-12 items-center border-b-2 px-4 text-[0.7rem] font-medium uppercase tracking-[0.2em] transition-colors first:pl-0",
                    active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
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
    </>
  );
}
