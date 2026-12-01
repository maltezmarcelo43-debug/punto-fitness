import { getCurrency, USD_RATE } from "./currency";

/** Prices are stored in córdobas. In the storefront they show in US$ when the customer picks dollars; admin and checkout always stay in C$. */
export function formatCordobas(value: number): string {
  if (getCurrency() === "USD" && typeof window !== "undefined") {
    const path = window.location.pathname;
    const keepCordobas = path === "/pedido" || path.startsWith("/pedido/") || path === "/admin" || path.startsWith("/admin/");
    if (!keepCordobas) {
      const usd = Math.round((value / USD_RATE) * 100) / 100;
      return `US$ ${usd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  }
  const n = Math.round(value * 100) / 100;
  return `C$ ${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .split("")
    .filter((c) => c.charCodeAt(0) < 768 || c.charCodeAt(0) > 879)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function minPrice(variants: { price: number }[]): number | null {
  if (variants.length === 0) return null;
  return Math.min(...variants.map((v) => v.price));
}
