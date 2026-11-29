import { createFileRoute } from "@tanstack/react-router";
import { LegalDraft } from "@/components/site/LegalDraft";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos y condiciones (borrador) · Punto Fitness" },
      { name: "description", content: "Términos y condiciones de Punto Fitness: borrador pendiente de redactar." },
      { property: "og:title", content: "Términos y condiciones · Punto Fitness" },
      { property: "og:description", content: "Borrador pendiente de redactar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <LegalDraft title="Términos y condiciones" topics={["Uso del sitio", "Confirmación y cancelación de pedidos", "Precios y disponibilidad", "Responsabilidades"]} />,
});
