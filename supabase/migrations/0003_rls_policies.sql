-- Migration 0003: Strict Row Level Security (RLS) & Column-Level Privileges
-- Zero public inserts on orders/order_items.
-- Never expose wholesale purchase_price to anon or non-admin authenticated roles.

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Column-Level Security: Revoke purchase_price exposure from public/client roles
-- (Admin mutations and wholesale purchase_price reads run server-side via service_role)
REVOKE ALL ON products FROM anon, authenticated;
GRANT SELECT (
  id, category_id, name_tr, name_en, slug_tr, slug_en,
  description_tr, description_en, material_tr, material_en,
  base_price, discount_price, featured_image, images,
  is_bestseller, is_active, created_at
) ON products TO anon, authenticated;

REVOKE ALL ON product_variants FROM anon, authenticated;
GRANT SELECT (
  id, product_id, color_tr, color_en, color_code, size,
  sku, barcode, stock_quantity, price_override, images, created_at
) ON product_variants TO anon, authenticated;

REVOKE INSERT, UPDATE, DELETE ON orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON order_items FROM anon, authenticated;

-- Public Catalog Read Policies
CREATE POLICY "Public can view active categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY "Public can view active products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY "Public can view active product variants"
  ON product_variants FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_variants.product_id AND p.is_active = TRUE
    )
  );

-- Authenticated Customer Order Read Policies (NO public insert/update/delete)
CREATE POLICY "Authenticated users can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Authenticated users can view own order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = (SELECT auth.uid())
    )
  );

-- Admin Full Access Policies (app_metadata.role = 'admin')
CREATE POLICY "Admins have full access to categories"
  ON categories FOR ALL
  TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins have full access to products"
  ON products FOR ALL
  TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins have full access to product_variants"
  ON product_variants FOR ALL
  TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins have full access to orders"
  ON orders FOR ALL
  TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins have full access to order_items"
  ON order_items FOR ALL
  TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
