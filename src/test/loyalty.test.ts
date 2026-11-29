import { describe, expect, it } from "vitest";
import { checkoutPreview, earnPoints, fullRedeemPoints, maxRedeemable, partialRedeem } from "@/lib/loyalty";

describe("loyalty financial boundaries", () => {
  it("carries unpaid córdoba progress across separate closed purchases", () => {
    const first = earnPoints(199.99);
    const second = earnPoints(0.01, first.carry);
    expect(first).toEqual({ points: 0, carry: 199.99 });
    expect(second).toEqual({ points: 1, carry: 0 });
  });

  it("never discounts more than the merchandise price or earns on the redeemed amount", () => {
    expect(fullRedeemPoints(1649)).toBe(330);
    expect(maxRedeemable(330, 1649)).toBe(330);
    expect(checkoutPreview(1649, 330)).toMatchObject({ discount: 1649, paid: 0, points: 0 });
    expect(partialRedeem(1649, 20)).toEqual({ points: 20, discount: 100, cash: 1549 });
    expect(checkoutPreview(1649, 20)).toMatchObject({ discount: 100, paid: 1549, points: 7, carry: 149 });
  });

  it("accounts for the remnant already earned toward the next point", () => {
    expect(checkoutPreview(1649, 0, 151)).toMatchObject({ paid: 1649, points: 9, carry: 0 });
  });
});
