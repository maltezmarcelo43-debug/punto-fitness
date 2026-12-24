import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BrandLogo } from "@/components/site/BrandLogo";
import { Check, ChevronDown, ChevronLeft, ShoppingBag, TriangleAlert, Truck, ZoomIn } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { formatCordobas } from "@/lib/format";
import { variantSoldOut } from "@/lib/availability";
import { clampQty } from "@/lib/cart-logic";
import { ProductCard, ProductImage, useAddToCart } from "@/components/site/ProductCard";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { PointsEstimate } from "@/components/loyalty/PointsEstimate";
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/button';
import { ShareButton } from "@/components/site/ShareButton";
import { FreeShippingNote } from "@/components/site/FreeShippingNote";
import { FavoriteButton } from "@/components/site/FavoriteButton";
import { productPath } from "@/lib/share";
import { discountPercent } from "@/lib/product-extras";
import { complementaryProducts, similarProducts } from "@/lib/related-products";
import { Price } from "@/components/site/Price";
import { Ribbon } from "@/components/site/Ribbon";
import { PhotoLightbox } from "@/components/site/PhotoLightbox";
import { pixelContents, trackPixel } from "@/lib/meta-pixel";

export const Route = createFileRoute("/producto/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(storefrontQuery);
    const product = data.products.find((p) => p.slug === params.slug);
    if (!product) throw notFound();
    return { name: product.name, brand: product.brand, image: product.image };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Producto no disponible · Punto Fitness" }, { name: "description", content: "Este producto no está publicado en Punto Fitness." }, { property: "og:title", content: "Producto no disponible · Punto Fitness" }, { property: "og:description", content: "Consulta los productos publicados en el catálogo de Punto Fitness." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.name} · Punto Fitness`;
    const desc = `${loaderData.name}${loaderData.brand ? ` de ${loaderData.brand}` : ""}. Agrégalo a tu pedido en Punto Fitness.`;
    const meta = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (loaderData.image?.startsWith("https://")) {
      meta.push({ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image });
    }
    return { meta };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Producto no encontrado</h1>
      <p className="mt-2 text-muted-foreground">Puede que ya no esté publicado.</p>
      <Link to="/catalogo" className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">Ir al catálogo</Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">No se pudo cargar el producto</h1>
      <p className="mt-2 text-muted-foreground">{error instanceof Error ? "Inténtalo de nuevo en un momento." : ""}</p>
    </div>
  ),
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(storefrontQuery);
  const product = data.products.find((p) => p.slug === slug);
  const [variantId, setVariantId] = useState(product?.variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState<string | null>(null);
  const addToCart = useAddToCart();
  const buyRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const closeLightbox = useCallback(() => setLightbox(false), []);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry) setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [product?.id]);
  const viewed = product ? (product.variants.find((v) => v.id === variantId) ?? product.variants[0]) : undefined;
  useEffect(() => {
    if (!product || !viewed) return;
    trackPixel("ViewContent", { ...pixelContents([{ variantId: viewed.id, quantity: 1, unitPrice: viewed.price }], viewed.price), content_name: product.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, viewed?.id]);
  if (!product) return null;
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const related = similarProducts(product, data.products);
  const complements = complementaryProducts(product, data.products);
  const outOfStock = variant ? variantSoldOut(variant) : false;
  const brand = product.brand ? data.brands.find((b) => b.name === product.brand) : undefined;
  const pct = variant ? discountPercent(variant.price, variant.compareAt) : null;

  return (
    <div className="pf-v1 mx-auto max-w-7xl px-4 pt-6 md:pt-10">
      <Link to="/catalogo" className="inline-flex h-11 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Catálogo
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-12">
        <div>
        <div className="relative overflow-hidden rounded-3xl border border-border bg-product-stage">
          {(photo ?? product.image) ? (
            <button type="button" onClick={() => setLightbox(true)} aria-label="Ampliar foto" className="block w-full cursor-zoom-in">
              <ProductImage product={{...product,image:photo ?? product.image}} eager className="aspect-square w-full object-contain p-6" />
              <span className="pointer-events-none absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md" aria-hidden="true"><ZoomIn className="h-4 w-4" /></span>
            </button>
          ) : (
            <ProductImage product={{...product,image:photo ?? product.image}} eager className="aspect-square w-full object-contain p-6" />
          )}
        </div>
        {lightbox && (photo ?? product.image) && <PhotoLightbox src={(photo ?? product.image) as string} alt={product.name} onClose={closeLightbox} />}
        {(product.gallery?.length ?? 0)>0 && <div className="mt-3 flex flex-wrap gap-2" aria-label="Fotos del producto">{[product.image,...(product.gallery??[])].filter((v):v is string=>!!v).map((url,i)=><Button key={url} variant="outline" className="h-16 w-16 p-1" aria-label={`Ver foto ${i+1}`} aria-pressed={(photo??product.image)===url} onClick={()=>setPhoto(url)}><img src={url} alt="" className="h-full w-full object-contain"/></Button>)}</div>}
        </div>
        <div className="flex flex-col">
          {product.brand && (brand ? (
            <div>
              <Link to="/marcas" hash={`marca-${brand.id}`} aria-label={`Ver la marca ${brand.name}`} className="pf-brand-card transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring">
                {brand.logo ? <BrandLogo src={brand.logo} name={brand.name} scale={brand.logoScale ?? 100} /> : <span className="px-3 text-center font-display text-xs font-semibold">{brand.name}</span>}
              </Link>
            </div>
          ) : <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">{product.brand}</p>)}
          {(product.badges?.length ?? 0) > 0 && <ul className="mt-3 flex flex-wrap gap-2" aria-label="Etiquetas">{product.badges?.map((b) => <li key={b}><Ribbon label={b} /></li>)}</ul>}
          <h1 className="mt-2 text-2xl font-extrabold leading-tight md:text-4xl">{product.name}</h1>
          {(product.categoryName || product.subName) && (
            <p className="mt-2 text-sm text-muted-foreground">{[product.categoryName, product.subName].filter(Boolean).join(" · ")}</p>
          )}
          <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display text-3xl font-bold tabular-nums">
            <span>{variant ? (outOfStock ? "Agotado" : <Price value={variant.price} />) : "—"}</span>
            {pct && variant?.compareAt && <>
              <span className="text-lg font-medium text-muted-foreground line-through">{formatCordobas(variant.compareAt)}</span>
              <span className="rounded-full bg-destructive px-2.5 py-0.5 text-sm font-bold text-white">-{pct}%</span>
            </>}
          </p>

          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-semibold">Presentación</legend>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <label key={v.id} className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  v.id === variant?.id ? "border-primary bg-primary-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
                  <input type="radio" name="variant" value={v.id} checked={v.id === variant?.id} onChange={() => setVariantId(v.id)} className="sr-only" />
                  {v.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div ref={buyRef} className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={(n) => setQty(clampQty(n))} label="Cantidad" />
            <button
              type="button"
              disabled={!variant || outOfStock}
              onClick={() => variant && addToCart(product, variant.id, qty)}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:flex-none"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {outOfStock ? "Agotado" : "Agregar al carrito"}
            </button>
          </div>
          <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
            {variant && !outOfStock && (
              <PointsEstimate
                compact
                className="border-b border-border bg-primary-soft px-4 py-3.5"
                paid={variant.price * qty}
              />
            )}
            <p className="flex items-start gap-3 px-4 py-3.5 text-base leading-relaxed text-foreground">
              <Truck className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">
                <strong className="font-semibold">Envío gratis</strong> al llevar 3 o más productos,{" "}
                <FreeShippingNote label="aplican restricciones" />.
              </span>
            </p>
          </div>
          <div className="mt-4 flex items-start gap-2"><FavoriteButton slug={product.slug} name={product.name} className="border border-border bg-card" /><ShareButton path={productPath(product.slug)} label={`${product.name} en Punto Fitness`} /></div>

          <div className="mt-8 divide-y divide-border border-y border-border">
            <details open className="pf-v2-acc">
              <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Descripción</h2>
                <ChevronDown className="pf-v2-acc-chevron h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </summary>
              <p className="pb-5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {product.description || "Descripción pendiente de publicar."}
              </p>
            </details>
            {(product.benefits?.length ?? 0) > 0 && (
              <details className="pf-v2-acc">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Beneficios</h2>
                  <ChevronDown className="pf-v2-acc-chevron h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </summary>
                <ul className="space-y-2 pb-5">
                  {product.benefits?.map((b) => <li key={b} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span>{b}</span></li>)}
                </ul>
              </details>
            )}
            {product.usage && (
              <details className="pf-v2-acc">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Modo de uso</h2>
                  <ChevronDown className="pf-v2-acc-chevron h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </summary>
                <p className="pb-5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.usage}</p>
              </details>
            )}
          </div>
          {product.warnings && (
            <div className="mt-6 rounded-xl border border-border bg-muted/50 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider"><TriangleAlert className="h-4 w-4" aria-hidden="true" /> Advertencias</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.warnings}</p>
            </div>
          )}
        </div>
      </div>

      {complements.length > 0 && (
        <section aria-labelledby="complements-title" className="mt-14">
          <h2 id="complements-title" className="mb-5 text-xl font-bold">Combina bien con</h2>
          <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
            {complements.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-14">
          <h2 id="related-title" className="mb-5 text-xl font-bold">Productos similares</h2>
          <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
            {related.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      )}
      {showBar && variant && (
        <div className="pf-sticky-buy fixed bottom-[calc(92px+env(safe-area-inset-bottom,0px))] left-3 right-[68px] z-20 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-2 pl-4 shadow-lg backdrop-blur-md md:hidden">
          <p className="min-w-0 flex-1 truncate font-display text-lg font-extrabold tabular-nums">{outOfStock ? "Agotado" : <Price value={variant.price} />}</p>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, variant.id, qty)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {outOfStock ? "Agotado" : "Agregar"}
          </button>
        </div>
      )}
    </div>
  );
}
