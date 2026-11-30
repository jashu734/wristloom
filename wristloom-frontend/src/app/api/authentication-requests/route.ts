// ============================================================
// Wristloom — Authentication Requests API Route
// Handles watch provenance & authentication submission workflow
// DB-backed, replaces the previous client-side simulation
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { z } from 'zod';
import { isUserAdmin } from '@/lib/roles';
import { rateLimiter, createRateLimitResponse } from '@/lib/rate-limit';
import { Resend } from 'resend';

const submissionSchema = z.object({
  brand: z.string().trim().min(1, 'Brand is required').max(100),
  model: z.string().trim().min(1, 'Model is required').max(200),
  reference_number: z.string().trim().max(100).optional(),
  description: z.string().trim().min(10, 'Please provide a detailed description').max(5000),
  ownership_context: z.string().trim().max(2000).optional(),
  contact_name: z.string().trim().min(2, 'Contact name is required').max(100),
  contact_email: z.string().trim().email('Valid email required').max(255),
  contact_phone: z.string().trim().max(32).optional(),
});

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const fromEmail = process.env.EMAIL_FROM || 'Wristloom Atelier <concierge@wristloom.luxury>';
const adminEmails = (process.env.ADMIN_EMAILS || 'wristloom@gmail.com').split(',').map((e) => e.trim()).filter(Boolean);

const authRequestLimiter = rateLimiter({ interval: 600_000 });

