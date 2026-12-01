# Turkish B2C Footwear E-Commerce Store — Project Rules & Context

> **Workspace:** `d:\shose web`  
> **Target Audience:** Turkish Retail Footwear Consumers (B2C, single-pair sales) & International Portfolio Reviewers / Clients  
> **Languages & Locale:** Bilingual — Turkish (`tr-TR`, Primary Default) + English (`en-US`, Switcher Toggle)  
> **Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL, Storage)  
> **Data Architecture:** Dual-Mode Repository Pattern (`DATA_PROVIDER=local` default for portfolio showcase | `DATA_PROVIDER=supabase` for live production)  
> **Payment & Logistics:** `iyzico` / `PayTR` (3D Secure) + Kapıda Ödeme (Cash on Delivery) | `Aras Kargo` workflow  

---

## 1. Project Overview & Operational Context

This application is a modern, high-conversion Turkish footwear e-commerce storefront and admin management system for a Turkish shoe manufacturer/factory. It is engineered with a **local-first repository pattern**, allowing it to run instantly in portfolio review / demo mode without external database dependencies, while being 100% production-ready for Supabase PostgreSQL with atomic transactional operations.

### Key Constraints & Business Rules:
- **Bilingual Storefront (`tr-TR` Primary + `en-US` Toggle):**
  - **Turkish (`tr`):** Primary language for domestic retail footwear shoppers. Natural Turkish footwear nomenclature, size references, checkout terminology, and legal disclosures.
  - **English (`en`):** International portfolio showcase mode for clients, recruiters, and global technical reviewers.
  - Header provides a persistent, instantaneous `TR | EN` language toggle without full page reloads.
- **Currency & Pricing:**
  - Turkish Lira (`TRY` / `₺`) is the primary operating currency.
  - Formatted dynamically per active locale (`1.499,90 ₺` in `tr` / `₺1,499.90` in `en`).
- **Product Variants & Catalog Structure:**
  - 3 main shoe categories: Erkek Ayakkabı (Men's Shoes), Kadın Ayakkabı (Women's Shoes), Sneaker & Spor (Sneakers & Sport).
  - Bilingual attributes: `name_tr`/`name_en`, `description_tr`/`description_en`, `color_tr`/`color_en`.
  - Stock is tracked at the **SKU / Variant level** (Product × Color × EU Size 36–45).
  - Color-specific imagery: each color variant links its own image gallery array so switching colors on the PDP updates thumbnails immediately.
- **Dual Data Provider (`DATA_PROVIDER=local | supabase`):**
  - **`local` (Default):** Loads high-fidelity mock catalog data from `src/data/catalog.ts` (~150+ realistic footwear variants, specs, and Turkish factory imagery). Simulates in-memory stock reservation, order placement, Excel bulk import preview, and Aras Kargo CSV generation. **Zero Supabase setup required for portfolio browsing; immune to free-tier inactivity pauses.**
  - **`supabase` (Production):** Connects to Supabase PostgreSQL utilizing atomic `plpgsql` RPCs, storage buckets, and strict Row Level Security (RLS).
- **Checkout & Legal Requirements (Turkey):**
  - **Turkish Address Schema:** İl (City), İlçe (District), Mahalle (Neighborhood), Posta Kodu (Zip Code), Açık Adres (Street Address).
  - **Legal Compliance:** Bilingual *Mesafeli Satış Sözleşmesi* (Distance Selling Contract), *Ön Bilgilendirme Koşulları* (Preliminary Information Form), and KVKK / Privacy consents.
  - **Payment Options:**
    1. Online Credit/Debit Card via `iyzico` or `PayTR` (3D Secure).
    2. *Kapıda Ödeme* (Cash/Card on Delivery) with explicit `cod_fee` surcharge recording.
- **Logistics & Shipping (Aras Kargo):**
  - Admin tracking number entry with shipment status tracking (`/siparis-takip` or `tracking`).
  - One-click corporate portal CSV bulk export matching Aras Kargo batch upload specification.

---

## 2. Active Skills Inventory & Build Phase Mapping

The following curated skills from the global environment are activated for this project:

