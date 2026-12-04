# Exec Plan: Khu Vực Xem Sản Phẩm & Clip Xu Hướng (`/basaadmin/trend-hunter`)

- **Branch:** `feat/trend-shortlist-clips-viewer` (tách từ `dev`, đã merge local vào `dev`)
- **Ngày tạo:** 2026-12-04
- **Phạm vi:** Tích hợp 2 tab mới (**Mẫu Xu Hướng** từ `docs/marketing/trend-models-*.md` và **Kho Clip Xu Hướng** Hybrid Local SSD + Supabase Storage từ `projects/video/`) vào `/basaadmin/trend-hunter`.

## Checklist
- [x] Migration idempotent tạo private bucket `marketing-videos` (`50 MB/file`, `video/mp4` + preview images) + probe trong `scripts/check-migrations.mjs`
- [x] Áp dụng migration `20261204000000_marketing_videos_bucket.sql` lên cả `basa3d_test` và UAT Supabase (`7/7` probes OK, `0` file lệch ledger)
- [x] Loại trừ `/projects/video` và `/media` trong `.vercelignore` & `next.config.mjs` (`outputFileTracingExcludes`), kèm `outputFileTracingIncludes` cho `docs/marketing/**` và CSP `media-src 'self' https://*.supabase.co blob:`
- [x] Parser thuần `src/lib/trend/trend-shortlist-parser.ts` tích hợp `evaluateLicenseSafety()` (ADR-0062)
- [x] Parser & manifest clip `src/lib/trend/trend-clips.ts`, `src/lib/trend/trend-media-response.ts` + service Hybrid `src/services/trend-media.service.ts`
- [x] CLI sync `scripts/sync-trend-clips.mjs` (`npm run trend:sync-clips`) + sinh `docs/marketing/trend-clips.json` + **đã đồng bộ 11/11 clip (107.3 MB) lên Supabase Storage** (xác minh idempotent + Signed URL HTTP `206` trả đúng header MP4 `ftyp`)
- [x] API routes bảo vệ bởi `requireAdmin()`: `/api/admin/trend-hunter/clips`, `/clips/media` (HTTP `206`/`416`/`attachment`, chống path-traversal), `/clips/sync`
- [x] UI 2 tab mới trong `/basaadmin/trend-hunter` (`trend-shortlist-tab.tsx`, `trend-clips-tab.tsx`, `trend-clip-modal.tsx`) + sửa triệt để lỗi tràn ngang mobile 390px (`0px` overflow) + sắp 5 tab 1 hàng thoáng trên desktop
- [x] Viết test đầy đủ: `tests/trend-shortlist-parser.test.ts`, `tests/trend-clips.test.ts`, `tests/security-headers.test.ts`, `tests/phase-3-route-auth.test.ts`, `e2e/trend-shortlist-clips.spec.ts`
- [x] Layer 1 & 2 checks (`npm run lint`, `npm run typecheck`, `npm run check:arch`, **46/46** unit & DB tests)
- [x] Live Playwright visual & functional audit (desktop 1280px & mobile 390px, video 1080×1920 `readyState=3`, NC lock 12/12, Copy Caption, `0` lỗi console/network)
- [x] Production build (`NEXT_DIST_DIR=.next-verify npm run build` xanh, `82/82` static pages)
- [x] Cập nhật `docs/operations/trend-radar-owner-guide.md` (§12), `PROGRESS.md` & merge local vào `dev`
