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
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { slugify, type Publication } from "@/lib/data";
import { PUBLICATION_CATEGORIES, publicationCategoriesFor, type PublicationCategory } from "@/lib/permissions";

export const Route = createFileRoute("/admin/publications")({
  component: () => (
    <RequireArea area="publications">
      <Publications />
    </RequireArea>
  ),
});

type Form = {
  id: string | null;
  title: string; title_fr: string; slug: string; category: PublicationCategory;
  excerpt: string; excerpt_fr: string; body: string; body_fr: string;
  cover: string[]; gallery: string[]; video: string[]; published_at: string; status: "draft" | "published"; sort_order: string;
};

function blank(category: PublicationCategory): Form {
  return {
    id: null, title: "", title_fr: "", slug: "", category, excerpt: "", excerpt_fr: "", body: "", body_fr: "",
    cover: [], gallery: [], video: [], published_at: "", status: "draft", sort_order: "0",
  };
}

function toForm(p: Publication): Form {
  return {
    id: p.id, title: p.title, title_fr: p.title_fr ?? "", slug: p.slug,
    category: (PUBLICATION_CATEGORIES as readonly string[]).includes(p.category) ? (p.category as PublicationCategory) : "community",
    excerpt: p.excerpt, excerpt_fr: p.excerpt_fr ?? "", body: p.body, body_fr: p.body_fr ?? "",
    cover: p.cover_url ? [p.cover_url] : [], gallery: p.gallery, video: p.video_url ? [p.video_url] : [],
    published_at: p.published_at ?? "", status: p.status === "published" ? "published" : "draft", sort_order: String(p.sort_order),
  };
}

function Publications() {
  const qc = useQueryClient();
  const { roles } = useAuth();
  const categories = publicationCategoriesFor(roles);
  const [form, setForm] = useState<Form | null>(null);
  const [limit, setLimit] = useState(50);

  const list = useQuery({
    queryKey: ["admin", "publications", limit],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("publications")
        .select("*", { count: "exact" })
        .order("sort_order")
        .order("created_at", { ascending: false })
        .order("id")
        .range(0, limit - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: (prev) => prev,
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await qc.invalidateQueries({ queryKey: ["publications"] });
  };

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const slug = slugify(f.slug || f.title);
      if (!f.title.trim()) throw new Error("validation:Give the publication a title.");
      if (!slug) throw new Error("validation:Give the publication an address (slug).");
      const row = {
        title: f.title.trim(), title_fr: f.title_fr.trim() || null, slug, category: f.category,
        excerpt: f.excerpt.trim(), excerpt_fr: f.excerpt_fr.trim() || null, body: f.body.trim(), body_fr: f.body_fr.trim() || null,
        cover_url: f.cover[0] ?? null, gallery: f.gallery, video_url: f.video[0] ?? null,
        published_at: f.published_at || null, status: f.status, sort_order: Number(f.sort_order) || 0, updated_at: new Date().toISOString(),
      };
      const res = f.id ? await supabase.from("publications").update(row).eq("id", f.id) : await supabase.from("publications").insert(row);
      if (res.error) throw res.error;
    },
    onSuccess: async () => {
      setForm(null);
      toast.success("Publication saved.");
      await refresh();
    },
    onError: (e: Error) => toast.error(e.message.startsWith("validation:") ? e.message.slice(11) : describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("publications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Publication deleted.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const first = categories[0];

  return (
    <>
      <AdminHeader title="Publications" description="The Discover journal. Drafts stay private until you publish them.">
        {first && (
          <Button onClick={() => setForm(blank(first))}>
            <Plus aria-hidden="true" /> New publication
          </Button>
        )}
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.rows.length === 0 ? (
        <Empty>No publication yet.</Empty>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {list.data.rows.map((p) => {
              const mine = categories.includes(p.category as PublicationCategory);
              return (
                <li key={p.id} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-4 py-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
                  <div className="aspect-[4/5] overflow-hidden bg-card">{p.cover_url && <img src={p.cover_url} alt="" loading="lazy" className="size-full object-cover" />}</div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span>{p.category}</span>
                      <span>{p.gallery.length} photos</span>
                      {p.status === "published" ? <Badge tone="gold">Published</Badge> : <Badge>Draft</Badge>}
                    </p>
                  </div>
                  {mine && (
                    <div className="col-span-2 flex gap-1 sm:col-span-1">
                      <Button size="sm" variant="ghost" onClick={() => setForm(toForm(p))}>Edit<span className="sr-only">: {p.title}</span></Button>
                      <ConfirmDelete what={p.title} onConfirm={() => remove.mutate(p.id)} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {list.data.rows.length < list.data.total && (
            <Button variant="outline" className="mt-6" onClick={() => setLimit((l) => l + 50)}>Show more</Button>
          )}
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg normal-case tracking-normal">{form?.id ? "Edit publication" : "New publication"}</DialogTitle>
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
                <TextField label="Title" required value={form.title} onChange={(v) => set("title", v)} />
                <TextField label="Title (French)" value={form.title_fr} onChange={(v) => set("title_fr", v)} />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <Labeled label="Category">
                  {(id) => (
                    <Select value={form.category} onValueChange={(v) => set("category", v as PublicationCategory)}>
                      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                      <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </Labeled>
                <Labeled label="Status">
                  {(id) => (
                    <Select value={form.status} onValueChange={(v) => set("status", v === "published" ? "published" : "draft")}>
                      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </Labeled>
                <TextField label="Date shown" type="date" value={form.published_at} onChange={(v) => set("published_at", v)} hint="Optional." />
              </div>
              <TextField label="Summary" multiline rows={2} value={form.excerpt} onChange={(v) => set("excerpt", v)} />
              <TextField label="Summary (French)" multiline rows={2} value={form.excerpt_fr} onChange={(v) => set("excerpt_fr", v)} />
              <TextField label="Text" multiline rows={6} value={form.body} onChange={(v) => set("body", v)} />
              <TextField label="Text (French)" multiline rows={6} value={form.body_fr} onChange={(v) => set("body_fr", v)} />
              <MediaUpload label="Cover picture" folder="publications" values={form.cover} onChange={(v) => set("cover", v)} />
              <MediaUpload label="Gallery" folder="publications" multiple values={form.gallery} onChange={(v) => set("gallery", v)} />
              <MediaUpload label="Video" folder="publications" kind="video" values={form.video} onChange={(v) => set("video", v)} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Address (slug)" value={form.slug} onChange={(v) => set("slug", v)} hint="Empty = made from the title." />
                <TextField label="Position" type="number" value={form.sort_order} onChange={(v) => set("sort_order", v)} hint="Lower numbers come first." />
              </div>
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
