import {
  imageMime,
  MAX_IMAGE_BYTES,
  mediaPath,
  mediaUrl,
  MEDIA_BUCKET,
} from "../../../src/lib/media.ts";

type HomeSetting = { key: string; value: unknown };

function emptyResponse(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

function isHomeImage(settings: HomeSetting[], reference: string) {
  return settings.some(({ key, value }) => {
    if (key === "home_slides") return Array.isArray(value) && value.includes(reference);
    return (
      key === "home" &&
      typeof value === "object" &&
      value !== null &&
      "image" in value &&
      value.image === reference
    );
  });
}

async function selectRows<Row>(
  origin: string,
  anonKey: string,
  table: string,
  filters: Record<string, string>,
): Promise<Row[]> {
  const url = new URL(`/rest/v1/${table}`, origin);
  url.search = new URLSearchParams(filters).toString();
  const result = await fetch(url, {
    headers: { apikey: anonKey },
    redirect: "error",
    signal: AbortSignal.timeout(4_000),
  });
  if (!result.ok) throw new Error("Could not read published media references");
  return await result.json();
}

async function isPublishedImage(origin: string, anonKey: string, reference: string) {
  const products = await selectRows(origin, anonKey, "products", {
    select: "id",
    published: "eq.true",
    or: `(image_url.eq.${reference},gallery.cs.${JSON.stringify([reference])})`,
    limit: "1",
  });
  if (products.length) return true;

  const [brands, settings, bundles] = await Promise.all([
    selectRows(origin, anonKey, "brands", {
      select: "id",
      published: "eq.true",
      logo_url: `eq.${reference}`,
      limit: "1",
    }),
    selectRows<HomeSetting>(origin, anonKey, "store_settings", {
      select: "key,value",
      key: "in.(home,home_slides)",
    }),
    selectRows(origin, anonKey, "bundles", {
      select: "id",
      active: "eq.true",
      image_url: `eq.${reference}`,
      limit: "1",
    }),
  ]);
  return brands.length > 0 || bundles.length > 0 || isHomeImage(settings, reference);
}

Deno.serve(async (request: Request) => {
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { Allow: "GET" } });
  }
  const path = new URL(request.url).searchParams.get("path") ?? "";
  const reference = mediaUrl(path);
  if (!mediaPath(reference)) return emptyResponse(404);

  const origin = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const storageKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!origin || !anonKey || !storageKey) return emptyResponse(503);

  try {
    // Only requests matching an anonymous, published storefront record can reach storage.
    if (!(await isPublishedImage(origin, anonKey, reference))) return emptyResponse(404);

    const objectPath = path.split("/").map(encodeURIComponent).join("/");
    const image = await fetch(
      new URL(`/storage/v1/object/authenticated/${MEDIA_BUCKET}/${objectPath}`, origin),
      {
        headers: { apikey: storageKey, Authorization: `Bearer ${storageKey}` },
        redirect: "error",
        signal: AbortSignal.timeout(5_000),
      },
    );
    if (image.status === 404) return emptyResponse(404);
    if (!image.ok) return emptyResponse(503);
    if (Number(image.headers.get("Content-Length")) > MAX_IMAGE_BYTES) {
      await image.body?.cancel();
      return emptyResponse(415);
    }
    const bytes = new Uint8Array(await image.arrayBuffer());
    const mime = imageMime(bytes);
    if (bytes.length > MAX_IMAGE_BYTES || !mime) return emptyResponse(415);

    return new Response(bytes, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "no-store",
        "Content-Security-Policy": "default-src 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return emptyResponse(503);
  }
});
