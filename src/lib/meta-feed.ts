/** Builds the Meta (Facebook / WhatsApp) catalog feed CSV from published products. */

export type FeedVariant = {
  id: string;
  label: string | null;
  price: number | string | null;
  stock: number | null;
  sku: string | null;
};

export type FeedProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  brand: string | null;
  category: string | null;
  variants: FeedVariant[];
};

/** Bump to make Meta treat every item as updated (re-syncs the WhatsApp catalog). */
export const FEED_REVISION = "pf-2";

const COLUMNS = [
  "id", "item_group_id", "title", "description", "availability", "condition",
  "price", "link", "image_link", "brand", "product_type", "custom_label_0",
] as const;

function cell(value: string): string {
  const v = value.replace(/\r?\n/g, " ").trim();
  return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function absolute(origin: string, url: string | null): string {
  if (!url) return "";
  if (/^https:\/\//i.test(url)) return url;
  return url.startsWith("/") ? `${origin}${url}` : "";
}

export function buildMetaFeedCsv(products: FeedProduct[], origin: string): string {
  const lines: string[] = [COLUMNS.join(",")];
  for (const p of products) {
    const variants = p.variants.filter((v) => Number(v.price) > 0);
    const image = absolute(origin, p.image_url);
    if (!image) continue;
    const grouped = variants.length > 1;
    for (const v of variants) {
      const title = (v.label ? `${p.name} – ${v.label}` : p.name).slice(0, 200);
      const row: Record<(typeof COLUMNS)[number], string> = {
        id: v.id,
        item_group_id: grouped ? p.id : "",
        title,
        description: (p.description?.trim() || p.name).slice(0, 9999),
        availability: v.stock === 0 ? "out of stock" : "in stock",
        condition: "new",
        price: `${Number(v.price).toFixed(2)} NIO`,
        link: `${origin}/producto/${encodeURIComponent(p.slug)}`,
        image_link: image,
        brand: p.brand?.trim() || "Punto Fitness",
        product_type: p.category?.trim() || "",
        // Changing feed values makes Meta re-send every item to WhatsApp; bump FEED_REVISION to force it again.
        custom_label_0: FEED_REVISION,
      };
      lines.push(COLUMNS.map((c) => cell(row[c])).join(","));
    }
  }
  return lines.join("\n") + "\n";
}
