import { describe, expect, it } from "vitest";
import { eligibleProducts, recommendationInput, recommendationOutput, resolveRecommendations } from "@/lib/recommendations-logic";
import { PREVIEW_PRODUCTS } from "@/lib/preview-data";

const first = PREVIEW_PRODUCTS[0];
if (!first) throw new Error("Missing catalog fixture");
const product = first;

describe("catalog recommendations", () => {
  it("requires a description and bounds input before inference", () => {
    expect(recommendationInput.safeParse({ needs: "" }).success).toBe(false);
    expect(recommendationInput.safeParse({ needs: "x".repeat(1001) }).success).toBe(false);
    expect(recommendationInput.parse({ needs: "  Quiero proteína para entrenar  " }).needs).toBe("Quiero proteína para entrenar");
  });
  it("rejects invented product IDs and duplicate suggestions", () => {
    const output = { summary: "", recommendations: [{ productId: "inventado", reason: "x" }, { productId: product.id, reason: "a" }, { productId: product.id, reason: "b" }] };
    expect(resolveRecommendations(output, PREVIEW_PRODUCTS)).toEqual([{ product, reason: "a" }]);
  });
  it("preserves catalog prices and the preview flag instead of trusting AI fields", () => {
    const result = resolveRecommendations({ summary: "", recommendations: [{ productId: product.id, reason: "x" }] }, PREVIEW_PRODUCTS);
    expect(result[0]?.product).toBe(product);
    expect(result[0]?.product.preview).toBe(true);
    expect(recommendationOutput.safeParse({ summary: "", recommendations: [{ productId: product.id, reason: "x", price: 1 }] }).success).toBe(false);
  });
  it("excludes live products whose variants are all out of stock", () => {
    const soldOut = { ...product, preview: false, variants: product.variants.map((v) => ({ ...v, stock: 0 })) };
    expect(eligibleProducts([soldOut])).toEqual([]);
    expect(resolveRecommendations({ summary: "", recommendations: [{ productId: soldOut.id, reason: "x" }] }, [soldOut])).toEqual([]);
    expect(eligibleProducts([product])).toEqual([product]);
  });
  it("allows no match and limits recommendations to three", () => {
    expect(recommendationOutput.safeParse({ summary: "No hay coincidencias", recommendations: [] }).success).toBe(true);
    expect(recommendationOutput.safeParse({ summary: "", recommendations: Array.from({ length: 4 }, () => ({ productId: product.id, reason: "x" })) }).success).toBe(false);
  });
});