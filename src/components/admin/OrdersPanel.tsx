import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCordobas } from "@/lib/format";
import { CONTACT_METHOD_LABELS } from "@/lib/order-schema";
import { Panel } from "./ui";
import { reportError, useAdminSaved } from "./hooks";

const STATUSES = ["nuevo", "contactado", "confirmado", "entregado"] as const;

export function OrdersPanel() {
  const saved = useAdminSaved();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });
  return (
    <Panel title="Pedidos">
      {isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p> : !data?.length ? <p className="text-sm text-muted-foreground">Aún no hay pedidos.</p> : (
        <ul className="space-y-3">
          {data.map((o) => (
            <li key={o.id} className="rounded-lg border border-border p-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 text-sm">
                  <p className="font-display font-bold text-primary">{o.code}</p>
                  <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("es-NI")}</p>
                  <p className="mt-2 font-semibold">{o.customer_name} · {o.phone}{o.email ? ` · ${o.email}` : ""}</p>
                  <p className="text-muted-foreground">{o.municipality} — {o.address}</p>
                  <p className="text-muted-foreground">Cuenta: {o.user_id ? "vinculada" : "invitado"}{o.points_redeemed ? ` · ${o.points_redeemed} pts usados (−${formatCordobas(Number(o.points_discount))})` : ""}{o.closed_at ? ` · venta cerrada, ${o.points_earned ?? 0} pts acreditados` : ""}</p>
                  {(o as unknown as { discount_code?: string | null }).discount_code && <p className="font-semibold text-success">Código {(o as unknown as { discount_code: string }).discount_code}: −{formatCordobas(Number((o as unknown as { code_discount?: number }).code_discount ?? 0))} (cobrar menos en productos)</p>}
                  {Number((o as unknown as { bundle_discount?: number }).bundle_discount ?? 0) > 0 && <p className="font-semibold text-success">Combo {(o as unknown as { bundle_names?: string }).bundle_names}: −{formatCordobas(Number((o as unknown as { bundle_discount: number }).bundle_discount))} (cobrar menos en productos)</p>}
                  <p className="text-muted-foreground">Contacto: {CONTACT_METHOD_LABELS[o.contact_method as keyof typeof CONTACT_METHOD_LABELS] ?? o.contact_method}</p>
                  {o.notes && <p className="text-muted-foreground">Notas: {o.notes}</p>}
                </div>
                <div>
                  <label htmlFor={`st-${o.id}`} className="sr-only">Estado</label>
                  <select id={`st-${o.id}`} value={o.status} className="h-11 rounded-lg border border-border bg-background px-3 text-sm"
                    onChange={async (e) => {
                      const { error } = await supabase.from("orders").update({ status: e.target.value }).eq("id", o.id);
                      if (!reportError(error)) saved([["admin", "orders"]], "Estado actualizado");
                    }}>
                    {(o.closed_at || o.cancelled_at ? [o.status] : STATUSES).map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {!o.closed_at && !o.cancelled_at && (
                    <div className="mt-2 flex flex-col gap-2">
                      <button type="button" className="h-10 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground" onClick={async () => {
                        if (!window.confirm(`¿Verificaste el pago de ${o.code}? Cerrar la venta acredita los puntos y no se puede deshacer.`)) return;
                        const { error } = await supabase.rpc("admin_close_sale", { _order_id: o.id });
                        if (!reportError(error)) saved([["admin", "orders"]], "Venta cerrada");
                      }}>Cerrar venta y acreditar puntos</button>
                      <button type="button" className="h-10 rounded-lg border border-border px-3 text-xs font-semibold" onClick={async () => {
                        if (!window.confirm(`¿Cancelar ${o.code}? Los puntos reservados vuelven al cliente.`)) return;
                        const { error } = await supabase.rpc("admin_cancel_order", { _order_id: o.id });
                        if (!reportError(error)) saved([["admin", "orders"]], "Pedido cancelado");
                      }}>Cancelar pedido</button>
                      {!o.user_id && <button type="button" className="h-10 rounded-lg border border-border px-3 text-xs font-semibold" onClick={async () => {
                        const email = window.prompt("Correo de la cuenta verificada (tras confirmar identidad por WhatsApp):");
                        if (!email) return;
                        const { error } = await supabase.rpc("admin_link_order_account", { _order_id: o.id, _email: email });
                        if (!reportError(error)) saved([["admin", "orders"]], "Pedido vinculado");
                      }}>Vincular a cuenta</button>}
                    </div>
                  )}
                </div>
              </div>
              <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
                {o.order_items.map((it) => (
                  <li key={it.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{it.quantity} × {it.product_name} ({it.variant_label})</span><span className="tabular-nums">{formatCordobas(Number(it.line_total))}</span></li>
                ))}
                <li className="flex justify-between pt-1 font-bold"><span>Subtotal · envío por coordinar</span><span className="tabular-nums">{formatCordobas(Number(o.subtotal))}</span></li>
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
