export type SaleItem = { product_name: string; variant_label: string; quantity: number; line_total: number };
export type SaleOrder = {
  closed_at: string | null;
  cancelled_at: string | null;
  subtotal: number;
  points_discount: number;
  code_discount?: number | null;
  bundle_discount?: number | null;
  phone: string;
  customer_name: string;
  order_items: SaleItem[] | null;
};

export type TopProduct = { name: string; label: string; units: number; revenue: number };
export type TopCustomer = { name: string; phone: string; orders: number; total: number };
export type SalesSummary = {
  monthRevenue: number;
  monthOrders: number;
  monthAverage: number;
  previousRevenue: number;
  previousOrders: number;
  revenueChange: number | null;
  topProducts: TopProduct[];
  topCustomers: TopCustomer[];
  windowDays: number;
};

export const WINDOW_DAYS = 90;

/** Only verified sales count: closed by the admin and not cancelled. Money is what the customer pays for products. */
export function isCountedSale(o: SaleOrder): boolean {
  return !!o.closed_at && !o.cancelled_at;
}

export function paidAmount(o: SaleOrder): number {
  return Math.max(0, Number(o.subtotal) - Number(o.points_discount || 0) - Number(o.code_discount || 0) - Number(o.bundle_discount || 0));
}

const monthKey = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const digits = (s: string) => s.replace(/\D/g, "");
const round2 = (n: number) => Math.round(n * 100) / 100;

export function changePercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function summarizeSales(orders: SaleOrder[], now: Date, limit = 5): SalesSummary {
  const sales = orders.filter(isCountedSale);
  const current = monthKey(now);
  let monthRevenue = 0;
  let monthOrders = 0;
  let previousRevenue = 0;
  let previousOrders = 0;
  const since = now.getTime() - WINDOW_DAYS * 86_400_000;
  const products = new Map<string, TopProduct>();
  const customers = new Map<string, TopCustomer>();

  for (const o of sales) {
    const closed = new Date(o.closed_at as string);
    if (Number.isNaN(closed.getTime())) continue;
    const paid = paidAmount(o);
    const key = monthKey(closed);
    if (key === current) {
      monthRevenue += paid;
      monthOrders += 1;
    } else if (key === current - 1) {
      previousRevenue += paid;
      previousOrders += 1;
    }
    if (closed.getTime() < since) continue;
    for (const item of o.order_items ?? []) {
      const id = `${item.product_name}\u0000${item.variant_label}`;
      const row = products.get(id) ?? { name: item.product_name, label: item.variant_label, units: 0, revenue: 0 };
      row.units += Number(item.quantity);
      row.revenue += Number(item.line_total);
      products.set(id, row);
    }
    const phone = digits(o.phone);
    if (phone) {
      const row = customers.get(phone) ?? { name: o.customer_name, phone, orders: 0, total: 0 };
      row.orders += 1;
      row.total += paid;
      customers.set(phone, row);
    }
  }

  const topProducts = [...products.values()]
    .map((p) => ({ ...p, revenue: round2(p.revenue) }))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, limit);
  const topCustomers = [...customers.values()]
    .map((c) => ({ ...c, total: round2(c.total) }))
    .sort((a, b) => b.orders - a.orders || b.total - a.total)
    .slice(0, limit);

  return {
    monthRevenue: round2(monthRevenue),
    monthOrders,
    monthAverage: monthOrders > 0 ? round2(monthRevenue / monthOrders) : 0,
    previousRevenue: round2(previousRevenue),
    previousOrders,
    revenueChange: changePercent(monthRevenue, previousRevenue),
    topProducts,
    topCustomers,
    windowDays: WINDOW_DAYS,
  };
}
