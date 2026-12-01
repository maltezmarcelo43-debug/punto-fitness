import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LayoutDashboard, Package, ShoppingBag, Tags, Folder, MessageCircle, SlidersHorizontal, LogOut, Ticket, Boxes, Gift } from "lucide-react";
import { SummaryPanel } from "@/components/admin/SummaryPanel";
import { HomeSettingsPanel } from "@/components/admin/HomeSettingsPanel";
import { Button } from "@/components/ui/button";
import { AdminAuth } from "@/components/admin/AdminAuth";
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { CodesPanel } from "@/components/admin/CodesPanel";
import { BundlesPanel } from "@/components/admin/BundlesPanel";
import { ProductsPanel } from "@/components/admin/ProductsPanel";
import { BrandsPanel } from "@/components/admin/BrandsPanel";
import { CategoriesPanel } from "@/components/admin/CategoriesPanel";
import { ChannelsPanel } from "@/components/admin/ChannelsSettingsPanel";
import { RewardsPanel } from "@/components/admin/RewardsPanel";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administración · Punto Fitness" },
      { name: "description", content: "Panel de administración de Punto Fitness." },
      { property: "og:title", content: "Administración · Punto Fitness" },
      { property: "og:description", content: "Panel de administración." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const SECTIONS = [
  {id:'resumen',label:'Resumen',icon:LayoutDashboard},
  {id:'pedidos',label:'Pedidos',icon:ShoppingBag},
  {id:'productos',label:'Productos',icon:Package},
  {id:'combos',label:'Combos',icon:Boxes},
  {id:'codigos',label:'Códigos de descuento',icon:Ticket},
  {id:'recompensas',label:'Recompensas',icon:Gift},
  {id:'marcas',label:'Marcas',icon:Tags},
  {id:'categorias',label:'Categorías',icon:Folder},
  {id:'contacto',label:'Contacto',icon:MessageCircle},
  {id:'personalizar',label:'Personalizar tienda',icon:SlidersHorizontal},
];
function AdminPage() {
 return <div className="mx-auto max-w-7xl px-4 py-8"><h1 className="mb-6 font-display text-2xl font-bold">Administración</h1><AdminAuth>{signOut=><AdminWorkspace signOut={signOut}/>}</AdminAuth></div>;
}
function AdminWorkspace({signOut}:{signOut:()=>void}) {
 const [section,setSection]=useState('resumen');
 const select=(next:string)=>{if(next!==section&&window.dispatchEvent(new Event('pf-admin-leave',{cancelable:true})))setSection(next);};
 return <div className="grid min-w-0 gap-8 md:grid-cols-[200px_minmax(0,1fr)]"><aside className="md:sticky md:top-24 md:h-fit"><label className="sr-only" htmlFor="admin-section">Sección de administración</label><select id="admin-section" className="h-12 w-full rounded-lg border border-border bg-card px-3 text-sm md:hidden" value={section} onChange={e=>select(e.target.value)}>{SECTIONS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select><nav aria-label="Administración" className="hidden space-y-1 md:block">{SECTIONS.map(s=><Button key={s.id} variant={section===s.id?'secondary':'ghost'} className="w-full justify-start whitespace-normal text-left" aria-current={section===s.id?'page':undefined} onClick={()=>select(s.id)}><s.icon/>{s.label}</Button>)}</nav><Button variant="ghost" className="mt-3 w-full justify-start" onClick={()=>{if(window.dispatchEvent(new Event('pf-admin-leave',{cancelable:true})))signOut();}}><LogOut/> Cerrar sesión</Button></aside><div className="min-w-0">{section==='resumen'?<SummaryPanel onSection={select}/>:section==='pedidos'?<OrdersPanel/>:section==='productos'?<ProductsPanel/>:section==='combos'?<BundlesPanel/>:section==='codigos'?<CodesPanel/>:section==='recompensas'?<RewardsPanel/>:section==='marcas'?<BrandsPanel/>:section==='categorias'?<CategoriesPanel/>:section==='contacto'?<ChannelsPanel/>:<HomeSettingsPanel/>}</div></div>;
}
