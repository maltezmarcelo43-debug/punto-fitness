import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { whatsappMessageHref } from "@/lib/channels";

/** Discreet floating WhatsApp button. The number comes from Admin → Canales de contacto (WhatsApp); hidden if not configured. */
export function WhatsAppFloat() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const { data } = useQuery(storefrontQuery);
  const path = pathname.replace(/\/+$/, "") || "/";
  // Checkout screens have their own fixed bars and a dedicated WhatsApp action.
  if (path === "/admin" || path.startsWith("/admin/") || path === "/pedido" || path === "/carrito") return null;
  const channel = data?.channels.find((c) => c.key === "whatsapp");
  let slug: string | null = null;
  if (path.startsWith("/producto/")) {
    try { slug = decodeURIComponent(path.slice("/producto/".length)); } catch { slug = null; }
  }
  const product = slug ? data?.products.find((p) => p.slug === slug) : undefined;
  const text = product ? `Hola, quiero consultar sobre ${product.name}` : "Hola, quiero consultar sobre un producto de Punto Fitness";
  const href = whatsappMessageHref(channel, text);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card/95 text-success opacity-90 shadow-md backdrop-blur-sm transition hover:opacity-100 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring bottom-[calc(96px+env(safe-area-inset-bottom,0px))] md:bottom-6"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}
