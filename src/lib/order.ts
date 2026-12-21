export const LAST_ORDER_KEY = "tda-last-order";

export type PlacedOrder = {
  order_number: string;
  subtotal_mad: number;
  delivery_fee_mad: number | null;
  total_mad: number;
  items: { name: string; name_fr: string | null; color: string | null; size: string | null; unit_price_mad: number; quantity: number }[];
};

/** Reads the confirmation the shop stored for this browser tab after the order was placed. */
export function parsePlacedOrder(raw: string | null): PlacedOrder | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<PlacedOrder> | null;
    if (!v || typeof v.order_number !== "string" || typeof v.total_mad !== "number" || !Array.isArray(v.items)) return null;
    return {
      order_number: v.order_number,
      subtotal_mad: typeof v.subtotal_mad === "number" ? v.subtotal_mad : v.total_mad,
      delivery_fee_mad: typeof v.delivery_fee_mad === "number" ? v.delivery_fee_mad : null,
      total_mad: v.total_mad,
      items: v.items,
    };
  } catch {
    return null;
  }
}
