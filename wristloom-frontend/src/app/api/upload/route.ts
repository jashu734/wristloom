// ============================================================
// Wristloom — File / Photo Upload API Route (Next.js)
// Uses Supabase Storage for persistent uploads (not local filesystem,
// which is ephemeral on Render/Vercel/serverless environments).
// Falls back to data URL only if Supabase is unavailable.
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createServerClient, STORAGE_BUCKETS } from '@/lib/supabase';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized: Authentication required to upload files' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string | null) || STORAGE_BUCKETS.WATCH_IMAGES;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File size exceeds the 10MB limit (uploaded ${(file.size / (1024 * 1024)).toFixed(1)}MB)` },
        { status: 413 }
      );
    }

    const mimeType = file.type?.toLowerCase() || '';
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      return NextResponse.json(
        { error: 'Invalid file format. Only JPEG, PNG, WEBP, and HEIC images are accepted.' },
        { status: 415 }
      );
    }

    // Sanitize filename and build a unique storage path scoped to the user
    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'jpg';
    const sanitizedBase = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const uniqueName = `${sanitizedBase}-${Date.now()}.${ext}`;
    const storagePath = `users/${session.user.id}/${uniqueName}`;

    // ── Upload to Supabase Storage ──────────────────────────────
    const supabase = createServerClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, file, {
        upsert: true,
        cacheControl: '3600',
        contentType: mimeType,
      });

    if (error) {
      console.error('[Upload] Supabase storage error:', error.message);
      // If Supabase isn't configured or bucket doesn't exist, fail fast — do NOT
      // fall back to data URLs as they bloat the DB and bypass storage quotas.
      return NextResponse.json(
        { error: `Upload failed: ${error.message}. Please ensure Supabase storage is configured.` },
        { status: 500 }
      );
    }

    const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(data.path);

    return NextResponse.json({
      url: publicUrl,
      path: data.path,
      filename: uniqueName,
      size: file.size,
    });
  } catch (err: any) {
    console.error('[Upload Error]', err);
    return NextResponse.json({ error: err.message ?? 'File upload failed' }, { status: 500 });
  }
}
