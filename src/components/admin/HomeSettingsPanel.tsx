import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Save, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { HOME_DEFAULTS, parseHomeContent } from '@/lib/home-content';
import { validImageReference } from '@/lib/media';
import { MediaUpload } from './MediaUpload';
import { useAdminProducts } from './ProductsPanel';
import { useAdminDirty, useAdminSaved } from './hooks';
import { Panel, Field, inputCls, Toggle } from './ui';

export function HomeSettingsPanel() {
 const query=useQuery({queryKey:['admin','settings'],queryFn:async()=>{const {data,error}=await supabase.from('store_settings').select('*');if(error)throw error;return data;}});
 if(query.isPending)return <p>Cargando personalización…</p>;
 if(query.error)return <p role="alert" className="text-destructive">{query.error.message}</p>;
 return <HomeSettingsForm rows={query.data??[]}/>;
}
function HomeSettingsForm({rows}:{rows:{key:string;value:unknown}[]}) {
 const saved=useAdminSaved();const products=useAdminProducts();
 const initialHome=parseHomeContent(rows.find(r=>r.key==='home')?.value);
 const band=rows.find(r=>r.key==='brand_band')?.value as Record<string,unknown>|undefined;
 const catalog=rows.find(r=>r.key==='catalog')?.value as Record<string,unknown>|undefined;
 const initial={home:initialHome,enabled:band?.['enabled']!==false,duration:Number(band?.['duration_seconds'])||30,pageSize:Number(catalog?.['page_size'])||8};
 const [form,setForm]=useState(initial);const [baseline,setBaseline]=useState(initial);const [busy,setBusy]=useState(false);const [uploading,setUploading]=useState(false);const [err,setErr]=useState('');const [homeId]=useState(()=>crypto.randomUUID());
 useAdminDirty(JSON.stringify(form)!==JSON.stringify(baseline));
 const setHome=(key:keyof typeof HOME_DEFAULTS,value:string)=>setForm(current=>({...current,home:{...current.home,[key]:value}}));
 return <Panel title="Personalizar tienda"><form className="space-y-8" onSubmit={async e=>{e.preventDefault();setErr('');if(form.home.image&&!validImageReference(form.home.image))return setErr('Selecciona una imagen válida.');if(!form.home.title.trim()||!form.home.cta.trim())return setErr('El título y el botón no pueden quedar vacíos.');setBusy(true);const payload={...form,home:parseHomeContent(form.home),duration:Math.max(8,Math.min(120,Math.round(form.duration))),pageSize:Math.max(4,Math.min(48,Math.round(form.pageSize)))};const {error}=await supabase.from('store_settings').upsert([{key:'home',value:payload.home},{key:'brand_band',value:{enabled:payload.enabled,duration_seconds:payload.duration}},{key:'catalog',value:{page_size:payload.pageSize}}]);setBusy(false);if(error)setErr(error.message);else{setForm(payload);setBaseline(payload);saved([['admin','settings']],'Tienda actualizada');}}}>
 <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Inicio</legend><Field label="Título" htmlFor="home-title"><input id="home-title" value={form.home.title} maxLength={150} onChange={e=>setHome('title',e.target.value)} className={inputCls}/></Field><Field label="Subtítulo" htmlFor="home-subtitle"><textarea id="home-subtitle" rows={3} maxLength={500} value={form.home.subtitle} onChange={e=>setHome('subtitle',e.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Texto del botón" htmlFor="home-cta"><input id="home-cta" maxLength={40} value={form.home.cta} onChange={e=>setHome('cta',e.target.value)} className={inputCls}/></Field><Field label="Destino del botón" htmlFor="home-destination"><select id="home-destination" value={form.home.ctaDestination} onChange={e=>setHome('ctaDestination',e.target.value)} className={inputCls}><option value="catalogo">Catálogo</option><option value="recomendaciones">Recomendaciones</option><option value="contacto">Contacto</option><option value="marcas">Marcas</option></select></Field></div><MediaUpload entity="home" entityId={homeId} value={form.home.image} label="Imagen del inicio (opcional)" onChange={value=>setHome('image',value)} onBusy={setUploading}/><Field label="Aviso promocional (opcional)" htmlFor="home-announcement"><textarea id="home-announcement" rows={2} maxLength={200} value={form.home.announcement} onChange={e=>setHome('announcement',e.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field></fieldset>
 <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Productos destacados</legend><ul className="divide-y divide-border">{(products.data??[]).map(p=><li key={p.id} className="flex min-w-0 items-center gap-3 py-2"><Toggle id={`featured-${p.id}`} checked={p.featured} label={`${p.name}${p.published?'':' (borrador)'}`} onChange={async featured=>{const {error}=await supabase.from('products').update({featured}).eq('id',p.id);if(error)setErr(error.message);else saved([['admin','products']],'Destacados actualizados');}}/></li>)}</ul></fieldset>
 <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Catálogo y banda de marcas</legend><Toggle id="home-band" checked={form.enabled} label="Mostrar banda de marcas" onChange={enabled=>setForm({...form,enabled})}/><div className="grid gap-4 sm:grid-cols-2"><Field label="Duración de la vuelta (segundos)" htmlFor="home-duration"><input id="home-duration" type="number" min={8} max={120} value={form.duration} onChange={e=>setForm({...form,duration:Number(e.target.value)})} className={inputCls}/></Field><Field label="Productos por página" htmlFor="home-page-size"><input id="home-page-size" type="number" min={4} max={48} value={form.pageSize} onChange={e=>setForm({...form,pageSize:Number(e.target.value)})} className={inputCls}/></Field></div></fieldset>
 {err&&<p role="alert" className="text-destructive">{err}</p>}<div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5"><Button type="button" variant="outline" disabled={busy||uploading} onClick={()=>{if(window.confirm('¿Restaurar el contenido inicial? Guarda para aplicar.'))setForm({...form,home:{...HOME_DEFAULTS}});}}><RotateCcw/> Restaurar contenido</Button><Button type="submit" disabled={busy||uploading}><Save/> {busy?'Guardando…':'Guardar tienda'}</Button></div>
 </form></Panel>;
}
