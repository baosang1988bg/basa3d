import { NextResponse } from 'next/server';
import { isAuthorizedCronRequest } from '@/lib/cron-auth';
import { cleanupOrphanProductImages, cleanupOrphanUploads } from '@/services/orphan-upload-cleanup.service';
import { cleanupExpiredRateLimitAttempts } from '@/lib/rate-limit';
import { cleanupExpiredScreenshotEstimates } from '@/services/makerworld-screenshot-estimate.service';
import { captureTrendSnapshots } from '@/services/trend-hunter.service';
import { pruneVisualSearchCache } from '@/services/visual-search-cache.service';

// Phase 33 S2: daily Vercel Cron (vercel.json). Vercel sends `Authorization: Bearer ${CRON_SECRET}`.
// Anything else — including a missing CRON_SECRET on the server — gets 401 before any work runs.
// Also runs daily Trend Radar snapshots + visual search cache prune to stay within Vercel Hobby's
// 2-cron-job limit (ADR-0061 / ADR-0063) while keeping `/api/cron/trend-snapshots` available standalone.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return NextResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 });
  }
  try {
    const [uploads, expiredRateLimitRows, expiredScreenshotEstimates, productImages] = await Promise.all([
      cleanupOrphanUploads(), cleanupExpiredRateLimitAttempts(), cleanupExpiredScreenshotEstimates(),
      // Phase 52 P3: unregistered `onboarding/` product images.
      cleanupOrphanProductImages(),
    ]);

    let trendSnapshots = null;
    let prunedVisualCache: number | null = null;
    try {
      trendSnapshots = await captureTrendSnapshots({ limit: 20, budgetMs: 25_000 });
      prunedVisualCache = await pruneVisualSearchCache();
    } catch (trendError) {
      // Soft failure so trend network/schema drift never breaks daily orphan cleanup.
      console.error('[DAILY_CRON_TREND_SNAPSHOT_WARN]', trendError instanceof Error ? trendError.message : trendError);
    }

    return NextResponse.json(
      { ...uploads, expiredRateLimitRows, expiredScreenshotEstimates, productImages, trendSnapshots, prunedVisualCache },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (error) {
    console.error('[ORPHAN_UPLOAD_CLEANUP_FAILED]', error instanceof Error ? error.message : error);
    return NextResponse.json({ code: 'CLEANUP_FAILED' }, { status: 500 });
  }
}
