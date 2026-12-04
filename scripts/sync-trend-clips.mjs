#!/usr/bin/env node
/**
 * BaSa3D Trend Clips Sync CLI
 *
 * Usage:
 *   npm run trend:sync-clips                  # Cập nhật manifest + upload clip mới lên Supabase Storage (`marketing-videos`)
 *   npm run trend:sync-clips -- --manifest-only  # Chỉ quét `projects/video/` và sinh `docs/marketing/trend-clips.json`
 *   npm run trend:sync-clips -- --dry-run     # Liệt kê các clip sẽ xử lý mà không ghi hay upload
 *   npm run trend:sync-clips -- --slug=keychain-custom-plate
 */
import process from 'node:process';
import console from 'node:console';
import nextEnv from '@next/env';
import { scanLocalTrendClips } from '../src/lib/trend/trend-clips';
import {
  MARKETING_VIDEOS_BUCKET,
  syncTrendClipsToCloud,
  writeTrendClipsManifest,
} from '../src/services/trend-media.service';

nextEnv.loadEnvConfig(process.cwd());

const args = process.argv.slice(2);
const manifestOnly = args.includes('--manifest-only');
const dryRun = args.includes('--dry-run');
const slugArg = args.find((a) => a.startsWith('--slug='))?.slice('--slug='.length);

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function main() {
  const localClips = scanLocalTrendClips();
  const totalBytes = localClips.reduce((sum, clip) => sum + clip.sizeBytes, 0);

  console.log(`Found ${localClips.length} finished clips in projects/video/ (${formatMb(totalBytes)} total):`);
  for (const clip of localClips) {
    console.log(`  - [${clip.category}] ${clip.slug}: ${clip.videoFile} (${formatMb(clip.sizeBytes)})`);
  }

  if (dryRun) {
    console.log('\nDry run complete — no files written or uploaded.');
    return;
  }

  const manifest = writeTrendClipsManifest();
  console.log(`\nUpdated docs/marketing/trend-clips.json (${manifest.clips.length} clips).`);

  if (manifestOnly) {
    return;
  }

  console.log(`\nSyncing to Supabase Storage bucket "${MARKETING_VIDEOS_BUCKET}"...`);
  const result = await syncTrendClipsToCloud({ slug: slugArg });
  console.log(`  Uploaded: ${result.uploaded.length}${result.uploaded.length ? ` (${result.uploaded.join(', ')})` : ''}`);
  console.log(`  Skipped (already up-to-date): ${result.skipped.length}`);
  if (result.failed.length > 0) {
    console.error('  Failed:');
    for (const item of result.failed) {
      console.error(`    - ${item.slug}: ${item.reason}`);
    }
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[trend:sync-clips] Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
