import { Link } from "@tanstack/react-router";
import { useCustomerAuth } from "@/lib/customer-auth";
import { useCustomerAddresses } from "./AddressData";
import type { CustomerAddress } from "@/lib/customer-addresses";
export function SavedAddressPicker({ onSelect }: { onSelect: (address: CustomerAddress) => void }) {
  const { user } = useCustomerAuth();
  const query = useCustomerAddresses();
  if (!user) return null;
  return (
    <div className="space-y-2 border-b border-border pb-4">
      <label htmlFor="saved-address" className="block text-sm font-semibold">
        Usar dirección guardada
      </label>
      {query.isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Cargando direcciones…
        </p>
      ) : query.error ? (
        <p role="alert" className="text-sm text-destructive">
          No pudimos cargar tus direcciones. Puedes completar los datos manualmente.
        </p>
      ) : (
        <select
          id="saved-address"
          defaultValue=""
          className="h-12 w-full rounded-lg border border-border bg-background px-3 text-sm"
          onChange={(e) => {
            const address = query.data?.find((row) => row.id === e.target.value);
            if (address) onSelect(address);
          }}
        >
          <option value="">Completar manualmente</option>
          {query.data?.map((row) => (
            <option key={row.id} value={row.id}>
              {row.label}
              {row.is_default ? " · Predeterminada" : ""}
            </option>
          ))}
        </select>
      )}
      <Link
        to="/direcciones"
        className="inline-flex min-h-11 items-center text-sm text-primary hover:underline"
      >
        Gestionar direcciones
      </Link>
    </div>
  );
}
