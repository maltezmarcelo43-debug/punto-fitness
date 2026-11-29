import { createServerFn } from "@tanstack/react-start";
import { loadStorefront, publicClient } from "./storefront.server";
import { orderInputSchema } from "./order-schema";
import { ORDER_ERRORS as ERRORS } from "./order-errors";

export const getStorefront = createServerFn({ method: "GET" }).handler(async () => loadStorefront());

export type PlaceOrderResult =
  | { ok: true; code: string; subtotal: number }
  | { ok: false; error: string };



export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderInputSchema.parse(d))
  .handler(async ({ data }): Promise<PlaceOrderResult> => {
    const sb = publicClient();
    if (!sb) return { ok: false, error: "La tienda no está conectada a su base de datos. El pedido no se registró." };
    const c = data.customer;
    const { data: res, error } = await sb.rpc("place_order", {
      _customer_name: c.name,
      _phone: c.phone,
      _email: (c.email || null) as string,
      _municipality: c.municipality,
      _address: c.address,
      _notes: (c.notes || null) as string,
      _contact_method: c.contactMethod,
      _items: data.items,
    });
    if (error) {
      const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
      if (!key) console.error("place_order failed", error);
      return { ok: false, error: key ? ERRORS[key]! : "No pudimos registrar el pedido. Inténtalo de nuevo." };
    }
    const r = res as { code?: unknown; subtotal?: unknown } | null;
    if (!r || typeof r.code !== "string") return { ok: false, error: "No recibimos confirmación del pedido." };
    return { ok: true, code: r.code, subtotal: Number(r.subtotal) };
  });
