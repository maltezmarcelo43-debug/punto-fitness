import { Truck } from "lucide-react";
import { FreeShippingNote } from "./FreeShippingNote";
import { freeShippingProgress, FREE_SHIPPING_MIN_ITEMS } from "@/lib/shipping";

export function FreeShippingBar({ units }: { units: number }) {
  const p = freeShippingProgress(units);
  return (
    <div className="rounded-2xl border border-border bg-card p-3" data-testid="free-shipping">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Truck className={`h-4 w-4 text-primary ${p.qualifies ? "pf-pop" : ""}`} aria-hidden="true" />
        {p.qualifies
          ? "¡Tienes envío gratis!"
          : `Agrega ${p.remaining} ${p.remaining === 1 ? "producto más" : "productos más"} y el envío es gratis`}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={FREE_SHIPPING_MIN_ITEMS} aria-valuenow={Math.min(units, FREE_SHIPPING_MIN_ITEMS)} aria-label="Progreso hacia envío gratis">
        <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${Math.round(p.ratio * 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground"><FreeShippingNote /></p>
    </div>
  );
}
