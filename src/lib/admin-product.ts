import { validImageReference } from './media';
export type VariantDraft = { id?: string; label: string; price: string; stock: string; active: boolean };
export type ProductDraft = { id: string; name: string; slug: string; description: string; brand_id: string; category_id: string; subcategory_id: string; image_url: string; gallery: string[]; published: boolean; featured: boolean; sort_order: number; variants: VariantDraft[] };
export function newProduct(): ProductDraft {
  return { id: crypto.randomUUID(), name:'',slug:'',description:'',brand_id:'',category_id:'',subcategory_id:'',image_url:'',gallery:[],published:false,featured:false,sort_order:0,variants:[{ label:'',price:'',stock:'',active:true }] };
}
export function productError(p: ProductDraft): string | null {
  if (p.name.trim().length < 2 || p.name.length > 150) return 'El nombre debe tener entre 2 y 150 caracteres.';
  if (p.image_url && !validImageReference(p.image_url)) return 'Selecciona una foto válida.';
  if (p.gallery.filter(Boolean).length > 6 || p.gallery.filter(Boolean).some((url) => !validImageReference(url))) return 'La galería admite hasta seis fotos válidas.';
  for (const v of p.variants.filter((v) => v.label.trim() || v.price.trim())) {
    if (!v.label.trim() || v.label.length > 100 || !v.price.trim() || !Number.isFinite(Number(v.price)) || Number(v.price)<0) return 'Cada presentación necesita un nombre y un precio válido en C$.';
    if (v.stock && (!Number.isInteger(Number(v.stock)) || Number(v.stock)<0)) return 'Las existencias deben ser un entero no negativo o quedar vacías.';
    if (p.published && v.active && Number(v.price)<=0 && v.stock!=='0') return 'Para publicar, las presentaciones activas deben tener precio mayor que cero.';
  }
  if (p.published && (!p.image_url || !p.category_id || !p.variants.some((v) => v.active && v.label.trim() && (Number(v.price)>0 || v.stock==='0')))) return 'Para publicar necesitas foto, categoría y una presentación activa con precio mayor que cero (o con existencias en 0 para mostrarla como Agotado).';
  return null;
}
