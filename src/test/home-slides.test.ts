import { describe, expect, it } from "vitest";
import { MAX_EXTRA_SLIDES, parseHomeSlides } from "@/lib/home-slides";

const media = (n: number) => `/api/public/media?path=home/${"a".repeat(8)}-aaaa-aaaa-aaaa-${"a".repeat(12)}/${String(n).padStart(8, "0")}-bbbb-bbbb-bbbb-${"b".repeat(12)}.webp`;

describe("parseHomeSlides", () => {
  it("returns an empty list for anything that is not an array", () => {
    expect(parseHomeSlides(null)).toEqual([]);
    expect(parseHomeSlides({})).toEqual([]);
    expect(parseHomeSlides("https://example.com/a.webp")).toEqual([]);
  });
  it("keeps valid images, drops unsafe or duplicated ones and caps the count", () => {
    expect(parseHomeSlides(["javascript:alert(1)", 5, "", "http://example.com/a.webp", "https://example.com/a.webp", "https://example.com/a.webp"])).toEqual(["https://example.com/a.webp"]);
    const many = Array.from({ length: 10 }, (_, i) => media(i));
    expect(parseHomeSlides(many)).toHaveLength(MAX_EXTRA_SLIDES);
  });
});
