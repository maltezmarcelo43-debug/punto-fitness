import { z } from "zod";
import type { Product } from "./types";

export const CART_STORAGE_KEY = "pf_cart";
export const CART_VERSION = 1;
export const MAX_QTY = 20;
export const MAX_LINES = 30;

const lineSchema = z.object({
  variantId: z.string().min(1).max(100),
  productSlug: z.string().min(1).max(120),
  name: z.string().min(1).max(200),
  variantLabel: z.string().max(120),
  unitPrice: z.number().nonnegative().finite(),
  image: z.string().max(2000).nullable(),
  quantity: z.number().int(),
  preview: z.boolean(),
});
export type CartLine = z.infer<typeof lineSchema>;

const storedSchema = z.object({ version: z.literal(CART_VERSION), items: z.array(z.unknown()) });

export function clampQty(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_QTY, Math.max(1, Math.floor(n)));
}

/** Parses stored JSON; returns only valid lines, quantities clamped to 1..20, deduped by variant. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const parsed = storedSchema.safeParse(data);
  if (!parsed.success) return [];
  const out: CartLine[] = [];
  for (const item of parsed.data.items) {
    const line = lineSchema.safeParse(item);
    if (!line.success) continue;
    if (out.some((l) => l.variantId === line.data.variantId)) continue;
    out.push({ ...line.data, quantity: clampQty(line.data.quantity) });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

export function serializeCart(items: CartLine[]): string {
  return JSON.stringify({ version: CART_VERSION, items });
}

export function addLine(items: CartLine[], line: CartLine): CartLine[] {
  const existing = items.find((l) => l.variantId === line.variantId);
  if (existing) {
    return items.map((l) =>
      l.variantId === line.variantId ? { ...l, quantity: clampQty(l.quantity + line.quantity) } : l,
    );
  }
  if (items.length >= MAX_LINES) return items;
  return [...items, { ...line, quantity: clampQty(line.quantity) }];
}

export function setLineQty(items: CartLine[], variantId: string, qty: number): CartLine[] {
  return items.map((l) => (l.variantId === variantId ? { ...l, quantity: clampQty(qty) } : l));
}

export function removeLine(items: CartLine[], variantId: string): CartLine[] {
  return items.filter((l) => l.variantId !== variantId);
}

export type ResolvedLine = CartLine & { available: boolean; lineTotal: number };

/** Uses current catalog prices; lines whose variant disappeared are marked unavailable and excluded from totals. */
export function resolveCart(items: CartLine[], products: Product[]) {
  const lines: ResolvedLine[] = items.map((l) => {
    const product = products.find((p) => !p.preview && p.variants.some((v) => v.id === l.variantId));
    const variant = product?.variants.find((v) => v.id === l.variantId);
    if (!product || !variant) return { ...l, name: "Este producto ya no está disponible", variantLabel: "", image: null, unitPrice: 0, preview: false, available: false, lineTotal: 0 };
    const unitPrice = variant.price;
    return {
      ...l,
      name: product.name,
      image: product.image,
      productSlug: product.slug,
      variantLabel: variant.label,
      unitPrice,
      preview: product.preview,
      available: true,
      lineTotal: unitPrice * l.quantity,
    };
  });
  const available = lines.filter((l) => l.available);
  return {
    lines,
    subtotal: available.reduce((s, l) => s + l.lineTotal, 0),
    count: available.reduce((s, l) => s + l.quantity, 0),
    hasPreview: available.some((l) => l.preview),
    hasUnavailable: lines.some((l) => !l.available),
  };
}
