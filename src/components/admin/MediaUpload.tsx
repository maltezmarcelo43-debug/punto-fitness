import { useEffect, useId, useRef, useState } from 'react';
import { Camera, Upload, Trash2, Undo2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { IMAGE_TYPES, MEDIA_BUCKET, imageFileError, mediaPath, mediaUrl } from '@/lib/media';
import { imageExtension, toWebp } from '@/lib/image-webp';
import { MAX_BG_SIDE, bgStatusText, removeBackground, type BgPhase } from '@/lib/remove-background';
import { inputCls } from './ui';

const BG_PREF_KEY = 'pf-remove-bg';

function readBgPref() {
  try { return window.localStorage.getItem(BG_PREF_KEY) !== '0'; } catch { return true; }
}
function writeBgPref(on: boolean) {
  try { window.localStorage.setItem(BG_PREF_KEY, on ? '1' : '0'); } catch { /* preferencia opcional */ }
}

export function AdminImage({ value, alt = '', className }: { value: string; alt?: string; className?: string }) {
  const [src,setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    const path = mediaPath(value);
    if (!path) { setSrc(value); return; }
    void supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path,3600).then(({data}) => { if (alive) setSrc(data?.signedUrl ?? ''); });
    return () => { alive = false; };
  },[value]);
  return src ? <img src={src} alt={alt} className={className} /> : null;
}

