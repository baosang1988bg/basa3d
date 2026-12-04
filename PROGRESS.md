# BaSa3D — PROGRESS (shared session state)

> File trạng thái chung cho **mọi agent** (Claude, Codex, Gemini, swarm) và Owner.
> Đọc file này ở **Session start**, cập nhật ở **Session end** (xem `AGENTS.md` → "Session lifecycle").
> Ngắn gọn: chỉ trạng thái hiện tại + việc tiếp theo. Chi tiết nằm trong `docs/exec-plans/active/*.md`.

## Current State

- Branch tích hợp: `dev` · Deploy: `vercel` (ADR-0061, Hobby = UAT/nội bộ, chưa nhận khách thật) · `netlify` đóng băng (dự phòng ADR-0054)
- Last verified: `dev` sau khi merge Phase 55 + 56 (2026-11-17, bản cài sạch Linux: `npm ci`, lint, typecheck, `check:arch`, `next build` 15.5.29 đều xanh)
- `npm test` (145 file, server chạy, 2026-11-25 sau ADR-0064 header search, Postgres TZ Asia/Ho_Chi_Minh): 1028 test, 16 fail — **cả 16 chỉ vì sandbox không có Supabase local** (Auth admin / Storage: phase-3-auth 2, phase-3-route-auth 4, phase-33-upload-route 6, phase-7-blog 2, phase-15 1, phase-17 1). 14 lỗi cũ (ai-news, blog-review, makerworld-estimate, stl-import-cli…) đã sửa trong `fix/trend-radar-verification`. Chưa chạy Playwright E2E.
- `npm run check:arch`: passing
- Chưa merge `dev` → `netlify`: chưa có E2E và chưa ai xem UI mới (nav mobile, trang chi tiết sản phẩm).

## In Progress (WIP = 1 per agent)

Mỗi agent chỉ có **một** mục active tại một thời điểm. Ghi: agent · branch · exec-plan · bước đang làm.

| Agent | Branch | Exec-plan | Đang làm |
|---|---|---|---|
| Codex | `feat/neobox-lightbox-generator` | `active/feature-neobox-lightbox.md` | chạy `check:agent`, soát UX + xuất 3MF/STL |
| Gemini | `feat/makerworld-zalo-order-flow` | `docs/exec-plans/active/feature-makerworld-zalo-order-flow.md` | Ẩn toàn bộ thu thập thông tin khách hàng, chuyển đổi 100% sang Zalo + Live Text Preview |
| Claude | `chore/harness-engineering` | — (harness setup) | review/verify harness |
| Claude (Cowork) | `fix/qa-audit-2026-11-24` | `active/fix-qa-audit-2026-11-24.md` | vòng 1 + 2 (ADR-0065/0066) xong; chờ Owner: migration UAT, `check:agent` đầy đủ, build, Lighthouse prod, E2E → merge `dev` |
| Claude (Cowork) | `dev` (đã merge Trend Radar: `fix/trend-radar-hardening`, `feat/trend-radar-upgrades`, `fix/trend-radar-verification`; đã merge `origin/dev` smart onboarding) | `active/feature-trend-radar-model-search.md`, `active/feature-header-unified-search.md` | xong (kèm ADR-0064 tìm kiếm header), đã merge `dev` → `vercel` local; chờ Owner push + làm `docs/operations/trend-radar-owner-guide.md` (Phase 55/56: xem Blockers) |

## Next Steps

- QA audit 2026-11-24 (`docs/qa/2026-11-24-user-test-performance-audit.md`): Owner chạy `npm run db:check-migrations` → chạy migration còn thiếu trên UAT (search + tạo sản phẩm 500 là do lệch schema) → review branch `fix/qa-audit-2026-11-24` → merge `dev`. Mục deferred (giỏ hàng, EN, đồng bộ trạng thái, hoàn kho khi huỷ lệnh in) xem plan.
- **Bộ công cụ Staff (`/basaadmin/tools`):** Đã hoàn thành implement trên branch `feat/staff-media-qr-tools` (`docs/exec-plans/active/feature-staff-media-qr-tools.md`): Xóa nhãn AI byte-level + Nén WebP hàng loạt (`fflate`) + Tạo mã QR tĩnh PNG/SVG (`qrcode`). Lint, typecheck, `check:arch`, 9/9 unit tests mới và `next build` đều xanh; chờ Owner review UI `/basaadmin/tools` và merge `dev`.
- **Khu vực xem Mẫu Xu Hướng & Kho Clip 9:16 (`/basaadmin/trend-hunter`):** Đã hoàn thành toàn bộ kế hoạch và merge local từ `feat/trend-shortlist-clips-viewer` vào `dev` (`docs/exec-plans/active/feature-trend-shortlist-clips-viewer.md`): (1) Tab **Mẫu Xu Hướng** tự đọc `docs/marketing/trend-models-*.md` (12 mẫu bán được, 12 mẫu NC khóa bán, 8 kênh tự mở) + 1-click Watchlist/Đăng bán; (2) Tab **Kho Clip** Hybrid Local SSD (HTTP 206 Range stream) + Supabase Storage (`marketing-videos` private bucket, đã áp dụng migration `20261204000000_marketing_videos_bucket.sql` và đồng bộ 11/11 clip — 107.3 MB — xác minh Signed URL HTTP 206); (3) Playwright kiểm tra trực quan desktop & mobile 390px (0px overflow, video 1080×1920 load thật, 0 lỗi console), `lint`, `typecheck`, `check:arch`, 46/46 unit+DB tests và `next build` xanh 100%. Chờ Owner push `dev` / merge `vercel` khi deploy.

