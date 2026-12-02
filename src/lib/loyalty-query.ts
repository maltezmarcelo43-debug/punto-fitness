import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCustomerAuth } from "./customer-auth";
import { orderErrorMessage } from "./order-errors";
import { isMissingFunction, untypedRpc } from "./untyped-rpc";
import { notifyNewOrder } from "./notify.functions";

export type LoyaltySummary = {
  balance: number;
  reserved: number;
  carry: number;
  lifetime_earned: number;
  pending: { code: string; created_at: string; status: string; subtotal: number; points_discount: number; points_redeemed: number }[];
  history: { kind: "reserve" | "release" | "redeem" | "earn"; points: number; amount: number; created_at: string; code: string }[];
};

export const loyaltyQuery = (userId: string) =>
  queryOptions({
    queryKey: ["loyalty", userId],
    queryFn: async (): Promise<LoyaltySummary> => {
      const { data, error } = await supabase.rpc("my_loyalty");
      if (error) throw error;
      const d = data as unknown as LoyaltySummary;
      return {
        ...d,
        carry: Number(d.carry),
        pending: d.pending.map((p) => ({ ...p, subtotal: Number(p.subtotal), points_discount: Number(p.points_discount) })),
        history: d.history.map((h) => ({ ...h, amount: Number(h.amount) })),
      };
    },
  });

/** Private balance for the signed-in, verified user; null otherwise. */
export function useLoyalty() {
  const { user } = useCustomerAuth();
  const verified = !!user?.email_confirmed_at;
  const q = useQuery({ ...loyaltyQuery(user?.id ?? "none"), enabled: !!user && verified });
  return { user, verified, ...q, data: user && verified ? q.data : undefined };
}

export type MemberOrderResult =
  | { ok: true; code: string; subtotal: number; discount: number; pointsRedeemed: number; codeDiscount: number; bundleDiscount: number; bundleNames: string }
  | { ok: false; error: string };

/** Signed-in checkout: links the order to the verified account and reserves points atomically. */
export async function placeMemberOrder(
  customer: { name: string; phone: string; email: string; municipality: string; address: string; notes: string; contactMethod: string },
  items: { variant_id: string; quantity: number }[],
  redeemPoints: number,
  discountCode = "",
): Promise<MemberOrderResult> {
  const args = {
    _customer_name: customer.name,
    _phone: customer.phone,
    _email: (customer.email || null) as string,
    _municipality: customer.municipality,
    _address: customer.address,
    _notes: (customer.notes || null) as string,
    _contact_method: customer.contactMethod,
    _items: items,
    _redeem_points: redeemPoints,
  };
  // Newest function first (combos + codes); older ones keep checkout working until the migrations are applied.
  let { data, error } = await untypedRpc(supabase, "place_member_order_ext", { ...args, _code: discountCode || null });
  if (isMissingFunction(error)) {
    ({ data, error } = discountCode
      ? await untypedRpc(supabase, "place_member_order_with_code", { ...args, _code: discountCode })
      : await supabase.rpc("place_member_order", args));
  }
  if (error) return { ok: false, error: orderErrorMessage(error.message) ?? "No pudimos registrar el pedido. Inténtalo de nuevo." };
  const r = data as { code?: unknown; subtotal?: unknown; points_discount?: unknown; points_redeemed?: unknown; code_discount?: unknown; code_error?: unknown; bundle_discount?: unknown; bundle_names?: unknown } | null;
  if (r && typeof r.code_error === "string") return { ok: false, error: r.code_error };
  if (!r || typeof r.code !== "string") return { ok: false, error: "No recibimos confirmación del pedido." };
  // Telegram notice to the store owner; never affects the order.
  const placed: string = r.code;
  void notifyNewOrder({ data: { code: placed } }).catch(() => {});
  return { ok: true, code: placed, subtotal: Number(r.subtotal), discount: Number(r.points_discount ?? 0), pointsRedeemed: Number(r.points_redeemed ?? 0), codeDiscount: Number(r.code_discount ?? 0), bundleDiscount: Number(r.bundle_discount ?? 0), bundleNames: typeof r.bundle_names === "string" ? r.bundle_names : "" };
}
