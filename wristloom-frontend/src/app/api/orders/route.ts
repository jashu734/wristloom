// ============================================================
// Wristloom — Orders API Route
// Server-side price calculation, inventory checks, strong references
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { z } from 'zod';
import { isUserAdmin } from '@/lib/roles';
import { generateOrderReference } from '@/lib/guest';
import { verifyAndReserveInventory, atomicDecrementInventory } from '@/lib/inventory';

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Product ID required'),
        quantity: z.number().int().min(1).max(10).default(1),
        name: z.string().optional(),
        brand: z.string().optional(),
        referenceNumber: z.string().nullable().optional(),
        price: z.number().optional(),
        imageUrl: z.string().nullable().optional(),
        strapOption: z
          .object({
            id: z.string().optional(),
            material: z.string().optional(),
            price_addon: z.number().default(0).optional(),
          })
          .nullable()
          .optional(),
      })
    )
    .min(1, 'Order must contain at least one item'),
  totalAmount: z.number().optional(),
  shippingName: z.string().trim().min(2, 'Name is required').max(100),
  shippingEmail: z.string().trim().email('Valid email is required').max(255),
  shippingPhone: z.string().trim().min(6, 'Phone is required').max(32),
  shippingAddress: z.object({
    addressLine: z.string().min(3),
    city: z.string().min(2),
    postalCode: z.string().nullable().optional(),
    country: z.string().default('India'),
  }),
  paymentMethod: z.string().default('concierge'),
  notes: z.string().max(1000).nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('q');

    const isAdmin = isUserAdmin(session.user);

    const where: any = {};
    if (!isAdmin) {
      where.userId = session.user.id;
    } else {
      if (status && status !== 'ALL') {
        where.status = status;
      }
      if (search) {
        where.OR = [
          { orderReference: { contains: search, mode: 'insensitive' } },
          { shippingName: { contains: search, mode: 'insensitive' } },
          { shippingEmail: { contains: search, mode: 'insensitive' } },
        ];
      }
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    const [total, orders] = await Promise.all([
      db.order.count({ where }),
      db.order.findMany({
        where,
        include: {
          orderItems: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + orders.length < total,
    });
  } catch (error: any) {
    console.error('[Orders GET Error]', error);
    return NextResponse.json({ error: error.message ?? 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();
    const parsed = createOrderSchema.parse(body);

    // 1. Fetch real products from database to calculate server-side prices
    const productKeys = parsed.items.map((i: any) => i.productId);
    const dbProducts = await db.product.findMany({
      where: {
        OR: [
          { id: { in: productKeys } },
          { slug: { in: productKeys } },
          { referenceNumber: { in: productKeys } },
        ],
      },
    });

    const dbProductMap = new Map<string, any>();
    for (const p of dbProducts) {
      dbProductMap.set(p.id, p);
      if (p.slug) dbProductMap.set(p.slug, p);
      if (p.referenceNumber) dbProductMap.set(p.referenceNumber, p);
    }

    // 2. Soft pre-flight inventory check (non-locking, fast fail)
    const inventoryCheck = await verifyAndReserveInventory(
      parsed.items.map((item: any) => {
        const prod = dbProductMap.get(item.productId);
        return {
          productId: prod?.id || item.productId,
          name: prod?.name || item.productId,
          quantity: item.quantity,
        };
      })
    );

    if (!inventoryCheck.success) {
      return NextResponse.json({ error: inventoryCheck.error }, { status: 400 });
    }

    // 3. Compute Authoritative Total Server-Side
    let computedTotal = 0;
    const orderItemsToCreate: any[] = [];
    const itemsForDecrement: Array<{ productId: string; quantity: number }> = [];

    for (const item of parsed.items) {
      const dbProd = dbProductMap.get(item.productId);
      if (!dbProd) {
        return NextResponse.json(
          { error: `Timepiece "${item.productId}" was not found in our collection.` },
          { status: 404 }
        );
      }

      const strapAddon = item.strapOption?.price_addon ?? 0;
      const unitPrice = dbProd.price + strapAddon;
      const lineTotal = unitPrice * item.quantity;
      computedTotal += lineTotal;

      orderItemsToCreate.push({
        productId: dbProd.id,
        name: dbProd.name,
        brand: dbProd.brand,
        referenceNumber: dbProd.referenceNumber,
        price: unitPrice,
        quantity: item.quantity,
        imageUrl: dbProd.images?.[0] ?? null,
        strapOption: item.strapOption ? item.strapOption : undefined,
      });

      itemsForDecrement.push({ productId: dbProd.id, quantity: item.quantity });
    }

    const orderReference = generateOrderReference();

    // 4. Create order + decrement stock atomically in one transaction
    // This prevents race conditions where two users buy the last item simultaneously.
    let order: any;
    try {
      order = await db.$transaction(async (tx: any) => {
        // Atomic stock decrement (uses conditional updateMany with gte guard)
        const stockResult = await atomicDecrementInventory(tx, itemsForDecrement);
        if (!stockResult.success) {
          throw new Error(
            `A timepiece just sold out before your order could be completed. Please refresh and try again.`
          );
        }

        return tx.order.create({
          data: {
            orderReference,
            userId: session?.user?.id ?? null,
            totalAmount: computedTotal,
            currency: 'INR',
            status: 'PENDING',
            paymentStatus: 'UNPAID',
            paymentMethod: parsed.paymentMethod,
            shippingName: parsed.shippingName,
            shippingEmail: parsed.shippingEmail.toLowerCase().trim(),
            shippingPhone: parsed.shippingPhone,
            shippingAddress: parsed.shippingAddress,
            notes: parsed.notes,
            orderItems: {
              create: orderItemsToCreate,
            },
          },
          include: {
            orderItems: true,
          },
        });
      });
    } catch (txErr: any) {
      return NextResponse.json({ error: txErr.message ?? 'Failed to reserve timepiece. Please try again.' }, { status: 409 });
    }

    // Notify customer in-app if logged in
    if (session?.user?.id) {
      await db.notification.create({
        data: {
          userId: session.user.id,
          type: 'BOOKING_CONFIRMED',
          title: 'Order Confirmed',
          body: `Your acquisition order #${order.orderReference} for ₹${computedTotal.toLocaleString('en-IN')} has been placed.`,
        },
      }).catch((e: any) => console.warn('Order notification warning:', e));
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      console.error('[Orders Validation ZodError]:', JSON.stringify(error.errors, null, 2));
      const firstIssue = error.errors[0];
      const fieldPath = firstIssue?.path?.length ? firstIssue.path.join('.') : 'payload';
      return NextResponse.json(
        { error: `Invalid order information: ${fieldPath} (${firstIssue?.message || 'invalid format'})` },
        { status: 422 }
      );
    }
    console.error('[Orders POST Error]', error);
    return NextResponse.json({ error: error.message ?? 'Failed to create order' }, { status: 500 });
  }
}
