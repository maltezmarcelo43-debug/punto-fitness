import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";

export function PreviewBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary",
        className,
      )}
    >
      <Eye className="h-3 w-3" aria-hidden="true" />
      Vista previa
    </span>
  );
}

export function PreviewNotice({ className }: { className?: string }) {
  return (
    <div role="note" className={cn("flex items-start gap-3 rounded-xl border border-primary/30 bg-primary-soft p-3 text-sm", className)}>
      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="text-muted-foreground">
        <span className="font-semibold text-foreground">Vista previa del diseño.</span> Estos productos, fotos y precios son
        de demostración y no están verificados: no representan inventario ni disponibilidad. Se reemplazan al publicar el
        catálogo real.
      </p>
    </div>
  );
}
