import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Boxes } from "lucide-react";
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
      const { data: rows, error } = await untypedFrom(supabase, "bundles").select("id,name,description,discount_kind,discount_value,bundle_items(variant_id,quantity)").eq("active", true);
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
      description: `Ahorras ${formatCordobas(offer.discount)} al confirmar el pedido.`,
      action: { label: "Ver carrito", onClick: () => setDrawerOpen(true) },
    });
  };

  return (
    <section className="py-6" aria-labelledby="combos-title">
      <h2 id="combos-title" className="flex items-center gap-2 text-lg font-bold">
        <Boxes className="h-5 w-5 text-primary" aria-hidden="true" /> Combos
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o, i) => (
          <li key={o.id} className="flex flex-col rounded-xl border border-border p-4">
            <p className="font-display font-bold text-primary">{o.name}</p>
            {o.description && <p className="text-sm text-muted-foreground">{o.description}</p>}
            <ul className="mt-2 flex-1 text-sm">
              {o.items.map((it) => <li key={it.variantId}>{it.quantity} × {it.productName}{it.variantLabel ? ` (${it.variantLabel})` : ""}</li>)}
            </ul>
            <p className="mt-3 text-sm"><span className="text-muted-foreground line-through">{formatCordobas(o.fullPrice)}</span> <strong className="text-lg text-primary">{formatCordobas(o.price)}</strong> <span className="text-xs">(−{o.savingsPercent}%)</span></p>
            <Button type="button" className="mt-3" onClick={() => addOffer(i)}>Agregar combo</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
