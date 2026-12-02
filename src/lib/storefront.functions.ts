import { createServerFn } from "@tanstack/react-start";
import { loadStorefront, publicClient } from "./storefront.server";
import { orderInputSchema } from "./order-schema";
import { ORDER_ERRORS as ERRORS } from "./order-errors";
import { normalizeCode } from "./discount-codes";
import { isMissingFunction, untypedRpc } from "./untyped-rpc";

export const getStorefront = createServerFn({ method: "GET" }).handler(async () => loadStorefront());

export type PlaceOrderResult =
  | { ok: true; code: string; subtotal: number; codeDiscount: number; bundleDiscount: number; bundleNames: string }
  | { ok: false; error: string };



export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderInputSchema.parse(d))
  .handler(async ({ data }): Promise<PlaceOrderResult> => {
    const sb = publicClient();
    if (!sb) return { ok: false, error: "La tienda no está conectada a su base de datos. El pedido no se registró." };
    const c = data.customer;
    const args = {
      _customer_name: c.name,
      _phone: c.phone,
      _email: (c.email || null) as string,
      _municipality: c.municipality,
      _address: c.address,
      _notes: (c.notes || null) as string,
      _contact_method: c.contactMethod,
      _items: data.items,
    };
    const code = data.code ? normalizeCode(data.code) : "";
    if (data.code && !code) return { ok: false, error: "El código de descuento no es válido." };
    // Newest function first (combos + codes); older ones keep checkout working until the migrations are applied.
    let { data: res, error } = await untypedRpc(sb, "place_order_ext", { ...args, _code: code || null });
    if (isMissingFunction(error)) {
      ({ data: res, error } = code
        ? await untypedRpc(sb, "place_order_with_code", { ...args, _code: code })
        : await untypedRpc(sb, "place_order", args));
    }
    if (error) {
      const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
      if (!key) console.error("place_order failed", error);
      return { ok: false, error: key ? ERRORS[key]! : "No pudimos registrar el pedido. Inténtalo de nuevo." };
    }
    const r = res as { code?: unknown; subtotal?: unknown; code_discount?: unknown; code_error?: unknown; bundle_discount?: unknown; bundle_names?: unknown } | null;
    if (r && typeof r.code_error === "string") return { ok: false, error: r.code_error };
    if (!r || typeof r.code !== "string") return { ok: false, error: "No recibimos confirmación del pedido." };
    // Telegram notice to the store owner; never affects the order.
    const placed: string = r.code;
    try { const { notifyOrderByCode } = await import("./telegram.server"); await notifyOrderByCode(placed); } catch { /* ignore */ }
    return { ok: true, code: placed, subtotal: Number(r.subtotal), codeDiscount: Number(r.code_discount ?? 0), bundleDiscount: Number(r.bundle_discount ?? 0), bundleNames: typeof r.bundle_names === "string" ? r.bundle_names : "" };
  });
