import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { NO_BUNDLE_PREVIEW, parseBundlePreview, type BundlePreview } from "@/lib/bundles";
import { untypedRpc } from "@/lib/untyped-rpc";

/** Discount the database would give this cart for complete combos. Quietly 0 when combos are not available. */
export function useBundlePreview(items: { variant_id: string; quantity: number }[]): BundlePreview {
  const key = items.map((i) => `${i.variant_id}:${i.quantity}`).sort().join(",");
  const q = useQuery({
    queryKey: ["bundle-preview", key],
    enabled: items.length > 0,
    retry: false,
    staleTime: 30_000,
    queryFn: async (): Promise<BundlePreview> => {
      try {
        const { data, error } = await untypedRpc(supabase, "preview_bundles", { _items: items });
        return error ? NO_BUNDLE_PREVIEW : parseBundlePreview(data);
      } catch {
        return NO_BUNDLE_PREVIEW;
      }
    },
  });
  return q.data ?? NO_BUNDLE_PREVIEW;
}
