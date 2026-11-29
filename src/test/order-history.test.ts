import { describe, expect, it } from "vitest";
import {
  HISTORY_VERSION,
  MAX_ORDERS,
  addOrder,
  daysSince,
  dismissRestock,
  orderFromLines,
  orderTitle,
  parseHistory,
  reorderToCartLines,
  restockCandidate,
  serializeHistory,
  type OrderHistory,
} from "@/lib/order-history";

const now = new Date("2026-12-01T12:00:00.000Z");
const day = (n: number) => new Date(now.getTime() - n * 86_400_000);
const line = (id: string, qty = 1, available = true) => ({ variantId: id, name: `Producto ${id}`, variantLabel: "2 lb", quantity: qty, available });
const catalog = [
  { slug: "a", name: "A actual", image: null, preview: false, variants: [{ id: "va", label: "1 kg", price: 100, stock: null }] },
  { slug: "b", name: "B", image: "https://x/b.png", preview: false, variants: [{ id: "vb", label: "2 lb", price: 50, stock: 2 }, { id: "vb0", label: "agotado", price: 50, stock: 0 }] },
  { slug: "demo", name: "Demo", image: null, preview: true, variants: [{ id: "vd", label: "x", price: 10, stock: null }] },
];

describe("order history storage", () => {
  it("round-trips and keeps only valid orders", () => {
    const h = addOrder({ orders: [], dismissed: [] }, orderFromLines("PF-1", [line("va", 2)], day(3)));
    expect(parseHistory(serializeHistory(h))).toEqual(h);
    expect(parseHistory(null).orders).toEqual([]);
    expect(parseHistory("{no json").orders).toEqual([]);
    expect(parseHistory(JSON.stringify({ version: HISTORY_VERSION + 1, orders: [] })).orders).toEqual([]);
    const dirty = JSON.stringify({ version: HISTORY_VERSION, orders: [
      { code: "PF-OK", placedAt: day(1).toISOString(), items: [{ variantId: "va", name: "A", variantLabel: "", quantity: 99 }] },
      { code: "PF-BAD", placedAt: "no es fecha", items: [{ variantId: "va", name: "A", variantLabel: "", quantity: 1 }] },
      { code: "PF-EMPTY", placedAt: day(1).toISOString(), items: [] },
      "basura",
    ] });
    const parsed = parseHistory(dirty);
    expect(parsed.orders.map((o) => o.code)).toEqual(["PF-OK"]);
    expect(parsed.orders[0]?.items[0]?.quantity).toBe(20);
  });
  it("never stores customer data fields", () => {
    const entry = orderFromLines("PF-2", [line("va")], now) as unknown as Record<string, unknown>;
    expect(Object.keys(entry).sort()).toEqual(["code", "items", "placedAt"]);
    expect(Object.keys((entry["items"] as Record<string, unknown>[])[0] ?? {}).sort()).toEqual(["name", "quantity", "variantId", "variantLabel"]);
  });
  it("skips unavailable lines, dedupes, caps the list and keeps newest first", () => {
    expect(orderFromLines("PF-3", [line("va"), line("va"), line("vx", 1, false)], now).items).toHaveLength(1);
    let h: OrderHistory = { orders: [], dismissed: [] };
    for (let i = 0; i < MAX_ORDERS + 3; i++) h = addOrder(h, orderFromLines(`PF-${i}`, [line("va")], day(100 - i)));
    expect(h.orders).toHaveLength(MAX_ORDERS);
    expect(h.orders[0]?.code).toBe(`PF-${MAX_ORDERS + 2}`);
    expect(addOrder(h, orderFromLines("PF-VACIO", [], now))).toBe(h);
  });
});

describe("repeat order", () => {
  it("uses today's prices and drops sold-out, missing and demo products", () => {
    const order = orderFromLines("PF-9", [line("va", 3), line("vb", 5), line("vb0"), line("vd"), line("gone")], day(40));
    const { lines, skipped } = reorderToCartLines(order, catalog);
    expect(lines.map((l) => [l.variantId, l.unitPrice, l.quantity, l.name])).toEqual([["va", 100, 3, "A actual"], ["vb", 50, 2, "B"]]);
    expect(lines.every((l) => l.preview === false)).toBe(true);
    expect(skipped).toBe(3);
  });
  it("titles an order by its first product", () => {
    expect(orderTitle(orderFromLines("PF-1", [line("a")], now))).toBe("Producto a");
    expect(orderTitle(orderFromLines("PF-1", [line("a"), line("b"), line("c")], now))).toBe("Producto a y 2 más");
  });
});

describe("restock reminder", () => {
  const history = (days: number, dismissed: string[] = []): OrderHistory => ({ orders: [orderFromLines("PF-R", [line("va")], day(days))], dismissed });
  it("counts whole days", () => {
    expect(daysSince(day(29).toISOString(), now)).toBe(29);
    expect(daysSince("no fecha", now)).toBe(0);
  });
  it("appears only after 30 days and only for the latest order", () => {
    expect(restockCandidate(history(29), now)).toBeNull();
    expect(restockCandidate(history(30), now)?.code).toBe("PF-R");
    const rebought = addOrder(history(60), orderFromLines("PF-NEW", [line("va")], day(5)));
    expect(restockCandidate(rebought, now)).toBeNull();
    expect(restockCandidate({ orders: [], dismissed: [] }, now)).toBeNull();
  });
  it("stays hidden once dismissed, and returns for the next order", () => {
    const dismissed = dismissRestock(history(45), "PF-R");
    expect(restockCandidate(dismissed, now)).toBeNull();
    expect(dismissRestock(dismissed, "PF-R")).toBe(dismissed);
    const later = addOrder(dismissed, orderFromLines("PF-NEXT", [line("va")], day(31)));
    expect(restockCandidate(later, now)?.code).toBe("PF-NEXT");
  });
});
