import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LogIn, LogOut, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useCustomerAuth } from "@/lib/customer-auth";
import { authErrorMessage } from "@/lib/auth-errors";
export const accountInput =
  "h-12 w-full rounded-lg border border-border bg-background px-3 text-sm";
export function AccountAccess() {
  const { user, loading, error: sessionError, signOut } = useCustomerAuth();
  const [mode, setMode] = useState<"signin" | "signup" | "recovery">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  // Email waiting for confirmation: lets the customer resend the confirmation email.
  const [pendingEmail, setPendingEmail] = useState("");
  if (loading)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Comprobando sesión…
      </p>
    );
  if (user)
    return (
      <section className="border-t border-border pt-6">
        <h2 className="text-lg font-bold">Tu sesión</h2>
        <p className="mt-2 break-all text-sm text-muted-foreground">{user.email}</p>
        {sessionError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {sessionError}
          </p>
        )}
        <Button
          variant="outline"
          className="mt-4"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await signOut();
            } finally {
              setBusy(false);
            }
          }}
        >
          <LogOut /> Cerrar sesión
        </Button>
      </section>
    );
  return (
    <section id="acceso" className="border-t border-border pt-6">
      <div className="flex flex-wrap gap-2" aria-label="Acceso a cuenta">
        <Button
          variant={mode === "signin" ? "secondary" : "ghost"}
          aria-pressed={mode === "signin"}
          onClick={() => {
            setMode("signin");
            setMessage("");
            setFailure("");
          }}
        >
          Iniciar sesión
        </Button>
        <Button
          variant={mode === "signup" ? "secondary" : "ghost"}
          aria-pressed={mode === "signup"}
          onClick={() => {
            setMode("signup");
            setMessage("");
            setFailure("");
          }}
        >
          Crear cuenta
        </Button>
      </div>
      <h2 className="mt-5 text-lg font-bold">
        {mode === "signup"
          ? "Crear cuenta"
          : mode === "recovery"
            ? "Recuperar contraseña"
            : "Accede a tu cuenta"}
      </h2>
      <form
        className="mt-4 max-w-md space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          setBusy(true);
          setFailure("");
          setMessage("");
          try {
            if (mode === "signin") {
              const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
              });
              if (error) {
                if (error.code === "email_not_confirmed") {
                  setFailure("Confirma tu correo antes de iniciar sesión.");
                  setPendingEmail(email.trim());
                } else setFailure("No se pudo iniciar sesión. Comprueba tu correo y contraseña.");
              } else setPassword("");
            } else if (mode === "signup") {
              const { data, error } = await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: { emailRedirectTo: window.location.origin },
              });
              if (error)
                setFailure(authErrorMessage(error, "No se pudo crear la cuenta. Revisa los datos o inténtalo más tarde."));
              else if (data.user && (data.user.identities?.length ?? 1) === 0)
                // Supabase answers "ok" without sending anything when the email is already registered.
                setFailure("Ya existe una cuenta con ese correo. Inicia sesión o usa «Olvidé mi contraseña».");
              else {
                setPassword("");
                if (!data.session) {
                  setMessage("Revisa tu correo para confirmar tu cuenta y luego inicia sesión.");
                  setPendingEmail(email.trim());
                }
              }
            } else {
              const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: `${window.location.origin}/reset-password`,
              });
              if (error)
                setFailure(authErrorMessage(error, "No se pudo enviar el correo de recuperación. Inténtalo más tarde."));
              else
                setMessage(
                  "Si el correo corresponde a una cuenta, recibirás un enlace para cambiar tu contraseña.",
                );
            }
          } catch {
            setFailure("No pudimos conectar. Tus datos no se enviaron; inténtalo de nuevo.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <label htmlFor="customer-email" className="mb-2 block text-sm font-semibold">
            Correo
          </label>
          <input
            id="customer-email"
            type="email"
            required
            maxLength={255}
            autoComplete="email"
            className={accountInput}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
        </div>
        {mode !== "recovery" && (
          <div>
            <label htmlFor="customer-password" className="mb-2 block text-sm font-semibold">
              Contraseña
            </label>
            <input
              id="customer-password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              maxLength={128}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              className={accountInput}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
            {mode === "signup" && (
              <p className="mt-1 text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
            )}
          </div>
        )}
        {(failure || sessionError) && (
          <p role="alert" className="text-sm text-destructive">
            {failure || sessionError}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        )}
        {pendingEmail && mode !== "recovery" && (
          <div className="rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <p>¿No te llegó? Revisa las carpetas de Spam y Promociones. El correo puede tardar unos minutos.</p>
            <Button
              type="button"
              variant="link"
              className="mt-1 h-auto px-0 text-xs"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFailure("");
                try {
                  const { error } = await supabase.auth.resend({
                    type: "signup",
                    email: pendingEmail,
                    options: { emailRedirectTo: window.location.origin },
                  });
                  if (error) setFailure(authErrorMessage(error, "No pudimos reenviar el correo. Inténtalo más tarde."));
                  else setMessage(`Te reenviamos el correo de confirmación a ${pendingEmail}.`);
                } catch {
                  setFailure("No pudimos conectar. Inténtalo de nuevo.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Reenviar correo de confirmación
            </Button>
          </div>
        )}
        <Button type="submit" disabled={busy}>
          {mode === "signup" ? <UserPlus /> : mode === "recovery" ? <Mail /> : <LogIn />}
          {busy
            ? "Procesando…"
            : mode === "signup"
              ? "Crear cuenta"
              : mode === "recovery"
                ? "Enviar enlace"
                : "Entrar"}
        </Button>
        {mode !== "recovery" && (
          <Button
            type="button"
            variant="link"
            className="block px-0"
            onClick={() => {
              setMode("recovery");
              setMessage("");
              setFailure("");
            }}
          >
            Olvidé mi contraseña
          </Button>
        )}
      </form>
      <p className="mt-5 text-xs text-muted-foreground">
        Puedes comprar como invitado, sin crear cuenta.
      </p>
      <Button asChild variant="link" className="mt-1 px-0">
        <Link to="/catalogo">Explorar catálogo</Link>
      </Button>
    </section>
  );
}
