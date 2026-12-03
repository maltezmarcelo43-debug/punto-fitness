import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Brand, Category, Channel, ChannelKey, Product, Storefront } from "./types";
import { parseHomeContent } from './home-content';
import { parseHomeSlides } from './home-slides';
import { sanitizeLogoScale } from './brand-logo';
import { parseCategoryPhotos } from './category-photos';
import { parseAllExtras } from './product-extras';
import { parseRewards } from './rewards';
import { WHATSAPP_ENABLED, WHATSAPP_PLACEHOLDER_NUMBER } from "./whatsapp-soon";

export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers=new Headers(init?.headers); if(key.startsWith('sb_')&&headers.get('Authorization')===`Bearer ${key}`) headers.delete('Authorization');headers.set('apikey',key);return fetch(input,{...init,headers}); } } });
}

const CHANNEL_KEYS: ChannelKey[] = ["whatsapp", "instagram", "facebook", "tiktok", "email"];

function emptyChannels(): Channel[] {
  return CHANNEL_KEYS.map((key) => ({ key, value: "", enabled: false }));
}

export async function loadStorefront(): Promise<Storefront> {
  const base: Storefront = {
    source: "live",
    backendOk: false,
    products: [],
    categories: [],
    brands: [],
    channels: emptyChannels(),
    band: { enabled: true, durationSeconds: 30 },
    pageSize: 8,
  };
  const sb = publicClient();
  if (!sb) return base;
  try {
    const [cats, brands, products, channels, settings] = await Promise.all([
      sb.from("categories").select("id, slug, name, parent_id, sort_order").order("sort_order"),
      sb.from("brands").select("id, name, logo_url, logo_scale, description, sort_order").order("sort_order"),
      sb
        .from("products")
        .select("id, slug, name, description, image_url, gallery, featured, sort_order, brand_id, category_id, subcategory_id, product_variants(id, label, price, stock, active, sort_order)")
        .eq("published", true)
        .order("sort_order")
        .limit(1000),
      sb.from("contact_channels").select("key, value, enabled").order("sort_order"),
      sb.from("store_settings").select("key, value"),
    ]);
    if (cats.error || brands.error || products.error || channels.error || settings.error) {
      console.error("storefront load failed", cats.error ?? brands.error ?? products.error ?? channels.error ?? settings.error);
      return base;
    }
    const catRows = cats.data ?? [];
    const categories: Category[] = catRows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      parentSlug: catRows.find((p) => p.id === c.parent_id)?.slug ?? null,
    }));
    const brandList: Brand[] = (brands.data ?? []).map((b) => ({ id: b.id, name: b.name, logo: b.logo_url, logoScale: sanitizeLogoScale(b.logo_scale), description: b.description }));
    const extrasById = parseAllExtras((settings.data ?? []).find((s) => s.key === 'product_extras')?.value);
    const live: Product[] = (products.data ?? [])
      .map((p) => {
        const cat = catRows.find((c) => c.id === p.category_id);
        const sub = catRows.find((c) => c.id === p.subcategory_id);
        const ex = extrasById[p.id];
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          brand: brandList.find((b) => b.id === p.brand_id)?.name ?? null,
          categorySlug: cat?.slug ?? null,
          categoryName: cat?.name ?? null,
          subSlug: sub?.slug ?? null,
          subName: sub?.name ?? null,
          description: p.description,
          image: p.image_url,
          gallery: Array.isArray(p.gallery) ? p.gallery.filter((v): v is string => typeof v === 'string') : [],
          featured: p.featured,
          sortOrder: p.sort_order,
          preview: false,
          ...(ex?.badges.length ? { badges: ex.badges } : {}),
          ...(ex?.benefits.length ? { benefits: ex.benefits } : {}),
          ...(ex?.usage ? { usage: ex.usage } : {}),
          ...(ex?.warnings ? { warnings: ex.warnings } : {}),
          variants: (p.product_variants ?? [])
            .filter((v) => v.active)
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((v) => {
              const price = Number(v.price);
              const prev = ex?.compare[v.label];
              return { id: v.id, label: v.label, price, stock: v.stock, ...(prev && prev > price ? { compareAt: prev } : {}) };
            }),
        };
      })
      .filter((p) => p.variants.length > 0);

    const channelRows = channels.data ?? [];
    const chan = emptyChannels().map((c) => {
      const row = channelRows.find((r) => r.key === c.key);
      if (!row) return c;
      // While WhatsApp is paused, the real number never leaves the server.
      const value = c.key === "whatsapp" && !WHATSAPP_ENABLED && row.value.trim() ? WHATSAPP_PLACEHOLDER_NUMBER : row.value;
      return { key: c.key, value, enabled: row.enabled };
    });
    const setting = (k: string) => (settings.data ?? []).find((s) => s.key === k)?.value as Record<string, unknown> | undefined;
    const band = setting("brand_band");
    const catalog = setting("catalog");
    const duration = Number(band?.["duration_seconds"]);
    const pageSize = Number(catalog?.["page_size"]);

    const photoIds = parseCategoryPhotos(setting('category_photos'));
    const categoryPhotos: Record<string, string> = {};
    for (const [slug, id] of Object.entries(photoIds)) {
      const image = live.find((p) => p.id === id)?.image;
      if (image) categoryPhotos[slug] = image;
    }

    return {
      source: "live",
      backendOk: true,
      products: live,
      categories,
      brands: brandList,
      channels: chan,
      home: parseHomeContent(setting('home')),
      homeSlides: parseHomeSlides((settings.data ?? []).find((r) => r.key === 'home_slides')?.value),
      categoryPhotos,
      rewards: parseRewards((settings.data ?? []).find((r) => r.key === 'rewards')?.value),
      band: {
        enabled: band?.["enabled"] !== false,
        durationSeconds: Number.isFinite(duration) && duration >= 8 && duration <= 120 ? duration : 30,
      },
      pageSize: Number.isFinite(pageSize) && pageSize >= 4 && pageSize <= 48 ? Math.floor(pageSize) : 8,
    };
  } catch (e) {
    console.error("storefront load error", e);
    return base;
  }
}
