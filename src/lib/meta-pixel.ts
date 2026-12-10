/** Meta (Facebook / Instagram) pixel. Only product and order totals are sent: never customer data. */

export const META_PIXEL_ID = "1721905162836288";
export const META_CURRENCY = "NIO";

/**
 * Loads Meta's pixel script and initialises it. PageView is sent on every route change by
 * MetaPixelPageView, so it's not tracked here. autoConfig off: Meta's automatic button-click events
 * would double-count the events tracked explicitly below.
 */
export const META_PIXEL_SCRIPT = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('set','autoConfig',false,'${META_PIXEL_ID}');fbq('init','${META_PIXEL_ID}');`;

type Fbq = (command: "track", event: string, params?: Record<string, unknown>, options?: { eventID?: string }) => void;

/** Paths that are never tracked (store admin). */
export function pixelTrackedPath(pathname: string): boolean {
  return !/^\/admin(\/|$)/.test(pathname);
}

export function trackPixel(event: string, params?: Record<string, unknown>, eventID?: string): void {
  if (typeof window === "undefined") return;
  if (!pixelTrackedPath(window.location.pathname)) return;
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (typeof fbq !== "function") return;
  try {
    if (eventID) fbq("track", event, params, { eventID });
    else fbq("track", event, params);
  } catch {
    /* tracking must never break the store */
  }
}

export type PixelLine = { variantId: string; quantity: number; unitPrice: number };

/** Standard e-commerce params; content ids are variant ids, the same ids used by the catalog feed. */
export function pixelContents(lines: PixelLine[], value: number): Record<string, unknown> {
  return {
    content_type: "product",
    content_ids: lines.map((l) => l.variantId),
    contents: lines.map((l) => ({ id: l.variantId, quantity: l.quantity, item_price: l.unitPrice })),
    num_items: lines.reduce((s, l) => s + l.quantity, 0),
    value: Math.round(Math.max(0, value) * 100) / 100,
    currency: META_CURRENCY,
  };
}
