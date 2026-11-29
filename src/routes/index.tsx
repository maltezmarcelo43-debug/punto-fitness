import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { BrandBand } from "@/components/site/BrandBand";
import { FeaturedRail } from "@/components/site/FeaturedRail";
import { RestockReminder } from "@/components/account/Reorder";
import { CombosSection } from "@/components/site/CombosSection";
import { sortProducts } from "@/lib/catalog-logic";
import { HOME_DEFAULTS } from '@/lib/home-content';
import { Button } from '@/components/ui/button';
import type { Storefront } from '@/lib/types';

export const Route = createFileRoute("/")({
  loader: async ({ context }): Promise<Storefront> => context.queryClient.ensureQueryData(storefrontQuery),
  head: ({loaderData}) => ({
    meta: [
      { title: "Punto Fitness · Suplementos en Nicaragua" },
      { name: "description", content: "Proteínas, creatinas y pre-entrenos. Arma tu pedido en línea y coordinamos contigo la entrega." },
      { property: "og:title", content: "Punto Fitness · Suplementos en Nicaragua" },
      { property: "og:description", content: "Proteínas, creatinas y pre-entrenos. Arma tu pedido en línea y coordinamos contigo la entrega." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.home?.image.startsWith('https://') ? [{property:'og:image',content:loaderData.home.image},{name:'twitter:image',content:loaderData.home.image}] : []),
    ],
  }),
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const home = data.home ?? HOME_DEFAULTS;
  const ctaDestination = home.ctaDestination === 'contacto' ? '/contacto' : home.ctaDestination === 'marcas' ? '/marcas' : '/catalogo';
  const featured = sortProducts(data.products, "destacados").slice(0, 10);
  const suggested = data.categories.find((c) => c.slug === "proteinas" && !c.parentSlug) ?? data.categories.find((c) => !c.parentSlug);

  return (
    <>
      {home.announcement && <p className="border-b border-border bg-primary-soft px-4 py-2.5 text-center text-sm text-foreground">{home.announcement}</p>}
      <section className="mx-auto max-w-7xl px-4 pt-4 md:pt-8">
        <div className={`relative overflow-hidden rounded-3xl border border-border ${home.image ? "bg-product-stage" : "bg-card"}`}>
          {home.image ? (
            <>
              <img src={home.image} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" width={1600} height={900} />
              <div className="absolute inset-0 bg-linear-to-r from-background/95 via-background/70 to-transparent" aria-hidden="true" />
            </>
          ) : (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-soft blur-3xl md:h-96 md:w-96" />
              <span className="absolute -bottom-10 right-4 select-none font-display text-[9rem] font-extrabold leading-none text-primary/10 md:text-[15rem]">PF</span>
            </div>
          )}
          <div className="relative max-w-xl px-6 py-10 md:px-12 md:py-20">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Punto Fitness</p>
            <h1 className="mt-3 text-[1.75rem] font-extrabold leading-[1.1] md:text-5xl">{home.title}</h1>
            <p className="mt-4 max-w-md text-sm text-muted-foreground md:text-base">{home.subtitle}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild className="h-12 rounded-full px-6"><Link to={ctaDestination}>{home.cta} <ArrowRight aria-hidden="true" /></Link></Button>
              {suggested && (
                <Link
                  to="/catalogo"
                  search={{ q: "", cat: suggested.slug, sub: "", sort: "destacados", page: 1 }}
                  className="inline-flex h-12 items-center rounded-full border border-border bg-background/60 px-5 text-sm font-semibold transition-colors hover:border-primary"
                >
                  {suggested.name}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-6">
        <RestockReminder />
        <CombosSection />
      </div>

      {featured.length > 0 && <section aria-labelledby="featured-title" className="mx-auto max-w-7xl pt-10 md:pt-14">
        <div className="mb-5 flex items-end justify-between gap-3 px-4">
          <div className="min-w-0">
            <h2 id="featured-title" className="text-2xl font-extrabold md:text-3xl">Destacados</h2>
          </div>
          <Link to="/catalogo" className="inline-flex h-11 shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline md:mr-28">
            Ver todo <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <FeaturedRail products={featured} labelledBy="featured-title" />
      </section>}

      {data.band.enabled && data.brands.length > 0 && <div className="mt-8 md:mt-12"><BrandBand brands={data.brands} durationSeconds={data.band.durationSeconds} /></div>}
    </>
  );
}
