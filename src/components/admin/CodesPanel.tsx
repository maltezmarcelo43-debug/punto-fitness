import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCordobas } from "@/lib/format";
import { untypedFrom } from "@/lib/untyped-rpc";
import { describeCode, normalizeCode, type CodeKind } from "@/lib/discount-codes";
import { Field, Panel, inputCls } from "./ui";
import { reportError, useAdminSaved } from "./hooks";

type Row = { id: string; code: string; kind: CodeKind; value: number; min_subtotal: number; max_uses: number | null; uses: number; expires_at: string | null; active: boolean };
const KEY = ["admin", "codes"];

type CodeOrder = { code: string; created_at: string; status: string; customer_name: string; code_discount: number };

function CodeUses({ code }: { code: string }) {
  const q = useQuery({
    queryKey: ["admin", "code-orders", code],
    queryFn: async () => {
      const { data, error } = await untypedFrom(supabase, "orders").select("code,created_at,status,customer_name,code_discount").eq("discount_code", code).order("created_at", { ascending: false }).limit(50);
      if (error) throw new Error(error.message);
      return (data ?? []) as CodeOrder[];
    },
  });
  if (q.isPending) return <p className="mt-2 text-xs text-muted-foreground">Cargando…</p>;
  if (q.error) return <p role="alert" className="mt-2 text-xs text-destructive">{q.error.message}</p>;
  if (!q.data.length) return <p className="mt-2 text-xs text-muted-foreground">Aún no se ha usado en pedidos.</p>;
  return (
    <ul className="mt-2 divide-y divide-border text-xs">
      {q.data.map((o) => (
        <li key={o.code} className="flex flex-wrap justify-between gap-2 py-1.5">
          <span>{o.code} · {new Date(o.created_at).toLocaleDateString("es-NI")} · {o.customer_name}</span>
          <span>{o.status} · −{formatCordobas(Number(o.code_discount || 0))}</span>
        </li>
      ))}
    </ul>
  );
}

export function CodesPanel() {
  const saved = useAdminSaved();
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<CodeKind>("percent");
  const [value, setValue] = useState("");
  const [min, setMin] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expires, setExpires] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await untypedFrom(supabase, "discount_codes").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Row[];
    },
  });

  const create = async () => {
    const clean = normalizeCode(code);
    const amount = Number(value);
    if (!clean) return setError("El código debe tener de 3 a 24 letras, números o guiones.");
    if (!(amount > 0) || (kind === "percent" && amount > 100)) return setError(kind === "percent" ? "El porcentaje debe estar entre 1 y 100." : "El monto debe ser mayor que cero.");
    const minAmount = min === "" ? 0 : Number(min);
    if (!(minAmount >= 0)) return setError("La compra mínima no es válida.");
    const uses = maxUses === "" ? null : Math.floor(Number(maxUses));
    if (uses !== null && !(uses > 0)) return setError("El límite de usos debe ser un número mayor que cero.");
    setError("");
    const { error } = await untypedFrom(supabase, "discount_codes").insert({
      code: clean, kind, value: amount, min_subtotal: minAmount, max_uses: uses,
      expires_at: expires ? new Date(`${expires}T23:59:59-06:00`).toISOString() : null,
    });
    if (reportError(error)) return;
    setCode(""); setValue(""); setMin(""); setMaxUses(""); setExpires("");
    saved([KEY], "Código creado");
  };

  const toggle = async (row: Row) => {
    const { error } = await untypedFrom(supabase, "discount_codes").update({ active: !row.active }).eq("id", row.id);
    if (!reportError(error)) saved([KEY], row.active ? "Código desactivado" : "Código activado");
  };

  return (
    <Panel title="Códigos de descuento">
      <div className="space-y-4 rounded-xl border border-border p-4">
        <h3 className="text-sm font-semibold">Nuevo código</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Código" htmlFor="cd-code" hint="Ejemplo: VERANO10. Usa algo difícil de adivinar."><input id="cd-code" className={inputCls} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={24} /></Field>
          <Field label="Tipo" htmlFor="cd-kind">
            <select id="cd-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as CodeKind)}>
              <option value="percent">Porcentaje</option>
              <option value="fixed">Monto fijo (C$)</option>
            </select>
          </Field>
          <Field label={kind === "percent" ? "Porcentaje" : "Monto en C$"} htmlFor="cd-value"><input id="cd-value" type="number" min={0} step="0.01" inputMode="decimal" className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} /></Field>
          <Field label="Compra mínima en C$ (opcional)" htmlFor="cd-min"><input id="cd-min" type="number" min={0} step="1" inputMode="decimal" className={inputCls} value={min} onChange={(e) => setMin(e.target.value)} /></Field>
          <Field label="Límite de usos (opcional)" htmlFor="cd-max"><input id="cd-max" type="number" min={1} step="1" inputMode="numeric" className={inputCls} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} /></Field>
          <Field label="Vence el (opcional)" htmlFor="cd-exp"><input id="cd-exp" type="date" className={inputCls} value={expires} onChange={(e) => setExpires(e.target.value)} /></Field>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="button" onClick={() => void create()} className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">Crear código</button>
      </div>

      <div className="mt-6">
        {isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p> : loadError ? (
          <p role="alert" className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
            Los códigos aún no están activados en la base de datos. Cuando se aplique la migración 0009 aparecerán aquí.
          </p>
        ) : !data?.length ? <p className="text-sm text-muted-foreground">Aún no hay códigos.</p> : (
          <ul className="space-y-3">
            {data.map((r) => {
              const expired = !!r.expires_at && new Date(r.expires_at) <= new Date();
              const exhausted = r.max_uses !== null && r.uses >= r.max_uses;
              const status = !r.active ? "Desactivado" : expired ? "Vencido" : exhausted ? "Agotado" : "Activo";
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-primary">{r.code} <span className="ml-2 text-xs font-normal text-muted-foreground">{status}</span></p>
                    <p>{describeCode(r.kind, Number(r.value))}{Number(r.min_subtotal) > 0 ? ` · desde ${formatCordobas(Number(r.min_subtotal))}` : ""}</p>
                    <p className="text-xs text-muted-foreground">Usos: {r.uses}{r.max_uses !== null ? ` de ${r.max_uses}` : ""}{r.expires_at ? ` · vence ${new Date(r.expires_at).toLocaleDateString("es-NI")}` : ""}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setOpen(open === r.code ? null : r.code)} className="h-10 rounded-lg border border-border px-3 text-xs font-semibold">{open === r.code ? "Ocultar pedidos" : "Ver pedidos"}</button>
                    <button type="button" onClick={() => void toggle(r)} className="h-10 rounded-lg border border-border px-3 text-xs font-semibold">{r.active ? "Desactivar" : "Activar"}</button>
                  </div>
                  {open === r.code && <div className="w-full"><CodeUses code={r.code} /></div>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}
