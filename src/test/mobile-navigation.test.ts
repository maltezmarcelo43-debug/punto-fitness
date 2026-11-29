import { describe, expect, it } from "vitest";
import { MOBILE_DESTINATIONS, mobileActiveIndex } from "@/lib/mobile-navigation";

describe("mobile navigation destinations", () => {
  it("contains exactly the five requested routes in order", () => {
    expect(MOBILE_DESTINATIONS.map(({ to }) => to)).toEqual(["/", "/catalogo", "/recomendaciones", "/contacto", "/carrito"]);
  });
  it.each([["/", 0], ["/catalogo", 1], ["/recomendaciones", 2], ["/contacto", 3], ["/carrito", 4]] as const)("selects the destination for %s", (path, index) => {
    expect(mobileActiveIndex(path)).toBe(index);
    expect(mobileActiveIndex(path === "/" ? "/" : `${path}/`)).toBe(index);
  });
  it("assigns product detail to catalog", () => {
    expect(mobileActiveIndex("/producto/proteina-whey")).toBe(1);
  });
  it("assigns order review to cart", () => {
    expect(mobileActiveIndex("/pedido")).toBe(4);
  });
  it.each(["/politicas", "/privacidad", "/terminos", "/admin"])("leaves %s unselected", (path) => {
    expect(mobileActiveIndex(path)).toBeNull();
  });
});