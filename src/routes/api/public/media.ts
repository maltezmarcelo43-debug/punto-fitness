import { createFileRoute } from "@tanstack/react-router";
import { mediaPath, mediaUrl, MEDIA_BUCKET, imageMime, MAX_IMAGE_BYTES } from "@/lib/media";
import { publicMediaAllowed } from "@/lib/media-access";
import { untypedFrom } from "@/lib/untyped-rpc";

export const Route = createFileRoute("/api/public/media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const path = new URL(request.url).searchParams.get("path") ?? "";
        if (!mediaPath(mediaUrl(path))) return new Response(null, { status: 404 });
        const { publicClient } = await import("@/lib/storefront.server");
        const sb = publicClient();
        if (!sb) return new Response(null, { status: 503 });
        const reference = mediaUrl(path);
        const [products, brands, home] = await Promise.all([
          sb.from("products").select("image_url,gallery").eq("published", true).limit(1000),
          sb.from("brands").select("logo_url").eq("published", true).limit(1000),
          sb.from("store_settings").select("key,value").in("key", ["home", "home_slides"]),
        ]);
        if (products.error || brands.error || home.error)
          return new Response(null, { status: 503 });
        const homeRow = (home.data ?? []).find((r) => r.key === "home");
        const homeValue = homeRow?.value;
        const homeSlides = (home.data ?? []).find((r) => r.key === "home_slides")?.value;
        const homeImage =
          homeValue && typeof homeValue === "object" && !Array.isArray(homeValue)
            ? homeValue["image"]
            : null;
        let allowed = publicMediaAllowed(
          path,
          (products.data ?? []).map((p) => ({
            published: true,
            image: p.image_url,
            gallery: Array.isArray(p.gallery)
              ? p.gallery.filter((v): v is string => typeof v === "string")
              : [],
          })),
          (brands.data ?? []).map((b) => ({ published: true, image: b.logo_url })),
          homeImage,
          homeSlides,
        );
        if (!allowed) {
          // Combo uploads share the private bucket, but only active, linked photos are public.
          const bundles = await untypedFrom(sb, "bundles")
            .select("active,image_url")
            .eq("active", true)
            .eq("image_url", reference)
            .limit(1);
          if (bundles.error) return new Response(null, { status: 503 });
          const linkedBundles = Array.isArray(bundles.data)
            ? bundles.data.map((b) => ({
                active: b.active === true,
                image: typeof b.image_url === "string" ? b.image_url : null,
              }))
            : [];
          allowed = publicMediaAllowed(path, [], [], null, [], linkedBundles);
        }
        if (!allowed) return new Response(null, { status: 404 });
        // The public caller has been authorized against publicly visible entity references above.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from(MEDIA_BUCKET).download(path);
        if (error || !data || data.size > MAX_IMAGE_BYTES)
          return new Response(null, { status: 404 });
        const bytes = new Uint8Array(await data.arrayBuffer());
        const mime = imageMime(bytes);
        if (!mime) return new Response(null, { status: 415 });
        return new Response(bytes, {
          headers: {
            "Content-Type": mime,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'",
          },
        });
      },
    },
  },
});
