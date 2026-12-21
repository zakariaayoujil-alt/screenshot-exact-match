import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import type { EventRow, Product, Publication } from "@/lib/data";
import { formatDate, formatPrice, pick, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1200px] px-5 lg:px-10", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  children,
  className,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-10 gap-y-5", className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="eyebrow flex items-center gap-3 text-gold">
            <span aria-hidden="true" className="h-px w-8 bg-gold/70" />
            {eyebrow}
          </p>
        )}
        <Tag className="mt-4 text-3xl leading-tight uppercase sm:text-4xl lg:text-[2.75rem]">{title}</Tag>
      </div>
      {children}
    </div>
  );
}

export function ArrowLink({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("group/arrow inline-flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em]", className)}>
      {children}
      <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover/arrow:translate-x-1" />
    </span>
  );
}

/**
 * The opening of an inner page: a low, dark band over one of the club's backgrounds,
 * with the gold rule and label that announce every section of the site.
 */
export function PageHero({
  image,
  eyebrow,
  title,
  lead,
  position = "center",
}: {
  image: string;
  eyebrow: string;
  title: string;
  lead?: string;
  position?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden">
      <img
        src={image}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 -z-20 size-full object-cover"
        style={{ objectPosition: position }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-scrim-hero" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-scrim-bottom" />
      <Container className="flex min-h-[16rem] flex-col justify-end pb-10 pt-14 lg:min-h-[21rem] lg:pb-14">
        <p className="eyebrow rise-in flex items-center gap-3 text-gold">
          <span aria-hidden="true" className="h-px w-10 bg-gold/70" />
          {eyebrow}
        </p>
        <h1 className="rise-in mt-5 text-4xl leading-[1.08] uppercase [animation-delay:100ms] sm:text-5xl lg:text-6xl">{title}</h1>
        {lead && (
          <p className="rise-in mt-5 max-w-md text-sm leading-relaxed text-foreground/80 [animation-delay:200ms] sm:text-base">{lead}</p>
        )}
      </Container>
    </section>
  );
}

/** Title of a section inside a page. */
export const sectionTitle = "text-2xl leading-tight uppercase lg:text-3xl";

/** Publications always sit in the same grid, so their pictures keep one size across the site. */
export const publicationGrid = "grid gap-y-7 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 lg:gap-x-8";

export function ProductCard({ product, priority = false, className }: { product: Product; priority?: boolean; className?: string }) {
  const { t, locale } = useI18n();
  const image = product.images[0];
  const soldOut = product.stock !== null && product.stock <= 0;
  return (
    <Link
      to="/shop/$slug"
      params={{ slug: product.slug }}
      className={cn("group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold", className)}
    >
      <div className="relative aspect-[3/4] overflow-hidden border border-border bg-card">
        {image && (
          <img
            src={image}
            alt={`${pick(locale, product.name, product.name_fr)}${product.color ? `, ${pick(locale, product.color, product.color_fr)}` : ""}`}
            loading={priority ? "eager" : "lazy"}
            width={864}
            height={1152}
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        )}
        {soldOut && (
          <span className="eyebrow absolute left-3 top-3 bg-background/90 px-3 py-1.5 text-foreground">{t.shop.outOfStock}</span>
        )}
      </div>
      <div className="mt-4">
        <h3 className="font-sans text-sm font-medium tracking-normal text-foreground transition-colors group-hover:text-gold">{pick(locale, product.name, product.name_fr)}</h3>
        <p className="mt-1.5 flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">{product.color ? pick(locale, product.color, product.color_fr) : ""}</span>
          <span className="shrink-0 text-sm font-medium text-gold">{formatPrice(product.price_mad, t.common.currency)}</span>
        </p>
      </div>
    </Link>
  );
}

export function PublicationCard({ publication, className }: { publication: Publication; className?: string }) {
  const { t, locale } = useI18n();
  const title = pick(locale, publication.title, publication.title_fr);
  const date = formatDate(locale, publication.published_at);

  // A small picture beside the title on phones, a medium picture above it from tablets up.
  return (
    <Link
      to="/discover/$slug"
      params={{ slug: publication.slug }}
      className={cn("group grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-5 sm:block", className)}
    >
      <div className="aspect-[3/4] overflow-hidden bg-card">
        {publication.cover_url && (
          <img src={publication.cover_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        )}
      </div>
      <div className="min-w-0 sm:mt-5">
        <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-gold">
          {t.discover.categories[publication.category as keyof typeof t.discover.categories] ?? publication.category}
          {date && <span className="text-muted-foreground">{date}</span>}
        </p>
        <h3 className="mt-3 text-lg leading-snug transition-colors group-hover:text-gold">{title}</h3>
      </div>
    </Link>
  );
}

export function EventRowLink({ event }: { event: EventRow }) {
  const { t, locale } = useI18n();
  const date = formatDate(locale, event.starts_at, true);
  return (
    <Link
      to="/events/$slug"
      params={{ slug: event.slug }}
      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-t border-border py-6 last:border-b"
    >
      <div className="min-w-0">
        <p className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
          <span className={event.status === "upcoming" ? "text-gold" : undefined}>
            {t.events.status[event.status as keyof typeof t.events.status] ?? event.status}
          </span>
          <span>{date ?? t.events.dateTbc}</span>
          {event.location && <span>{event.location}</span>}
        </p>
        <h3 className="mt-3 text-xl leading-snug transition-colors group-hover:text-gold lg:text-2xl">
          {pick(locale, event.title, event.title_fr)}
        </h3>
      </div>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-gold" />
    </Link>
  );
}

export function EmptyState({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-border px-6 py-14 text-center">
      <p className="font-display text-xl">{title}</p>
      {hint && <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">{hint}</p>}
      {children && <div className="mt-6 flex justify-center">{children}</div>}
    </div>
  );
}

export function DeliveryValue({ fee }: { fee: number | null | undefined }) {
  const { t } = useI18n();
  if (fee === null || fee === undefined) return <>{t.cart.deliveryTbc}</>;
  if (fee === 0) return <>{t.cart.deliveryFree}</>;
  return <>{formatPrice(fee, t.common.currency)}</>;
}