export function MediaUpload({ value, onChange, entity, entityId, label='Foto', onBusy }: { value: string; onChange:(value:string)=>void; entity:'products'|'brands'|'home'; entityId:string; label?:string; onBusy?:(busy:boolean)=>void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [progress,setProgress] = useState<number|null>(null);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [local,setLocal] = useState('');
  const [removeBg,setRemoveBg] = useState(true);
  const [bg,setBg] = useState<{phase:BgPhase;fraction:number}|null>(null);
  const [original,setOriginal] = useState<Blob|null>(null);
  const canCutout = entity === 'products';
  useEffect(() => { setRemoveBg(readBgPref()); },[]);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); },[local]);

  const send = async (blob:Blob) => {
    setBg(null); setProgress(0);
    setLocal(URL.createObjectURL(blob));
    const {data:{session}}=await supabase.auth.getSession();
    if (!session) throw new Error('Tu sesión expiró. Inicia sesión de nuevo.');
    const path=`${entity}/${entityId}/${crypto.randomUUID()}.${imageExtension(blob)}`;
    await new Promise<void>((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open('POST',`${import.meta.env['VITE_SUPABASE_URL']}/storage/v1/object/${MEDIA_BUCKET}/${path}`);
      xhr.setRequestHeader('Authorization',`Bearer ${session.access_token}`);
      xhr.setRequestHeader('apikey',import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']);
      xhr.setRequestHeader('Content-Type',blob.type==='image/png'?'image/png':'image/webp');
      xhr.upload.onprogress=(e)=>{if(e.lengthComputable)setProgress(Math.round(e.loaded/e.total*100));};
      xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(new Error('No se pudo subir la foto. Comprueba tus permisos y vuelve a intentar.'));
      xhr.onerror=()=>reject(new Error('Falló la conexión durante la subida.'));xhr.timeout=120000;xhr.ontimeout=()=>reject(new Error('La subida tardó demasiado.'));xhr.send(blob);
    });
    onChange(mediaUrl(path));setLocal('');
  };

  const run = async (task:()=>Promise<void>) => {
    setError(''); setNotice(''); setProgress(0); onBusy?.(true);
    try { await task(); }
    catch(e) { setLocal('');setError(e instanceof Error?e.message:'No se pudo subir la imagen.'); }
    finally { setBg(null);setProgress(null);onBusy?.(false); }
  };

  const upload = async (file:File|undefined) => {
    if (!file || progress !== null) return;
    const invalid = imageFileError(file);
    if (invalid) { setError(invalid); return; }
    setOriginal(null);
    await run(async () => {
      // Decode and re-encode: uploaded objects cannot contain SVG/HTML disguised as an image.
      const prepared = await toWebp(file);
      let blob = prepared;
      if (canCutout && removeBg) {
        try {
          setBg({phase:'descarga',fraction:0});
          const small = await toWebp(prepared,MAX_BG_SIDE,0.95);
          const cut = await removeBackground(small,(phase,fraction)=>setBg({phase,fraction}));
          blob = await toWebp(cut);
          setOriginal(prepared);
          setNotice('Fondo quitado. Si no te convence, usa la foto original.');
        } catch {
          setNotice('No se pudo quitar el fondo; se subió la foto original.');
        }
      }
      await send(blob);
    });
  };

  const restoreOriginal = async () => {
    const blob = original;
    if (!blob || progress !== null) return;
    await run(async () => { await send(blob); setOriginal(null); setNotice('Se usó la foto original.'); });
  };

  return <div className="space-y-3">
    <p className="text-sm font-semibold">{label}</p>
    <div onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();void upload(e.dataTransfer.files[0]);}} className="flex min-h-36 flex-wrap items-center gap-4 rounded-lg border border-dashed border-border bg-background p-4">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">{local?<img src={local} alt="Vista previa" className="h-full w-full object-contain"/>:value?<AdminImage value={value} alt={label} className="h-full w-full object-contain"/>:<Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true"/>}</div>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={progress!==null} onClick={()=>input.current?.click()}><Upload/> {value?'Reemplazar foto':'Subir foto'}</Button><Button type="button" variant="ghost" size="icon" aria-label={`Tomar foto: ${label}`} onClick={()=>camera.current?.click()} disabled={progress!==null}><Camera/></Button>{value&&<Button type="button" variant="ghost" size="icon" aria-label={`Quitar ${label}`} disabled={progress!==null} onClick={()=>{if(window.confirm('¿Quitar esta foto? El archivo se conserva para no afectar otros registros.'))onChange('');}}><Trash2/></Button>}{original&&<Button type="button" variant="ghost" disabled={progress!==null} onClick={()=>void restoreOriginal()}><Undo2/> Usar la foto original</Button>}</div><p className="mt-2 text-xs text-muted-foreground">PNG, JPEG o WebP · máximo 5 MB</p>{canCutout&&<label className="mt-1 flex min-h-8 cursor-pointer items-center gap-2 text-xs"><input type="checkbox" checked={removeBg} disabled={progress!==null} onChange={(e)=>{setRemoveBg(e.target.checked);writeBgPref(e.target.checked);}} className="h-4 w-4 accent-[var(--color-primary)]"/>Quitar el fondo automáticamente</label>}</div>
    </div>
    <input ref={input} id={id} type="file" accept={IMAGE_TYPES.join(',')} aria-label={`Subir ${label}`} className="sr-only" onChange={(e)=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
    <input ref={camera} type="file" accept="image/*" capture="environment" aria-label={`Cámara ${label}`} className="sr-only" onChange={(e)=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
    {bg?<div role="status"><progress className="w-full accent-primary" {...(bg.phase==='descarga'?{value:Math.round(bg.fraction*100),max:100}:{})}/><p className="text-xs">{bgStatusText(bg.phase,bg.fraction)}</p></div>:progress!==null&&<div role="status"><progress className="w-full accent-primary" value={progress} max={100}/><p className="text-xs">Subiendo… {progress}%</p></div>}
    {notice&&!error&&<p role="status" className="text-xs text-muted-foreground">{notice}</p>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <details><summary className="cursor-pointer text-xs text-muted-foreground">Avanzado: migrar enlace HTTPS</summary><input aria-label={`Enlace avanzado ${label}`} value={value} onChange={(e)=>onChange(e.target.value)} className={`${inputCls} mt-2`} disabled={progress!==null}/></details>
  </div>;
}
