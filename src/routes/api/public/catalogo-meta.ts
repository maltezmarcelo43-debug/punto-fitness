import { createFileRoute } from '@tanstack/react-router';
import { buildMetaFeedCsv, type FeedProduct } from '@/lib/meta-feed';

const STORE_ORIGIN = 'https://puntofitnessnic.com';

/** Public CSV feed for Meta Commerce Manager (scheduled feed). Only published products, read-only. */
export const Route = createFileRoute('/api/public/catalogo-meta')({
  server: { handlers: { GET: async () => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('id,slug,name,description,image_url,sort_order,brands(name),categories!products_category_id_fkey(name),product_variants(id,label,price,stock,sku,active,sort_order)')
      .eq('published', true)
      .order('sort_order', { ascending: true })
      .limit(2000);
    if (error || !data) return new Response('Feed no disponible', { status: 503 });

    const one = (v: unknown): { name?: string } | null =>
      Array.isArray(v) ? (v[0] ?? null) : (v as { name?: string } | null);

    const products: FeedProduct[] = data.map((p) => {
      const variants = (Array.isArray(p.product_variants) ? p.product_variants : [])
        .filter((v) => v.active)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return {
        id: p.id, slug: p.slug, name: p.name, description: p.description, image_url: p.image_url,
        brand: one(p.brands)?.name ?? null,
        category: one(p.categories)?.name ?? null,
        variants: variants.map((v) => ({ id: v.id, label: v.label, price: v.price, stock: v.stock, sku: v.sku })),
      };
    });

    return new Response(buildMetaFeedCsv(products, STORE_ORIGIN), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'inline; filename="catalogo-punto-fitness.csv"',
        'Cache-Control': 'public, max-age=900',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } } },
});
