import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadStorefront } from "@/lib/storefront.server";
import { resolveCart, type CartLine } from "@/lib/cart-logic";
import { parseHomeContent } from "@/lib/home-content";

const database = vi.hoisted(() => ({ rows: {} as Record<string, Record<string, unknown>[]>, fail: false }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => {
      const filters: [string, unknown][] = [];
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => { filters.push([key, value]); return query; },
        order: () => query,
        limit: () => query,
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({
          data: (database.rows[table] ?? []).filter(row => filters.every(([key, value]) => row[key] === value)),
          error: database.fail ? { message: "Test read failure" } : null,
        }).then(resolve),
      };
      return query;
    },
  }),
}));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://test.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-public-key");
  database.rows = {};
  database.fail = false;
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("published-only storefront", () => {
  it('propagates persisted per-brand logo scale with safe defaults', async () => {
    database.rows['brands'] = [
      { id: 'on', name: 'Optimum Nutrition', logo_url: '/on.webp', logo_scale: 220 },
      { id: 'dragon', name: 'Dragon Pharma', logo_url: '/dragon.webp', logo_scale: 140 },
      { id: 'default', name: 'Owner brand', logo_url: null },
    ];
    expect((await loadStorefront()).brands.map(brand => brand.logoScale)).toEqual([220, 140, 100]);
  });
  it("returns zero products and no prototype categories when the catalog is empty", async () => {
    const result = await loadStorefront();
    expect(result.products).toEqual([]);
    expect(result.categories).toEqual([]);
    expect(result.backendOk).toBe(true);
  });
  it("does not substitute demos when credentials are unavailable", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect((await loadStorefront()).products).toEqual([]);
    expect((await loadStorefront()).backendOk).toBe(false);
  });
  it("does not substitute demos when a database read fails", async () => {
    database.fail = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await loadStorefront();
    expect(result.products).toEqual([]);
    expect(result.backendOk).toBe(false);
  });
  it("explicitly excludes unpublished rows even if the client can read them", async () => {
    const row = {
      id: "published", slug: "published", name: "Owner product", published: true,
      description: null, image_url: "/photo.webp", gallery: [], featured: true, sort_order: 0,
      brand_id: null, category_id: null, subcategory_id: null,
      product_variants: [{ id: "variant", label: "Presentation", price: 500, stock: null, active: true, sort_order: 0 }],
    };
    database.rows["products"] = [row, { ...row, id: "draft", published: false }];
    const result = await loadStorefront();
    expect(result.products.map(p => p.id)).toEqual(["published"]);
    expect(result.products[0]?.preview).toBe(false);
    expect(result.products[0]?.variants[0]?.price).toBe(500);
  });
});

describe("retired public content", () => {
  it("resolves legacy demo cart lines without exposing cached names, images or prices", () => {
    const legacy: CartLine = {
      variantId: "demo", productSlug: "demo", name: "Unverified demo", variantLabel: "Demo size",
      unitPrice: 1999, image: "https://test.invalid/demo.webp", quantity: 2, preview: true,
    };
    const result = resolveCart([legacy], []);
    expect(result.lines[0]).toMatchObject({ name: "Este producto ya no está disponible", image: null, unitPrice: 0, lineTotal: 0, available: false });
    expect(result.subtotal).toBe(0);
    expect(result.count).toBe(0);
    expect(result.hasUnavailable).toBe(true);
  });
  it("maps obsolete recommendation CTAs to catalog without changing stored settings", () => {
    const stored = { ctaDestination: "recomendaciones", cta: "Encuentra tu suplemento" };
    expect(parseHomeContent(stored)).toMatchObject({ ctaDestination: "catalogo", cta: "Ver catálogo" });
    expect(stored.ctaDestination).toBe("recomendaciones");
  });
});