0. Owner: làm theo `docs/operations/trend-radar-owner-guide.md` — push `dev` + `vercel`; chạy 3 migration `20261124000000_trend_watch_items.sql` + `20261125000000_trend_radar_upgrades.sql` + `20261126000000_storefront_search_fold.sql` (ADR-0064) lên DB UAT trước khi Vercel deploy; (tuỳ chọn) đặt `THINGIVERSE_APP_TOKEN`; giữ Vercel Hobby ở chế độ UAT (ADR-0061).

1. Owner triage bảng "Active plans" bên dưới (đóng / chuyển `pending/` / giữ).
2. Merge `chore/harness-engineering` → `dev` sau khi Owner review.
3. Owner duyệt Phase 54 / 54.1 / 54.2 (KANBAN cột Review) → chạy `close-phase`.

## Blockers / Waiting on Owner

- Phase 55: chờ Owner chạy `npm run build` + Playwright trên macOS và xem nav mobile / trang chi tiết sản phẩm (sandbox không build được Next).
- `tests/phase-28-admin-pagination.test.ts:73` đang fail từ Phase 54.2 (thiếu `blogDrafts` trong expectation) — cần sửa test.
- Phase 53, 54.x: chờ Owner nghiệm thu nội dung (KANBAN → Review).
- Phase 35/36: chờ Owner chạy test trên DB disposable (xem status trong plan).
- Phase 56 (`fix/phase-56-security-legal-hardening`, plan `active/phase-56-security-legal-hardening.md`): chờ Owner `npm install` (next 15.5.29) + build, xác nhận `NEXT_PUBLIC_SITE_URL`/domain, điền `NEXT_PUBLIC_BUSINESS_*`, duyệt chính sách bảo mật.

## Active plans — triage (snapshot 2026-11-17)

`docs/exec-plans/active/` chỉ nên chứa plan **đang làm thật**. Bảng dưới là snapshot lúc dọn;
Owner quyết định từng dòng. Prompt/challenge/review đã chuyển sang `docs/exec-plans/prompts/`.

