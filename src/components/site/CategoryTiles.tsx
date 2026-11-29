import { Link } from "@tanstack/react-router";
import { Dumbbell, Flame, FlaskConical, Layers, Zap, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  proteinas: Dumbbell,
  creatinas: FlaskConical,
  "pre-entrenos": Zap,
  quemadores: Flame,
};

/** Rounded category tiles: top-level categories only, icon by slug with a neutral fallback. */
export function CategoryTiles({ categories }: { categories: Category[] }) {
  const top = categories.filter((c) => !c.parentSlug);
  if (top.length === 0) return null;
  return (
    <section aria-labelledby="home-cats" className="mx-auto max-w-7xl px-4 pt-6 md:pt-10">
      <div className="mb-3 flex items-end justify-between">
        <h2 id="home-cats" className="text-lg font-extrabold md:text-2xl">Categorías</h2>
        <Link to="/catalogo" className="inline-flex h-11 items-center text-sm font-semibold text-primary hover:underline">Ver todo</Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] md:grid md:grid-cols-4 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden">
        {top.map((c) => {
          const Icon = ICONS[c.slug] ?? Layers;
          return (
            <li key={c.id} className="w-24 shrink-0 md:w-auto">
              <Link
                to="/catalogo"
                search={{ q: "", cat: c.slug, sub: "", sort: "destacados", page: 1 }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 text-center transition-colors hover:border-primary"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 text-xs font-semibold leading-tight">{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
