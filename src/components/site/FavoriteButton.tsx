import { useState } from "react";
import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { has, toggle } = useFavorites();
  const on = has(slug);
  // Rediseño visual v3: heart beat and sparks when saving.
  const [pop, setPop] = useState(0);
  return (
    <button
      type="button"
      onClick={() => { if (!on) setPop((n) => n + 1); toggle(slug); }}
      aria-pressed={on}
      aria-label={on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      className={cn("relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:text-primary", className)}
    >
      <Heart key={pop} className={cn("h-5 w-5", on && "fill-primary text-primary", on && pop > 0 && "pf-v3-heart")} aria-hidden="true" />
      {on && pop > 0 && <span key={`s${pop}`} className="pf-v3-burst" aria-hidden="true" />}
    </button>
  );
}
