import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ClipboardCopy, ClipboardList, MessageCircle, Repeat, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { whatsappMessageHref } from "@/lib/channels";
import { useLoyalty } from "@/lib/loyalty-query";
import { useOrderHistory } from "@/lib/order-history-store";
import { orderTitle, type RememberedOrder } from "@/lib/order-history";
import { useReorder } from "@/components/account/Reorder";
import { CLAIM_TYPES, MAX_DETAIL, buildClaimMessage, buildStatusMessage, claimError, normalizeCode, type ClaimType } from "@/lib/claims";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/mis-pedidos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({ meta: [{ title: "Mis pedidos y reclamos · Punto Fitness" }, { name: "robots", content: "noindex" }] }),
  component: MyOrdersPage,
});

const STEPS = [
  { key: "nuevo", label: "Recibido" },
  { key: "contactado", label: "Contactado" },
  { key: "confirmado", label: "Confirmado" },
  { key: "entregado", label: "Entregado" },
] as const;

type Entry = { code: string; date: string; title?: string; units?: number; status?: string; order?: RememberedOrder };
const inputCls = "h-12 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-hidden";

function Stepper({ status }: { status: string }) {
  const current = Math.max(0, STEPS.findIndex((s) => s.key === status));
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1" aria-label="Estado del pedido">
      {STEPS.map((s, i) => (
        <li key={s.key} className="flex flex-col items-center gap-1 text-center" aria-current={i === current ? "step" : undefined}>
          <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold", i <= current ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>
            {i < current ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
          </span>
          <span className={cn("text-[11px] leading-tight", i <= current ? "font-semibold text-foreground" : "text-muted-foreground")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

function MyOrdersPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { history, hydrated } = useOrderHistory();
  const loyalty = useLoyalty();
  const reorder = useReorder();
  const whatsapp = data.channels.find((c) => c.key === "whatsapp");

  const map = new Map<string, Entry>();
  for (const o of history.orders) {
    map.set(o.code, { code: o.code, date: o.placedAt, title: orderTitle(o), units: o.items.reduce((s, i) => s + i.quantity, 0), order: o });
  }
  for (const p of loyalty.data?.pending ?? []) {
    map.set(p.code, { ...map.get(p.code), code: p.code, date: p.created_at, status: p.status });
  }
  const entries = [...map.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const [lookup, setLookup] = useState("");
  const [sel, setSel] = useState("");
  const [manual, setManual] = useState("");
  const [type, setType] = useState<ClaimType | "">("");
  const [detail, setDetail] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  const claimCode = sel === "__other" ? manual : sel;
  const claimMessage = type ? buildClaimMessage({ type, code: claimCode, detail, name }) : "";
  const claimHref = claimMessage ? whatsappMessageHref(whatsapp, claimMessage) : null;
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success("Mensaje copiado"); } catch { toast.error("No se pudo copiar. Selecciona el texto y cópialo."); }
  };
  const validate = () => { const e = claimError(type, detail); setErr(e ?? ""); return !e; };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 md:pt-12">
      <h1 className="flex items-center gap-3 text-2xl font-extrabold md:text-4xl"><ClipboardList className="h-8 w-8 text-primary" aria-hidden="true" />Mis pedidos y reclamos</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sigue tus pedidos, pregúntanos por su estado o cuéntanos si algo salió mal. Te respondemos por WhatsApp.</p>

      <section className="mt-8" aria-labelledby="track-title">
        <h2 id="track-title" className="text-lg font-bold">Seguimiento de pedidos</h2>
        {!hydrated ? <p className="mt-3 text-sm text-muted-foreground">Cargando…</p> : entries.length === 0 ? (
          <p className="mt-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">Aún no hay pedidos en este dispositivo. Si compraste desde otro dispositivo, escribe tu código abajo. <Link to="/catalogo" className="font-semibold text-primary hover:underline">Ver catálogo</Link></p>
        ) : (
          <ul className="mt-3 space-y-3">
            {entries.map((e) => {
              const href = whatsappMessageHref(whatsapp, buildStatusMessage(e.code));
              return (
                <li key={e.code} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-display text-lg font-bold tracking-wide text-primary">{e.code}</p>
                    <p className="text-xs text-muted-foreground">{new Date(e.date).toLocaleDateString("es-NI")}</p>
                  </div>
                  {e.title && <p className="mt-1 text-sm font-semibold">{e.title}{e.units ? <span className="font-normal text-muted-foreground"> · {e.units} {e.units === 1 ? "unidad" : "unidades"}</span> : null}</p>}
                  {e.status ? <Stepper status={e.status} /> : <p className="mt-2 text-xs text-muted-foreground">Pedido registrado. Te contactaremos para coordinar la entrega y el pago. Para saber en qué va, pregúntanos.</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {href && <Button asChild size="sm"><a href={href} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> Preguntar estado</a></Button>}
                    {e.order && <Button type="button" size="sm" variant="outline" onClick={() => reorder(e.order!)}><Repeat aria-hidden="true" /> Repetir pedido</Button>}
                    <Button type="button" size="sm" variant="ghost" onClick={() => { setSel(e.code); document.getElementById("claim-title")?.scrollIntoView({ behavior: "smooth" }); }}><TriangleAlert aria-hidden="true" /> Hacer un reclamo</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {!loyalty.user && <p className="mt-3 text-xs text-muted-foreground"><Link to="/cuenta" className="font-semibold text-primary hover:underline">Inicia sesión</Link> y compra con tu cuenta para ver aquí el avance real de tus pedidos.</p>}

        <div className="mt-5 rounded-xl border border-border p-4">
          <label htmlFor="lookup" className="mb-1.5 block text-sm font-semibold">¿Compraste desde otro dispositivo? Escribe tu código de pedido</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="lookup" value={lookup} onChange={(e) => setLookup(e.target.value)} maxLength={40} placeholder="Ej.: PF-1234" className={inputCls} />
            {whatsappMessageHref(whatsapp, buildStatusMessage(lookup)) ? (
              <Button asChild className="h-12 sm:shrink-0"><a href={whatsappMessageHref(whatsapp, buildStatusMessage(lookup)) ?? "#"} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> Preguntar estado</a></Button>
            ) : <Button type="button" variant="outline" className="h-12 sm:shrink-0" onClick={() => void copy(buildStatusMessage(lookup))}><ClipboardCopy aria-hidden="true" /> Copiar mensaje</Button>}
          </div>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="claim-title">
        <h2 id="claim-title" className="scroll-mt-24 text-lg font-bold">Reclamos y consultas</h2>
        <p className="mt-1 text-sm text-muted-foreground">Elige el motivo y cuéntanos qué pasó. Se arma el mensaje y lo envías por WhatsApp; no se guarda en la tienda.</p>
        <form className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <div>
            <label htmlFor="claim-order" className="mb-1.5 block text-sm font-semibold">Pedido</label>
            <select id="claim-order" value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls}>
              <option value="">Sin indicar</option>
              {entries.map((e) => <option key={e.code} value={e.code}>{e.code}{e.title ? ` · ${e.title}` : ""}</option>)}
              <option value="__other">Otro pedido (escribir código)</option>
            </select>
            {sel === "__other" && <input aria-label="Código del pedido" value={manual} onChange={(e) => setManual(normalizeCode(e.target.value))} maxLength={40} placeholder="Código del pedido" className={`${inputCls} mt-2`} />}
          </div>
          <div>
            <label htmlFor="claim-type" className="mb-1.5 block text-sm font-semibold">Motivo</label>
            <select id="claim-type" value={type} onChange={(e) => setType(e.target.value as ClaimType | "")} className={inputCls}>
              <option value="">Elegir motivo</option>
              {CLAIM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="claim-detail" className="mb-1.5 block text-sm font-semibold">¿Qué pasó?</label>
            <textarea id="claim-detail" rows={4} maxLength={MAX_DETAIL} value={detail} onChange={(e) => setDetail(e.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm focus:border-primary focus:outline-hidden" />
            <p className="mt-1 text-right text-xs text-muted-foreground">{detail.length}/{MAX_DETAIL}</p>
          </div>
          <div>
            <label htmlFor="claim-name" className="mb-1.5 block text-sm font-semibold">Tu nombre (opcional)</label>
            <input id="claim-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" className={inputCls} />
          </div>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <div className="flex flex-col gap-2 sm:flex-row">
            {claimHref ? (
              <Button asChild className="h-12" onClick={(e) => { if (!validate()) e.preventDefault(); }}><a href={claimHref} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> Enviar por WhatsApp</a></Button>
            ) : (
              <Button type="button" className="h-12" onClick={() => { if (validate()) void copy(claimMessage); }}><ClipboardCopy aria-hidden="true" /> Copiar mensaje</Button>
            )}
            {claimHref && <Button type="button" variant="outline" className="h-12" onClick={() => { if (validate()) void copy(claimMessage); }}><ClipboardCopy aria-hidden="true" /> Copiar mensaje</Button>}
          </div>
          {!claimHref && <p className="text-xs text-muted-foreground">Aún no hay WhatsApp configurado en la tienda. Copia el mensaje y envíalo por otro medio de <Link to="/contacto" className="font-semibold text-primary hover:underline">contacto</Link>.</p>}
        </form>
      </section>
    </div>
  );
}
