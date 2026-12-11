import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { accountInput } from "@/components/account/AccountAccess";
import { useCustomerAuth } from "@/lib/customer-auth";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Cambiar contraseña · Punto Fitness" },
      {
        name: "description",
        content: "Restablece tu contraseña de Punto Fitness de forma segura.",
      },
      { property: "og:title", content: "Cambiar contraseña · Punto Fitness" },
      { property: "og:description", content: "Recupera el acceso a tu cuenta de Punto Fitness." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});
/** Explains why Supabase refused the new password instead of a generic message. */
function passwordUpdateError(error: { code?: string; message?: string }): string {
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  if (code === "weak_password" || msg.includes("weak") || msg.includes("pwned") || msg.includes("leaked"))
    return "Esa contraseña es muy débil o aparece en filtraciones conocidas. Usa una más larga (12+ caracteres) que combine mayúsculas, minúsculas, números y algún símbolo.";
  if (code === "same_password" || msg.includes("different from the old"))
    return "La nueva contraseña debe ser distinta de la anterior.";
  if (code === "session_expired" || code === "session_not_found" || msg.includes("session"))
    return "El enlace caducó. Solicita uno nuevo desde Cuenta.";
  return "No se pudo cambiar la contraseña. Solicita un enlace nuevo o inténtalo más tarde.";
}

function ResetPassword() {
  const { user, loading, recovery } = useCustomerAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">Cambiar contraseña</h1>
      {loading ? (
        <p className="mt-4" role="status">
          Comprobando enlace…
        </p>
      ) : done ? (
        <>
          <p className="mt-4" role="status">
            Contraseña actualizada.
          </p>
          <Button asChild className="mt-5">
            <Link to="/cuenta">Ir a mi cuenta</Link>
          </Button>
        </>
      ) : !user || !recovery ? (
        <>
          <p className="mt-4 text-sm text-muted-foreground">
            El enlace no es válido o ha caducado. Solicita uno nuevo desde tu cuenta.
          </p>
          <Button asChild className="mt-5">
            <Link to="/cuenta">Volver a Cuenta</Link>
          </Button>
        </>
      ) : (
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (password !== confirm) return setError("Las contraseñas no coinciden.");
            setBusy(true);
            try {
              const { error } = await supabase.auth.updateUser({ password });
              if (error) setError(passwordUpdateError(error));
              else {
                setPassword("");
                setConfirm("");
                setDone(true);
              }
            } catch {
              setError("No pudimos conectar. Inténtalo de nuevo.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <label htmlFor="new-password" className="mb-2 block text-sm font-semibold">
              Nueva contraseña
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={accountInput}
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold">
              Repetir contraseña
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={accountInput}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Guardando…" : "Guardar contraseña"}
          </Button>
        </form>
      )}
    </section>
  );
}
