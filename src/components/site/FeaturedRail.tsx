import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

export function FeaturedRail({
  products,
  labelledBy,
}: {
  products: Product[];
  labelledBy: string;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="relative">
      <div className="absolute -top-14 right-4 hidden gap-2 md:flex">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Ver destacados anteriores"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-primary"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label="Ver más destacados"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-primary"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <ul ref={rail} className="pf-rail pb-2" aria-labelledby={labelledBy}>
        {products.map((p, i) => (
          <li key={p.id}>
            <ProductCard product={p} eager={i < 2} />
          </li>
        ))}
      </ul>
    </div>
  );
}
