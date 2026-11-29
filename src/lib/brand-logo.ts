export const LOGO_SCALE_MIN = 80;
export const LOGO_SCALE_MAX = 220;

export function sanitizeLogoScale(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(LOGO_SCALE_MAX, Math.max(LOGO_SCALE_MIN, Math.round(value)))
    : 100;
}

export type LogoBounds = { x: number; y: number; width: number; height: number };

// Ignore only fully transparent pixels, never artwork or a white background.
export function alphaBounds(pixels: Uint8ClampedArray, width: number, height: number): LogoBounds {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((pixels[(y * width + x) * 4 + 3] ?? 0) === 0) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
  }
  return right < left ? { x: 0, y: 0, width, height }
    : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

export function logoLayout(width: number, height: number, bounds: LogoBounds, scale: unknown) {
  const base = Math.min(128 / width, 32 / height) * sanitizeLogoScale(scale) / 100;
  // Cap the visible artwork, not its invisible margins. Both axes use one factor.
  const factor = Math.min(base, 136 / bounds.width, 52 / bounds.height);
  return {
    width: width * factor,
    height: height * factor,
    left: 80 - (bounds.x + bounds.width / 2) * factor,
    top: 32 - (bounds.y + bounds.height / 2) * factor,
  };
}