import type { Product } from "./types";
import { minPrice } from "./format";

export type SortKey = "destacados" | "precio-asc" | "precio-desc" | "nombre";

export const SORT_LABELS: Record<SortKey, string> = {
  destacados: "Destacados",
  "precio-asc": "Precio: menor a mayor",
  "precio-desc": "Precio: mayor a menor",
  nombre: "Nombre A–Z",
};

export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export type CatalogQuery = { q: string; cat: string; sub: string; brand?: string; sort: SortKey; page: number; pageSize: number };

export function filterProducts(products: Product[], q: string, cat: string, sub: string, brand = ""): Product[] {
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (brand && (p.preview || p.brand !== brand)) return false;
    if (cat && p.categorySlug !== cat) return false;
    if (sub && p.subSlug !== sub) return false;
    if (terms.length === 0) return true;
    const hay = normalize(
      [p.name, p.brand ?? "", p.categoryName ?? "", p.subName ?? "", ...p.variants.map((v) => v.label)].join(" "),
    );
    return terms.every((t) => hay.includes(t));
  });
}

export function sortProducts(products: Product[], sort: SortKey): Product[] {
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
  const filtered = sortProducts(filterProducts(products, query.q, query.cat, query.sub, query.brand), query.sort);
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
