// ============================================================
// Wristloom — Admin Dashboard Aggregates API
// Consolidated SQL metrics, strict select projections, Admin RBAC
// ============================================================

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOf7DaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOf30DaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      totalUsers,
      totalCustomers,
      totalTechnicians,
      totalProducts,
      [orderStatsRaw],
      [bookingStatsRaw],
      recentOrders,
      lowStockProducts,
      recentBookings,
    ]: any = await Promise.all([
      db.user.count(),
      db.user.count({ where: { role: 'CUSTOMER' } }),
      db.technician.count(),
      db.product.count(),

      // Consolidated Order statistics and revenue windows in 1 SQL query
      db.$queryRaw`
        SELECT
          COUNT(*)::int as total_orders,
          COUNT(CASE WHEN status = 'PENDING' THEN 1 END)::int as pending_orders,
          COALESCE(SUM(CASE WHEN payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as order_revenue_sum,
          COALESCE(SUM(CASE WHEN created_at >= ${startOfToday} AND payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as today_order_rev,
          COALESCE(SUM(CASE WHEN created_at >= ${startOf7DaysAgo} AND payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as week_order_rev,
          COALESCE(SUM(CASE WHEN created_at >= ${startOf30DaysAgo} AND payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as month_order_rev,
          COALESCE(SUM(CASE WHEN created_at >= ${startOfYear} AND payment_status IN ('FULLY_PAID', 'DEPOSIT_PAID') THEN total_amount ELSE 0 END), 0)::float as year_order_rev
        FROM orders;
      `,

      // Consolidated Service booking statistics and revenue windows in 1 SQL query
      db.$queryRaw`
        SELECT
          COUNT(*)::int as total_bookings,
          COUNT(CASE WHEN status = 'PENDING' THEN 1 END)::int as pending_bookings,
          COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END)::int as completed_services,
          COALESCE(SUM(CASE WHEN "paymentStatus" IN ('DEPOSIT_PAID', 'FULLY_PAID') THEN "depositAmount" ELSE 0 END), 0)::float as service_revenue_sum,
          COALESCE(SUM(CASE WHEN "createdAt" >= ${startOfToday} AND "paymentStatus" IN ('DEPOSIT_PAID', 'FULLY_PAID') THEN "depositAmount" ELSE 0 END), 0)::float as today_service_rev,
          COALESCE(SUM(CASE WHEN "createdAt" >= ${startOf7DaysAgo} AND "paymentStatus" IN ('DEPOSIT_PAID', 'FULLY_PAID') THEN "depositAmount" ELSE 0 END), 0)::float as week_service_rev,
          COALESCE(SUM(CASE WHEN "createdAt" >= ${startOf30DaysAgo} AND "paymentStatus" IN ('DEPOSIT_PAID', 'FULLY_PAID') THEN "depositAmount" ELSE 0 END), 0)::float as month_service_rev,
          COALESCE(SUM(CASE WHEN "createdAt" >= ${startOfYear} AND "paymentStatus" IN ('DEPOSIT_PAID', 'FULLY_PAID') THEN "depositAmount" ELSE 0 END), 0)::float as year_service_rev
        FROM repair_bookings;
      `,

      db.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderReference: true,
          totalAmount: true,
          status: true,
          paymentStatus: true,
          shippingName: true,
          createdAt: true,
          user: { select: { id: true, name: true, email: true } },
          orderItems: { select: { id: true, name: true, brand: true, quantity: true, price: true } },
        },
      }),

      db.product.findMany({
        where: { stockCount: { lte: 3 } },
        orderBy: { stockCount: 'asc' },
        take: 6,
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
          price: true,
          stockCount: true,
          inStock: true,
          images: true,
        },
      }),

      db.repairBooking.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          bookingReference: true,
          serviceType: true,
          status: true,
          scheduledDate: true,
          depositAmount: true,
          watchBrand: true,
          createdAt: true,
          customer: { select: { name: true, email: true } },
          technician: { select: { id: true, user: { select: { name: true } } } },
        },
      }),
    ]);

    const totalOrders = orderStatsRaw?.total_orders ?? 0;
    const pendingOrders = orderStatsRaw?.pending_orders ?? 0;
    const totalBookings = bookingStatsRaw?.total_bookings ?? 0;
    const pendingBookings = bookingStatsRaw?.pending_bookings ?? 0;
    const completedServices = bookingStatsRaw?.completed_services ?? 0;

    const totalRevenue = (orderStatsRaw?.order_revenue_sum ?? 0) + (bookingStatsRaw?.service_revenue_sum ?? 0);
    const todayRevenue = (orderStatsRaw?.today_order_rev ?? 0) + (bookingStatsRaw?.today_service_rev ?? 0);
    const weekRevenue = (orderStatsRaw?.week_order_rev ?? 0) + (bookingStatsRaw?.week_service_rev ?? 0);
    const monthRevenue = (orderStatsRaw?.month_order_rev ?? 0) + (bookingStatsRaw?.month_service_rev ?? 0);
    const yearRevenue = (orderStatsRaw?.year_order_rev ?? 0) + (bookingStatsRaw?.year_service_rev ?? 0);

    const chartTimeline = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const label = dayStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      chartTimeline.push({ date: label, dayTimestamp: dayStart.toISOString() });
    }

    return NextResponse.json(
      {
        summary: {
          totalRevenue,
          totalOrders,
          totalCustomers,
          totalTechnicians,
          pendingOrders,
          pendingBookings,
          completedServices,
          totalProducts,
          totalUsers,
        },
        revenueBreakdown: {
          today: todayRevenue,
          week: weekRevenue,
          month: monthRevenue,
          year: yearRevenue,
          allTime: totalRevenue,
        },
        chartTimeline,
        recentOrders,
        lowStockProducts,
        recentBookings,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    console.error('[Admin Dashboard GET Error]', error);
    return NextResponse.json({ error: error.message ?? 'Failed to load dashboard' }, { status: 500 });
  }
}
