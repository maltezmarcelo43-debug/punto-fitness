import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { storefrontQuery } from "@/lib/queries";
import { channelHref } from "@/lib/channels";
import { channelDisplayValue } from "@/lib/whatsapp-soon";

const UPDATED = "11 de diciembre de 2026";

export const Route = createFileRoute("/terminos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Términos y condiciones · Punto Fitness" },
      { name: "description", content: "Términos y condiciones de compra de Punto Fitness: pedidos, pagos, entregas, reclamos, devoluciones y puntos." },
      { property: "og:title", content: "Términos y condiciones · Punto Fitness" },
      { property: "og:description", content: "Cómo funcionan los pedidos, pagos, entregas, reclamos y puntos en Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-8" aria-labelledby={`t${n}`}>
      <h2 id={`t${n}`} className="text-lg font-bold">{n}. {title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

function TermsPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const whatsapp = data.channels.find((c) => c.key === "whatsapp");
  const email = data.channels.find((c) => c.key === "email");
  const waHref = channelHref(whatsapp);
  const mailHref = channelHref(email);
  const contact: ReactNode[] = [];
  if (waHref && whatsapp) contact.push(<span key="w">WhatsApp <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{channelDisplayValue(whatsapp)}</a></span>);
  if (mailHref && email) contact.push(<span key="e">correo <a href={mailHref} className="font-semibold text-primary hover:underline">{email.value.trim()}</a></span>);

  return (
    <article className="mx-auto max-w-3xl px-4 pb-12 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-4xl">Términos y condiciones</h1>
      <p className="mt-2 text-sm text-muted-foreground">Última actualización: {UPDATED}</p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Al usar este sitio y hacer un pedido en <strong className="text-foreground">Punto Fitness</strong> («la tienda», «nosotros») aceptas estos términos.</p>

      <Section n={1} title="Quiénes somos">
        <p>Punto Fitness es una tienda en línea de suplementos y productos fitness que opera en Nicaragua.{contact.length > 0 && <> Contacto: {contact.map((c, i) => <span key={i}>{i > 0 ? " y " : ""}{c}</span>)}.</>}</p>
      </Section>
      <Section n={2} title="Cómo funciona un pedido">
        <ul>
          <li>Al confirmar tu carrito se <strong>registra tu pedido</strong> y recibes un código.</li>
          <li>El registro <strong>no es un cobro ni una compra cerrada</strong>. Nuestro equipo te contactará, normalmente por WhatsApp, para confirmar disponibilidad, coordinar la entrega y acordar el pago.</li>
          <li>El pedido se considera confirmado cuando te lo confirmemos nosotros.</li>
          <li>Podemos cancelar o ajustar un pedido si un producto se agotó o si hay un error evidente de precio o descripción. Si ya habías pagado, te devolvemos lo pagado.</li>
        </ul>
      </Section>
      <Section n={3} title="Precios y disponibilidad">
        <ul>
          <li>Los precios están en córdobas (C$) y <strong>no incluyen IVA</strong>.</li>
          <li>Los precios y las existencias pueden cambiar sin previo aviso. Se aplica el precio vigente al confirmar tu pedido.</li>
          <li>Las fotos son referenciales; el empaque puede variar según el fabricante.</li>
        </ul>
      </Section>
      <Section n={4} title="Pago">
        <ul>
          <li>Aceptamos <strong>transferencia, depósito, efectivo y tarjetas de crédito</strong>, que coordinas con nuestro equipo al confirmar tu pedido.</li>
          <li>Este sitio <strong>no procesa pagos en línea</strong>. Nunca ingreses datos de tu tarjeta en la web ni los compartas por mensajes: te indicaremos cómo pagar de forma segura.</li>
        </ul>
      </Section>
      <Section n={5} title="Entrega">
        <ul>
          <li>Entregamos <strong>a nivel nacional</strong> mediante motorizados, CargoTrans y buses.</li>
          <li>Plazos estimados: <strong>Managua, el mismo día</strong>; <strong>demás departamentos, 2 a 3 días</strong>. Son estimados, no garantías, y cuentan desde que el pedido está confirmado y pagado.</li>
          <li>El costo de envío es el mostrado en el carrito o el que te confirmemos al coordinar, según el destino y el medio de envío.</li>
          <li>Debes dar una dirección y un teléfono correctos. Los retrasos por datos incorrectos no son responsabilidad de la tienda.</li>
        </ul>
      </Section>
      <Section n={6} title="Revisión al recibir y reclamos">
        <ul>
          <li>Revisa tu pedido al recibirlo. Si llega dañado, abierto, incorrecto o incompleto, avísanos <strong>dentro de las 24 horas</strong> siguientes a la entrega, con fotos y tu código de pedido.</li>
          <li>Puedes hacerlo desde <Link to="/mis-pedidos" className="font-semibold text-primary hover:underline">Mis pedidos y reclamos</Link>, que prepara el mensaje para enviarlo por WhatsApp.</li>
          <li>Revisaremos tu caso y te daremos una solución: reposición o devolución de tu dinero, según corresponda.</li>
        </ul>
      </Section>
      <Section n={7} title="Devoluciones">
        <ul>
          <li><strong>No se aceptan devoluciones ni cambios</strong> por arrepentimiento, por gusto o por uso del producto, ya que son productos de consumo.</li>
          <li>La única excepción es un producto dañado, incorrecto o incompleto reportado a tiempo (punto 6).</li>
          <li>Si en un caso particular aceptamos un cambio, los gastos de envío los asume el cliente.</li>
        </ul>
      </Section>
      <Section n={8} title="Uso responsable de los productos">
        <ul>
          <li>La información del sitio es <strong>informativa</strong> y no sustituye el consejo médico ni de un nutricionista.</li>
          <li>Los suplementos no son medicamentos y no curan enfermedades. Lee la etiqueta y respeta el modo de uso y las advertencias.</li>
          <li>Consulta a un profesional antes de usarlos si estás embarazada o en lactancia, tienes una condición médica o tomas medicamentos.</li>
          <li>Los resultados varían de una persona a otra y no los garantizamos.</li>
        </ul>
      </Section>
      <Section n={9} title="Puntos y recompensas">
        <ul>
          <li>Ganas <strong>1 punto por cada C$ 200 pagados en productos</strong>. No cuentan el envío ni la parte del pedido cubierta con puntos. Lo que sobra de cada pedido se acumula para el siguiente.</li>
          <li><strong>1 punto equivale a C$ 5 de descuento</strong>, y el descuento nunca supera el valor de los productos.</li>
          <li>Los puntos se acreditan <strong>solo cuando la tienda cierra la venta</strong>, después de verificar tu pago. Para acumularlos debes tener cuenta con correo confirmado.</li>
          <li><strong>Los pedidos hechos como invitado (sin cuenta) no acumulan puntos.</strong> Esos puntos no se pueden acreditar después a ninguna cuenta, ni siquiera si te registras luego, y se pierden. Te recomendamos crear tu cuenta e iniciar sesión <strong>antes</strong> de tu próxima compra para empezar a acumular.</li>
          <li>Si un pedido se cancela, los puntos que ganó se revierten y los que usaste en ese pedido se devuelven a tu cuenta.</li>
          <li>Los puntos no tienen valor en efectivo y no se pueden transferir. Podemos corregir puntos otorgados por error o por uso indebido.</li>
        </ul>
      </Section>
      <Section n={10} title="Tu cuenta">
        <ul>
          <li>Puedes comprar como invitado o con una cuenta. Eres responsable de la seguridad de tu contraseña.</li>
          <li>Podemos suspender cuentas con uso fraudulento o abusivo.</li>
        </ul>
      </Section>
      <Section n={11} title="Datos personales">
        <p>Usamos tus datos (nombre, teléfono, dirección, correo) solo para gestionar tus pedidos y comunicarnos contigo. No los vendemos. Más detalles en nuestra <Link to="/privacidad" className="font-semibold text-primary hover:underline">política de privacidad</Link>.</p>
      </Section>
      <Section n={12} title="Propiedad intelectual">
        <p>Los textos, imágenes y el diseño del sitio pertenecen a la tienda o a sus marcas. No puedes copiarlos con fines comerciales sin autorización.</p>
      </Section>
      <Section n={13} title="Limitación de responsabilidad">
        <p>No somos responsables por usos distintos a los indicados en la etiqueta, por no seguir las advertencias, ni por interrupciones del sitio fuera de nuestro control. Esto no limita los derechos que la ley te reconoce como consumidor.</p>
      </Section>
      <Section n={14} title="Cambios a estos términos">
        <p>Podemos actualizarlos; la versión vigente es la publicada aquí con su fecha.</p>
      </Section>
      <Section n={15} title="Ley aplicable">
        <p>Estos términos se rigen por las leyes de la República de Nicaragua.</p>
      </Section>
    </article>
  );
}