| Skill | Category | Primary Phase | Purpose & Specific Role in Project |
| :--- | :--- | :--- | :--- |
| **`writing-plans`** | Planning | All Phases | Generates structured, bite-sized implementation specs before modifying any code. Prevents scope creep and ensures testable increments. |
| **`replica-recon`** | Analysis | Phase 1 & 2 | Reverse-engineers top Turkish footwear e-commerce patterns (e.g., Trendyol, Hotiç, FLO) for PDP variant selectors, sticky mobile CTA bars, and one-page Turkish checkouts. |
| **`supabase-postgres-best-practices`**| Architecture & DB | Phase 1 & 4 | Dictates PostgreSQL schema design, composite indexes, atomic `plpgsql` inventory RPCs, and RLS policies for `DATA_PROVIDER=supabase`. |
| **`supabase`** | Backend & Auth | Phase 1, 3, 4 | Implements `@supabase/ssr` with Next.js App Router, Supabase Auth (`admin` app_metadata vs customer session), and Supabase Storage for footwear imagery and CSV uploads. |
| **`vercel-react-best-practices`** | Frontend Architecture | Phase 2 & 3 | Enforces Next.js App Router performance rules: zero waterfalls, Server Components by default, streaming Suspense boundaries, `<Image>` optimization for shoe galleries, and direct bundle imports. |
| **`typescript-clean-code`** | Code Quality | All Phases | Enforces strict Clean Code rules in TypeScript: clean repository interfaces (`ICatalogRepository`, `IOrderRepository`), strict variant models, no `any`, and well-typed payment payloads. |
| **`clean-code`** | Code Quality | All Phases | Universal engineering standards: DRY principles, explicit naming, separation of concerns between repositories, payment adapters, shipping services, and UI components. |
| **`charles-unslop`** | UI Craft | Phase 2 & 5 | Eliminates AI design tells (purple gradients, generic glassmorphism, emoji icons, fake placeholder fluff). Implements an authentic factory-grounded footwear retail design. |
| **`taste-skill`** | UI Craft & Art Direction | Phase 2 & 5 | Proposes 3 distinct art directions derived from the factory's craftsmanship, eliminates AI-slop, and conducts multi-viewport visual audits across mobile, tablet, and desktop viewports. |
| **`ui-ux-pro-max`** | UI/UX Design | Phase 2 & 5 | Provides design intelligence for mobile-first e-commerce grids, typography pairings, accessible palettes, and intuitive header language toggle (`TR | EN`) alongside mobile navigation drawers. |
| **`frontend-design`** | Visual Design | Phase 2 & 5 | Establishes a bespoke brand aesthetic reflecting quality footwear craftsmanship (leather textures, clean neutral foundations, distinct brand accent). |
| **`charles-ux-animation`** | Micro-interactions | Phase 2 & 5 | Implements snappy, meaningful micro-interactions (instant size selector feedback, cart flyout drawer, mobile sticky purchase bar) adhering to the <400ms Doherty threshold. |
| **`charles-polish`** | Detail & Polish | Phase 5 | Hill-climbs interface quality: tabular numbers for Turkish Lira prices, optical alignment of shoe thumbnails, sub-pixel perfection, zero layout shifts. |
| **`cro`** | Conversion Optimization | Phase 3 & 5 | Optimizes checkout and PDP conversion: reduces form friction, places high-trust Turkish badges ("Kapıda Ödeme", "Değişim Garantisi", "100% Orijinal"), and handles urgency indicators. |
| **`copywriting`** | Localization & Copy | Phase 2, 3, 5 | Crafts crisp, authentic Turkish retail copy (`tr-TR`: "Hemen Al", "Tükenmek Üzere", "Sepete Ekle") and clean English localization (`en-US`: "Buy Now", "Low Stock", "Add to Cart") without robotic phrasing. |
| **`systematic-debugging`** | Diagnostics | Phase 3 & 4 | Root-cause analysis for payment callback signature validation (iyzico/PayTR hashes), webhook race conditions, and Excel/CSV parsing errors. |
| **`verification-before-completion`** | QA & Release | All Phases | Mandates empirical verification (linting, type checking, build check, functional test) before marking any task as complete. |
| **`replica-test`** | QA & E2E | Phase 6 | Executes full purchase-loop tests: product discovery -> variant selection -> cart -> address entry -> payment simulation -> admin order fulfillment. |
| **`playwright` (MCP)** | E2E Browser Testing | Phase 6 | Drives automated real-browser testing (`@playwright/mcp@latest`) to verify Turkish & English checkout flows, responsive layout stability, and admin portal operations. |

