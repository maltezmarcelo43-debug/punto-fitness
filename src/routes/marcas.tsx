import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Tags } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";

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
        <section className="py-12 text-center">
          <Tags className="mx-auto mb-4 h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Próximamente: nuestras marcas</h2>
          <Button asChild variant="outline" className="mt-6"><Link to="/catalogo">Ver catálogo <ArrowRight aria-hidden="true" /></Link></Button>
        </section>
      ) : (
        <ul className="divide-y divide-border">
          {data.brands.map((brand) => {
            const count = data.products.filter((p) => !p.preview && p.brand === brand.name).length;
            return (
              <li key={brand.id} id={`marca-${brand.id}`} className="grid scroll-mt-24 gap-5 py-8 sm:grid-cols-[160px_1fr]">
                {brand.logo ? <img src={brand.logo} alt={brand.name} loading="lazy" className="h-24 w-40 object-contain" /> : <Tags aria-hidden="true" className="h-10 w-10 text-muted-foreground" />}
                <div className="min-w-0">
                  <h2 className="break-words font-display text-xl font-bold">{brand.name}</h2>
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{brand.description || "Descripción pendiente de configurar."}</p>
                  <p className="mt-3 text-xs text-muted-foreground">{count > 0 ? `${count} ${count === 1 ? "producto publicado" : "productos publicados"}` : "Sin productos publicados por ahora."}</p>
                  <Button asChild variant="link" className="mt-2 px-0"><Link to="/catalogo" search={{ brand: brand.name, q: "", cat: "", sub: "", sort: "destacados", page: 1 }}>Ver productos <ArrowRight aria-hidden="true" /></Link></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}