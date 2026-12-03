import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { storefrontQuery } from "@/lib/queries";
import { channelHref } from "@/lib/channels";
import { channelDisplayValue } from "@/lib/whatsapp-soon";

export const Route = createFileRoute("/acerca")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Acerca de nosotros · Punto Fitness" },
      { name: "description", content: "Conoce Punto Fitness, tienda en línea de suplementos y productos fitness 100 % originales en Nicaragua, desde febrero de 2025." },
      { property: "og:title", content: "Acerca de nosotros · Punto Fitness" },
      { property: "og:description", content: "Tienda en línea de suplementos y productos fitness originales en Nicaragua." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AboutPage,
});

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

function AboutPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const brands = data.brands.map((b) => b.name.trim()).filter(Boolean);
  const whatsapp = data.channels.find((c) => c.key === "whatsapp");
  const email = data.channels.find((c) => c.key === "email");
  const waHref = channelHref(whatsapp);
  const mailHref = channelHref(email);
  const contact: ReactNode[] = [];
  if (waHref && whatsapp) contact.push(<span key="w">por WhatsApp <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{channelDisplayValue(whatsapp)}</a></span>);
  if (mailHref && email) contact.push(<span key="e">al correo <a href={mailHref} className="font-semibold text-primary hover:underline">{email.value.trim()}</a></span>);

  return (
    <article className="mx-auto max-w-3xl px-4 pb-12 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-4xl">Acerca de nosotros</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        <strong className="text-foreground">Punto Fitness</strong> es una tienda en línea de suplementos y productos fitness en Nicaragua. Nació en febrero de 2025 con una idea simple: que entrenar bien sea más fácil, con productos de calidad y un trato cercano, desde tu primer mensaje hasta que recibes tu pedido.
      </p>

      <Block title="Qué encontrarás aquí">
        <p>
          Proteínas, creatinas, pre-entrenos y más
          {brands.length > 0 && <>, de marcas como {brands.length > 1 ? `${brands.slice(0, -1).join(", ")} y ${brands[brands.length - 1]}` : brands[0]}</>}.
          {" "}Armas tu pedido en la web y nuestro equipo te contacta para confirmarlo.
        </p>
      </Block>

      <Block title="Nuestro compromiso">
        <p>Todos los productos que vendemos son <strong>originales</strong>. Lo que ves en la tienda es lo que recibes, y si algo llega dañado, incorrecto o incompleto, avísanos y lo resolvemos.</p>
      </Block>

      <Block title="Cómo trabajamos">
        <ul>
          <li>Te confirmamos disponibilidad y coordinamos contigo la entrega y el pago, normalmente por WhatsApp.</li>
          <li>Entregamos a nivel nacional: en Managua el mismo día y en los demás departamentos en 2 a 3 días.</li>
          <li>Aceptamos transferencia, depósito, efectivo y tarjetas de crédito.</li>
          <li>Con cada compra acumulas puntos que luego puedes canjear por descuentos.</li>
        </ul>
      </Block>

      <Block title="¿Dudas?">
        <p>
          Escríbenos{contact.length > 0 && <> {contact.map((c, i) => <span key={i}>{i > 0 ? " o " : ""}{c}</span>)}</>}. También puedes consultar nuestros <Link to="/terminos" className="font-semibold text-primary hover:underline">términos y condiciones</Link>.
        </p>
      </Block>
    </article>
  );
}
