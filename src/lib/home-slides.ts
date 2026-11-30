import { validImageReference } from './media';

/** Extra home banner images (after the main one), stored in store_settings under "home_slides" as a JSON array of image references. */
export const MAX_EXTRA_SLIDES = 4;

export function parseHomeSlides(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const image = item.trim().slice(0, 1000);
    if (image && validImageReference(image) && !out.includes(image)) out.push(image);
    if (out.length >= MAX_EXTRA_SLIDES) break;
  }
  return out;
}
