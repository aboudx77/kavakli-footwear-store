-- Migration 0002: Atomic Multi-Item Inventory RPC Functions
-- Only executable by service_role. Zero client/anon/authenticated access.

CREATE OR REPLACE FUNCTION create_order_atomic(
  p_order_data JSONB,
  p_items JSONB
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_id UUID;
  v_payment_method TEXT;
  v_initial_status TEXT;
  v_item RECORD;
  v_available INT;
BEGIN
  v_payment_method := p_order_data->>'payment_method';

  IF v_payment_method NOT IN ('online_card', 'cash_on_delivery') THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_METHOD: %', v_payment_method;
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_ORDER_ITEMS';
  END IF;

  -- Validate positive quantities across all input items first
  FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(variant_id UUID, quantity INT)
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 THEN
      RAISE EXCEPTION 'INVALID_QUANTITY: %', v_item.quantity;
    END IF;
  END LOOP;

  -- Cash on Delivery decrements stock atomically on creation (ordered by variant_id to prevent deadlocks).
  -- Online Card verifies stock exists without locking inventory prior to 3DS webhook.
  IF v_payment_method = 'cash_on_delivery' THEN
    v_initial_status := 'preparing';
    FOR v_item IN
      SELECT variant_id, SUM(quantity)::INT AS quantity
      FROM jsonb_to_recordset(p_items) AS x(variant_id UUID, quantity INT)
      GROUP BY variant_id
      ORDER BY variant_id
    LOOP
      UPDATE product_variants
      SET stock_quantity = stock_quantity - v_item.quantity
      WHERE id = v_item.variant_id AND stock_quantity >= v_item.quantity;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK: variant % has insufficient inventory', v_item.variant_id;
      END IF;
    END LOOP;
  ELSE
    v_initial_status := 'pending';
    FOR v_item IN
      SELECT variant_id, SUM(quantity)::INT AS quantity
      FROM jsonb_to_recordset(p_items) AS x(variant_id UUID, quantity INT)
      GROUP BY variant_id
      ORDER BY variant_id
    LOOP
      SELECT stock_quantity INTO v_available
      FROM product_variants
      WHERE id = v_item.variant_id;

      IF NOT FOUND OR v_available < v_item.quantity THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK: variant % has insufficient inventory', v_item.variant_id;
      END IF;
    END LOOP;
  END IF;

  INSERT INTO orders (
    order_number,
    user_id,
    status,
    payment_method,
    payment_status,
    subtotal,
    shipping_fee,
    cod_fee,
    total_amount,
    currency,
    locale,
    customer_name,
    customer_phone,
    customer_email,
    shipping_address,
    notes
  ) VALUES (
    p_order_data->>'order_number',
    NULLIF(p_order_data->>'user_id', '')::UUID,
    v_initial_status,
    v_payment_method,
    'pending',
    (p_order_data->>'subtotal')::NUMERIC,
    (p_order_data->>'shipping_fee')::NUMERIC,
    COALESCE((p_order_data->>'cod_fee')::NUMERIC, 0),
    (p_order_data->>'total_amount')::NUMERIC,
    COALESCE(p_order_data->>'currency', 'TRY'),
    COALESCE(p_order_data->>'locale', 'tr'),
    p_order_data->>'customer_name',
    p_order_data->>'customer_phone',
    NULLIF(p_order_data->>'customer_email', ''),
    p_order_data->'shipping_address',
    NULLIF(p_order_data->>'notes', '')
  ) RETURNING id INTO v_order_id;

  INSERT INTO order_items (
    order_id,
    variant_id,
    product_name_tr,
    product_name_en,
    color_tr,
    color_en,
    size,
    unit_price,
    quantity,
    total_price
  )
  SELECT
    v_order_id,
    (item->>'variant_id')::UUID,
    item->>'product_name_tr',
    item->>'product_name_en',
    item->>'color_tr',
    item->>'color_en',
    item->>'size',
    (item->>'unit_price')::NUMERIC,
    (item->>'quantity')::INT,
    (item->>'total_price')::NUMERIC
  FROM jsonb_array_elements(p_items) AS item;

  RETURN jsonb_build_object(
    'success', TRUE,
    'order_id', v_order_id,
    'order_number', p_order_data->>'order_number',
    'status', v_initial_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION confirm_online_order_atomic(
  p_order_id UUID,
  p_provider_id TEXT DEFAULT NULL
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item RECORD;
BEGIN
  UPDATE orders
  SET
    status = 'paid',
    payment_status = 'paid',
    payment_provider_id = COALESCE(p_provider_id, payment_provider_id)
  WHERE id = p_order_id
    AND payment_method = 'online_card'
    AND payment_status != 'paid'
    AND status != 'cancelled';

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  FOR v_item IN
    SELECT variant_id, SUM(quantity)::INT AS quantity
    FROM order_items
    WHERE order_id = p_order_id
    GROUP BY variant_id
    ORDER BY variant_id
  LOOP
    UPDATE product_variants
    SET stock_quantity = stock_quantity - v_item.quantity
    WHERE id = v_item.variant_id AND stock_quantity >= v_item.quantity;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'STOCK_EXHAUSTED_BEFORE_PAYMENT: variant % out of stock', v_item.variant_id;
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION restore_order_stock(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item RECORD;
  v_prev_status TEXT;
BEGIN
  SELECT status INTO v_prev_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF v_prev_status IN ('shipped', 'delivered', 'cancelled') THEN
    RETURN FALSE;
  END IF;

  -- Guard against double restoration or inflating stock on unpaid 'pending' orders
  IF v_prev_status NOT IN ('paid', 'preparing') THEN
    UPDATE orders
    SET status = 'cancelled'
    WHERE id = p_order_id AND status != 'cancelled';
    RETURN FALSE;
  END IF;

  FOR v_item IN
    SELECT variant_id, SUM(quantity)::INT AS quantity
    FROM order_items
    WHERE order_id = p_order_id
    GROUP BY variant_id
    ORDER BY variant_id
  LOOP
    UPDATE product_variants
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.variant_id;
  END LOOP;

  UPDATE orders
  SET status = 'cancelled'
  WHERE id = p_order_id;

  RETURN TRUE;
END;
$$;

-- Security: Revoke execute from public/anon/authenticated; allow service_role only
REVOKE EXECUTE ON FUNCTION create_order_atomic(JSONB, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION confirm_online_order_atomic(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION restore_order_stock(UUID) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION create_order_atomic(JSONB, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION confirm_online_order_atomic(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION restore_order_stock(UUID) TO service_role;
