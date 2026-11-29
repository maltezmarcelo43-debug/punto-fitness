import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const schema=readFileSync('drizzle/migrations/0004_customer_addresses.sql','utf8');
const restriction=readFileSync('drizzle/migrations/0005_restrict_customer_address_grants.sql','utf8');
describe('private customer address database rules',()=>{
 it('restricts all four operations to the authenticated owner',()=>{
  expect(schema).toContain('ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY');
  for(const command of ['SELECT','INSERT','UPDATE','DELETE']){
   const policy=schema.split('\n').find(line=>line.includes(`FOR ${command} TO authenticated`));
   expect(policy).toContain('(select auth.uid()) = user_id');
  }
  expect(restriction).toContain('REVOKE ALL ON TABLE public.customer_addresses FROM anon, PUBLIC');
 });
 it('checks the five-address limit under a transactional user lock',()=>{
  expect(schema).toContain('pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 724))');
  expect(schema).toContain("IF TG_OP = 'INSERT' AND (SELECT count(*) FROM public.customer_addresses WHERE user_id = NEW.user_id) >= 5");
  expect(schema).toContain("RAISE EXCEPTION 'ADDRESS_LIMIT'");
 });
 it('keeps save invoker-scoped and makes the default unique per owner',()=>{
  expect(schema).toContain('RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER');
  expect(schema).toContain('customer_addresses_one_default_idx ON public.customer_addresses(user_id) WHERE is_default');
  expect(schema).toContain("IF _id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customer_addresses WHERE id = _id AND user_id = _user)");
  expect(schema).toContain('FROM PUBLIC, anon');
 });
});
