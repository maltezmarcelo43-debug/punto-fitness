import type { Product } from "./types";
import { minPrice } from "./format";
import { parseQuery, searchScore, stripAccents } from "./search";
import { soldOutLast } from "./availability";

export type SortKey = "destacados" | "precio-asc" | "precio-desc" | "nombre";

export const SORT_LABELS: Record<SortKey, string> = {
  destacados: "Destacados",
  "precio-asc": "Precio: menor a mayor",
  "precio-desc": "Precio: mayor a menor",
  nombre: "Nombre A–Z",
};

export function normalize(text: string): string {
  return stripAccents(text).toLowerCase().trim();
}

export type CatalogQuery = { q: string; cat: string; sub: string; brand?: string; sort: SortKey; page: number; pageSize: number };

export function filterProducts(products: Product[], q: string, cat: string, sub: string, brand = ""): Product[] {
  const terms = parseQuery(q);
  return products.filter((p) => {
    if (brand && (p.preview || p.brand !== brand)) return false;
    if (cat && p.categorySlug !== cat) return false;
    if (sub && p.subSlug !== sub) return false;
    return searchScore(p, terms) > 0;
  });
}

/** Sold-out products always go to the very end, whatever the sort. */
export function sortProducts(products: Product[], sort: SortKey): Product[] {
  return soldOutLast(sortProductsRaw(products, sort));
}

function sortProductsRaw(products: Product[], sort: SortKey): Product[] {
  const list = [...products];
  const price = (p: Product) => minPrice(p.variants) ?? Number.POSITIVE_INFINITY;
  switch (sort) {
    case "precio-asc":
      return list.sort((a, b) => price(a) - price(b));
    case "precio-desc":
      return list.sort((a, b) => price(b) - price(a));
    case "nombre":
      return list.sort((a, b) => a.name.localeCompare(b.name, "es"));
    default:
      return list.sort((a, b) => Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder);
  }
}

/** Filters, sorts, then paginates. Page is clamped into the valid range. */
export function queryCatalog(products: Product[], query: CatalogQuery) {
  const matches = filterProducts(products, query.q, query.cat, query.sub, query.brand);
  const terms = parseQuery(query.q);
  // With a search text and the default order, the most relevant products come first (ties keep the store order).
  const filtered = soldOutLast(terms.length > 0 && query.sort === "destacados"
    ? sortProducts(matches, "destacados")
        .map((p) => ({ p, s: searchScore(p, terms) }))
        .sort((a, b) => b.s - a.s)
        .map((x) => x.p)
    : sortProducts(matches, query.sort));
  const pageSize = Math.max(1, Math.floor(query.pageSize));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Math.floor(query.page) || 1), totalPages);
  const start = (page - 1) * pageSize;
  return { items: filtered.slice(start, start + pageSize), total: filtered.length, page, totalPages };
}

/** Numeric page list with ellipses, e.g. [1, "…", 4, 5, 6, "…", 10]. */
export function pageList(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < totalPages - 1) out.push("…");
  out.push(totalPages);
  return out;
}
