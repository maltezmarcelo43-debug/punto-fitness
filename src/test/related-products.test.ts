import { describe, expect, it } from "vitest";
import { complementaryProducts, priceCloseness, similarProducts, similarityScore } from "@/lib/related-products";
import type { Product } from "@/lib/types";

let n = 0;
const p = (o: Partial<Product>): Product => ({
  id: `p${++n}`, slug: `s${n}`, name: `Producto ${n}`, brand: "ON", categorySlug: "proteinas", categoryName: "Proteínas", subSlug: null, subName: null,
  description: null, image: null, featured: false, sortOrder: 0, preview: false, variants: [{ id: `v${n}`, label: "x", price: 1000, stock: 5 }], ...o,
});

describe("related products", () => {
  it("scores closer matches higher", () => {
    const base = p({ name: "Whey Gold", subSlug: "concentradas", brand: "ON" });
    const sameSub = p({ name: "Whey Isolate", subSlug: "concentradas", brand: "ON" });
    const sameCat = p({ name: "Otra proteina", subSlug: "hidrolizadas", brand: "MP" });
    const other = p({ name: "Creatina", categorySlug: "creatinas", brand: "MP" });
    expect(similarityScore(base, sameSub)).toBeGreaterThan(similarityScore(base, sameCat));
    expect(similarityScore(base, sameCat)).toBeGreaterThan(similarityScore(base, other));
  });
  it("price closeness goes from 1 (equal) to 0 (3x or more)", () => {
    const cheap = p({ variants: [{ id: "a", label: "", price: 100, stock: null }] });
    const same = p({ variants: [{ id: "b", label: "", price: 100, stock: null }] });
    const triple = p({ variants: [{ id: "c", label: "", price: 300, stock: null }] });
    expect(priceCloseness(cheap, same)).toBe(1);
    expect(priceCloseness(cheap, triple)).toBe(0);
  });
  it("excludes itself, demo and out-of-stock products and applies a minimum score", () => {
    const base = p({});
    const ok = p({});
    const demo = p({ preview: true });
    const gone = p({ variants: [{ id: "z", label: "", price: 1000, stock: 0 }] });
    const unrelated = p({ categorySlug: "quemadores", brand: "XX", variants: [{ id: "q", label: "", price: 9000, stock: 5 }] });
    expect(similarProducts(base, [base, ok, demo, gone, unrelated]).map((x) => x.id)).toEqual([ok.id]);
  });
  it("suggests paired categories, never the same one", () => {
    const base = p({});
    const crea = p({ categorySlug: "creatinas" });
    const pre = p({ categorySlug: "pre-entrenos" });
    const same = p({});
    const burner = p({ categorySlug: "quemadores" });
    expect(complementaryProducts(base, [base, same, burner, pre, crea]).map((x) => x.id)).toEqual([crea.id, pre.id]);
    expect(complementaryProducts(p({ categorySlug: "otra" }), [crea])).toEqual([]);
  });
});
