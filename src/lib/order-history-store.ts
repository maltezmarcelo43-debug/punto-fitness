import { useCallback, useEffect, useState } from "react";
import {
  EMPTY_HISTORY,
  HISTORY_STORAGE_KEY,
  addOrder,
  dismissRestock,
  parseHistory,
  serializeHistory,
  type OrderHistory,
  type RememberedOrder,
} from "./order-history";

const CHANGE_EVENT = "pf-order-history";

export function readOrderHistory(): OrderHistory {
  try {
    return parseHistory(window.localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return EMPTY_HISTORY;
  }
}

function writeOrderHistory(history: OrderHistory) {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, serializeHistory(history));
  } catch {
    /* storage unavailable: the order itself is already registered; only the shortcut is lost */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Remembers a confirmed order on this device (products and quantities only). */
export function rememberPlacedOrder(order: RememberedOrder) {
  writeOrderHistory(addOrder(readOrderHistory(), order));
}

export function useOrderHistory() {
  const [history, setHistory] = useState<OrderHistory>(EMPTY_HISTORY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const load = () => setHistory(readOrderHistory());
    const onStorage = (e: StorageEvent) => {
      if (e.key === HISTORY_STORAGE_KEY) load();
    };
    load();
    setHydrated(true);
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, load);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, load);
    };
  }, []);

  const dismiss = useCallback((code: string) => writeOrderHistory(dismissRestock(readOrderHistory(), code)), []);

  return { history, hydrated, dismiss };
}
