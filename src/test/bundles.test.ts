import { describe, expect, it } from "vitest";
import { bundleOffer, bundleOffers, countBundleUses, offerAsOrder, parseBundlePreview, type BundleRow } from "@/lib/bundles";
import { reorderToCartLines } from "@/lib/order-history";

const products = [
  { name: "Whey", image: "https://x/w.png", preview: false, slug: "whey", variants: [{ id: "w1", label: "2 lb", price: 1000, stock: 5 }] },
  { name: "Creatina", image: null, preview: false, slug: "crea", variants: [{ id: "c1", label: "300 g", price: 500, stock: null }, { id: "c0", label: "agotada", price: 500, stock: 0 }] },
  { name: "Demo", image: null, preview: true, slug: "demo", variants: [{ id: "d1", label: "x", price: 100, stock: null }] },
];
const row = (o: Partial<BundleRow> = {}): BundleRow => ({
  id: "b1", name: "Pack fuerza", description: null, discount_kind: "percent", discount_value: 10,
  bundle_items: [{ variant_id: "w1", quantity: 1 }, { variant_id: "c1", quantity: 2 }], ...o,
});

describe("bundles", () => {
  it("prices a combo from today's catalog", () => {
    const o = bundleOffer(row(), products);
    expect(o).toMatchObject({ fullPrice: 2000, discount: 200, price: 1800, savingsPercent: 10 });
    expect(o?.items.map((i) => [i.variantId, i.quantity])).toEqual([["w1", 1], ["c1", 2]]);
  });
  it("supports a fixed discount capped at the full price", () => {
    expect(bundleOffer(row({ discount_kind: "fixed", discount_value: 300 }), products)?.price).toBe(1700);
    expect(bundleOffer(row({ discount_kind: "fixed", discount_value: 99999 }), products)?.price).toBe(0);
  });
  it("is not offered when a piece is missing, demo, out of stock or lacks stock for the quantity", () => {
    expect(bundleOffer(row({ bundle_items: [{ variant_id: "w1", quantity: 1 }, { variant_id: "nope", quantity: 1 }] }), products)).toBeNull();
    expect(bundleOffer(row({ bundle_items: [{ variant_id: "d1", quantity: 1 }] }), products)).toBeNull();
    expect(bundleOffer(row({ bundle_items: [{ variant_id: "c0", quantity: 1 }] }), products)).toBeNull();
    expect(bundleOffer(row({ bundle_items: [{ variant_id: "w1", quantity: 6 }] }), products)).toBeNull();
    expect(bundleOffer(row({ bundle_items: [] }), products)).toBeNull();
    expect(bundleOffer(row({ bundle_items: null }), products)).toBeNull();
    expect(bundleOffer(row({ discount_value: 0 }), products)).toBeNull();
  });
  it("filters a list and feeds the cart through the repeat-order path", () => {
    const list = bundleOffers([row(), row({ id: "b2", bundle_items: [{ variant_id: "nope", quantity: 1 }] })], products);
    expect(list.map((o) => o.id)).toEqual(["b1"]);
    const { lines, skipped } = reorderToCartLines(offerAsOrder(list[0]!, new Date("2026-12-01T00:00:00Z")), products as never);
    expect(skipped).toBe(0);
    expect(lines.map((l) => [l.variantId, l.quantity, l.unitPrice])).toEqual([["w1", 1, 1000], ["c1", 2, 500]]);
  });
  it("reads the server preview defensively", () => {
    expect(parseBundlePreview({ discount: 200, names: ["Pack fuerza", 3] })).toEqual({ discount: 200, names: ["Pack fuerza"] });
    expect(parseBundlePreview({ discount: 0 })).toEqual({ discount: 0, names: [] });
    expect(parseBundlePreview(null)).toEqual({ discount: 0, names: [] });
    expect(parseBundlePreview({ discount: 50 })).toEqual({ discount: 50, names: [] });
  });
  it("counts combo uses ignoring cancelled orders", () => {
    const orders = [
      { status: "nuevo", bundle_names: "Pack fuerza" },
      { status: "entregado", bundle_names: "Pack fuerza x3, Otro" },
      { status: "cancelado", bundle_names: "Pack fuerza" },
      { status: "nuevo", bundle_names: "Pack fuerza extra" },
      { status: "nuevo", bundle_names: null },
    ];
    expect(countBundleUses(orders, "Pack fuerza")).toEqual({ orders: 2, sets: 4 });
    expect(countBundleUses(orders, "Otro")).toEqual({ orders: 1, sets: 1 });
    expect(countBundleUses([], "X")).toEqual({ orders: 0, sets: 0 });
  });
});
