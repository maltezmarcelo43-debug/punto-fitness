import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CART_STORAGE_KEY,
  addLine,
  parseStoredCart,
  removeLine,
  serializeCart,
  setLineQty,
  type CartLine,
} from "./cart-logic";
import { useCurrency } from "./currency";

type CartContextValue = {
  items: CartLine[];
  hydrated: boolean;
  add: (line: CartLine) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStorage(): CartLine[] {
  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setItems(readStorage());
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      // Only product lines are stored; never customer form data.
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(items));
    } catch {
      /* storage unavailable: cart lives in memory */
    }
  }, [items, hydrated]);

  const add = useCallback((line: CartLine) => setItems((s) => addLine(s, line)), []);
  const setQty = useCallback((id: string, qty: number) => setItems((s) => setLineQty(s, id, qty)), []);
  const remove = useCallback((id: string) => setItems((s) => removeLine(s, id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, hydrated, add, setQty, remove, clear, drawerOpen, setDrawerOpen }),
    [items, hydrated, add, setQty, remove, clear, drawerOpen],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  // Re-render price displays when the customer switches between córdobas and dollars.
  useCurrency();
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
