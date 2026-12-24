import { describe, expect, it } from "vitest";

import { splitEvents, type EventRow } from "@/lib/data";
import { canDeleteAccount, MIN_PASSWORD, newAccountInput } from "@/lib/accounts";
import { ALL_ROLES, AREA_ROLES, allowedAreas, canAccess, eventDomainsFor, publicationCategoriesFor } from "@/lib/permissions";
import { submissionFileProblem } from "@/lib/uploads";

describe("roles", () => {
  it("gives the president every part of the dashboard", () => {
    expect(allowedAreas(["super_admin"])).toEqual(["publications", "events", "applications", "submissions", "team", "settings", "system"]);
  });

  it("keeps the technical maintainer out of content and people", () => {
    expect(allowedAreas(["technical_maintainer"])).toEqual(["system"]);
  });

  it("has no store: no dashboard area and no role that can be given for products or orders", () => {
    expect(allowedAreas(["store_manager"])).toEqual([]);
    expect(ALL_ROLES).not.toContain("store_manager");
    expect(Object.keys(AREA_ROLES)).not.toContain("products");
    expect(Object.keys(AREA_ROLES)).not.toContain("orders");
  });

  it("lets only the president manage roles and settings", () => {
    for (const role of ["media_editor", "application_manager", "theatre_manager", "music_manager", "technical_maintainer"] as const) {
      expect(canAccess([role], "team")).toBe(false);
      expect(canAccess([role], "settings")).toBe(false);
    }
  });

  it("keeps theatre and music managers in their own domain", () => {
    expect(publicationCategoriesFor(["theatre_manager"])).toEqual(["theatre"]);
    expect(eventDomainsFor(["music_manager"])).toEqual(["music"]);
    expect(canAccess(["music_manager"], "submissions")).toBe(false);
  });

  it("gives someone without a role nothing", () => {
    expect(allowedAreas([])).toEqual([]);
  });
});

describe("events", () => {
  const event = (status: string, starts_at: string | null): EventRow =>
    ({ id: status + String(starts_at), status, starts_at }) as EventRow;

  it("never lists a past or cancelled event as upcoming", () => {
    const { upcoming, past } = splitEvents([event("past", "2026-10-28T18:00:00Z"), event("cancelled", null), event("upcoming", "2027-03-01T18:00:00Z")]);
    expect(upcoming.map((e) => e.status)).toEqual(["upcoming"]);
    expect(past).toHaveLength(2);
  });

  it("shows the soonest upcoming event first", () => {
    const { upcoming } = splitEvents([event("upcoming", "2027-05-01T18:00:00Z"), event("upcoming", "2027-02-01T18:00:00Z")]);
    expect(upcoming[0]?.starts_at).toBe("2027-02-01T18:00:00Z");
  });
});

describe("submission files", () => {
  it("refuses files over 25 MB and unsupported types", () => {
    expect(submissionFileProblem({ size: 26 * 1024 * 1024, type: "image/jpeg" })).toBe("fileTooLarge");
    expect(submissionFileProblem({ size: 1000, type: "application/x-msdownload" })).toBe("fileType");
    expect(submissionFileProblem({ size: 1000, type: "audio/mpeg" })).toBeNull();
  });
});

describe("events manager", () => {
  it("manages every event and nothing else", () => {
    expect(allowedAreas(["events_manager"])).toEqual(["events"]);
    expect(eventDomainsFor(["events_manager"])).toEqual(["general", "theatre", "music"]);
    expect(publicationCategoriesFor(["events_manager"])).toEqual([]);
  });
});

describe("staff accounts", () => {
  it("never lets a president delete the account they are signed in with", () => {
    expect(canDeleteAccount("a", "a")).toBe(false);
    expect(canDeleteAccount("a", "b")).toBe(true);
  });

  it("refuses a short password and the retired store role on a new account", () => {
    const base = { email: "bureau@example.com", fullName: "", roles: ["theatre_manager"] };
    expect(newAccountInput.safeParse({ ...base, password: "x".repeat(MIN_PASSWORD) }).success).toBe(true);
    expect(newAccountInput.safeParse({ ...base, password: "x".repeat(MIN_PASSWORD - 1) }).success).toBe(false);
    expect(newAccountInput.safeParse({ ...base, password: "x".repeat(MIN_PASSWORD), roles: ["store_manager"] }).success).toBe(false);
  });
});
