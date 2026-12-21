import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { check, compact, Field, FormError, type FieldErrors } from "@/components/site/form";
import { Container, DeliveryValue, EmptyState } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { lineKey, orderTotal } from "@/lib/cart-math";
import { settingsQuery } from "@/lib/data";
import { fill, formatPrice, pick, useI18n } from "@/lib/i18n";
import { LAST_ORDER_KEY } from "@/lib/order";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [...seo("Checkout", "Complete your Theatro Del Alma order."), { name: "robots", content: "noindex" }] }),
  component: Checkout,
});

type Fields = "name" | "phone" | "email" | "address" | "city" | "notes";
const EMPTY: Record<Fields, string> = { name: "", phone: "", email: "", address: "", city: "", notes: "" };

function Checkout() {
  const { t, locale } = useI18n();
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: settings } = useQuery(settingsQuery);
  const fee = settings?.delivery_fee_mad ?? null;
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (k: Fields) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const place = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("place_order", {
        _customer: {
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email.trim(),
          address: values.address.trim(),
          city: values.city.trim(),
          notes: values.notes.trim(),
          locale,
        },
        _items: cart.lines.map((l) => ({ product_id: l.productId, size: l.size ?? "", quantity: l.quantity })),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async (data) => {
      window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(data));
      cart.clear();
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await navigate({ to: "/order-confirmed" });
    },
    onError: (error: { message?: string }) => {
      const message = error.message ?? "";
      const stock = /out_of_stock:(.+)$/.exec(message);
      if (stock?.[1]) setFormError(fill(t.checkout.outOfStock, { name: stock[1] }));
      else if (/product_unavailable|invalid_size/.test(message)) setFormError(t.checkout.unavailable);
      else setFormError(t.errors.generic);
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const found = compact<Fields>({
      name: check.text(values.name, 2, 120),
      phone: check.phone(values.phone),
      email: check.email(values.email, false),
      address: check.text(values.address, 5, 300),
      city: check.text(values.city, 2, 80),
      notes: check.text(values.notes, 0, 500, false),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    place.mutate();
  };

  if (cart.ready && cart.lines.length === 0 && !place.isSuccess) {
    return (
      <Container className="py-14 lg:py-20">
        <h1 className="text-4xl uppercase lg:text-5xl">{t.checkout.title}</h1>
        <div className="mt-10">
          <EmptyState title={t.cart.empty}>
            <Button asChild>
              <Link to="/shop">{t.cart.emptyCta}</Link>
            </Button>
          </EmptyState>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-14 lg:py-20">
      <h1 className="text-4xl uppercase lg:text-5xl">{t.checkout.title}</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[7fr_4fr] lg:gap-20">
        <form noValidate onSubmit={onSubmit} className="space-y-6">
          <h2 className="font-sans text-sm font-medium uppercase tracking-[0.2em] text-gold">{t.checkout.contact}</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.checkout.name} error={errors.name}>
              {(p) => <Input {...p} autoComplete="name" value={values.name} onChange={set("name")} />}
            </Field>
            <Field label={t.checkout.phone} error={errors.phone} hint={t.checkout.phoneHint}>
              {(p) => <Input {...p} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} />}
            </Field>
          </div>
          <Field label={t.checkout.email} error={errors.email} optional>
            {(p) => <Input {...p} type="email" autoComplete="email" value={values.email} onChange={set("email")} />}
          </Field>
          <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
            <Field label={t.checkout.address} error={errors.address}>
              {(p) => <Input {...p} autoComplete="street-address" value={values.address} onChange={set("address")} />}
            </Field>
            <Field label={t.checkout.city} error={errors.city}>
              {(p) => <Input {...p} autoComplete="address-level2" value={values.city} onChange={set("city")} />}
            </Field>
          </div>
          <Field label={t.checkout.notes} error={errors.notes} optional>
            {(p) => <Textarea {...p} rows={3} value={values.notes} onChange={set("notes")} />}
          </Field>

          <div className="border border-border p-5">
            <h2 className="font-sans text-sm font-medium uppercase tracking-[0.2em] text-gold">{t.checkout.payment}</h2>
            <p className="mt-3 font-medium">{t.shop.cod}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t.shop.codBody}</p>
          </div>

          {formError && <FormError>{formError}</FormError>}
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={place.isPending || !cart.ready}>
            {place.isPending ? t.checkout.placing : t.checkout.place}
          </Button>
        </form>

        <aside className="h-fit bg-card p-7 lg:sticky lg:top-28">
          <h2 className="font-sans text-sm font-medium uppercase tracking-[0.2em]">{t.checkout.summary}</h2>
          <ul className="mt-5 divide-y divide-border">
            {cart.lines.map((l) => (
              <li key={lineKey(l)} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 py-4 text-sm">
                <div className="aspect-[3/4] overflow-hidden bg-background">{l.image && <img src={l.image} alt="" className="size-full object-cover" />}</div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{pick(locale, l.name, l.nameFr)}</p>
                  <p className="text-muted-foreground">
                    {[l.color ? pick(locale, l.color, l.colorFr) : null, l.size, `× ${l.quantity}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p>{formatPrice(l.price * l.quantity, t.common.currency)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-3 border-t border-border pt-5 text-sm">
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
        </aside>
      </div>
    </Container>
  );
}
