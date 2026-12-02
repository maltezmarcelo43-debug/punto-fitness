import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { storefrontQuery } from "@/lib/queries";
import { whatsappMessageHref } from "@/lib/channels";
import { BrandBand } from "@/components/site/BrandBand";
import { HeroBanner } from "@/components/site/HeroBanner";
import { HomeSearch } from "@/components/site/HomeSearch";
import { CategoryTiles } from "@/components/site/CategoryTiles";
import { OffersGrid } from "@/components/site/OffersGrid";
import { RestockReminder } from "@/components/account/Reorder";
import { CombosSection } from "@/components/site/CombosSection";
import { PromoPopup } from "@/components/site/PromoPopup";
import { sortProducts } from "@/lib/catalog-logic";
import { HOME_DEFAULTS } from '@/lib/home-content';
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
  const ctaDestination = home.ctaDestination === 'contacto' ? '/contacto' as const : home.ctaDestination === 'marcas' ? '/marcas' as const : '/catalogo' as const;
  const featured = sortProducts(data.products, "destacados").slice(0, 13);
  const suggested = data.categories.find((c) => c.slug === "proteinas" && !c.parentSlug) ?? data.categories.find((c) => !c.parentSlug);

  return (
    <div className="pf-v1">
      <PromoPopup products={featured} />
      {home.announcement && <p className="border-b border-border bg-primary-soft px-4 py-2.5 text-center text-sm text-foreground">{home.announcement}</p>}
      <div className="mx-auto max-w-7xl px-4 pt-4 md:hidden"><HomeSearch /></div>
      <section className="mx-auto max-w-7xl px-4 pt-4 md:pt-8">
        <HeroBanner home={home} slides={data.homeSlides ?? []} whatsappHref={whatsappMessageHref(data.channels.find((c) => c.key === "whatsapp"), "Hola Punto Fitness, tengo una duda sobre mi pedido.")} destination={ctaDestination} {...(suggested ? { suggested } : {})} products={featured} />
      </section>

      {data.band.enabled && data.brands.length > 0 && <div className="mt-6 md:mt-8"><BrandBand brands={data.brands} durationSeconds={data.band.durationSeconds} /></div>}

      <div className="pf-slash" aria-hidden="true" />
      <div className="pf-hex-bg pb-2">
        <CategoryTiles categories={data.categories} photos={data.categoryPhotos ?? {}} />

        <OffersGrid products={featured} title="Destacados" id="featured-title" />

        <div id="ofertas" className="mx-auto max-w-7xl scroll-mt-24 px-4 empty:hidden">
          <RestockReminder />
          <CombosSection />
        </div>
      </div>
    </div>
  );
}
