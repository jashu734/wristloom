// ============================================================
// Wristloom — Inventory & Stock Management Helper
// Atomic reservation and decrement of timepiece catalog stock
// Uses Prisma transactions with conditional updateMany to prevent
// race conditions (last-item double-buy protection).
// ============================================================

import { db } from '@/lib/db';

export interface ItemForInventoryCheck {
  productId?: string;
  name: string;
  quantity: number;
}

// ─── Soft verify (read-only, no lock) ────────────────────────
// Use ONLY for quick pre-flight checks before beginning a transaction.
// Always follow up with atomicDecrementInventory inside a transaction.
export async function verifyAndReserveInventory(
  items: ItemForInventoryCheck[]
): Promise<{ success: boolean; error?: string }> {
  for (const item of items) {
    if (!item.productId) continue;

    const product = await db.product.findUnique({
      where: { id: item.productId },
      select: { id: true, name: true, inStock: true, stockCount: true },
    });

    if (!product) {
      return { success: false, error: `Timepiece "${item.name}" is no longer available in the registry.` };
    }

    if (!product.inStock || product.stockCount < item.quantity) {
      return {
        success: false,
        error: `Insufficient stock for "${product.name}". Only ${product.stockCount} remaining.`,
      };
    }
  }

  return { success: true };
}

// ─── Atomic decrement (MUST be called inside a Prisma transaction) ──
// Uses conditional updateMany with optimistic locking:
//   WHERE stockCount >= quantity
// If any product update affects 0 rows, the race was lost — the caller
// must abort the transaction and return an appropriate error.
//
// @param tx   - Prisma transaction client (from db.$transaction callback)
// @param items - items to decrement
// @returns    - { success: boolean; failedProductId?: string }
export async function atomicDecrementInventory(
  tx: any,
  items: Array<{ productId?: string | null; quantity: number }>
): Promise<{ success: boolean; failedProductId?: string }> {
  for (const item of items) {
    if (!item.productId) continue;

    // Atomic conditional decrement — guards against race conditions
    const result = await tx.product.updateMany({
      where: {
        id: item.productId,
        stockCount: { gte: item.quantity },
      },
      data: {
        stockCount: { decrement: item.quantity },
      },
    });

    if (result.count === 0) {
      // Race condition: another concurrent transaction beat us
      return { success: false, failedProductId: item.productId };
    }

    // If stockCount reached 0, mark as out of stock
    await tx.product.updateMany({
      where: {
        id: item.productId,
        stockCount: { lte: 0 },
        inStock: true,
      },
      data: { inStock: false },
    });
  }

  return { success: true };
}

// ─── Legacy non-transactional decrement (kept for internal use) ──
// DEPRECATED: Use atomicDecrementInventory inside a $transaction instead.
// Only kept for backward compat — now delegates to the atomic version
// wrapped in its own transaction. NOT suitable for multi-step workflows.
export async function decrementInventory(
  items: Array<{ productId?: string | null; quantity: number }>
): Promise<void> {
  try {
    await db.$transaction(async (tx: any) => {
      await atomicDecrementInventory(tx, items);
    });
  } catch (err) {
    console.error(`[Inventory Decrement Error]`, err);
  }
}
