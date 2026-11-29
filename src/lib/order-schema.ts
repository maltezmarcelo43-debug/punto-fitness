import { z } from "zod";

export const customerSchema = z
  .object({
    name: z.string().trim().min(2, "Escribe tu nombre completo").max(100, "Máximo 100 caracteres"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ]{8,16}$/, "Escribe un teléfono válido, por ejemplo 8888 8888"),
    email: z.union([z.literal(""), z.string().trim().email("Correo no válido").max(255)]),
    municipality: z.string().trim().min(2, "Indica tu municipio").max(80),
    address: z.string().trim().min(5, "Indica una dirección o punto de referencia").max(300),
    notes: z.string().trim().max(500, "Máximo 500 caracteres"),
    contactMethod: z.enum(["whatsapp", "llamada", "correo"]),
  })
  .refine((d) => d.contactMethod !== "correo" || d.email !== "", {
    message: "Escribe tu correo para contactarte por ese medio",
    path: ["email"],
  });

export type CustomerInput = z.infer<typeof customerSchema>;

export const orderInputSchema = z.object({
  customer: customerSchema,
  items: z
    .array(z.object({ variant_id: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1)
    .max(30)
    .refine((items) => new Set(items.map((i) => i.variant_id)).size === items.length, "Productos repetidos")
    .refine((items) => items.reduce((n, i) => n + i.quantity, 0) <= 60, "Máximo 60 unidades por pedido"),
  code: z.string().trim().max(40).optional(),
});

export const CONTACT_METHOD_LABELS: Record<CustomerInput["contactMethod"], string> = {
  whatsapp: "WhatsApp",
  llamada: "Llamada telefónica",
  correo: "Correo",
};
