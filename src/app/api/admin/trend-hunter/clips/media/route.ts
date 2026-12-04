import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/require-admin';
import { apiError } from '@/lib/api';
import { parseByteRange, SAFE_CLIP_SLUG_RE } from '@/lib/trend/trend-clips';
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
    const baseHeaders = new Headers({
      'Content-Type': file.contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    });

    if (forceDownload) {
      const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      baseHeaders.set('Content-Disposition', `attachment; filename="${safeName}"`);
    }

    const rangeResult = parseByteRange(request.headers.get('range'), file.sizeBytes);
    if (rangeResult.kind === 'unsatisfiable') {
      baseHeaders.set('Content-Range', `bytes */${file.sizeBytes}`);
      return new Response(null, { status: 416, headers: baseHeaders });
    }

    if (rangeResult.kind === 'partial') {
      const { start, end } = rangeResult;
      const chunkLength = end - start + 1;
      baseHeaders.set('Content-Range', `bytes ${start}-${end}/${file.sizeBytes}`);
      baseHeaders.set('Content-Length', String(chunkLength));
      const stream = Readable.toWeb(createReadStream(file.absPath, { start, end })) as ReadableStream;
      return new Response(stream, { status: 206, headers: baseHeaders });
    }

    baseHeaders.set('Content-Length', String(file.sizeBytes));
    const stream = Readable.toWeb(createReadStream(file.absPath)) as ReadableStream;
    return new Response(stream, { status: 200, headers: baseHeaders });
  } catch (error) {
    return apiError(error);
  }
}
