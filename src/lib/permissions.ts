import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export const ALL_ROLES: readonly AppRole[] = [
  "super_admin",
  "theatre_manager",
  "music_manager",
  "store_manager",
  "media_editor",
  "application_manager",
  "technical_maintainer",
];

export type AdminArea =
  | "products"
  | "orders"
  | "publications"
  | "events"
  | "applications"
  | "submissions"
  | "team"
  | "settings"
  | "system";

/**
 * Which roles may open which part of the dashboard. The database enforces the same rules on
 * every read and write; this table only decides what the dashboard offers.
 */
export const AREA_ROLES: Record<AdminArea, readonly AppRole[]> = {
  products: ["super_admin", "store_manager"],
  orders: ["super_admin", "store_manager"],
  publications: ["super_admin", "media_editor", "theatre_manager", "music_manager"],
  events: ["super_admin", "theatre_manager", "music_manager"],
  applications: ["super_admin", "application_manager"],
  submissions: ["super_admin", "media_editor"],
  team: ["super_admin"],
  settings: ["super_admin"],
  system: ["super_admin", "technical_maintainer"],
};

export function canAccess(roles: readonly AppRole[], area: AdminArea): boolean {
  return AREA_ROLES[area].some((r) => roles.includes(r));
}

export function allowedAreas(roles: readonly AppRole[]): AdminArea[] {
  return (Object.keys(AREA_ROLES) as AdminArea[]).filter((a) => canAccess(roles, a));
}

/** Publication categories a person may write in. */
export function publicationCategoriesFor(roles: readonly AppRole[]): readonly PublicationCategory[] {
  if (roles.includes("super_admin") || roles.includes("media_editor")) return PUBLICATION_CATEGORIES;
  const out: PublicationCategory[] = [];
  if (roles.includes("theatre_manager")) out.push("theatre");
  if (roles.includes("music_manager")) out.push("music");
  return out;
}

/** Event domains a person may manage. */
export function eventDomainsFor(roles: readonly AppRole[]): readonly EventDomain[] {
  if (roles.includes("super_admin")) return EVENT_DOMAINS;
  const out: EventDomain[] = [];
  if (roles.includes("theatre_manager")) out.push("theatre");
  if (roles.includes("music_manager")) out.push("music");
  return out;
}

export const PUBLICATION_CATEGORIES = [
  "theatre",
  "music",
  "photography",
  "poetry",
  "interviews",
  "stories",
  "community",
] as const;
export type PublicationCategory = (typeof PUBLICATION_CATEGORIES)[number];

export const EVENT_DOMAINS = ["general", "theatre", "music"] as const;
export type EventDomain = (typeof EVENT_DOMAINS)[number];

export const PRODUCT_CATEGORIES = ["hoodies", "tshirts", "caps", "accessories"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const SUBMISSION_CATEGORIES = [
  "poetry",
  "photography",
  "music",
  "theatre",
  "article",
  "video",
] as const;
export type SubmissionCategory = (typeof SUBMISSION_CATEGORIES)[number];

export const MEMBERSHIP_TYPES = ["ensa", "student", "global"] as const;
export type MembershipType = (typeof MEMBERSHIP_TYPES)[number];

export const ARTISTIC_DOMAINS = [
  "theatre",
  "music",
  "writing",
  "photography",
  "design",
  "media",
  "other",
] as const;
export type ArtisticDomain = (typeof ARTISTIC_DOMAINS)[number];

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const EVENT_STATUSES = ["draft", "upcoming", "past", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

/** Where an approved submission lands as a draft publication. */
export const SUBMISSION_TO_PUBLICATION: Record<SubmissionCategory, PublicationCategory> = {
  poetry: "poetry",
  photography: "photography",
  music: "music",
  theatre: "theatre",
  article: "stories",
  video: "community",
};
