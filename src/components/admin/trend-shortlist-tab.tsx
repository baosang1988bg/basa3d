'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Info,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Loader2,
  Compass,
} from 'lucide-react';
import type { TrendShortlistDoc, TrendShortlistItem } from '@/lib/trend/trend-shortlist-parser';
import { Button } from '@/components/ui/button';

interface TrendShortlistTabProps {
  docs: TrendShortlistDoc[];
  watchlistUrls: Set<string>;
  onSaveToWatchlist: (item: TrendShortlistItem) => Promise<void>;
  onConvertToProduct: (item: TrendShortlistItem) => Promise<void>;
  onOpenWatchlist: () => void;
}

function normalizeUrlKey(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

export function TrendShortlistTab({
  docs,
  watchlistUrls,
  onSaveToWatchlist,
  onConvertToProduct,
  onOpenWatchlist,
}: TrendShortlistTabProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(docs[0]?.slug ?? '');
  const [licenseView, setLicenseView] = useState<'ALL' | 'COMMERCIAL' | 'REFERENCE_NC'>('ALL');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const activeDoc = useMemo(
    () => docs.find((d) => d.slug === selectedSlug) ?? docs[0] ?? null,
    [docs, selectedSlug],
  );

  const allItems = useMemo(() => {
    if (!activeDoc) return [];
    return [...activeDoc.commercialModels, ...activeDoc.referenceNcModels];
  }, [activeDoc]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (licenseView === 'COMMERCIAL' && item.section !== 'COMMERCIAL') return false;
      if (licenseView === 'REFERENCE_NC' && item.section !== 'REFERENCE_NC') return false;
      if (groupFilter !== 'ALL' && item.group !== groupFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.author ?? ''} ${item.group} ${item.license} ${item.remixHint ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, licenseView, groupFilter, searchQuery]);

  async function handleAddWatchlist(item: TrendShortlistItem) {
    setFeedback(null);
    setBusyId(`watch:${item.id}`);
    try {
      await onSaveToWatchlist(item);
      setFeedback({ type: 'success', message: `Đã lưu "${item.title}" vào Watchlist.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Không thể lưu vào Watchlist.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConvert(item: TrendShortlistItem) {
    if (!item.licenseSafety.canDirectSell) return;
    setFeedback(null);
    setBusyId(`sell:${item.id}`);
    try {
      await onConvertToProduct(item);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Không thể mở form đăng bán.',
      });
    } finally {
      setBusyId(null);
    }
  }

  if (!activeDoc) {
    return (
      <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
        Chưa có file shortlist mẫu xu hướng trong <code>docs/marketing/trend-models-*.md</code>.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Wave Selector */}
      <div className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                <Flame className="size-3.5" />
                Shortlist Đã Kiểm Giấy Phép
              </span>
              {docs.length > 1 && (
                <select
                  aria-label="Chọn đợt mẫu xu hướng"
                  value={activeDoc.slug}
                  onChange={(e) => {
                    setSelectedSlug(e.target.value);
                    setGroupFilter('ALL');
                  }}
                  className="h-7 rounded-md border border-input bg-background px-2 text-xs font-medium"
                >
                  {docs.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.slug}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <h2 className="break-words text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
              {activeDoc.title}
            </h2>
            {activeDoc.updatedNote && (
              <p className="max-w-3xl break-words text-xs leading-relaxed text-muted-foreground">
                {activeDoc.updatedNote}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-400">
              <ShieldCheck className="size-3.5" />
              {activeDoc.commercialModels.length} bán được
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:text-rose-400">
              <ShieldAlert className="size-3.5" />
              {activeDoc.referenceNcModels.length} tham khảo NC
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-2.5 py-1 text-xs font-semibold text-foreground">
              <Compass className="size-3.5 text-primary" />
              {activeDoc.manualLinks.length} kênh tự mở
            </span>
          </div>
        </div>

        {/* Collapsible License Cheat Sheet */}
        {activeDoc.licenseRules.length > 0 && (
          <div className="mt-4 border-t border-border/60 pt-3">
            <button
              type="button"
              onClick={() => setShowRules((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <Info className="size-3.5 text-primary" />
              <span>Quy tắc giấy phép in bán & quảng cáo</span>
              {showRules ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            </button>
            {showRules && (
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {activeDoc.licenseRules.map((rule) => (
                  <div
                    key={rule.label}
                    className={`rounded-lg border p-2.5 text-xs ${
                      rule.commercialAllowed
                        ? 'border-emerald-200/70 bg-emerald-500/5 dark:border-emerald-900'
                        : 'border-rose-200/70 bg-rose-500/5 dark:border-rose-900'
                    }`}
                  >
                    <p className="font-bold text-foreground">{rule.label}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{rule.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-500/10 text-rose-700 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.type === 'success' && (
            <button
              type="button"
              onClick={onOpenWatchlist}
              className="shrink-0 font-bold underline underline-offset-2"
            >
              Mở Watchlist
            </button>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên mẫu, tác giả, chủ đề (Noel, Tết, Rồng, Clicker...)"
              className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLicenseView('ALL')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                licenseView === 'ALL'
                  ? 'bg-foreground text-background'
                  : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
              }`}
            >
              Tất cả ({allItems.length})
            </button>
            <button
              type="button"
              onClick={() => setLicenseView('COMMERCIAL')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                licenseView === 'COMMERCIAL'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400'
              }`}
            >
              Được bán ({activeDoc.commercialModels.length})
            </button>
            <button
              type="button"
              onClick={() => setLicenseView('REFERENCE_NC')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                licenseView === 'REFERENCE_NC'
                  ? 'bg-rose-600 text-white'
                  : 'border border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-400'
              }`}
            >
              Tham khảo NC ({activeDoc.referenceNcModels.length})
            </button>
          </div>
        </div>

        {/* Theme / Group Chips */}
        {activeDoc.groups.length > 0 && licenseView !== 'REFERENCE_NC' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/50 pt-2.5">
            <span className="text-[11px] font-medium text-muted-foreground">Nhóm mẫu:</span>
            <button
              type="button"
              onClick={() => setGroupFilter('ALL')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                groupFilter === 'ALL'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              Tất cả
            </button>
            {activeDoc.groups.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setGroupFilter(group)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  groupFilter === group
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {group}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Model Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Không có mẫu nào khớp bộ lọc hiện tại. Thử xóa từ khóa hoặc chọn &quot;Tất cả&quot;.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const isCommercial = item.licenseSafety.canDirectSell;
            const inWatchlist = watchlistUrls.has(normalizeUrlKey(item.sourceUrl));
            const savingWatch = busyId === `watch:${item.id}`;
            const converting = busyId === `sell:${item.id}`;

            return (
              <div
                key={item.id}
                className={`flex min-w-0 flex-col justify-between rounded-xl border p-4 shadow-sm transition-colors ${
                  isCommercial
                    ? 'border-border bg-card hover:border-primary/40'
                    : 'border-rose-200/70 bg-rose-500/[0.02] dark:border-rose-900/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 truncate rounded-md bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground">
                      {item.group}
                    </span>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold ${item.licenseSafety.badgeColor}`}
                      title={item.licenseSafety.explanation}
                    >
                      {item.license}
                    </span>
                  </div>

                  <h3 className="mt-2.5 break-words text-sm font-bold leading-snug text-foreground">
                    {item.title}
                  </h3>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    {item.author && (
                      <span>
                        Tác giả: <b className="font-medium text-foreground">{item.author}</b>
                      </span>
                    )}
                    <span className="text-[11px] uppercase">{item.platform}</span>
                  </div>

                  {item.remixHint && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-200/80 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:border-amber-800 dark:text-amber-300">
                      <Sparkles className="mt-0.5 size-3.5 shrink-0" />
                      <span>{item.remixHint}</span>
                    </div>
                  )}

                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    {isCommercial
                      ? item.licenseSafety.requiresAttribution
                        ? 'Được bán thương mại — nhớ ghi tên tác giả & link nguồn trong mô tả.'
                        : 'Public Domain (CC0) — tự do in bán & quay quảng cáo.'
                      : 'Chỉ tham khảo xu hướng — KHÔNG in bán hoặc dùng quảng cáo shop.'}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <span>Mở nguồn</span>
                    <ExternalLink className="size-3" />
                  </a>

                  {inWatchlist ? (
                    <button
                      type="button"
                      onClick={onOpenWatchlist}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:border-emerald-800 dark:text-emerald-400"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>Trong Watchlist</span>
                    </button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={savingWatch || converting}
                      onClick={() => handleAddWatchlist(item)}
                      className="h-8 gap-1 px-2.5 text-xs"
                    >
                      {savingWatch ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                      <span>{isCommercial ? 'Watchlist' : 'Lưu tham khảo'}</span>
                    </Button>
                  )}

                  {isCommercial ? (
                    <button
                      type="button"
                      disabled={converting || savingWatch}
                      onClick={() => handleConvert(item)}
                      className="ml-auto inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {converting ? <Loader2 className="size-3.5 animate-spin" /> : <ShoppingBag className="size-3.5" />}
                      <span>Đăng bán</span>
                    </button>
                  ) : (
                    <span
                      className="ml-auto inline-flex h-8 items-center gap-1 rounded-md bg-muted px-2 text-[11px] font-semibold text-muted-foreground"
                      title="Mẫu giấy phép NC bị khóa nút đăng bán thương mại (ADR-0062)"
                    >
                      <Lock className="size-3" />
                      <span>Khóa bán (NC)</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Links Section (Cloudflare-gated platforms) */}
      {activeDoc.manualLinks.length > 0 && (
        <div className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Compass className="size-4 shrink-0 text-primary" />
              <span>Kênh Tự Mở Trực Tiếp (MakerWorld / Printables / Cults3D)</span>
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Mở tìm mẫu 3MF rồi copy link dán lên thanh &quot;Phân Tích &amp; Bắt Mẫu&quot; phía trên.
            </span>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {activeDoc.manualLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center justify-between gap-2 overflow-hidden rounded-lg border border-border bg-background/80 px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold group-hover:text-primary">{link.label}</p>
                  <p className="mt-0.5 text-[10px] uppercase text-muted-foreground">{link.platform}</p>
                </div>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
