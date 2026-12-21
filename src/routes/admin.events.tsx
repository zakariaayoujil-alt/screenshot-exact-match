import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, Badge, ConfirmDelete, dateTime, describeError, Empty, Labeled, LoadError, Loading, MediaUpload, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { slugify, type EventRow } from "@/lib/data";
import { EVENT_DOMAINS, EVENT_STATUSES, eventDomainsFor, type EventDomain, type EventStatus } from "@/lib/permissions";

export const Route = createFileRoute("/admin/events")({
  component: () => (
    <RequireArea area="events">
      <Events />
    </RequireArea>
  ),
});

type Form = {
  id: string | null;
  title: string; title_fr: string; slug: string; domain: EventDomain; status: EventStatus;
  starts_at: string; location: string; description: string; description_fr: string; poster: string[];
  registration_open: boolean; registration_info: string; registration_info_fr: string;
};

function blank(domain: EventDomain): Form {
  return {
    id: null, title: "", title_fr: "", slug: "", domain, status: "draft", starts_at: "", location: "",
    description: "", description_fr: "", poster: [], registration_open: false, registration_info: "", registration_info_fr: "",
  };
}

/** Event times are kept as the time on the clock at the venue, with no time-zone shift. */
function toLocalInput(iso: string | null): string {
  return iso ? new Date(iso).toISOString().slice(0, 16) : "";
}

function venueTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));
}

function toForm(e: EventRow): Form {
  return {
    id: e.id, title: e.title, title_fr: e.title_fr ?? "", slug: e.slug,
    domain: (EVENT_DOMAINS as readonly string[]).includes(e.domain) ? (e.domain as EventDomain) : "general",
    status: (EVENT_STATUSES as readonly string[]).includes(e.status) ? (e.status as EventStatus) : "draft",
    starts_at: toLocalInput(e.starts_at), location: e.location ?? "", description: e.description, description_fr: e.description_fr ?? "",
    poster: e.poster_url ? [e.poster_url] : [], registration_open: e.registration_open,
    registration_info: e.registration_info ?? "", registration_info_fr: e.registration_info_fr ?? "",
  };
}

const TONE = { draft: "neutral", upcoming: "gold", past: "neutral", cancelled: "bad" } as const;

