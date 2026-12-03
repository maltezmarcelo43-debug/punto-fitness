/**
 * Temporary switch: while false, the store's WhatsApp links don't open WhatsApp.
 * Tapping one shows WHATSAPP_SOON_MESSAGE instead, and checkout can't pick WhatsApp as contact method.
 * Set to true to bring everything back.
 */
export const WHATSAPP_ENABLED: boolean = false;

export const WHATSAPP_SOON_MESSAGE = "El canal de WhatsApp será habilitado pronto.";

/** Links to the store's WhatsApp number (wa.me/<number>), not plain share links (wa.me/?text=). */
export function isStoreWhatsAppHref(href: string): boolean {
  return /^https:\/\/(wa\.me|api\.whatsapp\.com)\/(\d|send)/i.test(href);
}
