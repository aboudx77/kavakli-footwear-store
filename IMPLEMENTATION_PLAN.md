# Turkish B2C Footwear E-Commerce Store — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` or `subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a bilingual (`tr-TR` default + `en-US` toggle) Turkish B2C footwear storefront, checkout, and factory admin backoffice backed by a dual-mode Repository Pattern (`DATA_PROVIDER=local | supabase`) under the **"Quiet Luxury & Full-Bleed Editorial Retail"** design system.

**Architecture:** Next.js App Router with React Server Components fetching normalized domain models exclusively through `getCatalogRepository()` and `getOrderRepository()`. In `DATA_PROVIDER=local` mode (default), catalog, in-memory order simulation, Excel bulk import preview, and Aras Kargo CSV exports run standalone from `src/data/catalog.ts` and `public/images/products/`; switching to `DATA_PROVIDER=supabase` binds the exact PostgreSQL bilingual schema, atomic `plpgsql` inventory RPCs, and strict RLS policies.

**Tech Stack:** Next.js (App Router, `next.config.ts`), TypeScript (strict, zero `any`), Tailwind CSS v4 (`@theme inline`), Zod, Lucide React (1.5px line icons), SheetJS/CSV parser (Excel bulk import), Supabase (`@supabase/ssr`, PostgreSQL, Storage), Playwright MCP (`@playwright/mcp@latest`).

