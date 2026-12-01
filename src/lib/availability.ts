type Sellable = { price: number; stock: number | null };

/** A presentation that cannot be bought: no stock left, or no price yet (shown as "Agotado"). */
export const variantSoldOut = (v: Sellable): boolean => v.stock === 0 || !(v.price > 0);

/** A product is sold out when every one of its presentations is. */
export const productSoldOut = (p: { variants: Sellable[] }): boolean => p.variants.length > 0 && p.variants.every(variantSoldOut);

/** Keeps the given order but moves sold-out products to the very end (stable). */
export function soldOutLast<T extends { variants: Sellable[] }>(list: T[]): T[] {
  return [...list.filter((p) => !productSoldOut(p)), ...list.filter(productSoldOut)];
}