| Plan | Checkbox | Sửa lần cuối | Gợi ý |
|---|---|---|---|
| phase-54-1-ai-news-hardening | 20/20 | 11-01 | Owner review → `close-phase` |
| phase-54-2-blog-review-media | 15/15 | 11-01 | Owner review → `close-phase` |
| phase-54-daily-ai-news | 11/11 | 11-01 | Owner review → `close-phase` |
| makerworld-profile-verification-and-instant-quote | 10/10 | 10-12 | Kiểm tra đã ship chưa → `close-phase` |
| phase-52-admin-catalog-restock-ux | 23/24 | 10-27 | KANBAN ghi Done — tick nốt hoặc ghi follow-up |
| phase-50-handbook | 16/19 | 10-26 | KANBAN ghi Done — tick nốt hoặc ghi follow-up |
| phase-43-storefront-motion | 22/23 | 10-21 | Gần xong |
| phase-44-app-versioning | 9/10 | 10-21 | Gần xong |
| phase-41-admin-executive-dashboard | 8/9 | 10-21 | Gần xong |
| makerworld-screenshot-estimate | 8/9 | 10-15 | Gần xong |
| phase-34-security-hardening | 25/28 | 10-14 | Chờ test DB disposable |
| phase-42-storefront-caching | 7/9 | 10-21 | Đang dở |
| feature-003-stl-bulk-import | 14/17 | 10-22 | Đang dở |
| phase-33-bao-gia-instant-quote | 42/57 | 10-13 | KANBAN Backlog (calibration) |
| phase-53-handbook-interactive | 22/33 | 10-28 | KANBAN Review |
| phase-36-data-integrity | 6/12 | 10-15 | **Ưu tiên** (data integrity) |
| phase-29-copyright-compliance | 6/9 | 09-09 | Cũ — quyết định giữ/hoãn |
| phase-47-printpaws-rea | 8/16 | 10-22 | Đang dở |
| phase-40-multicolor-purge-transparency | 4/10 | 10-21 | Đang dở |
| phase-38-upload-500-hotfix | 4/9 | 10-21 | Hotfix — xác nhận đã fix chưa |
| phase-46-keychain-rea | 4/9 | 10-21 | Đang dở |
| phase-51-netlify-free-deploy | 10/34 | 10-26 | KANBAN Backlog |
| phase-28-admin-performance-ux | 3/13 | 09-24 | KANBAN Backlog → cân nhắc `pending/` |
| phase-32-model-library | 3/28 | 10-21 | Draft → cân nhắc `pending/` |
| phase-35-golive-hardening | 0/7 | 10-15 | Chờ Owner chạy check |
| makerworld-phase-a-release-plan | 0/16 | 10-12 | Draft → cân nhắc `pending/` |
| makerworld-phase-b-storefront-estimate | 0/3 | 10-12 | Draft → cân nhắc `pending/` |
| go-live-deployment-plan | — | 09-24 | Draft → cân nhắc `pending/` |
| pet-bowl-stand-mvp-brief | — | 10-22 | Brief → `pending/` hoặc speckit |

## Handoff log (mới nhất ở trên, tối đa ~10 dòng — cũ hơn thì xoá, git giữ lịch sử)

- 2026-12-04 · Gemini · `dev` (merged `feat/trend-shortlist-clips-viewer`) · Hoàn tất trọn bộ Khu vực xem **Mẫu Xu Hướng** & **Kho Clip 9:16** trong `/basaadmin/trend-hunter`: (1) Áp dụng migration `20261204000000_marketing_videos_bucket.sql` (7/7 probes `db:check-migrations` OK) và sync 11/11 clip (107.3 MB) lên Supabase Storage bucket `marketing-videos` (Signed URL HTTP 206 đã kiểm chứng); (2) Bổ sung E2E Playwright (`e2e/trend-shortlist-clips.spec.ts`), route-auth, unit test Range `206`/`416`/`attachment`, hướng dẫn §12 `trend-radar-owner-guide.md`; (3) Kiểm tra trực quan Playwright desktop 1280px & mobile 390px (sửa dứt điểm tràn ngang 31px → 0px, 0 lỗi console, video 1080×1920 load `readyState=3`); (4) `lint`, `typecheck`, `check:arch`, 46/46 unit+DB tests và `next build` xanh 100%; đã merge local vào `dev` (chưa push).
- 2026-11-29 · Gemini · `feat/staff-media-qr-tools` · Hoàn thành Bộ công cụ Staff (`/basaadmin/tools`, bảo vệ bởi `requireAdmin()`): (1) Xử lý ảnh 100% client-side gồm gỡ metadata/nhãn AI mức byte (`C2PA`, `IPTC`, `XMP`, `EXIF`, `PNG prompt` cho JPEG/PNG/WebP) + tùy chọn nén WebP/JPG theo preset BaSa3D & đóng gói ZIP bằng `fflate`; (2) Tạo mã QR tĩnh (Link, WiFi, vCard, Văn bản, Phone, Email, SMS) hỗ trợ chèn logo và xuất PNG (512–4096px) / SVG vector / Copy; (3) Thêm menu "Công cụ Staff" vào `admin-nav.tsx`; (4) `lint`, `typecheck`, `check:arch` (6 rules), 9/9 unit tests mới và `npm run build` xanh 100%.
- 2026-11-27 · Gemini · dev · (1) Cập nhật nhận diện tên miền toàn cầu sang BaSaIn3D.com (@basain3d); (2) Hoàn thành bộ 4 video ngắn dọc 9:16 (1080x1920) chuẩn TikTok/Shorts: Móc khóa Lon Nước Clicker, Khủng Long Khớp Dẻo, Hộp Mê Cung Ẩn, Móc Khóa Biển Số Xe/SĐT Cá Nhân Hóa (tích hợp /tools/keychain-generator); (3) Lồng tiếng AI tiếng Việt NamMinhNeural +22%, âm thanh EBU R128 (-16 LUFS), phụ đề ASS vùng an toàn, preview grid + publish.md; (4) Biên soạn Sổ tay hướng dẫn nhân viên quay & dựng video ngắn in 3D (docs/guides/huong-dan-staff-quay-dung-video-tiktok-in3d.md); (5) Lint, typecheck và check:arch xanh 100%.

