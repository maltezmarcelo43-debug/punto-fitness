import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { storefrontQuery } from "@/lib/queries";
import { channelHref } from "@/lib/channels";
import { channelDisplayValue } from "@/lib/whatsapp-soon";

const UPDATED = "9 de diciembre de 2026";

export const Route = createFileRoute("/privacidad")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Política de privacidad · Punto Fitness" },
      { name: "description", content: "Qué datos recibe Punto Fitness, para qué los usa, quién puede verlos y cómo pedir su corrección o eliminación." },
      { property: "og:title", content: "Política de privacidad · Punto Fitness" },
      { property: "og:description", content: "Cómo cuidamos y usamos tus datos en Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-8" aria-labelledby={`p${n}`}>
      <h2 id={`p${n}`} className="text-lg font-bold">{n}. {title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

function PrivacyPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const whatsapp = data.channels.find((c) => c.key === "whatsapp");
  const email = data.channels.find((c) => c.key === "email");
  const waHref = channelHref(whatsapp);
  const mailHref = channelHref(email);
  const contact: ReactNode[] = [];
  if (waHref && whatsapp) contact.push(<span key="w">por WhatsApp <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{channelDisplayValue(whatsapp)}</a></span>);
  if (mailHref && email) contact.push(<span key="e">al correo <a href={mailHref} className="font-semibold text-primary hover:underline">{email.value.trim()}</a></span>);

  return (
    <article className="mx-auto max-w-3xl px-4 pb-12 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-4xl">Política de privacidad</h1>
      <p className="mt-2 text-sm text-muted-foreground">Última actualización: {UPDATED}</p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">Punto Fitness</strong> («la tienda», «nosotros») explica aquí qué datos recibe cuando usas este sitio, para qué los usa y cómo puedes pedir que los eliminemos.</p>

      <Section n={1} title="Qué datos recibimos">
        <ul>
          <li><strong>Al hacer un pedido:</strong> nombre, teléfono, municipio, dirección o punto de referencia, notas de entrega, correo (opcional, obligatorio si eliges que te contactemos por correo) y el medio de contacto que prefieres.</li>
          <li><strong>Si creas una cuenta:</strong> tu correo y tu contraseña (la contraseña se guarda cifrada; nosotros no podemos verla).</li>
          <li><strong>Si guardas direcciones:</strong> nombre del destinatario, teléfono, municipio y dirección.</li>
          <li><strong>Tus pedidos y puntos:</strong> los productos pedidos y el movimiento de tus puntos.</li>
          <li><strong>Si nos escribes por WhatsApp, llamada o correo:</strong> lo que nos envíes, incluido el contenido de un reclamo.</li>
        </ul>
        <p>No pedimos ni guardamos datos de tarjetas. Este sitio no procesa pagos en línea.</p>
      </Section>
      <Section n={2} title="Para qué los usamos">
        <ul>
          <li>Registrar, confirmar y entregar tu pedido, y contactarte sobre él.</li>
          <li>Gestionar tu cuenta, tus direcciones y tus puntos.</li>
          <li>Atender consultas y reclamos.</li>
          <li>Cumplir obligaciones legales y contables.</li>
        </ul>
        <p>No vendemos tus datos. Para medir las visitas y mostrar nuestros anuncios en Facebook e Instagram usamos el píxel de Meta (ver punto 4).</p>
      </Section>
      <Section n={3} title="Quién puede verlos">
        <ul>
          <li><strong>El personal autorizado de la tienda</strong>, a través del panel de administración.</li>
          <li><strong>Las empresas de entrega</strong> (motorizados, CargoTrans o buses), solo con el nombre, teléfono y dirección que necesitan para llevarte el pedido.</li>
          <li><strong>Los proveedores técnicos</strong> que alojan el sitio y su base de datos, que lo hacen por encargo nuestro.</li>
          <li><strong>WhatsApp:</strong> cuando usas los botones de WhatsApp, el mensaje se envía por esa aplicación y se rige también por sus propias condiciones.</li>
          <li><strong>Meta (Facebook e Instagram):</strong> mediante su píxel recibe qué páginas y productos ves, lo que agregas al carrito y el valor de tus pedidos. No le enviamos tu nombre, teléfono, dirección ni correo.</li>
          <li>Si una autoridad competente nos lo exige por ley.</li>
        </ul>
      </Section>
      <Section n={4} title="Lo que se guarda en tu dispositivo">
        <p>Para que el sitio funcione guardamos en tu navegador: tu carrito, tus favoritos y un recuerdo de tus últimos pedidos (código y productos, sin tus datos personales) para ayudarte a repetirlos. Puedes borrarlos desde los ajustes de tu navegador. </p>
        <p>También usamos el <strong>píxel de Meta</strong>, que guarda cookies en tu navegador para medir el resultado de nuestros anuncios y mostrárselos a personas interesadas. Registra las páginas y productos que ves, lo que agregas al carrito y el valor de tus pedidos, sin tus datos de contacto. Puedes bloquearlo con el bloqueo de rastreadores de tu navegador o desde la configuración de anuncios de tu cuenta de Facebook o Instagram.</p>
      </Section>
      <Section n={5} title="Cuánto tiempo los guardamos">
        <p>Guardamos tus datos mientras sean necesarios para gestionar tus pedidos, reclamos y tu cuenta, y por el tiempo que la ley nos obligue a conservar registros de ventas. Cuando ya no hagan falta, los eliminamos o dejamos de usarlos.</p>
      </Section>
      <Section n={6} title="Tus derechos">
        <p>Puedes pedirnos, en cualquier momento:</p>
        <ul>
          <li>ver los datos que tenemos sobre ti;</li>
          <li>corregirlos;</li>
          <li>eliminarlos, incluida tu cuenta y tus direcciones guardadas.</li>
        </ul>
        <p>Escríbenos{contact.length > 0 && <> {contact.map((c, i) => <span key={i}>{i > 0 ? " o " : ""}{c}</span>)}</>} indicando tu nombre y, si puedes, tu código de pedido. Te responderemos y haremos el cambio en un plazo razonable. Si se trata de datos que la ley nos obliga a conservar, te lo explicaremos.</p>
      </Section>
      <Section n={7} title="Seguridad">
        <p>Aplicamos medidas razonables para proteger tus datos, y solo el personal autorizado accede a ellos. Ningún sistema es 100 % invulnerable. Si crees que tu cuenta fue usada sin tu permiso, avísanos de inmediato.</p>
      </Section>
      <Section n={8} title="Cambios a esta política">
        <p>Podemos actualizarla; la versión vigente es la publicada aquí con su fecha.</p>
      </Section>
    </article>
  );
}
