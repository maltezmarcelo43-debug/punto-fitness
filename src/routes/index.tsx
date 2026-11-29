import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { BrandBand } from "@/components/site/BrandBand";
import { ProductCard } from "@/components/site/ProductCard";
import { PreviewNotice } from "@/components/site/PreviewNotice";
import { Reveal } from "@/components/site/Reveal";
import { sortProducts } from "@/lib/catalog-logic";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Punto Fitness · Suplementos en Nicaragua" },
      { name: "description", content: "Proteínas, creatinas y pre-entrenos. Arma tu pedido en línea y coordinamos contigo la entrega." },
      { property: "og:title", content: "Punto Fitness · Suplementos en Nicaragua" },
      { property: "og:description", content: "Proteínas, creatinas y pre-entrenos. Arma tu pedido en línea y coordinamos contigo la entrega." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const featured = sortProducts(data.products, "destacados").slice(0, 4);
  const suggested = data.categories.find((c) => c.slug === "proteinas" && !c.parentSlug) ?? data.categories.find((c) => !c.parentSlug);

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-10 md:pb-14 md:pt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Suplementos en Nicaragua</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight md:text-5xl">
            Lo que necesitas para entrenar, en un solo punto.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground md:text-lg">
            Explora el catálogo, arma tu carrito y envía tu pedido. Te contactamos para coordinar la entrega y el pago.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/catalogo" className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
              Ver catálogo <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {suggested && (
              <Link
                to="/catalogo"
                search={{ q: "", cat: suggested.slug, sub: "", sort: "destacados", page: 1 }}
                className="inline-flex h-12 items-center rounded-lg border border-border px-6 text-sm font-semibold transition-colors hover:border-primary"
              >
                {suggested.name}
              </Link>
            )}
          </div>
        </div>
      </section>

      {data.band.enabled && <BrandBand brands={data.brands} durationSeconds={data.band.durationSeconds} />}

      <section aria-labelledby="featured-title" className="mx-auto max-w-7xl px-4 pt-12">
        <div className="mb-5 flex items-end justify-between gap-3">
          <h2 id="featured-title" className="text-xl font-bold md:text-2xl">Destacados</h2>
          <Link to="/catalogo" className="inline-flex h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline">
            Ver todo <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {data.source === "preview" && <PreviewNotice className="mb-5" />}
        <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {featured.map((p, i) => (
            <li key={p.id}>
              <Reveal className="h-full">
                <ProductCard product={p} eager={i < 2} />
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