---

## 3. Architecture & Technical Conventions

### 3.1 Next.js App Router & Project Structure
- **Directory Structure:**
  ```text
  src/
  ├── app/
  │   ├── (storefront)/         # Customer-facing layout & routes
  │   │   ├── page.tsx          # Homepage (Hero, Featured, Category Showcases)
  │   │   ├── [category]/       # PLP (Product Listing Page with filters)
  │   │   ├── urun/[slug]/      # PDP (Product Detail Page with variant picker)
  │   │   ├── sepet/            # Cart page & drawer
  │   │   ├── siparis-tamamla/  # One-page checkout (Address + Payment + Legal)
  │   │   ├── siparis-takip/    # Order status tracking (by Order No + Phone)
  │   │   └── yasal/            # KVKK, Mesafeli Satış, İade ve Değişim
  │   ├── admin/                # Backoffice layout & routes (Auth protected)
  │   │   ├── page.tsx          # Dashboard (Metrics, quick stats)
  │   │   ├── urunler/          # Product list, editor, Excel/CSV bulk import
  │   │   ├── siparisler/       # Order management, Aras CSV export, tracking input
  │   │   └── kategoriler/      # Category management
  │   └── api/                  # Webhooks & server endpoints
  │       ├── payment/webhook/  # iyzico / PayTR asynchronous payment callback
  │       └── export/aras/      # Aras Kargo corporate CSV export generation
  ├── components/
  │   ├── ui/                   # Reusable atomic UI (buttons, inputs, modals, badges)
  │   ├── storefront/           # Product cards, size pickers, gallery, sticky bar, LanguageToggle
  │   └── admin/                # Excel uploader, data tables, status badges
  ├── data/
  │   └── catalog.ts            # High-fidelity bilingual local catalog data (~150+ footwear items)
  ├── lib/
  │   ├── i18n/                 # Localization dictionaries and helper hooks
  │   │   ├── tr.ts             # Turkish dictionary (Microcopy, legal, labels)
  │   │   ├── en.ts             # English dictionary
  │   │   ├── context.tsx       # Language provider & useI18n hook
  │   │   └── index.ts          # Dictionary lookup & currency formatter
  │   ├── repositories/         # Abstract Data Layer (Repository Pattern)
  │   │   ├── types.ts          # ICatalogRepository, IOrderRepository interfaces
  │   │   ├── local/            # In-memory local catalog & order repository (Default)
  │   │   │   ├── catalog.ts
  │   │   │   └── order.ts
  │   │   ├── supabase/         # Live Supabase PostgreSQL repository
  │   │   │   ├── catalog.ts
  │   │   │   └── order.ts
  │   │   └── index.ts          # Factory returning active repository based on DATA_PROVIDER
  │   ├── supabase/             # Supabase client, server, and service-role clients
  │   ├── payment/              # iyzico / PayTR integration adapters
  │   ├── shipping/             # Aras Kargo CSV generator & tracking formatting
  │   ├── utils/                # Currency formatters, bilingual slugify, date helpers
  │   └── validations/          # Zod schemas (Checkout form, Product import)
  └── types/                    # Pure TypeScript types & database schemas
  ```
- **RSC & Repository Strategy:**
  - Pages and catalog sections fetch data directly in React Server Components via `getCatalogRepository()`.
  - Repository methods return normalized domain objects (`Product`, `Category`, `Variant`), completely abstracting whether the underlying source is `src/data/catalog.ts` or Supabase PostgreSQL.
  - Interactive widgets (`SizeSelector`, `AddToCartButton`, `CartDrawer`, `FilterDrawer`, `LanguageToggle`) are isolated `'use client'` leaves.
  - Zero client-side waterfalls; stream dynamic lists using `<Suspense>`.
- **Image Optimization:**
  - Shoe images referenced by relative local paths (`/images/products/...`) or Supabase Storage URLs.
  - Rendered via `next/image` with explicit `aspect-ratio: [4/5]` or `[1/1]`, defined `sizes`, and optimized WebP/AVIF formats to eliminate CLS (Cumulative Layout Shift).

