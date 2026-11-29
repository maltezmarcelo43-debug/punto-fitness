import { createFileRoute } from "@tanstack/react-router";
import { LegalDraft } from "@/components/site/LegalDraft";

export const Route = createFileRoute("/politicas")({
  head: () => ({
    meta: [
      { title: "Políticas (borrador) · Punto Fitness" },
      { name: "description", content: "Políticas de Punto Fitness: borrador pendiente de redactar." },
      { property: "og:title", content: "Políticas · Punto Fitness" },
      { property: "og:description", content: "Borrador pendiente de redactar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <LegalDraft title="Políticas" topics={["Envíos y zonas de entrega", "Formas de pago", "Cambios y devoluciones", "Productos dañados o equivocados"]} />,
});
