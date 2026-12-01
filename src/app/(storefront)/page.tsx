import { BestsellersGrid } from '@/components/storefront/BestsellersGrid';
import { CategoryShowcase } from '@/components/storefront/CategoryShowcase';
import { CraftTrustStrip } from '@/components/storefront/CraftTrustStrip';
import { HeroSection } from '@/components/storefront/HeroSection';
import { getCatalogRepository } from '@/lib/repositories';

export default async function HomePage() {
  const catalog = getCatalogRepository();
  const [categories, allProducts, bestsellers] = await Promise.all([
    catalog.getCategories(),
    catalog.getProducts(),
    catalog.getProducts({ bestsellerOnly: true }),
  ]);

  return (
    <>
      <HeroSection />
      <CategoryShowcase categories={categories} />
      <BestsellersGrid
        products={bestsellers}
        allProducts={allProducts}
        categories={categories}
      />
      <CraftTrustStrip />
    </>
  );
}
