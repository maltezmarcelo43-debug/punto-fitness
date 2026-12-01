import { Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { minPrice } from "@/lib/format";
import { productSoldOut, variantSoldOut } from "@/lib/availability";
import { useCart } from "@/lib/cart";
import { MAX_QTY } from "@/lib/cart-logic";
import { ProductImage, useAddToCart } from "./ProductCard";
import { FavoriteButton } from "./FavoriteButton";
import { Price } from "./Price";
import { Ribbon } from "./Ribbon";

function Tile({ product, eager }: { product: Product; eager: boolean }) {
  const addToCart = useAddToCart();
  const { items, setQty, remove } = useCart();
  const single = product.variants.length === 1 ? product.variants[0] : undefined;
  const line = single ? items.find((i) => i.variantId === single.id) : undefined;
  const soldOut = productSoldOut(product);
  const buyable = product.variants.filter((v) => !variantSoldOut(v));
  const price = minPrice(buyable.length > 0 ? buyable : product.variants);
  return (
    <article className="pf-card relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative aspect-square bg-product-stage">
        <ProductImage product={product} eager={eager} className="h-full w-full object-contain p-2" />
        <FavoriteButton slug={product.slug} name={product.name} className="absolute left-2 top-2" />
        {(product.badges?.length ?? 0) > 0 && (
          <div className="pointer-events-none absolute right-0 top-2 flex flex-col items-end gap-1">
            {product.badges?.slice(0, 2).map((b) => <Ribbon key={b} label={b} />)}
          </div>
        )}
        {soldOut && <span className="absolute bottom-2 right-2 z-10 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">Agotado</span>}
        {single && !soldOut && (
          <div className="absolute bottom-2 right-2 z-10">
            {line ? (
              <div role="group" aria-label={`Cantidad de ${product.name}`} className="inline-flex items-center rounded-full bg-primary text-primary-foreground shadow-md">
                <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full" aria-label="Disminuir cantidad" onClick={() => (line.quantity <= 1 ? remove(single.id) : setQty(single.id, line.quantity - 1))}>
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-5 text-center text-sm font-bold tabular-nums" aria-live="polite">{line.quantity}</span>
                <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40" aria-label="Aumentar cantidad" disabled={line.quantity >= MAX_QTY} onClick={() => setQty(single.id, line.quantity + 1)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => addToCart(product, single.id, 1)} aria-label={`Agregar ${product.name} al carrito`} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        {product.brand && <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{product.brand}</p>}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
          <Link to="/producto/$slug" params={{ slug: product.slug }} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{product.name}</Link>
        </h3>
        <p className="truncate text-xs text-muted-foreground">{single ? single.label : `${product.variants.length} presentaciones`}</p>
        <p className="mt-auto pt-2 font-display text-base font-extrabold tabular-nums">
          {!single && !soldOut && <span className="mr-1 text-[11px] font-medium text-muted-foreground">Desde</span>}
          {soldOut ? "Agotado" : price !== null ? <Price value={price} /> : "—"}
        </p>
      </div>
    </article>
  );
}

/** Two-column grid with inline quantity control, as in the reference mobile app. */
export function OffersGrid({ products, title, id }: { products: Product[]; title: string; id: string }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mx-auto max-w-7xl px-4 pt-4 md:pt-10">
      <div className="mb-3 flex items-end justify-between">
        <h2 id={id} className="text-lg font-extrabold md:text-3xl">{title}</h2>
        <Link to="/catalogo" className="inline-flex h-11 items-center text-sm font-semibold text-primary hover:underline">Ver todo</Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {products.map((p, i) => <li key={p.id}><Tile product={p} eager={i < 2} /></li>)}
      </ul>
    </section>
  );
}
