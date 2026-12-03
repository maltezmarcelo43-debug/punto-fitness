import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Facebook, Instagram, Mail, MessageCircle, Music2, type LucideIcon } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { CHANNEL_LABELS, channelHref } from "@/lib/channels";
import { channelDisplayValue } from "@/lib/whatsapp-soon";
import type { ChannelKey } from "@/lib/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/contacto")({
  head: () => ({
    meta: [
      { title: "Contacto y ayuda · Punto Fitness" },
      { name: "description", content: "Canales de contacto y preguntas frecuentes de Punto Fitness." },
      { property: "og:title", content: "Contacto y ayuda · Punto Fitness" },
      { property: "og:description", content: "Canales de contacto y preguntas frecuentes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: Contact,
});

const ICONS: Record<ChannelKey, LucideIcon> = { whatsapp: MessageCircle, instagram: Instagram, facebook: Facebook, tiktok: Music2, email: Mail };

const FAQ = [
  { q: "¿Cómo hago un pedido?", a: "Agrega productos al carrito, abre «Revisar pedido», completa tus datos y confirma. Recibirás un número de pedido y te contactaremos por el medio que elijas." },
  { q: "¿Necesito crear una cuenta?", a: "No. Puedes armar el carrito y enviar tu pedido sin registrarte." },
  { q: "¿Cuánto cuesta el envío?", a: "Aún no hay tarifas publicadas. El envío se coordina contigo después de recibir el pedido." },
  { q: "¿Cómo se paga?", a: "La forma de pago se acuerda al contactarte. Esta tienda no realiza cobros en línea." },
];

function Contact() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const contacts = data.channels.flatMap((channel) => {
    const href = channelHref(channel);
    return href ? [{ channel, href }] : [];
  });
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-extrabold md:text-4xl">Contacto y ayuda</h1>
        {contacts.length > 0 && <p className="mt-2 text-muted-foreground">Escríbenos por nuestros canales.</p>}
      </header>

      {contacts.length > 0 ? <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {contacts.map(({ channel: c, href }) => {
          const Icon = ICONS[c.key];
          const body = (
            <>
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{CHANNEL_LABELS[c.key]}</span>
                <span className="block truncate text-sm text-muted-foreground">{channelDisplayValue(c)}</span>
              </span>
            </>
          );
          return (
            <li key={c.key} className="min-w-0">
                <a href={href} target={c.key === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="pf-card flex min-h-20 items-center gap-3 rounded-lg border border-border bg-card p-4">
                  {body}
                </a>
            </li>
          );
        })}
      </ul> : <p className="mt-6 text-sm text-muted-foreground">No hay canales de contacto publicados.</p>}

        <section aria-labelledby="faq-title" className="mt-8 max-w-3xl">
          <h2 id="faq-title" className="text-xl font-bold">Preguntas frecuentes</h2>
          <Accordion type="single" collapsible className="mt-4">
            {FAQ.map((f, i) => (
              <AccordionItem key={i} value={`f${i}`} className="border-border">
                <AccordionTrigger className="min-h-12 text-left font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

    </div>
  );
}