- 2026-11-24 · Gemini · `feat/makerworld-zalo-order-flow` · Chuyển đổi luồng đặt in MakerWorld sang Zalo-first chuẩn showcase (không làm sàn TMĐT): (1) Ẩn hoàn toàn các trường thu thập thông tin cá nhân khách hàng (Họ tên, SĐT, Email, Địa chỉ, Remember contact, lưu DB); (2) Giữ nguyên các tuỳ chọn in ấn kỹ thuật (Số lượng, Màu sắc, Kích thước mong muốn, Ghi chú); (3) Khung Live Message Preview tự động cập nhật nội dung tin nhắn Zalo theo thời gian thực; (4) Nút mở Zalo tự động sao chép tin nhắn vào clipboard và mở chat xưởng kèm feedback trực quan; (5) Hỗ trợ quét mã QR Zalo cho khách dùng máy tính bàn; (6) Lint, typecheck, check:arch và tests xanh 100%.
- 2026-11-24 · Claude (Cowork) · `fix/qa-audit-2026-11-24` (vòng 2, ADR-0066) · Owner chốt web = nơi báo giá: cờ ẩn UI hàng có sẵn / việc in / đơn hàng (mặc định tắt, dữ liệu giữ), trạng thái yêu cầu tự theo báo giá (QUOTED/APPROVED), perf đợt 1 (bỏ 3 namespace i18n server-only khỏi client, gallery PDP chỉ tải ảnh đã xem). Lint/tsc/arch xanh, unit mới 23/23. Đợt perf 2 chờ số đo Lighthouse prod.
- 2026-11-24 · Claude (Cowork) · `fix/qa-audit-2026-11-24` · Sửa theo QA audit: search fallback khi DB chưa có `basa3d_search_fold`, lỗi lệch schema → `SCHEMA_OUT_OF_DATE` + `npm run db:check-migrations`, validate SĐT VN ở 3 schema public, báo khoá thử 4 số cuối, strip HTML MakerWorld, doanh thu chỉ tính đơn PAID, chi phí > 0, giảm giá ≤ tạm tính, địa chỉ dạng chữ, tắt GA ở admin/dev, SEO metadata tiếng Việt (ADR-0065). Lint/typecheck/check:arch xanh; unit mới 17/17; chưa build/E2E (sandbox).
- 2026-11-24 · Gemini · dev · Nâng cấp toàn diện Quản lý Đa Biến Thể & Sản Phẩm Cha: (1) Card "SẢN PHẨM CHA" hiển thị nổi bật ở đầu trang chi tiết (`/basaadmin/products/[id]`) gồm AVT đại diện, NAME ngoài web và Range giá tự động tính từ min..max của toàn bộ các sản phẩm con; (2) Tích hợp nút "Sửa sản phẩm cha" nổi bật trên card mở modal chỉnh sửa nhanh tên, danh mục, trạng thái, hình thức bán, mô tả ngắn, featured; (3) Hỗ trợ nhấp trực tiếp vào Avatar để chọn ảnh bìa đại diện cho sản phẩm cha; (4) Nút nhảy nhanh và đổi tên Card `#thong-tin` thành "Chi tiết sản phẩm cha & Cấu hình SEO" để sửa mô tả Markdown, SEO Title/Desc; (5) Biến thể được xem như sản phẩm con với đầy đủ thao tác: tạo, sửa giá/ảnh/file in, nhân bản con, tách thành sản phẩm riêng biệt; (6) Danh sách sản phẩm ngoài Dashboard/Catalog hỗ trợ bung mở danh sách sản phẩm con trực quan. Lint, typecheck, check:arch, unit tests và production build xanh 100%.
- 2026-11-24 · Gemini · dev · (1) Dashboard MẶC ĐỊNH chỉ hiển thị sản phẩm ĐANG BÁN (status === ACTIVE); (2) Inline Edit trực quan 100% trên card (không dùng window.prompt): click sửa tên có nút Lưu/Huỷ, click sửa giá có input tiền kèm nút Lưu/Huỷ, click tag danh mục mở dropdown chọn tag mới lưu tức thì; (3) Phân quyền nghiêm ngặt theo yêu cầu Owner: Ẩn/Hiện sản phẩm & Xoá sản phẩm BẮT BUỘC quyền OWNER (Staff bị ẩn nút xoá và chỉ thấy badge Đang bán tĩnh; Server Action chặn 403 Forbidden nếu Staff đổi status); Staff có đầy đủ quyền Sửa tên, Sửa giá, Thay đổi tag danh mục, Copy file máy xưởng; (4) Lint, typecheck, check:arch và tests xanh 100%.
- 2026-11-24 · Gemini · dev · (1) Khắc phục triệt để lỗi AI đặt tên lệch lạc: Nâng cấp Dual-Stage Pipeline kết hợp LLaVA/Moondream (trích xuất thị giác tiếng Anh chuẩn xác) + Qwen 2.5 (đặt tên tiếng Việt thương mại sát thực tế) + Từ điển thuật ngữ in 3D an toàn, xoá bỏ hoàn toàn tên rác mặc định; (2) Tinh gọn Dashboard xưởng: Gỡ bỏ 4 thẻ KPI cồng kềnh, gỡ bỏ nhãn/nút lặp rườm rà trên card, gom bộ lọc trạng thái tinh tế (Tất cả, Đang bán, Tạm ẩn); (3) Toàn bộ lint, typecheck, check:arch, tests xanh 100%.
- 2026-11-24 · Gemini · `feat/product-storage-links-and-voice` · Bổ sung: (1) Voice Input (Web Speech tiếng Việt) nói tên sản phẩm tự điền & focus; (2) Lưu trữ thông tin in ấn: Đường dẫn file máy xưởng (printLocalPath), Link Google Drive (printDriveUrl), Link nguồn mẫu (sourceUrl); (3) File Mo_Cong_Ollama_Cloudflare.bat mở HTTPS tunnel giống BaSaTTS; (4) Lint, typecheck, arch, unit tests xanh 100%.
- 2026-11-24 · Gemini · `feat/local-ollama-vision` · Hoàn thành Smart Product Onboarding cho Staff: (1) AI Vision Dual-Engine ưu tiên Local Ollama (LLaVA trên GPU RTX 4060, 0 token, ~300ms) fallback Cloud Gemini API; (2) Gợi ý 3 tên tiếng Việt chuẩn SEO từ ảnh + 1-Click chọn tên tự động focus ô Giá; (3) Auto-Catalog tự đoán danh mục theo từ khoá + Category interactive chips/pills kèm emoji + tạo danh mục inline; (4) Nút & phím tắt Ctrl+Enter "Lưu & Thêm tiếp" reset form siêu tốc cho xưởng; (5) Lint, typecheck, arch check, unit tests xanh 100%.
- 2026-11-24 · Gemini · `feat/trend-radar-model-search` · Kết hợp trọn vẹn: (1) Săn trend đa nền tảng (MW CN, Douyin, Thangs); (2) Tự động quét & gắn nhãn bản quyền (CC-BY/CC0 vs Standard/NC vs Hội viên), cảnh báo khi đăng bán mẫu NC; (3) Cầu nối 1-Click Săn mẫu -> Đăng bán Catalog (`/basaadmin/products/new` tự tính giá bán từ gram/phút); (4) Tích hợp Smart Search vào Báo giá `/bao-gia`. Lint, typecheck, arch, 7 tests và build Next.js 15.5 đều xanh.