---

### 3.2 Dual Data Architecture & Schema Conventions

#### A. Repository Pattern (`DATA_PROVIDER=local | supabase`)
The repository layer decouples business logic from persistence:
```typescript
export interface ICatalogRepository {
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string, locale: 'tr' | 'en'): Promise<Category | null>;
  getProducts(filters?: ProductFilters): Promise<Product[]>;
  getProductBySlug(slug: string, locale: 'tr' | 'en'): Promise<ProductDetail | null>;
  searchProducts(query: string, locale: 'tr' | 'en'): Promise<Product[]>;
}

export interface IOrderRepository {
  createOrder(data: CreateOrderInput): Promise<CreateOrderResult>;
  confirmOnlinePayment(orderId: string): Promise<boolean>;
  getOrderById(id: string): Promise<Order | null>;
  getOrderByTracking(orderNumber: string, phone: string): Promise<Order | null>;
  listOrders(filters?: OrderFilters): Promise<Order[]>;
  updateTrackingNumber(orderId: string, trackingNumber: string): Promise<boolean>;
  cancelOrder(orderId: string): Promise<boolean>;
}
```
* **Local Mode (`DATA_PROVIDER=local`, Default):**
  * Loads structured data from `src/data/catalog.ts`.
  * Simulates stock decrements in memory/session state.
  * Facilitates instant demo runs for client reviews, testing, and portfolio deployments without Supabase connection latency or free-tier sleep interruptions.
* **Supabase Mode (`DATA_PROVIDER=supabase`):**
  * Runs production queries against Supabase PostgreSQL using `@supabase/ssr` and the Service Role client.
  * Executes atomic multi-item stock transactions via PostgreSQL `plpgsql` functions.

---

#### B. PostgreSQL Schema Design (Bilingual & Production-Ready)
```sql
-- Categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug_tr TEXT NOT NULL UNIQUE,
  slug_en TEXT NOT NULL UNIQUE,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug_tr TEXT NOT NULL UNIQUE,
  slug_en TEXT NOT NULL UNIQUE,
  description_tr TEXT NOT NULL,
  description_en TEXT NOT NULL,
  purchase_price NUMERIC(10, 2) DEFAULT 0,
  base_price NUMERIC(10, 2) NOT NULL,
  discount_price NUMERIC(10, 2),
  featured_image TEXT NOT NULL,
  images TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product variants table
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  color_tr TEXT NOT NULL,
  color_en TEXT NOT NULL,
  color_code TEXT NOT NULL,       -- Hex code e.g. '#1F2937'
  size TEXT NOT NULL,             -- EU size e.g. '41', '42'
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT,
  stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  purchase_price NUMERIC(10, 2) DEFAULT 0,
  price_override NUMERIC(10, 2),
  images TEXT[] DEFAULT '{}',     -- Color-specific gallery
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Nullable for guest checkout
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('online_card', 'cash_on_delivery')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  payment_provider_id TEXT,
  subtotal NUMERIC(10, 2) NOT NULL,
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  cod_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'TRY',
  locale TEXT NOT NULL DEFAULT 'tr' CHECK (locale IN ('tr', 'en')),
  tracking_number TEXT,
  shipping_carrier TEXT DEFAULT 'aras',
  aras_export_status BOOLEAN DEFAULT FALSE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_address JSONB NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order items table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE RESTRICT,
  product_name_tr TEXT NOT NULL,
  product_name_en TEXT NOT NULL,
  color_tr TEXT NOT NULL,
  color_en TEXT NOT NULL,
  size TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  total_price NUMERIC(10, 2) NOT NULL
);
```

---

