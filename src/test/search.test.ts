import { describe, expect, it } from "vitest";
import { editDistance, parseQuery, suggestProducts } from "@/lib/search";
import { queryCatalog } from "@/lib/catalog-logic";
import type { Product } from "@/lib/types";

const make = (id: string, name: string, brand: string, category: string, over: Partial<Product> = {}): Product => ({
  id, slug: id, name, brand, categorySlug: category.toLowerCase(), categoryName: category, subSlug: null, subName: null,
  description: null, image: null, featured: false, sortOrder: 0, variants: [{ id: `${id}-v`, label: "2 lb", price: 100, stock: null } as Product["variants"][number]], preview: false, ...over,
});
const catalog = [
  make("whey", "Combat 100% Whey", "MusclePharm", "Proteínas"),
  make("beef", "Carnivor Beef Protein Isolate", "MuscleMeds", "Proteínas"),
  make("crea", "Creatine Monohydrate", "Nutrex", "Creatinas"),
  make("pre", "Pre-Workout Rage", "Nutrex", "Pre-entrenos"),
  make("lipo", "Lipo 6 Black", "Nutrex", "Quemadores"),
  make("carn", "L-Carnitine 3000", "Nutrex", "Aminoácidos"),
];
const ids = (q: string) => queryCatalog(catalog, { q, cat: "", sub: "", sort: "destacados", page: 1, pageSize: 50 }).items.map((p) => p.id);

describe("catalog search", () => {
  it("counts an adjacent swap as one edit", () => {
    expect(editDistance("creaitna", "creatina")).toBe(1);
    expect(editDistance("whey", "whey")).toBe(0);
  });
  it("finds products through synonyms in either language", () => {
    expect(ids("suero")).toEqual(expect.arrayContaining(["whey", "beef"]));
    expect(ids("creatina")).toContain("crea");
    expect(ids("wey")).toContain("whey");
    expect(ids("pre entreno")).toContain("pre");
    expect(ids("preworkout")).toContain("pre");
    expect(ids("termogenico")).toContain("lipo");
    expect(ids("carnitina")).toContain("carn");
  });
  it("tolerates typos and ignores accents and hyphens", () => {
    expect(ids("creatna")).toContain("crea");
    expect(ids("protena")).toEqual(expect.arrayContaining(["whey", "beef"]));
    expect(ids("musclepharn")).toContain("whey");
    expect(ids("l-carnitine")).toContain("carn");
    expect(ids("aminoácidos")).toContain("carn");
  });
  it("still requires every word and does not match unrelated products", () => {
    expect(ids("xyzqwerty")).toEqual([]);
    expect(ids("creatina nutrex")).toEqual(["crea"]);
    expect(ids("creatina musclepharm")).toEqual([]);
  });
  it("ranks name matches before category matches", () => {
    const list = [make("a", "Barra snack", "X", "Proteínas"), make("b", "Proteina Pura", "Y", "Otros")];
    expect(queryCatalog(list, { q: "proteina", cat: "", sub: "", sort: "destacados", page: 1, pageSize: 10 }).items[0]!.id).toBe("b");
  });
  it("returns suggestions in relevance order and none for an empty query", () => {
    expect(suggestProducts(catalog, "whey", 3)[0]!.id).toBe("whey");
    expect(suggestProducts(catalog, "   ", 3)).toEqual([]);
    expect(parseQuery("pre-workout")[0]!.alts.length).toBeGreaterThan(1);
  });
});
