import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, Badge, ConfirmDelete, describeError, Empty, Labeled, LoadError, Loading, MediaUpload, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { slugify, type Product } from "@/lib/data";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/lib/permissions";

export const Route = createFileRoute("/admin/products")({
  component: () => (
    <RequireArea area="products">
      <Products />
    </RequireArea>
  ),
});

type Form = {
  id: string | null;
  name: string; name_fr: string; slug: string; category: ProductCategory; price: string;
  color: string; color_fr: string; color_hex: string; group_key: string; sizes: string; stock: string;
  images: string[]; description: string; description_fr: string; is_published: boolean; sort_order: string;
};

const BLANK: Form = {
  id: null, name: "", name_fr: "", slug: "", category: "hoodies", price: "", color: "", color_fr: "", color_hex: "",
  group_key: "", sizes: "S, M, L, XL", stock: "", images: [], description: "", description_fr: "", is_published: false, sort_order: "0",
};

function toForm(p: Product): Form {
  return {
    id: p.id, name: p.name, name_fr: p.name_fr ?? "", slug: p.slug,
    category: (PRODUCT_CATEGORIES as readonly string[]).includes(p.category) ? (p.category as ProductCategory) : "accessories",
    price: String(p.price_mad), color: p.color ?? "", color_fr: p.color_fr ?? "", color_hex: p.color_hex ?? "",
    group_key: p.group_key ?? "", sizes: p.sizes.join(", "), stock: p.stock === null ? "" : String(p.stock),
    images: p.images, description: p.description, description_fr: p.description_fr ?? "", is_published: p.is_published,
    sort_order: String(p.sort_order),
  };
}

function Products() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form | null>(null);
  const list = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("sort_order").order("id").limit(500);
      if (error) throw error;
      return data;
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await qc.invalidateQueries({ queryKey: ["products"] });
  };

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const price = Number(f.price);
      const stock = f.stock.trim() === "" ? null : Number(f.stock);
      const slug = slugify(f.slug || `${f.name} ${f.color}`);
      if (!f.name.trim()) throw new Error("validation:Give the product a name.");
      if (!slug) throw new Error("validation:Give the product an address (slug).");
      if (!Number.isInteger(price) || price < 0) throw new Error("validation:The price must be a whole number of dirhams.");
      if (stock !== null && (!Number.isInteger(stock) || stock < 0)) throw new Error("validation:Stock must be a whole number, or empty.");
      if (f.color_hex && !/^#[0-9a-fA-F]{6}$/.test(f.color_hex)) throw new Error("validation:The colour code looks like #EDE6D8.");
      const row = {
        name: f.name.trim(), name_fr: f.name_fr.trim() || null, slug, category: f.category, price_mad: price,
        color: f.color.trim() || null, color_fr: f.color_fr.trim() || null, color_hex: f.color_hex || null,
        group_key: f.group_key.trim() ? slugify(f.group_key) : null,
        sizes: f.sizes.split(",").map((s) => s.trim()).filter(Boolean),
        stock, images: f.images, description: f.description.trim(), description_fr: f.description_fr.trim() || null,
        is_published: f.is_published, sort_order: Number(f.sort_order) || 0, updated_at: new Date().toISOString(),
      };
      const res = f.id ? await supabase.from("products").update(row).eq("id", f.id) : await supabase.from("products").insert(row);
      if (res.error) throw res.error;
    },
    onSuccess: async () => {
      setForm(null);
      toast.success("Product saved.");
      await refresh();
    },
    onError: (e: Error) => toast.error(e.message.startsWith("validation:") ? e.message.slice(11) : describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Product deleted.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <>
      <AdminHeader title="Products" description="The shop catalogue. A product shows in the shop only once it is published.">
        <Button onClick={() => setForm(BLANK)}>
          <Plus aria-hidden="true" /> Add product
        </Button>
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.length === 0 ? (
        <Empty>No product yet.</Empty>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {list.data.map((p) => (
            <li key={p.id} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-4 py-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
              <div className="aspect-[3/4] overflow-hidden bg-card">{p.images[0] && <img src={p.images[0]} alt="" loading="lazy" className="size-full object-cover" />}</div>
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}{p.color ? ` · ${p.color}` : ""}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span>{p.price_mad} DH</span>
                  <span>{p.category}</span>
                  <span>{p.stock === null ? "Stock not tracked" : `${p.stock} in stock`}</span>
                  {p.is_published ? <Badge tone="gold">Published</Badge> : <Badge>Hidden</Badge>}
                </p>
              </div>
              <div className="col-span-2 flex gap-1 sm:col-span-1">
                <Button size="sm" variant="ghost" onClick={() => setForm(toForm(p))}>Edit<span className="sr-only">: {p.name}</span></Button>
                <ConfirmDelete what={`${p.name}${p.color ? ` (${p.color})` : ""}`} onConfirm={() => remove.mutate(p.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg normal-case tracking-normal">{form?.id ? "Edit product" : "Add product"}</DialogTitle>
            <DialogDescription>French fields are optional; English is shown when they are empty.</DialogDescription>
          </DialogHeader>
          {form && (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(form);
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Name" required value={form.name} onChange={(v) => set("name", v)} />
                <TextField label="Name (French)" value={form.name_fr} onChange={(v) => set("name_fr", v)} />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <Labeled label="Category">
                  {(id) => (
                    <Select value={form.category} onValueChange={(v) => set("category", v as ProductCategory)}>
                      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                      <SelectContent>{PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </Labeled>
                <TextField label="Price (DH)" required type="number" value={form.price} onChange={(v) => set("price", v)} />
                <TextField label="Stock" type="number" value={form.stock} onChange={(v) => set("stock", v)} hint="Empty = not tracked." />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField label="Colour" value={form.color} onChange={(v) => set("color", v)} />
                <TextField label="Colour (French)" value={form.color_fr} onChange={(v) => set("color_fr", v)} />
                <TextField label="Colour code" value={form.color_hex} onChange={(v) => set("color_hex", v)} placeholder="#EDE6D8" />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Sizes" value={form.sizes} onChange={(v) => set("sizes", v)} hint="Separated by commas. Empty = one size." />
                <TextField label="Colour group" value={form.group_key} onChange={(v) => set("group_key", v)} hint="Same word on each colour of one design links them." />
              </div>
              <MediaUpload label="Photos" folder="products" multiple values={form.images} onChange={(v) => set("images", v)} />
              <TextField label="Description" multiline value={form.description} onChange={(v) => set("description", v)} />
              <TextField label="Description (French)" multiline value={form.description_fr} onChange={(v) => set("description_fr", v)} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Address (slug)" value={form.slug} onChange={(v) => set("slug", v)} hint="Empty = made from the name and colour." />
                <TextField label="Position in the shop" type="number" value={form.sort_order} onChange={(v) => set("sort_order", v)} hint="Lower numbers come first." />
              </div>
              <Labeled label="Published in the shop">
                {(id) => <Switch id={id} checked={form.is_published} onCheckedChange={(v) => set("is_published", v)} />}
              </Labeled>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