#### C. Atomic Multi-Item Inventory Functions (PostgreSQL)
All stock manipulations occur inside atomic PostgreSQL transactions with automatic rollback:
```sql
-- Atomic order creation for Cash on Delivery (immediate stock decrement)
CREATE OR REPLACE FUNCTION create_order_atomic(
  p_order_data JSONB,
  p_items JSONB -- Array of { variant_id, product_name_tr, product_name_en, color_tr, color_en, size, unit_price, quantity, total_price }
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id UUID;
  v_item RECORD;
BEGIN
  -- 1. Validate & decrement stock for all items atomically inside a single transaction
  FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(variant_id UUID, quantity INT)
  LOOP
    UPDATE product_variants
    SET stock_quantity = stock_quantity - v_item.quantity
    WHERE id = v_item.variant_id AND stock_quantity >= v_item.quantity;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK: variant % has insufficient inventory', v_item.variant_id;
    END IF;
  END LOOP;

  -- 2. Insert order record
  INSERT INTO orders (
    order_number, user_id, status, payment_method, payment_status,
    subtotal, shipping_fee, cod_fee, total_amount, currency, locale,
    customer_name, customer_phone, customer_email, shipping_address, notes
  ) VALUES (
    p_order_data->>'order_number',
    NULLIF(p_order_data->>'user_id', '')::UUID,
    'preparing', 'cash_on_delivery', 'pending',
    (p_order_data->>'subtotal')::NUMERIC,
    (p_order_data->>'shipping_fee')::NUMERIC,
    COALESCE((p_order_data->>'cod_fee')::NUMERIC, 0),
    (p_order_data->>'total_amount')::NUMERIC,
    COALESCE(p_order_data->>'currency', 'TRY'),
    COALESCE(p_order_data->>'locale', 'tr'),
    p_order_data->>'customer_name',
    p_order_data->>'customer_phone',
    p_order_data->>'customer_email',
    p_order_data->'shipping_address',
    p_order_data->>'notes'
  ) RETURNING id INTO v_order_id;

  -- 3. Insert order items
  INSERT INTO order_items (
    order_id, variant_id, product_name_tr, product_name_en,
    color_tr, color_en, size, unit_price, quantity, total_price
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

  RETURN jsonb_build_object('success', true, 'order_id', v_order_id);
END;
$$;

-- Atomic stock decrement on verified online card payment confirmation
CREATE OR REPLACE FUNCTION confirm_online_order_atomic(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_item RECORD;
BEGIN
  -- Lock order row & update status
  UPDATE orders
  SET status = 'paid', payment_status = 'paid'
  WHERE id = p_order_id AND payment_status != 'paid';

  IF NOT FOUND THEN
    RETURN FALSE; -- Already paid or not found
  END IF;

  -- Atomically decrement stock for all items
  FOR v_item IN SELECT variant_id, quantity FROM order_items WHERE order_id = p_order_id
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

-- Restore stock on cancellation or failed order (guarded against double restoration)
CREATE OR REPLACE FUNCTION restore_order_stock(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_item RECORD;
  v_prev_status TEXT;
BEGIN
  -- Lock order row and verify stock was previously deducted (only 'paid' or 'preparing')
  SELECT status INTO v_prev_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_prev_status NOT IN ('paid', 'preparing') THEN
    UPDATE orders SET status = 'cancelled' WHERE id = p_order_id AND status != 'cancelled';
    RETURN FALSE;
  END IF;

  -- Safely restore inventory for all ordered items
  FOR v_item IN SELECT variant_id, quantity FROM order_items WHERE order_id = p_order_id
  LOOP
    UPDATE product_variants
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.variant_id;
  END LOOP;

  UPDATE orders SET status = 'cancelled' WHERE id = p_order_id;
  RETURN TRUE;
END;
$$;

-- Privileges: revoke from public roles; allow only service_role
REVOKE EXECUTE ON FUNCTION create_order_atomic FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION confirm_online_order_atomic FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION restore_order_stock FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION create_order_atomic TO service_role;
GRANT EXECUTE ON FUNCTION confirm_online_order_atomic TO service_role;
GRANT EXECUTE ON FUNCTION restore_order_stock TO service_role;
```

---

