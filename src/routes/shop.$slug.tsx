import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { MAX_QUANTITY } from "@/lib/cart-math";
import { productQuery } from "@/lib/data";
import { fill, formatPrice, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shop/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(productQuery(params.slug)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(
          `${loaderData.product.name}${loaderData.product.color ? `, ${loaderData.product.color}` : ""}`,
          loaderData.product.description || "A piece from the Teatro Del Alma collection.",
        )
      : [...seo("Shop", "The Teatro Del Alma collection."), { name: "robots", content: "noindex" }],
  }),
  component: ProductPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { t, locale } = useI18n();
  const { data } = useSuspenseQuery(productQuery(slug));
  const { product, siblings } = data;
  const cart = useCart();
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  const name = pick(locale, product.name, product.name_fr);
  const color = product.color ? pick(locale, product.color, product.color_fr) : null;
  const soldOut = product.stock !== null && product.stock <= 0;
  const maxQty = product.stock !== null ? Math.max(1, Math.min(MAX_QUANTITY, product.stock)) : MAX_QUANTITY;
  const hasSizes = product.sizes.length > 0;
  const image = product.images[imageIndex] ?? product.images[0];

  const add = () => {
    if (hasSizes && !size) {
      setSizeError(true);
      return;
    }
    cart.add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      nameFr: product.name_fr,
      color: product.color,
      colorFr: product.color_fr,
      size: hasSizes ? size : null,
      price: product.price_mad,
      image: product.images[0] ?? null,
      quantity: qty,
    });
    toast.success(t.shop.added, { description: `${name}${size ? ` · ${size}` : ""} × ${qty}` });
  };

  return (
    <Container className="py-10 lg:py-16">
      <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t.shop.backToShop}
      </Link>

      <div className="mt-6 grid gap-10 md:grid-cols-[5fr_6fr] lg:gap-20">
        <div className="mx-auto w-full max-w-sm md:max-w-md">
          <div className="overflow-hidden border border-border bg-card">
            {image && (
              <img
                src={image}
                alt={`${name}${color ? `, ${color}` : ""}`}
                fetchPriority="high"
                width={864}
                height={1152}
                className="aspect-[3/4] w-full object-cover"
              />
            )}
          </div>
          {product.images.length > 1 && (
            <ul className="mt-3 flex gap-3">
              {product.images.map((src, i) => (
                <li key={src}>
                  <button
                    type="button"
                    onClick={() => setImageIndex(i)}
                    aria-label={`${t.common.photo} ${i + 1}`}
                    aria-pressed={i === imageIndex}
                    className={cn("block size-16 overflow-hidden border", i === imageIndex ? "border-gold" : "border-border")}
                  >
                    <img src={src} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="md:sticky md:top-28 md:self-start">
          <p className="eyebrow text-gold">{t.shop.categories[product.category as keyof typeof t.shop.categories] ?? product.category}</p>
          <h1 className="mt-4 text-3xl leading-tight uppercase lg:text-4xl">{name}</h1>
          <p className="mt-4 text-2xl font-medium">{formatPrice(product.price_mad, t.common.currency)}</p>

          {siblings.length > 1 && (
            <div className="mt-8">
              <p className="text-xs font-medium uppercase tracking-[0.16em]">
                {t.shop.colour}: <span className="text-muted-foreground">{color}</span>
              </p>
              <ul className="mt-3 flex gap-3">
                {siblings.map((s) => (
                  <li key={s.id}>
                    <Link
                      to="/shop/$slug"
                      params={{ slug: s.slug }}
                      aria-label={s.color ? pick(locale, s.color, s.color_fr) : s.name}
                      aria-current={s.id === product.id ? "true" : undefined}
                      className={cn(
                        "flex size-11 items-center justify-center rounded-full border transition-colors",
                        s.id === product.id ? "border-gold" : "border-border hover:border-foreground/60",
                      )}
                    >
                      <span className="size-7 rounded-full border border-foreground/20" style={{ backgroundColor: s.color_hex ?? undefined }} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <p id="size-label" className="text-xs font-medium uppercase tracking-[0.16em]">
              {t.shop.size}
            </p>
            {hasSizes ? (
              <div role="radiogroup" aria-labelledby="size-label" className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={size === s}
                    onClick={() => {
                      setSize(s);
                      setSizeError(false);
                    }}
                    className={cn(
                      "h-12 min-w-14 border px-4 text-sm font-medium transition-colors",
                      size === s ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/60",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{t.shop.oneSize}</p>
            )}
            {sizeError && (
              <p role="alert" className="mt-3 text-sm text-ember">
                {t.shop.chooseSize}
              </p>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-end gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em]">{t.shop.quantity}</p>
              <div className="mt-3 flex h-13 items-center border border-border">
                <button type="button" aria-label={t.cart.decrease} disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex size-12 items-center justify-center disabled:opacity-40">
                  <Minus className="size-4" />
                </button>
                <span aria-live="polite" className="w-10 text-center text-sm font-medium">{qty}</span>
                <button type="button" aria-label={t.cart.increase} disabled={qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="flex size-12 items-center justify-center disabled:opacity-40">
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
            <Button size="lg" className="min-w-52 flex-1" disabled={soldOut} onClick={add}>
              {soldOut ? t.shop.outOfStock : t.shop.addToCart}
            </Button>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {soldOut
              ? t.shop.outOfStock
              : product.stock !== null && product.stock <= 5
                ? fill(t.shop.lowStock, { n: product.stock })
                : t.shop.inStock}
          </p>

          <dl className="mt-10 divide-y divide-border border-y border-border text-sm">
            {product.description && (
              <div className="py-5">
                <dt className="eyebrow text-muted-foreground">{t.shop.details}</dt>
                <dd className="mt-3 leading-relaxed text-foreground/85">{pick(locale, product.description, product.description_fr)}</dd>
              </div>
            )}
            <div className="py-5">
              <dt className="eyebrow text-muted-foreground">{t.shop.cod}</dt>
              <dd className="mt-3 leading-relaxed text-foreground/85">{t.shop.codBody}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Container>
  );
}
