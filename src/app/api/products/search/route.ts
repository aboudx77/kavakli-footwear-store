import { NextResponse } from 'next/server';
import { parseLocale } from '@/lib/i18n';
import { getCatalogRepository } from '@/lib/repositories';

const MAX_SEARCH_QUERY_LENGTH = 80;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') ?? '')
      .trim()
      .slice(0, MAX_SEARCH_QUERY_LENGTH);
    const locale = parseLocale(searchParams.get('locale'));

    if (!query) {
      return NextResponse.json({ results: [] });
    }

    const catalog = getCatalogRepository();
    const matches = await catalog.searchProducts(query, locale);

    // Return strictly public storefront fields (never expose purchase_price)
    const results = matches.slice(0, 8).map((p) => ({
      id: p.id,
      name_tr: p.name_tr,
      name_en: p.name_en,
      slug_tr: p.slug_tr,
      slug_en: p.slug_en,
      base_price: p.base_price,
      discount_price: p.discount_price,
      featured_image: p.featured_image,
      category_name_tr: p.category?.name_tr ?? '',
      category_name_en: p.category?.name_en ?? '',
    }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
