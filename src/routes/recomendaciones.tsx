import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep old links working without mounting the retired form or invoking AI.
export const Route = createFileRoute("/recomendaciones")({
  beforeLoad: () => { throw redirect({ to: "/catalogo", replace: true }); },
  head: () => ({ meta: [
    { title: "Catálogo de suplementos · Punto Fitness" },
    { name: "description", content: "Explora los productos publicados de Punto Fitness." },
    { property: "og:title", content: "Catálogo de suplementos · Punto Fitness" },
    { property: "og:description", content: "Explora los productos publicados de Punto Fitness." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});