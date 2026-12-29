CREATE OR REPLACE FUNCTION public.apply_inventory_size_delta(p_stock jsonb, p_size text, p_delta integer) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v_stock jsonb := coalesce(p_stock,'{}'::jsonb); v_quantity integer;
BEGIN
 IF coalesce(p_size,'') = '' OR NOT (v_stock ? p_size) THEN RETURN v_stock; END IF;
 v_quantity := coalesce((v_stock->>p_size)::integer,0) + p_delta;
 IF v_quantity < 0 THEN RAISE EXCEPTION 'Insufficient stock for size %. Please check the recorded size count.',p_size; END IF;
 RETURN jsonb_set(v_stock, ARRAY[p_size], to_jsonb(v_quantity));
END; $$;
REVOKE ALL ON FUNCTION public.apply_inventory_size_delta(jsonb,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_inventory_size_delta(jsonb,text,integer) TO authenticated,service_role;
DO $migration$
DECLARE v_sql text; v_old text; v_new text;
BEGIN
 SELECT pg_get_functiondef(oid) INTO STRICT v_sql FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='process_pos_sale';
 v_old := 'BEGIN
  SELECT store_code, country_code';
 v_new := 'BEGIN
  IF auth.uid() IS NULL OR p_staff_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION ''Not authenticated as this staff member''; END IF;
  IF NOT (public.is_admin() OR EXISTS (SELECT 1 FROM public.store_staff WHERE user_id=auth.uid() AND store_id=p_store_id AND status=''active'')) THEN RAISE EXCEPTION ''Not authorized for this store''; END IF;
  SELECT store_code, country_code';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'POS auth anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 v_old := '''size'', COALESCE(v_item->>''size'', v_item->>''selectedSize'', ''''),';
 v_new := '''size'', COALESCE(v_item->>''size'', v_item->>''selectedSize'', ''''),
        ''stock_variant_deducted'', EXISTS (SELECT 1 FROM public.product_store_availability a WHERE a.product_id=v_prod.id AND a.store_id=p_store_id AND a.variant_stock ? COALESCE(v_item->>''size'',v_item->>''selectedSize'','''')),';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'POS size anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 v_old := '    UPDATE public.product_store_availability
    SET stock_quantity = GREATEST(0, stock_quantity - v_qty),
        is_available = GREATEST(0, stock_quantity - v_qty) > 0
    WHERE product_id = v_product_id AND store_id = p_store_id;';
 v_new := '    IF v_store_stock < v_qty THEN RAISE EXCEPTION ''Stock changed. Not enough units remain at this store.''; END IF;
    UPDATE public.product_store_availability
    SET stock_quantity = stock_quantity - v_qty,
        variant_stock = public.apply_inventory_size_delta(variant_stock, v_item->>''size'', -v_qty),
        is_available = stock_quantity - v_qty > 0
    WHERE product_id = v_product_id AND store_id = p_store_id;';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'POS deduction anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 v_old := 'product_id, store_id, staff_user_id, quantity, movement_type, reference_id, previous_stock, new_stock
    ) VALUES (
      v_product_id, p_store_id, p_staff_user_id, -v_qty, ''SALE'', NULL, v_store_stock, GREATEST(0, v_store_stock - v_qty)';
 v_new := 'product_id, store_id, staff_user_id, quantity, movement_type, reference_id, previous_stock, new_stock, variant_key
    ) VALUES (
      v_product_id, p_store_id, p_staff_user_id, -v_qty, ''SALE'', NULL, v_store_stock, v_store_stock - v_qty, nullif(v_item->>''size'','''')';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'POS history anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 EXECUTE v_sql;
 SELECT pg_get_functiondef(oid) INTO STRICT v_sql FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='void_pos_sale';
 v_old := '  IF COALESCE(v_order.is_voided, false) THEN';
 v_new := '  IF auth.uid() IS NULL OR p_staff_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION ''Not authenticated as this staff member''; END IF;
  IF NOT (public.is_admin() OR EXISTS (SELECT 1 FROM public.store_staff WHERE user_id=auth.uid() AND store_id=v_order.store_id AND status=''active'')) THEN RAISE EXCEPTION ''Not authorized for this store''; END IF;
  IF COALESCE(v_order.is_voided, false) THEN';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'Void auth anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 v_old := 'SET stock_quantity = stock_quantity + v_qty,
              is_available = true';
 v_new := 'SET stock_quantity = stock_quantity + v_qty,
              variant_stock = CASE WHEN coalesce((v_item->>''stock_variant_deducted'')::boolean,false) THEN public.apply_inventory_size_delta(variant_stock,v_item->>''size'',v_qty) ELSE variant_stock END,
              is_available = true';
 IF strpos(v_sql,v_old)=0 THEN RAISE EXCEPTION 'Void restoration anchor missing'; END IF;
 v_sql := replace(v_sql,v_old,v_new);
 EXECUTE v_sql;
END $migration$;