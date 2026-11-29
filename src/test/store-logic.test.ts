import { describe, expect, it } from "vitest";
import { addLine, parseStoredCart, removeLine, resolveCart, serializeCart, setLineQty, type CartLine } from "@/lib/cart-logic";
import { pageList, queryCatalog } from "@/lib/catalog-logic";
import { PREVIEW_PRODUCTS } from "@/lib/preview-data";
import { channelHref } from "@/lib/channels";

const line = (over: Partial<CartLine> = {}): CartLine => ({
  variantId: PREVIEW_PRODUCTS[0]!.variants[0]!.id,
  productSlug: PREVIEW_PRODUCTS[0]!.slug,
  name: "x",
  variantLabel: "y",
  unitPrice: 1,
  image: null,
  quantity: 1,
  preview: true,
  ...over,
});

describe("cart", () => {
  it("clamps quantities to 1..20 when adding and setting", () => {
    let items = addLine([], line({ quantity: 15 }));
    items = addLine(items, line({ quantity: 10 }));
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(20);
    expect(setLineQty(items, items[0]!.variantId, 0)[0]!.quantity).toBe(1);
  });

  it("round-trips through storage and rejects wrong versions or bad data", () => {
    const items = [line({ quantity: 3 })];
    expect(parseStoredCart(serializeCart(items))).toEqual(items);
    expect(parseStoredCart(JSON.stringify({ version: 99, items }))).toEqual([]);
    expect(parseStoredCart("not json")).toEqual([]);
    expect(parseStoredCart(JSON.stringify({ version: 1, items: [{ variantId: 5 }] }))).toEqual([]);
  });

  it("totals use current catalog prices and skip vanished items", () => {
    const p0 = PREVIEW_PRODUCTS[0]!;
    const items = [line({ unitPrice: 1, quantity: 2 }), line({ variantId: "gone", quantity: 4 })];
    const r = resolveCart(items, PREVIEW_PRODUCTS.map(p => ({ ...p, preview: false })));
    expect(r.subtotal).toBe(p0.variants[0]!.price * 2);
    expect(r.count).toBe(2);
    expect(r.hasUnavailable).toBe(true);
    expect(removeLine(items, "gone")).toHaveLength(1);
  });
});

describe("catalog", () => {
  it("paginates after filtering", () => {
    const all = queryCatalog(PREVIEW_PRODUCTS, { q: "", cat: "", sub: "", sort: "destacados", page: 2, pageSize: 4 });
    expect(all.totalPages).toBe(2);
    expect(all.items).toHaveLength(4);
    const prot = queryCatalog(PREVIEW_PRODUCTS, { q: "", cat: "proteinas", sub: "", sort: "precio-asc", page: 9, pageSize: 4 });
    expect(prot.total).toBe(5);
    expect(prot.page).toBe(2);
    expect(prot.items).toHaveLength(1);
  });

  it("searches ignoring accents and sorts by price", () => {
    const r = queryCatalog(PREVIEW_PRODUCTS, { q: "proteina whey", cat: "", sub: "", sort: "precio-desc", page: 1, pageSize: 50 });
    expect(r.items.length).toBeGreaterThan(0);
    const prices = r.items.map((p) => p.variants[0]!.price);
    expect([...prices].sort((a, b) => b - a)).toEqual(prices);
  });

  it("builds numeric page lists", () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
    expect(pageList(5, 10)).toEqual([1, "…", 4, 5, 6, "…", 10]);
  });
});

describe("channels", () => {
  it("never links unconfigured or invalid channels", () => {
    expect(channelHref({ key: "whatsapp", value: "", enabled: true })).toBeNull();
    expect(channelHref({ key: "whatsapp", value: "+505 8888 8888", enabled: false })).toBeNull();
    expect(channelHref({ key: "instagram", value: "javascript:alert(1)", enabled: true })).toBeNull();
    expect(channelHref({ key: "instagram", value: "https://evil.com/x", enabled: true })).toBeNull();
    expect(channelHref({ key: "whatsapp", value: "+505 8888 8888", enabled: true })).toBe("https://wa.me/50588888888");
  });
});

import { orderInputSchema } from "@/lib/order-schema";
describe("order limits", () => {
  const customer = { name: "Ana Pérez", phone: "8888 8888", email: "", municipality: "Managua", address: "Del parque 2c al sur", notes: "", contactMethod: "whatsapp" as const };
  const id = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  it("rejects repeated variants", () => {
    expect(orderInputSchema.safeParse({ customer, items: [{ variant_id: id, quantity: 1 }, { variant_id: id, quantity: 2 }] }).success).toBe(false);
  });
  it("rejects more than 60 units in total", () => {
    const items = Array.from({ length: 4 }, (_, i) => ({ variant_id: `${i}1111111-1111-4111-8111-111111111111`, quantity: 20 }));
    expect(orderInputSchema.safeParse({ customer, items }).success).toBe(false);
  });
  it("accepts a normal order", () => {
    expect(orderInputSchema.safeParse({ customer, items: [{ variant_id: id, quantity: 2 }, { variant_id: id2, quantity: 1 }] }).success).toBe(true);
  });
});
