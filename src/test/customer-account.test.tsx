import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AccountAccess } from "@/components/account/AccountAccess";
import { AddressManager } from "@/components/account/AddressManager";
import { SavedAddressPicker } from "@/components/account/SavedAddressPicker";
import type { CustomerAddress } from "@/lib/customer-addresses";

const state = vi.hoisted(() => ({
  user: { id: "owner", email: "owner@example.test" } as { id: string; email: string } | null,
  rows: [] as CustomerAddress[],
  signOut: vi.fn(),
  rpc: vi.fn(),
  signin: vi.fn(),
  signup: vi.fn(),
  reset: vi.fn(),
  delete: vi.fn(),
  failure: false,
}));
vi.mock("@/lib/customer-auth", () => ({
  useCustomerAuth: () => ({
    user: state.user,
    loading: false,
    recovery: false,
    error: "",
    signOut: state.signOut,
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => state.signin(...args),
      signUp: (...args: unknown[]) => state.signup(...args),
      resetPasswordForEmail: (...args: unknown[]) => state.reset(...args),
    },
    rpc: async (_name: string, args: Record<string, unknown>) => {
      state.rpc(args);
      if (state.failure) return { error: { message: "failed" } };
      if (args["_is_default"]) state.rows = state.rows.map((r) => ({ ...r, is_default: false }));
      const row: CustomerAddress = {
        id: String(args["_id"] ?? "new-id"),
        user_id: "owner",
        label: String(args["_label"]),
        recipient: String(args["_recipient"]),
        phone: String(args["_phone"]),
        municipality: String(args["_municipality"]),
        address: String(args["_address"]),
        reference: String(args["_reference"]),
        is_default: args["_is_default"] === true,
        created_at: "2026-11-29",
      };
      state.rows = [...state.rows.filter((r) => r.id !== row.id), row];
      return { data: row.id, error: null };
    },
    from: () => {
      let deleting = false;
      let id = "";
      let owner = "";
      const query = {
        select: () => query,
        delete: () => {
          deleting = true;
          return query;
        },
        eq: (key: string, value: string) => {
          if (key === "id") id = value;
          if (key === "user_id") owner = value;
          return query;
        },
        order: () => query,
        limit: () => query,
        abortSignal: () => query,
        then: (resolve: (v: unknown) => unknown) => {
          if (deleting) {
            state.delete(id, owner);
            state.rows = state.rows.filter((r) => !(r.id === id && r.user_id === owner));
          }
          return Promise.resolve({
            data: state.rows.filter((r) => r.user_id === owner),
            error: null,
          }).then(resolve);
        },
      };
      return query;
    },
  },
}));
const row: CustomerAddress = {
  id: "address-a",
  user_id: "owner",
  label: "Casa",
  recipient: "Ana Pérez",
  phone: "8888 8888",
  municipality: "Managua",
  address: "Del parque 2 cuadras al sur",
  reference: "Portón verde",
  is_default: false,
  created_at: "2026-11-29",
};
function mount(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}
beforeEach(() => {
  state.rows = [];
  state.user = { id: "owner", email: "owner@example.test" };
  state.failure = false;
  vi.clearAllMocks();
  state.signin.mockResolvedValue({ error: null });
  state.signup.mockResolvedValue({ data: { session: null }, error: null });
  state.reset.mockResolvedValue({ error: null });
});
afterEach(() => cleanup());
describe("account access with Auth mocked", () => {
  it("submits sign-in to existing Auth", async () => {
    state.user = null;
    mount(<AccountAccess />);
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.test" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "valid-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() =>
      expect(state.signin).toHaveBeenCalledWith({
        email: "ana@example.test",
        password: "valid-password",
      }),
    );
  });
  it("signup without session asks for confirmation, never simulates login", async () => {
    state.user = null;
    mount(<AccountAccess />);
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.test" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "valid-password" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Crear cuenta" })[1] as HTMLElement);
    await screen.findByText("Revisa tu correo para confirmar tu cuenta y luego inicia sesión.");
    expect(state.signup).toHaveBeenCalledWith(
      expect.objectContaining({ options: { emailRedirectTo: window.location.origin } }),
    );
    expect(state.user).toBeNull();
  });
  it("requests recovery with the real reset route", async () => {
    state.user = null;
    mount(<AccountAccess />);
    fireEvent.click(screen.getByRole("button", { name: "Olvidé mi contraseña" }));
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
    await waitFor(() =>
      expect(state.reset).toHaveBeenCalledWith("ana@example.test", {
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    );
  });
  it("signed-in account offers working sign-out", async () => {
    mount(<AccountAccess />);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    await waitFor(() => expect(state.signOut).toHaveBeenCalledOnce());
  });
});
describe("private address UI with database mocked", () => {
  it("creates and reads back an address, edits it, selects default, confirms deletion", async () => {
    mount(<AddressManager />);
    await screen.findByText("Aún no tienes direcciones guardadas.");
    fireEvent.click(screen.getByRole("button", { name: "Nueva dirección" }));
    for (const [label, value] of [
      ["Etiqueta (casa, trabajo…)", "Casa"],
      ["Destinatario", "Ana Pérez"],
      ["Teléfono", "8888 8888"],
      ["Municipio", "Managua"],
      ["Dirección", "Del parque 2 cuadras al sur"],
      ["Referencias (opcional)", "Portón verde"],
    ])
      fireEvent.change(screen.getByLabelText(label as string), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar dirección" }));
    await screen.findByRole("heading", { name: "Casa" });
    expect(state.rows[0]?.is_default).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Etiqueta (casa, trabajo…)"), {
      target: { value: "Trabajo" },
    });
    fireEvent.click(screen.getByLabelText("Dirección predeterminada"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar dirección" }));
    await screen.findByRole("heading", { name: "Trabajo" });
    fireEvent.click(screen.getByRole("button", { name: "Usar por defecto" }));
    await screen.findByText("Dirección predeterminada actualizada.");
    expect(state.rows[0]?.is_default).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Trabajo" }));
    expect(state.rows).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    await screen.findByText("Dirección eliminada.");
    expect(state.rows).toHaveLength(0);
    expect(state.delete).toHaveBeenCalledWith("new-id", "owner");
  });
  it("does not read another owner through the scoped query", async () => {
    state.rows = [row, { ...row, id: "foreign", user_id: "other", label: "Otra persona" }];
    mount(<AddressManager />);
    await screen.findByRole("heading", { name: "Casa" });
    expect(screen.queryByText("Otra persona")).toBeNull();
  });
  it("keeps form on failed save and shows error", async () => {
    state.rows = [row];
    state.failure = true;
    mount(<AddressManager />);
    await screen.findByRole("heading", { name: "Casa" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar dirección" }));
    await screen.findByText(
      "No pudimos guardar el cambio. Comprueba tu sesión e inténtalo de nuevo.",
    );
    expect(screen.getByLabelText("Destinatario")).toHaveValue("Ana Pérez");
  });
  it("selects a real saved address for checkout", async () => {
    state.rows = [row];
    const select = vi.fn();
    mount(<SavedAddressPicker onSelect={select} />);
    await screen.findByRole("option", { name: "Casa" });
    fireEvent.change(screen.getByLabelText("Usar dirección guardada"), {
      target: { value: row.id },
    });
    expect(select).toHaveBeenCalledWith(row);
  });
});
