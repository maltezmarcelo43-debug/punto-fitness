import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag, Trash2 } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useCart } from "@/lib/cart";
import { formatCordobas } from "@/lib/format";
import { useResolvedCart } from "@/components/site/CartDrawer";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { PreviewBadge } from "@/components/site/PreviewNotice";

export const Route = createFileRoute("/carrito")({
  head: () => ({
    meta: [
      { title: "Carrito · Punto Fitness" },
      { name: "description", content: "Revisa los productos de tu carrito en Punto Fitness." },
      { property: "og:title", content: "Carrito · Punto Fitness" },
      { property: "og:description", content: "Revisa los productos de tu carrito." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: CartPage,
});

function CartPage() {
  const { setQty, remove, hydrated } = useCart();
  const cart = useResolvedCart();

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-3xl">Carrito</h1>
      {!hydrated ? (
        <p className="mt-6 text-sm text-muted-foreground">Cargando carrito…</p>
      ) : cart.lines.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border p-10 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-semibold">Tu carrito está vacío</p>
          <Link to="/catalogo" className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">Ver catálogo</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 p-4 sm:grid-cols-[80px_minmax(0,1fr)_auto]">
                <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="block aspect-square overflow-hidden rounded-lg bg-muted" tabIndex={-1} aria-hidden="true">
                  {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
                </Link>
                <div className="min-w-0">
                  <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="line-clamp-2 text-sm font-semibold hover:text-primary">{l.name}</Link>
                  <p className="truncate text-xs text-muted-foreground">{l.variantLabel} · {formatCordobas(l.unitPrice)} c/u</p>
                  {l.preview && <PreviewBadge className="mt-1" />}
                  {!l.available && <p className="mt-1 text-xs text-destructive">Ya no está disponible; quítalo para continuar.</p>}
                  <div className="mt-3"><QuantityStepper size="sm" value={l.quantity} onChange={(n) => setQty(l.variantId, n)} label={`Cantidad de ${l.name}`} /></div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button type="button" onClick={() => remove(l.variantId)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive" aria-label={`Quitar ${l.name}`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-sm font-bold tabular-nums">{formatCordobas(l.lineTotal)}</span>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit space-y-3 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold">Resumen</h2>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Artículos</span><span className="tabular-nums">{cart.count}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-bold tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Envío</span><span>Por coordinar</span></div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><span>Total estimado</span><span className="tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            <p className="text-xs text-muted-foreground">El total final se confirma con precios vigentes al registrar el pedido. El costo de envío se coordina contigo.</p>
            <Link to="/pedido" className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">Revisar pedido</Link>
            <Link to="/catalogo" className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border text-sm font-semibold hover:border-primary">Seguir comprando</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
