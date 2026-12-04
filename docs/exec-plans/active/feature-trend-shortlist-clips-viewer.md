# Exec Plan: Khu Vực Xem Sản Phẩm & Clip Xu Hướng (`/basaadmin/trend-hunter`)

- **Branch:** `feat/trend-shortlist-clips-viewer` (tách từ `dev`)
- **Ngày tạo:** 2026-12-04
- **Phạm vi:** Tích hợp 2 tab mới (**Mẫu Xu Hướng** từ `docs/marketing/trend-models-*.md` và **Kho Clip Xu Hướng** Hybrid Local SSD + Supabase Storage từ `projects/video/`) vào `/basaadmin/trend-hunter`.

## Checklist
- [x] Migration idempotent tạo private bucket `marketing-videos` (`50 MB/file`, `video/mp4` + preview images)
- [x] Loại trừ `/projects/video` và `/media` trong `.vercelignore` & `next.config.mjs` (`outputFileTracingExcludes`), kèm `outputFileTracingIncludes` cho `docs/marketing/**` và CSP `media-src 'self' https://*.supabase.co blob:`
- [x] Parser thuần `src/lib/trend/trend-shortlist-parser.ts` tích hợp `evaluateLicenseSafety()` (ADR-0062)
- [x] Parser & manifest clip `src/lib/trend/trend-clips.ts` + service Hybrid `src/services/trend-media.service.ts`
- [x] CLI sync `scripts/sync-trend-clips.mjs` (`npm run trend:sync-clips`) + sinh `docs/marketing/trend-clips.json` (11 clip)
- [x] API routes bảo vệ bởi `requireAdmin()`: `/api/admin/trend-hunter/clips`, `/clips/media` (HTTP 206 Range streaming, chống path-traversal), `/clips/sync`
- [x] UI 2 tab mới trong `/basaadmin/trend-hunter` (`trend-shortlist-tab.tsx`, `trend-clips-tab.tsx`, `trend-clip-modal.tsx`)
- [x] Layer 1 checks (`npm run lint`, `npm run typecheck`, `npm run check:arch`, 39/39 targeted unit tests)
- [x] Production build (`NEXT_DIST_DIR=.next-verify npm run build` xanh, 82/82 static pages)
- [x] Cập nhật `PROGRESS.md` & commit atomic trên nhánh feature
