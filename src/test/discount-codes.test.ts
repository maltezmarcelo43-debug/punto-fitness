import { describe, expect, it } from "vitest";
import { codeDiscount, describeCode, normalizeCode, parseCodeCheck } from "@/lib/discount-codes";

describe("discount codes", () => {
  it("normalizes what people type", () => {
    expect(normalizeCode("  verano-10 ")).toBe("VERANO-10");
    expect(normalizeCode("ve rano")).toBe("VERANO");
    expect(normalizeCode("ab")).toBe("");
    expect(normalizeCode("con;comilla")).toBe("");
    expect(normalizeCode("x".repeat(25))).toBe("");
  });
  it("computes percent and fixed discounts and never exceeds the base", () => {
    expect(codeDiscount("percent", 10, 1500)).toBe(150);
    expect(codeDiscount("percent", 15, 999.99)).toBe(150);
    expect(codeDiscount("percent", 150, 200)).toBe(200);
    expect(codeDiscount("fixed", 100, 80)).toBe(80);
    expect(codeDiscount("fixed", 100, 500)).toBe(100);
    expect(codeDiscount("fixed", 100, 0)).toBe(0);
    expect(codeDiscount("percent", 0, 500)).toBe(0);
  });
  it("describes codes", () => {
    expect(describeCode("percent", 10)).toBe("10% de descuento");
    expect(describeCode("fixed", 50)).toBe("C$ 50 de descuento");
  });
  it("parses the server answer defensively", () => {
    expect(parseCodeCheck({ valid: true, discount: 150, label: "10% de descuento" })).toEqual({ valid: true, discount: 150, label: "10% de descuento" });
    expect(parseCodeCheck({ valid: false, message: "Expiró" })).toEqual({ valid: false, message: "Expiró" });
    expect(parseCodeCheck({ valid: true, discount: 0 }).valid).toBe(false);
    expect(parseCodeCheck(null).valid).toBe(false);
    expect(parseCodeCheck("x").valid).toBe(false);
  });
});
