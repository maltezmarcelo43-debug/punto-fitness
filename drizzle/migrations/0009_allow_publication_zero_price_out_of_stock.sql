CREATE OR REPLACE FUNCTION public.validate_product_publication() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NEW.published AND (length(trim(NEW.name)) < 2 OR NEW.category_id IS NULL OR NEW.image_url IS NULL OR NOT (NEW.image_url LIKE 'https://%' OR NEW.image_url LIKE '/api/public/media?path=%') OR NOT EXISTS (SELECT 1 FROM public.product_variants WHERE product_id=NEW.id AND active AND (price > 0 OR stock = 0) AND length(trim(label)) > 0)) THEN RAISE EXCEPTION 'PUBLICATION_INCOMPLETE'; END IF;
 IF jsonb_typeof(NEW.gallery) <> 'array' OR jsonb_array_length(NEW.gallery) > 6 THEN RAISE EXCEPTION 'INVALID_GALLERY'; END IF;
 RETURN NEW;
END $$;