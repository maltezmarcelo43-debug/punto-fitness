import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eraser, Undo2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { MEDIA_BUCKET, mediaPath, mediaUrl } from '@/lib/media';
import { hasTransparency, imageExtension, toWebp } from '@/lib/image-webp';
import { MAX_BG_SIDE, bgStatusText, removeBackground, type BgPhase } from '@/lib/remove-background';
import { BG_BACKUP_KEY, originalOf, parseBackup, productImages, replaceImages, type BgBackup, type BgProduct } from '@/lib/bg-jobs';

type Row = BgProduct & { name: string; published: boolean };

async function readBackup(): Promise<BgBackup> {
  const { data, error } = await supabase.from('store_settings').select('value').eq('key', BG_BACKUP_KEY).maybeSingle();
  if (error) throw error;
  return parseBackup(data?.value);
}

async function writeBackup(backup: BgBackup) {
  const { error } = await supabase.from('store_settings').upsert([{ key: BG_BACKUP_KEY, value: backup }]);
  if (error) throw error;
}

export function BackgroundBatch({ products, onDone }: { products: Row[]; onDone: (message: string) => void }) {
  const backup = useQuery({ queryKey: ['admin', 'bg_originals'], queryFn: readBackup });
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [bg, setBg] = useState<{ phase: BgPhase; fraction: number } | null>(null);
  const [report, setReport] = useState('');

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  const saved = backup.data ?? {};
  const pending = products.filter((p) => p.published && !saved[p.id] && productImages(p).length > 0);
  const restorable = Object.keys(saved).length;

  const start = async () => {
    if (running || pending.length === 0) return;
    const photos = pending.reduce((n, p) => n + productImages(p).length, 0);
    if (!window.confirm(`Se quitará el fondo a ${photos} foto(s) de ${pending.length} producto(s) publicado(s). Las originales se conservan y podrás restaurarlas. ¿Continuar?`)) return;
    setRunning(true); setReport('');
    let processed = 0; let skipped = 0; let failed = 0; let changed = 0;
    try {
      for (const [pi, p] of pending.entries()) {
        const map: Record<string, string> = {};
        const refs = productImages(p);
        for (const [ii, ref] of refs.entries()) {
          setStatus(`Producto ${pi + 1} de ${pending.length} · foto ${ii + 1} de ${refs.length}`);
          try {
            const path = mediaPath(ref);
            if (!path) continue;
            const { data, error } = await supabase.storage.from(MEDIA_BUCKET).download(path);
            if (error || !data) throw error ?? new Error('No se pudo descargar la foto.');
            if (await hasTransparency(data)) { skipped++; continue; }
            const small = await toWebp(data, MAX_BG_SIDE, 0.95);
            const cut = await removeBackground(small, (phase, fraction) => setBg({ phase, fraction }));
            const out = await toWebp(cut);
            const newPath = `products/${p.id}/${crypto.randomUUID()}.${imageExtension(out)}`;
            const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(newPath, out, { contentType: out.type === 'image/png' ? 'image/png' : 'image/webp' });
            if (uploadError) throw uploadError;
            map[ref] = mediaUrl(newPath);
            processed++;
          } catch (e) {
            console.error(e);
            failed++;
          } finally {
            setBg(null);
          }
        }
        if (Object.keys(map).length === 0) continue;
        // El respaldo se guarda antes de tocar el producto.
        const current = await readBackup();
        current[p.id] = originalOf(p);
        await writeBackup(current);
        const next = replaceImages(p, map);
        const { error } = await supabase.from('products').update({ image_url: next.image_url, gallery: next.gallery }).eq('id', p.id);
        if (error) {
          console.error(error);
          failed++;
          const again = await readBackup();
          delete again[p.id];
          await writeBackup(again);
        } else changed++;
      }
      setReport(`Listo: ${processed} foto(s) procesada(s) en ${changed} producto(s)${skipped ? `, ${skipped} ya tenían fondo transparente` : ''}${failed ? `, ${failed} con error (puedes intentar de nuevo)` : ''}.`);
      await backup.refetch();
      onDone('Fondos actualizados');
    } catch (e) {
      setReport(e instanceof Error ? `Se detuvo: ${e.message}` : 'Se detuvo por un error. Puedes intentar de nuevo.');
    } finally {
      setRunning(false); setStatus(''); setBg(null);
    }
  };

  const restore = async () => {
    if (running || restorable === 0) return;
    if (!window.confirm(`Se restaurarán las fotos originales de ${restorable} producto(s). Cualquier cambio de fotos hecho después se perderá. ¿Continuar?`)) return;
    setRunning(true); setReport(''); setStatus('Restaurando originales…');
    try {
      const current = await readBackup();
      const left: BgBackup = {};
      let ok = 0;
      for (const [id, original] of Object.entries(current)) {
        const { error } = await supabase.from('products').update({ image_url: original.image_url, gallery: original.gallery }).eq('id', id);
        if (error) { console.error(error); left[id] = original; } else ok++;
      }
      await writeBackup(left);
      setReport(`Se restauraron ${ok} producto(s)${Object.keys(left).length ? `; ${Object.keys(left).length} no se pudieron restaurar` : ''}.`);
      await backup.refetch();
      onDone('Fotos originales restauradas');
    } catch (e) {
      setReport(e instanceof Error ? `Se detuvo: ${e.message}` : 'No se pudo restaurar.');
    } finally {
      setRunning(false); setStatus('');
    }
  };

  return <details className="mb-6 rounded-lg border border-border p-3">
    <summary className="cursor-pointer text-sm font-semibold">Herramientas de fotos</summary>
    <div className="mt-3 space-y-3">
      <p className="text-xs text-muted-foreground">Quita el fondo de las fotos de los productos publicados. Las originales se conservan para poder restaurarlas. La primera vez descarga el modelo; mantén esta pantalla abierta mientras trabaja.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={running || backup.isPending || pending.length === 0} onClick={() => void start()}><Eraser/> Quitar fondo a fotos publicadas{pending.length > 0 ? ` (${pending.length})` : ''}</Button>
        {restorable > 0 && <Button type="button" variant="ghost" disabled={running} onClick={() => void restore()}><Undo2/> Restaurar originales ({restorable})</Button>}
      </div>
      {backup.error && <p role="alert" className="text-xs text-destructive">No se pudo leer el respaldo de fotos originales.</p>}
      {running && <div role="status"><progress className="w-full accent-primary" {...(bg?.phase === 'descarga' ? { value: Math.round(bg.fraction * 100), max: 100 } : {})}/><p className="text-xs">{status}{bg ? ` · ${bgStatusText(bg.phase, bg.fraction)}` : ''}</p></div>}
      {report && <p role="status" className="text-xs">{report}</p>}
    </div>
  </details>;
}
