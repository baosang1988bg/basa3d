import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/require-admin';
import { apiError } from '@/lib/api';
import { SAFE_CLIP_SLUG_RE } from '@/lib/trend/trend-clips';
import { syncTrendClipsToCloud } from '@/services/trend-media.service';

export const runtime = 'nodejs';

const syncBodySchema = z.object({
  slug: z.string().regex(SAFE_CLIP_SLUG_RE, 'Slug không hợp lệ.').max(120).optional(),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const rawBody = await request.json().catch(() => ({}));
    const parsed = syncBodySchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      return NextResponse.json(
        { code: 'VALIDATION_FAILED', message: 'Tham số đồng bộ không hợp lệ.' },
        { status: 400 },
      );
    }

    const result = await syncTrendClipsToCloud({ slug: parsed.data.slug });
    return NextResponse.json({ data: result });
  } catch (error) {
    return apiError(error);
  }
}
