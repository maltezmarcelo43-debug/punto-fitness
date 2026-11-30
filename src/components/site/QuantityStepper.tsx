import { Minus, Plus } from "lucide-react";
import { MAX_QTY } from "@/lib/cart-logic";

export function QuantityStepper({
  value,
  onChange,
  label,
  size = "md",
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const btn = size === "sm" ? "h-10 w-10" : "h-11 w-11";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-lg border border-border bg-background">
      <button
        type="button"
        className={`${btn} inline-flex items-center justify-center rounded-l-lg text-muted-foreground transition hover:text-foreground active:scale-90 active:bg-muted disabled:opacity-40`}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Disminuir cantidad"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${btn} inline-flex items-center justify-center rounded-r-lg text-muted-foreground transition hover:text-foreground active:scale-90 active:bg-muted disabled:opacity-40`}
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QTY}
        aria-label="Aumentar cantidad"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