function Registrations({ event, onClose }: { event: EventRow; onClose: () => void }) {
  const list = useQuery({
    queryKey: ["admin", "registrations", event.id],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("event_registrations")
        .select("*", { count: "exact" })
        .eq("event_id", event.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(0, 499);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-sans text-lg normal-case tracking-normal">Registrations: {event.title}</DialogTitle>
          <DialogDescription>{list.data ? `${list.data.total} registered.` : "People who registered for this event."}</DialogDescription>
        </DialogHeader>
        {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.rows.length === 0 ? (
          <Empty>Nobody has registered yet.</Empty>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {list.data.rows.map((r) => (
              <li key={r.id} className="py-3">
                <p className="font-medium">{r.full_name}</p>
                <p className="break-all text-muted-foreground">{[r.email, r.phone].filter(Boolean).join(" · ")}</p>
                {r.message && <p className="mt-1 text-muted-foreground">{r.message}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{dateTime(r.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Events() {
  const qc = useQueryClient();
  const { roles } = useAuth();
  const domains = eventDomainsFor(roles);
  const [form, setForm] = useState<Form | null>(null);
  const [viewing, setViewing] = useState<EventRow | null>(null);

  const list = useQuery({
    queryKey: ["admin", "events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").order("created_at", { ascending: false }).order("id").limit(500);
      if (error) throw error;
      return data;
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await qc.invalidateQueries({ queryKey: ["events"] });
  };

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const slug = slugify(f.slug || f.title);
      if (!f.title.trim()) throw new Error("validation:Give the event a title.");
      if (!slug) throw new Error("validation:Give the event an address (slug).");
      if (f.status === "upcoming" && !f.starts_at) throw new Error("validation:An upcoming event needs a date and time.");
      const row = {
        title: f.title.trim(), title_fr: f.title_fr.trim() || null, slug, domain: f.domain, status: f.status,
        starts_at: f.starts_at ? `${f.starts_at.slice(0, 16)}:00Z` : null, location: f.location.trim() || null,
        description: f.description.trim(), description_fr: f.description_fr.trim() || null, poster_url: f.poster[0] ?? null,
        registration_open: f.registration_open, registration_info: f.registration_info.trim() || null,
        registration_info_fr: f.registration_info_fr.trim() || null, updated_at: new Date().toISOString(),
      };
      const res = f.id ? await supabase.from("events").update(row).eq("id", f.id) : await supabase.from("events").insert(row);
      if (res.error) throw res.error;
    },
    onSuccess: async () => {
      setForm(null);
      toast.success("Event saved.");
      await refresh();
    },
    onError: (e: Error) => toast.error(e.message.startsWith("validation:") ? e.message.slice(11) : describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Event deleted.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const first = domains[0];

  return (
    <>
      <AdminHeader title="Events" description="Drafts are private. Upcoming, past and cancelled events are shown on the site.">
        {first && (
          <Button onClick={() => setForm(blank(first))}>
            <Plus aria-hidden="true" /> New event
          </Button>
        )}
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.length === 0 ? (
        <Empty>No event yet.</Empty>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {list.data.map((e) => {
            const mine = domains.includes(e.domain as EventDomain);
            return (
              <li key={e.id} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-4 py-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
                <div className="aspect-[4/5] overflow-hidden bg-card">{e.poster_url && <img src={e.poster_url} alt="" loading="lazy" className="size-full object-cover" />}</div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{e.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <Badge tone={TONE[e.status as EventStatus] ?? "neutral"}>{e.status}</Badge>
                    <span>{e.domain}</span>
                    <span>{e.starts_at ? venueTime(e.starts_at) : "No date"}</span>
                    {e.registration_open && <span>Registration open</span>}
                  </p>
                </div>
                {mine && (
                  <div className="col-span-2 flex flex-wrap gap-1 sm:col-span-1">
                    <Button size="sm" variant="ghost" onClick={() => setViewing(e)}>Registrations<span className="sr-only">: {e.title}</span></Button>
                    <Button size="sm" variant="ghost" onClick={() => setForm(toForm(e))}>Edit<span className="sr-only">: {e.title}</span></Button>
                    <ConfirmDelete what={e.title} onConfirm={() => remove.mutate(e.id)} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {viewing && <Registrations event={viewing} onClose={() => setViewing(null)} />}

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg normal-case tracking-normal">{form?.id ? "Edit event" : "New event"}</DialogTitle>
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
              <div className="grid gap-5 sm:grid-cols-2">
                <Labeled label="Belongs to">
                  {(id) => (
                    <Select value={form.domain} onValueChange={(v) => set("domain", v as EventDomain)}>
                      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                      <SelectContent>{domains.map((d) => <SelectItem key={d} value={d}>{d === "general" ? "the whole club" : d}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </Labeled>
                <Labeled label="Status">
                  {(id) => (
                    <Select value={form.status} onValueChange={(v) => set("status", v as EventStatus)}>
                      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
                      <SelectContent>{EVENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </Labeled>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Date and time" type="datetime-local" value={form.starts_at} onChange={(v) => set("starts_at", v)} hint="The time at the venue." />
                <TextField label="Location" value={form.location} onChange={(v) => set("location", v)} />
              </div>
              <TextField label="Description" multiline rows={4} value={form.description} onChange={(v) => set("description", v)} />
              <TextField label="Description (French)" multiline rows={4} value={form.description_fr} onChange={(v) => set("description_fr", v)} />
              <MediaUpload label="Poster" folder="events" values={form.poster} onChange={(v) => set("poster", v)} />
              <Labeled label="Visitors can register on the site">
                {(id) => <Switch id={id} checked={form.registration_open} onCheckedChange={(v) => set("registration_open", v)} />}
              </Labeled>
              <TextField label="Registration information" multiline rows={2} value={form.registration_info} onChange={(v) => set("registration_info", v)} />
              <TextField label="Registration information (French)" multiline rows={2} value={form.registration_info_fr} onChange={(v) => set("registration_info_fr", v)} />
              <TextField label="Address (slug)" value={form.slug} onChange={(v) => set("slug", v)} hint="Empty = made from the title." />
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
