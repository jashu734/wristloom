// ============================================================
// Wristloom — Admin Platform Settings API Route
// Enforces Admin RBAC and Zod schema validation for platform parameters
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isUserAdmin } from '@/lib/roles';
import { z } from 'zod';

const settingsSchema = z.object({
  currency: z.string().default('INR (₹)'),
  serviceRadiusKm: z.coerce.number().int().min(1).max(500),
  lowStockThreshold: z.coerce.number().int().min(0).max(100),
  trackingBeaconIntervalSec: z.coerce.number().int().min(2).max(300),
  automaticTechnicianAssignment: z.boolean(),
  emailOrderConfirmations: z.boolean(),
  maintenanceMode: z.boolean(),
});

// Runtime store initialized with platform defaults
let runtimePlatformSettings = {
  currency: 'INR (₹)',
  serviceRadiusKm: '25',
  lowStockThreshold: '3',
  trackingBeaconIntervalSec: '10',
  automaticTechnicianAssignment: true,
  emailOrderConfirmations: true,
  maintenanceMode: false,
};

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !isUserAdmin(session.user)) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    return NextResponse.json({ settings: runtimePlatformSettings });
  } catch (err: any) {
    console.error('[Admin Settings GET Error]', err);
    return NextResponse.json({ error: err.message ?? 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !isUserAdmin(session.user)) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const parsed = settingsSchema.parse(body);

    runtimePlatformSettings = {
      currency: parsed.currency,
      serviceRadiusKm: String(parsed.serviceRadiusKm),
      lowStockThreshold: String(parsed.lowStockThreshold),
      trackingBeaconIntervalSec: String(parsed.trackingBeaconIntervalSec),
      automaticTechnicianAssignment: parsed.automaticTechnicianAssignment,
      emailOrderConfirmations: parsed.emailOrderConfirmations,
      maintenanceMode: parsed.maintenanceMode,
    };

    return NextResponse.json({
      success: true,
      settings: runtimePlatformSettings,
      message: 'Atelier platform parameters saved successfully.',
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      const firstIssue = err.errors[0];
      return NextResponse.json(
        { error: `Invalid setting: ${firstIssue?.path?.join('.') || 'field'} — ${firstIssue?.message}` },
        { status: 422 }
      );
    }
    console.error('[Admin Settings PUT Error]', err);
    return NextResponse.json({ error: err.message ?? 'Failed to save settings' }, { status: 500 });
  }
}

