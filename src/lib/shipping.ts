/** Free shipping when the order reaches this many product units. */
export const FREE_SHIPPING_MIN_ITEMS = 3;

export type ShippingProgress = { qualifies: boolean; remaining: number; ratio: number };

export function freeShippingProgress(units: number, min = FREE_SHIPPING_MIN_ITEMS): ShippingProgress {
  const n = Number.isFinite(units) ? Math.max(0, Math.floor(units)) : 0;
  const remaining = Math.max(0, min - n);
  return { qualifies: remaining === 0, remaining, ratio: Math.min(1, n / min) };
}
