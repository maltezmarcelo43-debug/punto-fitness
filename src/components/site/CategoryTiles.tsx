import { Link } from "@tanstack/react-router";
import { ArrowRight, Dumbbell, Flame, FlaskConical, Layers, Zap, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  proteinas: Dumbbell,
  creatinas: FlaskConical,
  "pre-entrenos": Zap,
  quemadores: Flame,
};

// Brand-violet family: each category gets its own shade so the row feels alive but on-palette.
const GRADIENTS = [
  "linear-gradient(135deg, oklch(0.52 0.23 293), oklch(0.29 0.12 290))",
  "linear-gradient(135deg, oklch(0.56 0.22 330), oklch(0.31 0.12 320))",
  "linear-gradient(135deg, oklch(0.5 0.2 265), oklch(0.27 0.1 270))",
  "linear-gradient(135deg, oklch(0.54 0.2 310), oklch(0.3 0.1 300))",
];

/** Category cards: top-level categories only, each with the photo chosen in the admin (or an icon) and its own gradient. */
export function CategoryTiles({ categories, photos }: { categories: Category[]; photos: Record<string, string> }) {
  const top = categories.filter((c) => !c.parentSlug);
  if (top.length === 0) return null;
  return (
    <section aria-labelledby="home-cats" className="mx-auto max-w-7xl px-4 pt-6 md:pt-10">
      <div className="mb-3 flex items-end justify-between">
        <h2 id="home-cats" className="text-lg font-extrabold md:text-2xl">Categorías</h2>
        <Link to="/catalogo" className="inline-flex h-11 items-center text-sm font-semibold text-primary hover:underline">Ver todo</Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] md:grid md:grid-cols-4 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden">
        {top.map((c, i) => {
          const Icon = ICONS[c.slug] ?? Layers;
          const photo = photos[c.slug] ?? null;
          return (
            <li key={c.id} className="pf-v2-rise w-36 shrink-0 md:w-auto" style={{ animationDelay: `${i * 70}ms` }}>
              <Link
                to="/catalogo"
                search={{ q: "", cat: c.slug, sub: "", sort: "destacados", page: 1 }}
                style={{ background: GRADIENTS[i % GRADIENTS.length] }}
                className="group relative flex h-32 flex-col justify-between overflow-hidden rounded-2xl p-3 text-white shadow-md transition-transform duration-200 active:scale-95 md:h-36 md:hover:-translate-y-1"
              >
                <span className="line-clamp-2 max-w-[68%] text-sm font-extrabold leading-tight md:text-base">{c.name}</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                {photo ? (
                  <img
                    src={photo}
                    alt=""
                    loading="lazy"
                    className="absolute -bottom-3 -right-3 h-20 w-20 rotate-12 rounded-xl bg-white object-contain p-1 shadow-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 md:h-24 md:w-24"
                  />
                ) : (
                  <Icon className="absolute -bottom-2 -right-2 h-20 w-20 rotate-12 text-white/25" aria-hidden="true" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
