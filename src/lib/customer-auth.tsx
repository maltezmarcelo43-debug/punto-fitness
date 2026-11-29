import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  user: User | null;
  loading: boolean;
  recovery: boolean;
  error: string;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthState | null>(null);
export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const ticket = ++generation.current;
      try {
        const { data, error: authError } = await supabase.auth.getUser();
        if (alive && ticket === generation.current) {
          setUser(authError ? null : data.user);
          setLoading(false);
        }
      } catch {
        if (alive && ticket === generation.current) {
          setUser(null);
          setLoading(false);
          setError("No pudimos comprobar tu sesión. Recarga para intentarlo de nuevo.");
        }
      }
    };
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") {
        ++generation.current;
        setUser(null);
        setRecovery(false);
        setLoading(false);
        void queryClient.cancelQueries();
        queryClient.clear();
        void router.invalidate();
      } else if (
        ["SIGNED_IN", "USER_UPDATED", "INITIAL_SESSION", "PASSWORD_RECOVERY"].includes(event)
      ) {
        // Auth API calls must run outside the auth callback lock.
        setTimeout(() => {
          if (alive) void refresh();
        }, 0);
      }
    });
    void refresh();
    return () => {
      alive = false;
      ++generation.current;
      data.subscription.unsubscribe();
    };
  }, [queryClient, router]);
  const signOut = async () => {
    setError("");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error: failure } = await supabase.auth.signOut();
      if (failure) {
        setError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
        return;
      }
      setUser(null);
      setRecovery(false);
      await navigate({ to: "/cuenta", replace: true });
    } catch {
      setError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
  };
  return (
    <AuthContext.Provider value={{ user, loading, recovery, error, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useCustomerAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("CustomerAuthProvider missing");
  return value;
}