**Spec:** [PROJECT_RULES.md](file:///d:/shose%20web/PROJECT_RULES.md)

---

## Global Constraints

- **No application code in planning phase:** Only `IMPLEMENTATION_PLAN.md` is created until user approval.
- **Bilingual Completeness (`tr` + `en`):** Default locale `tr-TR`; header toggle `TR | EN` switches all UI copy (`src/lib/i18n/tr.ts`, `en.ts`) and catalog fields (`name_tr`/`name_en`, `description_tr`/`description_en`, `color_tr`/`color_en`). Primary currency is `TRY` (`₺`), formatted with `tabular-nums` (`1.499,90 ₺` in `tr`, `₺1,499.90` in `en`).
- **Repository Layer Purity:** Pages, Server Actions, and Route Handlers MUST call `getCatalogRepository()` / `getOrderRepository()`—never import raw Supabase clients inside UI components or pages.
- **Authoritative Server Pricing & Stock:** Free shipping threshold `FREE_SHIPPING_THRESHOLD_TRY = 750`, standard shipping `SHIPPING_FEE_TRY = 59.90`, Cash on Delivery surcharge `COD_FEE_TRY = 49.00`. Client-submitted prices/totals are always discarded; server recomputes totals from authoritative repository records.
- **Atomic Inventory & Security:** `cash_on_delivery` decrements stock immediately on creation; `online_card` decrements stock only on HMAC-SHA256 verified webhook confirmation (`confirm_online_order_atomic`); `restore_order_stock` only restores orders previously in `'paid' | 'preparing'`. Zero `NEXT_PUBLIC_` secrets; `next.config.ts` enforces CSP (`frame-ancestors 'self'`, `*.iyzipay.com`, `*.paytr.com`).
- **Anti-Slop Craft:** Zero purple/neon gradients, zero heavy shadows, zero emoji icons, zero unmotivated glassmorphism, zero layout-property animations (`transform` & `opacity` only), `prefers-reduced-motion` honored everywhere.

---

## Review Focus (Failure Modes Pinned by Tests)

1. **Client Cart Tampering:** Browser POSTing spoofed `unit_price: 1` or `cod_fee: 0` to checkout -> Server pricing engine test asserts DB/catalog prices and `COD_FEE_TRY` override client values.
2. **Concurrent Stock Exhaustion & Double Restoration:** Two concurrent COD orders for the last EU 42 pair, or calling `restore_order_stock` twice / on an unpaid `pending` order -> Repository & SQL invariant tests verify second order fails cleanly and stock is never inflated above original count.
3. **Turkish Glyph & Case Folding Edge Cases (`İ/i`, `I/ı`, `Ş/ş`, `Ğ/ğ`, `Ü/ü`, `Ö/ö`, `Ç/ç`):** Searching `"İĞNE"`, `"şişli"`, or slugifying Turkish product names -> Utility tests assert `toLocaleLowerCase('tr-TR')` and ASCII-safe slug mapping without broken characters.
4. **Malicious / Malformed Excel Bulk Import:** Uploading non-CSV/XLSX MIME types, >10MB files, negative stock/price, or missing bilingual headers -> Importer validator rejects cleanly with line-indexed TR/EN error messages without partial catalog corruption.
5. **Mobile (`390px`) Hover-Trap & Target Collisions:** Hover-revealed desktop EU size matrix becoming unreachable on touch devices, or sticky PDP CTA overlapping inputs/footer -> Playwright MCP layout audit verifies `>= 44x44px` tap targets, `0px` horizontal overflow at `390px`/`320px`, and touch quick-size sheet accessibility.

---

## 1. Design System & Token Specification

### 1.1 Aesthetic Direction ("Quiet Luxury & Full-Bleed Editorial Retail")
Derived from Turkish shoemaking craft (tanned leather, stone atelier surfaces, calm editorial typography inspired by Velasca, Nubikk, and Coddi):
- **Surfaces:** Flat matte ivory/sand grounds (`#FAF9F6`, `#F2EFE9`) separated by generous whitespace and subtle 8% ink hairlines (`rgba(26, 25, 24, 0.08)`).
- **Depth Cue:** One depth cue per surface—either a tonal surface step (`#FAF9F6` -> `#F2EFE9`) or a hairline border, never border + shadow + ring stacked. Floating drawers/popovers use soft warm ambient elevation (`0 8px 30px rgba(26, 25, 24, 0.08)`).
- **Icons:** `lucide-react` exclusively (`strokeWidth={1.5}`), 16px–20px inline/header icons. Zero emojis anywhere in UI or seed copy.

### 1.2 CSS Variables & Tailwind v4 `@theme inline` Tokens
Configured in `src/app/globals.css`:

```css
:root {
  /* Surfaces */
  --bg-canvas: #FAF9F6;       /* Warm Ivory primary ground */
  --bg-sand: #F2EFE9;         /* Secondary tactile sand surface */
  --bg-card: #FFFFFF;         /* Crisp product/drawer card ground when elevated */
  --bg-ink: #1A1918;          /* Deep charcoal primary CTA / dark band */

  /* Ink & Text Roles */
  --text-primary: #1A1918;    /* Charcoal ink */
  --text-secondary: #57534E;  /* Muted stone for descriptions/specs */
  --text-muted: #6B655E;      /* Subtle ink for meta/breadcrumbs */
  --text-on-dark: #FAF9F6;    /* Warm ivory on dark/cognac buttons */

  /* Brand Accent & Semantic */
  --accent-cognac: #9A5B2C;       /* Rich cognac leather accent */
  --accent-cognac-hover: #854D22; /* Darkened cognac press/hover state */
  --border-hairline: rgba(26, 25, 24, 0.10);
  --border-strong: rgba(26, 25, 24, 0.24);
  --status-success: #15803D;
  --status-error: #B91C1C;
  --status-warning: #A16207;

  /* Radii (Editorial sharp-soft discipline) */
  --radius-control: 4px;      /* Size pills, inputs, primary buttons */
  --radius-card: 6px;         /* Product/category media frames */
  --radius-drawer: 0px;       /* Full-height drawers flush to viewport edge */

  /* Motion Curves & Durations */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-enter: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-exit: cubic-bezier(0.55, 0, 1, 0.45);
  --duration-fast: 150ms;
  --duration-drawer: 280ms;
  --duration-image-zoom: 650ms;

  /* Z-Index Scale */
  --z-sticky-bar: 30;
  --z-header: 40;
  --z-backdrop: 50;
  --z-drawer: 60;
  --z-modal: 70;
}
```

### 1.3 Typography Scale & Turkish Glyph Verification
Loaded via `next/font/google` in `src/app/layout.tsx` with explicit `subsets: ['latin', 'latin-ext']` so all Turkish glyphs (`ğ, Ğ, ü, Ü, ş, Ş, ı, İ, ö, Ö, ç, Ç`) render from the authentic typeface without fallback font substitution:
- **Display Serif (`--font-display`):** `Cormorant_Garamond` (`weights: ['400', '500', '600']`, `display: 'swap'`). Used strictly for Hero `h1`, Section `h2`, Category Card titles, and PDP Product title (`text-wrap: balance`).
- **UI & Body Sans (`--font-sans`):** `Plus_Jakarta_Sans` (`weights: ['400', '500', '600']`, `display: 'swap'`). Used for navigation, size grids, buttons, body descriptions (`text-wrap: pretty`), and admin tables.

| Token Role | Desktop Size | Mobile (`390px`) Size | Line Height | Tracking | Weight |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hero Display (`h1`) | `64px` (`4rem`) | `38px` (`2.375rem`) | `1.04` | `-0.025em` | `400` / `500` |
| Section Display (`h2`) | `40px` (`2.5rem`) | `28px` (`1.75rem`) | `1.12` | `-0.02em` | `500` |
| PDP Title (`h1`) | `36px` (`2.25rem`) | `26px` (`1.625rem`) | `1.15` | `-0.015em` | `500` |
| Card Title / Subhead | `18px` (`1.125rem`) | `16px` (`1rem`) | `1.35` | `0` | `500` |
| Body / Checkout Form | `15px` (`0.9375rem`) | `16px` (`1rem` inputs prevent iOS zoom) | `1.55` | `0` | `400` |
| UI Meta / Eyebrow | `12px` (`0.75rem`) | `12px` (`0.75rem`) | `1.35` | `+0.08em` (caps only) | `500` |
| Price Figures | Inherited | Inherited | `1.2` | `0` | `500` + `tabular-nums` |

### 1.4 Spacing Scale (4px Base Grid)
- Token increments: `4, 8, 12, 16, 20, 24, 32, 48, 64, 80, 96, 128` px.
- Storefront container: `max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14`.
- Product grid gap: `gap-x-6 gap-y-10 lg:gap-x-8 lg:gap-y-12` (calm editorial breathing room).
- Editorial section vertical rhythm: `py-16 md:py-24` (80–96px spacing between landing bands).

### 1.5 Verified WCAG AA Contrast Matrix
All core combinations verified mathematically for >= 4.5:1 (normal text) and >= 3.0:1 (large text/icons):
- `#1A1918` (Ink) on `#FAF9F6` (Ivory): **16.67:1** (AAA)
- `#1A1918` (Ink) on `#F2EFE9` (Sand): **15.30:1** (AAA)
- `#57534E` (Muted Stone) on `#FAF9F6`: **7.25:1** (AAA)
- `#57534E` (Muted Stone) on `#F2EFE9`: **6.65:1** (AA+)
- `#6B655E` (Subtle Ink) on `#FAF9F6`: **5.47:1** (AA)
- `#9A5B2C` (Cognac) on `#FAF9F6`: **5.11:1** (AA)
- `#FFFFFF` on `#9A5B2C` (Cognac CTA): **5.38:1** (AA)
- `#854D22` (Cognac Hover) on `#FAF9F6`: **6.47:1** (AA+)
- `#B91C1C` (Error) on `#FAF9F6`: **6.15:1** (AA)
- `#15803D` (Success) on `#FAF9F6`: **4.76:1** (AA)
- Hero overlay text (`#FAF9F6`): Sits over a bottom-up warm ink gradient (`linear-gradient(to top, rgba(26, 25, 24, 0.72) 0%, rgba(26, 25, 24, 0.25) 45%, transparent 100%)`) guaranteeing >= 7:1 contrast regardless of shoe/leather photography brightness.

---

## 2. Motion & Interaction Architecture

### 2.1 Motion Rules & Tokens (`charles-ux-animation` + `charles-polish`)
- **Only GPU-composited properties:** Animate `transform` and `opacity` (plus `background-color`, `border-color`, `color` at `150ms`). Never animate `width`, `height`, `top`, `left`, or `margin`.
- **Single-Run Hero Entrance (`data-enter`):** Hero headline, subtitle, and CTA enter once (`translateY(12px -> 0)`, `opacity: 0 -> 1`, `450ms`, `--ease-editorial`, 80ms stagger). Never repeat entrances on scroll or re-render.
- **No Scroll-Reveal Fade-Ins on Catalog Cards:** Product grids and category cards render immediately at rest (`opacity: 1`) so fast shoppers never wait for sections to fade in.
- **`prefers-reduced-motion: reduce`:** Disables all translations, zooms, and drawer slides; state swaps happen instantaneously while keeping progress indicators visible.

### 2.2 Interaction Timing Matrix

| Interaction | Curve | Duration | Behavior & Polish Rule |
| :--- | :--- | :--- | :--- |
| Size Pill / Color Swatch Selection | `--ease-editorial` | `140ms` | Instant border/fill flip; active button scales to `0.97` on `:active`. Never change `font-weight` on selection (prevents text jitter). |
| Product / Category `4:5` Image Hover | `--ease-editorial` | `650ms` | Image scales `scale(1) -> scale(1.04)` inside `overflow-hidden` frame; gated strictly inside `@media (hover: hover) and (pointer: fine)`. |
| Header Scroll Transition | `--ease-editorial` | `250ms` | Transparent floating over `92vh` hero (`text-[#FAF9F6]`) -> frosted `#FAF9F6/92` with `backdrop-blur-md` and `1px` bottom hairline once `scrollY > 40`. |
| Slide-Over Cart & Filter Drawers | `--ease-enter` / `--ease-exit` | `280ms` in / `210ms` out | Exits run ~25% faster than entrances. Backdrop fades synchronously (`rgba(26,25,24,0.35)`). Closed drawer carries `inert` + `pointer-events-none`. |
| Free Shipping Progress Bar (`750 ₺`) | `--ease-editorial` | `260ms` | Animates via `transform: scaleX(ratio)` with `transform-origin: left center` (zero width reflow). |
| Add-to-Cart Button Async State | `--ease-editorial` | `150ms` | Immediate press scale `0.97` -> optimistic cart open + badge pulse (`scale(1 -> 1.15 -> 1)`) without 300ms spinner flicker. |
| Out-of-Stock / Validation Shake | Keyframe `translateX` | `320ms` | `[0, -8, 8, -5, 5, -2, 0]px` on invalid checkout submit or stock guard hit, moving focus directly to first error field. |

### 2.3 Responsive EU Size Matrix Degradation (`Desktop` vs `Tablet` vs `Mobile`)
- **Desktop (`>= 1024px`, `@media (hover: hover) and (pointer: fine)`):**
  - Inside `ProductCard`, an inset translucent-ivory tray (`bg-[#FAF9F6]/95`) rests at `translateY(100%)` at the bottom of the `4:5` image container.
  - On card `:hover` or `:focus-within`, the tray glides smoothly up (`translateY(0)`, `220ms`, `--ease-editorial`), exposing the available EU `36–45` pills.
  - Clicking an in-stock size pill adds that exact `variant_id` directly to the cart and opens the Cart Drawer; out-of-stock sizes are visually struck through (`line-through opacity-40 cursor-not-allowed`).
- **Mobile (`390px`) & Tablet (`768px`, coarse pointers):**
  - Hover-only UI is never used on touch viewports.
  - Instead, each `ProductCard` exposes a clean, static `+ Hızlı Ekle` / `+ Quick Add` hairline button below the color swatches (min height `44px`, full card-width or paired cleanly with color dots).
  - Tapping `+ Hızlı Ekle` opens a lightweight bottom sheet (`MobileQuickSizeSheet`) displaying large `44×44px` EU size targets with `8px` spacing (Fitts's Law) and stock badges before adding to cart.

---

## 3. Page-by-Page Structural Blueprint (RSC vs. Client Boundaries)

### 3.1 Shared Shell (`src/app/layout.tsx` & `src/components/storefront/`)
- **Server Root (`layout.tsx`):** Loads `Cormorant_Garamond` & `Plus_Jakarta_Sans` (`latin-ext`), wraps `{children}` with `<I18nProvider initialLocale={cookieLocale}>` and `<CartProvider>`, renders `<StoreHeader />`, `<CartDrawer />`, and `<StoreFooter />`.
- **StoreHeader (`'use client'` leaf for scroll/search/drawer):**
  - Left: 3 Category links (`Erkek`, `Kadın`, `Sneaker` / `Men`, `Women`, `Sneakers`) + Mobile Hamburger (`md:hidden`).
  - Center: Factory Brand Wordmark (`Cormorant Garamond`, e.g., `KAVAKLI ATÖLYE` / `ATELIER` — clean typographic wordmark).
  - Right: `TR | EN` switcher pill, Search overlay button, `/siparis-takip` icon/link, Cart trigger with live item count (`tabular-nums`).

### 3.2 Homepage (`/`, `src/app/(storefront)/page.tsx` — Server Component)
7 calm editorial bands fed by `getCatalogRepository()`:
1. **Announcement Strip + Transparent Header:** Single hairline banner above/top (`"750 ₺ üzeri Aras Kargo ücretsiz · Kapıda Ödeme seçeneği"` / `"Free Aras Kargo over 750 ₺ · Cash on Delivery available"`).
2. **`92vh` Full-Bleed Editorial Hero (`HeroSection` — RSC + `data-enter`):** Single full-bleed leather/footwear workshop hero photo, `h1` headline naming the product and buyer, 1-line craftsmanship fact, single primary CTA (`"Koleksiyonu Keşfet"` / `"Explore Collection"`).
3. **Quick Size Finder (`QuickSizeBar` — `'use client'` leaf):** Calm horizontal sand band (`#F2EFE9`) presenting `EU 36` through `EU 45` buttons (`44×44px` minimum). Clicking any size navigates to `/tum-urunler?beden=<size>`.
4. **3 Large Editorial Category Cards (`CategoryShowcase` — RSC):** Asymmetric or balanced 3-column `4:5` photography grid linking to `/erkek-ayakkabi`, `/kadin-ayakkabi`, `/sneaker-spor` (or localized slugs). Slow `scale(1.04)` over `650ms` on hover; category title + count only.
5. **Calm Bestsellers Grid (`BestsellersGrid` — RSC wrapping `ProductCard` client leaves):** 4-column desktop / 2-column mobile `4:5` cards with `gap-8`, interactive color dots swapping `featured_image` with variant `images[0]`, `tabular-nums` price, and desktop hover / mobile quick-add size selector.
6. **Factory Craft & Trust Strip (`CraftTrustStrip` — RSC):** 3 restrained columns on `#F2EFE9`: Direct from Turkish Factory (*Fabrikadan Doğrudan*), Aras Kargo Tracking & COD (*Kapıda Ödeme & Hızlı Teslimat*), 14-Day Easy Exchange (*14 Gün Koşulsuz Değişim*).
7. **Structured Turkish Legal Footer (`StoreFooter` — `'use client'` for `useI18n`):** 3 columns (Categories, Customer Care & `/siparis-takip`, Legal: KVKK, *Mesafeli Satış Sözleşmesi*, *Ön Bilgilendirme*, *İade Koşulları*), factory district address (e.g., *Gedikpaşa, Fatih / İstanbul*, no fake street numbers/VAT per `taste-skill` rule 9), and `TR | EN` toggle.

### 3.3 Product Listing Page (`/[category]` & `/tum-urunler` — Server Component + Client Filter Drawer)
- **Server Component (`page.tsx`):** Reads `searchParams` (`beden`, `renk`, `sirala`, `minFiyat`, `maxFiyat`, `stok`) and awaits `getCatalogRepository().getProducts(...)` wrapped in `<Suspense>`.
- **Client Components:**
  - `FilterSidebar` (desktop sticky rail) & `FilterDrawer` (mobile slide-over): EU Size multi-select pills, Color swatch filters, Price range inputs, In-Stock toggle, Sort dropdown (`Önerilen`, `Fiyat: Artan`, `Fiyat: Azalan`, `Yeni Gelenler`). Updates URL `searchParams` cleanly via `useRouter` (`scroll: false`).
  - `ProductGrid`: Renders `ProductCard` leaves with active filter chip bar and empty-state reset button.

### 3.4 Product Detail Page (`/urun/[slug]` — Server Component + Client Variant Matrix)
- **Server Component (`page.tsx`):** Fetches `getCatalogRepository().getProductBySlug(slug, locale)` (returns 404 `notFound()` if missing). Generates dynamic SEO `metadata` (`title`, `description`, `openGraph`) per locale.
- **Client Product Experience (`ProductDetailView`):**
  - **Left Column (`Gallery`):** Main `4:5` gallery + thumbnail strip; swipeable horizontal snap gallery on mobile. Switching color swatch immediately updates the gallery array to `variant.images` with zero layout shift.
  - **Right Column (`PurchasePanel`):**
    - Category breadcrumb, `Cormorant Garamond` product title, `tabular-nums` price (showing struck-through `base_price` + `discount_price` if discounted).
    - **Color Swatches:** Named swatch label (`Renk: Konyak` / `Color: Cognac`) + tactile circular swatch rings.
    - **Trendyol-Speed EU Size Matrix (`SizeMatrix`):** Grid of EU `36–45` pills showing exact availability:
      - In-stock (`stock >= 3`): crisp border, selectable.
      - Low-stock (`stock 1–2`): subtle cognac indicator (`Son 2` / `2 left`).
      - Out-of-stock (`stock === 0`): crossed-out muted cell, `disabled`.
    - **Primary CTA:** Single full-width *"Sepete Ekle"* / *"Add to Cart"* button (`#1A1918` ink fill, `#FAF9F6` text, `h-12`) + *"Numaranı seç"* inline prompt if clicked before picking size.
    - **Trust Micro-line:** `"Aras Kargo ile 24 saatte kargoda · Kapıda Ödeme"` + `"Numara Tablosu"` modal trigger.
    - **Details Accordions (`Accordion`):** *Malzeme & Kalıp* (Material & Fit), *Bakım Önerisi* (Care), *Teslimat & İade* (Delivery & Returns).
  - **Mobile Sticky Bottom CTA Bar (`MobileStickyBar`):** Fixed bottom bar (`md:hidden`, `IntersectionObserver` triggers only when main CTA scrolls above viewport) displaying product thumbnail/name, active `color` + `size`, `tabular-nums` price, and *"Sepete Ekle"*.

### 3.5 Cart Drawer, One-Page Checkout & Order Tracking
- **Slide-Over Cart Drawer (`CartDrawer.tsx` — `'use client'`):**
  - Free-shipping progress bar (`FREE_SHIPPING_THRESHOLD_TRY = 750`) animated via `scaleX`.
  - Line items showing `4:5` thumb, localized name, `color` + `EU size`, quantity `- / +` stepper capped at `variant.stock_quantity`, and `tabular-nums` line subtotal.
  - Clear subtotal + estimated shipping + *"Kapıda Ödeme seçeneği kasada (+49,00 ₺)"* notice.
  - Standalone `/sepet` page shares the exact same `CartContent` component.
- **One-Page Turkish Checkout (`/siparis-tamamla`):**
  - `CheckoutForm` (`'use client'` validated by shared Zod schema `lib/validations/checkout.ts`):
    1. **İletişim & Teslimat Adresi:** Full Name, Turkish Phone (`05XX XXX XX XX` masked/normalized on blur), Email (optional or confirmation), İl (Turkish 81-province selector), İlçe (cascading district selector), Mahalle, Posta Kodu, Açık Adres, Sipariş Notu.
    2. **Ödeme Yöntemi:**
       - *Kredi / Banka Kartı (`iyzico` / `PayTR` 3D Secure)* — in `local` mode renders an interactive 3D Secure Sandbox confirmation flow; in `supabase` mode initializes real `iyzico`/`PayTR` token/iframe.
       - *Kapıda Ödeme (Nakit / Kredi Kartı)* — dynamically adds `COD_FEE_TRY` (`49,00 ₺`) to summary breakdown.
    3. **Yasal Onaylar:** Dynamic modals for *Ön Bilgilendirme Formu* and *Mesafeli Satış Sözleşmesi* populated with customer/cart items, plus mandatory acceptance checkbox and KVKK notice.
  - Submits exclusively to `POST /api/orders` -> returns authoritative order summary -> redirects to `/siparis-onay/[orderNumber]`.
- **Order Tracking (`/siparis-takip`):**
  - Clean 2-field lookup (`Sipariş Numarası` + `Telefon Numarası`), queries `POST /api/orders/track` (rate-limited), and displays live order status stepper (`Alındı` -> `Hazırlanıyor` -> `Kargoya Verildi` -> `Teslim Edildi`) with clickable Aras Kargo tracking reference.

### 3.6 Admin Backoffice (`/admin` — Protected Route Group)
Restrained editorial-admin workspace (`#FAF9F6` canvas, `#F2EFE9` cards, `tabular-nums` metrics, zero neon chart bloat):
- **Auth Guard (`src/middleware.ts` + server layout check):**
  - `DATA_PROVIDER=supabase`: Enforces `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'` via `@supabase/ssr`.
  - `DATA_PROVIDER=local`: Provides a clearly labeled Demo Admin Login / Session gate (cookie-backed demo session so admin flows can be inspected and E2E-tested locally without live Supabase).
- **`/admin` (Dashboard):** 4 compact stat cards (Orders Today, Total Revenue `₺`, Pending Shipments, Low-Stock SKUs <= 3) + recent orders table.
- **`/admin/urunler` (Catalog & Excel Bulk Import):**
  - Searchable product + expandable EU size stock editor.
  - **Bulk Importer (`ExcelBulkImporter`):** Drag-and-drop `.xlsx` / `.csv` uploader (enforces MIME + `<= 10MB` limit), parses & validates every row via Zod (`name_tr`, `name_en`, `category`, `color_tr`, `color_en`, `size`, `sku`, `barcode`, `purchase_price`, `base_price`, `stock_quantity`), previews valid vs. invalid rows in a structured table, and executes bulk upsert into the active repository. Also provides a downloadable `.csv` template.
- **`/admin/siparisler` (Orders & Aras Kargo Operations):**
  - Status filter tabs (`Tümü`, `Bekleyen`, `Hazırlanan`, `Kargoda`, `İptal`).
  - **Aras Kargo Bulk CSV Export (`GET /api/export/aras`):** Generates UTF-8 BOM CSV with columns `Alıcı Adı Soyadı`, `Alıcı Telefon`, `İl`, `İlçe`, `Adres`, `Sipariş No`, `Ödeme Tipi`, `Tahsilat Tutarı`, `Kargo İçi Ürün Bilgisi` for selected or `preparing` orders.
  - Inline Aras Kargo tracking number input per order row -> updates status to `shipped` and persists timestamp.

---

## 4. Local Asset & Catalog Strategy (`DATA_PROVIDER=local`)

To guarantee zero broken external URLs, zero CLS, and realistic Turkish factory footwear aesthetics during portfolio reviews:
- **Directory Structure under `public/images/`:**
  ```text
  public/images/
  ├── hero/
  │   └── atelier-hero.webp              # 16:9 / full-bleed leather shoemaking craft hero
  ├── categories/
  │   ├── erkek-ayakkabi.webp            # 4:5 men's handcrafted leather dress/casual
  │   ├── kadin-ayakkabi.webp            # 4:5 women's leather loafers/boots/heels
  │   └── sneaker-spor.webp              # 4:5 minimalist leather sneakers
  └── products/
      ├── oxford-konyak-1.webp ...       # Studio 4:5 shoe silhouettes on warm ivory/sand
      ├── loafer-siyah-1.webp ...
      ├── chelsea-kahve-1.webp ...
      ├── sneaker-beyaz-1.webp ...
      └── ...                            # Organized cleanly by silhouette & colorway
  ```
- **Asset Sourcing & Generation Plan (Phase 1 / 2):**
  - Generate crisp, cohesive warm-studio footwear visuals (`4:5` aspect ratio for products/categories, `16:9` for hero) directly into `public/images/` using the `image-generator` subagent or verified local WebP assets so every single product card, color variant swap, and gallery angle resolves locally at `< 150 KB` WebP with `width`/`height` explicitly pinned (`800×1000` for `4:5`).
- **`src/data/catalog.ts` Architecture (~150+ Products / Variants):**
  - Defines 3 main categories (`Erkek Ayakkabı / Men's Shoes`, `Kadın Ayakkabı / Women's Shoes`, `Sneaker & Spor / Sneakers & Sport`).
  - Populates 24–30 flagship handcrafted shoe models across 2–3 leather/suede colorways each (`color_tr`/`color_en`, hex `color_code`, dedicated `images[]` per colorway) with full EU `36–45` size variants (totaling 150+ realistic SKU variants, expandable cleanly up to 150+ distinct models via structured catalog seed entries reusing verified silhouette-matched studio photo sets).
  - Deterministic stock distributions (including intentional `0` out-of-stock sizes and `1–2` low-stock sizes) so every UI state (normal, `"Son 2"`, struck-through sold out) is immediately demonstrable out of the box.

---

## 5. Granular Phase Execution Checklist (Phases 1 to 6)

### Phase 1: Foundation, Tooling, Repositories & Bilingual Schema

#### Task 1.1: Initialize Next.js App Router, Tailwind v4 & Project Config
**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `.env.example`, `.env.local`
**Interfaces:**
- Produces: Next.js 15 App Router shell, Tailwind CSS v4 `@theme inline` tokens, `next.config.ts` CSP headers (`frame-ancestors 'self'`, `*.iyzipay.com`, `*.paytr.com`, `*.supabase.co`).
- [ ] Run `npx create-next-app@latest` (App Router, TypeScript, Tailwind CSS, `src/` directory, ESLint) or scaffold cleanly into workspace, installing `lucide-react`, `zod`, `xlsx`, `@supabase/ssr`, `@supabase/supabase-js`, and `vitest` (dev).
- [ ] Configure `next.config.ts` with `images` settings and full security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) per `PROJECT_RULES.md` Section 5.10.
- [ ] Create `.env.example` and `.env.local` defaulting `DATA_PROVIDER=local`.
- [ ] Configure `src/app/globals.css` with all Section 1 CSS custom properties, `@theme inline` font/color mappings, `tabular-nums` helper, and `prefers-reduced-motion` reset.
- [ ] Verify: `npx tsc --noEmit` and `npm run build` exit 0.

#### Task 1.2: Domain Types, Turkish Utilities & Pricing Engine
**Files:**
- Create: `src/types/catalog.ts`, `src/types/order.ts`, `src/lib/utils/turkish.ts`, `src/lib/utils/pricing.ts`, `src/lib/data/turkey-locations.ts`
- Test: `tests/utils/pricing-and-turkish.test.ts`
**Interfaces:**
- Produces: `Category`, `Product`, `ProductVariant`, `Order`, `OrderItem`, `calculateOrderTotals(items, paymentMethod)`, `slugifyTurkish(text)`, `normalizeTurkishSearch(text)`, `formatPrice(amount, locale)`.
- [ ] Write failing unit tests in `tests/utils/pricing-and-turkish.test.ts` covering `calculateOrderTotals` (below/above `750 ₺`, COD `+49 ₺`, rejecting zero/negative quantities), Turkish `İ/ı/Ş/ş/Ğ/ğ` slugification/search normalization, and `formatPrice` (`tr` vs `en`).
- [ ] Run `npx vitest run tests/utils/pricing-and-turkish.test.ts` -> confirm FAIL.
- [ ] Implement domain types, `turkish.ts`, `pricing.ts`, and Turkish 81-province `turkey-locations.ts`.
- [ ] Run `npx vitest run tests/utils/pricing-and-turkish.test.ts` -> confirm PASS.

#### Task 1.3: Bilingual `i18n` Dictionary (`tr.ts` + `en.ts`)
**Files:**
- Create: `src/lib/i18n/types.ts`, `src/lib/i18n/tr.ts`, `src/lib/i18n/en.ts`, `src/lib/i18n/context.tsx`, `src/lib/i18n/index.ts`
- Test: `tests/i18n/dictionary-parity.test.ts`
**Interfaces:**
- Produces: `Locale` (`'tr' | 'en'`), `Dictionary`, `I18nProvider`, `useI18n()`.
- [ ] Write parity test asserting every key in `tr.ts` exists with non-empty string value in `en.ts` (and vice versa).
- [ ] Implement natural Turkish retail copy (`tr.ts`) and clean English localization (`en.ts`) covering all 7 homepage sections, PLP, PDP, Cart, Checkout, Order Tracking, Legal modals, and Admin screens.
- [ ] Verify: `npx vitest run tests/i18n/dictionary-parity.test.ts` -> PASS.

#### Task 1.4: Local Assets, `src/data/catalog.ts` & Dual Repository Layer
**Files:**
- Create: `public/images/hero/*`, `public/images/categories/*`, `public/images/products/*`, `src/data/catalog.ts`, `src/lib/repositories/types.ts`, `src/lib/repositories/local/catalog.ts`, `src/lib/repositories/local/order.ts`, `src/lib/repositories/supabase/catalog.ts`, `src/lib/repositories/supabase/order.ts`, `src/lib/repositories/index.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`
- Test: `tests/repositories/local-repository.test.ts`
**Interfaces:**
- Produces: `ICatalogRepository`, `IOrderRepository`, `getCatalogRepository()`, `getOrderRepository()`.
- [ ] Generate/place cohesive studio footwear assets into `public/images/` (`hero`, `categories`, `products`) so 100% of catalog image references exist locally on disk.
- [ ] Author `src/data/catalog.ts` with 3 categories and 150+ bilingual SKU variants across realistic Turkish footwear models, colors, and EU `36–45` sizes (verified against disk assets).
- [ ] Write failing tests for `LocalCatalogRepository` (filtering by size/color/category, Turkish search) and `LocalOrderRepository` (atomic multi-item stock decrement, oversell rejection rollback, COD fee calculation, guarded stock restoration).
- [ ] Implement `local` and `supabase` repository implementations and the `DATA_PROVIDER` factory in `src/lib/repositories/index.ts`.
- [ ] Verify: `npx vitest run tests/repositories/local-repository.test.ts` -> PASS.

#### Task 1.5: Supabase SQL Migrations (Production Schema, Atomic RPCs, RLS)
**Files:**
- Create: `supabase/migrations/0001_initial_schema.sql`, `supabase/migrations/0002_atomic_rpcs.sql`, `supabase/migrations/0003_rls_policies.sql`, `supabase/seed.sql`
- [ ] Write SQL migrations matching `PROJECT_RULES.md` Section 3.2 (bilingual columns, `purchase_price`, `cod_fee`, nullable `orders.user_id`, color-specific `product_variants.images`, composite indexes on `(product_id, size)`, `(category_id, is_active)`, `order_number`).
- [ ] Write `create_order_atomic`, `confirm_online_order_atomic`, and guarded `restore_order_stock` (`status IN ('paid', 'preparing')`) with explicit `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated` and `GRANT EXECUTE ... TO service_role`.
- [ ] Write RLS policies enforcing zero public inserts on `orders`/`order_items`, `(user_id = auth.uid())` customer read, and `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`.
- [ ] **Phase 1 Gate:** Run `npx tsc --noEmit && npx vitest run && npm run build` -> all PASS.

---

### Phase 2: Storefront Catalog & PDP Variant Experience

#### Task 2.1: Editorial Header, Announcement Bar, Search Overlay & Legal Footer
**Files:**
- Create: `src/components/storefront/AnnouncementBar.tsx`, `src/components/storefront/StoreHeader.tsx`, `src/components/storefront/LanguageToggle.tsx`, `src/components/storefront/SearchOverlay.tsx`, `src/components/storefront/MobileNavDrawer.tsx`, `src/components/storefront/StoreFooter.tsx`
- Modify: `src/app/layout.tsx`
- [ ] Build `StoreHeader` floating transparently over hero and transitioning smoothly (`250ms`) to frosted ivory `#FAF9F6/92` on scroll `> 40px`.
- [ ] Implement `TR | EN` language switcher updating context + persistence cookie, plus accessible `SearchOverlay` querying `GET /api/products/search`.
- [ ] Implement `StoreFooter` with 3-column navigation, `/siparis-takip`, Turkish legal modal links, and factory district details.

#### Task 2.2: Homepage 7-Section Editorial Composition
**Files:**
- Create: `src/app/(storefront)/page.tsx`, `src/components/storefront/HeroSection.tsx`, `src/components/storefront/QuickSizeBar.tsx`, `src/components/storefront/CategoryShowcase.tsx`, `src/components/storefront/BestsellersGrid.tsx`, `src/components/storefront/ProductCard.tsx`, `src/components/storefront/MobileQuickSizeSheet.tsx`, `src/components/storefront/CraftTrustStrip.tsx`
- [ ] Implement `92vh` full-bleed `HeroSection` with `data-enter` single entrance, warm gradient scrim, and `Cormorant Garamond` `h1`.
- [ ] Implement `QuickSizeBar` (`EU 36–45`, `44×44px` targets) and 3-column `4:5` `CategoryShowcase` (`scale(1.04)` over `650ms`).
- [ ] Implement `ProductCard` with color swatch photo swap, `tabular-nums` price, desktop hover-reveal size matrix, and mobile `+ Hızlı Ekle` `MobileQuickSizeSheet`.

#### Task 2.3: Product Listing Page (`/[category]` & `/tum-urunler`)
**Files:**
- Create: `src/app/(storefront)/[category]/page.tsx`, `src/app/(storefront)/tum-urunler/page.tsx`, `src/components/storefront/FilterSidebar.tsx`, `src/components/storefront/FilterDrawer.tsx`, `src/components/storefront/PlpHeader.tsx`
- [ ] Implement RSC category/all-products pages reading URL `searchParams` (`beden`, `renk`, `sirala`, `minFiyat`, `maxFiyat`, `stok`) via `getCatalogRepository()`.
- [ ] Implement responsive `FilterSidebar` (desktop) and `FilterDrawer` (mobile) with zero layout shift and instant active filter chips.

#### Task 2.4: Product Detail Page (`/urun/[slug]`)
**Files:**
- Create: `src/app/(storefront)/urun/[slug]/page.tsx`, `src/components/storefront/ProductDetailView.tsx`, `src/components/storefront/ProductGallery.tsx`, `src/components/storefront/SizeMatrix.tsx`, `src/components/storefront/SizeGuideModal.tsx`, `src/components/storefront/MobileStickyBar.tsx`
- [ ] Implement RSC `page.tsx` fetching `getProductBySlug` with dynamic bilingual SEO metadata.
- [ ] Implement `ProductGallery` swapping image arrays instantaneously when color swatches change, with mobile snap-scrolling.
- [ ] Implement Trendyol-speed `SizeMatrix` (`EU 36–45`, low-stock `"Son 2"`, disabled sold-out sizes), Accordions, `SizeGuideModal`, and `IntersectionObserver`-driven `MobileStickyBar`.
- [ ] **Phase 2 Gate:** Run `npx tsc --noEmit && npm run build` -> PASS.

---

### Phase 3: Cart, Bilingual Checkout, Payments & Legal Compliance

#### Task 3.1: Cart Context, Slide-Over Cart Drawer & `/sepet` Page
**Files:**
- Create: `src/lib/cart/context.tsx`, `src/components/storefront/CartDrawer.tsx`, `src/components/storefront/CartContent.tsx`, `src/app/(storefront)/sepet/page.tsx`
- [ ] Build `CartProvider` persisting `{ variantId, productId, quantity }` to `localStorage` and reconciling against live stock limits.
- [ ] Build `CartDrawer` (`280ms` enter / `210ms` exit, `inert` when closed) featuring `scaleX` free-shipping progress bar (`750 ₺`), `tabular-nums` pricing, stock-capped steppers, and *Kapıda Ödeme* surcharge preview.

#### Task 3.2: Authoritative Server Checkout API, Rate Limiter & Payment Webhook
**Files:**
- Create: `src/lib/validations/checkout.ts`, `src/lib/utils/rate-limit.ts`, `src/lib/payment/adapter.ts`, `src/app/api/orders/route.ts`, `src/app/api/orders/track/route.ts`, `src/app/api/payment/webhook/route.ts`
- Test: `tests/api/checkout-and-webhook.test.ts`
**Interfaces:**
- Produces: `checkoutSchema`, `POST /api/orders`, `POST /api/orders/track`, `POST /api/payment/webhook`.
- [ ] Write failing tests verifying: (1) Zod rejection on invalid Turkish phone/address, (2) client price spoofing ignored in favor of repository authoritative pricing, (3) webhook rejecting forged HMAC-SHA256 signature with HTTP `401`, (4) valid signature invoking `confirmOnlinePayment`.
- [ ] Implement Zod schema, sliding-window rate limiter, `iyzico`/`PayTR` HMAC-SHA256 adapter (plus clean `local` sandbox simulation), and `POST /api/orders` + `POST /api/orders/track` + `POST /api/payment/webhook`.
- [ ] Run `npx vitest run tests/api/checkout-and-webhook.test.ts` -> PASS.

#### Task 3.3: One-Page Turkish Checkout (`/siparis-tamamla`), Legal Modals & Tracking (`/siparis-takip`)
**Files:**
- Create: `src/app/(storefront)/siparis-tamamla/page.tsx`, `src/components/storefront/CheckoutForm.tsx`, `src/components/storefront/LegalContractModal.tsx`, `src/app/(storefront)/siparis-onay/[orderNumber]/page.tsx`, `src/app/(storefront)/siparis-takip/page.tsx`, `src/app/(storefront)/yasal/[doc]/page.tsx`
- [ ] Build frictionless guest-ready single-page checkout with cascading Turkish İl/İlçe selectors, Turkish phone formatting on blur, `online_card` vs `cash_on_delivery` radio cards, and dynamically populated bilingual *Mesafeli Satış Sözleşmesi* & *Ön Bilgilendirme* modals.
- [ ] Build `/siparis-onay/[orderNumber]` confirmation peak-end screen and `/siparis-takip` server-backed tracking timeline.
- [ ] **Phase 3 Gate:** Run `npx tsc --noEmit && npx vitest run && npm run build` -> PASS.

---

### Phase 4: Admin Backoffice, Bulk Excel Ingestion & Aras Kargo Export

#### Task 4.1: Admin Middleware, Auth Gate & Dashboard (`/admin`)
**Files:**
- Create: `src/middleware.ts`, `src/lib/auth/admin.ts`, `src/app/admin/login/page.tsx`, `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/api/admin/login/route.ts`
- [ ] Protect all `/admin/*` (excluding `/admin/login`) and `/api/admin/*` + `/api/export/*` routes via Next.js Middleware and server-side check (`(app_metadata.role === 'admin')` in `supabase` mode; secure HTTP-only signed demo cookie in `local` mode).
- [ ] Build restrained editorial `/admin` dashboard with 4 `tabular-nums` metric cards and recent orders table.

#### Task 4.2: Excel / CSV Bulk Product Importer (`/admin/urunler`)
**Files:**
- Create: `src/lib/validations/product-import.ts`, `src/lib/utils/excel-parser.ts`, `src/app/admin/urunler/page.tsx`, `src/components/admin/ExcelBulkImporter.tsx`, `src/app/api/admin/products/import/route.ts`
- Test: `tests/admin/excel-import.test.ts`
- [ ] Write failing unit tests for MIME-type (`xlsx`, `csv`), 10MB file size guard, and row-level Zod validation (bilingual names/colors, EU sizes, non-negative `purchase_price` / `base_price` / `stock_quantity`).
- [ ] Implement client preview table (valid rows vs error diagnostics) + downloadable sample CSV + server `POST /api/admin/products/import` route upserting via repository.
- [ ] Run `npx vitest run tests/admin/excel-import.test.ts` -> PASS.

#### Task 4.3: Order Management & Aras Kargo Corporate CSV Export (`/admin/siparisler`)
**Files:**
- Create: `src/lib/shipping/aras-csv.ts`, `src/app/admin/siparisler/page.tsx`, `src/components/admin/AdminOrdersTable.tsx`, `src/app/api/export/aras/route.ts`, `src/app/api/admin/orders/[id]/tracking/route.ts`
- Test: `tests/shipping/aras-csv.test.ts`
- [ ] Write failing test asserting Aras Kargo CSV output includes UTF-8 BOM, exact 9 corporate columns, correct `Tahsilat Tutarı` (`total_amount` for `cash_on_delivery`, `0` for `online_card`), and proper CSV formula-injection escaping (`=`, `+`, `-`, `@`).
- [ ] Implement `aras-csv.ts`, protected `GET /api/export/aras`, and `PATCH /api/admin/orders/[id]/tracking` moving orders to `shipped`.
- [ ] **Phase 4 Gate:** Run `npx tsc --noEmit && npx vitest run && npm run build` -> PASS.

---

### Phase 5: Anti-Slop UI Refinement, Motion, Polish & CRO Audit

#### Task 5.1: `charles-unslop`, `taste-skill` & `charles-polish` Multi-Viewport Pass
- [ ] Audit all storefront & admin screens against `charles-unslop` checklist: strip any stray shadows/borders stacking, verify zero emoji icons, ensure warm `#FAF9F6`/`#F2EFE9` ground harmony, and verify `Cormorant Garamond` Turkish glyphs (`ğ, ü, ş, ı, İ, ö, ç`).
- [ ] Audit `charles-polish` details: `tabular-nums` on every `₺` figure, optical icon padding, zero CLS on `4:5` galleries, `16px` minimum input font size on mobile, `inert` closed drawers.
- [ ] Audit `charles-ux-animation` & `cro`: verify `<200ms` size/swatch responsiveness, interruptible drawers, trust line placement near primary PDP/Checkout CTAs, and inline field-level error recovery.

---

### Phase 6: E2E Verification, Security Audit & Production Readiness

#### Task 6.1: Playwright MCP Browser E2E & Multi-Viewport Visual Audit
- [ ] Start local Next.js production build (`npm run build && npm run start`).
- [ ] Execute Playwright MCP (`@playwright/mcp@latest`) flows across `1440×900`, `768×1024`, and `390×844` (plus `320px` overflow check):
  1. Homepage hero, Quick Size Finder (`EU 42` -> PLP), Category Cards, and `TR | EN` language toggle.
  2. PLP filter application (Size + Color + Stock) and PDP color-gallery switching + EU size selection.
  3. Mobile (`390×844`) `+ Hızlı Ekle` touch sheet & PDP sticky bottom bar visibility without overlapping content.
  4. Full Guest Checkout (Turkish address + *Kapıda Ödeme* + Legal modal acceptance) -> confirmation -> `/siparis-takip`.
  5. Admin login -> Excel CSV import preview -> Aras Kargo CSV download -> tracking number entry.
  6. `prefers-reduced-motion: reduce` verification + zero console errors / zero 404 images.

#### Task 6.2: Mandatory Pre-Launch Security Audit
- [ ] Verify RLS SQL files disable public inserts on `orders` / `order_items` and use `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`.
- [ ] Scan `.next/static/` client bundles to confirm zero `SUPABASE_SERVICE_ROLE_KEY`, `IYZICO_SECRET_KEY`, or `PAYTR_SECRET_KEY` strings appear anywhere in client JS.
- [ ] Confirm negative webhook HMAC test and client cart price-tampering test pass in CI suite.
- [ ] **Final Release Gate:** Run `npx tsc --noEmit && npx vitest run && npm run lint && npm run build` -> 100% PASS.
