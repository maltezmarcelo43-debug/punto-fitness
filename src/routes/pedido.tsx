import "@/cart-motion.css";
import { useEffect, useRef, useState } from "react";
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
import { WHATSAPP_ENABLED } from "@/lib/whatsapp-soon";
import { useResolvedCart } from "@/components/site/CartDrawer";
import { cn } from "@/lib/utils";
import { SavedAddressPicker } from "@/components/account/SavedAddressPicker";
import { addressToCustomer } from "@/lib/customer-addresses";
import { useQueryClient } from "@tanstack/react-query";
import { useLoyalty, placeMemberOrder } from "@/lib/loyalty-query";
import { checkoutPreview, maxRedeemable } from "@/lib/loyalty";
import { DiscountCodeBox, type AppliedCode } from "@/components/checkout/DiscountCodeBox";
import { useBundlePreview } from "@/components/checkout/useBundlePreview";
import { FreeShippingBar } from "@/components/site/FreeShippingBar";
import { FreeShippingNote } from "@/components/site/FreeShippingNote";
import { freeShippingProgress } from "@/lib/shipping";
import { PointsEstimate } from "@/components/loyalty/PointsEstimate";
import { rememberPlacedOrder } from "@/lib/order-history-store";
import { orderFromLines } from "@/lib/order-history";
import { pixelContents, trackPixel } from "@/lib/meta-pixel";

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
const EMPTY: CustomerInput = { name: "", phone: "", email: "", municipality: "", address: "", notes: "", contactMethod: WHATSAPP_ENABLED ? "whatsapp" : "llamada" };
const input = "h-12 w-full rounded-lg border bg-background px-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden";

