import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useFavorites } from "@/lib/favorites";
import { ProductCard } from "@/components/site/ProductCard";

export const Route = createFileRoute("/favoritos")({
  head: () => ({
    meta: [
      { title: "Favoritos · Punto Fitness" },
      { name: "description", content: "Los productos que guardaste en este dispositivo." },
      { property: "og:title", content: "Favoritos · Punto Fitness" },
      { property: "og:description", content: "Los productos que guardaste en este dispositivo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { items } = useFavorites();
  // Resolve saved slugs against the current catalog: removed products simply disappear.
  const products = items
    .map((slug) => data.products.find((p) => p.slug === slug))
    .filter((p) => p !== undefined);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:py-12">
      <h1 className="text-2xl font-extrabold md:text-3xl">Favoritos</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Se guardan solo en este dispositivo y no reservan productos.
      </p>
      {products.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <Heart className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-semibold">Aún no guardas productos</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Toca el corazón de un producto para tenerlo a mano.
          </p>
          <Link
            to="/catalogo"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Ir al catálogo
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
