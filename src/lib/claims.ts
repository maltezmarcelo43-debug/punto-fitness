/** Order follow-up and claims are sent through the store's WhatsApp; nothing here is stored in the database. */
export const CLAIM_TYPES = [
  { value: "danado", label: "Producto dañado o abierto" },
  { value: "incorrecto", label: "Recibí un producto incorrecto" },
  { value: "faltante", label: "Falta un producto en mi pedido" },
  { value: "retraso", label: "Mi pedido se está retrasando" },
  { value: "cambio", label: "Quiero cambiar o cancelar mi pedido" },
  { value: "pago", label: "Duda sobre el pago o el precio" },
  { value: "otro", label: "Otro motivo" },
] as const;
export type ClaimType = (typeof CLAIM_TYPES)[number]["value"];

export const MAX_DETAIL = 500;
export const normalizeCode = (value: string) => value.trim().toUpperCase().replace(/\s+/g, "").slice(0, 40);
export const claimLabel = (type: ClaimType) => CLAIM_TYPES.find((t) => t.value === type)?.label ?? "Otro motivo";

export function buildStatusMessage(code: string): string {
  const c = normalizeCode(code);
  return c ? `Hola, quiero saber el estado de mi pedido ${c}.` : "Hola, quiero saber el estado de mi pedido.";
}

export function claimError(type: ClaimType | "", detail: string): string | null {
  if (!type) return "Elige el motivo de tu reclamo.";
  if (detail.trim().length < 5) return "Cuéntanos brevemente qué pasó (mínimo 5 caracteres).";
  if (detail.length > MAX_DETAIL) return `El detalle no puede pasar de ${MAX_DETAIL} caracteres.`;
  return null;
}

export function buildClaimMessage(input: { type: ClaimType; code: string; detail: string; name: string }): string {
  const code = normalizeCode(input.code);
  const lines = [
    "Hola, quiero hacer un reclamo o consulta sobre mi pedido.",
    `Pedido: ${code || "(no lo recuerdo)"}`,
    `Motivo: ${claimLabel(input.type)}`,
    `Detalle: ${input.detail.trim().slice(0, MAX_DETAIL)}`,
  ];
  const name = input.name.trim().slice(0, 100);
  if (name) lines.push(`Nombre: ${name}`);
  return lines.join("\n");
}
