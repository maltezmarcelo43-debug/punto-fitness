import { describe, expect, it } from 'vitest';
import { alphaBounds, logoLayout, sanitizeLogoScale } from '@/lib/brand-logo';

describe('brand logo sizing', () => {
  it('defaults to 100 and sanitizes the editable 80–220 percent range', () => {
    expect(sanitizeLogoScale(undefined)).toBe(100);
    expect(sanitizeLogoScale(NaN)).toBe(100);
    expect(sanitizeLogoScale(79)).toBe(80);
    expect(sanitizeLogoScale(221)).toBe(220);
    expect(sanitizeLogoScale(140)).toBe(140);
  });
  it('retains faint artwork while ignoring only completely transparent margins', () => {
    const pixels = new Uint8ClampedArray(4 * 4 * 4);
    pixels[(1 * 4 + 1) * 4 + 3] = 1;
    pixels[(2 * 4 + 3) * 4 + 3] = 255;
    expect(alphaBounds(pixels, 4, 4)).toEqual({ x: 1, y: 1, width: 3, height: 2 });
  });
  it('keeps all five real logo bounds inside the stage without changing proportions', () => {
    const logos = [
      { w: 2400, h: 1350, b: { x: 19, y: 422, width: 2363, height: 506 }, scale: 220 },
      { w: 762, h: 630, b: { x: 44, y: 25, width: 662, height: 555 }, scale: 180 },
      { w: 2400, h: 1351, b: { x: 82, y: 414, width: 2241, height: 533 }, scale: 220 },
      { w: 440, h: 180, b: { x: 0, y: 0, width: 439, height: 180 }, scale: 100 },
      { w: 180, h: 44, b: { x: 1, y: 0, width: 178, height: 44 }, scale: 100 },
    ];
    for (const logo of logos) {
      const result = logoLayout(logo.w, logo.h, logo.b, logo.scale);
      const factor = result.width / logo.w;
      expect(result.height / logo.h).toBeCloseTo(factor);
      expect(result.left + logo.b.x * factor).toBeGreaterThanOrEqual(12);
      expect(result.left + (logo.b.x + logo.b.width) * factor).toBeLessThanOrEqual(148);
      expect(result.top + logo.b.y * factor).toBeGreaterThanOrEqual(6);
      expect(result.top + (logo.b.y + logo.b.height) * factor).toBeLessThanOrEqual(58);
    }
  });
  it('enlarges ON and USN to at least twice their former visible height', () => {
    for (const [width, height, inkHeight] of [[2400, 1350, 506], [2400, 1351, 533]]) {
      if (!width || !height || !inkHeight) throw new Error('Missing dimensions');
      const bounds = { x: 0, y: 0, width, height: inkHeight };
      const before = logoLayout(width, height, bounds, 100);
      const after = logoLayout(width, height, bounds, 220);
      expect(after.height / before.height).toBeCloseTo(2.2);
    }
  });
});