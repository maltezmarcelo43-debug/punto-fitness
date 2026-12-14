// Combos ("bundles"): a fixed set of product presentations sold together with a discount.
// The database applies the real discount when the order is placed (see drizzle/pending/0010_bundles.sql);
// this module only builds what the storefront shows and what "Agregar combo" puts in the cart.
import { codeDiscount, type CodeKind } from "./discount-codes";
import type { RememberedOrder } from "./order-history";

export type BundleRow = {
  id: string;
  name: string;
  description: string | null;
  discount_kind: CodeKind;
  discount_value: number;
  image_url?: string | null;
  bundle_items: { variant_id: string; quantity: number }[] | null;
};

type CatalogVariant = { id: string; label: string; price: number; stock: number | null };
type CatalogProduct = { name: string; image: string | null; preview: boolean; variants: CatalogVariant[] };

export type BundleOfferItem = { variantId: string; productName: string; variantLabel: string; quantity: number; unitPrice: number; image: string | null };
export type BundleOffer = {
  id: string;
  name: string;
  description: string;
  /** Photo uploaded in Admin (fixed 4:3 size); null when the combo has none. */
  image: string | null;
  items: BundleOfferItem[];
  fullPrice: number;
  discount: number;
  price: number;
  savingsPercent: number;
};

const cents = (n: number) => Math.round(n * 100);

/** The combo as the storefront can sell it today, or null when any piece is missing, hidden, demo or out of stock. */
export function bundleOffer(bundle: BundleRow, products: CatalogProduct[]): BundleOffer | null {
  const rows = bundle.bundle_items ?? [];
  if (rows.length === 0) return null;
  const items: BundleOfferItem[] = [];
  for (const row of rows) {
    const quantity = Math.floor(Number(row.quantity));
    const product = products.find((p) => !p.preview && p.variants.some((v) => v.id === row.variant_id));
    const variant = product?.variants.find((v) => v.id === row.variant_id);
    if (!product || !variant || !(quantity >= 1) || !(variant.price > 0)) return null;
    if (variant.stock !== null && variant.stock < quantity) return null;
    items.push({ variantId: variant.id, productName: product.name, variantLabel: variant.label, quantity, unitPrice: variant.price, image: product.image });
  }
  const fullPrice = items.reduce((sum, i) => sum + cents(i.unitPrice) * i.quantity, 0) / 100;
  const discount = codeDiscount(bundle.discount_kind, Number(bundle.discount_value), fullPrice);
  if (!(discount > 0)) return null;
  const price = (cents(fullPrice) - cents(discount)) / 100;
  return {
    id: bundle.id,
    name: bundle.name,
    description: bundle.description ?? "",
    image: bundle.image_url?.trim() || null,
    items,
    fullPrice,
    discount,
    price,
    savingsPercent: Math.round((cents(discount) / cents(fullPrice)) * 100),
  };
}

export function bundleOffers(bundles: BundleRow[], products: CatalogProduct[]): BundleOffer[] {
  return bundles.flatMap((b) => {
    const offer = bundleOffer(b, products);
    return offer ? [offer] : [];
  });
}

/** Lets the cart reuse the "repeat order" path to add every piece of a combo. */
export function offerAsOrder(offer: BundleOffer, now: Date): RememberedOrder {
  return {
    code: `combo-${offer.id}`,
    placedAt: now.toISOString(),
    items: offer.items.map((i) => ({ variantId: i.variantId, name: i.productName, variantLabel: i.variantLabel, quantity: i.quantity })),
  };
}

export type BundlePreview = { discount: number; names: string[] };
export const NO_BUNDLE_PREVIEW: BundlePreview = { discount: 0, names: [] };

/** Reads the answer of preview_bundles defensively. */
export function parseBundlePreview(data: unknown): BundlePreview {
  if (typeof data !== "object" || data === null) return NO_BUNDLE_PREVIEW;
  const d = data as Record<string, unknown>;
  const discount = Number(d["discount"]);
  if (!(discount > 0)) return NO_BUNDLE_PREVIEW;
  const names = Array.isArray(d["names"]) ? d["names"].filter((n): n is string => typeof n === "string").slice(0, 10) : [];
  return { discount, names };
}

export type BundleUseOrder = { status: string; bundle_names: string | null };

/** How many orders (not cancelled) included this combo and how many sets were sold. */
export function countBundleUses(orders: BundleUseOrder[], name: string): { orders: number; sets: number } {
  let count = 0;
  let sets = 0;
  for (const o of orders) {
    if (o.status === "cancelado" || !o.bundle_names) continue;
    for (const part of o.bundle_names.split(", ")) {
      if (part === name) {
        count += 1;
        sets += 1;
      } else if (part.startsWith(`${name} x`)) {
        const n = Number(part.slice(name.length + 2));
        if (Number.isInteger(n) && n > 0) {
          count += 1;
          sets += n;
        }
      }
    }
  }
  return { orders: count, sets };
}
