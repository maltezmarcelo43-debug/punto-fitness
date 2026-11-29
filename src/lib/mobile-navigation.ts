export const MOBILE_DESTINATIONS = [
  { to: "/", label: "Inicio" },
  { to: "/catalogo", label: "Explorar" },
  { to: "/carrito", label: "Carrito" },
  { to: "/cuenta", label: "Cuenta" },
] as const;

export function mobileNavigationVisible(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path !== "/admin" && !path.startsWith("/admin/");
}

export function mobileActiveIndex(pathname: string): number | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path.startsWith("/producto/")) return 1;
  if (path === "/pedido") return 2;
  if (["/contacto", "/direcciones", "/reset-password"].includes(path)) return 3;
  const index = MOBILE_DESTINATIONS.findIndex(({ to }) => to === path);
  return index < 0 ? null : index;
}
