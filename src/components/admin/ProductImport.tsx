import { useState } from 'react';
import { ArrowLeft, Copy, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { IMPORT_TEMPLATE, parseImport, type ImportCtx, type ImportRow } from '@/lib/product-import';
import { Panel } from './ui';
import { writeManyExtras } from './extras-store';
import { MediaUpload } from './MediaUpload';
import type { ProductExtras } from '@/lib/product-extras';

/** Why a row cannot be published yet (null = ready). Mirrors the database publication rule. */
function missing(r: ImportRow, image: string): string | null {
  if (!image) return 'falta la foto';
  if (!r.product?.category_id) return 'falta la categoría';
  // Price 0 is allowed only for sold-out presentations (existencias 0): they publish as "Agotado".
  if (!r.variants?.length || r.variants.some((v) => v.price <= 0 && v.stock !== 0)) return 'hay un precio en 0';
  return null;
}

export function ProductImport({ ctx, onCancel, onDone }: { ctx: ImportCtx; onCancel: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [fatal, setFatal] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [report, setReport] = useState<string[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [publish, setPublish] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const ok = (rows ?? []).filter((r) => !r.error);
  const imageOf = (r: ImportRow) => (r.product ? images[r.product.id] ?? '' : '');
  const ready = ok.filter((r) => !missing(r, imageOf(r)));

  const review = () => { const r = parseImport(text, ctx); setFatal(r.fatal ?? ''); setRows(r.fatal ? null : r.rows); setReport([]); setImages({}); setConfirmed(false); };
  const run = async () => {
    setBusy(true); const failed: string[] = []; const drafts: string[] = []; const extras: Record<string, ProductExtras> = {}; let created = 0; let live = 0;
    for (const r of ok) {
      if (!r.product || !r.variants) continue;
      const variants = r.variants;
      const image = imageOf(r);
      const reason = missing(r, image);
      const go = publish && confirmed && !reason;
      const save = (publishIt: boolean) => supabase.rpc('save_admin_product', {
        _product: { ...r.product, image_url: image, gallery: [], published: publishIt, featured: publishIt, sort_order: 0 },
        _variants: variants,
      });
      let published = go;
      let { error } = await save(go);
      // Sold-out products (price 0) need migrations 0012 and 0013; until both are applied they are kept as drafts.
      const soldOutZero = variants.some((v) => v.price <= 0);
      if (go && soldOutZero && error && /PUBLICATION_INCOMPLETE|INVALID_VARIANT/.test(error.message)) { published = false; ({ error } = await save(false)); if (!error) drafts.push(`${r.name}: quedó como borrador (la base de datos aún no permite publicar agotados con precio 0).`); }
      if (error) { failed.push(`${r.name}: ${error.message.includes('duplicate') ? 'ya existe un producto con ese nombre' : error.message.includes('PUBLICATION_INCOMPLETE') ? 'faltan datos para publicar' : error.message.includes('INVALID_VARIANT') ? 'una presentación tiene datos no válidos' : error.message.includes('INVALID_CATEGORY') ? 'la categoría no está publicada' : error.message}`); continue; }
      created++; if (published) live++; else if (go) { /* already reported above */ } else if (publish && confirmed && reason) drafts.push(`${r.name}: quedó como borrador (${reason}).`);
      if (r.extras) extras[r.product.id] = r.extras;
    }
    let extrasFailed = false;
    if (Object.keys(extras).length) { try { await writeManyExtras(extras); } catch { extrasFailed = true; } }
    setBusy(false);
    if (extrasFailed) failed.push('Los productos se crearon, pero no se pudieron guardar etiquetas/beneficios. Edítalos para agregarlos.');
    const notes = [...failed, ...drafts];
    if (failed.length) toast.error(`${created} creados, ${failed.length} con problemas`);
    else toast.success(live > 0 ? `${live} publicados y destacados${created - live ? ` · ${created - live} borradores` : ''}` : `${created} productos creados como borrador`);
    if (created > 0 && notes.length === 0) onDone();
    else { setReport(notes); if (created > 0) setRows(null); }
  };

  const total = ok.length;
  return <Panel title="Importar productos" actions={<Button variant="ghost" onClick={onCancel} disabled={busy || uploading > 0}><ArrowLeft /> Productos</Button>}>
    <p className="mb-3 text-sm text-muted-foreground">Pega el JSON, revísalo y sube la foto de cada producto aquí mismo. Al confirmar, los que tengan foto, categoría y precios se <b>publican y destacan</b> (catálogo, inicio y ofertas). Los demás quedan como borrador. Marca, categoría y tipo deben llamarse igual que en el admin.</p>
    <div className="mb-3"><Button type="button" variant="outline" size="sm" onClick={() => { void navigator.clipboard.writeText(IMPORT_TEMPLATE).then(() => toast.success('Formato copiado')); }}><Copy /> Copiar formato</Button></div>
    <label htmlFor="import-json" className="sr-only">JSON de productos</label>
    <textarea id="import-json" value={text} onChange={(e) => { setText(e.target.value); setRows(null); }} rows={12} spellCheck={false} placeholder="[ { &quot;nombre&quot;: &quot;…&quot; } ]" className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs" />
    {fatal && <p role="alert" className="mt-2 text-sm text-destructive">{fatal}</p>}
    {!rows && <div className="mt-4"><Button onClick={review} disabled={busy || !text.trim()}>Revisar</Button></div>}
    {report.length > 0 && <ul role="alert" className="mt-4 space-y-1 text-sm text-destructive">{report.map((r) => <li key={r}>{r}</li>)}</ul>}
    {rows && <div className="mt-6">
      <p className="mb-3 text-sm font-semibold">{total} listos · {rows.length - total} con errores · {ready.length} completos para publicar</p>
      <ul className="divide-y divide-border rounded-lg border border-border">{rows.map((r) => { const reason = r.product ? missing(r, imageOf(r)) : null; const pid = r.product?.id ?? ''; return <li key={r.index} className="space-y-3 p-3 text-sm">
        <p className="font-semibold">{r.index}. {r.name || '(sin nombre)'}</p>
        {r.error ? <p className="text-destructive">✗ {r.error}</p> : <>
          <p className={reason ? 'text-muted-foreground' : 'text-primary'}>{reason ? `Quedará como borrador: ${reason}.` : '✓ Se publicará y destacará'}{r.variants ? ` · ${r.variants.length} presentación(es)` : ''}</p>
          {pid && <MediaUpload value={images[pid] ?? ''} entity="products" entityId={pid} label="Foto principal" onChange={(v) => setImages((cur) => ({ ...cur, [pid]: v }))} onBusy={(b) => setUploading((n) => Math.max(0, n + (b ? 1 : -1)))} />}
        </>}
        {r.warnings.map((w) => <p key={w} className="text-xs text-muted-foreground">⚠ {w}</p>)}
      </li>; })}</ul>
      <div className="mt-4 space-y-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />Publicar y destacar los completos al confirmar</label>
        {publish && <label className="flex cursor-pointer items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]" />Confirmo que nombres, fotos, precios y existencias son datos reales.</label>}
      </div>
      <div className="mt-4 flex flex-wrap gap-3"><Button onClick={run} disabled={busy || uploading > 0 || total === 0 || (publish && !confirmed)}><Upload /> {busy ? 'Guardando…' : uploading > 0 ? 'Subiendo fotos…' : publish ? `Confirmar y publicar ${ready.length} · ${total - ready.length} borrador(es)` : `Crear ${total} borradores`}</Button><Button variant="outline" onClick={review} disabled={busy || uploading > 0}>Revisar de nuevo</Button></div>
      {rows.length - total > 0 && <p className="mt-2 text-xs text-muted-foreground">Los productos con error se omiten. Corrígelos en el JSON y vuelve a importar solo esos.</p>}
    </div>}
  </Panel>;
}
