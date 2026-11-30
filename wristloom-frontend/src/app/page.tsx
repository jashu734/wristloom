import type { Metadata } from 'next';
import { SiteWrapper } from '@/components/layout/SiteWrapper';
import { HeroSection } from '@/components/editorial/HeroSection';
import { FeaturedCollections } from '@/components/commerce/FeaturedCollections';
import { BrandShowcaseStrip } from '@/components/commerce/BrandShowcaseStrip';
import { ServiceEntryPoints } from '@/components/editorial/ServiceEntryPoints';
import { EcosystemSection } from '@/components/editorial/EcosystemSection';
import { FeaturedTechnicians } from '@/components/services/FeaturedTechnicians';
import { TestimonialsStrip } from '@/components/editorial/TestimonialsStrip';

import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Wristloom — Crafted in Time',
  description:
    'The definitive digital ecosystem for luxury watch ownership. Discover, authenticate, maintain, and trade timepieces — all in one platform.',
};

export const revalidate = 60;

export default async function HomePage() {
  let initialBrands: any[] = [];
  let initialProducts: any[] = [];
  try {
    const [rawBrands, rawProducts] = await Promise.all([
      db.brand.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: { products: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
      db.product.findMany({
        where: { isActive: true, inStock: true },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
    ]);

    initialBrands = rawBrands.map((b: any) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logo: b.logo,
      productCount: b._count.products,
    }));

    initialProducts = rawProducts.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      modelName: p.modelName ?? p.name,
      brand: p.brand,
      referenceNumber: p.referenceNumber ?? '',
      reference_number: p.referenceNumber ?? '',
      price: p.price,
      purchaseValue: p.purchaseValue ?? p.price,
      images: p.images?.length ? p.images : [p.imageUrl || '/watches/placeholder-watch.svg'],
      imageUrl: p.imageUrl || p.images?.[0] || '/watches/placeholder-watch.svg',
      description: p.description,
      movement_type: p.movementType ?? 'Automatic',
      movementType: p.movementType ?? 'Automatic',
      movement_caliber: p.movementCaliber ?? p.movementType ?? 'Automatic',
      case_size: p.caseSize ?? '40 mm',
      caseSize: p.caseSize ?? '40 mm',
      dial_color: p.dialColor ?? 'Classic',
      condition: p.condition ?? 'New',
      stock: p.stockCount ?? p.stock ?? 1,
    }));
  } catch (err) {
    console.error('Failed to prefetch homepage data:', err);
  }

  return (
    <SiteWrapper noHeaderPadding>
      {/* 1. Hero — full-bleed with thread motif */}
      <HeroSection />

      {/* 2. Featured Collections — editorial product showcase */}
      <FeaturedCollections initialProducts={initialProducts} />

      {/* 3. Authorized Watch Houses Showcase */}
      <BrandShowcaseStrip initialBrands={initialBrands} />

      {/* 4. Service Entry Points — the ecosystem differentiator */}
      <ServiceEntryPoints />

      {/* 4. The Ecosystem — lifecycle narrative */}
      <EcosystemSection />

      {/* 5. Featured Technicians strip */}
      <FeaturedTechnicians />

      {/* 6. Testimonials strip */}
      <TestimonialsStrip />
    </SiteWrapper>
  );
}
