import { describe, expect, it } from "vitest";
import { META_PIXEL_ID, META_PIXEL_SCRIPT, pixelContents, pixelTrackedPath } from "@/lib/meta-pixel";

describe("meta pixel", () => {
  it("initialises the store's pixel without automatic events", () => {
    expect(META_PIXEL_SCRIPT).toContain(`fbq('init','${META_PIXEL_ID}')`);
    expect(META_PIXEL_SCRIPT).toContain("autoConfig',false");
    expect(META_PIXEL_SCRIPT).not.toContain("PageView");
  });
  it("skips the admin", () => {
    expect(pixelTrackedPath("/admin")).toBe(false);
    expect(pixelTrackedPath("/admin/pedidos")).toBe(false);
    expect(pixelTrackedPath("/producto/pump")).toBe(true);
    expect(pixelTrackedPath("/administrador")).toBe(true);
  });
  it("builds e-commerce params in córdobas", () => {
    const p = pixelContents([{ variantId: "v1", quantity: 2, unitPrice: 850 }, { variantId: "v2", quantity: 1, unitPrice: 1170.5 }], 2870.504);
    expect(p).toEqual({
      content_type: "product",
      content_ids: ["v1", "v2"],
      contents: [{ id: "v1", quantity: 2, item_price: 850 }, { id: "v2", quantity: 1, item_price: 1170.5 }],
      num_items: 3,
      value: 2870.5,
      currency: "NIO",
    });
  });
});
