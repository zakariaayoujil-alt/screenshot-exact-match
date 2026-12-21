import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, X } from "lucide-react";

import { Container, DeliveryValue, EmptyState } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { lineKey, MAX_QUANTITY, orderTotal } from "@/lib/cart-math";
import { settingsQuery } from "@/lib/data";
import { formatPrice, pick, useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [...seo("Cart", "Your Theatro Del Alma cart."), { name: "robots", content: "noindex" }] }),
  component: CartPage,
});

function CartPage() {
  const { t, locale } = useI18n();
  const cart = useCart();
  const { data: settings } = useQuery(settingsQuery);
  const fee = settings?.delivery_fee_mad ?? null;

  return (
    <Container className="py-14 lg:py-20">
      <h1 className="text-4xl uppercase lg:text-5xl">{t.cart.title}</h1>

      {!cart.ready ? (
        <p className="mt-10 text-sm text-muted-foreground">{t.common.loading}</p>
      ) : cart.lines.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={t.cart.empty}>
            <Button asChild>
              <Link to="/shop">{t.cart.emptyCta}</Link>
            </Button>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[7fr_4fr] lg:gap-20">
          <ul className="divide-y divide-border border-y border-border">
            {cart.lines.map((l) => {
              const key = lineKey(l);
              const name = pick(locale, l.name, l.nameFr);
              return (
                <li key={key} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-5 py-6 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
                  <Link to="/shop/$slug" params={{ slug: l.slug }} className="block aspect-[3/4] overflow-hidden bg-card">
                    {l.image && <img src={l.image} alt="" loading="lazy" className="size-full object-cover" />}
                  </Link>
                  <div className="min-w-0">
                    <Link to="/shop/$slug" params={{ slug: l.slug }} className="font-medium hover:text-gold">
                      {name}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[l.color ? pick(locale, l.color, l.colorFr) : null, l.size].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{formatPrice(l.price, t.common.currency)}</p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="flex h-11 items-center border border-border">
                        <button type="button" aria-label={`${t.cart.decrease}: ${name}`} disabled={l.quantity <= 1} onClick={() => cart.setQty(key, l.quantity - 1)} className="flex size-11 items-center justify-center disabled:opacity-40">
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm">{l.quantity}</span>
                        <button type="button" aria-label={`${t.cart.increase}: ${name}`} disabled={l.quantity >= MAX_QUANTITY} onClick={() => cart.setQty(key, l.quantity + 1)} className="flex size-11 items-center justify-center disabled:opacity-40">
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <button type="button" onClick={() => cart.remove(key)} className="inline-flex min-h-11 items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground">
                        <X aria-hidden="true" className="size-3.5" />
                        {t.cart.remove}
                        <span className="sr-only">: {name}</span>
                      </button>
                    </div>
                  </div>
                  <p className="col-start-2 text-sm font-medium sm:col-start-3 sm:text-right">{formatPrice(l.price * l.quantity, t.common.currency)}</p>
                </li>
              );
            })}
          </ul>

          <aside className="h-fit bg-card p-7 lg:sticky lg:top-28">
            <dl className="space-y-4 text-sm">
              <div className="flex justify-between gap-6">
                <dt className="text-muted-foreground">{t.cart.subtotal}</dt>
                <dd>{formatPrice(cart.subtotal, t.common.currency)}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-muted-foreground">{t.cart.delivery}</dt>
                <dd className="text-right"><DeliveryValue fee={fee} /></dd>
              </div>
              <div className="flex justify-between gap-6 border-t border-border pt-4 text-base font-medium">
                <dt>{t.cart.total}</dt>
                <dd>{formatPrice(orderTotal(cart.lines, fee), t.common.currency)}</dd>
              </div>
            </dl>
            <Button asChild size="lg" className="mt-7 w-full">
              <Link to="/checkout">{t.cart.checkout}</Link>
            </Button>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t.shop.codBody}</p>
            <Link to="/shop" className="mt-5 inline-flex min-h-11 items-center text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground">
              {t.cart.continue}
            </Link>
          </aside>
        </div>
      )}
    </Container>
  );
}
