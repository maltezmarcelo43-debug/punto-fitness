// Product suggestions for the product page. Pure and deterministic: no database needed.
//
// "Similares": same kind of product. Points come from (max 100):
//   same subcategory 40, same category 25, same brand 15, close price up to 15, shared name words up to 10, featured 3.
// "Combina bien con": a different category that people usually pair with this one (see PAIRS),
//   ranked by brand match, price closeness and featured.
import type { Product } from "./types";
import { minPrice } from "./format";
import { normalize } from "./catalog-logic";

/** Categories that go well together. Edit here when you add categories. */
export const PAIRS: Record<string, string[]> = {
  proteinas: ["creatinas", "pre-entrenos"],
  creatinas: ["proteinas", "pre-entrenos"],
  "pre-entrenos": ["creatinas", "quemadores", "proteinas"],
  quemadores: ["pre-entrenos", "proteinas"],
};

export const MIN_SIMILAR_SCORE = 25;
const STOP = new Set(["de", "del", "la", "el", "con", "para", "y", "en", "sabor", "lb", "kg", "g"]);

const words = (name: string) => normalize(name).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
const price = (p: Product) => minPrice(p.variants);

/** 0..1: 1 when prices are equal, 0 when one is 3x the other or more. */
export function priceCloseness(a: Product, b: Product): number {
  const pa = price(a);
  const pb = price(b);
  if (!pa || !pb) return 0;
  const ratio = Math.max(pa, pb) / Math.min(pa, pb);
  return Math.max(0, 1 - (ratio - 1) / 2);
}

const sellable = (p: Product) => !p.preview && p.variants.some((v) => v.stock === null || v.stock > 0);

export function similarityScore(base: Product, other: Product): number {
  let score = 0;
  if (base.subSlug && base.subSlug === other.subSlug) score += 40;
  if (base.categorySlug && base.categorySlug === other.categorySlug) score += 25;
  if (base.brand && base.brand === other.brand) score += 15;
  score += Math.round(priceCloseness(base, other) * 15);
  const shared = words(base.name).filter((w) => words(other.name).includes(w)).length;
  score += Math.min(shared, 2) * 5;
  if (other.featured) score += 3;
  return score;
}

export function similarProducts(base: Product, all: Product[], limit = 4): Product[] {
  return all
    .filter((p) => p.id !== base.id && sellable(p))
    .map((p) => ({ p, s: similarityScore(base, p) }))
    .filter((x) => x.s >= MIN_SIMILAR_SCORE)
    .sort((a, b) => b.s - a.s || a.p.sortOrder - b.p.sortOrder || a.p.name.localeCompare(b.p.name))
    .slice(0, limit)
    .map((x) => x.p);
}

export function complementaryProducts(base: Product, all: Product[], limit = 4): Product[] {
  const wanted = PAIRS[base.categorySlug ?? ""] ?? [];
  if (wanted.length === 0) return [];
  return all
    .filter((p) => p.id !== base.id && sellable(p) && p.categorySlug && wanted.includes(p.categorySlug))
    .map((p) => {
      let s = (wanted.length - wanted.indexOf(p.categorySlug as string)) * 10;
      if (base.brand && base.brand === p.brand) s += 8;
      s += Math.round(priceCloseness(base, p) * 6);
      if (p.featured) s += 4;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s || a.p.sortOrder - b.p.sortOrder || a.p.name.localeCompare(b.p.name))
    .slice(0, limit)
    .map((x) => x.p);
}
