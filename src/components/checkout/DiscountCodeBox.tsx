import { useEffect, useRef, useState } from "react";
import { Tag, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { normalizeCode, parseCodeCheck } from "@/lib/discount-codes";
import { untypedRpc } from "@/lib/untyped-rpc";
import { formatCordobas } from "@/lib/format";

export type AppliedCode = { code: string; discount: number; label: string };

async function checkCode(code: string, base: number) {
  try {
    const { data, error } = await untypedRpc(supabase, "preview_discount_code", { _code: code, _subtotal: base });
    if (error) return { valid: false as const, message: "Los códigos de descuento no están disponibles por ahora." };
    return parseCodeCheck(data);
  } catch {
    return { valid: false as const, message: "No pudimos comprobar el código. Inténtalo de nuevo." };
  }
}

/** Optional code field. `base` is the subtotal after points; the code is re-checked when it changes. */
export function DiscountCodeBox({ base, applied, onChange, disabled }: { base: number; applied: AppliedCode | null; onChange: (c: AppliedCode | null) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const lastBase = useRef(base);

  useEffect(() => {
    if (!applied || lastBase.current === base) {
      lastBase.current = base;
      return;
    }
    lastBase.current = base;
    let cancelled = false;
    void checkCode(applied.code, base).then((r) => {
      if (cancelled) return;
      if (r.valid) onChange({ code: applied.code, discount: r.discount, label: r.label });
      else {
        onChange(null);
        setMessage(r.message);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  const apply = async () => {
    const code = normalizeCode(text);
    if (!code) {
      setMessage("Escribe un código válido (letras, números o guiones).");
      return;
    }
    setBusy(true);
    setMessage("");
    const r = await checkCode(code, base);
    setBusy(false);
    if (r.valid) {
      onChange({ code, discount: r.discount, label: r.label });
      setText("");
    } else setMessage(r.message);
  };

  if (applied) {
    return (
      <div className="flex items-start justify-between gap-2 rounded-lg border border-primary/30 bg-primary-soft p-3 text-sm" data-testid="discount-applied">
        <p>
          <span className="font-semibold">{applied.code}</span> · {applied.label}
          <span className="block text-xs text-muted-foreground">Ahorras {formatCordobas(applied.discount)}</span>
        </p>
        <button type="button" onClick={() => { onChange(null); setMessage(""); }} disabled={disabled} className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-background" aria-label="Quitar código">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <Tag className="h-4 w-4" aria-hidden="true" /> ¿Tienes un código de descuento?
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <label htmlFor="f-code" className="block text-xs font-semibold">Código de descuento</label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input id="f-code" value={text} onChange={(e) => { setText(e.target.value); setMessage(""); }} maxLength={30} autoCapitalize="characters" autoComplete="off"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }}
          className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm uppercase focus:border-primary focus:outline-hidden" />
        <button type="button" onClick={() => void apply()} disabled={busy || disabled || text.trim() === ""} className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:border-primary disabled:opacity-50">
          {busy ? "…" : "Aplicar"}
        </button>
      </div>
      {message && <p role="alert" className="text-xs text-destructive">{message}</p>}
    </div>
  );
}
