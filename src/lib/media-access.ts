import { mediaPath, mediaUrl } from "./media";
export function publicMediaAllowed(
  path: string,
  products: { published: boolean; image: string | null; gallery: string[] }[],
  brands: { published: boolean; image: string | null }[],
  homeImage: unknown,
  homeSlides: unknown = [],
  bundles: { active: boolean; image: string | null }[] = [],
): boolean {
  if (!mediaPath(mediaUrl(path))) return false;
  const reference = mediaUrl(path);
  return (
    products.some((p) => p.published && (p.image === reference || p.gallery.includes(reference))) ||
    brands.some((b) => b.published && b.image === reference) ||
    homeImage === reference ||
    (Array.isArray(homeSlides) && homeSlides.includes(reference)) ||
    bundles.some((b) => b.active && b.image === reference)
  );
}
