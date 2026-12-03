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

/** Shown instead of the store's number while WhatsApp is paused. */
export const WHATSAPP_SOON_LABEL = "Se agrega pronto";

/**
 * Placeholder sent to the browser instead of the real number while paused: it keeps the WhatsApp
 * buttons visible (they only show the notice) without ever exposing the number.
 */
export const WHATSAPP_PLACEHOLDER_NUMBER = "00000000000";

/** Text to show for a contact channel's value. */
export function channelDisplayValue(channel: { key: string; value: string }): string {
  return channel.key === "whatsapp" && !WHATSAPP_ENABLED ? WHATSAPP_SOON_LABEL : channel.value.trim();
}
