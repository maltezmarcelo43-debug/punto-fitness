import { supabase } from '@/integrations/supabase/client';
import { parseAllExtras, type ProductExtras } from '@/lib/product-extras';

export async function readAllExtras() {
  const { data, error } = await supabase.from('store_settings').select('value').eq('key', 'product_extras').maybeSingle();
  if (error) throw error;
  return parseAllExtras(data?.value);
}
const isEmpty = (ex: ProductExtras) => !ex.badges.length && !ex.benefits.length && !ex.usage && !ex.warnings && !Object.keys(ex.compare).length;
/** Single read-modify-write for one or many products. A null entry removes that product's extras. */
export async function writeManyExtras(entries: Record<string, ProductExtras | null>) {
  const all = await readAllExtras();
  for (const [id, ex] of Object.entries(entries)) { if (!ex || isEmpty(ex)) delete all[id]; else all[id] = ex; }
  const { error } = await supabase.from('store_settings').upsert([{ key: 'product_extras', value: all }]);
  if (error) throw error;
}
export const writeExtras = (id: string, ex: ProductExtras | null) => writeManyExtras({ [id]: ex });
