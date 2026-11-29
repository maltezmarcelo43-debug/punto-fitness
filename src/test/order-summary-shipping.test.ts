import { describe, expect, it } from "vitest";
import { buildOrderSummary } from "@/lib/order-summary";
import type { ResolvedLine } from "@/lib/cart-logic";
describe("order summary shipping line", () => {
  const line = (q: number): ResolvedLine => ({ variantId: "v", productSlug: "s", name: "Whey", variantLabel: "2 lb", unitPrice: 100, image: null, quantity: q, preview: false, available: true, lineTotal: 100 * q } as ResolvedLine);
  it("says free from 3 units", () => {
    expect(buildOrderSummary([line(3)], 300)).toContain("Envío: gratis");
    expect(buildOrderSummary([line(2)], 200)).toContain("Envío: por coordinar");
  });
});
