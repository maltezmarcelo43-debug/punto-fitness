import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CHANNEL_LABELS, channelHref } from "@/lib/channels";
import type { ChannelKey } from "@/lib/types";
import { Field, inputCls, Panel, Toggle } from "./ui";
import { reportError, useAdminSaved } from "./hooks";

const HINTS: Record<ChannelKey, string> = {
  whatsapp: "Número con prefijo +505, por ejemplo +505 8888 8888",
  instagram: "Enlace https://instagram.com/…",
  facebook: "Enlace https://facebook.com/…",
  tiktok: "Enlace https://tiktok.com/@…",
  email: "Correo de atención",
};

export function ChannelsPanel() {
  const saved = useAdminSaved();
  const { data } = useQuery({
    queryKey: ["admin", "channels"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contact_channels").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  return (
    <Panel title="Canales de contacto">
      <ul className="space-y-3">
        {(data ?? []).map((c) => <ChannelRow key={c.key} row={c} onSaved={() => saved([["admin", "channels"]])} />)}
      </ul>
    </Panel>
  );
}

function ChannelRow({ row, onSaved }: { row: { key: string; value: string; enabled: boolean }; onSaved: () => void }) {
  const key = row.key as ChannelKey;
  const [value, setValue] = useState(row.value);
  const [enabled, setEnabled] = useState(row.enabled);
  const valid = !value.trim() || channelHref({ key, value, enabled: true }) !== null;
  return (
    <li className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-[140px_1fr_auto_auto] md:items-center">
      <span className="font-semibold">{CHANNEL_LABELS[key]}</span>
      <div>
        <input aria-label={`Valor de ${CHANNEL_LABELS[key]}`} value={value} onChange={(e) => setValue(e.target.value.slice(0, 300))} placeholder={HINTS[key]} className={inputCls} />
        {!valid && <p className="mt-1 text-xs text-destructive">Formato no válido. {HINTS[key]}</p>}
      </div>
      <Toggle id={`ch-${key}`} checked={enabled} onChange={setEnabled} label="Activo" />
      <Button size="sm" disabled={!valid || (enabled && !value.trim())} onClick={async () => {
        const { error } = await supabase.from("contact_channels").update({ value: value.trim(), enabled }).eq("key", key);
        if (!reportError(error)) onSaved();
      }}>Guardar</Button>
    </li>
  );
}

export function SettingsPanel() {
  const saved = useAdminSaved();
  const { data } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_settings").select("*");
      if (error) throw error;
      return data;
    },
  });
  const band = (data?.find((s) => s.key === "brand_band")?.value ?? {}) as Record<string, unknown>;
  const cat = (data?.find((s) => s.key === "catalog")?.value ?? {}) as Record<string, unknown>;
  const [enabled, setEnabled] = useState(true);
  const [duration, setDuration] = useState(30);
  const [pageSize, setPageSize] = useState(8);
  useEffect(() => {
    if (!data) return;
    setEnabled(band["enabled"] !== false);
    setDuration(Number(band["duration_seconds"]) || 30);
    setPageSize(Number(cat["page_size"]) || 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  return (
    <Panel title="Ajustes de la tienda">
      <div className="grid gap-4 md:grid-cols-3">
        <Toggle id="set-band" checked={enabled} onChange={setEnabled} label="Mostrar banda de marcas" />
        <Field label="Duración de una vuelta (segundos, 8–120)" htmlFor="set-dur"><input id="set-dur" type="number" min={8} max={120} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputCls} /></Field>
        <Field label="Productos por página (4–48)" htmlFor="set-ps"><input id="set-ps" type="number" min={4} max={48} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className={inputCls} /></Field>
      </div>
      <Button className="mt-4" onClick={async () => {
        const d = Math.min(120, Math.max(8, Math.round(duration || 30)));
        const p = Math.min(48, Math.max(4, Math.round(pageSize || 8)));
        const { error } = await supabase.from("store_settings").upsert([
          { key: "brand_band", value: { enabled, duration_seconds: d } },
          { key: "catalog", value: { page_size: p } },
        ]);
        if (!reportError(error)) saved([["admin", "settings"]]);
      }}>Guardar ajustes</Button>
    </Panel>
  );
}
