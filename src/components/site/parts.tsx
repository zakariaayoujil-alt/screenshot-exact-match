import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import type { EventRow, Product, Publication } from "@/lib/data";
import { formatDate, formatPrice, pick, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1400px] px-5 lg:px-10", className)}>{children}</div>;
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

/** Typographic page opening, for pages that need no photograph. */
export function PageTitle({
  title,
  lead,
  align = "left",
  children,
}: {
  title: string;
  lead?: string;
  align?: "left" | "center";
  children?: ReactNode;
}) {
  return (
    <header className={cn("pb-10 pt-14 lg:pb-14 lg:pt-24", align === "center" && "text-center")}>
      <div className={cn("gap-x-16 gap-y-6", align === "left" && "flex flex-wrap items-end justify-between")}>
        <h1 className="rise-in text-5xl leading-none uppercase sm:text-7xl lg:text-[7.5rem]">{title}</h1>
        {lead && (
          <p className={cn("rise-in max-w-xs text-sm leading-relaxed text-muted-foreground [animation-delay:120ms]", align === "center" ? "mx-auto mt-6 max-w-md" : "lg:pb-3")}>
            {lead}
          </p>
        )}
      </div>
      {children}
    </header>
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

/** Full-width photographic opening used by the section pages. */
export function PageHero({
  image,
  eyebrow,
  title,
  lead,
  position = "center",
  align = "left",
}: {
  image: string;
  eyebrow: string;
  title: string;
  lead?: string;
  position?: string;
  align?: "left" | "center";
}) {
  return (
    <section className="relative isolate flex min-h-[52svh] items-end overflow-hidden lg:min-h-[60svh]">
      <img
        src={image}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 -z-20 size-full object-cover"
        style={{ objectPosition: position }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-background/45" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-scrim-bottom" />
      <Container className={cn("pb-14 pt-32 lg:pb-20", align === "center" && "text-center")}>
        <p className={cn("eyebrow rise-in text-gold", align === "center" && "mx-auto")}>{eyebrow}</p>
        <h1 className="rise-in mt-5 text-5xl leading-[1.05] uppercase sm:text-6xl lg:text-8xl">{title}</h1>
        {lead && (
          <p className={cn("rise-in mt-6 max-w-xl text-base leading-relaxed text-foreground/85 lg:text-lg", align === "center" && "mx-auto")}>
            {lead}
          </p>
        )}
      </Container>
    </section>
  );
}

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
      <div className="relative aspect-[3/4] overflow-hidden bg-card">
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
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-medium tracking-normal text-foreground transition-colors group-hover:text-gold">{pick(locale, product.name, product.name_fr)}</h3>
          {product.color && <p className="mt-1 text-xs text-muted-foreground">{pick(locale, product.color, product.color_fr)}</p>}
        </div>
        <p className="shrink-0 text-sm font-medium text-gold">{formatPrice(product.price_mad, t.common.currency)}</p>
      </div>
    </Link>
  );
}

export function PublicationCard({
  publication,
  size = "md",
  className,
}: {
  publication: Publication;
  size?: "lg" | "md" | "row";
  className?: string;
}) {
  const { t, locale } = useI18n();
  const title = pick(locale, publication.title, publication.title_fr);
  const excerpt = pick(locale, publication.excerpt, publication.excerpt_fr);
  const date = formatDate(locale, publication.published_at);
  const meta = (
    <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-gold">
      {t.discover.categories[publication.category as keyof typeof t.discover.categories] ?? publication.category}
      {date && <span className="text-muted-foreground">{date}</span>}
    </p>
  );

  if (size === "row") {
    return (
      <Link to="/discover/$slug" params={{ slug: publication.slug }} className={cn("group grid grid-cols-[6.5rem_minmax(0,1fr)] gap-5 py-5", className)}>
        <div className="aspect-[4/5] overflow-hidden bg-card">
          {publication.cover_url && (
            <img src={publication.cover_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          )}
        </div>
        <div className="min-w-0 self-center">
          {meta}
          <h3 className="mt-3 text-xl leading-snug transition-colors group-hover:text-gold">{title}</h3>
        </div>
      </Link>
    );
  }

  return (
    <Link to="/discover/$slug" params={{ slug: publication.slug }} className={cn("group block", className)}>
      <div className={cn("overflow-hidden bg-card", size === "lg" ? "aspect-[4/5] lg:aspect-[5/6]" : "aspect-[4/5]")}>
        {publication.cover_url && (
          <img src={publication.cover_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        )}
      </div>
      <div className="mt-5">
        {meta}
        <h3 className={cn("mt-3 leading-snug transition-colors group-hover:text-gold", size === "lg" ? "text-3xl lg:text-4xl" : "text-xl")}>{title}</h3>
        {size === "lg" && excerpt && <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{excerpt}</p>}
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
        <h3 className="mt-3 text-2xl leading-snug transition-colors group-hover:text-gold lg:text-3xl">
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

