export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  nameFr: string | null;
  color: string | null;
  colorFr: string | null;
  size: string | null;
  price: number;
  image: string | null;
  quantity: number;
};

export const MAX_QUANTITY = 20;

export function lineKey(l: Pick<CartLine, "productId" | "size">): string {
  return `${l.productId}::${l.size ?? ""}`;
}

export function clampQuantity(q: number): number {
  if (!Number.isFinite(q)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(q)));
}

/** Adding the same product and size again raises the quantity instead of adding a second line. */
export function addLine(lines: readonly CartLine[], line: CartLine): CartLine[] {
  const key = lineKey(line);
  const existing = lines.find((l) => lineKey(l) === key);
  if (!existing) return [...lines, { ...line, quantity: clampQuantity(line.quantity) }];
  return lines.map((l) =>
    lineKey(l) === key ? { ...l, quantity: clampQuantity(l.quantity + line.quantity) } : l,
  );
}

export function setQuantity(lines: readonly CartLine[], key: string, quantity: number): CartLine[] {
  return lines.map((l) => (lineKey(l) === key ? { ...l, quantity: clampQuantity(quantity) } : l));
}

export function removeLine(lines: readonly CartLine[], key: string): CartLine[] {
  return lines.filter((l) => lineKey(l) !== key);
}

export function subtotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
}

export function itemCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

/** A delivery fee that has not been set yet adds nothing; it is confirmed with the customer. */
export function orderTotal(lines: readonly CartLine[], deliveryFee: number | null): number {
  return subtotal(lines) + (deliveryFee ?? 0);
}
