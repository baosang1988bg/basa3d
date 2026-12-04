import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

export type TrendClipCategory = 'keychain' | 'hot-trend' | 'showcase' | 'tip';

export interface TrendClipManifestItem {
  slug: string;
  title: string;
  category: TrendClipCategory;
  videoFile: string;
  previewFile: string | null;
  durationLabel: string | null;
  resolution: string | null;
  sizeBytes: number;
  captions: string[];
  hashtags: string[];
  relatedToolPath: string | null;
  sourceModelNote: string | null;
  voiceScript: string | null;
  publishMarkdown: string | null;
  storageVideoPath: string;
  storagePreviewPath: string | null;
}

export interface TrendClipsManifestFile {
  generatedAt: string;
  clips: TrendClipManifestItem[];
}

export interface TrendClipViewItem extends TrendClipManifestItem {
  localAvailable: boolean;
  cloudAvailable: boolean;
  videoSource: 'local' | 'cloud' | 'none';
  videoUrl: string | null;
  downloadUrl: string | null;
  previewUrl: string | null;
}

export interface TrendClipsEnvSummary {
  localWorkspaceAvailable: boolean;
  cloudConfigured: boolean;
  syncedCount: number;
  totalCount: number;
}

export const SAFE_CLIP_SLUG_RE = /^[a-z0-9-]+$/;

export function isSafeClipSlug(slug: string): boolean {
  return SAFE_CLIP_SLUG_RE.test(slug) && slug.length <= 120;
}

/**
 * Resolves a relative POSIX path inside `rootDir` and ensures the canonical result stays strictly
 * inside `rootDir` (blocks `..`, null bytes, and absolute escapes).
 */
