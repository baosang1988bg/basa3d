import { zipSync } from 'fflate';

export type CompressOutputFormat = 'webp' | 'jpeg' | 'png';
export type CompressPresetId = 'website' | 'social' | 'email' | 'custom';

export interface CompressOptions {
  format: CompressOutputFormat;
  /** 10..100 */
  quality: number;
  /** Max length of the longest side in px, or null to keep original dimensions */
  maxDimension: number | null;
  /** Optional target max size in KB (applies to webp/jpeg via quality binary search) */
  targetMaxKb: number | null;
}

export const COMPRESS_PRESETS: Record<
  Exclude<CompressPresetId, 'custom'>,
  { label: string; description: string; options: CompressOptions }
> = {
  website: {
    label: 'Website BaSa3D',
    description: 'WebP · Chất lượng 80 · Cạnh dài 2000px',
    options: { format: 'webp', quality: 80, maxDimension: 2000, targetMaxKb: null },
  },
  social: {
    label: 'Facebook / Zalo',
    description: 'JPG · Dưới 1 MB · Cạnh dài 1920px',
    options: { format: 'jpeg', quality: 85, maxDimension: 1920, targetMaxKb: 950 },
  },
  email: {
    label: 'Email / Tài liệu',
    description: 'JPG · Dưới 300 KB · Cạnh dài 1280px',
    options: { format: 'jpeg', quality: 78, maxDimension: 1280, targetMaxKb: 280 },
  },
};

export function getMimeType(format: CompressOutputFormat): string {
  if (format === 'webp') return 'image/webp';
  if (format === 'jpeg') return 'image/jpeg';
  return 'image/png';
}

export function getOutputFileName(originalName: string, newExt?: string): string {
  const dotIdx = originalName.lastIndexOf('.');
  const base = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const ext = newExt ?? (dotIdx > 0 ? originalName.slice(dotIdx + 1) : 'png');
  return `${base}.${ext === 'jpeg' ? 'jpg' : ext}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Không thể xuất ảnh từ trình duyệt.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

async function loadBitmap(source: Blob): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(source);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      close: () => bitmap.close(),
    };
  }

  const url = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được file ảnh.'));
      el.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      close: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export async function compressImageInBrowser(
  source: Blob,
  options: CompressOptions,
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  const image = await loadBitmap(source);
  try {
    let targetW = image.width;
    let targetH = image.height;
    const longest = Math.max(targetW, targetH);

    if (options.maxDimension && longest > options.maxDimension) {
      const ratio = options.maxDimension / longest;
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');

    if (options.format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    image.draw(ctx, targetW, targetH);

    const mimeType = getMimeType(options.format);
    const clampedQ = Math.min(1, Math.max(0.1, options.quality / 100));

    if (options.format === 'png') {
      const blob = await canvasToBlob(canvas, mimeType);
      return { blob, width: targetW, height: targetH, mimeType };
    }

    let bestBlob = await canvasToBlob(canvas, mimeType, clampedQ);

    if (options.targetMaxKb && options.targetMaxKb > 0) {
      const maxBytes = options.targetMaxKb * 1024;
      if (bestBlob.size > maxBytes) {
        let low = 0.12;
        let high = clampedQ;
        for (let i = 0; i < 6; i += 1) {
          const mid = (low + high) / 2;
          const candidate = await canvasToBlob(canvas, mimeType, mid);
          if (candidate.size <= maxBytes) {
            bestBlob = candidate;
            low = mid;
          } else {
            high = mid;
            if (i === 5 && bestBlob.size > maxBytes) {
              bestBlob = candidate;
            }
          }
        }
      }
    }

    return { blob: bestBlob, width: targetW, height: targetH, mimeType };
  } finally {
    image.close();
  }
}

export function buildZipFromFiles(entries: Array<{ name: string; bytes: Uint8Array }>): Blob {
  const fileMap: Record<string, Uint8Array> = {};
  const usedNames = new Map<string, number>();

  for (const entry of entries) {
    const count = usedNames.get(entry.name) ?? 0;
    usedNames.set(entry.name, count + 1);
    let finalName = entry.name;
    if (count > 0) {
      const dotIdx = entry.name.lastIndexOf('.');
      finalName =
        dotIdx > 0
          ? `${entry.name.slice(0, dotIdx)}-${count}${entry.name.slice(dotIdx)}`
          : `${entry.name}-${count}`;
    }
    fileMap[finalName] = entry.bytes;
  }

  // Images are already compressed; store level 0 is instantaneous in browser RAM.
  const zipped = zipSync(fileMap, { level: 0 });
  const copy = new Uint8Array(zipped.length);
  copy.set(zipped);
  return new Blob([copy.buffer], { type: 'application/zip' });
}
