import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/require-admin';
import { TrendHunterClient } from '@/components/admin/trend-hunter-client';
import { listTrendWatchItems, type TrendWatchItem } from '@/services/trend-hunter.service';
import { loadTrendShortlists } from '@/lib/trend/trend-shortlist-parser';
import { listTrendClipsWithMedia } from '@/services/trend-media.service';
import type { TrendClipsEnvSummary, TrendClipViewItem } from '@/lib/trend/trend-clips';

export const metadata: Metadata = {
  title: 'Trung Tâm Săn Mẫu Trend — BaSa3D Admin',
  description: 'Xem shortlist mẫu xu hướng, kho clip ngắn 9:16, theo dõi nguồn trend và quản lý Watchlist.',
};

export default async function AdminTrendHunterPage() {
  await requireAdmin();

  const initialShortlists = loadTrendShortlists();

  let initialItems: TrendWatchItem[] = [];
  let loadError: string | null = null;
  let initialClips: TrendClipViewItem[] = [];
  let clipsEnv: TrendClipsEnvSummary = {
    localWorkspaceAvailable: false,
    cloudConfigured: false,
    syncedCount: 0,
    totalCount: 0,
  };

  await Promise.all([
    listTrendWatchItems()
      .then((items) => {
        initialItems = items;
      })
      .catch((error) => {
        // Keep shortlist/clips/feeds/capture tabs usable; surface watchlist failure cleanly.
        console.error('[TREND_WATCHLIST_LOAD_FAILED]', error instanceof Error ? error.message : error);
        loadError = 'Không tải được Watchlist. Kiểm tra migration 20261124000000_trend_watch_items đã chạy chưa.';
      }),
    listTrendClipsWithMedia()
      .then((res) => {
        initialClips = res.clips;
        clipsEnv = res.env;
      })
      .catch((error) => {
        console.error('[TREND_CLIPS_LOAD_FAILED]', error instanceof Error ? error.message : error);
      }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <TrendHunterClient
        initialItems={initialItems}
        loadError={loadError}
        initialShortlists={initialShortlists}
        initialClips={initialClips}
        clipsEnv={clipsEnv}
      />
    </div>
  );
}
