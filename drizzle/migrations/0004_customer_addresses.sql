CREATE TABLE public.customer_addresses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 label text NOT NULL,
 recipient text NOT NULL,
 phone text NOT NULL,
 municipality text NOT NULL,
 address text NOT NULL,
 reference text NOT NULL DEFAULT '',
 is_default boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (char_length(btrim(label)) BETWEEN 1 AND 40),
 CHECK (char_length(btrim(recipient)) BETWEEN 2 AND 100),
 CHECK (phone ~ '^(\+?505[ -]?)?[2-9][0-9 -]{7,10}$' AND char_length(phone) <= 16),
 CHECK (char_length(btrim(municipality)) BETWEEN 2 AND 80),
 CHECK (char_length(btrim(address)) BETWEEN 5 AND 300),
 CHECK (char_length(reference) <= 200)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_addresses TO authenticated;
GRANT ALL ON public.customer_addresses TO service_role;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read addresses" ON public.customer_addresses FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners create addresses" ON public.customer_addresses FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update addresses" ON public.customer_addresses FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete addresses" ON public.customer_addresses FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE INDEX customer_addresses_user_created_idx ON public.customer_addresses(user_id, created_at);
CREATE UNIQUE INDEX customer_addresses_one_default_idx ON public.customer_addresses(user_id) WHERE is_default;
CREATE FUNCTION public.validate_customer_address() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'ADDRESS_OWNER_IMMUTABLE'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 724));
 IF TG_OP = 'INSERT' AND (SELECT count(*) FROM public.customer_addresses WHERE user_id = NEW.user_id) >= 5 THEN RAISE EXCEPTION 'ADDRESS_LIMIT'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER validate_customer_address BEFORE INSERT OR UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.validate_customer_address();
CREATE FUNCTION public.save_customer_address(_id uuid, _label text, _recipient text, _phone text, _municipality text, _address text, _reference text, _is_default boolean) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _user uuid := auth.uid(); _result uuid;
BEGIN
 IF _user IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text, 724));
 IF _id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customer_addresses WHERE id = _id AND user_id = _user) THEN RAISE EXCEPTION 'ADDRESS_NOT_FOUND'; END IF;
 IF _is_default THEN UPDATE public.customer_addresses SET is_default = false WHERE user_id = _user AND is_default; END IF;
 IF _id IS NULL THEN
 INSERT INTO public.customer_addresses(user_id,label,recipient,phone,municipality,address,reference,is_default) VALUES (_user,btrim(_label),btrim(_recipient),btrim(_phone),btrim(_municipality),btrim(_address),btrim(coalesce(_reference,'')),_is_default) RETURNING id INTO _result;
 ELSE
 UPDATE public.customer_addresses SET label=btrim(_label),recipient=btrim(_recipient),phone=btrim(_phone),municipality=btrim(_municipality),address=btrim(_address),reference=btrim(coalesce(_reference,'')),is_default=_is_default WHERE id=_id AND user_id=_user RETURNING id INTO _result;
 END IF;
 RETURN _result;
END;
$$;
REVOKE ALL ON FUNCTION public.save_customer_address(uuid,text,text,text,text,text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_customer_address(uuid,text,text,text,text,text,text,boolean) TO authenticated;
