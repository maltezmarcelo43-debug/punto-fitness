import { useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useCustomerAuth } from "@/lib/customer-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Field, inputCls } from "./ui";

type State = { loading: true } | { loading: false; session: User | null; isAdmin: boolean; canClaim: boolean };

const CLAIM_ERRORS: Record<string, string> = {
  NOT_OWNER: "Esta cuenta no está autorizada para administrar la tienda.",
  ADMIN_EXISTS: "La tienda ya tiene administrador.",
  NOT_AUTHENTICATED: "Tu sesión expiró. Inicia sesión de nuevo.",
};

export function AdminAuth({ children }: { children: (signOut: () => void) => ReactNode }) {
  const { user, loading: authLoading, signOut: sharedSignOut } = useCustomerAuth();
  const [state, setState] = useState<State>({ loading: true });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const refreshGeneration = useRef(0);

  const refresh = async (session: User | null) => {
    const ticket = ++refreshGeneration.current;
    if (!session) {
      setState({ loading: false, session: null, isAdmin: false, canClaim: false });
      return;
    }
    const [{ data: roles }, { data: canClaim }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", session.id),
      supabase.rpc("can_claim_admin"),
    ]);
    const { data: verified } = await supabase.auth.getUser();
    if (ticket !== refreshGeneration.current) return;
    setState({ loading: false, session, isAdmin: !!verified.user?.email_confirmed_at && (roles ?? []).some((r) => r.role === "admin"), canClaim: canClaim === true });
  };

  useEffect(() => {
    if (authLoading) return;
    void refresh(user);
    return () => { ++refreshGeneration.current; };
  }, [user, authLoading]);

  const signOut = () => void sharedSignOut();

  if (authLoading || state.loading || state.session?.id !== user?.id) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  if (!state.session) {
    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      setMsg("");
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setMsg("Correo o contraseña incorrectos.");
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
        if (error) setMsg(error.message.includes("Password") ? "La contraseña debe tener al menos 6 caracteres." : "No se pudo crear la cuenta.");
        else if (!data.session) setMsg("Revisa tu correo para confirmar la cuenta y luego inicia sesión.");
      }
      setBusy(false);
    };
    return (
      <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-lg font-bold">{mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}</h2>
        <Field label="Correo" htmlFor="a-email"><input id="a-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
        <Field label="Contraseña" htmlFor="a-pass"><input id="a-pass" type="password" required minLength={6} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Field>
        {msg && <p role="alert" className="text-sm text-muted-foreground">{msg}</p>}
        <Button type="submit" disabled={busy} className="w-full">{mode === "signin" ? "Entrar" : "Crear cuenta"}</Button>
        <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="min-h-11 w-full text-sm text-primary hover:underline">
          {mode === "signin" ? "¿Primera vez? Crear cuenta" : "Ya tengo cuenta"}
        </button>
      </form>
    );
  }

  if (!state.isAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-card p-6 text-center">
        <p className="font-semibold">{state.session.email}</p>
        {state.canClaim ? (
          <>
            <p className="text-sm text-muted-foreground">Cuenta propietaria verificada. Todavía no hay administrador.</p>
            {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMsg("");
                const { error } = await supabase.rpc("claim_first_admin");
                if (error) {
                  const key = Object.keys(CLAIM_ERRORS).find((k) => error.message.includes(k));
                  setMsg((key ? CLAIM_ERRORS[key] : undefined) ?? "No se pudo reclamar la administración. Inténtalo de nuevo.");
                }
                setBusy(false);
                await refresh(state.session);
              }}
            >
              Reclamar administración
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Esta cuenta no tiene permisos de administración.</p>
        )}
        <Button variant="outline" onClick={signOut}>Cerrar sesión</Button>
      </div>
    );
  }

  return <>{children(signOut)}</>;
}
