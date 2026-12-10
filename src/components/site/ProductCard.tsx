import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ImageOff, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { formatCordobas, minPrice } from "@/lib/format";
import { productSoldOut, variantSoldOut } from "@/lib/availability";
import { discountPercent } from "@/lib/product-extras";
import { useCart } from "@/lib/cart";
import { emitCartAdded } from "@/lib/cart-pulse";
import { pixelContents, trackPixel } from "@/lib/meta-pixel";
import { Price } from "./Price";
import { Ribbon } from "./Ribbon";

export function ProductImage({ product, className, eager }: { product: Product; className?: string; eager?: boolean | undefined }) {
  if (!product.image) {
    return (
      <div className={`flex items-center justify-center bg-muted text-muted-foreground ${className ?? ""}`}>
        <ImageOff className="h-8 w-8" aria-hidden="true" />
        <span className="sr-only">Imagen pendiente</span>
      </div>
    );
  }
  return (
    <img
      src={product.image}
      alt={product.name}
      className={`${className ?? ""} pf-v3-fade`}
      width={600}
      height={600}
      {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      decoding="async"
    />
  );
}

export function useAddToCart() {
  const { add, setDrawerOpen } = useCart();
  return (product: Product, variantId: string, quantity: number) => {
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return;
    add({
      variantId: variant.id,
      productSlug: product.slug,
      name: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      image: product.image,
      quantity,
      preview: product.preview,
    });
    emitCartAdded();
    trackPixel("AddToCart", { ...pixelContents([{ variantId: variant.id, quantity, unitPrice: variant.price }], variant.price * quantity), content_name: product.name });
    toast.success("Agregado al carrito", {
      // Rediseño visual v3: product thumbnail in the toast.
      description: product.image ? (
        <span className="flex items-center gap-2">
          <img src={product.image} alt="" className="h-10 w-10 shrink-0 rounded-md bg-white object-contain p-0.5" />
          <span className="min-w-0">{`${product.name} · ${variant.label}`}</span>
        </span>
      ) : `${product.name} · ${variant.label}`,
      action: { label: "Ver carrito", onClick: () => setDrawerOpen(true) },
    });
  };
}

const STAGE_HUES = [293, 330, 265, 310];
function stageHue(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  return STAGE_HUES[h % STAGE_HUES.length] ?? 293;
}

export function ProductCard({ product, eager }: { product: Product; eager?: boolean | undefined }) {
  const addToCart = useAddToCart();
  const soldOut = productSoldOut(product);
  const buyable = product.variants.filter((v) => !variantSoldOut(v));
  const price = minPrice(buyable.length > 0 ? buyable : product.variants);
  const single = product.variants.length === 1 ? product.variants[0] : undefined;
  const cheapest = product.variants.find((v) => v.price === price);
  const pct = cheapest ? discountPercent(cheapest.price, cheapest.compareAt) : null;
  const altPhoto = product.gallery?.find((g) => g && g !== product.image);
  const hue = stageHue(product.categoryName ?? product.brand ?? "");
  return (
    <article className="pf-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="pf-card-stage relative aspect-square overflow-hidden" style={{ "--pf-hue": hue } as CSSProperties}>
        <Link to="/producto/$slug" params={{ slug: product.slug }} className="block h-full" tabIndex={-1} aria-hidden="true">
          {/* object-contain keeps the whole photo: no destructive crop of packaged products. */}
          <ProductImage product={product} eager={eager} className="pf-card-img h-full w-full object-contain p-2 sm:p-3" />
          {altPhoto && <img src={altPhoto} alt="" loading="lazy" decoding="async" className="pf-card-alt pf-card-stage absolute inset-0 h-full w-full object-contain p-2 sm:p-3" />}
        </Link>
        {(!!pct || (product.badges?.length ?? 0) > 0) && (
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col items-start gap-1">
            {pct && <Ribbon label={`-${pct}%`} />}
            {product.badges?.slice(0, 2).map((b) => <Ribbon key={b} label={b} />)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {product.brand && <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{product.brand}</p>}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-[15px]">
          <Link to="/producto/$slug" params={{ slug: product.slug }} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <p className="truncate text-xs text-muted-foreground">
          {single ? single.label : `${product.variants.length} presentaciones`}
        </p>
        <div className="mt-auto flex flex-col items-stretch gap-3 pt-3">
          <p className="min-w-0 font-display text-lg font-extrabold leading-tight tabular-nums [overflow-wrap:anywhere] sm:text-2xl">
            {!single && !soldOut && <span className="mr-1 block text-[11px] font-medium text-muted-foreground">Desde</span>}
            {soldOut ? "Agotado" : price !== null ? <Price value={price} /> : "—"}
            {pct && cheapest?.compareAt && <span className="ml-1.5 text-[11px] font-medium text-muted-foreground line-through sm:text-xs">{formatCordobas(cheapest.compareAt)}</span>}
          </p>
          {soldOut ? (
            <button type="button" disabled className="relative z-10 inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-full bg-muted px-3 text-sm font-semibold text-muted-foreground" aria-label={`${product.name}: agotado`}>
              Agotado
            </button>
          ) : single ? (
            <button
              type="button"
              onClick={() => addToCart(product, single.id, 1)}
              className="pf-card-reveal pf-card-add relative z-10 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-3 text-primary-foreground transition-colors hover:bg-primary/90"
              aria-label={`Agregar ${product.name} al carrito`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-semibold">Agregar</span>
            </button>
          ) : (
            <Link
              to="/producto/$slug"
              params={{ slug: product.slug }}
              className="pf-card-reveal relative z-10 inline-flex h-11 w-full items-center justify-center rounded-full border border-border px-3 text-sm font-semibold hover:border-primary"
              aria-label={`Elegir presentación de ${product.name}`}
            >
              Elegir
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
