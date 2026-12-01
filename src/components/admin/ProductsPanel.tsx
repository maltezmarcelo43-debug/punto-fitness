import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Copy, ArrowLeft, Trash2, Save, Search, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { formatCordobas, slugify } from '@/lib/format';
import { newProduct, productError, type ProductDraft, type VariantDraft } from '@/lib/admin-product';
import { validImageReference } from '@/lib/media';
import { BADGE_SUGGESTIONS, emptyExtras, parseExtras, type ProductExtras } from '@/lib/product-extras';
import { Field, inputCls, Panel, Toggle } from './ui';
import { useAdminDirty, useAdminSaved } from './hooks';
import { useAdminCategories } from './CategoriesPanel';
import { AdminImage, MediaUpload } from './MediaUpload';
import { readAllExtras, writeExtras } from './extras-store';
import { ProductImport } from './ProductImport';
import { BackgroundBatch } from './BackgroundBatch';

export function useAdminProducts() {
  return useQuery({queryKey:['admin','products'],queryFn:async()=>{
    const {data,error}=await supabase.from('products').select('*, product_variants(*)').order('sort_order').order('name').limit(1000);
    if(error)throw error;return data;
  }});
}

export function ProductsPanel() {
  const saved=useAdminSaved();
  const products=useAdminProducts();
  const {data:cats}=useAdminCategories();
  const brands=useQuery({queryKey:['admin','brands'],queryFn:async()=>{const {data,error}=await supabase.from('brands').select('*').order('sort_order').limit(1000);if(error)throw error;return data;}});
  const extras=useQuery({queryKey:['admin','product_extras'],queryFn:readAllExtras});
  const [editing,setEditing]=useState<ProductDraft|null>(null);
  const [isExisting,setIsExisting]=useState(false);const [importing,setImporting]=useState(false);
  const [q,setQ]=useState('');const [state,setState]=useState('all');const [category,setCategory]=useState('');
  if(importing)return <ProductImport ctx={{cats:cats??[],brands:brands.data??[],existingSlugs:(products.data??[]).map(p=>p.slug)}} onCancel={()=>setImporting(false)} onDone={()=>{setImporting(false);saved([['admin','products'],['admin','summary'],['admin','product_extras']]);}}/>;
  if(editing&&extras.isPending)return <p>Cargando…</p>;
  if(editing)return <ProductForm key={editing.id} initial={editing} initialExtras={extras.data?.[editing.id]??emptyExtras()} existing={isExisting} cats={cats??[]} brands={brands.data??[]} onCancel={()=>setEditing(null)} onDone={()=>{setEditing(null);saved([['admin','products'],['admin','summary'],['admin','product_extras']]);}}/>;
  const list=(products.data??[]).filter(p=>p.name.toLocaleLowerCase('es').includes(q.toLocaleLowerCase('es'))&&(state==='all'||p.published===(state==='published'))&&(!category||p.category_id===category));
  const open=(p:NonNullable<typeof products.data>[number],duplicate=false)=>{
    setIsExisting(!duplicate);
    setEditing({id:duplicate?crypto.randomUUID():p.id,name:duplicate?`${p.name} (copia)`:p.name,slug:duplicate?`${p.slug}-copia-${crypto.randomUUID().slice(0,6)}`:p.slug,description:p.description??'',brand_id:p.brand_id??'',category_id:p.category_id??'',subcategory_id:p.subcategory_id??'',image_url:p.image_url??'',gallery:Array.isArray(p.gallery)?p.gallery.filter((v):v is string=>typeof v==='string'):[],published:duplicate?false:p.published,featured:duplicate?false:p.featured,sort_order:p.sort_order,variants:p.product_variants.map(v=>({...(!duplicate?{id:v.id}:{}),label:v.label,price:String(v.price),stock:v.stock===null?'':String(v.stock),active:v.active}))});
  };
  return <Panel title="Productos" actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setImporting(true)}><Upload/> Importar</Button><Button onClick={()=>{setIsExisting(false);setEditing(newProduct());}}><Plus/> Nuevo producto</Button></div>}>
    <BackgroundBatch products={products.data??[]} onDone={message=>saved([['admin','products'],['admin','bg_originals']],message)}/>
    <div className="mb-6 grid gap-3 sm:grid-cols-3"><Field label="Buscar productos" htmlFor="admin-search"><div className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground"/><input id="admin-search" value={q} onChange={e=>setQ(e.target.value)} className={`${inputCls} pl-10`}/></div></Field><Field label="Estado" htmlFor="admin-state"><select id="admin-state" value={state} onChange={e=>setState(e.target.value)} className={inputCls}><option value="all">Todos</option><option value="published">Publicados</option><option value="draft">Borradores</option></select></Field><Field label="Categoría" htmlFor="admin-category"><select id="admin-category" value={category} onChange={e=>setCategory(e.target.value)} className={inputCls}><option value="">Todas</option>{(cats??[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field></div>
    {products.isPending?<p>Cargando productos…</p>:products.error?<p role="alert" className="text-destructive">{products.error.message}</p>:list.length===0?<p className="py-8 text-center text-muted-foreground">Sin productos con estos filtros.</p>:<ul className="divide-y divide-border">{list.map(p=><li key={p.id} className="flex flex-wrap items-center gap-3 py-4"><div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg bg-muted"><AdminImage value={p.image_url??''} className="h-full w-full object-contain"/></div><div className="min-w-0 flex-1"><p className="break-words font-semibold">{p.name}</p><p className="mt-1 text-xs text-muted-foreground"><span className={p.published?'text-primary':''}>{p.published?'Publicado':'Borrador'}</span> · {p.product_variants.length} presentaciones{p.product_variants.length?` · desde ${formatCordobas(Math.min(...p.product_variants.map(v=>Number(v.price))))}`:''}</p></div><div className="flex gap-2"><Button variant="outline" onClick={()=>open(p)}>Editar</Button><Button variant="ghost" size="icon" aria-label={`Duplicar ${p.name}`} onClick={()=>open(p,true)}><Copy/></Button></div></li>)}</ul>}
  </Panel>;
}

function ProductForm({initial,initialExtras,existing,cats,brands,onDone,onCancel}:{initial:ProductDraft;initialExtras:ProductExtras;existing:boolean;cats:{id:string;name:string;parent_id:string|null;published:boolean}[];brands:{id:string;name:string}[];onDone:()=>void;onCancel:()=>void}) {
  const [p,setP]=useState(initial);const [ex,setEx]=useState(initialExtras);const [benefitsText,setBenefitsText]=useState(initialExtras.benefits.join('\n'));const [busy,setBusy]=useState(false);const [uploading,setUploading]=useState(false);const [err,setErr]=useState('');const [confirmed,setConfirmed]=useState(initial.published);
  const dirty=JSON.stringify(p)!==JSON.stringify(initial)||JSON.stringify({...ex,benefits:benefitsText})!==JSON.stringify({...initialExtras,benefits:initialExtras.benefits.join('\n')});
  useAdminDirty(dirty);
  const cancel=()=>{if(!busy&&!uploading&&(!dirty||window.confirm('¿Descartar los cambios sin guardar?')))onCancel();};
  const setV=(i:number,patch:Partial<VariantDraft>)=>setP({...p,variants:p.variants.map((v,j)=>i===j?{...v,...patch}:v)});
  const save=async(e:React.FormEvent)=>{
    e.preventDefault();setErr('');
    const invalid=productError(p);if(invalid)return setErr(invalid);
    if(p.published&&!confirmed)return setErr('Confirma que nombre, fotos, precios y existencias son datos reales antes de publicar.');
    if(p.published&&!cats.some(c=>c.id===p.category_id&&c.published&&!c.parent_id))return setErr('Selecciona una categoría principal publicada.');
    setBusy(true);
    try {
      // A failed image load never becomes a published product reference.
      for(const url of [p.image_url,...p.gallery].filter(Boolean)) {
        if(!validImageReference(url))throw new Error('La imagen no es válida.');
        if(url.startsWith('https://'))await new Promise<void>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve();img.onerror=()=>reject(new Error('No se pudo cargar la imagen. Reemplázala antes de guardar.'));img.src=url;});
      }
      const variants=p.variants.filter(v=>v.label.trim()||v.price.trim()).map(v=>({...v,price:Number(v.price),stock:v.stock===''?null:Number(v.stock)}));
      const {error}=await supabase.rpc('save_admin_product',{_product:{...p,gallery:p.gallery.filter(Boolean),slug:slugify(p.slug||p.name),variants:undefined},_variants:variants});
      if(error)throw new Error(error.message.includes('PUBLICATION_INCOMPLETE')?'Faltan foto, categoría o presentación válida para publicar.':error.message.includes('duplicate')?'Ese identificador ya existe. Cambia el identificador o el nombre.':error.message);
      try{await writeExtras(p.id,parseExtras({...ex,benefits:benefitsText.split('\n'),compare:Object.fromEntries(Object.entries(ex.compare).filter(([label])=>p.variants.some(v=>v.label.trim()===label)))}));}
      catch{throw new Error('El producto se guardó, pero no se pudo guardar la ficha (etiquetas y beneficios). Intenta guardar de nuevo.');}
      onDone();
    }catch(e){setErr(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy(false);}
  };
  return <div className="min-w-0"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" onClick={cancel} disabled={busy||uploading}><ArrowLeft/> Productos</Button><p className="text-xs text-muted-foreground">{dirty?'Cambios sin guardar':existing?'Guardado':'Nuevo borrador'}</p></div><h2 className="mb-6 font-display text-2xl font-bold">{existing?'Editar producto':'Nuevo producto'}</h2><form onSubmit={save} className="space-y-8">
    <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Información</legend><div className="grid gap-4 sm:grid-cols-2"><Field label="Nombre" htmlFor="p-name"><input id="p-name" required maxLength={150} value={p.name} onChange={e=>setP({...p,name:e.target.value,slug:!existing&&p.slug===slugify(p.name)?slugify(e.target.value):p.slug||slugify(e.target.value)})} className={inputCls}/></Field><Field label="Marca" htmlFor="p-brand"><select id="p-brand" value={p.brand_id} onChange={e=>setP({...p,brand_id:e.target.value})} className={inputCls}><option value="">Sin marca</option>{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field><Field label="Categoría" htmlFor="p-cat"><select id="p-cat" value={p.category_id} onChange={e=>setP({...p,category_id:e.target.value,subcategory_id:''})} className={inputCls}><option value="">Elegir categoría</option>{cats.filter(c=>!c.parent_id).map(c=><option key={c.id} value={c.id}>{c.name}{!c.published?' (oculta)':''}</option>)}</select></Field><Field label="Tipo" htmlFor="p-sub"><select id="p-sub" value={p.subcategory_id} onChange={e=>setP({...p,subcategory_id:e.target.value})} className={inputCls}><option value="">Sin tipo</option>{cats.filter(c=>c.parent_id===p.category_id).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field></div><Field label="Descripción" htmlFor="p-desc"><textarea id="p-desc" value={p.description} onChange={e=>setP({...p,description:e.target.value})} rows={4} maxLength={4000} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field><details><summary className="cursor-pointer text-xs text-muted-foreground">Identificador del producto</summary><input aria-label="Identificador del producto" value={p.slug} onChange={e=>setP({...p,slug:slugify(e.target.value)})} className={`${inputCls} mt-3`}/></details></fieldset>
    <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Fotos</legend><MediaUpload value={p.image_url} entity="products" entityId={p.id} label="Foto principal" onChange={image_url=>setP(current=>({...current,image_url}))} onBusy={setUploading}/><div className="grid gap-4 sm:grid-cols-2">{p.gallery.map((url,i)=><MediaUpload key={i} value={url} entity="products" entityId={p.id} label={`Foto adicional ${i+1}`} onBusy={setUploading} onChange={value=>setP(current=>({...current,gallery:value?current.gallery.map((v,j)=>i===j?value:v):current.gallery.filter((_,j)=>j!==i)}))}/>)}</div>{p.gallery.length<6&&<Button type="button" variant="outline" disabled={uploading} onClick={()=>setP({...p,gallery:[...p.gallery,'']})}><Plus/> Foto adicional</Button>}</fieldset>
    <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Presentaciones y precios</legend><ul className="space-y-5">{p.variants.map((v,i)=><li key={v.id??i} className="grid gap-3 border-b border-border pb-5 sm:grid-cols-3"><Field label="Presentación" htmlFor={`v-label-${i}`}><input id={`v-label-${i}`} value={v.label} maxLength={100} onChange={e=>setV(i,{label:e.target.value})} className={inputCls}/></Field><Field label="Precio C$" htmlFor={`v-price-${i}`}><input id={`v-price-${i}`} type="number" min="0" step="0.01" inputMode="decimal" value={v.price} onChange={e=>setV(i,{price:e.target.value})} className={inputCls}/></Field><Field label="Existencias (opcional)" htmlFor={`v-stock-${i}`}><input id={`v-stock-${i}`} type="number" min="0" step="1" inputMode="numeric" value={v.stock} onChange={e=>setV(i,{stock:e.target.value})} className={inputCls}/></Field><div className="flex items-center justify-between sm:col-span-3"><Toggle id={`v-active-${i}`} checked={v.active} onChange={active=>setV(i,{active})} label="Presentación activa"/><Button type="button" variant="ghost" size="icon" aria-label={`Quitar presentación ${i+1}`} onClick={()=>{if(window.confirm('¿Quitar esta presentación al guardar?'))setP({...p,variants:p.variants.filter((_,j)=>j!==i)});}}><Trash2/></Button></div></li>)}</ul><Button type="button" variant="outline" disabled={p.variants.length>=20} onClick={()=>setP({...p,variants:[...p.variants,{label:'',price:'',stock:'',active:true}]})}><Plus/> Agregar presentación</Button></fieldset>
    <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Etiquetas y oferta</legend>
      <Field label="Etiquetas (máx. 3, separadas por coma)" htmlFor="p-badges" hint="Aparecen sobre la foto y en la ficha. Ej.: Nuevo, Más vendido."><input id="p-badges" value={ex.badges.join(', ')} onChange={e=>setEx({...ex,badges:e.target.value.split(',').map(b=>b.slice(0,24)).slice(0,3)})} onBlur={()=>setEx({...ex,badges:ex.badges.map(b=>b.trim()).filter(Boolean)})} className={inputCls}/></Field>
      <div className="flex flex-wrap gap-2">{BADGE_SUGGESTIONS.map(b=><Button key={b} type="button" size="sm" variant="outline" disabled={ex.badges.includes(b)||ex.badges.length>=3} onClick={()=>setEx({...ex,badges:[...ex.badges.filter(Boolean),b]})}>+ {b}</Button>)}</div>
      {p.variants.filter(v=>v.label.trim()).length>0&&<div className="space-y-3"><p className="text-sm font-semibold">Precio anterior (tachado)</p><p className="text-xs text-muted-foreground">Déjalo vacío si no hay oferta. Debe ser mayor que el precio actual; el porcentaje de descuento se calcula solo.</p>{p.variants.filter(v=>v.label.trim()).map((v,i)=>{const prev=ex.compare[v.label.trim()];const pct=prev&&Number(v.price)>0&&prev>Number(v.price)?Math.round((1-Number(v.price)/prev)*100):null;return <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"><p className="text-sm">{v.label} · actual C$ {v.price||'0'}</p><Field label="Precio anterior C$" htmlFor={`v-prev-${i}`}><input id={`v-prev-${i}`} type="number" min="0" step="0.01" inputMode="decimal" value={prev??''} onChange={e=>{const c={...ex.compare};const key=v.label.trim();if(e.target.value==='')delete c[key];else c[key]=Number(e.target.value);setEx({...ex,compare:c});}} className={inputCls}/></Field><p className="pb-3 text-sm font-semibold text-primary">{pct?`-${pct}%`:prev?'Debe ser mayor':''}</p></div>;})}</div>}
    </fieldset>
    <fieldset className="space-y-4 border-t border-border pt-5"><legend className="pr-3 font-semibold">Beneficios y modo de uso</legend>
      <Field label="Beneficios (uno por línea, máx. 12)" htmlFor="p-benefits"><textarea id="p-benefits" rows={5} value={benefitsText} onChange={e=>setBenefitsText(e.target.value)} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field>
      <Field label="Modo de uso" htmlFor="p-usage"><textarea id="p-usage" rows={4} maxLength={1500} value={ex.usage} onChange={e=>setEx({...ex,usage:e.target.value})} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field>
      <Field label="Advertencias" htmlFor="p-warnings"><textarea id="p-warnings" rows={3} maxLength={1500} value={ex.warnings} onChange={e=>setEx({...ex,warnings:e.target.value})} className="w-full rounded-lg border border-border bg-background p-3 text-sm"/></Field>
    </fieldset>
    <fieldset className="space-y-3 border-t border-border pt-5"><legend className="pr-3 font-semibold">Visibilidad</legend><div className="flex flex-wrap gap-5"><Toggle id="p-pub" checked={p.published} onChange={published=>setP({...p,published})} label="Publicado en la tienda"/><Toggle id="p-feat" checked={p.featured} onChange={featured=>setP({...p,featured})} label="Destacado en inicio"/></div>{p.published&&<Toggle id="p-confirm" checked={confirmed} onChange={setConfirmed} label="Confirmo fotos, precios y existencias reales"/>}</fieldset>
    {err&&<p role="alert" className="break-words text-sm text-destructive">{err}</p>}<div className="sticky bottom-0 z-10 flex flex-wrap justify-between gap-3 border-t border-border bg-background py-4">{existing?<Button type="button" variant="outline" disabled={busy||uploading} onClick={async()=>{if(!window.confirm('¿Eliminar este producto definitivamente? Las fotos compartidas se conservan.'))return;setBusy(true);const {error}=await supabase.from('products').delete().eq('id',p.id);setBusy(false);if(error)setErr(error.message);else{await writeExtras(p.id,null).catch(()=>{});onDone();}}}><Trash2/> Eliminar</Button>:<Button type="button" variant="ghost" onClick={cancel}>Cancelar</Button>}<Button type="submit" disabled={busy||uploading}><Save/> {busy?'Guardando…':p.published?'Guardar y publicar':'Guardar borrador'}</Button></div>
  </form></div>;
}