#### D. Server-Side Checkout & Strict RLS Hardening
- **No Public Client Inserts:** Direct public client-side inserts on `orders` and `order_items` are disabled in RLS policies.
- **Customer Read Access:** Authenticated customers can view only their own orders (`(user_id = auth.uid())`). Guest orders (`user_id IS NULL`) are protected from open enumeration; public guest tracking lookups run strictly through a dedicated server-side query validating `order_number` + `customer_phone`.
- **Authoritative Price & Stock Invariant:** All order creations (both authenticated and Guest Checkout) execute exclusively via a server-side Route Handler or Server Action using the repository layer:
  1. Browser submits only `{ variant_id, quantity }`, customer details, and shipping address.
  2. Server queries authoritative base/discount prices and current stock directly from the active repository (DB or local catalog).
  3. Server recalculates `subtotal`, applies the free shipping threshold rule for `shipping_fee`, adds `cod_fee` if *Kapıda Ödeme* is selected, and computes `total_amount`.
  4. Client-submitted prices and totals are completely discarded.
  5. Input payloads are strictly validated using Zod schemas (`lib/validations/checkout.ts`).
- **Admin Access:** Backoffice administrative operations are protected via RLS policies verifying `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`.

---

### 3.3 Bilingual Localization & Formatting Standards

- **Dictionary Structure (`src/lib/i18n/`):**
  - Modular dictionary schema covering:
    - `common`: Language toggle (`TR | EN`), search placeholder, cart, empty states.
    - `nav`: Category names, bestsellers, new arrivals, about factory.
    - `catalog`: Filters (size, color, category, price), stock alerts ("Son 2 Ürün" / "Only 2 Left"), sorting.
    - `product`: "Sepete Ekle" / "Add to Cart", "Hemen Al" / "Buy Now", size table modal, material details.
    - `checkout`: Form fields, validation errors, shipping options, payment method names.
    - `legal`: Contract agreements (*Mesafeli Satış Sözleşmesi* / *Distance Sales Agreement*), KVKK, Return policy.
- **Dynamic Price Formatting:**
  ```typescript
  export const formatPrice = (amount: number, locale: 'tr' | 'en' = 'tr'): string => {
    return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 2,
    }).format(amount);
  };
  ```
- **Bilingual Slugify & Turkish Character Normalization:**
  - Turkish slugs: `ı -> i`, `ğ -> g`, `ü -> u`, `ş -> s`, `ö -> o`, `ç -> c`, lowercase, trimmed.
  - English slugs: standard alphanumeric dash-separated.

---

### 3.4 Aras Kargo Workflow Specifications
1. **Corporate Portal CSV Export Format:**
   - Columns: `Alıcı Adı Soyadı`, `Alıcı Telefon`, `İl`, `İlçe`, `Adres`, `Sipariş No`, `Ödeme Tipi` (Nakit / Kredi Kartı / Peşin), `Tahsilat Tutarı` (for Kapıda Ödeme, else 0), `Kargo İçi Ürün Bilgisi`.
   - Export generated directly from Admin Orders page with status filtering (`preparing` orders ready for shipment).
2. **Tracking Number Processing:**
   - Admin inputs the Aras Kargo shipment tracking number (Barkod / Takip No).
   - Order automatically moves to `shipped` state and records timestamp.
   - Customer can track package directly on `/siparis-takip` or via direct Aras Kargo tracking link.

---

## 4. Phase-by-Phase Execution Roadmap

```mermaid
flowchart TD
    P1["Phase 1: Project Scaffolding, Repositories & Data Models"]
    P2["Phase 2: Bilingual Storefront Catalog & PDP Variant UX"]
    P3["Phase 3: Cart, Bilingual Checkout, iyzico/PayTR & Kapıda Ödeme"]
    P4["Phase 4: Admin Backoffice, Excel Bulk Import & Aras Kargo Export"]
    P5["Phase 5: Anti-Slop UI Refinement, Motion, Polish & CRO Audit"]
    P6["Phase 6: E2E Verification, Security & Production Switch"]

    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5
    P5 --> P6
```

### Phase 1: Foundation, Repositories & Data Scaffolding
- Initialize Next.js (App Router) + TypeScript + Tailwind CSS in workspace.
- Setup environment variables (`DATA_PROVIDER=local` default, with `.env.example` documenting Supabase keys).
- Build the **Repository Abstraction Layer** (`src/lib/repositories/`):
  - Implement `LocalCatalogRepository` and `LocalOrderRepository` populated with `src/data/catalog.ts` (~150+ realistic footwear variants).
  - Scaffold `SupabaseCatalogRepository` and `SupabaseOrderRepository` ready to bind when `DATA_PROVIDER=supabase`.