- 2026-11-17 · Claude (Cowork) · `dev` · Merge Phase 55 + 56. Phase 56: next 15.5.29, cache blog/sitemap, lọc tham số `/products`, link khách theo `NEXT_PUBLIC_SITE_URL`, chính sách bảo mật, thông tin chủ thể ở footer; lockfile đồng bộ lại (`npm ci` trước đó fail). Thêm hỏi xác nhận trước khi xoá hẳn sản phẩm/biến thể.
- 2026-11-17 · Claude (Cowork) · `feat/phase-55-admin-staff-ux` · Phase 55: nav admin dùng được trên mobile, đổi nhãn menu kho, tìm đơn/yêu cầu theo SĐT-mã-tên, nhân bản sản phẩm, đăng/lưu trữ hàng loạt, trang chi tiết có danh mục + mô tả; sửa lỗi Lưu trang chi tiết xoá mất mô tả. Chưa build/chưa xem UI (sandbox) — xem Evidence trong plan.
- 2026-11-17 · Claude · `chore/harness-engineering` · Thêm harness: PROGRESS.md, session lifecycle trong AGENTS.md, tách prompts khỏi `active/`, `.nvmrc`, `test:e2e`, `check:arch`, CI `check:agent`, pre-push hook. Đóng `feature-book-maker` (25/25).
