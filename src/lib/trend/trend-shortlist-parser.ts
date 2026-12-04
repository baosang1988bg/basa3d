import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isHostAllowed } from '@/lib/net/safe-fetch';
import { evaluateLicenseSafety, type LicenseSafetyInfo } from '@/lib/trend/license-safety';
import type { TrendPlatform } from '@/services/trend-hunter.service';

export interface TrendLicenseRule {
  label: string;
  summary: string;
  commercialAllowed: boolean;
}

export interface TrendShortlistItem {
  id: string;
  group: string;
  title: string;
  author: string | null;
  remixHint: string | null;
  license: string;
  sourceUrl: string;
  platform: TrendPlatform;
  section: 'COMMERCIAL' | 'REFERENCE_NC';
  licenseSafety: LicenseSafetyInfo;
}

export interface TrendManualLink {
  id: string;
  label: string;
  url: string;
  platform: TrendPlatform;
}

export interface TrendShortlistDoc {
  slug: string;
  title: string;
  updatedNote: string | null;
  licenseRules: TrendLicenseRule[];
  commercialModels: TrendShortlistItem[];
  referenceNcModels: TrendShortlistItem[];
  manualLinks: TrendManualLink[];
  groups: string[];
}

const PLATFORM_HOSTS: [TrendPlatform, readonly string[]][] = [
  ['MAKERWORLD_CN', ['makerworld.com.cn', 'makerworld.cn']],
  ['MAKERWORLD', ['makerworld.com']],
  ['PRINTABLES', ['printables.com']],
  ['THINGIVERSE', ['thingiverse.com']],
  ['THANGS', ['thangs.com']],
  ['DOUYIN', ['douyin.com']],
];

function detectPlatformPure(rawUrl: string): TrendPlatform {
  try {
    const { hostname } = new URL(rawUrl);
    for (const [platform, suffixes] of PLATFORM_HOSTS) {
      if (isHostAllowed(hostname, suffixes)) return platform;
    }
    return 'OTHER';
  } catch {
    return 'OTHER';
  }
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function extractUrl(cell: string): string | null {
  const mdLink = cell.match(/\[[^\]]+\]\((https?:\/\/[^\s)]+)\)/i);
  if (mdLink?.[1]) return mdLink[1].trim();
  const bare = cell.match(/https?:\/\/[^\s|)]+/i);
  return bare?.[0]?.trim() ?? null;
}

function splitMarkdownTableRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
  if (cells.length < 2) return null;
  // Separator row: |---|---|
  if (cells.every((c) => /^:?-{2,}:?$/.test(c))) return null;
  return cells;
}

function parseModelCell(rawCell: string): { title: string; author: string | null; remixHint: string | null } {
  const cleaned = stripMarkdownFormatting(rawCell);
  let working = cleaned;
  let remixHint: string | null = null;

  const hintMatch = working.match(/\(([^)]*gợi ý[^)]*)\)\s*$/i);
  if (hintMatch?.[1]) {
    remixHint = hintMatch[1].trim();
    working = working.slice(0, hintMatch.index).trim();
  }

  const dashIdx = working.lastIndexOf(' — ');
  if (dashIdx > 0) {
    const title = working.slice(0, dashIdx).trim();
    const author = working.slice(dashIdx + 3).trim();
    return { title: title || working, author: author || null, remixHint };
  }

  return { title: working, author: null, remixHint };
}

function classifySectionHeading(heading: string): 'RULES' | 'COMMERCIAL' | 'REFERENCE_NC' | 'MANUAL_LINKS' | 'OTHER' {
  const lower = heading.toLowerCase();
  if (lower.includes('quy tắc giấy phép') || lower.includes('license')) return 'RULES';
  if (heading.includes('✅') || lower.includes('dùng được') || lower.includes('bán hàng')) return 'COMMERCIAL';
  if (heading.includes('❌') || lower.includes('chỉ tham khảo') || /\bnc\b/.test(lower)) return 'REFERENCE_NC';
  if (heading.includes('🔗') || lower.includes('tự mở')) return 'MANUAL_LINKS';
  return 'OTHER';
}

/**
 * Pure parser for `docs/marketing/trend-models-*.md`.
 * Keeps license verdicts consistent with `evaluateLicenseSafety` (ADR-0062).
 */
