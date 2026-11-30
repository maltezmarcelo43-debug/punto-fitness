/** Admin-chosen product photo per top-level category: { categorySlug: productId }. Stored in store_settings under "category_photos". */
export function parseCategoryPhotos(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [slug, id] of Object.entries(value as Record<string, unknown>)) {
    if (slug.length > 0 && slug.length <= 80 && typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id)) out[slug] = id;
  }
  return out;
}
