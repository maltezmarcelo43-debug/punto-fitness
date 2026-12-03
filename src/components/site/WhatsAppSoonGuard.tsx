import { useEffect } from "react";
import { toast } from "sonner";
import { WHATSAPP_ENABLED, WHATSAPP_SOON_MESSAGE, isStoreWhatsAppHref } from "@/lib/whatsapp-soon";

/** While WhatsApp is paused, any tap on a store WhatsApp link shows a notice instead of opening WhatsApp. */
export function WhatsAppSoonGuard() {
  useEffect(() => {
    if (WHATSAPP_ENABLED) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || !isStoreWhatsAppHref(a.href)) return;
      e.preventDefault();
      e.stopPropagation();
      toast.info(WHATSAPP_SOON_MESSAGE, { id: "whatsapp-soon", description: "Mientras tanto, te contactamos por llamada o correo." });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
