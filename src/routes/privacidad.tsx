import { createFileRoute } from "@tanstack/react-router";
import { LegalDraft } from "@/components/site/LegalDraft";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Privacidad (borrador) · Punto Fitness" },
      { name: "description", content: "Privacidad de Punto Fitness: borrador pendiente de redactar." },
      { property: "og:title", content: "Privacidad · Punto Fitness" },
      { property: "og:description", content: "Borrador pendiente de redactar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <LegalDraft title="Privacidad" topics={["Qué datos se piden en el pedido", "Para qué se usan y quién los ve", "Cuánto tiempo se guardan", "Cómo solicitar su eliminación"]} />,
});
