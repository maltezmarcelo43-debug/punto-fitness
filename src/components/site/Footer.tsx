import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Facebook, Instagram, Mail, MessageCircle, Music2, type LucideIcon } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { CHANNEL_LABELS, channelHref } from "@/lib/channels";
import { mobileNavigationVisible } from "@/lib/mobile-navigation";
import type { ChannelKey } from "@/lib/types";
import { LogoImage } from "./Logo";

const ICONS: Record<ChannelKey, LucideIcon> = {
  whatsapp: MessageCircle, instagram: Instagram, facebook: Facebook, tiktok: Music2, email: Mail,
};

export function Footer() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const publicPage = mobileNavigationVisible(pathname);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const { data } = useQuery({ ...storefrontQuery, enabled: publicPage });
  const contacts = publicPage && hydrated ? (data?.channels ?? []).flatMap((channel) => {
    const href = channelHref(channel);
    return href ? [{ key: channel.key, href }] : [];
  }) : [];

  const year = new Date().getFullYear();

  // Rediseño visual v2: violet footer with the diagonal brand stripe.
  return (
    <footer className="pf-v2-footer mt-10 md:mt-16">
      <div className="pf-v2-footer-slash" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-start md:gap-10">
          <div className="flex min-w-0 items-center gap-3">
            <LogoImage className="h-14 w-14 shrink-0 rounded-full bg-white p-0.5 shadow-lg" />
            <div className="min-w-0">
              <p className="font-display text-lg font-extrabold uppercase italic leading-tight">Punto Fitness</p>
              <p className="text-xs text-white/70">Suplementos en Nicaragua</p>
            </div>
          </div>
          <nav aria-label="Pie de página" className="grid grid-cols-2 gap-x-6 text-sm text-white/80 sm:grid-cols-3">
            <Link to="/catalogo" className="inline-flex min-h-11 items-center hover:text-white">Catálogo</Link>
            <Link to="/marcas" className="inline-flex min-h-11 items-center hover:text-white">Marcas</Link>
            <Link to="/guias" className="inline-flex min-h-11 items-center hover:text-white">Guías</Link>
            <Link to="/acerca" className="inline-flex min-h-11 items-center hover:text-white">Acerca de nosotros</Link>
            <Link to="/contacto" className="inline-flex min-h-11 items-center hover:text-white">Contacto</Link>
            <Link to="/terminos" className="inline-flex min-h-11 items-center hover:text-white">Términos y condiciones</Link>
          </nav>
          {contacts.length > 0 && (
            <nav aria-label="Canales de contacto" className="flex flex-wrap items-center gap-2">
              {contacts.map(({ key, href }) => {
                const Icon = ICONS[key];
                return (
                  <a key={key} href={href} aria-label={CHANNEL_LABELS[key]} title={CHANNEL_LABELS[key]}
                    target={key === "email" ? undefined : "_blank"} rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
                    <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  </a>
                );
              })}
            </nav>
          )}
        </div>
        <p className="mt-6 border-t border-white/15 pt-4 text-xs text-white/60" suppressHydrationWarning>© {year} Punto Fitness S.A.</p>
      </div>
    </footer>
  );
}
