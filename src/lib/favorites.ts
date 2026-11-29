import { useSyncExternalStore } from "react";

export const FAVORITES_STORAGE_KEY = "pf_favorites";
const MAX_FAVORITES = 60;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Only valid, unique product slugs survive; anything else in storage is discarded. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    const list =
      value && typeof value === "object" && Array.isArray((value as { items?: unknown }).items)
        ? (value as { items: unknown[] }).items
        : [];
    return [
      ...new Set(
        list.filter((s): s is string => typeof s === "string" && s.length <= 160 && SLUG.test(s)),
      ),
    ].slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

export function toggleFavorite(list: string[], slug: string): string[] {
  return list.includes(slug)
    ? list.filter((s) => s !== slug)
    : [slug, ...list].slice(0, MAX_FAVORITES);
}

const EMPTY: string[] = [];
let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (cache) return cache;
  try {
    cache = parseFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY));
  } catch {
    cache = [];
  }
  return cache;
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAVORITES_STORAGE_KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    has: (slug: string) => items.includes(slug),
    toggle: (slug: string) => {
      cache = toggleFavorite(read(), slug);
      try {
        window.localStorage.setItem(
          FAVORITES_STORAGE_KEY,
          JSON.stringify({ version: 1, items: cache }),
        );
      } catch {
        /* storage unavailable: keep in memory */
      }
      listeners.forEach((l) => l());
    },
  };
}
