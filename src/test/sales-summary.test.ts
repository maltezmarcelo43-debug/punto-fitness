import { describe, expect, it } from "vitest";
import { changePercent, isCountedSale, paidAmount, summarizeSales, type SaleOrder } from "@/lib/sales-summary";

const now = new Date(2026, 11, 15, 12, 0, 0); // 15 dic 2026, hora local
const at = (y: number, m: number, d: number) => new Date(y, m, d, 10, 0, 0).toISOString();
const sale = (o: Partial<SaleOrder>): SaleOrder => ({
  closed_at: at(2026, 11, 2), cancelled_at: null, subtotal: 1000, points_discount: 0, phone: "8888 0001", customer_name: "Ana",
  order_items: [{ product_name: "Whey", variant_label: "2 lb", quantity: 1, line_total: 1000 }], ...o,
});

describe("sales summary", () => {
  it("counts only closed, not cancelled sales and subtracts points discounts", () => {
    expect(isCountedSale(sale({ closed_at: null }))).toBe(false);
    expect(isCountedSale(sale({ cancelled_at: at(2026, 11, 3) }))).toBe(false);
    expect(paidAmount(sale({ subtotal: 1000, points_discount: 250 }))).toBe(750);
    expect(paidAmount(sale({ subtotal: 100, points_discount: 500 }))).toBe(0);
    expect(paidAmount(sale({ subtotal: 1000, points_discount: 100, code_discount: 50, bundle_discount: 150 }))).toBe(700);
  });
  it("totals this month and compares with the previous one", () => {
    const s = summarizeSales([
      sale({ subtotal: 1000 }), sale({ subtotal: 500, points_discount: 100 }),
      sale({ closed_at: at(2026, 10, 20), subtotal: 800 }),
      sale({ closed_at: null }), sale({ cancelled_at: at(2026, 11, 4) }),
    ], now);
    expect(s.monthRevenue).toBe(1400);
    expect(s.monthOrders).toBe(2);
    expect(s.monthAverage).toBe(700);
    expect(s.previousRevenue).toBe(800);
    expect(s.revenueChange).toBe(75);
  });
  it("handles January against December of the previous year", () => {
    const jan = new Date(2027, 0, 10, 12);
    const s = summarizeSales([sale({ closed_at: at(2026, 11, 28), subtotal: 400 }), sale({ closed_at: at(2027, 0, 5), subtotal: 600 })], jan);
    expect([s.monthRevenue, s.previousRevenue, s.revenueChange]).toEqual([600, 400, 50]);
  });
  it("ranks products by units and customers by orders, grouping phones by digits", () => {
    const s = summarizeSales([
      sale({ phone: "8888-0001", order_items: [{ product_name: "Whey", variant_label: "2 lb", quantity: 2, line_total: 2000 }, { product_name: "Creatina", variant_label: "300 g", quantity: 1, line_total: 600 }] }),
      sale({ phone: "8888 0001", customer_name: "Ana M.", order_items: [{ product_name: "Whey", variant_label: "2 lb", quantity: 1, line_total: 1000 }] }),
      sale({ phone: "7777 0002", customer_name: "Luis", subtotal: 5000, order_items: null }),
    ], now);
    expect(s.topProducts[0]).toEqual({ name: "Whey", label: "2 lb", units: 3, revenue: 3000 });
    expect(s.topCustomers[0]).toMatchObject({ phone: "88880001", orders: 2 });
    expect(s.topCustomers[1]).toMatchObject({ name: "Luis", orders: 1, total: 5000 });
  });
  it("ignores sales older than the window for rankings but not for monthly totals", () => {
    const old = sale({ closed_at: at(2026, 5, 1), phone: "1111 1111" });
    const s = summarizeSales([old], now);
    expect(s.topProducts).toEqual([]);
    expect(s.topCustomers).toEqual([]);
    expect(s.monthOrders).toBe(0);
  });
  it("returns null change when there is no previous revenue", () => {
    expect(changePercent(100, 0)).toBeNull();
    expect(summarizeSales([], now)).toMatchObject({ monthRevenue: 0, monthAverage: 0, revenueChange: null, topProducts: [], topCustomers: [] });
  });
});
