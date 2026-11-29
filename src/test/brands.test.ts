import { describe, expect, it } from "vitest";
import { queryCatalog } from "@/lib/catalog-logic";
import { PREVIEW_PRODUCTS } from "@/lib/preview-data";

describe("brand product links", () => {
  const example = PREVIEW_PRODUCTS[0];
  if (!example) throw new Error("Missing product fixture");
  const query = { q: "", cat: "", sub: "", brand: "Test brand", sort: "nombre" as const, page: 1, pageSize: 4 };
  it("returns only products with the exact selected brand", () => {
    const products = [{ ...example, id: "one", preview: false, brand: "Test brand" }, { ...example, id: "two", preview: false, brand: "Test brand plus" }];
    expect(queryCatalog(products, query).items.map((p) => p.id)).toEqual(["one"]);
  });
  it("never presents preview products as a published brand's inventory", () => {
    expect(queryCatalog([{ ...example, preview: true, brand: "Test brand" }], query).total).toBe(0);
  });
  it("paginates after the brand filter", () => {
    const products = Array.from({ length: 7 }, (_, i) => ({ ...example, id: String(i), preview: false, brand: i < 5 ? "Test brand" : "Other" }));
    const result = queryCatalog(products, { ...query, page: 2 });
    expect(result.total).toBe(5);
    expect(result.totalPages).toBe(2);
    expect(result.items).toHaveLength(1);
  });
});