-- Seed Data: 3 Primary Turkish Footwear Categories
-- Full 150+ variant catalog seed is mirrored cleanly from src/data/catalog.ts
-- and can be imported directly via the Admin Bulk Importer or psql script.

INSERT INTO categories (id, name_tr, name_en, slug_tr, slug_en, image_url, display_order, is_active)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Erkek Ayakkabı', 'Men''s Shoes', 'erkek-ayakkabi', 'mens-shoes', '/images/categories/erkek-ayakkabi.webp', 1, TRUE),
  ('11111111-1111-4111-8111-111111111102', 'Kadın Ayakkabı', 'Women''s Shoes', 'kadin-ayakkabi', 'womens-shoes', '/images/categories/kadin-ayakkabi.webp', 2, TRUE),
  ('11111111-1111-4111-8111-111111111103', 'Sneaker & Spor', 'Sneakers & Sport', 'sneaker-spor', 'sneakers-sport', '/images/categories/sneaker-spor.webp', 3, TRUE)
ON CONFLICT (slug_tr) DO UPDATE SET
  name_tr = EXCLUDED.name_tr,
  name_en = EXCLUDED.name_en,
  slug_en = EXCLUDED.slug_en,
  image_url = EXCLUDED.image_url,
  display_order = EXCLUDED.display_order;
