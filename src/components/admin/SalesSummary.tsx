import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCordobas } from "@/lib/format";
import { summarizeSales, type SaleOrder } from "@/lib/sales-summary";

const LIMIT = 500;

/** Sales figures for the owner. Only orders closed by the admin and not cancelled count as sales. */
export function SalesSummary() {
  const query = useQuery({
    queryKey: ["admin", "summary", "sales"],
    queryFn: async () => {
      const base = "closed_at,cancelled_at,subtotal,points_discount,phone,customer_name,order_items(product_name,variant_label,quantity,line_total)";
      const fetchClosed = (cols: string) =>
        supabase.from("orders").select(cols).not("closed_at", "is", null).is("cancelled_at", null).order("closed_at", { ascending: false }).limit(LIMIT);
      const [withDiscounts, pending] = await Promise.all([
        fetchClosed(`${base},code_discount,bundle_discount`),
        supabase.from("orders").select("id", { count: "exact", head: true }).is("closed_at", null).is("cancelled_at", null),
      ]);
      // Before the discount migrations exist those columns are missing: fall back to the basic query.
      const closed = withDiscounts.error ? await fetchClosed(base) : withDiscounts;
      if (closed.error) throw closed.error;
      if (pending.error) throw pending.error;
      return { orders: (closed.data ?? []) as unknown as SaleOrder[], pending: pending.count ?? 0 };
    },
  });

  if (query.isPending) return <p className="text-sm text-muted-foreground">Cargando ventas…</p>;
  if (query.error) return <p role="alert" className="text-sm text-destructive">{query.error.message}</p>;

  const summary = summarizeSales(query.data.orders, new Date());
  const change = summary.revenueChange;
  const truncated = query.data.orders.length >= LIMIT;

  return (
    <section className="border-t border-border pt-6" aria-labelledby="sales-title">
      <h3 id="sales-title" className="font-display text-lg font-bold">Ventas del mes</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Solo cuentan los pedidos cerrados como venta y no cancelados. Los puntos, códigos y combos se restan.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Vendido este mes" value={formatCordobas(summary.monthRevenue)} hint={change === null ? "Sin mes anterior para comparar" : `${change >= 0 ? "+" : ""}${change}% vs. mes anterior`} />
        <Metric label="Pedidos cerrados" value={String(summary.monthOrders)} hint={`Mes anterior: ${summary.previousOrders}`} />
        <Metric label="Promedio por pedido" value={formatCordobas(summary.monthAverage)} />
        <Metric label="Pendientes de cerrar" value={String(query.data.pending)} hint="Nuevos o en proceso" />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold">Más vendidos ({summary.windowDays} días)</h4>
          {summary.topProducts.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Aún no hay ventas cerradas.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border text-sm">
              {summary.topProducts.map((p) => (
                <li key={`${p.name}|${p.label}`} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0">
                    {p.name}
                    {p.label && <span className="text-muted-foreground"> · {p.label}</span>}
                  </span>
                  <span className="shrink-0 text-muted-foreground">{p.units} uds · {formatCordobas(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h4 className="text-sm font-semibold">Mejores clientes</h4>
          {summary.topCustomers.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Aún no hay ventas cerradas.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border text-sm">
              {summary.topCustomers.map((c) => (
                <li key={c.phone || c.name} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0">{c.name}</span>
                  <span className="shrink-0 text-muted-foreground">{c.orders} {c.orders === 1 ? "pedido" : "pedidos"} · {formatCordobas(c.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {truncated && <p className="mt-3 text-xs text-muted-foreground">Se muestran los últimos {LIMIT} pedidos cerrados.</p>}
    </section>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