export function resolvePathInsideRoot(rootDir: string, relativePosixPath: string): string | null {
  if (!relativePosixPath || relativePosixPath.includes('\0') || path.isAbsolute(relativePosixPath)) {
    return null;
  }
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, ...relativePosixPath.split('/'));
  if (resolvedTarget !== resolvedRoot && !resolvedTarget.startsWith(resolvedRoot + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

export type ParsedByteRange =
  | { kind: 'full' }
  | { kind: 'partial'; start: number; end: number }
  | { kind: 'unsatisfiable' };

/**
 * Parses a single HTTP `Range: bytes=start-end` header for streaming HTML5 `<video>`.
 */
export function parseByteRange(rangeHeader: string | null, totalSize: number): ParsedByteRange {
  if (!rangeHeader) return { kind: 'full' };
  if (totalSize <= 0) return { kind: 'unsatisfiable' };

  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return { kind: 'unsatisfiable' };

  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return { kind: 'unsatisfiable' };

  let start: number;
  let end: number;

  if (!startStr) {
    // Suffix byte range: bytes=-500 (last 500 bytes)
    const suffixLength = Number.parseInt(endStr, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return { kind: 'unsatisfiable' };
    start = Math.max(0, totalSize - suffixLength);
    end = totalSize - 1;
  } else {
    start = Number.parseInt(startStr, 10);
    end = endStr ? Number.parseInt(endStr, 10) : totalSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return { kind: 'unsatisfiable' };
    if (start >= totalSize || start > end) return { kind: 'unsatisfiable' };
    end = Math.min(end, totalSize - 1);
  }

  return { kind: 'partial', start, end };
}

export function inferClipCategory(slug: string): TrendClipCategory {
  if (slug.startsWith('keychain-')) return 'keychain';
  if (slug.startsWith('hot-trend-') || slug.startsWith('viral-')) return 'hot-trend';
  if (slug.startsWith('meo-') || slug.includes('tip')) return 'tip';
  return 'showcase';
}

function humanizeSlug(slug: string): string {
  const KNOWN_TITLES: Record<string, string> = {
    'hot-trend-christmas-tree': 'Cây Thông Noel Clicker — Hot Trend Giáng Sinh',
    'hot-trend-emoji-clicker': 'Emoji Clicker Douyin — Đồ Chơi Phím Cơ Hot Trend',
    'hot-trend-samples': 'Impossible Cone — Mẫu Ảo Giác Hot Trend (Dọc 9:16)',
  };
  if (KNOWN_TITLES[slug]) return KNOWN_TITLES[slug];
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function stripMarkdownInline(value: string): string {
  return value
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export interface ParsedPublishMetadata {
  title: string | null;
  explicitVideoBasename: string | null;
  explicitPreviewBasename: string | null;
  durationLabel: string | null;
  resolution: string | null;
  relatedToolPath: string | null;
  sourceModelNote: string | null;
  captions: string[];
  hashtags: string[];
}

export function parsePublishMarkdown(markdown: string): ParsedPublishMetadata {
  const titleMatch = markdown.match(/^#\s+(.+)$/m);
  let title = titleMatch?.[1] ? stripMarkdownInline(titleMatch[1]) : null;
  if (title) {
    title = title
      .replace(/^Gói Đăng Bài\s*\(Publish Kit\):\s*/i, '')
      .replace(/\s*—\s*(?:CLIP TIKTOK|VIDEO TIKTOK).*$/i, '')
      .trim();
  }

  const videoPathMatch = markdown.match(/File video hoàn chỉnh[^`]*`([^`]+\.mp4)`/i);
  const explicitVideoBasename = videoPathMatch?.[1] ? path.posix.basename(videoPathMatch[1]) : null;

  const previewPathMatch = markdown.match(/Ảnh (?:lưới )?preview[^`]*`([^`]+\.(?:jpg|jpeg|png|webp))`/i);
  const explicitPreviewBasename = previewPathMatch?.[1] ? path.posix.basename(previewPathMatch[1]) : null;

  const durationMatch = markdown.match(/\*\*Thời lượng\*\*:\s*([^\n]+)/i);
  const durationLabel = durationMatch?.[1] ? stripMarkdownInline(durationMatch[1]).replace(/\s*\([^)]*\)\s*$/, '').trim() : null;

  const resMatch = markdown.match(/\*\*Độ phân giải\*\*:\s*([^\n]+)/i);
  const resolutionRaw = resMatch?.[1] ? stripMarkdownInline(resMatch[1]) : null;
  const resolutionCoords = resolutionRaw?.match(/(\d{3,4}\s*[x×]\s*\d{3,4})/i)?.[1]?.replace(/\s*[x×]\s*/i, '×') ?? null;
  const resolution = resolutionCoords ?? (resolutionRaw ? resolutionRaw.slice(0, 48) : null);

  const toolMatch = markdown.match(/`(\/tools\/[a-z0-9-]+)`/i);
  const relatedToolPath = toolMatch?.[1] ?? null;

  const sourceMatch = markdown.match(/\*\*Nguồn (?:file 3D|video)\*\*:\s*([^\n]+)/i);
  const sourceModelNote = sourceMatch?.[1] ? stripMarkdownInline(sourceMatch[1]) : null;

  // Extract fenced ```text ... ``` blocks as ready-to-post captions.
  const captions: string[] = [];
  const fencedRe = /```(?:text|txt)?\s*\r?\n([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = fencedRe.exec(markdown)) !== null) {
    const body = m[1].trim();
    if (body && body.length >= 20) {
      captions.push(body);
    }
  }

  // Collect deduplicated hashtags across the document (captions + dedicated hashtag lines).
  const hashtagSet = new Set<string>();
  const tagRe = /#([a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g;
  const searchArea = captions.length > 0 ? `${captions.join('\n')}\n${markdown.split(/Bộ Hashtag|Hashtag/i)[1] ?? ''}` : markdown;
  let tm: RegExpExecArray | null;
  while ((tm = tagRe.exec(searchArea)) !== null) {
    const tag = `#${tm[1]}`;
    if (tag.length >= 3 && tag.length <= 40) hashtagSet.add(tag);
  }

  return {
    title,
    explicitVideoBasename,
    explicitPreviewBasename,
    durationLabel,
    resolution,
    relatedToolPath,
    sourceModelNote,
    captions,
    hashtags: Array.from(hashtagSet),
  };
}

function selectFinalVideoFile(files: string[], explicitBasename: string | null): string | null {
  const mp4s = files.filter((f) => f.toLowerCase().endsWith('.mp4'));
  if (mp4s.length === 0) return null;

  if (explicitBasename && mp4s.includes(explicitBasename)) {
    return explicitBasename;
  }

  // Prefer canonical unversioned `video_*.mp4`, then highest versioned `video_*_vN.mp4`.
  const videoPrefixed = mp4s.filter((f) => f.startsWith('video_'));
  if (videoPrefixed.length > 0) {
    const unversioned = videoPrefixed.filter((f) => !/_v\d+\.mp4$/i.test(f));
    if (unversioned.length > 0) return unversioned.sort()[0];
    return videoPrefixed.sort().at(-1) ?? videoPrefixed[0];
  }

  // Fallback for explicitly vertical trend clips (e.g. `clip_impossible_cone_vertical.mp4`).
  const verticalClips = mp4s.filter((f) => /^clip_.+_vertical\.mp4$/i.test(f));
  if (verticalClips.length > 0) return verticalClips.sort()[0];

  return null;
}

function selectPreviewImage(files: string[], explicitBasename: string | null): string | null {
  const images = files.filter((f) => /\.(?:jpg|jpeg|png|webp)$/i.test(f));
  if (images.length === 0) return null;

  if (explicitBasename && images.includes(explicitBasename)) {
    return explicitBasename;
  }

  const previewGrid = images.find((f) => /preview_grid\.(?:jpg|jpeg|png|webp)$/i.test(f));
  if (previewGrid) return previewGrid;

  const thumbnail = images.find((f) => /^thumbnail\.(?:jpg|jpeg|png|webp)$/i.test(f));
  if (thumbnail) return thumbnail;

  const anyGrid = images.filter((f) => /grid\.(?:jpg|jpeg|png|webp)$/i.test(f)).sort().at(-1);
  if (anyGrid) return anyGrid;

  const firstFrame = images.find((f) => /^frame_?1\.(?:jpg|jpeg|png|webp)$/i.test(f));
  return firstFrame ?? null;
}

function readOptionalText(filePath: string): string | null {
  if (!existsSync(filePath)) return null;
  try {
    const raw = readFileSync(filePath, 'utf8').trim();
    return raw || null;
  } catch {
    return null;
  }
}

const CATEGORY_ORDER: Record<TrendClipCategory, number> = {
  keychain: 0,
  'hot-trend': 1,
  showcase: 2,
  tip: 3,
};

/**
 * Scans `projects/video/` on the local workshop machine and extracts deterministic metadata
 * for all finished marketing clips (skipping raw-only and intermediate draft folders).
 */
export function scanLocalTrendClips(
  videoRootDir = path.join(process.cwd(), 'projects', 'video'),
): TrendClipManifestItem[] {
  if (!existsSync(videoRootDir)) return [];

  const entries = readdirSync(videoRootDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && isSafeClipSlug(d.name))
    .map((d) => d.name)
    .sort();

  const items: TrendClipManifestItem[] = [];

  for (const slug of entries) {
    const dirPath = path.join(videoRootDir, slug);
    const files = readdirSync(dirPath, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);

    const publishMarkdown = readOptionalText(path.join(dirPath, 'publish.md'));
    const parsedPublish = publishMarkdown ? parsePublishMarkdown(publishMarkdown) : null;

    const videoBasename = selectFinalVideoFile(files, parsedPublish?.explicitVideoBasename ?? null);
    if (!videoBasename) continue;

    const previewBasename = selectPreviewImage(files, parsedPublish?.explicitPreviewBasename ?? null);
    const videoStat = statSync(path.join(dirPath, videoBasename));

    const voiceScript =
      readOptionalText(path.join(dirPath, 'voice_script_v2.txt')) ??
      readOptionalText(path.join(dirPath, 'voice_script.txt')) ??
      readOptionalText(path.join(dirPath, 'voice.txt'));

    const category = inferClipCategory(slug);
    items.push({
      slug,
      title: parsedPublish?.title || humanizeSlug(slug),
      category,
      videoFile: `${slug}/${videoBasename}`,
      previewFile: previewBasename ? `${slug}/${previewBasename}` : null,
      durationLabel: parsedPublish?.durationLabel ?? null,
      resolution: parsedPublish?.resolution ?? '1080×1920',
      sizeBytes: videoStat.size,
      captions: parsedPublish?.captions ?? [],
      hashtags: parsedPublish?.hashtags ?? [],
      relatedToolPath: parsedPublish?.relatedToolPath ?? null,
      sourceModelNote: parsedPublish?.sourceModelNote ?? null,
      voiceScript,
      publishMarkdown,
      storageVideoPath: `clips/${slug}/${videoBasename}`,
      storagePreviewPath: previewBasename ? `clips/${slug}/${previewBasename}` : null,
    });
  }

  return items.sort(
    (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.slug.localeCompare(b.slug),
  );
}

/**
 * Reads the committed lightweight manifest (`docs/marketing/trend-clips.json`) used on Vercel
 * when `projects/video/` is excluded by `.vercelignore`.
 */
export function loadTrendClipsManifest(
  manifestPath = path.join(process.cwd(), 'docs', 'marketing', 'trend-clips.json'),
): TrendClipManifestItem[] {
  if (!existsSync(manifestPath)) return [];
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as Partial<TrendClipsManifestFile>;
    if (!Array.isArray(parsed.clips)) return [];
    return parsed.clips.filter((c): c is TrendClipManifestItem => Boolean(c && typeof c.slug === 'string' && isSafeClipSlug(c.slug)));
  } catch {
    return [];
  }
}
