export const MEDIA_BUCKET = "store-media";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export function mediaUrl(path: string) { return `/api/public/media?path=${encodeURIComponent(path)}`; }
export function mediaPath(value: string): string | null {
  if (!value.startsWith('/api/public/media?path=')) return null;
  try {
    const path = new URL(value, 'https://local.invalid').searchParams.get('path');
    return path && /^(products|brands|home)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/.test(path) ? path : null;
  } catch { return null; }
}
export function validImageReference(value: string) {
  if (mediaPath(value)) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}
export function imageFileError(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Selecciona una imagen PNG, JPEG o WebP; SVG y HTML no están permitidos.';
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) return 'La imagen debe pesar como máximo 5 MB.';
  return null;
}
export function imageMime(bytes: Uint8Array): string | null {
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return 'image/png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (ascii(0,4) === 'RIFF' && ascii(8,12) === 'WEBP') return 'image/webp';
  return null;
}