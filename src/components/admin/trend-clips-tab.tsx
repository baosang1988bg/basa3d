'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Download,
  Film,
  HardDrive,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import type {
  TrendClipCategory,
  TrendClipsEnvSummary,
  TrendClipViewItem,
} from '@/lib/trend/trend-clips';
import { Button } from '@/components/ui/button';
import { TrendClipModal } from '@/components/admin/trend-clip-modal';

interface TrendClipsTabProps {
  initialClips: TrendClipViewItem[];
  initialEnv: TrendClipsEnvSummary;
}

const CATEGORY_META: Record<TrendClipCategory, { label: string; color: string }> = {
  keychain: { label: 'Móc khóa', color: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
  'hot-trend': { label: 'Hot Trend', color: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800' },
  showcase: { label: 'Showcase', color: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  tip: { label: 'Mẹo in 3D', color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
};

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TrendClipsTab({ initialClips, initialEnv }: TrendClipsTabProps) {
  const [clips, setClips] = useState<TrendClipViewItem[]>(initialClips);
  const [env, setEnv] = useState<TrendClipsEnvSummary>(initialEnv);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TrendClipCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClip, setSelectedClip] = useState<TrendClipViewItem | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingSlug, setSyncingSlug] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const filteredClips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clips.filter((clip) => {
      if (categoryFilter !== 'ALL' && clip.category !== categoryFilter) return false;
      if (q) {
        const hay = `${clip.title} ${clip.slug} ${clip.captions.join(' ')} ${clip.hashtags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clips, categoryFilter, searchQuery]);

  async function refreshClips() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/trend-hunter/clips');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        setNotice({ type: 'error', message: json?.message || 'Không thể tải lại danh sách clip.' });
        return;
      }
      setClips(json.data);
      if (json.env) setEnv(json.env);
      if (selectedClip) {
        const updated = (json.data as TrendClipViewItem[]).find((c) => c.slug === selectedClip.slug) ?? null;
        setSelectedClip(updated);
      }
    } catch {
      setNotice({ type: 'error', message: 'Lỗi mạng khi tải danh sách clip.' });
    } finally {
      setRefreshing(false);
    }
  }

  async function runCloudSync(slug?: string) {
    setNotice(null);
    if (slug) setSyncingSlug(slug);
    else setSyncingAll(true);

    try {
      const res = await fetch('/api/admin/trend-hunter/clips/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slug ? { slug } : {}),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || 'Đồng bộ Cloud thất bại.');
      }

      const { uploaded, skipped, failed } = json.data as {
        uploaded: string[];
        skipped: string[];
        failed: { slug: string; reason: string }[];
      };

      if (failed.length > 0) {
        setNotice({
          type: 'error',
          message: `Đã đẩy ${uploaded.length} clip, bỏ qua ${skipped.length}, lỗi ${failed.length}: ${failed[0].slug} (${failed[0].reason})`,
        });
      } else {
        setNotice({
          type: 'success',
          message: `Đồng bộ Supabase Cloud xong: tải lên ${uploaded.length} clip mới, ${skipped.length} clip đã có sẵn.`,
        });
      }
      await refreshClips();
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi không xác định khi đồng bộ Cloud.',
      });
    } finally {
      setSyncingAll(false);
      setSyncingSlug(null);
    }
  }

  async function handleQuickCopyCaption(clip: TrendClipViewItem) {
    const text = clip.captions[0] || clip.voiceScript || clip.hashtags.join(' ');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlug(clip.slug);
      setTimeout(() => {
        setCopiedSlug((prev) => (prev === clip.slug ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  const totalSizeBytes = clips.reduce((sum, c) => sum + c.sizeBytes, 0);

  return (
    <div className="space-y-5">
      {/* Header & Hybrid Sync Bar */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                <Film className="size-3.5" />
                Kho Clip Ngắn 9:16 (@basain3d)
              </span>
              <span className="text-xs text-muted-foreground">
                {clips.length} clip thành phẩm · {formatMb(totalSizeBytes)}
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
              Thư Viện Clip Xu Hướng &amp; Bộ Đăng Bài TikTok / Shorts
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Xem trực tiếp, copy caption chuẩn SEO và tải file MP4 sạch để nhân viên đăng kênh ngay trên máy tính hoặc điện thoại.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Environment Status Pill */}
            {env.localWorkspaceAvailable ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-400">
                <HardDrive className="size-3.5" />
                Local SSD · Cloud {env.syncedCount}/{env.totalCount}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:text-blue-400">
                <Cloud className="size-3.5" />
                Cloud {env.syncedCount}/{env.totalCount} sẵn sàng
              </span>
            )}

            {env.localWorkspaceAvailable && env.cloudConfigured && (
              <Button
                type="button"
                size="sm"
                variant={env.syncedCount < env.totalCount ? 'default' : 'outline'}
                disabled={syncingAll || Boolean(syncingSlug)}
                onClick={() => runCloudSync()}
                className="h-8 gap-1.5 text-xs"
              >
                {syncingAll ? <Loader2 className="size-3.5 animate-spin" /> : <CloudUpload className="size-3.5" />}
                <span>
                  {env.syncedCount < env.totalCount
                    ? `Đồng bộ Cloud (${env.totalCount - env.syncedCount})`
                    : 'Đồng bộ lại Cloud'}
                </span>
              </Button>
            )}

            <Button
              type="button"
              size="icon"
              variant="outline"
              disabled={refreshing}
              onClick={refreshClips}
              className="size-8"
              title="Làm mới danh sách clip"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Helpful Hint on Cloud Deployment if some clips aren't synced yet */}
        {!env.localWorkspaceAvailable && env.syncedCount < env.totalCount && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:text-amber-300">
            <CloudOff className="mt-0.5 size-4 shrink-0" />
            <span>
              Còn {env.totalCount - env.syncedCount} clip chưa đồng bộ file MP4 lên Supabase Storage (bạn vẫn xem &amp; copy
              Caption/Hashtag bình thường). Chạy <code>npm run trend:sync-clips</code> trên máy xưởng để mở phát trực tiếp trên Vercel.
            </span>
          </div>
        )}
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-500/10 text-rose-700 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          {notice.message}
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên clip, hashtag, nội dung caption..."
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              categoryFilter === 'ALL'
                ? 'bg-foreground text-background'
                : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
            }`}
          >
            Tất cả ({clips.length})
          </button>
          {(Object.keys(CATEGORY_META) as TrendClipCategory[]).map((cat) => {
            const count = clips.filter((c) => c.category === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                }`}
              >
                {CATEGORY_META[cat].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Clips Grid */}
      {filteredClips.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          Không tìm thấy clip nào khớp bộ lọc.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredClips.map((clip, idx) => {
            const catMeta = CATEGORY_META[clip.category];
            const hasCopyable = Boolean(clip.captions[0] || clip.voiceScript || clip.hashtags.length);
            const isCopied = copiedSlug === clip.slug;

            return (
              <div
                key={clip.slug}
                className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                {/* Vertical Poster Thumbnail */}
                <button
                  type="button"
                  onClick={() => setSelectedClip(clip)}
                  className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-950 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Xem clip ${clip.title}`}
                >
                  {clip.previewUrl ? (
                    <img
                      src={clip.previewUrl}
                      alt={clip.title}
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-2 text-zinc-400">
                      <Film className="size-8" />
                      <span className="text-[11px]">9:16 Vertical Clip</span>
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1">
                    <span className="rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      {clip.resolution ?? '1080×1920'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold backdrop-blur-xs ${
                        clip.videoSource === 'local'
                          ? 'bg-emerald-600/85 text-white'
                          : clip.videoSource === 'cloud'
                            ? 'bg-blue-600/85 text-white'
                            : 'bg-amber-600/85 text-white'
                      }`}
                    >
                      {clip.videoSource === 'local' ? (
                        <>
                          <HardDrive className="size-2.5" />
                          {clip.cloudAvailable ? 'Local + Cloud' : 'Local'}
                        </>
                      ) : clip.videoSource === 'cloud' ? (
                        <>
                          <Cloud className="size-2.5" />
                          Cloud
                        </>
                      ) : (
                        <>Chưa sync</>
                      )}
                    </span>
                  </div>

                  {/* Center Play Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                    <span className="flex size-12 items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow-lg transition-transform duration-200 group-hover:scale-105">
                      <Play className="ml-0.5 size-5 fill-current" />
                    </span>
                  </div>

                  {/* Bottom Duration & Size */}
                  <div className="absolute inset-x-2 bottom-2 flex items-center justify-between text-[10px] font-semibold text-white">
                    {clip.durationLabel ? (
                      <span className="rounded bg-black/75 px-1.5 py-0.5 backdrop-blur-xs">{clip.durationLabel}</span>
                    ) : (
                      <span />
                    )}
                    <span className="rounded bg-black/75 px-1.5 py-0.5 backdrop-blur-xs">{formatMb(clip.sizeBytes)}</span>
                  </div>
                </button>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${catMeta.color}`}>
                        {catMeta.label}
                      </span>
                      {clip.relatedToolPath && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          <Wrench className="size-2.5" />
                          Web Tool
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-foreground">
                      {clip.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                      {clip.captions[0] || clip.voiceScript || 'Clip dọc 9:16 đã tối ưu âm thanh và phụ đề cho @basain3d.'}
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-3 flex items-center gap-1.5 border-t border-border/50 pt-2.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => setSelectedClip(clip)}
                      className="h-8 flex-1 gap-1 px-2 text-xs"
                    >
                      <Play className="size-3" />
                      <span>Xem clip</span>
                    </Button>

                    {hasCopyable && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleQuickCopyCaption(clip)}
                        className="h-8 gap-1 px-2 text-xs"
                        title="Copy caption sẵn đăng bài"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copy</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Caption</span>
                          </>
                        )}
                      </Button>
                    )}

                    {clip.downloadUrl && (
                      <a
                        href={clip.downloadUrl}
                        download
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors hover:bg-accent"
                        title="Tải file MP4"
                        aria-label={`Tải file MP4 ${clip.title}`}
                      >
                        <Download className="size-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Lightbox + Publish Kit Modal */}
      <TrendClipModal
        clip={selectedClip}
        cloudConfigured={env.cloudConfigured}
        syncingSlug={syncingSlug}
        onClose={() => setSelectedClip(null)}
        onSyncSingle={(slug) => runCloudSync(slug)}
      />
    </div>
  );
}
