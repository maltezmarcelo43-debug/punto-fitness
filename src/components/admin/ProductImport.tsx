import { useState } from 'react';
import { ArrowLeft, Copy, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { IMPORT_TEMPLATE, parseImport, type ImportCtx, type ImportRow } from '@/lib/product-import';
import { Panel } from './ui';
import { writeManyExtras } from './extras-store';
import type { ProductExtras } from '@/lib/product-extras';

export function ProductImport({ ctx, onCancel, onDone }: { ctx: ImportCtx; onCancel: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [fatal, setFatal] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string[]>([]);
  const ok = (rows ?? []).filter((r) => !r.error);

  const review = () => { const r = parseImport(text, ctx); setFatal(r.fatal ?? ''); setRows(r.fatal ? null : r.rows); setReport([]); };
  const run = async () => {
    setBusy(true); const failed: string[] = []; const extras: Record<string, ProductExtras> = {}; let created = 0;
    for (const r of ok) {
      if (!r.product || !r.variants) continue;
      const { error } = await supabase.rpc('save_admin_product', {
        _product: { ...r.product, image_url: '', gallery: [], published: false, featured: false, sort_order: 0 },
        _variants: r.variants,
      });
      if (error) { failed.push(`${r.name}: ${error.message.includes('duplicate') ? 'el identificador ya existe' : error.message}`); continue; }
      created++; if (r.extras) extras[r.product.id] = r.extras;
    }
    let extrasFailed = false;
    if (Object.keys(extras).length) { try { await writeManyExtras(extras); } catch { extrasFailed = true; } }
    setBusy(false);
    if (extrasFailed) failed.push('Los productos se crearon, pero no se pudieron guardar etiquetas/beneficios. Edítalos para agregarlos.');
    if (failed.length) { setReport(failed); toast.error(`${created} creados, ${failed.length} con problemas`); } else { toast.success(`${created} productos creados como borrador`); }
    if (created > 0 && failed.length === 0) onDone();
    else if (created > 0) setRows(null);
  };

  return <Panel title="Importar productos" actions={<Button variant="ghost" onClick={onCancel} disabled={busy}><ArrowLeft /> Productos</Button>}>
    <p className="mb-3 text-sm text-muted-foreground">Pega el JSON que te dio la IA. Se crean como <b>borradores sin foto</b>: después subes la foto y publicas cada uno. Marca, categoría y tipo deben llamarse igual que en el admin.</p>
    <div className="mb-3"><Button type="button" variant="outline" size="sm" onClick={() => { void navigator.clipboard.writeText(IMPORT_TEMPLATE).then(() => toast.success('Formato copiado')); }}><Copy /> Copiar formato</Button></div>
    <label htmlFor="import-json" className="sr-only">JSON de productos</label>
    <textarea id="import-json" value={text} onChange={(e) => { setText(e.target.value); setRows(null); }} rows={12} spellCheck={false} placeholder="[ { &quot;nombre&quot;: &quot;…&quot; } ]" className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs" />
    {fatal && <p role="alert" className="mt-2 text-sm text-destructive">{fatal}</p>}
    {!rows && <div className="mt-4"><Button onClick={review} disabled={busy || !text.trim()}>Revisar</Button></div>}
    {report.length > 0 && <ul role="alert" className="mt-4 space-y-1 text-sm text-destructive">{report.map((r) => <li key={r}>{r}</li>)}</ul>}
    {rows && <div className="mt-6">
      <p className="mb-3 text-sm font-semibold">{ok.length} listos · {rows.length - ok.length} con errores</p>
      <ul className="divide-y divide-border rounded-lg border border-border">{rows.map((r) => <li key={r.index} className="p-3 text-sm">
        <p className="font-semibold">{r.index}. {r.name || '(sin nombre)'}</p>
        {r.error ? <p className="text-destructive">✗ {r.error}</p> : <p className="text-primary">✓ Se creará como borrador{r.variants ? ` · ${r.variants.length} presentación(es)` : ''}</p>}
        {r.warnings.map((w) => <p key={w} className="text-xs text-muted-foreground">⚠ {w}</p>)}
      </li>)}</ul>
      <div className="mt-4 flex flex-wrap gap-3"><Button onClick={run} disabled={busy || ok.length === 0}><Upload /> {busy ? 'Creando…' : `Crear ${ok.length} borradores`}</Button><Button variant="outline" onClick={review} disabled={busy}>Revisar de nuevo</Button></div>
      {rows.length - ok.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Los productos con error se omiten. Corrígelos en el JSON y vuelve a importar solo esos.</p>}
    </div>}
  </Panel>;
}
