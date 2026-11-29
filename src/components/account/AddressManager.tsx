import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  addressSchema,
  EMPTY_ADDRESS,
  MAX_ADDRESSES,
  type AddressInput,
  type CustomerAddress,
} from "@/lib/customer-addresses";
import { useCustomerAuth } from "@/lib/customer-auth";
import { useCustomerAddresses } from "./AddressData";
import { accountInput } from "./AccountAccess";

export function AddressManager() {
  const { user } = useCustomerAuth();
  const query = useCustomerAddresses();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const [form, setForm] = useState<AddressInput>(EMPTY_ADDRESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CustomerAddress | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof AddressInput, string>>>({});
  const rows = query.data ?? [];
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["customer-addresses", user?.id] });
  const save = async (value: AddressInput, id: string | null) => {
    const { error } = await supabase.rpc("save_customer_address", {
      _id: id as string,
      _label: value.label,
      _recipient: value.recipient,
      _phone: value.phone,
      _municipality: value.municipality,
      _address: value.address,
      _reference: value.reference,
      _is_default: value.is_default,
    });
    if (error) throw error;
  };
  const failure = (err: unknown) =>
    setError(
      err &&
        typeof err === "object" &&
        "message" in err &&
        String(err.message).includes("ADDRESS_LIMIT")
        ? "Puedes guardar hasta cinco direcciones."
        : "No pudimos guardar el cambio. Comprueba tu sesión e inténtalo de nuevo.",
    );
  const field = (
    key: Exclude<keyof AddressInput, "is_default">,
    label: string,
    max: number,
    required = true,
  ) => (
    <div key={key}>
      <label htmlFor={`address-${key}`} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={`address-${key}`}
        className={accountInput}
        value={form[key]}
        required={required}
        maxLength={max}
        autoComplete={
          key === "recipient"
            ? "name"
            : key === "phone"
              ? "tel"
              : key === "municipality"
                ? "address-level2"
                : key === "address"
                  ? "street-address"
                  : "off"
        }
        inputMode={key === "phone" ? "tel" : "text"}
        onChange={(e) => {
          setForm((current) => ({ ...current, [key]: e.target.value }));
          setErrors((current) => ({ ...current, [key]: "" }));
        }}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `address-error-${key}` : undefined}
      />
      {errors[key] && (
        <p id={`address-error-${key}`} className="mt-1 text-xs text-destructive">
          {errors[key]}
        </p>
      )}
    </div>
  );
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {rows.length}/{MAX_ADDRESSES} direcciones guardadas
        </p>
        <Button
          disabled={busy || rows.length >= MAX_ADDRESSES || editing !== undefined}
          onClick={() => {
            setEditing(null);
            setForm({ ...EMPTY_ADDRESS, is_default: rows.length === 0 });
            setErrors({});
            setError("");
            setNotice("");
          }}
        >
          <Plus /> Nueva dirección
        </Button>
      </div>
      {query.isLoading && (
        <p role="status" className="mt-4">
          Cargando direcciones…
        </p>
      )}
      {query.error && (
        <div className="mt-4">
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar tus direcciones.
          </p>
          <Button variant="link" onClick={() => void query.refetch()}>
            Reintentar
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      {editing !== undefined && (
        <form
          className="mt-6 space-y-4 border-y border-border py-6"
          aria-busy={busy}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setError("");
            setNotice("");
            const parsed = addressSchema.safeParse(form);
            if (!parsed.success) {
              const next: Partial<Record<keyof AddressInput, string>> = {};
              for (const issue of parsed.error.issues) {
                const key = issue.path[0] as keyof AddressInput;
                if (!next[key]) next[key] = issue.message;
              }
              setErrors(next);
              document.getElementById(`address-${Object.keys(next)[0]}`)?.focus();
              return;
            }
            setBusy(true);
            try {
              await save(parsed.data, editing ?? null);
              setEditing(undefined);
              setForm(EMPTY_ADDRESS);
              setNotice("Dirección guardada.");
              await refresh();
            } catch (err) {
              failure(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 className="text-lg font-bold">{editing ? "Editar dirección" : "Nueva dirección"}</h2>
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            {field("label", "Etiqueta (casa, trabajo…)", 40)}
            {field("recipient", "Destinatario", 100)}
            {field("phone", "Teléfono", 16)}
            {field("municipality", "Municipio", 80)}
            <div className="sm:col-span-2">{field("address", "Dirección", 300)}</div>
            <div className="sm:col-span-2">
              {field("reference", "Referencias (opcional)", 200, false)}
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) =>
                  setForm((current) => ({ ...current, is_default: e.target.checked }))
                }
                className="h-4 w-4 accent-primary"
              />{" "}
              Dirección predeterminada
            </label>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              <Save />
              {busy ? "Guardando…" : "Guardar dirección"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (
                  JSON.stringify(form) !== JSON.stringify(EMPTY_ADDRESS) &&
                  !window.confirm("¿Descartar los cambios de esta dirección?")
                )
                  return;
                setEditing(undefined);
                setErrors({});
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
      {!query.isLoading && !query.error && rows.length === 0 && editing === undefined && (
        <p className="py-8 text-sm text-muted-foreground">Aún no tienes direcciones guardadas.</p>
      )}
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.id} className="py-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="break-words text-lg font-bold">{row.label}</h2>
              {row.is_default && (
                <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-primary">
                  <Check className="h-4 w-4" />
                  Predeterminada
                </span>
              )}
            </div>
            <p className="mt-3 break-words text-sm">
              {row.recipient} · {row.phone}
            </p>
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {row.address}, {row.municipality}
            </p>
            {row.reference && (
              <p className="mt-1 break-words text-sm text-muted-foreground">{row.reference}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={busy || editing !== undefined}
                onClick={() => {
                  setEditing(row.id);
                  setForm(row);
                  setErrors({});
                  setError("");
                  setNotice("");
                }}
              >
                <Pencil />
                Editar
              </Button>
              {!row.is_default && (
                <Button
                  variant="ghost"
                  disabled={busy || editing !== undefined}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      await save({ ...row, is_default: true }, row.id);
                      await refresh();
                      setNotice("Dirección predeterminada actualizada.");
                    } catch (err) {
                      failure(err);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Check />
                  Usar por defecto
                </Button>
              )}
              <Button
                variant="ghost"
                disabled={busy || editing !== undefined}
                onClick={() => setDeleteTarget(row)}
                aria-label={`Eliminar ${row.label}`}
              >
                <Trash2 />
              </Button>
            </div>
            {deleteTarget?.id === row.id && (
              <div role="alert" className="mt-3 border-l-2 border-destructive pl-3">
                <p className="text-sm">¿Eliminar esta dirección?</p>
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={async () => {
                      if (!user) return;
                      setBusy(true);
                      setError("");
                      try {
                        const { error } = await supabase
                          .from("customer_addresses")
                          .delete()
                          .eq("id", row.id)
                          .eq("user_id", user.id);
                        if (error) throw error;
                        setDeleteTarget(null);
                        await refresh();
                        setNotice("Dirección eliminada.");
                      } catch (err) {
                        failure(err);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Eliminar
                  </Button>
                  <Button variant="outline" disabled={busy} onClick={() => setDeleteTarget(null)}>
                    Conservar
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
