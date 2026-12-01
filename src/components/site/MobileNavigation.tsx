import { Link, useLocation } from "@tanstack/react-router";
import { Home, Compass, ShoppingBag, CircleUser } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useResolvedCart } from "./CartDrawer";
import { MOBILE_DESTINATIONS, mobileActiveIndex } from "@/lib/mobile-navigation";
import { useCartPulse } from "@/lib/cart-pulse";

const icons = [Home, Compass, ShoppingBag, CircleUser] as const;

export function MobileNavigation() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const active = mobileActiveIndex(pathname);
  const { drawerOpen, hydrated } = useCart();
  const { count } = useResolvedCart();
  const pulse = useCartPulse();

  return (
    <nav aria-label="Navegación inferior" className="pf-mobile-nav md:hidden" data-active={active ?? "none"} hidden={drawerOpen}>
      <span className="pf-mobile-indicator" aria-hidden="true" />
      {MOBILE_DESTINATIONS.map((destination, index) => {
        const Icon = icons[index];
        if (!Icon) return null;
        const selected = active === index;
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
            aria-label={destination.to === "/carrito" ? `Carrito, ${hydrated ? count : 0} artículos` : destination.label}
            aria-current={selected ? "page" : undefined}
            className="pf-mobile-link"
            data-selected={selected}
          >
            {destination.to === "/carrito"
              ? <Icon key={pulse} className={`pf-mobile-icon${pulse > 0 ? " pf-v2-bump" : ""}`} strokeWidth={1.7} aria-hidden="true" />
              : <Icon className="pf-mobile-icon" strokeWidth={1.7} aria-hidden="true" />}
            {destination.to === "/carrito" && hydrated && count > 0 && (
              <span key={`b${pulse}`} className={`absolute left-1/2 top-0 inline-flex h-5 min-w-5 translate-x-2 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground tabular-nums${pulse > 0 ? " pf-v2-pop" : ""}`} aria-hidden="true">
                {count > 99 ? "99+" : count}
              </span>
            )}
            {selected && <span className="pf-mobile-label" aria-hidden="true">{destination.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
