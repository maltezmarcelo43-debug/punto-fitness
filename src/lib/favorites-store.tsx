import { useCallback, useSyncExternalStore } from "react";
import { FAVORITES_KEY, parseFavorites, toggleFavorite } from "./favorites";

const EMPTY: string[] = [];
let cache: string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    return parseFavorites(window.localStorage.getItem(FAVORITES_KEY));
  } catch {
    return EMPTY;
  }
}

function emit(next: string[]) {
  cache = next;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  if (!loaded) { cache = read(); loaded = true; }
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === FAVORITES_KEY) emit(read()); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

/** Favorites live only on this device (localStorage); no account needed. */
export function useFavorites() {
  const list = useSyncExternalStore(subscribe, () => cache, () => EMPTY);
  const toggle = useCallback((slug: string) => {
    const next = toggleFavorite(cache, slug);
    try { window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next)); } catch { /* memory only */ }
    emit(next);
  }, []);
  return { list, has: (slug: string) => list.includes(slug), toggle };
}