- Setup Bilingual `i18n` foundation (`src/lib/i18n/tr.ts`, `en.ts`, and context).
- Prepare Supabase SQL migrations adhering to `supabase-postgres-best-practices` (tables, atomic RPCs, indexes, RLS).

### Phase 2: Storefront Catalog & PDP Variant Experience
- Implement Turkish footwear layout using `taste-skill`, `frontend-design`, and `ui-ux-pro-max`:
  - Persistent Header with `TR | EN` language toggle and mobile drawer.
  - Homepage: Hero brand showcase, 3 main category banners, bestsellers grid, factory trust highlights.
  - Product Listing Page (PLP): Category view with responsive sidebar filters (Category, Size 36-45, Color, Price).
  - Product Detail Page (PDP):
    - Color-specific image gallery with thumbnail preview.
    - **Trendyol-style Fast Variant Picker:** Instant size matrix showing in-stock, low-stock, and out-of-stock sizes.
    - Mobile sticky bottom purchase bar containing product title, active variant, price, and instant "Sepete Ekle" / "Add to Cart" button.
    - Accordions for Material/Leather details, Size Guide (Numara Tablosu), and Delivery/Return conditions.

### Phase 3: Cart, Checkout, Payments & Legal Compliance
- **Cart System:**
  - Flyout drawer + standalone `/sepet` page with instant quantity updates and stock limit guard.
  - Free shipping progress bar (e.g. "500 ₺ üzeri kargo bedava" / "Free shipping over 500 ₺").
- **Checkout Flow (`/siparis-tamamla`):**
  - Frictionless single-page layout (Guest checkout supported).
  - Turkish Address selector (İl, İlçe, Mahalle, Açık Adres) with bilingual labels.
  - Payment Gateways:
    - `iyzico` Checkout Form or `PayTR` iframe/token with 3D Secure verification (in `local` mode, offers a sandbox simulator).
    - *Kapıda Ödeme* (Cash on Delivery) toggle with clear explanation and fee breakdown.
  - Bilingual Legal modals: *Mesafeli Satış Sözleşmesi* and *Ön Bilgilendirme Formu* populated dynamically.

### Phase 4: Admin Backoffice, Bulk Excel Ingestion & Shipping
- Admin authentication guard with restricted route handler.
- **Product Management:**
  - Create / Edit product and manage multi-size variant stocks.
  - **Excel / CSV Bulk Importer:** Parse `.xlsx` / `.csv` sheet with validation for ~150+ footwear rows, supporting bilingual product data and variant inventories.
- **Order & Shipping Management:**
  - Filter orders by status (`pending`, `paid`, `preparing`, `shipped`).
  - Aras Kargo bulk CSV generator formatted for the Aras corporate portal.
  - Individual or batch tracking number input moving orders to `shipped`.

### Phase 5: Anti-Slop UI Refinement, Motion, Polish & CRO
- Apply `charles-unslop` & `taste-skill`:
  - Perform multi-viewport visual auditing (mobile, tablet, desktop) to eliminate template/AI aesthetics and enforce high visual craft.
  - Strip generic AI indicators: no default purple/indigo gradients, no emoji icons, no floating pill fluff.
  - Ground visual tone in authentic factory footwear craftsmanship: rich leathers, clean stone/neutral surfaces, intentional typography.
- Apply `charles-ux-animation`:
  - Micro-interactions on variant selection, button press states (active scale 0.98), cart drawer transitions, and out-of-stock feedback under 200ms.
- Apply `charles-polish`:
  - Tabular numbers (`tabular-nums`) for all Turkish Lira prices.
  - Sub-pixel alignment for shoe thumbnails and badges.
- Apply `cro`:
  - Trust badge placement ("Fabrikadan Halka" / "Factory Direct", "Değişim ve İade Garantisi" / "Exchange Guarantee", "Aras Kargo ile Hızlı Gönderi").
  - Form validation with inline feedback and clear error states.

### Phase 6: E2E Verification, Security & Production Hardening
- **Playwright MCP Integration (`@playwright/mcp@latest`):**
  - Execute automated browser-level E2E flows directly inside Chrome: test `tr` and `en` checkout paths, responsive viewports, and admin workflows.
