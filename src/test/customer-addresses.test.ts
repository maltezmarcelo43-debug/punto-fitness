import { describe, expect, it } from "vitest";
import { addressSchema, addressToCustomer, MAX_ADDRESSES } from "@/lib/customer-addresses";
import { customerSchema, type CustomerInput } from "@/lib/order-schema";
const address = {
  label: "Casa",
  recipient: "Ana Pérez",
  phone: "+505 8888 8888",
  municipality: "Managua",
  address: "Del parque dos cuadras al sur",
  reference: "Portón verde",
  is_default: true,
};
const customer: CustomerInput = {
  name: "",
  phone: "",
  email: "ana@example.test",
  municipality: "",
  address: "",
  notes: "Llamar antes",
  contactMethod: "correo",
};
describe("customer addresses", () => {
  it("accepts a complete address and trims fields", () =>
    expect(addressSchema.parse({ ...address, label: " Casa " })).toEqual(address));
  it("requires recipient, valid telephone, municipality and complete address", () => {
    for (const invalid of [
      { recipient: "A" },
      { phone: "123" },
      { municipality: "" },
      { address: "x" },
    ])
      expect(addressSchema.safeParse({ ...address, ...invalid }).success).toBe(false);
  });
  it("limits reference and address lengths", () => {
    expect(addressSchema.safeParse({ ...address, reference: "x".repeat(201) }).success).toBe(false);
    expect(addressSchema.safeParse({ ...address, address: "x".repeat(301) }).success).toBe(false);
  });
  it("limits accounts to five addresses", () => expect(MAX_ADDRESSES).toBe(5));
  it("autocompletes checkout without changing email or contact method", () => {
    const result = addressToCustomer(customer, address);
    expect(result).toEqual({
      name: "Ana Pérez",
      phone: "+505 8888 8888",
      email: "ana@example.test",
      municipality: "Managua",
      address: "Del parque dos cuadras al sur",
      notes: "Llamar antes\nPortón verde",
      contactMethod: "correo",
    });
    expect(customerSchema.safeParse(result).success).toBe(true);
    expect(customer.name).toBe("");
  });
});
