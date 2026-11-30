import { createFileRoute, Link } from "@tanstack/react-router";
import { Truck } from "lucide-react";
import { FREE_SHIPPING_MIN_ITEMS } from "@/lib/shipping";

export const Route = createFileRoute("/envio-gratis")({
  head: () => ({
    meta: [
      { title: "Condiciones del envío gratis · Punto Fitness" },
      { name: "description", content: "Cuándo aplica el envío gratis en Punto Fitness: pedidos con 3 o más productos entregados en el casco urbano de Managua." },
      { property: "og:title", content: "Condiciones del envío gratis · Punto Fitness" },
      { property: "og:description", content: "Envío gratis con 3 o más productos en el casco urbano de Managua. No aplica a pedidos por CargoTrans." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FreeShippingTerms,
});

function FreeShippingTerms() {
  return (
    <div className="mx-auto max-w-2xl px-4 pb-32 pt-6 md:pt-12">
      <h1 className="flex items-center gap-3 text-2xl font-extrabold md:text-3xl">
        <Truck className="h-7 w-7 text-primary" aria-hidden="true" /> Condiciones del envío gratis
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">Estas son las restricciones que aplican a la promoción de envío gratis.</p>

      <section className="mt-6 space-y-3 rounded-2xl border border-border bg-card p-5" aria-labelledby="aplica">
        <h2 id="aplica" className="font-display text-lg font-bold">Cuándo aplica</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>Tu pedido lleva <strong>{FREE_SHIPPING_MIN_ITEMS} o más productos</strong> (se cuentan las unidades).</li>
          <li>La entrega es <strong>solo en el casco urbano de Managua</strong>.</li>
        </ul>
      </section>

      <section className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-5" aria-labelledby="no-aplica">
        <h2 id="no-aplica" className="font-display text-lg font-bold">Cuándo no aplica</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li><strong>No aplica a pedidos enviados mediante CargoTrans.</strong></li>
          <li>No aplica a entregas fuera del casco urbano de Managua.</li>
        </ul>
        <p className="text-sm text-muted-foreground">En esos casos el envío se coordina contigo antes de confirmar la entrega, por el medio de contacto que elegiste al hacer tu pedido.</p>
      </section>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link to="/catalogo" search={{ q: "", cat: "", sub: "", sort: "destacados", page: 1 }} className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">Seguir comprando</Link>
        <Link to="/contacto" className="inline-flex h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold hover:border-primary">Tengo una duda</Link>
      </div>
    </div>
  );
}
