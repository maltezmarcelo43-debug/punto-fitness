REVOKE ALL ON TABLE public.customer_addresses FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.validate_customer_address() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_customer_address() TO authenticated, service_role;