- Run `replica-test` suite covering:
  1. Product filter and search in both Turkish and English.
  2. Variant selection and stock prevention when out of stock.
  3. Full cart and checkout simulation in both `local` and `supabase` provider modes.
  4. Excel bulk product import parsing test.
  5. Aras Kargo CSV export integrity test.
- **Mandatory Pre-Launch Security Audit:**
  - Verify PostgreSQL RLS policies across all tables, ensuring zero unauthorized client writes to `orders`, `order_items`, `products`, and `product_variants`.
  - Client bundle scan: confirm zero private keys or Service Role secrets leak into client bundles (no `NEXT_PUBLIC_` secret prefixing).
  - Negative webhook testing: verify payment callback rejects forged HMAC-SHA256 signatures with HTTP 400/401.
  - Price manipulation penetration test: confirm client-altered cart totals are completely overridden by server-computed authoritative pricing.
- Final build verification: `npm run build` and TypeScript type-check zero warnings.

---

## 5. Engineering Invariants & Session Rules

1. **Plan First (`writing-plans`):** Never implement a non-trivial feature without a written step-by-step plan specifying files, types, and verification criteria.
2. **TypeScript Clean Code (`typescript-clean-code`):** No `any`. Explicit function return types on server actions, repositories, and API handlers. Interfaces for all variant matrix objects.
3. **Repository Layer Purity:** Storefront pages and server actions must call repository methods (`getCatalogRepository()`, `getOrderRepository()`) rather than invoking raw Supabase client calls directly in component files. This ensures seamless zero-breakage toggling between `DATA_PROVIDER=local` and `DATA_PROVIDER=supabase`.
4. **Bilingual Completeness:** Every UI string and catalog item must have both `tr` and `en` definitions in `src/lib/i18n/`. Never hardcode untranslated strings in JSX.
5. **Evidence Before Assertions (`verification-before-completion`):** Run the actual build, test, or script and verify terminal output before declaring a task finished.
6. **No Placeholders:** Do not write mock UI that fails when clicked. Every button must either perform its action or visibly communicate its state.
7. **No AI Tells:** Keep interfaces grounded in retail e-commerce standards. Respect Turkish design conventions familiar to Turkish online shoppers.
8. **Payment Webhook Verification:** Cryptographically verify `iyzico` / `PayTR` callback HMAC-SHA256 signatures against the raw request payload before updating any order status to `paid`. Never mark an order as paid based solely on browser redirects.
9. **Admin Route Lockdown:** Protect all `/admin/*` pages and admin API endpoints via Next.js Middleware and server-side Supabase Auth role checks using the `app_metadata` claim (`(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`). Unauthorized requests redirect to `/admin/login` or return `401/403`.
10. **Secret Hygiene, Payment Gateway CSP & Security Headers (`next.config.ts`):**
    - Use `next.config.ts` (Next.js App Router standard) for configuration and headers.
    - Keep all API keys and Service Role secrets strictly server-side (never prefixed with `NEXT_PUBLIC_`).
    - Enforce strict MIME-type and file-size validation on Excel/CSV imports (max 10MB) and product images (max 5MB, jpeg/png/webp) on both client and server before storage ingestion.
    - Configure rate limiting on checkout submission, order tracking, and admin login endpoints to prevent brute-force attacks and abuse.
    - Configure comprehensive security headers with explicit Content-Security-Policy (CSP) whitelisting for Turkish payment gateways (`iyzico` and `PayTR`) and 3D Secure bank redirects:
      - `frame-src 'self' https://*.iyzipay.com https://*.paytr.com https:;` (explicitly allows 3D Secure bank verification iframes/redirects).
      - `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.iyzipay.com https://*.paytr.com;`
      - `connect-src 'self' https://*.iyzipay.com https://*.paytr.com https://*.supabase.co wss://*.supabase.co;`
      - `img-src 'self' data: blob: https://*.supabase.co;`
      - `frame-ancestors 'self';` inside Content-Security-Policy (modern standard replacing legacy `X-Frame-Options`, ensuring our store cannot be framed by unauthorized third-party origins while preventing header conflicts with 3D Secure bank verification iframes).
      - `X-Content-Type-Options: nosniff`
      - `Referrer-Policy: strict-origin-when-cross-origin`
      - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
