import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Called by the checkout after an order is registered: tells the store owner on Telegram. Never throws. */
export const notifyNewOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(3).max(40) }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { notifyOrderByCode } = await import("./telegram.server");
    await notifyOrderByCode(data.code);
    return { ok: true };
  });
