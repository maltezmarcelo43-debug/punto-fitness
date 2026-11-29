import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bot, Facebook, Instagram, Mail, MessageCircle, Music2, type LucideIcon } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { CHANNEL_LABELS, channelHref } from "@/lib/channels";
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
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 md:pt-12">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-extrabold md:text-4xl">Contacto y ayuda</h1>
        <p className="mt-2 text-muted-foreground">Escríbenos por cualquiera de nuestros canales.</p>
      </header>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.channels.map((c) => {
          const href = channelHref(c);
          const Icon = ICONS[c.key];
          const body = (
            <>
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{CHANNEL_LABELS[c.key]}</span>
                <span className="block truncate text-sm text-muted-foreground">{href ? c.value : "Pendiente de configurar"}</span>
              </span>
            </>
          );
          return (
            <li key={c.key}>
              {href ? (
                <a href={href} target={c.key === "email" ? undefined : "_blank"} rel="noopener noreferrer" className="pf-card flex min-h-20 items-center gap-3 rounded-xl border border-border bg-card p-4">
                  {body}
                </a>
              ) : (
                <div aria-disabled="true" className="flex min-h-20 items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 p-4 opacity-80">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="faq-title">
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

        <section aria-labelledby="bot-title" className="h-fit rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="bot-title" className="flex items-center gap-2 font-display text-lg font-bold"><Bot className="h-5 w-5 text-primary" aria-hidden="true" /> Asistente</h2>
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Próximamente</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Este espacio está reservado para un asistente que consulte el catálogo. Todavía no está conectado y no responde mensajes.</p>
          <div className="mt-4 flex gap-2">
            <label htmlFor="bot-input" className="sr-only">Mensaje al asistente (no disponible)</label>
            <input id="bot-input" disabled placeholder="No disponible todavía" className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm opacity-60" />
            <button type="button" disabled className="h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground opacity-40">Enviar</button>
          </div>
        </section>
      </div>
    </div>
  );
}
