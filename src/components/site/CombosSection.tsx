import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Boxes, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { storefrontQuery } from "@/lib/queries";
import { useCart } from "@/lib/cart";
import { formatCordobas } from "@/lib/format";
import { untypedFrom } from "@/lib/untyped-rpc";
import { bundleOffers, offerAsOrder, type BundleRow } from "@/lib/bundles";
import { reorderToCartLines } from "@/lib/order-history";

/** Active combos the customer can add to the cart in one tap. Hidden when there are none or the migration is missing. */
export function CombosSection() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { items, add, setQty, setDrawerOpen } = useCart();
  const query = useQuery({
    queryKey: ["storefront", "bundles"],
    queryFn: async () => {
      const { data: rows, error } = await untypedFrom(supabase, "bundles").select("id,name,description,discount_kind,discount_value,image_url,bundle_items(variant_id,quantity)").eq("active", true).order("sort_order", { ascending: true });
      if (error) return [] as BundleRow[];
      return (rows ?? []) as BundleRow[];
    },
    staleTime: 60_000,
  });
  const offers = bundleOffers(query.data ?? [], data.products);
  if (offers.length === 0) return null;

  const addOffer = (index: number) => {
    const offer = offers[index];
    if (!offer) return;
    const { lines } = reorderToCartLines(offerAsOrder(offer, new Date()), data.products);
    if (lines.length < offer.items.length) {
      toast.error("Este combo no está disponible ahora");
      return;
    }
    for (const line of lines) {
      if (items.some((i) => i.variantId === line.variantId)) setQty(line.variantId, line.quantity);
      else add(line);
    }
    toast.success(`Combo "${offer.name}" en tu carrito`, {
      action: { label: "Ver carrito", onClick: () => setDrawerOpen(true) },
    });
  };

  return (
    <section className="py-6" aria-labelledby="combos-title">
      <h2 id="combos-title" className="flex items-center gap-2 text-lg font-bold">
        <Boxes className="h-5 w-5 text-primary" aria-hidden="true" /> Combos
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o, i) =>
          o.image ? (
            // Foto fija 4:3 subida en Admin: la imagen no es tocable, solo el botón Agregar.
            <li key={o.id} className="relative overflow-hidden rounded-2xl border border-border bg-black">
              <img src={o.image} alt={`Combo ${o.name}`} width={1080} height={810} loading="lazy" draggable={false} className="pointer-events-none block aspect-[4/3] w-full select-none object-cover" />
              <button
                type="button"
                onClick={() => addOffer(i)}
                aria-label={`Agregar el combo ${o.name} al carrito`}
                className="absolute bottom-3 right-3 inline-flex h-11 items-center gap-2 rounded-full bg-highlight px-5 text-sm font-bold text-black shadow-lg ring-2 ring-black/20 transition-transform hover:scale-[1.04] active:scale-95"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" /> Agregar
              </button>
            </li>
          ) : (
            <li key={o.id} className="flex flex-col rounded-xl border border-border p-4">
              <p className="font-display font-bold text-primary">{o.name}</p>
              {o.description && <p className="text-sm text-muted-foreground">{o.description}</p>}
              <ul className="mt-2 flex-1 text-sm">
                {o.items.map((it) => <li key={it.variantId}>{it.quantity} × {it.productName}{it.variantLabel ? ` (${it.variantLabel})` : ""}</li>)}
              </ul>
              <p className="mt-3 text-sm"><span className="text-muted-foreground line-through">{formatCordobas(o.fullPrice)}</span> <strong className="text-lg text-primary">{formatCordobas(o.price)}</strong></p>
              <Button type="button" className="mt-3" onClick={() => addOffer(i)}>Agregar combo</Button>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