export function parseTrendShortlistMarkdown(slug: string, markdown: string): TrendShortlistDoc {
  const lines = markdown.split(/\r?\n/);
  let title = slug;
  const noteLines: string[] = [];
  const licenseRules: TrendLicenseRule[] = [];
  const commercialModels: TrendShortlistItem[] = [];
  const referenceNcModels: TrendShortlistItem[] = [];
  const manualLinks: TrendManualLink[] = [];

  let currentSection: ReturnType<typeof classifySectionHeading> = 'OTHER';
  let tableHeaderSeen = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      tableHeaderSeen = false;
      continue;
    }

    if (line.startsWith('# ') && title === slug) {
      title = stripMarkdownFormatting(line.slice(2));
      continue;
    }

    if (line.startsWith('## ')) {
      currentSection = classifySectionHeading(line.slice(3));
      tableHeaderSeen = false;
      continue;
    }

    if (currentSection === 'OTHER' && line.startsWith('>')) {
      const cleaned = stripMarkdownFormatting(line.replace(/^>\s*/, ''));
      if (cleaned) noteLines.push(cleaned);
      continue;
    }

    if (currentSection === 'RULES') {
      const cells = splitMarkdownTableRow(line);
      if (!cells) continue;
      if (!tableHeaderSeen) {
        tableHeaderSeen = true;
        continue;
      }
      const label = stripMarkdownFormatting(cells[0] ?? '');
      const summary = stripMarkdownFormatting(cells[1] ?? '');
      if (label && summary) {
        licenseRules.push({
          label,
          summary,
          commercialAllowed: summary.includes('✅') || (!summary.includes('❌') && /được/i.test(summary)),
        });
      }
      continue;
    }

    if (currentSection === 'COMMERCIAL' || currentSection === 'REFERENCE_NC') {
      const cells = splitMarkdownTableRow(line);
      if (!cells) continue;
      if (!tableHeaderSeen) {
        tableHeaderSeen = true;
        continue;
      }

      // Commercial table has 4 cols: Nhóm | Mẫu | Giấy phép | Link
      // NC table has 3 cols: Mẫu | Giấy phép | Link (or 4 cols if Nhóm is added later)
      const hasGroupCol = cells.length >= 4;
      const group = hasGroupCol
        ? stripMarkdownFormatting(cells[0] ?? 'Khác')
        : currentSection === 'REFERENCE_NC'
          ? 'Tham khảo NC'
          : 'Khác';
      const modelCell = hasGroupCol ? (cells[1] ?? '') : (cells[0] ?? '');
      const licenseCell = hasGroupCol ? (cells[2] ?? '') : (cells[1] ?? '');
      const linkCell = hasGroupCol ? (cells[3] ?? '') : (cells[2] ?? '');

      const sourceUrl = extractUrl(linkCell);
      if (!sourceUrl) continue;

      const { title: modelTitle, author, remixHint } = parseModelCell(modelCell);
      const license = stripMarkdownFormatting(licenseCell);
      // Force non-commercial safety if placed inside the NC reference section even if label is abbreviated.
      const licenseSafety = evaluateLicenseSafety(
        license,
        currentSection === 'REFERENCE_NC' ? 'non-commercial' : undefined,
      );

      const item: TrendShortlistItem = {
        id: `${slug}-${currentSection.toLowerCase()}-${(currentSection === 'COMMERCIAL' ? commercialModels.length : referenceNcModels.length) + 1}`,
        group: group || 'Khác',
        title: modelTitle,
        author,
        remixHint,
        license,
        sourceUrl,
        platform: detectPlatformPure(sourceUrl),
        section: currentSection,
        licenseSafety,
      };

      if (currentSection === 'COMMERCIAL') {
        commercialModels.push(item);
      } else {
        referenceNcModels.push(item);
      }
      continue;
    }

    if (currentSection === 'MANUAL_LINKS' && line.startsWith('- ')) {
      const url = extractUrl(line);
      if (!url) continue;
      const labelPart = line.slice(2).replace(url, '').replace(/[:\s]+$/, '').trim();
      const label = stripMarkdownFormatting(labelPart) || url;
      manualLinks.push({
        id: `${slug}-link-${manualLinks.length + 1}`,
        label,
        url,
        platform: detectPlatformPure(url),
      });
    }
  }

  const groupSet = new Set<string>();
  for (const item of commercialModels) {
    if (item.group) groupSet.add(item.group);
  }

  return {
    slug,
    title,
    updatedNote: noteLines.length > 0 ? noteLines.join(' ') : null,
    licenseRules,
    commercialModels,
    referenceNcModels,
    manualLinks,
    groups: Array.from(groupSet),
  };
}

const SHORTLIST_FILE_RE = /^trend-models-.+\.md$/;

/**
 * Loads all `docs/marketing/trend-models-*.md` shortlists, newest filename first.
 * Safe when the directory is missing (returns empty array).
 */
export function loadTrendShortlists(
  marketingDir = path.join(process.cwd(), 'docs', 'marketing'),
): TrendShortlistDoc[] {
  if (!existsSync(marketingDir)) return [];

  const files = readdirSync(marketingDir)
    .filter((name) => SHORTLIST_FILE_RE.test(name))
    .sort((a, b) => b.localeCompare(a));

  const docs: TrendShortlistDoc[] = [];
  for (const file of files) {
    try {
      const content = readFileSync(path.join(marketingDir, file), 'utf8');
      const slug = file.replace(/\.md$/i, '');
      docs.push(parseTrendShortlistMarkdown(slug, content));
    } catch {
      // Skip unreadable file instead of failing the whole Trend Hunter page.
    }
  }
  return docs;
}
