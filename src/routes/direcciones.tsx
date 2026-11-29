import { createFileRoute, Link } from "@tanstack/react-router";
import { useCustomerAuth } from "@/lib/customer-auth";
import { AddressManager } from "@/components/account/AddressManager";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/direcciones")({
  head: () => ({
    meta: [
      { title: "Mis direcciones · Punto Fitness" },
      {
        name: "description",
        content: "Gestiona tus direcciones privadas de entrega en Punto Fitness.",
      },
      { property: "og:title", content: "Mis direcciones · Punto Fitness" },
      {
        property: "og:description",
        content: "Tus direcciones de entrega, accesibles solo con tu cuenta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AddressesPage,
});
function AddressesPage() {
  const { user, loading } = useCustomerAuth();
  return (
    <section className="mx-auto max-w-3xl px-4 pt-8 md:pt-12">
      <Button asChild variant="link" className="mb-3 px-0">
        <Link to="/cuenta">Volver a Cuenta</Link>
      </Button>
      <h1 className="text-2xl font-extrabold md:text-3xl">Mis direcciones</h1>
      {loading ? (
        <p role="status" className="mt-6">
          Comprobando sesión…
        </p>
      ) : user ? (
        <AddressManager key={user.id} />
      ) : (
        <div className="py-6">
          <p className="text-sm text-muted-foreground">
            Inicia sesión para guardar y gestionar tus direcciones. Puedes seguir comprando como
            invitado.
          </p>
          <Button asChild className="mt-5">
            <Link to="/cuenta" hash="acceso">
              Iniciar sesión o crear cuenta
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
