import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/favoritos")({
  beforeLoad: () => {
    throw redirect({ to: "/cuenta", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Cuenta de cliente · Punto Fitness" },
      { name: "description", content: "Accede a tu cuenta de Punto Fitness." },
      { property: "og:title", content: "Cuenta de cliente · Punto Fitness" },
      { property: "og:description", content: "Carrito y direcciones de Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
