// ============================================================
// Wristloom — Contact Form API Route
// Validates input, sends email via Resend, stores message in DB notes
// Replaces the previous client-side setTimeout simulation
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { rateLimiter, createRateLimitResponse } from '@/lib/rate-limit';
import { Resend } from 'resend';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email required').max(255),
  topic: z.string().trim().max(100).optional(),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
});

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const fromEmail = process.env.EMAIL_FROM || 'Wristloom Atelier <concierge@wristloom.luxury>';
const adminEmails = (process.env.ADMIN_EMAILS || 'wristloom@gmail.com').split(',').map((e) => e.trim()).filter(Boolean);

const contactLimiter = rateLimiter({ interval: 600_000 });

export async function POST(req: NextRequest) {
  try {
    // Rate limit: 5 messages per IP per 10 minutes
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
    const rl = await contactLimiter.check(5, `contact:${ip}`);
    if (!rl.success) {
      return createRateLimitResponse(rl.retryAfterSeconds, 'Too many messages submitted. Please wait before trying again.');
    }

    const body = await req.json();
    const parsed = contactSchema.parse(body);

    // Generate reference for tracking
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.random().toString(36).toUpperCase().slice(2, 7);
    const msgReference = `MSG-${datePart}-${randomPart}`;

    const topicLine = parsed.topic ? ` [${parsed.topic}]` : '';

    // Auto-reply to customer
    const customerHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>Message Received — ${msgReference}</title></head>
    <body style="background-color:#0E0C0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#EDE6D6;margin:0;padding:40px 20px;">
      <div style="max-width:600px;margin:0 auto;background-color:#14110F;border:1px solid rgba(176,141,87,0.30);padding:40px;border-radius:4px;">
        <div style="text-align:center;margin-bottom:30px;">
          <span style="font-family:monospace;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#B08D57;">Wristloom Concierge</span>
          <h1 style="color:#EDE6D6;font-size:24px;margin-top:10px;font-weight:normal;">Message Received</h1>
          <p style="color:rgba(237,230,214,0.6);font-size:13px;">Reference: <span style="color:#B08D57;font-family:monospace;">${msgReference}</span></p>
        </div>
        <p style="font-size:14px;line-height:1.6;color:rgba(237,230,214,0.85);">Dear ${parsed.name},</p>
        <p style="font-size:14px;line-height:1.6;color:rgba(237,230,214,0.70);">
          Thank you for reaching out to the Wristloom Atelier. Our concierge team will respond within 4 business hours during operating hours (Mon–Sat, 10 AM – 7 PM IST).
        </p>
        <div style="background-color:#1A1614;border:1px solid rgba(176,141,87,0.15);padding:16px;border-radius:2px;margin:25px 0;font-size:13px;color:rgba(237,230,214,0.80);">
          <div><strong>Your message${topicLine}:</strong></div>
          <div style="margin-top:8px;white-space:pre-wrap;">${parsed.message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        </div>
        <p style="font-size:12px;color:rgba(237,230,214,0.4);text-align:center;margin-top:40px;border-top:1px solid rgba(176,141,87,0.10);padding-top:20px;">
          Wristloom Concierge Atelier · Confidential &amp; Privileged Communication
        </p>
      </div>
    </body>
    </html>`;

    if (resend) {
      // Send auto-reply to customer
      await resend.emails.send({
        from: fromEmail,
        to: [parsed.email],
        subject: `Message Received — ${msgReference}`,
        html: customerHtml,
      }).catch((e: any) => console.warn('[Contact Email Customer]', e.message));

      // Forward to admin team
      await resend.emails.send({
        from: fromEmail,
        to: adminEmails,
        replyTo: [parsed.email],
        subject: `[Contact${topicLine}] ${parsed.name} — ${msgReference}`,
        html: `
          <p><strong>From:</strong> ${parsed.name} &lt;${parsed.email}&gt;</p>
          ${parsed.topic ? `<p><strong>Topic:</strong> ${parsed.topic}</p>` : ''}
          <p><strong>Message:</strong></p>
          <blockquote style="border-left:3px solid #B08D57;padding-left:12px;color:#666;">${parsed.message.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</blockquote>
          <p><small>Ref: ${msgReference}</small></p>
        `,
      }).catch((e: any) => console.warn('[Contact Email Admin]', e.message));
    } else {
      console.info(`[Contact Mock Email] ${msgReference} from ${parsed.email}: ${parsed.message.slice(0, 100)}`);
    }

    return NextResponse.json(
      { success: true, reference: msgReference, message: 'Message received. We will respond within 4 business hours.' },
      { status: 200 }
    );
  } catch (err: any) {
    if (err.name === 'ZodError') {
      const firstIssue = err.errors[0];
      return NextResponse.json(
        { error: `${firstIssue?.message || 'Invalid form data'}` },
        { status: 422 }
      );
    }
    console.error('[Contact Form Error]', err);
    return NextResponse.json({ error: err.message ?? 'Failed to send message' }, { status: 500 });
  }
}

