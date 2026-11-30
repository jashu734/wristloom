import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { AdminAnalyticsClient } from '@/components/admin/AdminAnalyticsClient';

export const metadata: Metadata = {
  title: 'Executive Analytics',
  description: 'Multi-dimensional platform analytics, revenue trends, and operational metrics',
};

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const now = new Date();
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    ordersByStatus,
    bookingsByStatus,
    productsByBrand,
    technicianRankings,
    monthlyOrderRows,
    monthlyBookingRows,
  ]: any = await Promise.all([
    db.order.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    db.repairBooking.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    db.product.groupBy({
      by: ['brand'],
      _count: { id: true },
      _sum: { stockCount: true },
    }),
    db.technician.findMany({
      orderBy: [{ completedServices: 'desc' }, { rating: 'desc' }],
      take: 8,
      select: {
        id: true,
        rating: true,
        completedServices: true,
        specializations: true,
        user: { select: { name: true, email: true, phone: true } },
      },
    }),
    db.$queryRaw`
      SELECT
        to_char(date_trunc('month', created_at), 'YYYY-MM') as ym,
        COUNT(*)::int as orders,
        COALESCE(SUM(CASE WHEN payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as revenue
      FROM orders
      WHERE created_at >= ${sixMonthsStart}
      GROUP BY 1
    `,
    db.$queryRaw`
      SELECT
        to_char(date_trunc('month', "createdAt"), 'YYYY-MM') as ym,
        COUNT(*)::int as services
      FROM repair_bookings
      WHERE "createdAt" >= ${sixMonthsStart}
      GROUP BY 1
    `,
  ]);

  const orderMonthMap = new Map<string, { orders: number; revenue: number }>();
  for (const row of monthlyOrderRows || []) {
    orderMonthMap.set(row.ym, { orders: row.orders ?? 0, revenue: row.revenue ?? 0 });
  }
  const bookingMonthMap = new Map<string, number>();
  for (const row of monthlyBookingRows || []) {
    bookingMonthMap.set(row.ym, row.services ?? 0);
  }

  const monthlyTrends = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const oStat = orderMonthMap.get(ym);
    monthlyTrends.push({
      month: label,
      revenue: oStat?.revenue ?? 0,
      orders: oStat?.orders ?? 0,
      services: bookingMonthMap.get(ym) ?? 0,
    });
  }

  const data = {
    ordersByStatus,
    bookingsByStatus,
    productsByBrand,
    technicianRankings,
    monthlyTrends,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[rgba(176,141,87,0.15)]">
        <div>
          <span className="font-mono text-[10px] tracking-widest uppercase text-[#B08D57] block mb-1">
            Business Intelligence
          </span>
          <h1 className="font-display text-2xl sm:text-3xl text-[#EDE6D6]">Platform Analytics</h1>
        </div>
        <span className="font-mono text-xs text-[#B08D57] bg-[rgba(176,141,87,0.10)] border border-[rgba(176,141,87,0.20)] px-3 py-1.5 rounded-[1px]">
          Real-Time Operational Telemetry
        </span>
      </div>

      <AdminAnalyticsClient data={data} />
    </div>
  );
}