// ─── POST: Submit a new authentication request ──────────────
export async function POST(req: NextRequest) {
  try {
    // Rate limit: max 3 submissions per IP per 10 minutes
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
    const rl = await authRequestLimiter.check(3, `auth-request:${ip}`);
    if (!rl.success) {
      return createRateLimitResponse(rl.retryAfterSeconds, 'Too many submissions. Please wait before trying again.');
    }

    const session = await auth();
    const body = await req.json();
    const parsed = submissionSchema.parse(body);

    // Generate unique appraisal reference: AUTH-YYYYMMDD-XXXXX
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.random().toString(36).toUpperCase().slice(2, 7);
    const appraisalReference = `AUTH-${datePart}-${randomPart}`;

    // Persist to DB
    const request = await db.authenticationRequest.create({
      data: {
        customerId: session?.user?.id ?? null,
        watchBrand: parsed.brand,
        watchModel: parsed.model,
        referenceNumber: parsed.reference_number ?? null,
        description: parsed.description,
        ownershipContext: parsed.ownership_context ?? null,
        contactName: parsed.contact_name,
        contactEmail: parsed.contact_email.toLowerCase(),
        contactPhone: parsed.contact_phone ?? null,
        appraisalReference,
        status: 'PENDING',
        photoUrls: [],
      },
    });

    // Create in-app notification for logged-in user
    if (session?.user?.id) {
      await db.notification.create({
        data: {
          userId: session.user.id,
          type: 'BOOKING_CONFIRMED',
          title: 'Authentication Request Submitted',
          body: `Your authentication request for ${parsed.brand} ${parsed.model} has been received. Reference: ${appraisalReference}`,
        },
      }).catch((e: any) => console.warn('Auth request notification warning:', e));
    }

    // Send confirmation email to customer
    const confirmationHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>Authentication Request — ${appraisalReference}</title></head>
    <body style="background-color:#0E0C0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#EDE6D6;margin:0;padding:40px 20px;">
      <div style="max-width:600px;margin:0 auto;background-color:#14110F;border:1px solid rgba(176,141,87,0.30);padding:40px;border-radius:4px;">
        <div style="text-align:center;margin-bottom:30px;">
          <span style="font-family:monospace;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#B08D57;">Haute Horlogerie Authentication</span>
          <h1 style="color:#EDE6D6;font-size:24px;margin-top:10px;font-weight:normal;">Request Received</h1>
          <p style="color:rgba(237,230,214,0.6);font-size:13px;">Reference: <span style="color:#B08D57;font-family:monospace;">${appraisalReference}</span></p>
        </div>
        <p style="font-size:14px;line-height:1.6;color:rgba(237,230,214,0.85);">Dear ${parsed.contact_name},</p>
        <p style="font-size:14px;line-height:1.6;color:rgba(237,230,214,0.70);">
          Your authentication request for a <strong style="color:#B08D57;">${parsed.brand} ${parsed.model}</strong> has been received and assigned to our horological authentication team.
        </p>
        <div style="background-color:#1A1614;border:1px solid rgba(176,141,87,0.15);padding:16px;border-radius:2px;margin:25px 0;font-size:13px;">
          <div><strong>Watch:</strong> ${parsed.brand} ${parsed.model}</div>
          ${parsed.reference_number ? `<div style="margin-top:6px;"><strong>Reference No.:</strong> ${parsed.reference_number}</div>` : ''}
          <div style="margin-top:6px;"><strong>Status:</strong> <span style="color:#B08D57;">Pending Review</span></div>
          <div style="margin-top:6px;"><strong>Expected Timeline:</strong> 5–10 business days</div>
        </div>
        <p style="font-size:12px;color:rgba(237,230,214,0.5);">
          Please save your reference number. Our team will contact you at this email to arrange the examination process.
        </p>
        <p style="font-size:12px;color:rgba(237,230,214,0.4);text-align:center;margin-top:40px;border-top:1px solid rgba(176,141,87,0.10);padding-top:20px;">
          Wristloom Concierge Atelier · Confidential &amp; Privileged Communication
        </p>
      </div>
    </body>
    </html>`;

    if (resend) {
      await resend.emails.send({
        from: fromEmail,
        to: [parsed.contact_email],
        subject: `Authentication Request Received — ${appraisalReference}`,
        html: confirmationHtml,
      }).catch((e: any) => console.warn('[Auth Request Email]', e.message));

      // Notify admin team
      await resend.emails.send({
        from: fromEmail,
        to: adminEmails,
        subject: `[Admin] New Authentication Request: ${appraisalReference} — ${parsed.brand} ${parsed.model}`,
        html: `<p>New authentication request submitted:</p><ul><li>Ref: ${appraisalReference}</li><li>Watch: ${parsed.brand} ${parsed.model}</li><li>Contact: ${parsed.contact_name} &lt;${parsed.contact_email}&gt;</li><li>Description: ${parsed.description}</li></ul>`,
      }).catch((e: any) => console.warn('[Auth Request Admin Email]', e.message));
    } else {
      console.info(`[Auth Request Mock Email] ${appraisalReference} for ${parsed.contact_email}`);
    }

    return NextResponse.json(
      {
        success: true,
        appraisalReference,
        requestId: request.id,
        message: 'Authentication request submitted successfully.',
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.name === 'ZodError') {
      const firstIssue = err.errors[0];
      return NextResponse.json(
        { error: `Validation error: ${firstIssue?.path?.join('.') || 'form'} — ${firstIssue?.message}` },
        { status: 422 }
      );
    }
    console.error('[Authentication Request Error]', err);
    return NextResponse.json({ error: err.message ?? 'Failed to submit authentication request' }, { status: 500 });
  }
}

// ─── GET: List authentication requests (admin or own) ────────
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));
    const skip = (page - 1) * limit;

    const isAdmin = isUserAdmin(session.user);

    const where = isAdmin ? {} : { customerId: session.user.id };

    const [total, requests] = await Promise.all([
      db.authenticationRequest.count({ where }),
      db.authenticationRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          appraisalReference: true,
          watchBrand: true,
          watchModel: true,
          referenceNumber: true,
          status: true,
          result: true,
          createdAt: true,
          updatedAt: true,
          contactName: !isAdmin,
          contactEmail: !isAdmin,
          customerId: true,
        },
      }),
    ]);

    return NextResponse.json({
      requests,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err: any) {
    console.error('[Authentication Requests GET Error]', err);
    return NextResponse.json({ error: err.message ?? 'Failed to fetch requests' }, { status: 500 });
  }
}

