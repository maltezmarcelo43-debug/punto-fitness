import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { inputCls, Panel, Toggle } from "./ui";
import { reportError, useAdminSaved } from "./hooks";

type Row = { id?: string; name: string; logo_url: string | null; description?: string | null; sort_order: number; published: boolean };

export function BrandsPanel() {
  const saved = useAdminSaved();
  const { data } = useQuery({
    queryKey: ["admin", "brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const [draft, setDraft] = useState<Row>({ name: "", logo_url: "", sort_order: 0, published: true });

  const save = async (r: Row) => {
    const name = r.name.trim().slice(0, 80);
    if (!name) return;
    const logo = r.logo_url?.trim() || null;
    if (logo && !logo.startsWith("https://")) return void reportError({ message: "logo" });
    const payload = { name, logo_url: logo, description: r.description?.trim() || null, sort_order: r.sort_order, published: r.published };
    const { error } = r.id ? await supabase.from("brands").update(payload).eq("id", r.id) : await supabase.from("brands").insert(payload);
    if (!reportError(error)) { saved([["admin", "brands"]]); if (!r.id) setDraft({ name: "", logo_url: "", sort_order: 0, published: true }); }
  };

  return (
    <Panel title="Marcas">
      <p className="mb-4 text-sm text-muted-foreground">Solo marcas reales que vendas. Logo opcional: enlace https a una imagen autorizada. Las marcas publicadas aparecen en la banda del inicio y en Nuestras marcas. Sin marcas publicadas: «Próximamente: nuestras marcas».</p>
      <ul className="space-y-3">
        {[...(data ?? []), null].map((b) => <BrandRow key={b?.id ?? "new"} initial={b ?? draft} onSave={save} onDelete={b ? async () => {
          const { error } = await supabase.from("brands").delete().eq("id", b.id);
          if (!reportError(error)) saved([["admin", "brands"]], "Eliminada");
        } : undefined} />)}
      </ul>
    </Panel>
  );
}

function BrandRow({ initial, onSave, onDelete }: { initial: Row; onSave: (r: Row) => void; onDelete?: (() => void) | undefined }) {
  const [r, setR] = useState<Row>(initial);
  const id = initial.id ?? "new";
  return (
    <li className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-[1fr_1.5fr_80px_auto_auto] md:items-center">
      <input aria-label="Nombre" placeholder="Nombre de la marca" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} className={inputCls} />
      <input aria-label="URL del logo" placeholder="https://… (opcional)" value={r.logo_url ?? ""} onChange={(e) => setR({ ...r, logo_url: e.target.value })} className={inputCls} />
      <div className="md:col-span-5 md:row-start-2"><label htmlFor={`brand-description-${id}`} className="mb-1 block text-sm font-semibold">Descripción</label><textarea id={`brand-description-${id}`} value={r.description ?? ""} onChange={(e) => setR({ ...r, description: e.target.value })} rows={3} className={inputCls} /></div>
      <input aria-label="Orden" type="number" value={r.sort_order} onChange={(e) => setR({ ...r, sort_order: Number(e.target.value) || 0 })} className={inputCls} />
      <Toggle id={`bp-${id}`} checked={r.published} onChange={(v) => setR({ ...r, published: v })} label="Publicada" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave(r)}>{initial.id ? "Guardar" : "Agregar"}</Button>
        {onDelete && <Button size="sm" variant="outline" onClick={onDelete}>Eliminar</Button>}
      </div>
    </li>
  );
}
