import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Award, ArrowRight, MapPin, MessageCircle, CircleUser, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { channelHref, CHANNEL_LABELS } from "@/lib/channels";
import { useCustomerAuth } from "@/lib/customer-auth";
import { AccountAccess } from "@/components/account/AccountAccess";
import { ReorderSection, RestockReminder } from "@/components/account/Reorder";
export const Route = createFileRoute("/cuenta")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Mi cuenta · Punto Fitness" },
      {
        name: "description",
        content: "Tu cuenta, direcciones y formas de contactar a Punto Fitness. Compra también como invitado.",
      },
      { property: "og:title", content: "Mi cuenta · Punto Fitness" },
      { property: "og:description", content: "Cuenta, direcciones y contacto de Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});
function AccountPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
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
      <RestockReminder className="mb-6" />
      <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
        <div className="divide-y divide-border">
          <ReorderSection />
          <section className="py-6" aria-labelledby="orders-title">
            <h2 id="orders-title" className="flex items-center gap-2 text-lg font-bold"><ClipboardList className="h-5 w-5 text-primary" aria-hidden="true" />Mis pedidos y reclamos</h2>
            <p className="mt-3 text-sm text-muted-foreground">Sigue tus pedidos, pregúntanos por su estado o haz un reclamo.</p>
            <Button asChild variant="outline" className="mt-4"><Link to="/mis-pedidos">Ver mis pedidos <ArrowRight /></Link></Button>
          </section>
          <section className="pb-6">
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
            <h2 className="flex items-center gap-2 text-lg font-bold"><Award className="h-5 w-5 text-primary" aria-hidden="true" />Mis puntos</h2>
            <p className="mt-3 text-sm text-muted-foreground">Saldo, pedidos pendientes y recompensas.</p>
            <Button asChild variant="outline" className="mt-4"><Link to="/puntos">Ver mis puntos <ArrowRight /></Link></Button>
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
