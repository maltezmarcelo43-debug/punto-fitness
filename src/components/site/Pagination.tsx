import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageList } from "@/lib/catalog-logic";
import { cn } from "@/lib/utils";

const base = "inline-flex h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors";

export function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginación" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <Link
        from="/catalogo"
        to="."
        search={(prev) => ({ ...prev, page: Math.max(1, page - 1) })}
        disabled={page <= 1}
        aria-disabled={page <= 1}
        className={cn(base, "border-border", page <= 1 && "pointer-events-none opacity-40")}
        aria-label="Página anterior"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
      {pageList(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-muted-foreground" aria-hidden="true">…</span>
        ) : (
          <Link
            key={p}
            from="/catalogo"
            to="."
            search={(prev) => ({ ...prev, page: p })}
            aria-label={`Página ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(base, p === page ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary")}
          >
            {p}
          </Link>
        ),
      )}
      <Link
        from="/catalogo"
        to="."
        search={(prev) => ({ ...prev, page: Math.min(totalPages, page + 1) })}
        disabled={page >= totalPages}
        aria-disabled={page >= totalPages}
        className={cn(base, "border-border", page >= totalPages && "pointer-events-none opacity-40")}
        aria-label="Página siguiente"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </nav>
  );
}
