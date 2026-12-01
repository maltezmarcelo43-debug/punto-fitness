import { mediaPath } from '@/lib/media';

// Lógica pura para quitar el fondo a las fotos de productos ya publicados.
export type BgProduct = { id: string; image_url: string | null; gallery: unknown };
export type BgOriginal = { image_url: string | null; gallery: string[] };
export type BgBackup = Record<string, BgOriginal>;

export const BG_BACKUP_KEY = 'bg_originals';

function galleryOf(p: BgProduct): string[] {
  return Array.isArray(p.gallery) ? p.gallery.filter((v): v is string => typeof v === 'string') : [];
}

// Referencias de fotos guardadas en la tienda (las de enlaces externos no se tocan), sin repetir.
export function productImages(p: BgProduct): string[] {
  const all = [p.image_url ?? '', ...galleryOf(p)].filter(Boolean);
  return [...new Set(all.filter((v) => mediaPath(v) !== null))];
}

export function replaceImages(p: BgProduct, map: Record<string, string>): BgOriginal {
  return {
    image_url: p.image_url ? (map[p.image_url] ?? p.image_url) : p.image_url,
    gallery: galleryOf(p).map((v) => map[v] ?? v),
  };
}

export function originalOf(p: BgProduct): BgOriginal {
  return { image_url: p.image_url, gallery: galleryOf(p) };
}

export function parseBackup(value: unknown): BgBackup {
  const out: BgBackup = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const r = raw as Record<string, unknown>;
    const image = typeof r['image_url'] === 'string' ? r['image_url'] : null;
    const gallery = Array.isArray(r['gallery']) ? r['gallery'].filter((v): v is string => typeof v === 'string') : [];
    out[id] = { image_url: image, gallery };
  }
  return out;
}
