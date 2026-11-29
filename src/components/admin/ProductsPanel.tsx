import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCordobas, slugify } from "@/lib/format";
import { PREVIEW_PRODUCTS } from "@/lib/preview-data";
import { Field, inputCls, Panel, Toggle } from "./ui";
import { reportError, useAdminSaved } from "./hooks";
import { useAdminCategories } from "./CategoriesPanel";

type VariantRow = { id?: string; label: string; price: string; stock: string; active: boolean };
type ProductRow = {
  id?: string; name: string; slug: string; description: string; brand_id: string; category_id: string; subcategory_id: string;
  image_url: string; published: boolean; featured: boolean; sort_order: number; variants: VariantRow[];
};

const EMPTY: ProductRow = { name: "", slug: "", description: "", brand_id: "", category_id: "", subcategory_id: "", image_url: "", published: false, featured: false, sort_order: 0, variants: [{ label: "", price: "", stock: "", active: true }] };

function useAdminProducts() {
  return useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, product_variants(*)").order("sort_order").order("name");
      if (error) throw error;
      return data;
    },
  });
}

export function ProductsPanel() {
  const saved = useAdminSaved();
  const { data } = useAdminProducts();
  const { data: cats } = useAdminCategories();
  const { data: brands } = useQuery({ queryKey: ["admin", "brands"], queryFn: async () => (await supabase.from("brands").select("*").order("sort_order")).data ?? [] });
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [importing, setImporting] = useState(false);

  const importDrafts = async () => {
    setImporting(true);
    const catBySlug = new Map((cats ?? []).map((c) => [c.slug, c.id]));
    for (const p of PREVIEW_PRODUCTS) {
      const { data: row, error } = await supabase.from("products").insert({
        name: p.name, slug: `${p.slug}-borrador`, image_url: p.image, published: false, featured: false, sort_order: p.sortOrder,
        category_id: (p.categorySlug && catBySlug.get(p.categorySlug)) || null, subcategory_id: (p.subSlug && catBySlug.get(p.subSlug)) || null,
        description: null,
      }).select("id").single();
      if (error) { if (!error.message.includes("duplicate")) reportError(error); continue; }
      await supabase.from("product_variants").insert(p.variants.map((v, i) => ({ product_id: row.id, label: v.label, price: v.price, sort_order: i })));
    }
    setImporting(false);
    saved([["admin", "products"]], "Borradores importados (no publicados)");
  };

  return (
    <Panel title="Productos" actions={
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={importing} onClick={importDrafts}>Importar demostración como borradores</Button>
        <Button size="sm" onClick={() => setEditing({ ...EMPTY, variants: [...EMPTY.variants] })}>Nuevo producto</Button>
      </div>
    }>
      <p className="mb-4 text-sm text-muted-foreground">Solo los productos marcados como publicados y con al menos una presentación activa aparecen en la tienda. Mientras no haya ninguno, la tienda muestra la vista previa de diseño.</p>
      {!data?.length ? <p className="text-sm text-muted-foreground">Sin productos.</p> : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {data.map((p) => (
            <li key={p.id} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <div className="h-12 w-12 overflow-hidden rounded-md bg-muted">{p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {p.published ? "Publicado" : "Borrador"} · {p.product_variants.length} presentaciones
                  {p.product_variants[0] ? ` · desde ${formatCordobas(Math.min(...p.product_variants.map((v) => Number(v.price))))}` : ""}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setEditing({
                id: p.id, name: p.name, slug: p.slug, description: p.description ?? "", brand_id: p.brand_id ?? "", category_id: p.category_id ?? "", subcategory_id: p.subcategory_id ?? "",
                image_url: p.image_url ?? "", published: p.published, featured: p.featured, sort_order: p.sort_order,
                variants: [...p.product_variants].sort((a, b) => a.sort_order - b.sort_order).map((v) => ({ id: v.id, label: v.label, price: String(v.price), stock: v.stock === null ? "" : String(v.stock), active: v.active })),
              })}>Editar</Button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto border-border bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Editar producto" : "Nuevo producto"}</DialogTitle>
            <DialogDescription>Verifica nombre, presentación y precio antes de publicar.</DialogDescription>
          </DialogHeader>
          {editing && <ProductForm initial={editing} cats={cats ?? []} brands={brands ?? []} onDone={() => { setEditing(null); saved([["admin", "products"]]); }} />}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function ProductForm({ initial, cats, brands, onDone }: { initial: ProductRow; cats: { id: string; name: string; parent_id: string | null }[]; brands: { id: string; name: string }[]; onDone: () => void }) {
  const [p, setP] = useState<ProductRow>(initial);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const parents = cats.filter((c) => !c.parent_id);
  const subs = cats.filter((c) => c.parent_id && c.parent_id === p.category_id);
  const setV = (i: number, patch: Partial<VariantRow>) => setP({ ...p, variants: p.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = p.name.trim().slice(0, 150);
    const slug = slugify(p.slug || name);
    const variants = p.variants.filter((v) => v.label.trim() || v.price.trim());
    if (!name || !slug) return setErr("Escribe el nombre del producto.");
    if (p.image_url && !p.image_url.startsWith("https://")) return setErr("La imagen debe ser un enlace https.");
    for (const v of variants) {
      const price = Number(v.price);
      if (!v.label.trim() || !Number.isFinite(price) || price < 0) return setErr("Cada presentación necesita nombre y precio válido.");
      if (v.stock && (!Number.isInteger(Number(v.stock)) || Number(v.stock) < 0)) return setErr("El inventario debe ser un número entero o quedar vacío.");
    }
    if (p.published && variants.filter((v) => v.active).length === 0) return setErr("Para publicar, agrega al menos una presentación activa.");
    setBusy(true);
    const payload = {
      name, slug, description: p.description.trim().slice(0, 4000) || null, brand_id: p.brand_id || null, category_id: p.category_id || null,
      subcategory_id: p.subcategory_id || null, image_url: p.image_url.trim() || null, published: p.published, featured: p.featured, sort_order: p.sort_order, updated_at: new Date().toISOString(),
    };
    const res = p.id ? await supabase.from("products").update(payload).eq("id", p.id).select("id").single() : await supabase.from("products").insert(payload).select("id").single();
    if (res.error) { setBusy(false); return setErr(res.error.message.includes("duplicate") ? "Ya existe un producto con ese identificador." : "No se pudo guardar."); }
    const productId = res.data.id;
    const keepIds = variants.filter((v) => v.id).map((v) => v.id!);
    const removed = initial.variants.filter((v) => v.id && !keepIds.includes(v.id)).map((v) => v.id!);
    if (removed.length) await supabase.from("product_variants").delete().in("id", removed);
    for (const [i, v] of variants.entries()) {
      const row = { product_id: productId, label: v.label.trim().slice(0, 100), price: Number(v.price), stock: v.stock === "" ? null : Number(v.stock), active: v.active, sort_order: i };
      const { error } = v.id ? await supabase.from("product_variants").update(row).eq("id", v.id) : await supabase.from("product_variants").insert(row);
      if (error) { setBusy(false); return setErr("No se pudo guardar una presentación."); }
    }
    setBusy(false);
    onDone();
  };

  const remove = async () => {
    if (!p.id || !window.confirm("¿Eliminar este producto?")) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (!error) onDone(); else setErr("No se pudo eliminar.");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="p-name"><input id="p-name" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} className={inputCls} required /></Field>
        <Field label="Identificador en la URL" htmlFor="p-slug" hint="Se genera del nombre si lo dejas vacío"><input id="p-slug" value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} className={inputCls} /></Field>
        <Field label="Marca" htmlFor="p-brand"><select id="p-brand" value={p.brand_id} onChange={(e) => setP({ ...p, brand_id: e.target.value })} className={inputCls}><option value="">Sin marca</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
        <Field label="Imagen (enlace https)" htmlFor="p-img"><input id="p-img" value={p.image_url} onChange={(e) => setP({ ...p, image_url: e.target.value })} className={inputCls} placeholder="https://…" /></Field>
        <Field label="Categoría" htmlFor="p-cat"><select id="p-cat" value={p.category_id} onChange={(e) => setP({ ...p, category_id: e.target.value, subcategory_id: "" })} className={inputCls}><option value="">Sin categoría</option>{parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Tipo" htmlFor="p-sub"><select id="p-sub" value={p.subcategory_id} onChange={(e) => setP({ ...p, subcategory_id: e.target.value })} className={inputCls} disabled={subs.length === 0}><option value="">—</option>{subs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      </div>
      <Field label="Descripción" htmlFor="p-desc"><textarea id="p-desc" rows={4} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} className="w-full rounded-lg border border-border bg-background p-3 text-sm" /></Field>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Presentaciones (sabor/tamaño), precio C$ e inventario</legend>
        <ul className="space-y-2">
          {p.variants.map((v, i) => (
            <li key={v.id ?? `n${i}`} className="grid grid-cols-2 gap-2 sm:grid-cols-[1.5fr_1fr_1fr_auto_auto] sm:items-center">
              <input aria-label="Presentación" placeholder="Presentación" value={v.label} onChange={(e) => setV(i, { label: e.target.value })} className={`${inputCls} col-span-2 sm:col-span-1`} />
              <input aria-label="Precio" placeholder="Precio" inputMode="decimal" value={v.price} onChange={(e) => setV(i, { price: e.target.value })} className={inputCls} />
              <input aria-label="Inventario" placeholder="Inventario (opcional)" inputMode="numeric" value={v.stock} onChange={(e) => setV(i, { stock: e.target.value })} className={inputCls} />
              <Toggle id={`va-${i}`} checked={v.active} onChange={(a) => setV(i, { active: a })} label="Activa" />
              <Button type="button" size="sm" variant="outline" onClick={() => setP({ ...p, variants: p.variants.filter((_, j) => j !== i) })}>Quitar</Button>
            </li>
          ))}
        </ul>
        <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => setP({ ...p, variants: [...p.variants, { label: "", price: "", stock: "", active: true }] })}>Agregar presentación</Button>
      </fieldset>
      <div className="flex flex-wrap gap-4">
        <Toggle id="p-pub" checked={p.published} onChange={(v) => setP({ ...p, published: v })} label="Publicado en la tienda" />
        <Toggle id="p-feat" checked={p.featured} onChange={(v) => setP({ ...p, featured: v })} label="Destacado en inicio" />
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        {p.id ? <Button type="button" variant="outline" onClick={remove}>Eliminar</Button> : <span />}
        <Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button>
      </div>
    </form>
  );
}
