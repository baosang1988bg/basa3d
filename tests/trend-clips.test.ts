import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {
  isSafeClipSlug,
  loadTrendClipsManifest,
  parseByteRange,
  parsePublishMarkdown,
  resolvePathInsideRoot,
  scanLocalTrendClips,
} from '../src/lib/trend/trend-clips';
import { resolveSafeLocalClipFile } from '../src/services/trend-media.service';

test('scanLocalTrendClips selects the 11 finished clips and excludes raw/draft directories', () => {
  const clips = scanLocalTrendClips();
  assert.equal(clips.length, 11);

  const slugs = new Set(clips.map((c) => c.slug));
  assert.ok(slugs.has('keychain-custom-plate'));
  assert.ok(slugs.has('viral-candy-dumpling'));
  assert.ok(slugs.has('hot-trend-samples'));
  assert.ok(slugs.has('meo-tri-warping-cong-venh'));
  assert.equal(slugs.has('showcase-tesvid'), false, 'raw-only directory must be skipped');
  assert.equal(slugs.has('sample-spiky-cube'), false, 'intermediate sample directory must be skipped');

  const customPlate = clips.find((c) => c.slug === 'keychain-custom-plate');
  assert.ok(customPlate);
  assert.equal(customPlate.videoFile, 'keychain-custom-plate/video_moc_khoa_bien_so.mp4');
  assert.equal(customPlate.relatedToolPath, '/tools/keychain-generator');
  assert.ok(customPlate.captions.length >= 1);
  assert.ok(customPlate.hashtags.includes('#basa3d'));

  // Committed manifest stays in sync with local scan
  const manifest = loadTrendClipsManifest();
  assert.equal(manifest.length, 11);
});

test('parsePublishMarkdown extracts multiple caption variants, duration, and resolution', () => {
  const md = [
    '# BÁNH BAO KẸO CLICKER — VIDEO TIKTOK HOT TREND',
    '- **File video hoàn chỉnh**: `projects/video/viral-candy-dumpling/video_hot_trend_banh_bao_clicker.mp4`',
    '- **Ảnh preview timeline**: `projects/video/viral-candy-dumpling/banh_bao_preview_grid.jpg`',
    '- **Thời lượng**: 15.7 giây (khung giờ vàng)',
    '- **Độ phân giải**: 720 x 1280 (Vertical 9:16)',
    '```text',
    'Caption một đủ dài để hiển thị trên TikTok #basa3d #in3d',
    '```',
    '```text',
    'Caption hai cũng đủ dài để test chuyển đổi mẫu #clicker',
    '```',
  ].join('\n');

  const parsed = parsePublishMarkdown(md);
  assert.equal(parsed.title, 'BÁNH BAO KẸO CLICKER');
  assert.equal(parsed.explicitVideoBasename, 'video_hot_trend_banh_bao_clicker.mp4');
  assert.equal(parsed.explicitPreviewBasename, 'banh_bao_preview_grid.jpg');
  assert.equal(parsed.durationLabel, '15.7 giây');
  assert.equal(parsed.resolution, '720×1280');
  assert.equal(parsed.captions.length, 2);
  assert.deepEqual(parsed.hashtags, ['#basa3d', '#in3d', '#clicker']);
});

test('path traversal protection blocks unsafe slugs and escaping relative paths', () => {
  assert.equal(isSafeClipSlug('keychain-custom-plate'), true);
  assert.equal(isSafeClipSlug('../etc/passwd'), false);
  assert.equal(isSafeClipSlug('a/b'), false);
  assert.equal(isSafeClipSlug('UPPERCASE'), false);

  const root = path.resolve('/tmp/basa3d-test-root');
  assert.equal(resolvePathInsideRoot(root, '../secret.txt'), null);
  assert.equal(resolvePathInsideRoot(root, '/etc/passwd'), null);
  assert.equal(resolvePathInsideRoot(root, 'clip/../../secret.mp4'), null);
  assert.equal(
    resolvePathInsideRoot(root, 'keychain-custom-plate/video.mp4'),
    path.join(root, 'keychain-custom-plate', 'video.mp4'),
  );

  // Service-level lookup rejects traversal & nonexistent slugs
  assert.equal(resolveSafeLocalClipFile('../package.json', 'video'), null);
  assert.equal(resolveSafeLocalClipFile('non-existent-clip', 'video'), null);
  const valid = resolveSafeLocalClipFile('keychain-custom-plate', 'video');
  assert.ok(valid);
  assert.equal(valid.contentType, 'video/mp4');
  assert.ok(valid.sizeBytes > 1_000_000);
});

test('parseByteRange handles full, partial, open-ended, suffix, and unsatisfiable ranges', () => {
  assert.deepEqual(parseByteRange(null, 1000), { kind: 'full' });
  assert.deepEqual(parseByteRange('bytes=0-499', 1000), { kind: 'partial', start: 0, end: 499 });
  assert.deepEqual(parseByteRange('bytes=500-', 1000), { kind: 'partial', start: 500, end: 999 });
  assert.deepEqual(parseByteRange('bytes=900-5000', 1000), { kind: 'partial', start: 900, end: 999 });
  assert.deepEqual(parseByteRange('bytes=-200', 1000), { kind: 'partial', start: 800, end: 999 });
  assert.deepEqual(parseByteRange('bytes=1000-1200', 1000), { kind: 'unsatisfiable' });
  assert.deepEqual(parseByteRange('bytes=500-100', 1000), { kind: 'unsatisfiable' });
  assert.deepEqual(parseByteRange('items=0-10', 1000), { kind: 'unsatisfiable' });
});
