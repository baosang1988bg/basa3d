import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { DomainError } from '@/lib/domain-error';
import {
  isSafeClipSlug,
  loadTrendClipsManifest,
  resolvePathInsideRoot,
  scanLocalTrendClips,
  type TrendClipManifestItem,
  type TrendClipsEnvSummary,
  type TrendClipsManifestFile,
  type TrendClipViewItem,
} from '@/lib/trend/trend-clips';

export const MARKETING_VIDEOS_BUCKET = 'marketing-videos';
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour — internal admin viewing & download

const VIDEO_ROOT = path.join(process.cwd(), 'projects', 'video');
const MANIFEST_PATH = path.join(process.cwd(), 'docs', 'marketing', 'trend-clips.json');

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function contentTypeForFile(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

async function listCloudObjectsForSlug(slug: string): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!isSupabaseConfigured()) return map;

  try {
    const storage = createSupabaseAdminClient().storage.from(MARKETING_VIDEOS_BUCKET);
    const { data, error } = await storage.list(`clips/${slug}`, { limit: 50 });
    if (error || !data) return map;
    for (const obj of data) {
      if (!obj.name) continue;
      const size = typeof obj.metadata?.size === 'number' ? obj.metadata.size : -1;
      map.set(`clips/${slug}/${obj.name}`, size);
    }
  } catch {
    // Gracefully degrade when bucket is not yet migrated or Supabase is unreachable in local dev.
  }
  return map;
}

/**
 * Hybrid clip resolver:
 * - Local workshop PC (`projects/video/` exists): streams directly from SSD via `/api/admin/trend-hunter/clips/media`
 *   (zero Supabase egress, instant HTTP 206 Range seeking) AND reports which clips are already synced to Cloud.
 * - Vercel / Cloud deployment (`projects/video/` excluded): reads `docs/marketing/trend-clips.json`
 *   and issues 1-hour signed URLs from private bucket `marketing-videos`.
 */
export async function listTrendClipsWithMedia(): Promise<{
  clips: TrendClipViewItem[];
  env: TrendClipsEnvSummary;
}> {
  const localWorkspaceAvailable = existsSync(VIDEO_ROOT);
  const localClips = localWorkspaceAvailable ? scanLocalTrendClips(VIDEO_ROOT) : [];
  const manifestClips = loadTrendClipsManifest(MANIFEST_PATH);

  // Merge by slug (local scan overrides manifest so freshly edited clips appear immediately).
  const bySlug = new Map<string, { item: TrendClipManifestItem; localAvailable: boolean }>();
  for (const item of manifestClips) {
    bySlug.set(item.slug, { item, localAvailable: false });
  }
  for (const item of localClips) {
    bySlug.set(item.slug, { item, localAvailable: true });
  }

  const orderedEntries = Array.from(bySlug.values());
  const cloudConfigured = isSupabaseConfigured();

  // Check cloud presence in parallel across clips (bounded to ~11-30 folders).
  const cloudMaps = cloudConfigured
    ? await Promise.all(orderedEntries.map((entry) => listCloudObjectsForSlug(entry.item.slug)))
    : orderedEntries.map(() => new Map<string, number>());

  const storage = cloudConfigured ? createSupabaseAdminClient().storage.from(MARKETING_VIDEOS_BUCKET) : null;

  const clips: TrendClipViewItem[] = await Promise.all(
    orderedEntries.map(async ({ item, localAvailable }, index) => {
      const cloudObjects = cloudMaps[index];
      const cloudVideoExists = cloudObjects.has(item.storageVideoPath);
      const cloudPreviewExists = Boolean(item.storagePreviewPath && cloudObjects.has(item.storagePreviewPath));

      let videoUrl: string | null = null;
      let downloadUrl: string | null = null;
      let previewUrl: string | null = null;
      let videoSource: 'local' | 'cloud' | 'none' = 'none';

      if (localAvailable) {
        videoSource = 'local';
        videoUrl = `/api/admin/trend-hunter/clips/media?slug=${encodeURIComponent(item.slug)}&kind=video`;
        downloadUrl = `/api/admin/trend-hunter/clips/media?slug=${encodeURIComponent(item.slug)}&kind=video&download=1`;
        previewUrl = item.previewFile
          ? `/api/admin/trend-hunter/clips/media?slug=${encodeURIComponent(item.slug)}&kind=preview`
          : null;
      } else if (storage && cloudVideoExists) {
        videoSource = 'cloud';
        const videoBasename = path.posix.basename(item.videoFile);
        const [signedPlay, signedDownload, signedPreview] = await Promise.all([
          storage.createSignedUrl(item.storageVideoPath, SIGNED_URL_TTL_SECONDS),
          storage.createSignedUrl(item.storageVideoPath, SIGNED_URL_TTL_SECONDS, { download: videoBasename }),
          cloudPreviewExists && item.storagePreviewPath
            ? storage.createSignedUrl(item.storagePreviewPath, SIGNED_URL_TTL_SECONDS)
            : Promise.resolve({ data: null, error: null }),
        ]);
        videoUrl = signedPlay.data?.signedUrl ?? null;
        downloadUrl = signedDownload.data?.signedUrl ?? videoUrl;
        previewUrl = signedPreview.data?.signedUrl ?? null;
      } else if (storage && cloudPreviewExists && item.storagePreviewPath) {
        const signedPreview = await storage.createSignedUrl(item.storagePreviewPath, SIGNED_URL_TTL_SECONDS);
        previewUrl = signedPreview.data?.signedUrl ?? null;
      }

      return {
        ...item,
        localAvailable,
        cloudAvailable: cloudVideoExists,
        videoSource,
        videoUrl,
        downloadUrl,
        previewUrl,
      };
    }),
  );

  const syncedCount = clips.filter((c) => c.cloudAvailable).length;

  return {
    clips,
    env: {
      localWorkspaceAvailable,
      cloudConfigured,
      syncedCount,
      totalCount: clips.length,
    },
  };
}

