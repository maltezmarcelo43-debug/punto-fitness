import { useSyncExternalStore } from "react";

/** Rediseño visual v2: counter that increases each time a product is added, so cart icons can bounce. */
let pulses = 0;
const listeners = new Set<() => void>();

export function emitCartAdded(): void {
  pulses += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useCartPulse(): number {
  return useSyncExternalStore(subscribe, () => pulses, () => 0);
}
