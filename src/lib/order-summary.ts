import type { ResolvedLine } from "./cart-logic";
import { formatCordobas } from "./format";
import { CONTACT_METHOD_LABELS, type CustomerInput } from "./order-schema";

export function buildOrderSummary(lines: ResolvedLine[], subtotal: number, customer?: CustomerInput, code?: string): string {
  const rows = lines
    .filter((l) => l.available)
    .map((l) => `- ${l.quantity} × ${l.name} (${l.variantLabel}) — ${formatCordobas(l.lineTotal)}`);
  const out = [code ? `Pedido Punto Fitness ${code}` : "Pedido Punto Fitness (sin registrar)", "", ...rows, "", `Subtotal: ${formatCordobas(subtotal)}`, "Envío: por coordinar"];
  if (customer) {
    out.push("", `Nombre: ${customer.name}`, `Teléfono: ${customer.phone}`);
    if (customer.email) out.push(`Correo: ${customer.email}`);
    out.push(`Municipio: ${customer.municipality}`, `Dirección: ${customer.address}`, `Contacto preferido: ${CONTACT_METHOD_LABELS[customer.contactMethod]}`);
    if (customer.notes) out.push(`Notas: ${customer.notes}`);
  }
  return out.join("\n");
}
