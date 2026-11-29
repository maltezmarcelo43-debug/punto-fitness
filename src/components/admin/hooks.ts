import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useAdminSaved() {
  const qc = useQueryClient();
  return (keys: string[][], message = "Guardado") => {
    for (const k of keys) void qc.invalidateQueries({ queryKey: k });
    void qc.invalidateQueries({ queryKey: ["storefront"] });
    toast.success(message);
  };
}

export function reportError(error: { message: string } | null): boolean {
  if (!error) return false;
  console.error(error);
  toast.error("No se pudo guardar", { description: error.message.includes("duplicate") ? "Ya existe un registro con ese identificador." : "Revisa los datos e inténtalo de nuevo." });
  return true;
}
