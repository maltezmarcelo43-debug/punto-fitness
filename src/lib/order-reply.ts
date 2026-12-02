import { formatCordobas } from "./format";

export type ReplyOrder = {
  code: string;
  customerName: string;
  phone: string;
  municipality: string;
  address: string;
  subtotal: number;
  bundleDiscount: number;
  codeDiscount: number;
  pointsDiscount: number;
  items: { quantity: number; productName: string; variantLabel: string; lineTotal: number }[];
};

/** First name, capitalized: "mateo garcía" → "Mateo". */
export function firstName(full: string): string {
  const w = full.trim().split(/\s+/)[0] ?? "";
  return w ? w.charAt(0).toLocaleUpperCase("es") + w.slice(1).toLocaleLowerCase("es") : "";
}

/** Nicaraguan phone to the international digits WhatsApp expects ("8888 8888" → "50588888888"). */
export function whatsappNumber(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  if (d.length === 8) return `505${d}`;
  if (d.length >= 10 && d.length <= 15) return d;
  return null;
}

/** Ready-to-send message for the customer, confirming what they ordered. */
export function buildCustomerReply(o: ReplyOrder): string {
  const name = firstName(o.customerName);
  const discount = o.bundleDiscount + o.codeDiscount + o.pointsDiscount;
  const lines = [
    `¡Hola${name ? `, ${name}` : ""}! 👋 Te saluda Mateo, del equipo de Punto Fitness.`,
    "",
    `Recibimos tu pedido ${o.code}:`,
    ...o.items.map((i) => `• ${i.quantity} × ${i.productName} (${i.variantLabel}) — ${formatCordobas(i.lineTotal)}`),
    "",
    `Subtotal: ${formatCordobas(o.subtotal)}`,
    ...(o.bundleDiscount > 0 ? [`Descuento por combo: −${formatCordobas(o.bundleDiscount)}`] : []),
    ...(o.codeDiscount > 0 ? [`Descuento por código: −${formatCordobas(o.codeDiscount)}`] : []),
    ...(o.pointsDiscount > 0 ? [`Descuento por puntos: −${formatCordobas(o.pointsDiscount)}`] : []),
    ...(discount > 0 ? [`Total en productos: ${formatCordobas(o.subtotal - discount)}`] : []),
    "",
    `📍 Entrega en: ${o.municipality}, ${o.address}`,
    "🚚 El costo de envío hacia tu ubicación sería: ",
    "",
    "¿Deseas proceder con la agenda oficial de tu pedido o aún tienes más productos en mente que agregar? 💪",
  ];
  return lines.join("\n");
}
