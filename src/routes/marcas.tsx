import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Tags } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { BrandLogo } from '@/components/site/BrandLogo';

export const Route = createFileRoute("/marcas")({
  head: () => ({
    meta: [
      { title: "Nuestras marcas · Punto Fitness" },
      { name: "description", content: "Conoce las marcas publicadas de Punto Fitness y consulta sus productos en el catálogo." },
      { property: "og:title", content: "Nuestras marcas · Punto Fitness" },
      { property: "og:description", content: "Marcas y productos del catálogo de Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: BrandsPage,
});

function BrandsPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <header className="border-b border-border pb-6">
        <p className="mb-2 text-sm font-semibold text-primary">Punto Fitness</p>
        <h1 className="text-2xl font-extrabold md:text-4xl">Nuestras marcas</h1>
      </header>
      {data.brands.length === 0 ? (
        <section className="pt-6">
          <p className="text-sm text-muted-foreground">Estamos preparando el catálogo.</p>
          <Button asChild variant="outline" className="mt-3 min-h-11"><Link to="/catalogo">Ver catálogo <ArrowRight aria-hidden="true" /></Link></Button>
        </section>
      ) : (
        // Rediseño visual v3: brand cards with a large logo and product count.
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {data.brands.map((brand) => {
            const count = data.products.filter((p) => !p.preview && p.brand === brand.name).length;
            return (
              <li key={brand.id} id={`marca-${brand.id}`} className="pf-v3-brand flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-border bg-card">
                <div className="flex h-32 items-center justify-center border-b border-border bg-[var(--brand-stage)]">
                  {brand.logo ? <div className="pf-brand-card scale-125 border-0 bg-transparent"><BrandLogo src={brand.logo} name={brand.name} scale={brand.logoScale ?? 100}/></div> : <Tags aria-hidden="true" className="h-10 w-10 text-muted-foreground" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="break-words font-display text-xl font-bold">{brand.name}</h2>
                    <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">{count > 0 ? `${count} ${count === 1 ? "producto" : "productos"}` : "Próximamente"}</span>
                  </div>
                  {brand.description && <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{brand.description}</p>}
                  <Button asChild variant="link" className="mt-auto self-start px-0 pt-3"><Link to="/catalogo" search={{ brand: brand.name, q: "", cat: "", sub: "", sort: "destacados", page: 1 }}>Ver productos <ArrowRight aria-hidden="true" /></Link></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
