import { Award } from "lucide-react";
import { earnPoints } from "@/lib/loyalty";
import { formatCordobas } from "@/lib/format";

/** Estimated points for an amount paid in products. Never a credited balance. */
export function PointsEstimate({
  paid,
  carry,
  compact = false,
  className = "",
}: {
  paid: number;
  carry?: number | undefined;
  compact?: boolean;
  className?: string;
}) {
  const { points } = earnPoints(paid, carry ?? 0);
  return (
    <p
      className={`flex items-start ${compact ? "gap-3 text-base leading-relaxed text-foreground" : "gap-2 text-xs text-muted-foreground"} ${className}`}
      data-testid="points-estimate"
    >
      <Award
        className={`${compact ? "mt-1 h-5 w-5" : "mt-0.5 h-4 w-4"} shrink-0 text-primary`}
        aria-hidden="true"
      />
      <span className="min-w-0">
        {compact ? "Ganarías aproximadamente " : "Ganarías aprox. "}
        <strong className={compact ? "whitespace-nowrap font-bold text-primary" : "text-foreground"}>{points} {points === 1 ? "punto" : "puntos"}</strong>
        {!compact && carry ? ` (incluye tu remanente de ${formatCordobas(carry)})` : ""}.
        {!compact && " Se acreditan solo cuando la tienda cierra la venta tras verificar tu pago."}
      </span>
    </p>
  );
}