function OrderPage() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { hydrated, clear } = useCart();
  const cart = useResolvedCart();
  const bundlePreview = useBundlePreview(cart.lines.filter((l) => l.available).map((l) => ({ variant_id: l.variantId, quantity: l.quantity })));
  const submit = useServerFn(placeOrder);
  const loyalty = useLoyalty();
  const queryClient = useQueryClient();
  const [redeem, setRedeem] = useState(0);
  const [appliedCode, setAppliedCode] = useState<AppliedCode | null>(null);
  // Form data lives only in memory; it is never written to browser storage.
  const [form, setForm] = useState<CustomerInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<{ code: string; subtotal: number; discount: number; pointsRedeemed: number; codeDiscount: number; discountCode: string; bundleDiscount: number; bundleNames: string; linked: boolean; carry: number; summary: string } | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [manualText, setManualText] = useState("");
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !hydrated || cart.count === 0) return;
    checkoutTracked.current = true;
    const lines = cart.lines.filter((l) => l.available);
    trackPixel("InitiateCheckout", pixelContents(lines, cart.subtotal));
  }, [hydrated, cart.count, cart.lines, cart.subtotal]);

  const whatsapp = data.channels.find((c) => c.key === "whatsapp");
  const canConfirm = data.backendOk && !cart.hasPreview && !cart.hasUnavailable && cart.count > 0;
  const blockReason = !data.backendOk
    ? "La tienda no está conectada a su base de datos en este momento, así que el pedido no puede registrarse. Puedes copiar el resumen y enviarlo por un canal de contacto."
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
      const items = cart.lines.filter((l) => l.available).map((l) => ({ variant_id: l.variantId, quantity: l.quantity }));
      const linked = loyalty.verified;
      const res = linked
        ? await placeMemberOrder(customer, items, Math.min(redeem, maxRedeemable(loyalty.data?.balance ?? 0, cart.subtotal)), appliedCode?.code ?? "")
        : await submit({ data: { customer, items, ...(appliedCode ? { code: appliedCode.code } : {}) } }).then((r) => (r.ok ? { ...r, discount: 0, pointsRedeemed: 0 } : r));
      if (res.ok) {
        const usedCode = appliedCode?.code ?? "";
        const summary = buildOrderSummary(cart.lines, res.subtotal, customer, res.code, res.discount, res.pointsRedeemed, res.codeDiscount, usedCode, res.bundleDiscount, res.bundleNames);
        setDone({ code: res.code, subtotal: res.subtotal, discount: res.discount, pointsRedeemed: res.pointsRedeemed, codeDiscount: res.codeDiscount, discountCode: usedCode, bundleDiscount: res.bundleDiscount, bundleNames: res.bundleNames, linked, carry: loyalty.data?.carry ?? 0, summary });
        setRedeem(0);
        setAppliedCode(null);
        if (loyalty.user) void queryClient.invalidateQueries({ queryKey: ["loyalty", loyalty.user.id] });
        const paidLines = cart.lines.filter((l) => l.available);
        trackPixel("Purchase", pixelContents(paidLines, res.subtotal - res.discount - res.codeDiscount - res.bundleDiscount), res.code);
        rememberPlacedOrder(orderFromLines(res.code, cart.lines, new Date()));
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
    const wa = WHATSAPP_ENABLED ? whatsappMessageHref(whatsapp, done.summary) : null;
    return (
      <div className="relative mx-auto max-w-xl px-4 pb-40 pt-12 text-center md:py-20">
        <div className="pf-confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}
        </div>
        <span className="pf-pop mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-success/15"><CheckCircle2 className="h-12 w-12 text-success" aria-hidden="true" /></span>
        <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">Pedido registrado</h1>
        <p className="mt-2 text-muted-foreground">Tu número de pedido es</p>
        <p className="mx-auto mt-2 w-fit rounded-full bg-primary-soft px-5 py-2 font-display text-2xl font-bold tracking-wider text-primary" data-testid="order-code">{done.code}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          Subtotal de productos: <span className="font-semibold text-foreground">{formatCordobas(done.subtotal)}</span>
          {done.discount > 0 && <>. Descuento con {done.pointsRedeemed} puntos reservados: <span className="font-semibold text-foreground">−{formatCordobas(done.discount)}</span></>}
          {done.bundleDiscount > 0 && <>. Combo{done.bundleNames ? ` ${done.bundleNames}` : ""}: <span className="font-semibold text-foreground">−{formatCordobas(done.bundleDiscount)}</span></>}
          {done.codeDiscount > 0 && <>. Código {done.discountCode}: <span className="font-semibold text-foreground">−{formatCordobas(done.codeDiscount)}</span></>}
          {(done.discount > 0 || done.codeDiscount > 0 || done.bundleDiscount > 0) && <>. A pagar en productos: <span className="font-semibold text-foreground">{formatCordobas(done.subtotal - done.discount - done.codeDiscount - done.bundleDiscount)}</span></>}. El envío y el pago se coordinan contigo por el medio que elegiste. Esta tienda no realiza cobros en línea.
        </p>
        <div className="mx-auto mt-5 max-w-md rounded-xl border border-border bg-card p-4 text-left" data-testid="order-points">
          {done.linked ? (
            <>
              <PointsEstimate paid={done.subtotal - done.discount - done.codeDiscount - done.bundleDiscount} carry={done.carry} />
              <p className="mt-2 text-xs text-muted-foreground">Pedido registrado no es venta cerrada: los puntos quedan pendientes en <Link to="/puntos" className="font-semibold text-primary hover:underline">Mis puntos</Link>{done.pointsRedeemed > 0 ? " y los puntos usados quedan reservados; si el pedido se cancela, vuelven a tu saldo" : ""}.</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Este pedido se registró como invitado, así que no acumula puntos y no se pueden acreditar después a ninguna cuenta. <Link to="/cuenta" className="font-semibold text-primary hover:underline">Crea tu cuenta</Link> e inicia sesión antes de tu próxima compra para empezar a acumular puntos y canjearlos por descuentos.</p>
          )}
        </div>
        <p className="mx-auto mt-5 max-w-md text-sm text-muted-foreground">Nuestro equipo se pondrá en contacto contigo para coordinar la entrega y el pago.{wa ? " Si tienes dudas o quieres avanzar más rápido, escríbenos por WhatsApp con tu código de pedido." : " Solo debes esperar nuestro mensaje."}</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Consultar sobre mi pedido por WhatsApp
            </a>
          )}
          <button type="button" onClick={() => void copy(done.summary)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-semibold hover:border-primary">
            <ClipboardCopy className="h-4 w-4" aria-hidden="true" /> {copyState === "copied" ? "Copiado" : "Copiar resumen"}
          </button>
          <Link to="/catalogo" className="inline-flex h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold hover:border-primary">Seguir comprando</Link>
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

  const maxPoints = maxRedeemable(loyalty.data?.balance ?? 0, cart.subtotal);
  const redeemNow = Math.min(redeem, maxPoints);
  const preview = checkoutPreview(cart.subtotal, redeemNow);
  const bundleOff = Math.min(bundlePreview.discount, preview.paid);
  const afterBundle = preview.paid - bundleOff;
  const codeOff = appliedCode ? Math.min(appliedCode.discount, afterBundle) : 0;
  const freeShipping = freeShippingProgress(cart.count).qualifies;

  const field = (k: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`f-${k}`} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input id={`f-${k}`} value={form[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined}
        className={cn(input, errors[k] ? "border-destructive" : "border-border")} {...props} />
      {errors[k] && <p id={`e-${k}`} className="mt-1 text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-52 pt-6 md:pt-12 lg:pb-0">
      <h1 className="text-2xl font-extrabold md:text-3xl">Revisar pedido</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sin cuenta y sin pago en línea. Registramos tu pedido y te contactamos para coordinar entrega y pago.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">1</span>Tus datos</h2>
          <SavedAddressPicker onSelect={address => { setForm(current => { const next = addressToCustomer(current, address); return !WHATSAPP_ENABLED && next.contactMethod === "whatsapp" ? { ...next, contactMethod: "llamada" } : next; }); setErrors({}); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Nombre completo", { autoComplete: "name", maxLength: 100 })}
            {field("phone", "Teléfono", { autoComplete: "tel", inputMode: "tel", placeholder: "8888 8888", maxLength: 16 })}
            {field("municipality", "Municipio", { autoComplete: "address-level2", maxLength: 80 })}
            {field("email", form.contactMethod === "correo" ? "Correo" : "Correo (opcional)", { type: "email", autoComplete: "email", maxLength: 255 })}
          </div>
          {field("address", "Dirección o punto de referencia", { autoComplete: "street-address", maxLength: 300 })}
          <fieldset>
            <legend className="mb-3 flex items-center gap-3 font-display text-lg font-bold"><span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">2</span>¿Cómo te contactamos?</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(CONTACT_METHOD_LABELS) as CustomerInput["contactMethod"][]).map((m) => (
                <label key={m} className={cn("flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                  form.contactMethod === m ? "border-primary bg-primary-soft" : "border-border text-muted-foreground")}>
                  <input type="radio" name="contactMethod" value={m} checked={form.contactMethod === m} disabled={!WHATSAPP_ENABLED && m === "whatsapp"} onChange={() => set("contactMethod", m)} className="accent-[var(--color-primary)]" />
                  {CONTACT_METHOD_LABELS[m]}
                  {!WHATSAPP_ENABLED && m === "whatsapp" && <span className="text-xs font-medium">(pronto)</span>}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="f-notes" className="mb-1.5 block text-sm font-semibold">Notas para tu pedido (opcional)</label>
            <textarea id="f-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} maxLength={500} rows={3}
              className="w-full rounded-lg border border-border bg-background p-3 text-sm focus:border-primary focus:outline-hidden" />
            {errors.notes && <p className="mt-1 text-xs text-destructive">{errors.notes}</p>}
          </div>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-3 font-display text-lg font-bold"><span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">3</span>Resumen y confirmación</h2>
          <FreeShippingBar units={cart.count} />
          <ul className="space-y-3">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="pf-item-in grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <span className="relative block h-12 w-12 rounded-lg bg-product-stage">
                  {l.image && <img src={l.image} alt="" className="h-full w-full rounded-lg object-contain p-0.5" loading="lazy" />}
                  <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">{l.quantity}</span>
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{l.variantLabel}</p>
                </div>
                {l.available && <span className="whitespace-nowrap font-semibold tabular-nums">{formatCordobas(l.lineTotal)}</span>}
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex items-baseline justify-between gap-3"><span className="text-muted-foreground">Subtotal</span><span className="whitespace-nowrap font-bold tabular-nums">{formatCordobas(cart.subtotal)}</span></div>
            <div className="flex items-baseline justify-between gap-3"><span className="text-muted-foreground">Envío</span><span className={freeShipping ? "text-right font-semibold text-success" : "text-right"}>{freeShipping ? <>Gratis · <FreeShippingNote /></> : "Por coordinar"}</span></div>
            {preview.discount > 0 && <div className="flex items-baseline justify-between gap-3"><span className="text-muted-foreground">Descuento con puntos</span><span className="shrink-0 whitespace-nowrap tabular-nums text-success">−{formatCordobas(preview.discount)}</span></div>}
            {bundleOff > 0 && <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 text-muted-foreground">Combo{bundlePreview.names.length ? ` ${bundlePreview.names.join(", ")}` : ""}</span><span className="shrink-0 whitespace-nowrap tabular-nums text-success">−{formatCordobas(bundleOff)}</span></div>}
            {codeOff > 0 && <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 text-muted-foreground">Código {appliedCode?.code}</span><span className="shrink-0 whitespace-nowrap tabular-nums text-success">−{formatCordobas(codeOff)}</span></div>}
            <div className="flex items-baseline justify-between gap-3 pt-1 text-base font-bold"><span className="min-w-0">Productos a pagar</span><span key={afterBundle - codeOff} className="pf-bump whitespace-nowrap tabular-nums">{formatCordobas(afterBundle - codeOff)}</span></div>
          </div>
          <PointsPanel loyalty={loyalty} max={maxPoints} redeem={redeemNow} onRedeem={setRedeem} />
          <DiscountCodeBox base={afterBundle} applied={appliedCode} onChange={setAppliedCode} disabled={status === "sending"} />
          <PointsEstimate paid={afterBundle - codeOff} carry={loyalty.data?.carry} />

          {blockReason && (
            <div role="note" className="flex gap-2 rounded-lg border border-primary/30 bg-primary-soft p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p>{blockReason}</p>
            </div>
          )}
          {status === "error" && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{serverError}</p>}

          <div className="pf-bar-up fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] z-30 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md lg:static lg:block lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
            <p className="shrink-0 whitespace-nowrap font-display text-lg font-extrabold tabular-nums lg:hidden" aria-hidden="true">{formatCordobas(afterBundle - codeOff)}</p>
            <button type="submit" disabled={!canConfirm || status === "sending"}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 lg:w-full">
              {status === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {status === "sending" ? "Registrando…" : "Confirmar pedido"}
            </button>
          </div>
          <button type="button" onClick={onCopySummary} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold hover:border-primary">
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

function PointsPanel({ loyalty, max, redeem, onRedeem }: { loyalty: ReturnType<typeof useLoyalty>; max: number; redeem: number; onRedeem: (n: number) => void }) {
  if (!loyalty.user) {
    return <p className="rounded-lg border border-border p-3 text-xs text-muted-foreground"><Link to="/cuenta" className="font-semibold text-primary hover:underline">Inicia sesión</Link> antes de confirmar para acumular y usar puntos. También puedes comprar como invitado.</p>;
  }
  if (!loyalty.verified) return <p className="rounded-lg border border-border p-3 text-xs text-muted-foreground">Confirma tu correo para acumular y usar puntos en tus pedidos.</p>;
  if (loyalty.isLoading) return <p className="text-xs text-muted-foreground">Cargando tus puntos…</p>;
  if (loyalty.isError || !loyalty.data) return <p className="text-xs text-destructive">No pudimos cargar tus puntos. El pedido igual queda vinculado a tu cuenta.</p>;
  return (
    <div className="space-y-2 rounded-lg border border-border p-3" data-testid="redeem-panel">
      <p className="text-xs text-muted-foreground">Disponibles: <strong className="text-foreground">{loyalty.data.balance} puntos</strong> (1 punto = C$ 5)</p>
      {max > 0 ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <div>
            <label htmlFor="f-redeem" className="mb-1 block text-xs font-semibold">Puntos a usar (máx. {max})</label>
            <input id="f-redeem" type="number" min={0} max={max} step={1} inputMode="numeric" value={redeem}
              onChange={(e) => onRedeem(Math.max(0, Math.min(max, Math.floor(Number(e.target.value) || 0))))}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-hidden" />
          </div>
          <button type="button" onClick={() => onRedeem(redeem === max ? 0 : max)} className="h-11 rounded-lg border border-border px-3 text-xs font-semibold hover:border-primary">{redeem === max ? "No usar" : "Usar máximo"}</button>
        </div>
      ) : <p className="text-xs text-muted-foreground">Aún no tienes puntos para canjear.</p>}
      <p className="text-xs text-muted-foreground">Los puntos se reservan al confirmar y se descuentan definitivamente al cerrar la venta.</p>
    </div>
  );
}
