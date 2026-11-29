export const SHARE_TITLE = "Punto Fitness";

/** Absolute URL for a path of the store; null when the origin is not a valid http(s) origin. */
export function storeUrl(origin: string, path: string): string | null {
  try {
    const base = new URL(origin);
    if (base.protocol !== "https:" && base.protocol !== "http:") return null;
    return new URL(path.startsWith("/") ? path : `/${path}`, base.origin).toString();
  } catch {
    return null;
  }
}

export function productPath(slug: string): string {
  return `/producto/${encodeURIComponent(slug)}`;
}

export function shareMessage(label: string, url: string): string {
  return `${label}\n${url}`;
}

/** WhatsApp link that lets the person pick the contact; no phone number is invented. */
export function whatsappShareHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
