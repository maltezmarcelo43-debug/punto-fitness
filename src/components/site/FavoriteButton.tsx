import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { has, toggle } = useFavorites();
  const on = has(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={on}
      aria-label={on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      className={cn("relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:text-primary", className)}
    >
      <Heart className={cn("h-5 w-5", on && "fill-primary text-primary")} aria-hidden="true" />
    </button>
  );
}
