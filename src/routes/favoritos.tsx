import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useFavorites } from "@/lib/favorites-store";
import { ProductCard } from "@/components/site/ProductCard";
import type { Storefront } from "@/lib/types";

export const Route = createFileRoute("/favoritos")({
  loader: async ({ context }): Promise<Storefront> => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Favoritos · Punto Fitness" },
      { name: "description", content: "Tus productos guardados en Punto Fitness." },
      { property: "og:title", content: "Favoritos · Punto Fitness" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { list } = useFavorites();
  const bySlug = new Map(data.products.map((p) => [p.slug, p]));
  const products = list.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="mx-auto max-w-7xl px-4 pb-32 pt-6 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-3xl">Favoritos</h1>
      <p className="mt-1 text-sm text-muted-foreground">Se guardan en este dispositivo; no necesitas cuenta.</p>
      {products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-semibold">Aún no guardas favoritos</p>
          <p className="mt-1 text-sm text-muted-foreground">Toca el corazón en un producto para encontrarlo rápido después.</p>
          <Link to="/catalogo" search={{ q: "", cat: "", sub: "", sort: "destacados", page: 1 }} className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">Ver catálogo</Link>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
      )}
    </div>
  );
}
