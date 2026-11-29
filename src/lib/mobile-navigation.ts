export const MOBILE_DESTINATIONS = [
  { to: "/", label: "Inicio" },
  { to: "/catalogo", label: "Buscar" },
  { to: "/recomendaciones", label: "Recomendaciones" },
  { to: "/contacto", label: "Contacto" },
  { to: "/carrito", label: "Carrito" },
] as const;

export function mobileActiveIndex(pathname: string): number | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path.startsWith("/producto/")) return 1;
  if (path === "/pedido") return 4;
  const index = MOBILE_DESTINATIONS.findIndex(({ to }) => to === path);
  return index < 0 ? null : index;
}