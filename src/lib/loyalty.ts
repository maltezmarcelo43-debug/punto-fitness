// Client-side estimates only. Crediting and redemption happen in the database
// (place_member_order, admin_close_sale, admin_cancel_order).
export const CORDOBAS_PER_POINT_EARNED = 200;
export const CORDOBAS_PER_POINT_REDEEMED = 5;

const cents = (n: number) => Math.round(n * 100);

/** Points earned from money actually paid, carrying the córdoba remainder. */
export function earnPoints(paid: number, carry = 0): { points: number; carry: number } {
  const total = cents(Math.max(0, paid)) + cents(Math.max(0, carry));
  const unit = CORDOBAS_PER_POINT_EARNED * 100;
  return { points: Math.floor(total / unit), carry: (total % unit) / 100 };
}

/** Maximum points usable on a subtotal (discount never exceeds the subtotal). */
export function maxRedeemable(balance: number, subtotal: number): number {
  if (subtotal <= 0) return 0;
  return Math.max(0, Math.min(Math.floor(balance), Math.ceil(cents(subtotal) / (CORDOBAS_PER_POINT_REDEEMED * 100))));
}

export function pointsDiscount(points: number, subtotal: number): number {
  return Math.min(Math.max(0, Math.floor(points)) * CORDOBAS_PER_POINT_REDEEMED, Math.max(0, subtotal));
}

/** Points needed to cover a variant price fully. */
export function fullRedeemPoints(price: number): number {
  return Math.ceil(cents(price) / (CORDOBAS_PER_POINT_REDEEMED * 100));
}

/** Partial redemption: use all available points, rest in cash. */
export function partialRedeem(price: number, balance: number) {
  const points = maxRedeemable(balance, price);
  const discount = pointsDiscount(points, price);
  return { points, discount, cash: Math.max(0, cents(price) - cents(discount)) / 100 };
}

/** Full checkout preview: discount, money paid and points that would be earned. */
export function checkoutPreview(subtotal: number, redeem: number, carry = 0) {
  const discount = pointsDiscount(redeem, subtotal);
  const paid = (cents(subtotal) - cents(discount)) / 100;
  return { discount, paid, ...earnPoints(paid, carry) };
}
