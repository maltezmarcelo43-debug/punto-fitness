// Local-only memory of recent orders, used to repeat an order and to suggest a restock.
// It stores product lines (variant, name, quantity) and the order code only; never customer data.

export const HISTORY_STORAGE_KEY = "pf_order_history";
export const HISTORY_VERSION = 1;
export const MAX_ORDERS = 5;
export const MAX_ITEMS = 30;
export const MAX_QTY = 20;
export const RESTOCK_AFTER_DAYS = 30;

export type RememberedItem = { variantId: string; name: string; variantLabel: string; quantity: number };
export type RememberedOrder = { code: string; placedAt: string; items: RememberedItem[] };
export type OrderHistory = { orders: RememberedOrder[]; dismissed: string[] };

export const EMPTY_HISTORY: OrderHistory = { orders: [], dismissed: [] };

type CatalogVariant = { id: string; label: string; price: number; stock: number | null };
type CatalogProduct = { slug: string; name: string; image: string | null; preview: boolean; variants: CatalogVariant[] };
export type ReorderLine = {
  variantId: string;
  productSlug: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  image: string | null;
  quantity: number;
  preview: boolean;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() !== "" && v.length <= max ? v : null);
const clampQty = (n: number): number => (Number.isFinite(n) ? Math.min(MAX_QTY, Math.max(1, Math.floor(n))) : 1);

function parseItem(raw: unknown): RememberedItem | null {
  if (!isRecord(raw)) return null;
  const variantId = text(raw["variantId"], 100);
  const name = text(raw["name"], 200);
  const label = raw["variantLabel"];
  const quantity = raw["quantity"];
  if (!variantId || !name || typeof label !== "string" || label.length > 120 || typeof quantity !== "number") return null;
  return { variantId, name, variantLabel: label, quantity: clampQty(quantity) };
}

function parseOrder(raw: unknown): RememberedOrder | null {
  if (!isRecord(raw)) return null;
  const code = text(raw["code"], 40);
  const placedAt = text(raw["placedAt"], 40);
  const items = raw["items"];
  if (!code || !placedAt || Number.isNaN(Date.parse(placedAt)) || !Array.isArray(items)) return null;
  const parsed: RememberedItem[] = [];
  for (const item of items) {
    const ok = parseItem(item);
    if (ok && !parsed.some((p) => p.variantId === ok.variantId)) parsed.push(ok);
    if (parsed.length >= MAX_ITEMS) break;
  }
  return parsed.length > 0 ? { code, placedAt, items: parsed } : null;
}

/** Reads stored JSON defensively: anything invalid is dropped. */
export function parseHistory(raw: string | null): OrderHistory {
  if (!raw) return EMPTY_HISTORY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_HISTORY;
  }
  if (!isRecord(data) || data["version"] !== HISTORY_VERSION || !Array.isArray(data["orders"])) return EMPTY_HISTORY;
  const orders: RememberedOrder[] = [];
  for (const o of data["orders"]) {
    const ok = parseOrder(o);
    if (ok && !orders.some((x) => x.code === ok.code)) orders.push(ok);
  }
  orders.sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt));
  const dismissedRaw = data["dismissed"];
  const dismissed = Array.isArray(dismissedRaw) ? dismissedRaw.filter((c): c is string => typeof c === "string" && c.length <= 40).slice(0, 20) : [];
  return { orders: orders.slice(0, MAX_ORDERS), dismissed };
}

export function serializeHistory(history: OrderHistory): string {
  return JSON.stringify({ version: HISTORY_VERSION, orders: history.orders, dismissed: history.dismissed });
}

type PlacedLine = { variantId: string; name: string; variantLabel: string; quantity: number; available?: boolean };

/** Builds the stored entry from the lines of a confirmed order; unavailable lines are left out. */
export function orderFromLines(code: string, lines: PlacedLine[], now: Date): RememberedOrder {
  const items: RememberedItem[] = [];
  for (const l of lines) {
    if (l.available === false || items.some((i) => i.variantId === l.variantId)) continue;
    items.push({ variantId: l.variantId, name: l.name, variantLabel: l.variantLabel, quantity: clampQty(l.quantity) });
    if (items.length >= MAX_ITEMS) break;
  }
  return { code, placedAt: now.toISOString(), items };
}

export function addOrder(history: OrderHistory, order: RememberedOrder): OrderHistory {
  if (order.items.length === 0) return history;
  const orders = [order, ...history.orders.filter((o) => o.code !== order.code)]
    .sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt))
    .slice(0, MAX_ORDERS);
  return { orders, dismissed: history.dismissed.filter((c) => orders.some((o) => o.code === c)) };
}

/** Turns a remembered order into cart lines using today's catalog: current prices, no demo or sold-out items. */
export function reorderToCartLines(order: RememberedOrder, products: CatalogProduct[]): { lines: ReorderLine[]; skipped: number } {
  const lines: ReorderLine[] = [];
  let skipped = 0;
  for (const item of order.items) {
    const product = products.find((p) => !p.preview && p.variants.some((v) => v.id === item.variantId));
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (!product || !variant || variant.price <= 0 || variant.stock === 0) {
      skipped += 1;
      continue;
    }
    const quantity = variant.stock === null ? item.quantity : Math.min(item.quantity, variant.stock);
    lines.push({
      variantId: variant.id,
      productSlug: product.slug,
      name: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      image: product.image,
      quantity: clampQty(quantity),
      preview: false,
    });
  }
  return { lines, skipped };
}

export function daysSince(placedAt: string, now: Date): number {
  const ms = now.getTime() - Date.parse(placedAt);
  return Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 86_400_000)) : 0;
}

/** The latest order when it is old enough to suggest a restock and the person has not dismissed it. */
export function restockCandidate(history: OrderHistory, now: Date, afterDays = RESTOCK_AFTER_DAYS): RememberedOrder | null {
  const latest = history.orders[0];
  if (!latest || history.dismissed.includes(latest.code)) return null;
  return daysSince(latest.placedAt, now) >= afterDays ? latest : null;
}

export function dismissRestock(history: OrderHistory, code: string): OrderHistory {
  if (history.dismissed.includes(code)) return history;
  return { orders: history.orders, dismissed: [...history.dismissed, code].slice(-20) };
}

/** Short label for a remembered order, e.g. "Proteína X y 2 más". */
export function orderTitle(order: RememberedOrder): string {
  const [first] = order.items;
  if (!first) return order.code;
  const more = order.items.length - 1;
  return more > 0 ? `${first.name} y ${more} más` : first.name;
}
