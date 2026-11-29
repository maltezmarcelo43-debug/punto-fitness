import { z } from "zod";
import type { Product } from "./types";

export const recommendationInput = z.object({ needs: z.string().trim().min(10).max(1000) }).strict();
export const recommendationOutput = z.object({
  summary: z.string().max(1200),
  recommendations: z.array(z.object({ productId: z.string().max(100), reason: z.string().max(600) }).strict()).max(3),
}).strict();

export type Recommendation = { product: Product; reason: string };
export type RecommendationResult =
  | { ok: true; summary: string; recommendations: Recommendation[]; preview: boolean }
  | { ok: false; error: string };

export function eligibleProducts(products: Product[]) {
  return products.filter((p) => p.variants.some((v) => p.preview || v.stock === null || v.stock > 0));
}

export function resolveRecommendations(output: z.infer<typeof recommendationOutput>, products: Product[]): Recommendation[] {
  const eligible = eligibleProducts(products);
  const seen = new Set<string>();
  return output.recommendations.flatMap((r) => {
    const product = eligible.find((p) => p.id === r.productId);
    if (!product || seen.has(product.id)) return [];
    seen.add(product.id);
    return [{ product, reason: r.reason }];
  });
}