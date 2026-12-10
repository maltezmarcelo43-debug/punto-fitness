import { describe, expect, it } from "vitest";
import { buildMetaFeedCsv } from "@/lib/meta-feed";

describe("meta feed", () => {
  it("builds rows per variant, groups variants and skips zero prices", () => {
    const csv = buildMetaFeedCsv([
      {
        id: "p1", slug: "pump", name: "Pump", description: 'Pre "entreno", fuerte', image_url: "/api/public/media?path=a.webp",
        brand: "USN", category: "Pre-entrenos",
        variants: [
          { id: "v1", label: "Uva", price: "900.00", stock: null, sku: null },
          { id: "v2", label: "Mango", price: 900, stock: 0, sku: "SKU2" },
          { id: "v3", label: "Frutos", price: 0, stock: null, sku: null },
        ],
      },
    ], "https://tienda.test");
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("v1,p1,Pump – Uva");
    expect(lines[1]).toContain('"Pre ""entreno"", fuerte"');
    expect(lines[1]).toContain("in stock,new,900.00 NIO,https://tienda.test/producto/pump,https://tienda.test/api/public/media?path=a.webp");
    expect(lines[2]).toMatch(/^SKU2,p1,/);
    expect(lines[2]).toContain("out of stock");
  });
});
