import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useEffect } from "react";
import { useBlocker } from "@tanstack/react-router";

export function useAdminDirty(dirty: boolean) {
  useBlocker({ shouldBlockFn: () => dirty && !window.confirm("Hay cambios sin guardar. ¿Salir y descartarlos?"), enableBeforeUnload: dirty });
  useEffect(() => {
    const leave = (event: Event) => { if (dirty && !window.confirm("Hay cambios sin guardar. ¿Descartarlos?")) event.preventDefault(); };
    window.addEventListener('pf-admin-leave', leave);
    return () => window.removeEventListener('pf-admin-leave', leave);
  }, [dirty]);
}

export function useAdminSaved() {
  const qc = useQueryClient();
  return (keys: string[][], message = "Guardado") => {
    for (const k of keys) void qc.invalidateQueries({ queryKey: k });
    void qc.invalidateQueries({ queryKey: ['admin', 'summary'] });
    void qc.invalidateQueries({ queryKey: ["storefront"] });
    toast.success(message);
  };
}

export function reportError(error: { message: string } | null): boolean {
  if (!error) return false;
  console.error(error);
  toast.error("No se pudo guardar", { description: error.message.includes("duplicate") ? "Ya existe un registro con ese identificador." : error.message });
  return true;
}
