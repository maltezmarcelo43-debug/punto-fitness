import { describe, expect, it } from "vitest";
import { GUIDES, GUIDES_DISCLAIMER } from "@/lib/guides";
import { productPath, shareMessage, storeUrl, whatsappShareHref } from "@/lib/share";

describe("share links", () => {
  it("builds absolute store URLs and keeps hashes", () => {
    expect(storeUrl("https://tienda.example", "/catalogo")).toBe("https://tienda.example/catalogo");
    expect(storeUrl("https://tienda.example/otra/ruta", "guias#creatina")).toBe("https://tienda.example/guias#creatina");
  });
  it("rejects origins that are not http(s)", () => {
    expect(storeUrl("javascript:alert(1)", "/x")).toBeNull();
    expect(storeUrl("no es una url", "/x")).toBeNull();
  });
  it("encodes product slugs and WhatsApp text without inventing a phone number", () => {
    expect(productPath("proteína whey/2lb")).toBe("/producto/prote%C3%ADna%20whey%2F2lb");
    const href = whatsappShareHref(shareMessage("Mira esto", "https://tienda.example/x"));
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href.split("?text=")[1] ?? "")).toBe("Mira esto\nhttps://tienda.example/x");
  });
});

describe("guides content", () => {
  it("has unique ids and complete content", () => {
    const ids = GUIDES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of GUIDES) {
      expect(g.title.trim()).not.toBe("");
      expect(g.summary.trim()).not.toBe("");
      expect(g.points.length).toBeGreaterThanOrEqual(3);
    }
  });
  it("never promises medical outcomes and keeps the disclaimer", () => {
    const text = GUIDES.flatMap((g) => [g.summary, ...g.points, g.caution ?? ""]).join(" ").toLowerCase();
    for (const banned of ["cura", "garantiza", "milagro", "sin efectos secundarios"]) expect(text).not.toContain(banned);
    expect(GUIDES_DISCLAIMER.toLowerCase()).toContain("no sustituye");
  });
});
