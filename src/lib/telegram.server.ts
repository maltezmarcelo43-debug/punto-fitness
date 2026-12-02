import { formatCordobas } from "./format";
import { buildCustomerReply, whatsappNumber } from "./order-reply";

const CONTACT: Record<string, string> = { whatsapp: "WhatsApp", llamada: "Llamada telefónica", correo: "Correo" };
const sent = new Set<string>();

/**
 * Sends a Telegram message to the store owner about a new order, read from the database by its code.
 * Needs two server secrets: TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (several chat ids can be separated by commas).
 * Only orders created in the last 10 minutes are announced. Any failure is logged and ignored: orders are never affected.
 */
export async function notifyOrderByCode(code: string): Promise<void> {
  const token = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
  const chatIds = (process.env["TELEGRAM_CHAT_ID"] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!token || chatIds.length === 0 || sent.has(code)) return;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: o } = await supabaseAdmin
      .from("orders")
      .select("id, code, customer_name, phone, email, municipality, address, notes, contact_method, subtotal, created_at, user_id, points_discount, discount_code, code_discount, bundle_discount, bundle_names")
      .eq("code", code)
      .maybeSingle();
    if (!o || Date.now() - new Date(o.created_at).getTime() > 10 * 60 * 1000) return;
    sent.add(code);
    const { data: items } = await supabaseAdmin.from("order_items").select("product_name, variant_label, quantity, line_total").eq("order_id", o.id);

    const subtotal = Number(o.subtotal);
    const pts = Number(o.points_discount ?? 0), cd = Number(o.code_discount ?? 0), bd = Number(o.bundle_discount ?? 0);
    const lines = [
      `🛒 Nuevo pedido ${o.code}`,
      "",
      `👤 ${o.customer_name}${o.user_id ? " (cliente con cuenta)" : ""}`,
      `📞 ${o.phone}`,
      ...(o.email ? [`✉️ ${o.email}`] : []),
      `📍 ${o.municipality} — ${o.address}`,
      `💬 Contactar por: ${CONTACT[o.contact_method] ?? o.contact_method}`,
      ...(o.notes ? [`📝 ${o.notes}`] : []),
      "",
      "Productos:",
      ...(items ?? []).map((i) => `• ${i.quantity} × ${i.product_name} · ${i.variant_label} — ${formatCordobas(Number(i.line_total))}`),
      "",
      `Subtotal: ${formatCordobas(subtotal)}`,
      ...(bd > 0 ? [`Combo${o.bundle_names ? ` ${o.bundle_names}` : ""}: −${formatCordobas(bd)}`] : []),
      ...(cd > 0 ? [`Código ${o.discount_code ?? ""}: −${formatCordobas(cd)}`] : []),
      ...(pts > 0 ? [`Puntos: −${formatCordobas(pts)}`] : []),
      ...(pts + cd + bd > 0 ? [`A pagar en productos: ${formatCordobas(subtotal - pts - cd - bd)}`] : []),
      "(El envío se coordina aparte.)",
    ];
    const text = lines.join("\n").slice(0, 4000);

    // Second message: a reply ready to send to the customer (tap the block to copy it, or use the WhatsApp button).
    const reply = buildCustomerReply({
      code: o.code, customerName: o.customer_name, phone: o.phone, municipality: o.municipality, address: o.address,
      subtotal, bundleDiscount: bd, codeDiscount: cd, pointsDiscount: pts,
      items: (items ?? []).map((i) => ({ quantity: i.quantity, productName: i.product_name, variantLabel: i.variant_label, lineTotal: Number(i.line_total) })),
    }).slice(0, 3500);
    const wa = whatsappNumber(o.phone);
    const waUrl = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(reply)}` : null;
    const replyMsg = {
      text: `✍️ Respuesta para el cliente (toca el texto para copiarlo):\n\n<pre>${escapeHtml(reply)}</pre>`,
      parse_mode: "HTML",
      ...(waUrl && waUrl.length <= 4000 ? { reply_markup: { inline_keyboard: [[{ text: "Enviar por WhatsApp", url: waUrl }]] } } : {}),
    };

    const send = (body: Record<string, unknown>) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ disable_web_page_preview: true, ...body }),
        signal: AbortSignal.timeout(5000),
      }).then((r) => { if (!r.ok) console.error("telegram notify failed", r.status); return r.ok; });
    await Promise.all(chatIds.map(async (chat_id) => {
      await send({ chat_id, text });
      const ok = await send({ chat_id, ...replyMsg });
      // If Telegram rejects the WhatsApp button (e.g. a very long link), send the reply without it.
      if (!ok && "reply_markup" in replyMsg) await send({ chat_id, text: replyMsg.text, parse_mode: "HTML" });
    }));
  } catch (e) {
    console.error("telegram notify error", e);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
