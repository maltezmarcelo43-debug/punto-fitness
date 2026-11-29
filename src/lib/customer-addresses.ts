import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { CustomerInput } from "./order-schema";
export const MAX_ADDRESSES = 5;
export type CustomerAddress = Database["public"]["Tables"]["customer_addresses"]["Row"];
export const addressSchema = z.object({
  label: z.string().trim().min(1, "Indica una etiqueta").max(40),
  recipient: z.string().trim().min(2, "Indica el nombre del destinatario").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?505[ -]?)?[2-9][0-9 -]{7,10}$/, "Indica un teléfono válido de Nicaragua")
    .max(16),
  municipality: z.string().trim().min(2, "Indica el municipio").max(80),
  address: z.string().trim().min(5, "Indica una dirección completa").max(300),
  reference: z.string().trim().max(200),
  is_default: z.boolean(),
});
export type AddressInput = z.infer<typeof addressSchema>;
export const EMPTY_ADDRESS: AddressInput = {
  label: "",
  recipient: "",
  phone: "",
  municipality: "",
  address: "",
  reference: "",
  is_default: false,
};
export function addressToCustomer(current: CustomerInput, saved: AddressInput): CustomerInput {
  return {
    ...current,
    name: saved.recipient,
    phone: saved.phone.replace(/-/g, " "),
    municipality: saved.municipality,
    address: saved.address,
    notes: [current.notes, saved.reference].filter(Boolean).join("\n").slice(0, 500),
  };
}
