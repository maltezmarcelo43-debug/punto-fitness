import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, MessageCircle, ShoppingBag, CircleUser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { channelHref, CHANNEL_LABELS } from "@/lib/channels";
import { formatCordobas } from "@/lib/format";
import { useResolvedCart } from "@/components/site/CartDrawer";
import { useCustomerAuth } from "@/lib/customer-auth";
import { AccountAccess } from "@/components/account/AccountAccess";
export const Route = createFileRoute("/cuenta")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Mi cuenta · Punto Fitness" },
      {
        name: "description",
        content: "Tu carrito, direcciones y acceso a Punto Fitness. Compra también como invitado.",
      },
      { property: "og:title", content: "Mi cuenta · Punto Fitness" },
      { property: "og:description", content: "Carrito, direcciones y contacto de Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});
function AccountPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const cart = useResolvedCart();
  const { user, loading } = useCustomerAuth();
  const contacts = data.channels.flatMap((c) => {
    const href = channelHref(c);
    return href ? [{ ...c, href }] : [];
  });
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <header className="mb-7 flex items-center gap-3">
        <CircleUser className="h-8 w-8 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-extrabold md:text-4xl">Mi cuenta</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {loading
              ? "Comprobando sesión…"
              : user
                ? "Tu espacio en Punto Fitness"
                : "Compra a tu ritmo, también como invitado."}
          </p>
        </div>
      </header>
      <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
        <div className="divide-y divide-border">
          <section className="pb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ShoppingBag className="h-5 w-5 text-primary" />
              Mi carrito
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {cart.count
                ? `${cart.count} artículos · ${formatCordobas(cart.subtotal)}`
                : "Tu carrito está vacío."}
            </p>
            {cart.hasUnavailable && (
              <p className="mt-2 text-xs text-muted-foreground">
                Hay artículos que ya no están disponibles.
              </p>
            )}
            <Button asChild variant="outline" className="mt-4">
              <Link to="/carrito">
                Ver carrito <ArrowRight />
              </Link>
            </Button>
          </section>
          <section className="py-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <MapPin className="h-5 w-5 text-primary" />
              Mis direcciones
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {user
                ? "Guarda y elige tus direcciones de entrega."
                : "Inicia sesión para guardar direcciones privadas."}
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link to="/direcciones">
                {user ? "Gestionar direcciones" : "Ver acceso a direcciones"}
                <ArrowRight />
              </Link>
            </Button>
          </section>
          <section className="py-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <MessageCircle className="h-5 w-5 text-primary" />
              Contacto y ayuda
            </h2>
            <Button asChild variant="link" className="mt-2 px-0">
              <Link to="/contacto">
                Ver canales y preguntas frecuentes <ArrowRight />
              </Link>
            </Button>
            {contacts.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {contacts.map((c) => (
                  <a
                    key={c.key}
                    href={c.href}
                    target={c.key === "email" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
                  >
                    {CHANNEL_LABELS[c.key]}
                  </a>
                ))}
              </div>
            )}
          </section>
        </div>
        <div>
          <AccountAccess />
        </div>
      </div>
    </div>
  );
}
