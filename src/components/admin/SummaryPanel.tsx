import { useQuery } from '@tanstack/react-query';
import { Package, FileText, ShoppingBag, Image, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { formatCordobas } from '@/lib/format';
import { channelHref } from '@/lib/channels';
import type { ChannelKey } from '@/lib/types';
import { useAdminProducts } from './ProductsPanel';
import { SalesSummary } from './SalesSummary';

export function SummaryPanel({onSection}:{onSection:(section:string)=>void}) {
 const products=useAdminProducts();
 const query=useQuery({queryKey:['admin','summary'],queryFn:async()=>{
  const [published,drafts,orders,photos,channels,recent]=await Promise.all([
   supabase.from('products').select('id',{count:'exact',head:true}).eq('published',true),
   supabase.from('products').select('id',{count:'exact',head:true}).eq('published',false),
   supabase.from('orders').select('id',{count:'exact',head:true}).eq('status','nuevo'),
   supabase.from('products').select('id',{count:'exact',head:true}).is('image_url',null),
   supabase.from('contact_channels').select('*').order('sort_order'),
   supabase.from('orders').select('id,code,created_at,status,subtotal').order('created_at',{ascending:false}).limit(5),
  ]);
  for(const r of [published,drafts,orders,photos,channels,recent])if(r.error)throw r.error;
  return {published:published.count??0,drafts:drafts.count??0,orders:orders.count??0,photos:photos.count??0,channels:channels.data??[],recent:recent.data??[]};
 }});
 if(query.isPending)return <p>Cargando resumen…</p>;
 if(query.error)return <p role="alert" className="text-destructive">{query.error.message}</p>;
 const data=query.data;if(!data)return null;
 const metrics=[{label:'Publicados',value:data.published,icon:Package,section:'productos'},{label:'Borradores',value:data.drafts,icon:FileText,section:'productos'},{label:'Pedidos nuevos',value:data.orders,icon:ShoppingBag,section:'pedidos'},{label:'Sin foto',value:data.photos,icon:Image,section:'productos'}];
 const missingChannels=data.channels.filter(c=>!channelHref({...c,key:c.key as ChannelKey})).length;
 const missingPrices=(products.data??[]).filter(p=>!p.product_variants.some(v=>v.active&&Number(v.price)>0)).length;
 return <div className="space-y-10"><section><h2 className="mb-5 font-display text-2xl font-bold">Resumen de la tienda</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(m=><Button key={m.label} variant="outline" className="h-auto min-h-32 flex-col items-start whitespace-normal p-4" onClick={()=>onSection(m.section)}><m.icon className="text-primary"/><span className="font-display text-3xl font-bold">{m.value}</span><span className="text-xs text-muted-foreground">{m.label}</span></Button>)}</div></section><section className="border-t border-border pt-6"><h3 className="font-display text-lg font-bold">Tareas pendientes</h3><ul className="mt-3 divide-y divide-border">{[{text:`${data.photos} productos necesitan foto`,section:'productos'},{text:`${missingPrices} productos sin precio activo`,section:'productos'},{text:`${missingChannels} canales pendientes de configurar`,section:'contacto'}].map(t=><li key={t.text}><Button variant="ghost" className="h-auto min-h-12 w-full justify-between whitespace-normal text-left" onClick={()=>onSection(t.section)}>{t.text}<ArrowRight/></Button></li>)}</ul></section><section className="border-t border-border pt-6"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-lg font-bold">Pedidos recientes</h3><Button variant="link" onClick={()=>onSection('pedidos')}>Ver pedidos <ArrowRight/></Button></div>{data.recent.length===0?<p className="mt-4 text-sm text-muted-foreground">Aún no hay pedidos.</p>:<ul className="divide-y divide-border">{data.recent.map(o=><li key={o.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm"><div><p className="font-semibold text-primary">{o.code}</p><p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString('es-NI')} · {o.status}</p></div><span>{formatCordobas(Number(o.subtotal))}</span></li>)}</ul>}</section><SalesSummary/></div>;
}
