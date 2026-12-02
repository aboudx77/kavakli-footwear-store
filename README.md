# Kavakli Footwear Store

A modern e-commerce storefront for **Kavakli Footwear**, built with Next.js, TypeScript, Tailwind CSS, Supabase, and Playwright E2E testing.

---

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-Database_%26_Auth-3ECF8E?style=flat-square&logo=supabase)
![Playwright](https://img.shields.io/badge/Playwright-E2E_Testing-2EAD33?style=flat-square&logo=playwright)

---

## Key Features

- **E-Commerce Catalog & Product Showcase:** Responsive footwear catalog with filtering and product detail views.
- **Supabase Backend:** Product data, authentication, and storage powered by Supabase.
- **End-to-End Testing:** Automated browser tests in `tests/`.

---

## Project Structure

```text
shose web/
├── public/          # Static assets
├── src/             # Next.js App Router pages and components
├── supabase/        # Supabase configuration and migrations
├── tests/           # Playwright E2E test suites
├── .env.example     # Environment variable template
└── package.json     # Scripts and dependencies
```

---

## Installation & Running Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/aboudx77/kavakli-footwear-store.git
   cd kavakli-footwear-store
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
