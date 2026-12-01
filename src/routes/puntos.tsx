import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Award } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useLoyalty } from "@/lib/loyalty-query";
import { CORDOBAS_PER_POINT_REDEEMED, earnPoints, fullRedeemPoints, partialRedeem } from "@/lib/loyalty";
import { formatCordobas } from "@/lib/format";
import { useAddToCart } from "@/components/site/ProductCard";

export const Route = createFileRoute("/puntos")({
  head: () => ({ meta: [{ title: "Mis puntos · Punto Fitness" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: PointsPage,
});

const KIND: Record<string, string> = { reserve: "Reservados", release: "Devueltos", redeem: "Canjeados", earn: "Acreditados" };

function PointsPage() {
  const { data: store } = useSuspenseQuery(storefrontQuery);
  const { user, verified, data, isLoading, isError } = useLoyalty();
  const balance = data?.balance ?? 0;
  const addToCart = useAddToCart();
  const rewards = store.products.flatMap((p) => p.variants.filter((v) => v.price > 0 && v.stock !== 0).map((v) => ({ p, v })));
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <h1 className="flex items-center gap-3 text-2xl font-extrabold md:text-4xl"><Award className="h-8 w-8 text-primary" aria-hidden="true" />Mis puntos</h1>
      <p className="mt-2 text-sm text-muted-foreground">1 punto por cada C$ 200 pagados en productos (sin envío ni parte cubierta con puntos); 1 punto = C$ 5 de descuento. Los puntos se acreditan solo cuando la tienda cierra la venta tras verificar tu pago.</p>
      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        {!user ? <p className="text-sm"><Link to="/cuenta" className="font-semibold text-primary hover:underline">Inicia sesión</Link> para ver tu saldo. Si compraste como invitado, pide por WhatsApp que vinculen tu pedido a tu cuenta verificada indicando el código del pedido.</p>
          : !verified ? <p className="text-sm text-muted-foreground">Confirma tu correo para acumular puntos.</p>
          : isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p>
          : isError || !data ? <p className="text-sm text-destructive">No pudimos cargar tus puntos.</p>
          : (
            // Rediseño visual v3: loyalty card look.
            <div className="pf-v3-loyalty relative overflow-hidden rounded-2xl p-5 text-white md:p-6">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-extrabold uppercase italic tracking-wide">Punto Fitness</p>
                <Award className="h-6 w-6 text-highlight" aria-hidden="true" />
              </div>
              <p className="mt-6 text-xs text-white/70">Disponibles (acreditados)</p>
              <p className="font-display text-5xl font-extrabold leading-none tabular-nums" data-testid="points-balance">{data.balance}</p>
              <p className="mt-2 text-sm text-white/80">Equivalen a {formatCordobas(data.balance * CORDOBAS_PER_POINT_REDEEMED)} de descuento</p>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/20 pt-4">
                <div><p className="text-xs text-white/70">Reservados en pedidos</p><p className="font-display text-xl font-bold tabular-nums">{data.reserved}</p></div>
                <div><p className="text-xs text-white/70">Remanente hacia el próximo punto</p><p className="font-display text-xl font-bold tabular-nums">{formatCordobas(data.carry)}</p></div>
              </div>
            </div>
          )}
      </section>
      {data && data.pending.length > 0 && (
        <section className="mt-6"><h2 className="text-lg font-bold">Pendientes de cierre (estimados)</h2>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {data.pending.map((o) => { const paid = o.subtotal - o.points_discount; return (
              <li key={o.code} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-3 text-sm"><span className="min-w-0 truncate">{o.code} · {formatCordobas(paid)} pagables</span><span>≈ {earnPoints(paid).points} pts{o.points_redeemed ? ` · ${o.points_redeemed} reservados` : ""}</span></li>); })}
          </ul></section>)}
      {data && data.history.length > 0 && (
        <section className="mt-6"><h2 className="text-lg font-bold">Historial</h2>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {data.history.map((h, i) => <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-3 text-sm"><span className="min-w-0 truncate">{KIND[h.kind]} · {h.code} · {new Date(h.created_at).toLocaleDateString("es-NI")}</span><span className="tabular-nums">{h.points} pts</span></li>)}
          </ul></section>)}
      <section className="mt-6"><h2 className="text-lg font-bold">Recompensas</h2>
        <p className="mt-1 text-xs text-muted-foreground">Vista previa: el canje se aplica al confirmar un pedido con sesión iniciada; precio, stock y saldo se verifican en la tienda.</p>
        {rewards.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Aún no hay productos publicados.</p> : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {rewards.map(({ p, v }) => { const part = partialRedeem(v.price, balance); return (
              <li key={v.id} className="rounded-xl border border-border bg-card p-4 text-sm">
                <Link to="/producto/$slug" params={{ slug: p.slug }} className="font-semibold hover:text-primary">{p.name}</Link>
                <p className="text-xs text-muted-foreground">{v.label} · {formatCordobas(v.price)}</p>
                <p className="mt-2">Canje total: {fullRedeemPoints(v.price)} puntos</p>
                {verified && <p className="text-xs text-muted-foreground">Con tus puntos: {part.points} pts (−{formatCordobas(part.discount)}) + {formatCordobas(part.cash)} en efectivo</p>}
                {verified && balance > 0 && <button type="button" onClick={() => addToCart(p, v.id, 1)} className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90">Agregar para canjear</button>}
              </li>); })}
          </ul>)}
      </section>
    </div>
  );
}
