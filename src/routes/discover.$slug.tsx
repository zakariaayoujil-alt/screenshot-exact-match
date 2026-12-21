import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container, PublicationCard } from "@/components/site/parts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { publicationQuery, publicationsQuery } from "@/lib/data";
import { fill, formatDate, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/discover/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(publicationQuery(params.slug)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(loaderData.title, loaderData.excerpt || "A publication from the Teatro Del Alma journal.", loaderData.cover_url ?? undefined)
      : [...seo("Discover", "The Teatro Del Alma journal."), { name: "robots", content: "noindex" }],
  }),
  component: PublicationPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PublicationPage() {
  const { slug } = Route.useParams();
  const { t, locale } = useI18n();
  const { data: pub } = useSuspenseQuery(publicationQuery(slug));
  const { data: others } = useQuery(publicationsQuery);
  const [open, setOpen] = useState<number | null>(null);

  const title = pick(locale, pub.title, pub.title_fr);
  const body = pick(locale, pub.body, pub.body_fr);
  const date = formatDate(locale, pub.published_at);
  const more = (others ?? []).filter((p) => p.id !== pub.id).slice(0, 3);
  const current = open !== null ? pub.gallery[open] : undefined;
  const move = (step: number) =>
    setOpen((i) => (i === null ? i : (i + step + pub.gallery.length) % pub.gallery.length));

  return (
    <article>
      <Container className="max-w-5xl pt-10 lg:pt-16">
        <Link to="/discover" className="inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t.discover.back}
        </Link>
        <header className="mt-8 grid gap-10 md:grid-cols-[3fr_2fr] md:items-start md:gap-16">
          <div>
            <p className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-gold">
              {t.discover.categories[pub.category as keyof typeof t.discover.categories] ?? pub.category}
              {date && <span className="text-muted-foreground">{date}</span>}
            </p>
            <h1 className="mt-5 text-3xl leading-[1.15] sm:text-4xl lg:text-5xl">{title}</h1>
            {body && <p className="mt-8 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground/85">{body}</p>}
          </div>
          {pub.video_url ? (
            <video
              controls
              playsInline
              preload="none"
              poster={pub.cover_url ?? undefined}
              className="mx-auto aspect-[9/16] w-full max-w-[16rem] bg-card object-cover shadow-stage"
            >
              <source src={pub.video_url} type="video/mp4" />
            </video>
          ) : (
            pub.cover_url && (
              <img src={pub.cover_url} alt="" fetchPriority="high" className="mx-auto aspect-[3/4] w-full max-w-xs bg-card object-cover shadow-stage md:max-w-sm" />
            )
          )}
        </header>
      </Container>

      {pub.gallery.length > 0 && (
        <Container className="mt-16 lg:mt-24">
          <h2 className="eyebrow flex items-center gap-3 text-gold">
            <span aria-hidden="true" className="h-px w-8 bg-gold/70" />
            {t.discover.gallery} · {fill(t.discover.photos, { n: pub.gallery.length })}
          </h2>
          <ul className="mt-8 columns-2 gap-3 md:columns-3 lg:columns-4 lg:gap-4">
            {pub.gallery.map((src, i) => (
              <li key={src} className="mb-3 break-inside-avoid lg:mb-4">
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  aria-label={fill(t.discover.openPhoto, { n: i + 1 })}
                  className="group block w-full overflow-hidden bg-card focus-visible:outline-2 focus-visible:outline-gold"
                >
                  <img src={src} alt="" loading="lazy" className="w-full transition-transform duration-700 group-hover:scale-[1.03]" />
                </button>
              </li>
            ))}
          </ul>
        </Container>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-[min(96vw,60rem)] border-border bg-background p-3">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {t.common.photo} {(open ?? 0) + 1} {t.common.of} {pub.gallery.length}
          </DialogDescription>
          {current && <img src={current} alt="" className="mx-auto max-h-[80svh] w-auto object-contain" />}
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => move(-1)} aria-label={t.common.previous} className="flex size-11 items-center justify-center hover:text-gold">
              <ChevronLeft className="size-5" />
            </button>
            <p className="text-xs text-muted-foreground" aria-hidden="true">
              {(open ?? 0) + 1} / {pub.gallery.length}
            </p>
            <button type="button" onClick={() => move(1)} aria-label={t.common.next} className="flex size-11 items-center justify-center hover:text-gold">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {more.length > 0 && (
        <Container className="mt-20 border-t border-border py-16 lg:mt-28">
          <h2 className="text-2xl uppercase lg:text-3xl">{t.discover.more}</h2>
          <div className="mt-10 grid gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 lg:gap-x-8">
            {more.map((p) => (
              <PublicationCard key={p.id} publication={p} />
            ))}
          </div>
        </Container>
      )}
    </article>
  );
}
