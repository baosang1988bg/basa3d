import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/require-admin';
import { apiError } from '@/lib/api';
import { SAFE_CLIP_SLUG_RE } from '@/lib/trend/trend-clips';
import { buildLocalMediaResponse } from '@/lib/trend/trend-media-response';
import { resolveSafeLocalClipFile } from '@/services/trend-media.service';

export const runtime = 'nodejs';

const querySchema = z.object({
  slug: z.string().regex(SAFE_CLIP_SLUG_RE, 'Slug không hợp lệ.').max(120),
  kind: z.enum(['video', 'preview']).default('video'),
  download: z.enum(['0', '1', 'true', 'false']).optional(),
});

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      slug: searchParams.get('slug') ?? '',
      kind: searchParams.get('kind') ?? 'video',
      download: searchParams.get('download') ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { code: 'INVALID_PARAMS', message: 'Tham số slug hoặc kind không hợp lệ.' },
        { status: 400 },
      );
    }

    const file = resolveSafeLocalClipFile(parsed.data.slug, parsed.data.kind);
    if (!file) {
      return NextResponse.json(
        { code: 'MEDIA_NOT_FOUND', message: 'Không tìm thấy file media trên máy local.' },
        { status: 404 },
      );
    }

    const forceDownload = parsed.data.download === '1' || parsed.data.download === 'true';
    return buildLocalMediaResponse(request, file, forceDownload);
  } catch (error) {
    return apiError(error);
  }
}