export interface SafeLocalMediaFile {
  absPath: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

/**
 * Resolves a validated local media file for `/api/admin/trend-hunter/clips/media`.
 * Never accepts arbitrary file paths from the client — looks up exclusively by validated `slug`.
 */
export function resolveSafeLocalClipFile(
  slug: string,
  kind: 'video' | 'preview',
  videoRootDir = VIDEO_ROOT,
): SafeLocalMediaFile | null {
  if (!isSafeClipSlug(slug) || !existsSync(videoRootDir)) return null;

  const clips = scanLocalTrendClips(videoRootDir);
  const clip = clips.find((c) => c.slug === slug);
  if (!clip) return null;

  const relPath = kind === 'video' ? clip.videoFile : clip.previewFile;
  if (!relPath) return null;

  const absPath = resolvePathInsideRoot(videoRootDir, relPath);
  if (!absPath || !existsSync(absPath)) return null;

  const stat = statSync(absPath);
  if (!stat.isFile()) return null;

  return {
    absPath,
    fileName: path.basename(absPath),
    contentType: contentTypeForFile(absPath),
    sizeBytes: stat.size,
  };
}

export interface ClipSyncResult {
  uploaded: string[];
  skipped: string[];
  failed: { slug: string; reason: string }[];
  manifestUpdated: boolean;
}

/**
 * Writes `docs/marketing/trend-clips.json` from the local `projects/video/` scan.
 */
export function writeTrendClipsManifest(
  videoRootDir = VIDEO_ROOT,
  manifestPath = MANIFEST_PATH,
): TrendClipsManifestFile {
  const clips = scanLocalTrendClips(videoRootDir);
  const manifest: TrendClipsManifestFile = {
    generatedAt: new Date().toISOString(),
    clips,
  };
  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

/**
 * Syncs one or all local finished clips from `projects/video/` to the private Supabase bucket
 * `marketing-videos`. Idempotent: skips objects whose remote size already matches local bytes.
 */
export async function syncTrendClipsToCloud(options: { slug?: string } = {}): Promise<ClipSyncResult> {
  if (!existsSync(VIDEO_ROOT)) {
    throw new DomainError(
      'LOCAL_VIDEO_UNAVAILABLE',
      'Thư mục projects/video/ không có trên môi trường này. Hãy chạy đồng bộ từ máy xưởng (local) hoặc lệnh `npm run trend:sync-clips`.',
      400,
    );
  }
  if (!isSupabaseConfigured()) {
    throw new DomainError(
      'SUPABASE_NOT_CONFIGURED',
      'Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY để đồng bộ lên Supabase Storage.',
      503,
    );
  }

  const allLocal = scanLocalTrendClips(VIDEO_ROOT);
  const targets = options.slug
    ? allLocal.filter((c) => c.slug === options.slug)
    : allLocal;

  if (options.slug && targets.length === 0) {
    throw new DomainError('CLIP_NOT_FOUND', `Không tìm thấy clip "${options.slug}" trong projects/video/.`, 404);
  }

  const storage = createSupabaseAdminClient().storage.from(MARKETING_VIDEOS_BUCKET);
  const uploaded: string[] = [];
  const skipped: string[] = [];
  const failed: { slug: string; reason: string }[] = [];

  for (const clip of targets) {
    try {
      const existing = await listCloudObjectsForSlug(clip.slug);
      let clipUploadedAny = false;

      const pairs: { rel: string; dest: string }[] = [{ rel: clip.videoFile, dest: clip.storageVideoPath }];
      if (clip.previewFile && clip.storagePreviewPath) {
        pairs.push({ rel: clip.previewFile, dest: clip.storagePreviewPath });
      }

      for (const pair of pairs) {
        const absPath = resolvePathInsideRoot(VIDEO_ROOT, pair.rel);
        if (!absPath || !existsSync(absPath)) continue;
        const size = statSync(absPath).size;
        if (existing.get(pair.dest) === size) {
          continue;
        }
        const buffer = readFileSync(absPath);
        const { error } = await storage.upload(pair.dest, buffer, {
          contentType: contentTypeForFile(absPath),
          upsert: true,
        });
        if (error) {
          throw new Error(error.message);
        }
        clipUploadedAny = true;
      }

      if (clipUploadedAny) uploaded.push(clip.slug);
      else skipped.push(clip.slug);
    } catch (err) {
      failed.push({
        slug: clip.slug,
        reason: err instanceof Error ? err.message : 'Lỗi upload không xác định.',
      });
    }
  }

  let manifestUpdated = false;
  try {
    writeTrendClipsManifest(VIDEO_ROOT, MANIFEST_PATH);
    manifestUpdated = true;
  } catch {
    manifestUpdated = false;
  }

  return { uploaded, skipped, failed, manifestUpdated };
}
