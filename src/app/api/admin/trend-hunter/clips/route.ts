import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';
import { apiError } from '@/lib/api';
import { listTrendClipsWithMedia } from '@/services/trend-media.service';

export async function GET() {
  try {
    await requireAdmin();
    const { clips, env } = await listTrendClipsWithMedia();
    return NextResponse.json({ data: clips, env });
  } catch (error) {
    return apiError(error);
  }
}
