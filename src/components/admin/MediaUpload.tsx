import { useEffect, useId, useRef, useState } from 'react';
import { Camera, Upload, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { IMAGE_TYPES, MEDIA_BUCKET, imageFileError, mediaPath, mediaUrl } from '@/lib/media';
import { inputCls } from './ui';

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
  const [local,setLocal] = useState('');
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); },[local]);
  const upload = async (file:File|undefined) => {
    if (!file || progress !== null) return;
    const invalid = imageFileError(file);
    if (invalid) { setError(invalid); return; }
    setError(''); setProgress(0); onBusy?.(true);
    try {
      // Decode and re-encode: uploaded objects cannot contain SVG/HTML disguised as an image.
      const bitmap = await createImageBitmap(file);
      if (bitmap.width > 12000 || bitmap.height > 12000) { bitmap.close(); throw new Error('La imagen es demasiado grande.'); }
      const scale = Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas'); canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
      const ctx=canvas.getContext('2d'); if (!ctx) throw new Error('No se pudo preparar la imagen.');
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob((b)=>b?resolve(b):reject(new Error('No se pudo preparar la imagen.')),'image/webp',0.9));
      setLocal(URL.createObjectURL(blob));
      const {data:{session}}=await supabase.auth.getSession();
      if (!session) throw new Error('Tu sesión expiró. Inicia sesión de nuevo.');
      const path=`${entity}/${entityId}/${crypto.randomUUID()}.webp`;
      await new Promise<void>((resolve,reject)=>{
        const xhr=new XMLHttpRequest();
        xhr.open('POST',`${import.meta.env['VITE_SUPABASE_URL']}/storage/v1/object/${MEDIA_BUCKET}/${path}`);
        xhr.setRequestHeader('Authorization',`Bearer ${session.access_token}`);
        xhr.setRequestHeader('apikey',import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']);
        xhr.setRequestHeader('Content-Type','image/webp');
        xhr.upload.onprogress=(e)=>{if(e.lengthComputable)setProgress(Math.round(e.loaded/e.total*100));};
        xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(new Error('No se pudo subir la foto. Comprueba tus permisos y vuelve a intentar.'));
        xhr.onerror=()=>reject(new Error('Falló la conexión durante la subida.'));xhr.timeout=120000;xhr.ontimeout=()=>reject(new Error('La subida tardó demasiado.'));xhr.send(blob);
      });
      onChange(mediaUrl(path));setLocal('');
    } catch(e) { setLocal('');setError(e instanceof Error?e.message:'No se pudo subir la imagen.'); }
    finally { setProgress(null);onBusy?.(false); }
  };
  return <div className="space-y-3">
    <p className="text-sm font-semibold">{label}</p>
    <div onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();void upload(e.dataTransfer.files[0]);}} className="flex min-h-36 flex-wrap items-center gap-4 rounded-lg border border-dashed border-border bg-background p-4">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">{local?<img src={local} alt="Vista previa" className="h-full w-full object-contain"/>:value?<AdminImage value={value} alt={label} className="h-full w-full object-contain"/>:<Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true"/>}</div>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={progress!==null} onClick={()=>input.current?.click()}><Upload/> {value?'Reemplazar foto':'Subir foto'}</Button><Button type="button" variant="ghost" size="icon" aria-label={`Tomar foto: ${label}`} onClick={()=>camera.current?.click()} disabled={progress!==null}><Camera/></Button>{value&&<Button type="button" variant="ghost" size="icon" aria-label={`Quitar ${label}`} disabled={progress!==null} onClick={()=>{if(window.confirm('¿Quitar esta foto? El archivo se conserva para no afectar otros registros.'))onChange('');}}><Trash2/></Button>}</div><p className="mt-2 text-xs text-muted-foreground">PNG, JPEG o WebP · máximo 5 MB</p></div>
    </div>
    <input ref={input} id={id} type="file" accept={IMAGE_TYPES.join(',')} aria-label={`Subir ${label}`} className="sr-only" onChange={(e)=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
    <input ref={camera} type="file" accept="image/*" capture="environment" aria-label={`Cámara ${label}`} className="sr-only" onChange={(e)=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
    {progress!==null&&<div role="status"><progress className="w-full accent-primary" value={progress} max={100}/><p className="text-xs">Subiendo… {progress}%</p></div>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <details><summary className="cursor-pointer text-xs text-muted-foreground">Avanzado: migrar enlace HTTPS</summary><input aria-label={`Enlace avanzado ${label}`} value={value} onChange={(e)=>onChange(e.target.value)} className={`${inputCls} mt-2`} disabled={progress!==null}/></details>
  </div>;
}