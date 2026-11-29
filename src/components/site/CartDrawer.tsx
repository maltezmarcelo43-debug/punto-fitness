import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { resolveCart } from "@/lib/cart-logic";
import { formatCordobas } from "@/lib/format";
import { storefrontQuery } from "@/lib/queries";
import { QuantityStepper } from "./QuantityStepper";
import { PreviewBadge } from "./PreviewNotice";

export function useResolvedCart() {
  const { items } = useCart();
  const { data } = useQuery(storefrontQuery);
  return resolveCart(items, data?.products ?? []);
}

export function CartDrawer() {
  const { drawerOpen, setDrawerOpen, setQty, remove } = useCart();
  const cart = useResolvedCart();
  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-border bg-card p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-5 pr-16 text-left">
          <SheetTitle className="font-display text-lg">Tu carrito</SheetTitle>
          <SheetDescription>{cart.count === 0 ? "Aún no agregas productos." : `${cart.count} ${cart.count === 1 ? "artículo" : "artículos"}`}</SheetDescription>
        </SheetHeader>
        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">Tu carrito está vacío.</p>
            <Link to="/catalogo" onClick={() => setDrawerOpen(false)} className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">
              Ver catálogo
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
              {cart.lines.map((l) => (
                <li key={l.variantId} className="flex gap-3 py-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold">{l.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{l.variantLabel}</p>
                    {l.preview && <PreviewBadge className="mt-1" />}
                    {!l.available && <p className="mt-1 text-xs text-destructive">Ya no está disponible</p>}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityStepper size="sm" value={l.quantity} onChange={(n) => setQty(l.variantId, n)} label={`Cantidad de ${l.name}`} />
                      <span className="text-sm font-bold tabular-nums">{formatCordobas(l.lineTotal)}</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => remove(l.variantId)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive" aria-label={`Quitar ${l.name}`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-border p-5">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-bold tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Envío</span><span>Por coordinar</span></div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link to="/carrito" onClick={() => setDrawerOpen(false)} className="inline-flex h-11 items-center justify-center rounded-lg border border-border text-sm font-semibold hover:border-primary">
                  Ver carrito
                </Link>
                <Link to="/pedido" onClick={() => setDrawerOpen(false)} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  Revisar pedido
                </Link>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
