import { describe, expect, it } from "vitest";
import {
  MOBILE_DESTINATIONS,
  mobileActiveIndex,
  mobileNavigationVisible,
} from "@/lib/mobile-navigation";
describe("three-destination mobile navigation", () => {
  it("has exactly Inicio, Explorar and Cuenta, in order", () => {
    expect(MOBILE_DESTINATIONS).toEqual([
      { to: "/", label: "Inicio" },
      { to: "/catalogo", label: "Explorar" },
      { to: "/cuenta", label: "Cuenta" },
    ]);
  });
  it.each([
    ["/", 0],
    ["/catalogo", 1],
    ["/cuenta", 2],
    ["/producto/whey", 1],
    ["/carrito", 2],
    ["/pedido", 2],
    ["/contacto", 2],
    ["/direcciones", 2],
  ] as const)("selects %s", (path, index) => {
    expect(mobileActiveIndex(path)).toBe(index);
    expect(mobileActiveIndex(path + "/")).toBe(index);
    expect(mobileNavigationVisible(path)).toBe(true);
  });
  it.each(["/admin", "/admin/", "/admin/products/edit"])("hides navigation on %s", (path) =>
    expect(mobileNavigationVisible(path)).toBe(false),
  );
  it.each(["/politicas", "/privacidad", "/terminos", "/admin"])("leaves %s unselected", (path) =>
    expect(mobileActiveIndex(path)).toBeNull(),
  );
});
