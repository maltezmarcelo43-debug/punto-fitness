import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ClipboardCopy, Info, Loader2, MessageCircle } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { useCart } from "@/lib/cart";
import { formatCordobas } from "@/lib/format";
import { customerSchema, CONTACT_METHOD_LABELS, type CustomerInput } from "@/lib/order-schema";
import { placeOrder } from "@/lib/storefront.functions";
import { buildOrderSummary } from "@/lib/order-summary";
import { whatsappMessageHref } from "@/lib/channels";
import { useResolvedCart } from "@/components/site/CartDrawer";
import { PreviewBadge } from "@/components/site/PreviewNotice";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pedido")({
  head: () => ({
    meta: [
      { title: "Revisar pedido · Punto Fitness" },
      { name: "description", content: "Revisa tu pedido y envía tus datos de contacto para coordinar la entrega." },
      { property: "og:title", content: "Revisar pedido · Punto Fitness" },
      { property: "og:description", content: "Revisa tu pedido y coordina la entrega." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: OrderPage,
});

type Field = keyof CustomerInput;
const EMPTY: CustomerInput = { name: "", phone: "", email: "", municipality: "", address: "", notes: "", contactMethod: "whatsapp" };
const input = "h-12 w-full rounded-lg border bg-background px-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden";

function OrderPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { hydrated, clear } = useCart();
  const cart = useResolvedCart();
  const submit = useServerFn(placeOrder);
  // Form data lives only in memory; it is never written to browser storage.
  const [form, setForm] = useState<CustomerInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<{ code: string; subtotal: number; summary: string } | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [manualText, setManualText] = useState("");

  const whatsapp = data.channels.find((c) => c.key === "whatsapp");
  const canConfirm = data.backendOk && !cart.hasPreview && !cart.hasUnavailable && cart.count > 0;
  const blockReason = !data.backendOk
    ? "La tienda no está conectada a su base de datos en este momento, así que el pedido no puede registrarse. Puedes copiar el resumen y enviarlo por un canal de contacto."
    : cart.hasPreview
      ? "Tu carrito tiene productos de vista previa (demostración). No pueden registrarse como pedido real hasta que se publique el catálogo verificado. Puedes copiar el resumen."
      : cart.hasUnavailable
        ? "Quita del carrito los productos que ya no están disponibles para continuar."
        : "";

  const set = (k: Field, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (): CustomerInput | null => {
    const r = customerSchema.safeParse(form);
    if (r.success) { setErrors({}); return r.data; }
    const next: Partial<Record<Field, string>> = {};
    for (const issue of r.error.issues) {
      const k = issue.path[0] as Field | undefined;
      if (k && !next[k]) next[k] = issue.message;
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return null;
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setManualText(text);
      setCopyState("manual");
    }
  };

  const onCopySummary = () => {
    const customer = validate();
    if (!customer) return;
    void copy(buildOrderSummary(cart.lines, cart.subtotal, customer));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    const customer = validate();
    if (!customer) return;
    setStatus("sending");
    setServerError("");
    try {
      const res = await submit({
        data: { customer, items: cart.lines.filter((l) => l.available).map((l) => ({ variant_id: l.variantId, quantity: l.quantity })) },
      });
      if (res.ok) {
        const summary = buildOrderSummary(cart.lines, res.subtotal, customer, res.code);
        setDone({ code: res.code, subtotal: res.subtotal, summary });
        setForm(EMPTY);
        clear();
        setStatus("idle");
        window.scrollTo({ top: 0 });
      } else {
        setServerError(res.error);
        setStatus("error");
      }
    } catch {
      setServerError("No pudimos comunicarnos con la tienda. El pedido no se registró; inténtalo de nuevo.");
      setStatus("error");
    }
  };

  if (done) {
    const wa = whatsappMessageHref(whatsapp, done.summary);
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center md:py-20">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">Pedido registrado</h1>
        <p className="mt-2 text-muted-foreground">Tu número de pedido es</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-wider text-primary" data-testid="order-code">{done.code}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          Total de productos: <span className="font-semibold text-foreground">{formatCordobas(done.subtotal)}</span>. El envío y el pago se coordinan contigo por el medio que elegiste. Esta tienda no realiza cobros en línea.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar resumen por WhatsApp
            </a>
          )}
          <button type="button" onClick={() => void copy(done.summary)} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border px-5 text-sm font-semibold hover:border-primary">
            <ClipboardCopy className="h-4 w-4" aria-hidden="true" /> {copyState === "copied" ? "Copiado" : "Copiar resumen"}
          </button>
          <Link to="/catalogo" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-5 text-sm font-semibold hover:border-primary">Seguir viendo</Link>
        </div>
        {copyState === "manual" && <ManualCopy text={manualText} />}
      </div>
    );
  }

  if (!hydrated) return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">Cargando pedido…</div>;

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Revisar pedido</h1>
        <p className="mt-3 text-muted-foreground">Tu carrito está vacío. Agrega productos para armar tu pedido.</p>
        <Link to="/catalogo" className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">Ver catálogo</Link>
      </div>
    );
  }

  const field = (k: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`f-${k}`} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input id={`f-${k}`} value={form[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined}
        className={cn(input, errors[k] ? "border-destructive" : "border-border")} {...props} />
      {errors[k] && <p id={`e-${k}`} className="mt-1 text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-3xl">Revisar pedido</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sin cuenta y sin pago en línea. Registramos tu pedido y te contactamos para coordinar entrega y pago.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5 rounded-xl border border-border bg-card p-5 md:p-6">
          <h2 className="font-display text-lg font-bold">Tus datos</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Nombre completo", { autoComplete: "name", maxLength: 100 })}
            {field("phone", "Teléfono", { autoComplete: "tel", inputMode: "tel", placeholder: "8888 8888", maxLength: 16 })}
            {field("municipality", "Municipio", { autoComplete: "address-level2", maxLength: 80 })}
            {field("email", form.contactMethod === "correo" ? "Correo" : "Correo (opcional)", { type: "email", autoComplete: "email", maxLength: 255 })}
          </div>
          {field("address", "Dirección o punto de referencia", { autoComplete: "street-address", maxLength: 300 })}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">¿Cómo prefieres que te contactemos?</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(CONTACT_METHOD_LABELS) as CustomerInput["contactMethod"][]).map((m) => (
                <label key={m} className={cn("flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  form.contactMethod === m ? "border-primary bg-primary-soft" : "border-border text-muted-foreground")}>
                  <input type="radio" name="contactMethod" value={m} checked={form.contactMethod === m} onChange={() => set("contactMethod", m)} className="accent-[var(--color-primary)]" />
                  {CONTACT_METHOD_LABELS[m]}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="f-notes" className="mb-1.5 block text-sm font-semibold">Notas (opcional)</label>
            <textarea id="f-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} maxLength={500} rows={3}
              className="w-full rounded-lg border border-border bg-background p-3 text-sm focus:border-primary focus:outline-hidden" />
            {errors.notes && <p className="mt-1 text-xs text-destructive">{errors.notes}</p>}
          </div>
        </div>

        <aside className="h-fit space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold">Resumen</h2>
          <ul className="space-y-3">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.quantity} × {l.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{l.variantLabel}</p>
                  {l.preview && <PreviewBadge className="mt-1" />}
                  {!l.available && <p className="text-xs text-destructive">No disponible</p>}
                </div>
                <span className="tabular-nums">{formatCordobas(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-bold tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Envío</span><span>Por coordinar</span></div>
            <div className="flex justify-between pt-1 text-base font-bold"><span>Total estimado</span><span className="tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
          </div>

          {blockReason && (
            <div role="note" className="flex gap-2 rounded-lg border border-primary/30 bg-primary-soft p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p>{blockReason}</p>
            </div>
          )}
          {status === "error" && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{serverError}</p>}

          <button type="submit" disabled={!canConfirm || status === "sending"}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
            {status === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {status === "sending" ? "Registrando…" : "Confirmar pedido"}
          </button>
          <button type="button" onClick={onCopySummary} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border text-sm font-semibold hover:border-primary">
            <ClipboardCopy className="h-4 w-4" aria-hidden="true" /> {copyState === "copied" ? "Resumen copiado" : "Copiar resumen"}
          </button>
          {copyState === "manual" && <ManualCopy text={manualText} />}
          <p className="text-xs text-muted-foreground">Al confirmar, los precios se verifican en la tienda. No se realiza ningún cobro.</p>
        </aside>
      </form>
    </div>
  );
}

function ManualCopy({ text }: { text: string }) {
  return (
    <div className="mt-3 text-left">
      <label htmlFor="manual-copy" className="mb-1 block text-xs text-muted-foreground">No se pudo copiar automáticamente. Selecciona y copia el texto:</label>
      <textarea id="manual-copy" readOnly value={text} rows={8} className="w-full rounded-lg border border-border bg-background p-3 text-xs" onFocus={(e) => e.currentTarget.select()} />
    </div>
  );
}
