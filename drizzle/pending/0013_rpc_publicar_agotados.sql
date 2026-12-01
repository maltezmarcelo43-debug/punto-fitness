-- PENDING / NOT APPLIED. Complements 0012 (applied 2026-12-01).
-- save_admin_product rejected published variants with price <= 0 (INVALID_VARIANT) even when sold out (stock = 0).
-- Only change vs the live body: that check adds "AND coalesce(nullif(v->>'stock','')::int,-1) <> 0". Everything else is identical.
-- Rollback: re-run this file without that added condition.
CREATE OR REPLACE FUNCTION public.save_admin_product(_product jsonb, _variants jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE pid uuid := coalesce(nullif(_product->>'id','')::uuid, gen_random_uuid()); v jsonb; vid uuid; keep uuid[] := '{}'; pos integer := 0; pub boolean := coalesce((_product->>'published')::boolean,false);
BEGIN
 IF NOT coalesce(public.has_role((SELECT auth.uid()),'admin'),false) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 IF length(trim(coalesce(_product->>'name',''))) < 2 OR length(_product->>'name') > 150 OR coalesce(_product->>'slug','') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN RAISE EXCEPTION 'INVALID_PRODUCT'; END IF;
 IF jsonb_typeof(_variants) <> 'array' OR jsonb_array_length(_variants)>20 THEN RAISE EXCEPTION 'INVALID_VARIANTS'; END IF;
 IF nullif(_product->>'subcategory_id','') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.categories WHERE id=(_product->>'subcategory_id')::uuid AND parent_id=nullif(_product->>'category_id','')::uuid) THEN RAISE EXCEPTION 'INVALID_CATEGORY'; END IF;
 IF pub AND NOT EXISTS(SELECT 1 FROM public.categories WHERE id=nullif(_product->>'category_id','')::uuid AND published AND parent_id IS NULL) THEN RAISE EXCEPTION 'INVALID_CATEGORY'; END IF;
 INSERT INTO public.products(id,name,slug,description,brand_id,category_id,subcategory_id,image_url,gallery,published,featured,sort_order)
 VALUES(pid,trim(_product->>'name'),_product->>'slug',nullif(_product->>'description',''),nullif(_product->>'brand_id','')::uuid,nullif(_product->>'category_id','')::uuid,nullif(_product->>'subcategory_id','')::uuid,nullif(_product->>'image_url',''),coalesce(_product->'gallery','[]'),false,coalesce((_product->>'featured')::boolean,false),coalesce((_product->>'sort_order')::int,0))
 ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,slug=EXCLUDED.slug,description=EXCLUDED.description,brand_id=EXCLUDED.brand_id,category_id=EXCLUDED.category_id,subcategory_id=EXCLUDED.subcategory_id,image_url=EXCLUDED.image_url,gallery=EXCLUDED.gallery,published=false,featured=EXCLUDED.featured,updated_at=now();
 FOR v IN SELECT * FROM jsonb_array_elements(_variants) LOOP
  IF length(trim(coalesce(v->>'label',''))) = 0 OR length(v->>'label')>100 OR (v->>'price')::numeric < 0 OR (pub AND coalesce((v->>'active')::boolean,true) AND (v->>'price')::numeric <= 0 AND coalesce(nullif(v->>'stock','')::int,-1) <> 0) OR (nullif(v->>'stock','') IS NOT NULL AND (v->>'stock')::int < 0) THEN RAISE EXCEPTION 'INVALID_VARIANT'; END IF;
  vid:=coalesce(nullif(v->>'id','')::uuid,gen_random_uuid());
  IF EXISTS(SELECT 1 FROM public.product_variants WHERE id=vid AND product_id<>pid) THEN RAISE EXCEPTION 'INVALID_VARIANT'; END IF;
  INSERT INTO public.product_variants(id,product_id,label,price,stock,active,sort_order) VALUES(vid,pid,trim(v->>'label'),(v->>'price')::numeric,nullif(v->>'stock','')::int,coalesce((v->>'active')::boolean,true),pos)
  ON CONFLICT(id) DO UPDATE SET label=EXCLUDED.label,price=EXCLUDED.price,stock=EXCLUDED.stock,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order;
  keep:=array_append(keep,vid); pos:=pos+1;
 END LOOP;
 DELETE FROM public.product_variants WHERE product_id=pid AND NOT(id=ANY(keep));
 UPDATE public.products SET published=pub WHERE id=pid;
 RETURN pid;
END $function$;
