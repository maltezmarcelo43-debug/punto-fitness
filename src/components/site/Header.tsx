import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { CircleUser, Heart, Menu, Search, ShoppingBag } from "lucide-react";
import { useCustomerAuth } from "@/lib/customer-auth";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { LogoImage, LogoLink } from "./Logo";
import { useResolvedCart } from "./CartDrawer";
import { useFavorites } from "@/lib/favorites-store";
import { cn } from "@/lib/utils";
import { setCurrency, useCurrency, USD_RATE } from "@/lib/currency";
import { useCartPulse } from "@/lib/cart-pulse";

const NAV = [
  { to: "/", label: "Inicio" },
  { to: "/catalogo", label: "Explorar" },
  { to: "/marcas", label: "Marcas" },
  { to: "/contacto", label: "Contacto y ayuda" },
] as const;

function SearchForm({ onDone, id }: { onDone?: () => void; id: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/catalogo", search: { q: q.trim(), cat: "", sub: "", sort: "destacados", page: 1 } });
        onDone?.();
      }}
      className="relative w-full"
    >
      <label htmlFor={id} className="sr-only">Buscar productos</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar proteína, creatina…"
        className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
        maxLength={80}
      />
    </form>
  );
}

export function Header() {
  const { setDrawerOpen, hydrated } = useCart();
  const { count } = useResolvedCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useCustomerAuth();
  const favorites = useFavorites();
  const currency = useCurrency();
  const pulse = useCartPulse();
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md transition-shadow", compact && "shadow-md")}>
      <div className={cn("pf-header-row relative mx-auto flex max-w-7xl items-center gap-3 px-4", compact ? "h-14 md:h-14" : "h-16 md:h-[72px]")}>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-foreground md:hidden"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0">
          <div className={cn("pf-header-logo", compact && "scale-90")}><LogoLink /></div>
        </div>
        <Link
          to="/catalogo"
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-lg text-foreground md:hidden"
          aria-label="Buscar en el catálogo"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </Link>
        <nav aria-label="Principal" className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
              activeProps={{ "aria-current": "page", className: "text-foreground" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden w-72 lg:block">
          <SearchForm id="header-search" />
        </div>
        <Link
          to="/catalogo"
          className="ml-auto hidden h-11 w-11 items-center justify-center rounded-lg text-foreground md:inline-flex lg:hidden"
          aria-label="Buscar en el catálogo"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </Link>
        <Link
          to="/favoritos"
          className="relative hidden h-11 w-11 items-center justify-center rounded-lg text-foreground transition-colors hover:text-primary md:inline-flex"
          aria-label={`Favoritos, ${favorites.list.length} guardados`}
          activeProps={{ "aria-current": "page", className: "text-primary" }}
        >
          <Heart className="h-5 w-5" aria-hidden="true" />
          {favorites.list.length > 0 && <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">{favorites.list.length}</span>}
        </Link>
        <Link
          to="/cuenta"
          className="relative hidden h-11 items-center justify-center gap-2 rounded-full px-3 text-foreground transition-colors hover:text-primary md:inline-flex"
          aria-label={user ? "Mi cuenta, sesión iniciada" : "Cuenta"}
          activeProps={{ "aria-current": "page", className: "text-primary" }}
        >
          <CircleUser className="h-5 w-5" aria-hidden="true" /><span className="text-sm font-semibold">Cuenta</span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="relative hidden h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary md:inline-flex"
          aria-label={`Abrir carrito, ${hydrated ? count : 0} artículos`}
        >
          <ShoppingBag key={pulse} className={cn("h-5 w-5", pulse > 0 && "pf-v2-bump")} aria-hidden="true" />
          {hydrated && count > 0 && (
            <span key={`b${pulse}`} className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums pf-v2-pop">
              {count}
            </span>
          )}
        </button>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flex w-[86%] max-w-sm flex-col gap-6 border-border bg-card p-5">
          <SheetHeader className="flex-row items-center gap-3 space-y-0 text-left">
            <LogoImage className="h-12 w-12" />
            <div>
              <SheetTitle className="font-display">Punto Fitness</SheetTitle>
              <SheetDescription className="sr-only">Menú de navegación</SheetDescription>
            </div>
          </SheetHeader>
          <SearchForm id="menu-search" onDone={() => setMenuOpen(false)} />
          <nav aria-label="Menú móvil" className="flex flex-col">
            {[...NAV, { to: "/favoritos", label: "Favoritos" } as const, { to: "/carrito", label: "Carrito" } as const, { to: "/pedido", label: "Revisar pedido" } as const, { to: "/cuenta", label: "Cuenta" } as const].map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                onClick={() => setMenuOpen(false)}
                className="flex h-12 items-center rounded-lg px-3 text-base font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                activeProps={{ "aria-current": "page", className: "bg-muted text-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Moneda</p>
            <div role="group" aria-label="Moneda" className="inline-flex rounded-full border border-border bg-muted p-1">
              {(["NIO", "USD"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={currency === c}
                  onClick={() => setCurrency(c)}
                  className={cn("h-9 rounded-full px-4 text-sm font-bold transition-colors", currency === c ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {c === "NIO" ? "C$ Córdoba" : "US$ Dólar"}
                </button>
              ))}
            </div>
            {currency === "USD" && <p className="mt-2 text-xs text-muted-foreground">Tasa oficial BCN: US$ 1 = C$ {USD_RATE}. El pedido se confirma en córdobas.</p>}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
