import { describe, expect, it } from "vitest";
import { buildCustomerReply, firstName, whatsappNumber } from "@/lib/order-reply";

describe("order reply", () => {
  it("uses the capitalized first name", () => {
    expect(firstName("  mateo garcía ")).toBe("Mateo");
    expect(firstName("")).toBe("");
  });

  it("builds WhatsApp numbers for Nicaragua", () => {
    expect(whatsappNumber("8888 8888")).toBe("50588888888");
    expect(whatsappNumber("+505 8888 8888")).toBe("50588888888");
    expect(whatsappNumber("123")).toBeNull();
  });

  it("lists items, discounts and the closing question", () => {
    const text = buildCustomerReply({
      code: "PF-1", customerName: "juan López", phone: "88888888", municipality: "Managua", address: "Bello Horizonte",
      subtotal: 2000, bundleDiscount: 0, codeDiscount: 100, pointsDiscount: 0,
      items: [{ quantity: 2, productName: "Creatine", variantLabel: "300 g", lineTotal: 2000 }],
    });
    expect(text).toContain("¡Hola, Juan! 👋 Te saluda Mateo, del equipo de Punto Fitness.");
    expect(text).toContain("El costo de envío hacia tu ubicación sería: \n");
    expect(text).toContain("Recibimos tu pedido PF-1");
    expect(text).toContain("2 × Creatine (300 g)");
    expect(text).toContain("Descuento por código");
    expect(text).toContain("Total en productos");
    expect(text).not.toContain("combo");
    expect(text.trim().endsWith("💪")).toBe(true);
  });
});
