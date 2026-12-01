# ATÖLYE ADIM — Handcrafted Istanbul Footwear Storefront

A bilingual (**TR | EN**) luxury e-commerce storefront and backoffice for **ATÖLYE ADIM**, built with **Next.js 16 (App Router + Turbopack)**, **TypeScript**, **React 19**, and **Tailwind CSS v4**. Designed around a Quiet Luxury editorial aesthetic (`#FAF9F6` ivory canvas, `#F2EFE9` sand surfaces, `#181816` ink, `#D4451E` conversion CTAs, `Cormorant Garamond` + `Plus Jakarta Sans`).

---

## Key Architecture & Engineering Highlights

- **Bilingual SSR + Client Synchronization (`TR | EN`):** Cookie-backed locale switching (`tr` / `en`) across Server Components, metadata generation, and Client interactive components with 100% dictionary key parity enforced by Vitest.
- **Dual Repository Pattern (`local` / `supabase`):** Clean repository abstraction (`CatalogRepository` and `OrderRepository`) supporting instant zero-config local portfolio demos (`DATA_PROVIDER=local`) as well as PostgreSQL/Supabase atomic RPC transactions (`DATA_PROVIDER=supabase`).
- **Server-Authoritative Pricing & Inventory Integrity:** All line totals, complimentary shipping threshold (`750 ₺`), and Cash on Delivery surcharge (`+49,00 ₺`) are calculated server-side using integer *kuruş* rounding (`toKurus` / `fromKurus`) to prevent IEEE-754 drift and client-side price tampering.
- **3D Secure Payment Flow & Signed Webhooks:** Supports Cash on Delivery and Online Card (`3D Secure` sandbox in local mode) backed by `HMAC-SHA256` raw-body signature verification (`crypto.timingSafeEqual`), replay idempotency, and fail-closed secret handling.
- **Turkish E-Commerce Legal Compliance:** Dynamic *Ön Bilgilendirme Formu*, *Mesafeli Satış Sözleşmesi*, and *KVKK Aydınlatma Metni* modals populated live with buyer, address (`81` Turkish provinces & districts), and order totals.
- **Admin Backoffice & Operations (`/admin`):**
  - Cookie-signed session authentication enforced at both Next.js Proxy (`src/proxy.ts`) and API handlers.
  - Live EU variant stock matrix (`EU 36–45`), bulk Excel/CSV catalog importer (`xlsx` + `zod`), and RFC-4180 **Aras Kargo** corporate CSV export with OWASP formula-injection neutralization.
- **Technical SEO Foundations:** Dynamic `metadataBase`, `robots.txt`, `sitemap.xml`, and XSS-escaped `schema.org` `Product` + `Offer` `JSON-LD` markup on product detail pages.

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5`
- **Styling:** Tailwind CSS `4.3.3`, `lucide-react` icons, GPU-composited motion with `prefers-reduced-motion` support
- **Validation & Data:** `zod` `4.6.7`, `xlsx` `0.18.5`, `@supabase/ssr` / `@supabase/supabase-js`
- **Testing:** Vitest `5.1.2` (`8` test suites, `42/42` passing tests)

---

## Local Setup & Verification

```bash
# 1. Install dependencies
npm install

# 2. Run development server (defaults to DATA_PROVIDER=local demo mode)
npm run dev

# 3. Run verification suite
npx next typegen
npx tsc --noEmit
npm test          # 42 Vitest tests (cart, pricing, i18n parity, repositories, Aras CSV, webhooks, Excel import)
npm run lint
npm run build
```

### Demo Admin Credentials (`DATA_PROVIDER=local`)
Visit `/admin/login` and click **Demo Admin Erişimi Doldur** to sign in immediately, inspect order telemetry, edit EU variant stock, test CSV bulk import, and export Aras Kargo dispatch sheets.
