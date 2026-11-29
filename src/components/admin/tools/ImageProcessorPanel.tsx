'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  COMPRESS_PRESETS,
  buildZipFromFiles,
  compressImageInBrowser,
  formatBytes,
  getMimeType,
  getOutputFileName,
  type CompressOptions,
  type CompressOutputFormat,
  type CompressPresetId,
} from '@/lib/tools/image-compress';
import {
  inspectAndStripImageMetadata,
  type DetectedMetadataTag,
} from '@/lib/tools/image-metadata';

interface ProcessedImageItem {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  cleanedSize: number;
  width?: number;
  height?: number;
  detected: DetectedMetadataTag[];
  compressed: boolean;
  outputBlob: Blob;
  outputBytes: Uint8Array;
  previewUrl: string;
  error?: string;
}

const MAX_DIMENSION_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Giữ nguyên', value: '' },
  { label: '3840 px', value: '3840' },
  { label: '2560 px', value: '2560' },
  { label: '2000 px', value: '2000' },
  { label: '1920 px', value: '1920' },
  { label: '1600 px', value: '1600' },
  { label: '1280 px', value: '1280' },
  { label: '1080 px', value: '1080' },
  { label: '800 px', value: '800' },
  { label: '512 px', value: '512' },
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ImageProcessorPanel() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [compressEnabled, setCompressEnabled] = useState(false);
  const [presetId, setPresetId] = useState<CompressPresetId>('website');
  const [options, setOptions] = useState<CompressOptions>(COMPRESS_PRESETS.website.options);
  const [items, setItems] = useState<ProcessedImageItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|gif|heic)$/i.test(f.name));
      if (files.length === 0) return;

      setIsProcessing(true);
      const nextItems: ProcessedImageItem[] = [];

      for (const file of files) {
        const id = `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        try {
          const buffer = await file.arrayBuffer();
          const rawBytes = new Uint8Array(buffer);
          const metaResult = inspectAndStripImageMetadata(rawBytes);

          const shouldReencode = compressEnabled || metaResult.format === 'other';

          if (shouldReencode) {
            const sourceBlob = new Blob([metaResult.strippedBytes.slice().buffer], {
              type: file.type || 'application/octet-stream',
            });
            const effectiveOptions: CompressOptions = compressEnabled
              ? options
              : { format: 'webp', quality: 92, maxDimension: null, targetMaxKb: null };

            const compressed = await compressImageInBrowser(sourceBlob, effectiveOptions);
            const outBytes = new Uint8Array(await compressed.blob.arrayBuffer());
            const outputName = getOutputFileName(file.name, effectiveOptions.format);

            nextItems.push({
              id,
              originalName: file.name,
              outputName,
              originalSize: file.size,
              cleanedSize: compressed.blob.size,
              width: compressed.width,
              height: compressed.height,
              detected: metaResult.detected,
              compressed: true,
              outputBlob: compressed.blob,
              outputBytes: outBytes,
              previewUrl: URL.createObjectURL(compressed.blob),
            });
          } else {
            const mime =
              metaResult.format === 'jpeg'
                ? 'image/jpeg'
                : metaResult.format === 'png'
                  ? 'image/png'
                  : 'image/webp';
            const cleanBlob = new Blob([metaResult.strippedBytes.slice().buffer], { type: mime });
            nextItems.push({
              id,
              originalName: file.name,
              outputName: file.name,
              originalSize: file.size,
              cleanedSize: cleanBlob.size,
              detected: metaResult.detected,
              compressed: false,
              outputBlob: cleanBlob,
              outputBytes: metaResult.strippedBytes,
              previewUrl: URL.createObjectURL(cleanBlob),
            });
          }
        } catch (err) {
          nextItems.push({
            id,
            originalName: file.name,
            outputName: file.name,
            originalSize: file.size,
            cleanedSize: file.size,
            detected: [],
            compressed: false,
            outputBlob: file,
            outputBytes: new Uint8Array(0),
            previewUrl: URL.createObjectURL(file),
            error: err instanceof Error ? err.message : 'Lỗi xử lý ảnh',
          });
        }
      }

      setItems((prev) => [...nextItems, ...prev]);
      setIsProcessing(false);
    },
    [compressEnabled, options],
  );

  // Support Ctrl+V paste directly on the page
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const clipboardFiles: File[] = [];
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      for (const item of Array.from(clipItems)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) clipboardFiles.push(f);
        }
      }
      if (clipboardFiles.length > 0) {
        void processFiles(clipboardFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [processFiles]);

  const handleSelectPreset = (id: CompressPresetId) => {
    setPresetId(id);
    if (id !== 'custom') {
      setOptions(COMPRESS_PRESETS[id].options);
    }
  };

  const handleClearAll = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
  };

  const handleDownloadAllZip = () => {
    const valid = items.filter((item) => !item.error && item.outputBytes.length > 0);
    if (valid.length === 0) return;
    const zipBlob = buildZipFromFiles(
      valid.map((item) => ({ name: item.outputName, bytes: item.outputBytes })),
    );
    triggerDownload(zipBlob, `basa3d-cleaned-images-${Date.now()}.zip`);
  };

  const totalOriginal = items.reduce((acc, i) => acc + i.originalSize, 0);
  const totalCleaned = items.reduce((acc, i) => acc + i.cleanedSize, 0);
  const totalRemovedTags = items.reduce((acc, i) => acc + i.detected.length, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Xóa nhãn AI & Nén ảnh WebP
              </CardTitle>
              <CardDescription>
                Gỡ metadata C2PA, IPTC, XMP, EXIF & prompt PNG ở mức byte ngay trên trình duyệt — không gửi ảnh lên server.
              </CardDescription>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={compressEnabled}
                onChange={(e) => setCompressEnabled(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Nén ảnh luôn (WebP / JPG)</span>
            </label>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {compressEnabled && (
            <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(COMPRESS_PRESETS) as Array<Exclude<CompressPresetId, 'custom'>>).map(
                  (id) => (
                    <Button
                      key={id}
                      type="button"
                      size="sm"
                      variant={presetId === id ? 'default' : 'outline'}
                      onClick={() => handleSelectPreset(id)}
                    >
                      {COMPRESS_PRESETS[id].label}
                    </Button>
                  ),
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={presetId === 'custom' ? 'default' : 'outline'}
                  onClick={() => handleSelectPreset('custom')}
                >
                  Tùy chỉnh
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="compress-format">Định dạng xuất</Label>
                  <select
                    id="compress-format"
                    value={options.format}
                    onChange={(e) => {
                      setPresetId('custom');
                      setOptions((prev) => ({
                        ...prev,
                        format: e.target.value as CompressOutputFormat,
                      }));
                    }}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="webp">WebP (Nhẹ nhất)</option>
                    <option value="jpeg">JPG (Tương thích cao)</option>
                    <option value="png">PNG (Không mất nét)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="compress-quality">
                    Chất lượng: <span className="font-semibold text-primary">{options.quality}</span>
                  </Label>
                  <input
                    id="compress-quality"
                    type="range"
                    min={10}
                    max={100}
                    value={options.quality}
                    disabled={options.format === 'png'}
                    onChange={(e) => {
                      setPresetId('custom');
                      setOptions((prev) => ({ ...prev, quality: Number(e.target.value) }));
                    }}
                    className="mt-2 w-full accent-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="compress-dimension">Cạnh dài tối đa</Label>
                  <select
                    id="compress-dimension"
                    value={options.maxDimension ? String(options.maxDimension) : ''}
                    onChange={(e) => {
                      setPresetId('custom');
                      setOptions((prev) => ({
                        ...prev,
                        maxDimension: e.target.value ? Number(e.target.value) : null,
                      }));
                    }}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {MAX_DIMENSION_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="compress-target-kb">Dung lượng tối đa (KB)</Label>
                  <Input
                    id="compress-target-kb"
                    type="number"
                    min={20}
                    placeholder="Không giới hạn"
                    value={options.targetMaxKb ?? ''}
                    disabled={options.format === 'png'}
                    onChange={(e) => {
                      setPresetId('custom');
                      const val = e.target.value.trim();
                      setOptions((prev) => ({
                        ...prev,
                        targetMaxKb: val ? Math.max(20, Number(val)) : null,
                      }));
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Xuất định dạng <code className="font-mono">{getMimeType(options.format)}</code> · Ảnh được vẽ lại trên trình duyệt nên tự động sạch toàn bộ EXIF/GPS/C2PA.
              </p>
            </div>
          )}

          {/* Dropzone */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files.length > 0) {
                void processFiles(e.dataTransfer.files);
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/60 hover:bg-muted/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.heic,.avif"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void processFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <Upload className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">
              {isProcessing
                ? 'Đang xử lý ảnh...'
                : 'Thả ảnh vào đây, bấm để chọn nhiều ảnh, hoặc dán bằng Ctrl+V'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Hỗ trợ JPG, PNG, WebP (gỡ metadata không giảm chất lượng) · AVIF, GIF, HEIC (vẽ lại sạch metadata)
            </p>
          </div>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{items.length} ảnh đã xử lý</span>
                <Badge variant="secondary">Đã gỡ {totalRemovedTags} nhãn/metadata</Badge>
                <Badge variant="outline">
                  {formatBytes(totalOriginal)} → {formatBytes(totalCleaned)}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 1 && (
                  <Button type="button" size="sm" onClick={handleDownloadAllZip}>
                    <Archive className="mr-1.5 h-4 w-4" />
                    Tải tất cả (.ZIP)
                  </Button>
                )}
                <Button type="button" size="sm" variant="outline" onClick={handleClearAll}>
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Xóa danh sách
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {items.map((item) => {
              const savedPct =
                item.originalSize > 0
                  ? Math.round(((item.originalSize - item.cleanedSize) / item.originalSize) * 100)
                  : 0;
              return (
                <div key={item.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <img
                      src={item.previewUrl}
                      alt={item.outputName}
                      className="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">{item.outputName}</span>
                        {item.width && item.height && (
                          <span className="text-xs text-muted-foreground">
                            {item.width}×{item.height}px
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span>
                          {formatBytes(item.originalSize)} → {formatBytes(item.cleanedSize)}
                        </span>
                        {savedPct > 0 && (
                          <Badge variant="secondary" className="text-[11px]">
                            -{savedPct}%
                          </Badge>
                        )}
                        {item.detected.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Không thấy nhãn AI
                          </span>
                        ) : (
                          item.detected.map((tag, idx) => (
                            <Badge key={`${item.id}-tag-${idx}`} variant="outline" className="text-[11px]">
                              Đã gỡ: {tag.kind}
                            </Badge>
                          ))
                        )}
                      </div>
                      {item.error && <p className="text-xs text-destructive">{item.error}</p>}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(item.error)}
                      onClick={() => triggerDownload(item.outputBlob, item.outputName)}
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Tải về
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ImageIcon className="h-3.5 w-3.5 shrink-0" />
        <span>
          Lưu ý: Watermark ẩn trong điểm ảnh (như Google SynthID) không nằm trong metadata nên không thể gỡ ở mức byte.
        </span>
      </div>
    </div>
  );
}
