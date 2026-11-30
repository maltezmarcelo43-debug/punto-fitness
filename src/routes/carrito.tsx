import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag, Trash2 } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useCart } from "@/lib/cart";
import { formatCordobas } from "@/lib/format";
import { useResolvedCart } from "@/components/site/CartDrawer";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { PointsEstimate } from "@/components/loyalty/PointsEstimate";
import { useLoyalty } from "@/lib/loyalty-query";
import { FreeShippingBar } from "@/components/site/FreeShippingBar";
import { FreeShippingNote } from "@/components/site/FreeShippingNote";
import { freeShippingProgress } from "@/lib/shipping";
import { useBundlePreview } from "@/components/checkout/useBundlePreview";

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
  const loyalty = useLoyalty();
  const bundle = useBundlePreview(cart.lines.filter((l) => l.available).map((l) => ({ variant_id: l.variantId, quantity: l.quantity })));
  const bundleOff = Math.min(bundle.discount, cart.subtotal);
  const total = cart.subtotal - bundleOff;
  const freeShipping = freeShippingProgress(cart.count).qualifies;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-44 md:pt-12 lg:pb-0">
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
          <div className="space-y-3">
          <FreeShippingBar units={cart.count} />
          <ul className="space-y-3">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="grid grid-cols-[72px_minmax(0,1fr)_auto] gap-3 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[88px_minmax(0,1fr)_auto]">
                <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="block aspect-square overflow-hidden rounded-xl bg-product-stage" tabIndex={-1} aria-hidden="true">
                  {l.image && <img src={l.image} alt="" className="h-full w-full object-contain p-1" loading="lazy" />}
                </Link>
                <div className="min-w-0">
                  {l.available ? <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="line-clamp-2 text-sm font-semibold hover:text-primary">{l.name}</Link> : <p className="text-sm font-semibold">{l.name}</p>}
                  {l.available && <p className="truncate text-xs text-muted-foreground">{l.variantLabel} · {formatCordobas(l.unitPrice)} c/u</p>}
                  {l.available && <div className="mt-3"><QuantityStepper size="sm" value={l.quantity} onChange={(n) => setQty(l.variantId, n)} label={`Cantidad de ${l.name}`} /></div>}
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button type="button" onClick={() => remove(l.variantId)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive" aria-label={`Quitar ${l.name}`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {l.available && <span className="text-sm font-bold tabular-nums">{formatCordobas(l.lineTotal)}</span>}
                </div>
              </li>
            ))}
          </ul>
          </div>
          <aside className="h-fit space-y-3 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold">Resumen</h2>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Artículos</span><span className="tabular-nums">{cart.count}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            {bundleOff > 0 && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Ahorro en combo{bundle.names.length ? ` ${bundle.names.join(", ")}` : ""}</span><span className="tabular-nums text-success">−{formatCordobas(bundleOff)}</span></div>}
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Envío</span><span className={freeShipping ? "font-semibold text-success" : undefined}>{freeShipping ? <>Gratis · <FreeShippingNote /></> : "Se coordina contigo"}</span></div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><span>Total de productos</span><span className="tabular-nums">{formatCordobas(total)}</span></div>
            <PointsEstimate paid={total} carry={loyalty.data?.carry} />
            <p className="text-xs text-muted-foreground">Los precios se verifican al registrar el pedido. Puedes usar tus puntos y un código de descuento al revisar el pedido.</p>
            <Link to="/pedido" className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">Revisar pedido</Link>
            <Link to="/catalogo" className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border text-sm font-semibold hover:border-primary">Seguir comprando</Link>
          </aside>
        </div>
      )}
      {hydrated && cart.lines.length > 0 && (
        <div className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] z-30 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Total de productos</p>
              <p className="font-display text-lg font-extrabold tabular-nums">{formatCordobas(total)}</p>
            </div>
            <Link to="/pedido" className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">Revisar pedido</Link>
          </div>
        </div>
      )}
    </div>
  );
}
