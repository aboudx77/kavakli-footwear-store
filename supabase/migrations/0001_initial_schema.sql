-- Migration 0001: Bilingual Footwear E-Commerce Schema
-- Follows supabase-postgres-best-practices & PROJECT_RULES.md Section 3.2

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug_tr TEXT NOT NULL UNIQUE,
  slug_en TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug_tr TEXT NOT NULL UNIQUE,
  slug_en TEXT NOT NULL UNIQUE,
  description_tr TEXT NOT NULL,
  description_en TEXT NOT NULL,
  material_tr TEXT NOT NULL DEFAULT '',
  material_en TEXT NOT NULL DEFAULT '',
  purchase_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  base_price NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),
  discount_price NUMERIC(10, 2) CHECK (discount_price IS NULL OR discount_price >= 0),
  featured_image TEXT NOT NULL,
  images TEXT[] NOT NULL DEFAULT '{}',
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Product Variants (Product x Color x EU Size 36-45)
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_tr TEXT NOT NULL,
  color_en TEXT NOT NULL,
  color_code TEXT NOT NULL,
  size TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT,
  stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  purchase_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  price_override NUMERIC(10, 2) CHECK (price_override IS NULL OR price_override >= 0),
  images TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_product_color_size UNIQUE (product_id, color_tr, size)
);

-- 4. Orders
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('online_card', 'cash_on_delivery')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  payment_provider_id TEXT,
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  cod_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cod_fee >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'TRY',
  locale TEXT NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  tracking_number TEXT,
  shipping_carrier TEXT NOT NULL DEFAULT 'aras',
  aras_export_status BOOLEAN NOT NULL DEFAULT FALSE,
  shipped_at TIMESTAMPTZ,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_address JSONB NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Items
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  product_name_tr TEXT NOT NULL,
  product_name_en TEXT NOT NULL,
  color_tr TEXT NOT NULL,
  color_en TEXT NOT NULL,
  size TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INT NOT NULL CHECK (quantity > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0)
);

-- Performance & Filtering Indexes
CREATE INDEX idx_categories_active_order ON categories (is_active, display_order);
CREATE INDEX idx_products_category_active ON products (category_id, is_active);
CREATE INDEX idx_products_bestseller ON products (is_active, is_bestseller) WHERE is_bestseller = TRUE;
CREATE INDEX idx_variants_product_size ON product_variants (product_id, size);
CREATE INDEX idx_variants_stock_filter ON product_variants (size, stock_quantity) WHERE stock_quantity > 0;
CREATE INDEX idx_orders_number ON orders (order_number);
CREATE INDEX idx_orders_user_id ON orders (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);
CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_variant_id ON order_items (variant_id);
