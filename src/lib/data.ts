import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
export type Product = Tables["products"]["Row"];
export type Publication = Tables["publications"]["Row"];
export type EventRow = Tables["events"]["Row"];
export type SiteSettings = Tables["site_settings"]["Row"];
export type Order = Tables["orders"]["Row"];
export type OrderItem = Tables["order_items"]["Row"];
export type MembershipApplication = Tables["membership_applications"]["Row"];
export type Submission = Tables["submissions"]["Row"];
export type EventRegistration = Tables["event_registrations"]["Row"];

const STALE = 60_000;

/** The catalogue is small and curated by hand; 200 is far above what the shop holds. */
export const productsQuery = queryOptions({
  queryKey: ["products"],
  staleTime: STALE,
  queryFn: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .order("sort_order")
      .order("id")
      .limit(200);
    if (error) throw error;
    return data;
  },
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["products", slug],
    staleTime: STALE,
    queryFn: async (): Promise<{ product: Product; siblings: Product[] }> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      let siblings: Product[] = [];
      if (data.group_key) {
        const res = await supabase
          .from("products")
          .select("*")
          .eq("group_key", data.group_key)
          .eq("is_published", true)
          .order("sort_order");
        if (res.error) throw res.error;
        siblings = res.data;
      }
      return { product: data, siblings };
    },
  });

export const PUBLICATIONS_PAGE = 60;

export const publicationsQuery = queryOptions({
  queryKey: ["publications"],
  staleTime: STALE,
  queryFn: async (): Promise<Publication[]> => {
    const { data, error } = await supabase
      .from("publications")
      .select("*")
      .eq("status", "published")
      .order("sort_order")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(PUBLICATIONS_PAGE);
    if (error) throw error;
    return data;
  },
});

export const publicationQuery = (slug: string) =>
  queryOptions({
    queryKey: ["publications", slug],
    staleTime: STALE,
    queryFn: async (): Promise<Publication> => {
      const { data, error } = await supabase
        .from("publications")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

export const eventsQuery = queryOptions({
  queryKey: ["events"],
  staleTime: STALE,
  queryFn: async (): Promise<EventRow[]> => {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .neq("status", "draft")
      .order("starts_at", { ascending: false, nullsFirst: false })
      .order("id")
      .limit(200);
    if (error) throw error;
    return data;
  },
});

export const eventQuery = (slug: string) =>
  queryOptions({
    queryKey: ["events", slug],
    staleTime: STALE,
    queryFn: async (): Promise<EventRow> => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("slug", slug)
        .neq("status", "draft")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  staleTime: STALE,
  queryFn: async (): Promise<SiteSettings | null> => {
    const { data, error } = await supabase.from("site_settings").select("*").maybeSingle();
    if (error) throw error;
    return data;
  },
});

/** Upcoming events soonest first; an event without a date goes last. */
export function splitEvents(events: readonly EventRow[]): { upcoming: EventRow[]; past: EventRow[] } {
  const upcoming = events
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => (a.starts_at ?? "9999").localeCompare(b.starts_at ?? "9999"));
  const past = events.filter((e) => e.status === "past" || e.status === "cancelled");
  return { upcoming, past };
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Home page selection: one piece from each category first, then the rest, kept in shop order. */
export function featuredProducts<T extends { category: string }>(products: readonly T[], count = 4): T[] {
  const seen = new Set<string>();
  const firsts = products.filter((p) => {
    if (seen.has(p.category)) return false;
    seen.add(p.category);
    return true;
  });
  const rest = products.filter((p) => !firsts.includes(p));
  const chosen = [...firsts, ...rest].slice(0, count);
  return products.filter((p) => chosen.includes(p));
}
