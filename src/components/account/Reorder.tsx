import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { History, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { useCart } from "@/lib/cart";
import { useOrderHistory } from "@/lib/order-history-store";
import { daysSince, orderTitle, reorderToCartLines, restockCandidate, type RememberedOrder } from "@/lib/order-history";
import { cn } from "@/lib/utils";

/** Puts the products of a remembered order back in the cart using today's catalog. Repeating twice does not double quantities. */
export function useReorder() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { items, add, setQty, setDrawerOpen } = useCart();
  return (order: RememberedOrder) => {
    const { lines, skipped } = reorderToCartLines(order, data.products);
    if (lines.length === 0) {
      toast.error("Esos productos ya no están disponibles", { description: "Puedes buscar alternativas en el catálogo." });
      return;
    }
    for (const line of lines) {
      if (items.some((i) => i.variantId === line.variantId)) setQty(line.variantId, line.quantity);
      else add(line);
    }
    const missing = skipped > 0 ? `${skipped} ${skipped === 1 ? "ya no está disponible" : "ya no están disponibles"}. ` : "";
    toast.success(lines.length === 1 ? "Agregamos 1 producto a tu carrito" : `Agregamos ${lines.length} productos a tu carrito`, {
      description: `${missing}Revisa los precios de hoy antes de confirmar.`,
      action: { label: "Ver carrito", onClick: () => setDrawerOpen(true) },
    });
  };
}

export function ReorderSection() {
  const { history, hydrated } = useOrderHistory();
  const reorder = useReorder();
  if (!hydrated || history.orders.length === 0) return null;
  return (
    <section className="py-6" aria-labelledby="reorder-title">
      <h2 id="reorder-title" className="flex items-center gap-2 text-lg font-bold">
        <History className="h-5 w-5 text-primary" aria-hidden="true" />
        Repetir un pedido
      </h2>
      <p className="mt-3 text-sm text-muted-foreground">
        Tus últimos pedidos hechos en este dispositivo. Usamos los precios y la disponibilidad de hoy.
      </p>
      <ul className="mt-4 space-y-3">
        {history.orders.map((order) => {
          const units = order.items.reduce((sum, i) => sum + i.quantity, 0);
          return (
            <li key={order.code} className="rounded-xl border border-border p-4">
              <p className="text-xs text-muted-foreground">
                {order.code} · {new Date(order.placedAt).toLocaleDateString("es-NI")}
              </p>
              <p className="mt-1 text-sm font-semibold">{orderTitle(order)}</p>
              <p className="text-xs text-muted-foreground">{units} {units === 1 ? "unidad" : "unidades"}</p>
              <Button type="button" variant="outline" className="mt-3" onClick={() => reorder(order)}>
                <Repeat aria-hidden="true" /> Repetir pedido
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function RestockReminder({ className }: { className?: string }) {
  const { history, hydrated, dismiss } = useOrderHistory();
  const reorder = useReorder();
  if (!hydrated) return null;
  const now = new Date();
  const order = restockCandidate(history, now);
  if (!order) return null;
  return (
    <aside aria-label="Recordatorio de recompra" className={cn("rounded-2xl border border-primary/30 bg-primary-soft p-4", className)}>
      <p className="text-sm font-semibold">¿Te toca reponer?</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Tu último pedido fue hace {daysSince(order.placedAt, now)} días: {orderTitle(order)}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => reorder(order)}>
          <Repeat aria-hidden="true" /> Repetir pedido
        </Button>
        <Button type="button" variant="ghost" onClick={() => dismiss(order.code)}>
          Ahora no
        </Button>
      </div>
    </aside>
  );
}
