import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Field, inputCls } from "./ui";

type State = { loading: true } | { loading: false; session: Session | null; isAdmin: boolean; adminExists: boolean };

export function AdminAuth({ children }: { children: (signOut: () => void) => ReactNode }) {
  const [state, setState] = useState<State>({ loading: true });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async (session: Session | null) => {
    if (!session) {
      setState({ loading: false, session: null, isAdmin: false, adminExists: true });
      return;
    }
    const [{ data: roles }, { data: exists }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", session.user.id),
      supabase.rpc("admin_exists"),
    ]);
    setState({ loading: false, session, isAdmin: (roles ?? []).some((r) => r.role === "admin"), adminExists: exists !== false });
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => void refresh(session), 0);
    });
    void supabase.auth.getSession().then(({ data }) => refresh(data.session));
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = () => void supabase.auth.signOut();

  if (state.loading) return <p className="text-sm text-muted-foreground">Cargando…</p>;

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
        <p className="font-semibold">{state.session.user.email}</p>
        {!state.adminExists ? (
          <>
            <p className="text-sm text-muted-foreground">Todavía no hay administrador. La primera cuenta que lo reclame administrará la tienda.</p>
            <Button onClick={async () => { await supabase.rpc("claim_first_admin"); await refresh(state.session); }}>Reclamar administración</Button>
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
