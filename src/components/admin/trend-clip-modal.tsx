'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Film,
  HardDrive,
  Hash,
  Image as ImageIcon,
  Loader2,
  Mic,
  Wrench,
} from 'lucide-react';
import type { TrendClipViewItem } from '@/lib/trend/trend-clips';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface TrendClipModalProps {
  clip: TrendClipViewItem | null;
  cloudConfigured: boolean;
  syncingSlug: string | null;
  onClose: () => void;
  onSyncSingle: (slug: string) => Promise<void>;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TrendClipModal({
  clip,
  cloudConfigured,
  syncingSlug,
  onClose,
  onSyncSingle,
}: TrendClipModalProps) {
  const [captionIndex, setCaptionIndex] = useState(0);
  const [copiedField, setCopiedField] = useState<'caption' | 'hashtags' | 'voice' | null>(null);
  const [showVoiceScript, setShowVoiceScript] = useState(false);
  const [showPreviewGrid, setShowPreviewGrid] = useState(false);

  const activeCaption = clip?.captions[captionIndex] ?? clip?.captions[0] ?? null;
  const hashtagString = clip?.hashtags.join(' ') ?? '';
  const isSyncingThis = Boolean(clip && syncingSlug === clip.slug);

  async function copyText(text: string, field: 'caption' | 'hashtags' | 'voice') {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in non-secure context; ignore gracefully.
    }
  }

  return (
    <Dialog
      open={Boolean(clip)}
      onOpenChange={(open) => {
        if (!open) {
          setCaptionIndex(0);
          setShowVoiceScript(false);
          setShowPreviewGrid(false);
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto p-5 sm:max-w-4xl">
        {clip && (
          <>
            <DialogHeader className="pr-8">
              <DialogTitle className="text-base font-extrabold leading-snug sm:text-lg">
                {clip.title}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2 text-xs">
                <span>{clip.resolution ?? '1080×1920'}</span>
                {clip.durationLabel && <span>· {clip.durationLabel}</span>}
                <span>· {formatMb(clip.sizeBytes)}</span>
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  {clip.videoSource === 'local' ? (
                    <>
                      <HardDrive className="size-3 text-emerald-600" />
                      Phát trực tiếp Local SSD
                    </>
                  ) : clip.videoSource === 'cloud' ? (
                    <>
                      <Cloud className="size-3 text-blue-600" />
                      Phát từ Supabase Cloud
                    </>
                  ) : (
                    <>Chưa đồng bộ file video lên Cloud</>
                  )}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2 grid gap-5 md:grid-cols-[minmax(220px,290px)_1fr]">
              {/* Left: 9:16 Video Player */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="relative aspect-[9/16] max-h-[64vh] w-full max-w-[290px] overflow-hidden rounded-xl border border-border bg-black shadow-sm">
                  {clip.videoUrl ? (
                    <video
                      key={clip.slug}
                      controls
                      playsInline
                      preload="metadata"
                      poster={clip.previewUrl ?? undefined}
                      src={clip.videoUrl}
                      className="size-full object-contain"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-3 p-5 text-center text-white/80">
                      {clip.previewUrl ? (
                        <img
                          src={clip.previewUrl}
                          alt={clip.title}
                          className="absolute inset-0 size-full object-cover opacity-35"
                        />
                      ) : null}
                      <Film className="relative z-10 size-8 text-white/70" />
                      <p className="relative z-10 text-xs leading-relaxed">
                        Clip chưa được đồng bộ lên Supabase Storage. Chạy{' '}
                        <code className="rounded bg-white/15 px-1 py-0.5 text-[11px]">npm run trend:sync-clips</code>{' '}
                        trên máy xưởng để xem trực tiếp trên web.
                      </p>
                    </div>
                  )}
                </div>

                {/* Primary Download / Cloud Sync Controls */}
                <div className="flex w-full max-w-[290px] flex-wrap items-center gap-2">
                  {clip.downloadUrl && (
                    <a
                      href={clip.downloadUrl}
                      download
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <Download className="size-3.5" />
                      <span>Tải file MP4</span>
                    </a>
                  )}
                  {clip.localAvailable && cloudConfigured && !clip.cloudAvailable && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSyncingThis}
                      onClick={() => onSyncSingle(clip.slug)}
                      className="h-9 gap-1.5 text-xs"
                    >
                      {isSyncingThis ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="size-3.5" />
                      )}
                      <span>Đẩy Cloud</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Right: Publish Kit (Caption, Hashtags, Voice Script, Preview Grid) */}
              <div className="flex flex-col gap-4">
                {clip.relatedToolPath && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <Wrench className="size-3.5 text-primary" />
                      Tính năng web liên kết: <code>{clip.relatedToolPath}</code>
                    </span>
                    <Link
                      href={clip.relatedToolPath}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <span>Mở tool</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  </div>
                )}

                {clip.sourceModelNote && (
                  <p className="rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                    <b className="text-foreground">Nguồn mẫu 3D:</b> {clip.sourceModelNote}
                  </p>
                )}

                {/* Captions */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">
                        Caption sẵn đăng TikTok / Shorts
                      </h3>
                      {clip.captions.length > 1 && (
                        <div className="flex items-center gap-1">
                          {clip.captions.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setCaptionIndex(idx)}
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                                captionIndex === idx
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-secondary text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              Mẫu {idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {activeCaption && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(activeCaption, 'caption')}
                        className="h-7 gap-1.5 px-2.5 text-xs"
                      >
                        {copiedField === 'caption' ? (
                          <>
                            <Check className="size-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Đã copy</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Copy Caption</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {activeCaption ? (
                    <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-muted/50 p-3 font-sans text-xs leading-relaxed text-foreground">
                      {activeCaption}
                    </pre>
                  ) : (
                    <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                      Clip này chưa có file <code>publish.md</code> chứa caption mẫu. Bạn có thể tham khảo kịch bản lồng tiếng bên dưới.
                    </p>
                  )}
                </div>

                {/* Hashtags */}
                {clip.hashtags.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-foreground">
                        <Hash className="size-3.5 text-primary" />
                        Hashtags ({clip.hashtags.length})
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => copyText(hashtagString, 'hashtags')}
                        className="h-7 gap-1 px-2 text-xs"
                      >
                        {copiedField === 'hashtags' ? (
                          <>
                            <Check className="size-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Đã copy</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Copy Hashtags</span>
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {clip.hashtags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Collapsible Voice Script */}
                {clip.voiceScript && (
                  <div className="rounded-xl border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setShowVoiceScript((v) => !v)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-accent/50"
                    >
                      <span className="flex items-center gap-1.5">
                        <Mic className="size-3.5 text-primary" />
                        Kịch bản lồng tiếng AI (voice_script)
                      </span>
                      {showVoiceScript ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                    </button>
                    {showVoiceScript && (
                      <div className="border-t border-border/60 p-3 space-y-2">
                        <p className="text-xs leading-relaxed text-muted-foreground">{clip.voiceScript}</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => copyText(clip.voiceScript ?? '', 'voice')}
                          className="h-7 gap-1 px-2 text-xs"
                        >
                          {copiedField === 'voice' ? (
                            <>
                              <Check className="size-3.5 text-emerald-600" />
                              <span>Đã copy lời thoại</span>
                            </>
                          ) : (
                            <>
                              <Copy className="size-3.5" />
                              <span>Copy lời thoại</span>
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Collapsible Preview Grid */}
                {clip.previewUrl && (
                  <div className="rounded-xl border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setShowPreviewGrid((v) => !v)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-accent/50"
                    >
                      <span className="flex items-center gap-1.5">
                        <ImageIcon className="size-3.5 text-primary" />
                        Ảnh lưới kiểm duyệt timeline (preview_grid)
                      </span>
                      {showPreviewGrid ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                    </button>
                    {showPreviewGrid && (
                      <div className="border-t border-border/60 p-3">
                        <img
                          src={clip.previewUrl}
                          alt={`Ảnh lưới preview ${clip.title}`}
                          className="w-full rounded-lg border border-border object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
