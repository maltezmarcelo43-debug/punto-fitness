import { slugify } from './format';
import { parseExtras, type ProductExtras } from './product-extras';

/** Bulk product import: parses JSON pasted by the admin into validated draft rows. Nothing here touches the database. */
export const IMPORT_TEMPLATE = `[
  {
    "nombre": "",
    "marca": "",
    "categoria": "",
    "tipo": "",
    "descripcion": "",
    "presentaciones": [
      { "nombre": "2 lb", "precio_cs": 0, "precio_anterior_cs": null, "existencias": null }
    ],
    "etiquetas": ["Nuevo"],
    "beneficios": ["Beneficio 1", "Beneficio 2"],
    "modo_de_uso": "",
    "advertencias": ""
  }
]`;

export type ImportCtx = {
  cats: { id: string; name: string; parent_id: string | null }[];
  brands: { id: string; name: string }[];
  existingSlugs: string[];
};
export type ImportRow = {
  index: number;
  name: string;
  error: string | null;
  warnings: string[];
  product?: { id: string; name: string; slug: string; description: string; brand_id: string; category_id: string; subcategory_id: string };
  variants?: { label: string; price: number; stock: number | null; active: true }[];
  extras?: ProductExtras;
};

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function parseImport(text: string, ctx: ImportCtx): { rows: ImportRow[]; fatal: string | null } {
  const raw = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  if (!raw) return { rows: [], fatal: 'Pega el JSON de los productos.' };
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { rows: [], fatal: 'El texto no es un JSON válido. Revisa comas, comillas y llaves.' }; }
  if (isObj(data) && Array.isArray(data['productos'])) data = data['productos'];
  const list = Array.isArray(data) ? data : isObj(data) ? [data] : null;
  if (!list || list.length === 0) return { rows: [], fatal: 'No encontré productos en el JSON.' };
  if (list.length > 100) return { rows: [], fatal: 'Máximo 100 productos por importación.' };

  const used = new Set(ctx.existingSlugs);
  const rows: ImportRow[] = list.map((item, index) => {
    const row: ImportRow = { index: index + 1, name: '', error: null, warnings: [] };
    if (!isObj(item)) return { ...row, error: 'No es un objeto de producto.' };
    const name = str(item['nombre']);
    row.name = name;
    if (name.length < 2 || name.length > 150) return { ...row, error: 'El nombre debe tener entre 2 y 150 caracteres.' };
    const description = str(item['descripcion']);
    if (description.length > 4000) return { ...row, error: 'La descripción supera 4000 caracteres.' };

    const brandName = str(item['marca']);
    const brand = brandName ? ctx.brands.find((b) => norm(b.name) === norm(brandName)) : undefined;
    if (brandName && !brand) return { ...row, error: `La marca "${brandName}" no existe en el admin.` };
    const catName = str(item['categoria']);
    const cat = catName ? ctx.cats.find((c) => !c.parent_id && norm(c.name) === norm(catName)) : undefined;
    if (catName && !cat) return { ...row, error: `La categoría "${catName}" no existe en el admin.` };
    const subName = str(item['tipo']);
    const sub = subName && cat ? ctx.cats.find((c) => c.parent_id === cat.id && norm(c.name) === norm(subName)) : undefined;
    if (subName && !sub) return { ...row, error: `El tipo "${subName}" no existe dentro de la categoría "${catName}".` };

    const vs = item['presentaciones'];
    if (!Array.isArray(vs) || vs.length === 0 || vs.length > 20) return { ...row, error: 'Necesita entre 1 y 20 presentaciones.' };
    const variants: NonNullable<ImportRow['variants']> = [];
    const compare: Record<string, number> = {};
    for (const v of vs) {
      if (!isObj(v)) return { ...row, error: 'Una presentación no tiene el formato correcto.' };
      const label = str(v['nombre']);
      const price = Number(v['precio_cs']);
      if (!label || label.length > 100) return { ...row, error: 'Cada presentación necesita un nombre (máx. 100 caracteres).' };
      if (variants.some((x) => x.label === label)) return { ...row, error: `La presentación "${label}" está repetida.` };
      if (v['precio_cs'] === null || v['precio_cs'] === '' || !Number.isFinite(price) || price < 0) return { ...row, error: `La presentación "${label}" necesita un precio válido en C$.` };
      const stockRaw = v['existencias'];
      let stock: number | null = null;
      if (stockRaw !== null && stockRaw !== undefined && stockRaw !== '') {
        stock = Number(stockRaw);
        if (!Number.isInteger(stock) || stock < 0) return { ...row, error: `Las existencias de "${label}" deben ser un entero no negativo o null.` };
      }
      const prevRaw = v['precio_anterior_cs'];
      if (prevRaw !== null && prevRaw !== undefined && prevRaw !== '') {
        const prev = Number(prevRaw);
        if (Number.isFinite(prev) && prev > price) compare[label] = prev;
        else row.warnings.push(`Precio anterior de "${label}" ignorado (debe ser mayor que el actual).`);
      }
      variants.push({ label, price, stock, active: true });
    }
    if (variants.every((v) => v.price === 0 && v.stock !== 0)) row.warnings.push('Todos los precios están en 0: quedará como borrador. Si está agotado, pon existencias en 0 y se publicará como Agotado.');

    const extras = parseExtras({
      badges: item['etiquetas'],
      benefits: item['beneficios'],
      usage: item['modo_de_uso'],
      warnings: item['advertencias'],
      compare,
    });
    const base = slugify(name) || 'producto';
    let slug = base; let n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);
    return { ...row, product: { id: crypto.randomUUID(), name, slug, description, brand_id: brand?.id ?? '', category_id: cat?.id ?? '', subcategory_id: sub?.id ?? '' }, variants, extras };
  });
  return { rows, fatal: null };
}
