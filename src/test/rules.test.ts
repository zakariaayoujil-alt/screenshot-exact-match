import { describe, expect, it } from "vitest";

import { addLine, orderTotal, removeLine, setQuantity, subtotal, lineKey, type CartLine } from "@/lib/cart-math";
import { featuredProducts, splitEvents, type EventRow } from "@/lib/data";
import { allowedAreas, canAccess, eventDomainsFor, publicationCategoriesFor } from "@/lib/permissions";
import { submissionFileProblem } from "@/lib/uploads";

const line = (over: Partial<CartLine> = {}): CartLine => ({
  productId: "hoodie", slug: "hoodie", name: "Hoodie", nameFr: null, color: "Ivory", colorFr: null,
  size: "M", price: 299, image: null, quantity: 1, ...over,
});

describe("cart", () => {
  it("adds the same product and size to the existing line", () => {
    const lines = addLine(addLine([], line()), line({ quantity: 2 }));
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(3);
  });

  it("keeps another size as its own line", () => {
    expect(addLine(addLine([], line()), line({ size: "L" }))).toHaveLength(2);
  });

  it("totals a hoodie (299 DH) and two T-shirts (149 DH) to 597 DH", () => {
    const lines = [line(), line({ productId: "tee", price: 149, quantity: 2 })];
    expect(subtotal(lines)).toBe(597);
  });

  it("changes quantities and removes lines", () => {
    const lines = [line()];
    expect(subtotal(setQuantity(lines, lineKey(line()), 3))).toBe(897);
    expect(removeLine(lines, lineKey(line()))).toHaveLength(0);
  });

  it("adds a set delivery fee, and nothing while the fee is still to be confirmed", () => {
    expect(orderTotal([line()], 30)).toBe(329);
    expect(orderTotal([line()], null)).toBe(299);
  });
});

describe("roles", () => {
  it("gives the president every part of the dashboard", () => {
    expect(allowedAreas(["super_admin"])).toHaveLength(9);
  });

  it("keeps the technical maintainer out of content, orders and people", () => {
    expect(allowedAreas(["technical_maintainer"])).toEqual(["system"]);
  });

  it("limits the store manager to products and orders", () => {
    expect(allowedAreas(["store_manager"])).toEqual(["products", "orders"]);
  });

  it("lets only the president manage roles and settings", () => {
    for (const role of ["store_manager", "media_editor", "application_manager", "theatre_manager", "music_manager", "technical_maintainer"] as const) {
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

describe("home page selection", () => {
  it("shows at most four products and covers every category before repeating one", () => {
    const shop = [
      { id: "hoodie-ivory", category: "hoodies" },
      { id: "hoodie-black", category: "hoodies" },
      { id: "tee-black", category: "tshirts" },
      { id: "tee-ivory", category: "tshirts" },
      { id: "cap", category: "caps" },
    ];
    expect(featuredProducts(shop).map((p) => p.id)).toEqual(["hoodie-ivory", "hoodie-black", "tee-black", "cap"]);
  });
});
