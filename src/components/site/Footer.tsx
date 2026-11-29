import { Link } from "@tanstack/react-router";
import { LogoImage } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="flex items-center gap-3">
          <LogoImage className="h-12 w-12" />
          <p className="font-display text-sm font-bold">Punto Fitness</p>
        </div>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground md:justify-center">
          <Link to="/catalogo" className="py-2 hover:text-foreground">Catálogo</Link>
          <Link to="/marcas" className="py-2 hover:text-foreground">Marcas</Link>
          <Link to="/contacto" className="py-2 hover:text-foreground">Contacto y ayuda</Link>
          <Link to="/politicas" className="py-2 hover:text-foreground">Políticas</Link>
          <Link to="/terminos" className="py-2 hover:text-foreground">Términos</Link>
          <Link to="/privacidad" className="py-2 hover:text-foreground">Privacidad</Link>
        </nav>
        <p className="text-xs text-muted-foreground">Precios en córdobas (C$). Envío por coordinar.</p>
      </div>
    </footer>
  );
}
