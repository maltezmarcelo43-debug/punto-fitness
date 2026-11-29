ALTER TABLE public.products ADD COLUMN gallery jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE POLICY "Admin read store media" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'store-media' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admin upload store media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'store-media' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')) AND name ~ '^(products|brands|home)/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$');
CREATE OR REPLACE FUNCTION public.validate_product_publication() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NEW.published AND (length(trim(NEW.name)) < 2 OR NEW.category_id IS NULL OR NEW.image_url IS NULL OR NOT (NEW.image_url LIKE 'https://%' OR NEW.image_url LIKE '/api/public/media?path=%') OR NOT EXISTS (SELECT 1 FROM public.product_variants WHERE product_id=NEW.id AND active AND price > 0 AND length(trim(label)) > 0)) THEN RAISE EXCEPTION 'PUBLICATION_INCOMPLETE'; END IF;
 IF jsonb_typeof(NEW.gallery) <> 'array' OR jsonb_array_length(NEW.gallery) > 6 THEN RAISE EXCEPTION 'INVALID_GALLERY'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_product_publication BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.validate_product_publication();
CREATE OR REPLACE FUNCTION public.save_admin_product(_product jsonb, _variants jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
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
  IF length(trim(coalesce(v->>'label',''))) = 0 OR length(v->>'label')>100 OR (v->>'price')::numeric < 0 OR (pub AND coalesce((v->>'active')::boolean,true) AND (v->>'price')::numeric <= 0) OR (nullif(v->>'stock','') IS NOT NULL AND (v->>'stock')::int < 0) THEN RAISE EXCEPTION 'INVALID_VARIANT'; END IF;
  vid:=coalesce(nullif(v->>'id','')::uuid,gen_random_uuid());
  IF EXISTS(SELECT 1 FROM public.product_variants WHERE id=vid AND product_id<>pid) THEN RAISE EXCEPTION 'INVALID_VARIANT'; END IF;
  INSERT INTO public.product_variants(id,product_id,label,price,stock,active,sort_order) VALUES(vid,pid,trim(v->>'label'),(v->>'price')::numeric,nullif(v->>'stock','')::int,coalesce((v->>'active')::boolean,true),pos)
  ON CONFLICT(id) DO UPDATE SET label=EXCLUDED.label,price=EXCLUDED.price,stock=EXCLUDED.stock,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order;
  keep:=array_append(keep,vid); pos:=pos+1;
 END LOOP;
 DELETE FROM public.product_variants WHERE product_id=pid AND NOT(id=ANY(keep));
 UPDATE public.products SET published=pub WHERE id=pid;
 RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.save_admin_product(jsonb,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_admin_product(jsonb,jsonb) TO authenticated;
