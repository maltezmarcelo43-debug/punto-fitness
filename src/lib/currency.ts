import { useSyncExternalStore } from "react";

export type Currency = "NIO" | "USD";

/** Tasa oficial del BCN en córdobas por US$ 1. Fija todo 2026 (deslizamiento 0 %); verificada en el BCN el 27-nov-2026. */
export const USD_RATE = 36.6243;

const KEY = "pf-currency";
let current: Currency = "NIO";
const listeners = new Set<() => void>();

export function getCurrency(): Currency {
  return current;
}

export function setCurrency(next: Currency): void {
  if (next === current) return;
  current = next;
  try { localStorage.setItem(KEY, next); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

/** Reads the saved choice after hydration (server and first paint always use córdobas). */
export function loadStoredCurrency(): void {
  try {
    if (localStorage.getItem(KEY) === "USD") setCurrency("USD");
  } catch { /* storage unavailable */ }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, getCurrency, () => "NIO" as Currency);
}
