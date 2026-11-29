// Discount codes. The database is the source of truth (see drizzle/pending/0009_discount_codes.sql);
// this module only mirrors the arithmetic for previews and validates what the person types.

export type CodeKind = "percent" | "fixed";

export const CODE_PATTERN = /^[A-Z0-9-]{3,24}$/;

/** Codes are case-insensitive: "  verano-10 " becomes "VERANO-10". Returns "" when it cannot be a code. */
export function normalizeCode(raw: string): string {
  const code = raw.trim().toUpperCase().replace(/\s+/g, "");
  return CODE_PATTERN.test(code) ? code : "";
}

const cents = (n: number) => Math.round(n * 100);

/** Discount in córdobas for a code on `base` (subtotal after points). Never exceeds the base. */
export function codeDiscount(kind: CodeKind, value: number, base: number): number {
  if (!(base > 0) || !(value > 0)) return 0;
  const raw = kind === "percent" ? Math.round((cents(base) * Math.min(value, 100)) / 100) : cents(value);
  return Math.min(raw, cents(base)) / 100;
}

export function describeCode(kind: CodeKind, value: number): string {
  return kind === "percent" ? `${value}% de descuento` : `C$ ${value} de descuento`;
}

export type CodeCheck = { valid: true; discount: number; label: string } | { valid: false; message: string };

/** Reads the answer of preview_discount_code defensively. */
export function parseCodeCheck(data: unknown): CodeCheck {
  if (typeof data !== "object" || data === null) return { valid: false, message: "No pudimos comprobar el código." };
  const d = data as Record<string, unknown>;
  if (d["valid"] === true && Number(d["discount"]) > 0) {
    return { valid: true, discount: Number(d["discount"]), label: typeof d["label"] === "string" ? d["label"] : "Descuento" };
  }
  return { valid: false, message: typeof d["message"] === "string" && d["message"] ? d["message"] : "El código no es válido." };
}
