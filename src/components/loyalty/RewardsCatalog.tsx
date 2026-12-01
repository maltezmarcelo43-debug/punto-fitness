import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Gift, ImageOff } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatCordobas } from "@/lib/format";
import { partialRedeem } from "@/lib/loyalty";
import type { RewardItem, RewardsConfig } from "@/lib/rewards";
import { cn } from "@/lib/utils";

/** Catalog of products that can be redeemed with points, configured in Admin → Recompensas. */
export function RewardsCatalog({
  config,
  items,
  balance,
  verified,
  onAdd,
}: {
  config: RewardsConfig;
  items: RewardItem[];
  balance: number;
  verified: boolean;
  onAdd: (product: Product, variantId: string) => void;
}) {
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const shown = onlyAffordable ? items.filter((i) => i.points <= balance) : items;
  const chip = "inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold transition-colors";
  return (
    <section className="mt-8" aria-labelledby="rewards-title">
      <h2 id="rewards-title" className="flex items-center gap-2 text-xl font-extrabold md:text-2xl">
        <Gift className="h-6 w-6 text-primary" aria-hidden="true" />
        {config.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{config.intro}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Agrega el producto al carrito y elige cuántos puntos usar al revisar tu pedido. Precio, stock y saldo se verifican en la tienda.
      </p>

      {verified && items.length > 0 && (
        <div className="mt-4 flex gap-2" role="group" aria-label="Filtrar recompensas">
          <button type="button" aria-pressed={!onlyAffordable} onClick={() => setOnlyAffordable(false)} className={cn(chip, !onlyAffordable ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
            Todas
          </button>
          <button type="button" aria-pressed={onlyAffordable} onClick={() => setOnlyAffordable(true)} className={cn(chip, onlyAffordable ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
            Me alcanza
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Pronto tendremos productos para canjear.</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Todavía no te alcanza para ninguna recompensa completa. Puedes usar tus puntos como descuento parcial.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {shown.map(({ product, variant, points }) => {
            const affordable = verified && balance >= points;
            const part = partialRedeem(variant.price, balance);
            const progress = Math.min(1, points > 0 ? balance / points : 0);
            return (
              <li key={variant.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
                <Link to="/producto/$slug" params={{ slug: product.slug }} className="relative block aspect-square bg-product-stage" aria-label={`Ver ${product.name}`}>
                  {product.image ? (
                    <img src={product.image} alt="" loading="lazy" className="h-full w-full object-contain p-3" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" aria-hidden="true" /></span>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-primary px-2.5 py-1 font-display text-xs font-extrabold text-primary-foreground shadow-sm tabular-nums">
                    {points} pts
                  </span>
                  {affordable && (
                    <span className="absolute right-2 top-2 rounded-full bg-success px-2 py-1 text-[11px] font-bold text-white shadow-sm">Te alcanza</span>
                  )}
                </Link>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  {product.brand && <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{product.brand}</p>}
                  <Link to="/producto/$slug" params={{ slug: product.slug }} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary">{product.name}</Link>
                  <p className="truncate text-xs text-muted-foreground">{variant.label}</p>
                  <p className="text-xs text-muted-foreground">o {formatCordobas(variant.price)}</p>
                  {verified && (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={points} aria-valuenow={Math.min(balance, points)} aria-label={`Tus puntos hacia ${product.name}`}>
                        <div className={cn("h-full rounded-full", affordable ? "bg-success" : "bg-primary")} style={{ width: `${Math.round(progress * 100)}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {affordable ? "Puedes canjearlo completo" : `Te faltan ${points - balance} pts`}
                        {!affordable && balance > 0 && ` · hoy: −${formatCordobas(part.discount)}`}
                      </p>
                    </div>
                  )}
                  <div className="mt-auto pt-3">
                    {verified && balance > 0 ? (
                      <button type="button" onClick={() => onAdd(product, variant.id)} className="inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                        {affordable ? "Canjear" : "Agregar y usar puntos"}
                      </button>
                    ) : (
                      <Link to="/producto/$slug" params={{ slug: product.slug }} className="inline-flex h-10 w-full items-center justify-center rounded-full border border-border px-3 text-xs font-semibold hover:border-primary">
                        Ver producto
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
