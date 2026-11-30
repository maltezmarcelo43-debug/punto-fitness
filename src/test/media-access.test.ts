import { describe, expect, it, vi } from 'vitest';
import { publicMediaAllowed } from '@/lib/media-access';
import { mediaUrl } from '@/lib/media';
import { readFileSync } from 'node:fs';
const path='products/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.webp';
describe('media permissions',()=>{
 it('rejects drafts and unattached files before downloading',()=>{
  const download=vi.fn();
  const allowed=publicMediaAllowed(path,[{published:false,image:mediaUrl(path),gallery:[]}],[],null);
  if(allowed) download();
  expect(allowed).toBe(false);expect(download).not.toHaveBeenCalled();
  expect(publicMediaAllowed(path,[],[],null)).toBe(false);
 });
 it('allows only a linked published image, gallery or current homepage',()=>{
  expect(publicMediaAllowed(path,[{published:true,image:mediaUrl(path),gallery:[]}],[],null)).toBe(true);
  expect(publicMediaAllowed(path,[{published:true,image:null,gallery:[mediaUrl(path)]}],[],null)).toBe(true);
  expect(publicMediaAllowed(path,[],[{published:true,image:mediaUrl(path)}],null)).toBe(true);
  expect(publicMediaAllowed(path,[],[],mediaUrl(path))).toBe(true);
  expect(publicMediaAllowed(path,[],[],null,[mediaUrl(path)])).toBe(true);
  expect(publicMediaAllowed(path,[],[],null,['otra'])).toBe(false);
 });
 it('restricts bucket insertion to authenticated admin role in applied policy',()=>{
  const sql=readFileSync('drizzle/migrations/0003_admin_media_and_product_editor.sql','utf8');
  const statement=sql.split(';').find(s=>s.includes('CREATE POLICY "Admin upload store media"'));
  expect(statement).toBeDefined();
  expect(statement).toContain('FOR INSERT TO authenticated');
  expect(statement).toContain("bucket_id = 'store-media'");
  expect(statement).toContain("public.has_role((SELECT auth.uid()), 'admin')");
  expect(statement).not.toContain('TO anon');
 });
});