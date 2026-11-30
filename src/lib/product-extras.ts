/** Admin-editable product page content, stored in store_settings under "product_extras": { [productId]: ProductExtras }. */
export type ProductExtras = {
  badges: string[];
  /** Previous price per presentation label (shown crossed out when higher than the current price). */
  compare: Record<string, number>;
  benefits: string[];
  usage: string;
  warnings: string;
};
export const BADGE_SUGGESTIONS = ['Nuevo', 'Más vendido', 'Oferta', 'Últimas unidades', 'Recomendado'];
export const emptyExtras = (): ProductExtras => ({ badges: [], compare: {}, benefits: [], usage: '', warnings: '' });

const UUID = /^[0-9a-f-]{36}$/i;
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function parseExtras(value: unknown): ProductExtras {
  const out = emptyExtras();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  const v = value as Record<string, unknown>;
  if (Array.isArray(v['badges'])) out.badges = v['badges'].map((b) => clean(b, 24)).filter(Boolean).slice(0, 3);
  if (Array.isArray(v['benefits'])) out.benefits = v['benefits'].map((b) => clean(b, 160)).filter(Boolean).slice(0, 12);
  out.usage = clean(v['usage'], 1500);
  out.warnings = clean(v['warnings'], 1500);
  const c = v['compare'];
  if (c && typeof c === 'object' && !Array.isArray(c)) {
    for (const [label, n] of Object.entries(c as Record<string, unknown>)) {
      const num = Number(n);
      if (label.length > 0 && label.length <= 100 && Number.isFinite(num) && num > 0 && num < 10_000_000) out.compare[label] = num;
    }
  }
  return out;
}

export function parseAllExtras(value: unknown): Record<string, ProductExtras> {
  const out: Record<string, ProductExtras> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [id, e] of Object.entries(value as Record<string, unknown>)) if (UUID.test(id)) out[id] = parseExtras(e);
  return out;
}

/** Percent off when the previous price is higher than the current one, otherwise null. */
export function discountPercent(price: number, compareAt: number | null | undefined): number | null {
  if (!compareAt || !(compareAt > price) || price < 0) return null;
  const pct = Math.round((1 - price / compareAt) * 100);
  return pct >= 1 ? pct : null;
}
