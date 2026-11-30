import type { ResolvedLine } from "./cart-logic";
import { formatCordobas } from "./format";
import { freeShippingProgress } from "./shipping";
import { CONTACT_METHOD_LABELS, type CustomerInput } from "./order-schema";

export function buildOrderSummary(lines: ResolvedLine[], subtotal: number, customer?: CustomerInput, code?: string, discount = 0, pointsRedeemed = 0, codeDiscount = 0, discountCode = "", bundleDiscount = 0, bundleNames = ""): string {
  const rows = lines
    .filter((l) => l.available)
    .map((l) => `- ${l.quantity} × ${l.name} (${l.variantLabel}) — ${formatCordobas(l.lineTotal)}`);
  const out = [code ? `Pedido Punto Fitness ${code}` : "Pedido Punto Fitness (sin registrar)", "", ...rows, "", `Subtotal: ${formatCordobas(subtotal)}`];
  if (discount > 0) out.push(`Descuento con ${pointsRedeemed} puntos (reservados): -${formatCordobas(discount)}`);
  if (bundleDiscount > 0) out.push(`Combo${bundleNames ? ` ${bundleNames}` : ""}: -${formatCordobas(bundleDiscount)}`);
  if (codeDiscount > 0) out.push(`Código ${discountCode}: -${formatCordobas(codeDiscount)}`);
  if (discount > 0 || codeDiscount > 0 || bundleDiscount > 0) out.push(`Productos a pagar: ${formatCordobas(subtotal - discount - codeDiscount - bundleDiscount)}`);
  const units = lines.filter((l) => l.available).reduce((n, l) => n + l.quantity, 0);
  out.push(freeShippingProgress(units).qualifies ? "Envío: gratis con 3 o más productos (solo casco urbano de Managua; no aplica a CargoTrans)" : "Envío: por coordinar");
  if (customer) {
    out.push("", `Nombre: ${customer.name}`, `Teléfono: ${customer.phone}`);
    if (customer.email) out.push(`Correo: ${customer.email}`);
    out.push(`Municipio: ${customer.municipality}`, `Dirección: ${customer.address}`, `Contacto preferido: ${CONTACT_METHOD_LABELS[customer.contactMethod]}`);
    if (customer.notes) out.push(`Notas: ${customer.notes}`);
  }
  return out.join("\n");
}
