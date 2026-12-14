import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatCordobas } from "@/lib/format";
import { untypedFrom } from "@/lib/untyped-rpc";
import { codeDiscount, describeCode, type CodeKind } from "@/lib/discount-codes";
import { countBundleUses, type BundleUseOrder } from "@/lib/bundles";
import { Field, Panel, inputCls } from "./ui";
import { reportError, useAdminSaved } from "./hooks";
import { useAdminProducts } from "./ProductsPanel";
import { MediaUpload } from "./MediaUpload";

type Row = { id: string; name: string; description: string | null; image_url: string | null; discount_kind: CodeKind; discount_value: number; active: boolean; bundle_items: { variant_id: string; quantity: number }[] | null };
type Piece = { variantId: string; quantity: number };
const KEY = ["admin", "bundles"];

export function BundlesPanel() {
  const saved = useAdminSaved();
  const products = useAdminProducts();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [kind, setKind] = useState<CodeKind>("percent");
  const [value, setValue] = useState("");
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [pickProduct, setPickProduct] = useState("");
  const [pickVariant, setPickVariant] = useState("");
  const [pickQty, setPickQty] = useState("1");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const list = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await untypedFrom(supabase, "bundles").select("*, bundle_items(variant_id, quantity)").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Row[];
    },
  });
  const usage = useQuery({
    queryKey: ["admin", "bundle-usage"],
    queryFn: async () => {
      const { data, error } = await untypedFrom(supabase, "orders").select("status,bundle_names").not("bundle_names", "is", null).limit(1000);
      if (error) throw new Error(error.message);
      return (data ?? []) as BundleUseOrder[];
    },
    retry: false,
  });

  const catalog = (products.data ?? []).filter((p) => p.published);
  const variantInfo = (variantId: string) => {
    for (const p of products.data ?? []) {
      const v = p.product_variants.find((x) => x.id === variantId);
      if (v) return { product: p.name, label: v.label, price: Number(v.price), active: v.active && p.published };
    }
    return null;
  };
  const fullPrice = pieces.reduce((sum, pc) => sum + Math.round((variantInfo(pc.variantId)?.price ?? 0) * 100) * pc.quantity, 0) / 100;
  const amount = Number(value);
  const discount = amount > 0 ? codeDiscount(kind, amount, fullPrice) : 0;

  const reset = () => {
    setEditingId(null); setDraftId(crypto.randomUUID()); setName(""); setDescription(""); setImage(""); setKind("percent"); setValue(""); setPieces([]);
    setPickProduct(""); setPickVariant(""); setPickQty("1"); setError("");
  };

  const addPiece = () => {
    const qty = Math.floor(Number(pickQty));
    if (!pickVariant) return setError("Elige el producto y su presentación.");
    if (!(qty >= 1 && qty <= 20)) return setError("La cantidad debe estar entre 1 y 20.");
    if (pieces.some((p) => p.variantId === pickVariant)) return setError("Esa presentación ya está en el combo.");
    setError("");
    setPieces([...pieces, { variantId: pickVariant, quantity: qty }]);
    setPickVariant(""); setPickQty("1");
  };

  const save = async () => {
    const clean = name.trim();
    if (clean.length < 2) return setError("Escribe un nombre para el combo.");
    if (pieces.length < 2) return setError("Un combo necesita al menos 2 presentaciones.");
    if (!(amount > 0) || (kind === "percent" && amount > 100)) return setError(kind === "percent" ? "El porcentaje debe estar entre 1 y 100." : "El monto debe ser mayor que cero.");
    if (!(discount > 0)) return setError("El descuento no puede ser cero.");
    setError("");
    setBusy(true);
    const body = { name: clean, description: description.trim() || null, image_url: image.trim() || null, discount_kind: kind, discount_value: amount };
    const itemRows = (id: string) => pieces.map((p) => ({ bundle_id: id, variant_id: p.variantId, quantity: p.quantity }));
    let id = editingId;
    if (id) {
      const { error } = await untypedFrom(supabase, "bundles").update(body).eq("id", id);
      if (reportError(error)) return setBusy(false);
      const del = await untypedFrom(supabase, "bundle_items").delete().eq("bundle_id", id);
      if (reportError(del.error)) return setBusy(false);
    } else {
      const created = await untypedFrom(supabase, "bundles").insert(body).select("id");
      if (reportError(created.error)) return setBusy(false);
      id = (created.data as { id: string }[] | null)?.[0]?.id ?? null;
      if (!id) { setError("No se pudo crear el combo."); return setBusy(false); }
    }
    const ins = await untypedFrom(supabase, "bundle_items").insert(itemRows(id));
    if (reportError(ins.error)) {
      if (!editingId) await untypedFrom(supabase, "bundles").delete().eq("id", id);
      return setBusy(false);
    }
    setBusy(false);
    reset();
    saved([KEY, ["storefront", "bundles"]], editingId ? "Combo actualizado" : "Combo creado");
  };

  const edit = (r: Row) => {
    setEditingId(r.id); setName(r.name); setDescription(r.description ?? ""); setImage(r.image_url ?? ""); setKind(r.discount_kind); setValue(String(r.discount_value));
    setPieces((r.bundle_items ?? []).map((i) => ({ variantId: i.variant_id, quantity: i.quantity }))); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggle = async (r: Row) => {
    const { error } = await untypedFrom(supabase, "bundles").update({ active: !r.active }).eq("id", r.id);
    if (!reportError(error)) saved([KEY, ["storefront", "bundles"]], r.active ? "Combo desactivado" : "Combo activado");
  };
  const remove = async (r: Row) => {
    if (!window.confirm(`¿Eliminar el combo "${r.name}"? Los pedidos ya hechos no cambian.`)) return;
    const { error } = await untypedFrom(supabase, "bundles").delete().eq("id", r.id);
    if (!reportError(error)) saved([KEY, ["storefront", "bundles"]], "Combo eliminado");
  };

  const pickedProduct = catalog.find((p) => p.id === pickProduct);

  return (
    <Panel title="Combos">
      <div className="space-y-4 rounded-xl border border-border p-4">
        <h3 className="text-sm font-semibold">{editingId ? "Editar combo" : "Nuevo combo"}</h3>
        <p className="text-xs text-muted-foreground">El descuento se aplica solo cuando el carrito trae el combo completo. Se muestra en la tienda y se calcula al confirmar el pedido.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre del combo" htmlFor="bd-name"><input id="bd-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
          <Field label="Descripción corta (opcional)" htmlFor="bd-desc"><input id="bd-desc" className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} /></Field>
          <Field label="Tipo de descuento" htmlFor="bd-kind">
            <select id="bd-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as CodeKind)}>
              <option value="percent">Porcentaje</option>
              <option value="fixed">Monto fijo (C$)</option>
            </select>
          </Field>
          <Field label={kind === "percent" ? "Porcentaje" : "Monto en C$"} htmlFor="bd-value"><input id="bd-value" type="number" min={0} step="0.01" inputMode="decimal" className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        </div>

        <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
          <MediaUpload entity="home" entityId={editingId ?? draftId} label="Foto del combo" value={image} onChange={setImage} onBusy={setUploading} />
          <p className="text-xs text-muted-foreground">Tamaño fijo 1080 × 810 px (4:3). En la tienda la foto no se toca: solo el botón amarillo «Agregar», que se coloca abajo a la derecha. Deja libre esa esquina. Sin foto, el combo se muestra como tarjeta de texto.</p>
        </div>

        <div className="space-y-3 rounded-lg border border-dashed border-border p-3">
          <p className="text-sm font-semibold">Productos del combo</p>
          {pieces.length === 0 ? <p className="text-xs text-muted-foreground">Aún no agregas productos.</p> : (
            <ul className="divide-y divide-border text-sm">
              {pieces.map((pc) => {
                const info = variantInfo(pc.variantId);
                return (
                  <li key={pc.variantId} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0">{pc.quantity} × {info ? `${info.product} (${info.label})` : "Producto no encontrado"}{info && !info.active ? " · oculto" : ""}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-muted-foreground">{info ? formatCordobas(info.price * pc.quantity) : ""}</span>
                      <button type="button" aria-label="Quitar del combo" className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted" onClick={() => setPieces(pieces.filter((x) => x.variantId !== pc.variantId))}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
            <select aria-label="Producto" className={inputCls} value={pickProduct} onChange={(e) => { setPickProduct(e.target.value); setPickVariant(""); }}>
              <option value="">Producto…</option>
              {catalog.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select aria-label="Presentación" className={inputCls} value={pickVariant} onChange={(e) => setPickVariant(e.target.value)} disabled={!pickedProduct}>
              <option value="">Presentación…</option>
              {(pickedProduct?.product_variants ?? []).filter((v) => v.active).map((v) => <option key={v.id} value={v.id}>{v.label} · {formatCordobas(Number(v.price))}</option>)}
            </select>
            <input aria-label="Cantidad" type="number" min={1} max={20} className={inputCls} value={pickQty} onChange={(e) => setPickQty(e.target.value)} />
            <button type="button" onClick={addPiece} className="inline-flex h-11 items-center justify-center gap-1 rounded-lg border border-border px-3 text-sm font-semibold hover:border-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Agregar</button>
          </div>
        </div>

        {fullPrice > 0 && (
          <p className="text-sm">
            Precio normal <strong>{formatCordobas(fullPrice)}</strong>
            {discount > 0 && <> · precio del combo <strong className="text-primary">{formatCordobas(fullPrice - discount)}</strong> (ahorro {formatCordobas(discount)})</>}
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || uploading} onClick={() => void save()} className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Guardando…" : uploading ? "Subiendo foto…" : editingId ? "Guardar cambios" : "Crear combo"}</button>
          {(editingId || name || pieces.length > 0 || image) && <button type="button" onClick={reset} className="h-11 rounded-lg border border-border px-5 text-sm font-semibold">Cancelar</button>}
        </div>
      </div>

      <div className="mt-6">
        {list.isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p> : list.error ? (
          <p role="alert" className="rounded-lg border border-border p-4 text-sm text-muted-foreground">Los combos aún no están activados en la base de datos. Cuando se aplique la migración 0010 aparecerán aquí.</p>
        ) : !list.data?.length ? <p className="text-sm text-muted-foreground">Aún no hay combos.</p> : (
          <ul className="space-y-3">
            {list.data.map((r) => {
              const used = countBundleUses(usage.data ?? [], r.name);
              const full = (r.bundle_items ?? []).reduce((s, i) => s + Math.round((variantInfo(i.variant_id)?.price ?? 0) * 100) * i.quantity, 0) / 100;
              const off = codeDiscount(r.discount_kind, Number(r.discount_value), full);
              return (
                <li key={r.id} className="rounded-lg border border-border p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-primary">{r.name} <span className="ml-2 text-xs font-normal text-muted-foreground">{r.active ? "Activo" : "Desactivado"}{r.image_url ? " · con foto" : " · sin foto"}</span></p>
                      {r.description && <p className="text-muted-foreground">{r.description}</p>}
                      <p>{describeCode(r.discount_kind, Number(r.discount_value))}{full > 0 ? ` · ${formatCordobas(full - off)} en vez de ${formatCordobas(full)}` : ""}</p>
                      <ul className="mt-1 text-xs text-muted-foreground">
                        {(r.bundle_items ?? []).map((i) => { const info = variantInfo(i.variant_id); return <li key={i.variant_id}>{i.quantity} × {info ? `${info.product} (${info.label})` : "producto eliminado"}</li>; })}
                      </ul>
                      <p className="mt-1 text-xs text-muted-foreground">{usage.error ? "Ventas: se verán cuando se aplique la migración." : `Vendido en ${used.orders} ${used.orders === 1 ? "pedido" : "pedidos"} (${used.sets} ${used.sets === 1 ? "combo" : "combos"}), sin contar cancelados.`}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => edit(r)} className="h-10 rounded-lg border border-border px-3 text-xs font-semibold">Editar</button>
                      <button type="button" onClick={() => void toggle(r)} className="h-10 rounded-lg border border-border px-3 text-xs font-semibold">{r.active ? "Desactivar" : "Activar"}</button>
                      <button type="button" onClick={() => void remove(r)} className="h-10 rounded-lg border border-border px-3 text-xs font-semibold text-destructive">Eliminar</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}
