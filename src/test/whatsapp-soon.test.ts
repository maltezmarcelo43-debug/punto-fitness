import { describe, expect, it } from "vitest";
import { isStoreWhatsAppHref } from "@/lib/whatsapp-soon";

describe("whatsapp soon", () => {
  it("matches only links to the store's number", () => {
    expect(isStoreWhatsAppHref("https://wa.me/50588888888?text=hola")).toBe(true);
    expect(isStoreWhatsAppHref("https://api.whatsapp.com/send?phone=505")).toBe(true);
    expect(isStoreWhatsAppHref("https://wa.me/?text=mira%20esto")).toBe(false);
    expect(isStoreWhatsAppHref("https://instagram.com/puntofitness")).toBe(false);
  });
});
