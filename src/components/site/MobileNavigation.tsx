import { Link, useLocation } from "@tanstack/react-router";
import { Home, Search, Sparkles, MessageCircle, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { MOBILE_DESTINATIONS, mobileActiveIndex } from "@/lib/mobile-navigation";
import { useResolvedCart } from "./CartDrawer";

const icons = [Home, Search, Sparkles, MessageCircle, ShoppingBag] as const;

export function MobileNavigation() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const active = mobileActiveIndex(pathname);
  const { hydrated, drawerOpen } = useCart();
  const { count } = useResolvedCart();

  return (
    <nav aria-label="Navegación inferior" className="pf-mobile-nav md:hidden" data-active={active ?? "none"} hidden={drawerOpen}>
      <span className="pf-mobile-indicator" aria-hidden="true" />
      {MOBILE_DESTINATIONS.map((destination, index) => {
        const Icon = icons[index];
        if (!Icon) return null;
        const selected = active === index;
        const cartCount = index === 4 && hydrated ? count : 0;
        return (
          <Link
            key={destination.to}
            to={destination.to}
            {...(destination.to === "/catalogo" ? { hash: "catalog-search", search: (previous: Record<string, unknown>) => ({ ...previous }) } : {})}
            onClick={() => {
              if (destination.to === "/catalogo" && pathname === "/catalogo") {
                document.getElementById("catalog-search")?.focus({ preventScroll: true });
              }
            }}
            aria-label={cartCount > 0 ? `Carrito, ${cartCount} artículos` : destination.label}
            aria-current={selected ? "page" : undefined}
            className="pf-mobile-link"
            data-selected={selected}
          >
            <Icon className="pf-mobile-icon" strokeWidth={1.7} aria-hidden="true" />
            {cartCount > 0 && <span className="pf-mobile-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
            {selected && <span className="pf-mobile-label" aria-hidden="true">{index === 2 ? "Para ti" : destination.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}