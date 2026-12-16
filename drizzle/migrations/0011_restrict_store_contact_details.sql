DROP POLICY IF EXISTS "Anyone can read stores" ON public.stores;

REVOKE ALL ON public.stores FROM anon;

CREATE POLICY "Admins and assigned staff can read stores"
ON public.stores
FOR SELECT
TO authenticated
USING (
  (select public.is_admin())
  OR id IN (SELECT store_id FROM public.store_staff WHERE user_id = (select auth.uid()))
);

CREATE OR REPLACE FUNCTION public.get_store_id_for_country(p_country_code text)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.stores
  WHERE country_code = upper(trim(p_country_code)) AND is_active = true
  ORDER BY id
  LIMIT 1
$$;

REVOKE EXECUTE ON FUNCTION public.get_store_id_for_country(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_store_id_for_country(text) TO anon, authenticated, service_role;