import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Container, DeliveryValue, EmptyState } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { formatPrice, pick, useI18n } from "@/lib/i18n";
import { LAST_ORDER_KEY, parsePlacedOrder, type PlacedOrder } from "@/lib/order";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/order-confirmed")({
  head: () => ({ meta: [...seo("Order received", "Your Theatro Del Alma order has been received."), { name: "robots", content: "noindex" }] }),
  component: OrderConfirmed,
});

function OrderConfirmed() {
  const { t, locale } = useI18n();
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrder(parsePlacedOrder(window.sessionStorage.getItem(LAST_ORDER_KEY)));
    setReady(true);
  }, []);

  if (!ready) return <Container className="py-24 text-sm text-muted-foreground">{t.common.loading}</Container>;

  if (!order) {
    return (
      <Container className="py-20">
        <EmptyState title={t.checkout.noOrder}>
          <Button asChild>
            <Link to="/shop">{t.cart.emptyCta}</Link>
          </Button>
        </EmptyState>
      </Container>
    );
  }

  return (
    <Container className="max-w-2xl py-16 lg:py-24">
      <p className="eyebrow text-gold">{t.checkout.confirmedEyebrow}</p>
      <h1 className="mt-5 text-5xl uppercase lg:text-6xl">{t.checkout.confirmedTitle}</h1>
      <p className="mt-6 text-base leading-relaxed text-foreground/85">{t.checkout.confirmedBody}</p>

      <div className="mt-10 bg-card p-7">
        <p className="eyebrow text-muted-foreground">{t.checkout.orderNumber}</p>
        <p className="mt-2 font-display text-2xl tracking-[0.1em]">{order.order_number}</p>
        <ul className="mt-6 divide-y divide-border border-y border-border text-sm">
          {order.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-6 py-4">
              <span>
                {pick(locale, i.name, i.name_fr)}
                <span className="text-muted-foreground"> {[i.color, i.size, `× ${i.quantity}`].filter(Boolean).join(" · ")}</span>
              </span>
              <span>{formatPrice(i.unit_price_mad * i.quantity, t.common.currency)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-6">
            <dt className="text-muted-foreground">{t.cart.delivery}</dt>
            <dd className="text-right"><DeliveryValue fee={order.delivery_fee_mad} /></dd>
          </div>
          <div className="flex justify-between gap-6 text-base font-medium">
            <dt>{t.checkout.payOnDelivery}</dt>
            <dd>{formatPrice(order.total_mad, t.common.currency)}</dd>
          </div>
        </dl>
      </div>
      <Button asChild variant="outline" className="mt-10">
        <Link to="/shop">{t.cart.continue}</Link>
      </Button>
    </Container>
  );
}
