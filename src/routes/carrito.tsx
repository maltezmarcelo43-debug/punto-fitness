import "@/cart-motion.css";
import { useState } from "react";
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
  const [leaving, setLeaving] = useState<string[]>([]);
  const removeAnimated = (id: string) => {
    setLeaving((cur) => (cur.includes(id) ? cur : [...cur, id]));
    window.setTimeout(() => {
      remove(id);
      setLeaving((cur) => cur.filter((x) => x !== id));
    }, 320);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-52 md:pt-12 lg:pb-0">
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
            {cart.lines.map((l, i) => (
              <li key={l.variantId} style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }} className={`${leaving.includes(l.variantId) ? "pf-item-out" : "pf-item-in"} grid`}>
                <div className="flex min-h-0 gap-3 overflow-hidden rounded-2xl border border-border bg-card p-3">
                <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="block h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-product-stage sm:h-24 sm:w-24" tabIndex={-1} aria-hidden="true">
                  {l.image && <img src={l.image} alt="" className="h-full w-full object-contain p-1" loading="lazy" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {l.available ? <Link to="/producto/$slug" params={{ slug: l.productSlug }} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary">{l.name}</Link> : <p className="text-sm font-semibold">{l.name}</p>}
                      {l.available && <p className="mt-0.5 truncate text-xs text-muted-foreground">{l.variantLabel} · {formatCordobas(l.unitPrice)} c/u</p>}
                    </div>
                    <button type="button" onClick={() => removeAnimated(l.variantId)} className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-destructive active:scale-90" aria-label={`Quitar ${l.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {l.available && (
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <QuantityStepper size="sm" value={l.quantity} onChange={(n) => setQty(l.variantId, n)} label={`Cantidad de ${l.name}`} />
                      <span key={l.lineTotal} className="pf-bump whitespace-nowrap text-base font-bold tabular-nums">{formatCordobas(l.lineTotal)}</span>
                    </div>
                  )}
                </div>
                </div>
              </li>
            ))}
          </ul>
          </div>
          <aside className="h-fit space-y-3 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold">Resumen</h2>
            <div className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted-foreground">Artículos</span><span className="whitespace-nowrap tabular-nums">{cart.count}</span></div>
            <div className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted-foreground">Subtotal</span><span className="whitespace-nowrap tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            {bundleOff > 0 && <div className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 text-muted-foreground">Ahorro en combo{bundle.names.length ? ` ${bundle.names.join(", ")}` : ""}</span><span className="shrink-0 whitespace-nowrap tabular-nums text-success">−{formatCordobas(bundleOff)}</span></div>}
            <div className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted-foreground">Envío</span><span className={freeShipping ? "text-right font-semibold text-success" : "text-right"}>{freeShipping ? <>Gratis · <FreeShippingNote /></> : "Se coordina contigo"}</span></div>
            <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-base font-bold"><span className="min-w-0">Total de productos</span><span key={total} className="pf-bump whitespace-nowrap tabular-nums">{formatCordobas(total)}</span></div>
            <PointsEstimate paid={total} carry={loyalty.data?.carry} />
            <p className="text-xs text-muted-foreground">Los precios se verifican al registrar el pedido. Puedes usar tus puntos y un código de descuento al revisar el pedido.</p>
            <Link to="/pedido" className="hidden h-12 w-full items-center justify-center rounded-lg bg-primary lg:inline-flex text-sm font-semibold text-primary-foreground hover:bg-primary/90">Revisar pedido</Link>
            <Link to="/catalogo" className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border text-sm font-semibold hover:border-primary">Seguir comprando</Link>
          </aside>
        </div>
      )}
      {hydrated && cart.lines.length > 0 && (
        <div className="pf-bar-up fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] z-30 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-4">
            <div className="shrink-0">
              <p className="text-xs text-muted-foreground">Total de productos</p>
              <p key={total} className="pf-bump whitespace-nowrap font-display text-lg font-extrabold tabular-nums">{formatCordobas(total)}</p>
            </div>
            <Link to="/pedido" className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">Revisar pedido</Link>
          </div>
        </div>
      )}
    </div>
  );
}
