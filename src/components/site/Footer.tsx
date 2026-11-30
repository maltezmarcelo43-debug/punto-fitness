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

  return (
    <footer className="mt-8 border-t border-border md:mt-12">
      <div className="mx-auto grid max-w-7xl gap-2 px-4 py-4 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-6 md:py-5">
        <div className="flex min-w-0 items-center gap-2">
          <LogoImage className="h-8 w-8 shrink-0" />
          <p className="font-display text-xs font-bold">Punto Fitness</p>
        </div>
        <nav aria-label="Pie de página" className="flex flex-wrap items-center gap-x-5 text-xs text-muted-foreground md:justify-center">
          <Link to="/catalogo" className="inline-flex min-h-11 items-center hover:text-foreground">Catálogo</Link>
          <Link to="/marcas" className="inline-flex min-h-11 items-center hover:text-foreground">Marcas</Link>
          <Link to="/guias" className="inline-flex min-h-11 items-center hover:text-foreground">Guías</Link>
          <Link to="/acerca" className="inline-flex min-h-11 items-center hover:text-foreground">Acerca de nosotros</Link>
          <Link to="/contacto" className="inline-flex min-h-11 items-center hover:text-foreground">Contacto</Link>
          <Link to="/terminos" className="inline-flex min-h-11 items-center hover:text-foreground">Términos y condiciones</Link>
        </nav>
        {contacts.length > 0 && (
          <nav aria-label="Canales de contacto" className="flex flex-wrap items-center gap-1">
            {contacts.map(({ key, href }) => {
              const Icon = ICONS[key];
              return (
                <a key={key} href={href} aria-label={CHANNEL_LABELS[key]} title={CHANNEL_LABELS[key]}
                  target={key === "email" ? undefined : "_blank"} rel="noopener noreferrer"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary-soft hover:text-foreground">
                  <Icon className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                </a>
              );
            })}
          </nav>
        )}
      </div>
    </footer>
  );
}
