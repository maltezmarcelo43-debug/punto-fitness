import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Save, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { formatCordobas } from "@/lib/format";
import { fullRedeemPoints } from "@/lib/loyalty";
import { parseRewards, rewardItems, serializeRewards, type RewardsConfig } from "@/lib/rewards";
import { stripAccents } from "@/lib/search";
import type { Product, Variant } from "@/lib/types";
import { useAdminDirty, useAdminSaved, reportError } from "./hooks";
import { Field, Panel, inputCls } from "./ui";

/** Admin → Recompensas: choose which published presentations appear in the rewards catalog of "Mis puntos". */
export function RewardsPanel() {
  const settings = useQuery({
    queryKey: ["admin", "rewards"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_settings").select("value").eq("key", "rewards").maybeSingle();
      if (error) throw error;
      return parseRewards(data?.value);
    },
  });
  const store = useQuery(storefrontQuery);
  if (settings.isPending || store.isPending) return <p>Cargando recompensas…</p>;
  if (settings.error) return <p role="alert" className="text-destructive">{settings.error.message}</p>;
  return <RewardsForm initial={settings.data} products={store.data?.products ?? []} />;
}

type Entry = { product: Product; variant: Variant };
const fold = (s: string) => stripAccents(s).toLowerCase();

function RewardsForm({ initial, products }: { initial: RewardsConfig; products: Product[] }) {
  const saved = useAdminSaved();
  const [form, setForm] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  useAdminDirty(JSON.stringify(form) !== JSON.stringify(baseline));

  const all: Entry[] = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })));
  const byId = new Map(all.map((e) => [e.variant.id, e]));
  const chosen = form.variantIds.map((id) => ({ id, entry: byId.get(id) }));
  const available = all.filter((e) => !form.variantIds.includes(e.variant.id) && (!q.trim() || fold(`${e.product.name} ${e.product.brand ?? ""} ${e.variant.label}`).includes(fold(q.trim()))));
  const preview = rewardItems(products, form);

  const move = (index: number, delta: number) => setForm((f) => {
    const ids = [...f.variantIds];
    const target = index + delta;
    if (target < 0 || target >= ids.length) return f;
    [ids[index], ids[target]] = [ids[target] as string, ids[index] as string];
    return { ...f, variantIds: ids };
  });

  const row = (e: Entry) => (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-product-stage">
        {e.product.image && <img src={e.product.image} alt="" className="h-full w-full object-contain p-1" />}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{e.product.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {e.variant.label} · {formatCordobas(e.variant.price)} · <span className="font-semibold text-primary">{fullRedeemPoints(e.variant.price)} pts</span>
          {e.variant.stock === 0 && " · agotado (no se muestra)"}
        </p>
      </div>
    </div>
  );

  return (
    <Panel title="Recompensas">
      <form
        className="space-y-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          const clean: RewardsConfig = { ...form, title: form.title.trim() || "Recompensas", intro: form.intro.trim() };
          const { error } = await supabase.from("store_settings").upsert([{ key: "rewards", value: serializeRewards(clean) }]);
          setBusy(false);
          if (reportError(error)) return;
          const next = parseRewards(serializeRewards(clean));
          setForm(next);
          setBaseline(next);
          saved([["admin", "rewards"]], "Recompensas guardadas");
        }}
      >
        <p className="text-sm text-muted-foreground">
          Estos productos aparecen como catálogo canjeable en «Mis puntos». Los puntos de cada producto se calculan con la regla de la tienda (1 punto = C$ 5), la misma que se aplica al confirmar el pedido.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Título" htmlFor="rw-title">
            <input id="rw-title" className={inputCls} maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Texto de introducción" htmlFor="rw-intro">
            <input id="rw-intro" className={inputCls} maxLength={240} value={form.intro} onChange={(e) => setForm({ ...form, intro: e.target.value })} />
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold">¿Qué productos se muestran?</legend>
          {([
            ["all", "Todos los productos publicados con stock (ordenados de menos a más puntos)"],
            ["custom", "Solo los que yo elija, en el orden que yo defina"],
          ] as const).map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="rw-mode" value={value} checked={form.mode === value} onChange={() => setForm({ ...form, mode: value })} className="h-4 w-4 accent-[var(--color-primary)]" />
              {label}
            </label>
          ))}
        </fieldset>

        {form.mode === "custom" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section>
              <h3 className="mb-2 text-sm font-bold">Recompensas elegidas ({chosen.length})</h3>
              {chosen.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">Agrega productos desde la lista de la derecha.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {chosen.map(({ id, entry }, i) => (
                    <li key={id} className="flex items-center gap-2 p-2">
                      {entry ? row(entry) : <p className="flex-1 text-sm text-muted-foreground">Presentación ya no publicada (no se mostrará)</p>}
                      <Button type="button" variant="ghost" size="icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="Bajar" disabled={i === chosen.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="Quitar" onClick={() => setForm((f) => ({ ...f, variantIds: f.variantIds.filter((x) => x !== id) }))}><X /></Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-sm font-bold">Productos disponibles</h3>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <label htmlFor="rw-search" className="sr-only">Buscar productos</label>
                <input id="rw-search" type="search" className={`${inputCls} pl-9`} placeholder="Buscar por nombre, marca o sabor" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              {available.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No hay más productos publicados para agregar.</p>
              ) : (
                <ul className="max-h-[480px] divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {available.map((e) => (
                    <li key={e.variant.id} className="flex items-center gap-2 p-2">
                      {row(e)}
                      <Button type="button" variant="outline" size="sm" onClick={() => setForm((f) => ({ ...f, variantIds: [...f.variantIds, e.variant.id] }))}><Plus /> Agregar</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          Se mostrarán <span className="font-semibold text-foreground">{preview.length}</span> {preview.length === 1 ? "recompensa" : "recompensas"} en «Mis puntos». Solo aparecen productos publicados, con precio y con stock.
        </p>
        <Button type="submit" disabled={busy}><Save /> {busy ? "Guardando…" : "Guardar recompensas"}</Button>
      </form>
    </Panel>
  );
}
