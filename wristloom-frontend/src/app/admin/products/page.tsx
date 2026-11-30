import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { AdminProductsClient } from '@/components/admin/AdminProductsClient';
import Link from 'next/link';
import { Plus } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Watch Catalog & Inventory',
  description: 'Manage luxury timepieces, inventory levels, and atelier pricing',
};

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const [totalProducts, products] = await Promise.all([
    db.product.count(),
    db.product.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        name: true,
        modelName: true,
        brand: true,
        referenceNumber: true,
        price: true,
        purchaseValue: true,
        caseSize: true,
        movementType: true,
        stockCount: true,
        stock: true,
        inStock: true,
        isActive: true,
        images: true,
        imageUrl: true,
        condition: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[rgba(176,141,87,0.15)]">
        <div>
          <span className="font-mono text-[10px] tracking-widest uppercase text-[#B08D57] block mb-1">
            Boutique Catalog
          </span>
          <h1 className="font-display text-2xl sm:text-3xl text-[#EDE6D6]">Watch Catalog & Inventory</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[#B08D57] bg-[rgba(176,141,87,0.10)] border border-[rgba(176,141,87,0.20)] px-3 py-1.5 rounded-[1px]">
            {totalProducts} Timepieces in Atelier
          </span>
          <Link
            href="/admin/products/add"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#B08D57] text-[#14110F] text-xs font-mono tracking-wider uppercase font-semibold rounded-[2px] hover:bg-[#c29f68] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Watch</span>
          </Link>
        </div>
      </div>

      <AdminProductsClient initialProducts={products} />
    </div>
  );
}
