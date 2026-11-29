export const FAVORITES_KEY = "pf_favorites";
export const MAX_FAVORITES = 60;

/** Reads stored JSON defensively: only a deduped list of short strings survives. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: string[] = [];
    for (const v of data) {
      if (typeof v === "string" && v.length > 0 && v.length <= 120 && !out.includes(v)) out.push(v);
      if (out.length >= MAX_FAVORITES) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** Adds the slug at the front, or removes it when already saved. */
export function toggleFavorite(list: string[], slug: string): string[] {
  if (list.includes(slug)) return list.filter((s) => s !== slug);
  return [slug, ...list].slice(0, MAX_FAVORITES);
}
