import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/format";
import { inputCls, Panel, Toggle } from "./ui";
import { reportError, useAdminSaved } from "./hooks";

export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

type Row = { id?: string; name: string; slug: string; parent_id: string | null; sort_order: number; published: boolean };

export function CategoriesPanel() {
  const saved = useAdminSaved();
  const { data } = useAdminCategories();
  const parents = (data ?? []).filter((c) => !c.parent_id);
  const save = async (r: Row) => {
    const name = r.name.trim().slice(0, 60);
    if (!name) return;
    const payload = { name, slug: slugify(r.slug || name), parent_id: r.parent_id, sort_order: r.sort_order, published: r.published };
    const { error } = r.id ? await supabase.from("categories").update(payload).eq("id", r.id) : await supabase.from("categories").insert(payload);
    if (!reportError(error)) saved([["admin", "categories"]]);
  };
  return (
    <Panel title="Categorías y tipos">
      <p className="mb-4 text-sm text-muted-foreground">Un tipo es una categoría con categoría principal (por ejemplo, Proteínas → Aislada).</p>
      <ul className="space-y-3">
        {[...(data ?? []), null].map((c) => (
          <CatRow key={c?.id ?? "new"} parents={parents} initial={c ?? { name: "", slug: "", parent_id: null, sort_order: 0, published: true }} onSave={save}
            onDelete={c ? async () => { if (!window.confirm('¿Eliminar esta categoría?')) return; const { error } = await supabase.from("categories").delete().eq("id", c.id); if (!reportError(error)) saved([["admin", "categories"]], "Eliminada"); } : undefined} />
        ))}
      </ul>
    </Panel>
  );
}

function CatRow({ initial, parents, onSave, onDelete }: { initial: Row; parents: { id: string; name: string }[]; onSave: (r: Row) => void; onDelete?: (() => void) | undefined }) {
  const [r, setR] = useState<Row>(initial);
  const id = initial.id ?? "new";
  return (
    <li className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-[1fr_1fr_1fr_80px_auto_auto] md:items-center">
      <input aria-label="Nombre" placeholder="Nombre" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} className={inputCls} />
      <input aria-label="Identificador en la URL" placeholder="identificador" value={r.slug} onChange={(e) => setR({ ...r, slug: e.target.value })} className={inputCls} />
      <select aria-label="Categoría principal" value={r.parent_id ?? ""} onChange={(e) => setR({ ...r, parent_id: e.target.value || null })} className={inputCls}>
        <option value="">— Principal —</option>
        {parents.filter((p) => p.id !== initial.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input aria-label="Orden" type="number" value={r.sort_order} onChange={(e) => setR({ ...r, sort_order: Number(e.target.value) || 0 })} className={inputCls} />
      <Toggle id={`cp-${id}`} checked={r.published} onChange={(v) => setR({ ...r, published: v })} label="Visible" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave(r)}>{initial.id ? "Guardar" : "Agregar"}</Button>
        {onDelete && <Button size="sm" variant="outline" onClick={onDelete}>Eliminar</Button>}
      </div>
    </li>
  );
}
