import { createServerFn } from "@tanstack/react-start";
import { loadStorefront, publicClient } from "./storefront.server";
import { orderInputSchema } from "./order-schema";

export const getStorefront = createServerFn({ method: "GET" }).handler(async () => loadStorefront());

export type PlaceOrderResult =
  | { ok: true; code: string; subtotal: number }
  | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  ITEM_UNAVAILABLE: "Uno o más productos ya no están disponibles. Revisa tu carrito.",
  OUT_OF_STOCK: "No hay suficiente inventario para una de las cantidades solicitadas.",
  INVALID_QUANTITY: "Revisa las cantidades del carrito (de 1 a 20).",
  INVALID_CUSTOMER: "Revisa los datos del formulario.",
  INVALID_ITEMS: "El carrito está vacío o tiene demasiados productos.",
  DUPLICATE_ITEMS: "El carrito tiene productos repetidos. Revisa tu carrito.",
  RATE_LIMIT_PHONE: "Ya registramos varios pedidos con este teléfono en la última hora. Espera un poco o contáctanos.",
  RATE_LIMIT_GLOBAL: "Estamos recibiendo muchos pedidos. Inténtalo de nuevo en unos minutos.",
};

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
