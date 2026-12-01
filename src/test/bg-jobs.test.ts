import { describe, expect, it } from "vitest";
import { originalOf, parseBackup, productImages, replaceImages } from "@/lib/bg-jobs";
import { mediaUrl } from "@/lib/media";

const uuid = (n: number) => `${String(n).repeat(8)}-1111-4111-8111-${String(n).repeat(12)}`;
const photo = (product: number, file: number) => mediaUrl(`products/${uuid(product)}/${uuid(file)}.webp`);

describe("bg-jobs", () => {
  it("lista solo las fotos propias de la tienda, sin repetir", () => {
    const p = { id: uuid(1), image_url: photo(1, 2), gallery: [photo(1, 3), photo(1, 2), "https://example.com/x.jpg", 5, ""] };
    expect(productImages(p)).toEqual([photo(1, 2), photo(1, 3)]);
  });

  it("reemplaza solo las fotos indicadas y conserva el orden", () => {
    const p = { id: uuid(1), image_url: photo(1, 2), gallery: [photo(1, 3), "https://example.com/x.jpg"] };
    const next = replaceImages(p, { [photo(1, 2)]: photo(1, 4) });
    expect(next).toEqual({ image_url: photo(1, 4), gallery: [photo(1, 3), "https://example.com/x.jpg"] });
  });

  it("guarda el original tal cual estaba", () => {
    const p = { id: uuid(1), image_url: null, gallery: "no es lista" };
    expect(originalOf(p)).toEqual({ image_url: null, gallery: [] });
  });

  it("lee respaldos válidos e ignora basura", () => {
    expect(parseBackup(null)).toEqual({});
    expect(parseBackup([1, 2])).toEqual({});
    expect(parseBackup({ a: { image_url: "x", gallery: ["y", 3] }, b: "mal" })).toEqual({ a: { image_url: "x", gallery: ["y"] } });
  });
});
