import { Link } from "@tanstack/react-router";
import { Heart, ImageOff, Plus } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { formatCordobas, minPrice } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { PreviewBadge } from "./PreviewNotice";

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
      className={className}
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
    toast.success("Agregado al carrito", {
      description: `${product.name} · ${variant.label}`,
      action: { label: "Ver carrito", onClick: () => setDrawerOpen(true) },
    });
  };
}

export function FavoriteButton({ product, className = "" }: { product: Product; className?: string }) {
  const { has, toggle } = useFavorites();
  const active = has(product.slug);
  return (
    <button
      type="button"
      onClick={() => toggle(product.slug)}
      aria-pressed={active}
      aria-label={active ? `Quitar ${product.name} de favoritos` : `Guardar ${product.name} en favoritos`}
      className={`z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-card/85 text-foreground backdrop-blur-sm transition-colors hover:text-primary ${className}`}
    >
      <Heart className={`h-5 w-5 transition-transform duration-200 ${active ? "scale-110 fill-primary text-primary" : ""}`} aria-hidden="true" />
    </button>
  );
}

export function ProductCard({ product, eager }: { product: Product; eager?: boolean | undefined }) {
  const addToCart = useAddToCart();
  const price = minPrice(product.variants);
  const single = product.variants.length === 1 ? product.variants[0] : undefined;
  return (
    <article className="pf-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative aspect-square overflow-hidden bg-product-stage">
        <Link to="/producto/$slug" params={{ slug: product.slug }} className="block h-full" tabIndex={-1} aria-hidden="true">
          {/* object-contain keeps the whole photo: no destructive crop of packaged products. */}
          <ProductImage product={product} eager={eager} className="pf-card-img h-full w-full object-contain p-2 sm:p-3" />
        </Link>
        {product.preview && <PreviewBadge className="absolute left-2 top-2 bg-background/80" />}
        <FavoriteButton product={product} className="absolute right-1.5 top-1.5" />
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
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="min-w-0 whitespace-nowrap font-display text-base font-extrabold tabular-nums sm:text-xl">
            {!single && <span className="mr-1 block text-[11px] font-medium text-muted-foreground">Desde</span>}
            {price !== null ? formatCordobas(price) : "—"}
          </p>
          {single ? (
            <button
              type="button"
              onClick={() => addToCart(product, single.id, 1)}
              className="pf-card-reveal relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto sm:gap-1.5 sm:px-4"
              aria-label={`Agregar ${product.name} al carrito`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden text-sm font-semibold sm:inline">Agregar</span>
            </button>
          ) : (
            <Link
              to="/producto/$slug"
              params={{ slug: product.slug }}
              className="pf-card-reveal relative z-10 inline-flex h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-semibold hover:border-primary"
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
