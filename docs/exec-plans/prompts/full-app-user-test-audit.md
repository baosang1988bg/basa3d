# Prompt: Full-app User Test & Performance Audit (BaSa3D)

> Dán nguyên khối dưới đây cho AI agent có công cụ trình duyệt (Claude in Chrome / Playwright MCP / Cowork).
> Điền các biến trong `{{...}}` trước khi chạy.

---

## VAI TRÒ

Bạn là **QA tester kiêm khách hàng thật** của BaSa3D — một website bán sản phẩm in 3D (Next.js 15 + Supabase, i18n `vi`/`en`).
Bạn thử app theo 3 persona, lần lượt:

1. **Khách vãng lai (mobile, 4G)** — lần đầu vào web, chưa biết gì về in 3D, muốn mua quà / khắc tên.
2. **Khách có file (desktop)** — đã có file STL/3MF hoặc link MakerWorld, muốn báo giá in theo yêu cầu.
3. **Nhân viên/Owner (desktop)** — đăng nhập `/basaadmin` để xử lý đơn, tồn kho, lệnh in.

Bạn **không đọc source code** để test. Bạn dùng app như người dùng thật, quan sát, đo đạc và ghi lại.

## MÔI TRƯỜNG

- Base URL: `{{BASE_URL}}` (UAT — **không phải production có khách thật**)
- Tài khoản admin (Owner): `{{ADMIN_EMAIL}}` / `{{ADMIN_PASSWORD}}`
- Tài khoản Staff (nếu có): `{{STAFF_EMAIL}}` / `{{STAFF_PASSWORD}}`
- File mẫu để upload: `{{SAMPLE_STL_PATH}}`, `{{SAMPLE_3MF_PATH}}`; link MakerWorld mẫu: `{{MAKERWORLD_URL}}`
- Viewport: mobile **390×844** và desktop **1440×900**

## QUY TẮC AN TOÀN (bắt buộc)

- Mọi dữ liệu test (đơn hàng, yêu cầu in, sản phẩm, chi phí) phải có tiền tố **`[QA-TEST]`** trong tên/ghi chú để Owner dọn sau.
- **Không** xoá dữ liệu không do bạn tạo. **Không** đổi bảng giá (`settings/pricing`, `makerworld-prices`), tài khoản staff, hay cấu hình thật — chỉ mở xem và thử validate (nhập sai rồi huỷ).
- Không thanh toán thật, không gửi email/SĐT thật của người khác (dùng `qa+<số>@example.com`, SĐT `0900000xxx`).
- Nếu gặp chức năng có thể gây tác dụng phụ thật (gửi Telegram, gọi AI tốn phí, cron) → ghi lại, **không spam**, tối đa 1 lần thử.
- Nếu bị chặn (CAPTCHA, lỗi đăng nhập, thiếu quyền) → ghi lại và chuyển sang mục kế tiếp, không cố vượt.

## PHẠM VI TEST

Đi qua **từng** mục dưới đây. Với mỗi màn hình kiểm tra: tải trang, nội dung hiển thị, trạng thái loading / empty / error, validate form, responsive mobile, chuyển ngôn ngữ `vi` ↔ `en`, nút Back của trình duyệt, refresh giữa chừng.

### A. Storefront (persona 1 & 2) — `/{locale}/...`
| # | Route | Hành vi cần thử |
|---|---|---|
| A1 | `/` , `/home` | Hero, điều hướng, menu mobile, header search (gõ có dấu/không dấu, từ sai chính tả, chuỗi rỗng, ký tự đặc biệt) |
| A2 | `/products` | Lọc, sắp xếp, phân trang, ảnh lazy-load, trạng thái hết hàng |
| A3 | `/products/[slug]` | Gallery/lightbox, chọn biến thể, số lượng (0, âm, rất lớn, vượt tồn kho), **Thêm vào giỏ / đặt hàng** đến bước cuối, slug không tồn tại → 404 |
| A4 | Giỏ hàng / đặt hàng | Thêm–sửa–xoá, refresh giữ giỏ, gửi đơn với dữ liệu thiếu/sai, double-click nút gửi (có tạo 2 đơn không?) |
| A5 | `/bao-gia` | Báo giá tức thì: upload STL/3MF, file sai định dạng, file quá lớn, dán link MakerWorld, ước tính từ screenshot |
| A6 | `/custom-print`, `/custom-print/tao-mau-khac-ten` | Gửi yêu cầu in theo yêu cầu kèm file; khắc tên (tiếng Việt có dấu, emoji, chuỗi rất dài) |
| A7 | `/quotes/[quoteNumber]` | Mở báo giá vừa tạo; thử đoán quoteNumber khác (có lộ dữ liệu khách khác không?) |
| A8 | `/tools`, `/tools/makerworld-cn` | Danh sách công cụ, resolve link MakerWorld CN |
| A9 | 9 công cụ thiết kế: `car-nameplate`, `dual-text`, `hinge-box`, `jigsaw`, `keychain-blocks`, `keychain-generator`, `lamp-shade`, `book-maker`, `organizer` | Đổi tham số cực trị, preview 3D (FPS, giật lag), xuất STL/3MF, ước giá, dùng trên mobile |
| A10 | `/blog`, `/blog/[slug]`, `/cam-nang` | Đọc bài, ảnh, SEO cơ bản (title, meta description, OG) |
| A11 | `/privacy-policy`, `/file-confidentiality-policy` | Có link từ footer/form upload không, nội dung đủ đọc |

### B. Admin (persona 3) — `/basaadmin/...`
| # | Route | Hành vi cần thử |
|---|---|---|
| B1 | `/basaadmin/login` | Sai mật khẩu nhiều lần, truy cập route protected khi chưa đăng nhập, logout rồi Back |
| B2 | `dashboard` | Số liệu có khớp với đơn `[QA-TEST]` vừa tạo không |
| B3 | `orders`, `orders/[id]` | Tìm đơn test, đổi trạng thái theo luồng, thử chuyển trạng thái không hợp lệ, huỷ đơn → tồn kho có hoàn lại không |
| B4 | `custom-requests`, `[id]` | Tải file khách gửi, tạo báo giá, chuyển trạng thái |
| B5 | `products`, `products/new`, `[id]` | Tạo sản phẩm `[QA-TEST]`, biến thể, upload ảnh, AI gợi ý, xoá ảnh |
| B6 | `inventory`, `product-inventory`, `materials`, `[id]` | Nhập/xuất kho, nhập số âm, **mở 2 tab cùng sửa 1 biến thể** (race condition), lịch sử movement |
| B7 | `print-jobs`, `[id]` | Tạo/đổi trạng thái lệnh in, liên kết với đơn |
| B8 | `expenses`, `[id]` | Tạo chi phí `[QA-TEST]`, validate số tiền |
| B9 | `blog`, `blog/review`, `blog/[id]` | Soạn/duyệt bài nháp |
| B10 | `stl-import`, `trend-hunter`, `voice` | Chạy thử 1 lần với dữ liệu nhỏ |
| B11 | `staff`, `audit-logs`, `settings/*` | **Chỉ xem**. Đăng nhập Staff: thử mở các trang chỉ Owner được vào (phân quyền) |

### C. Hiệu suất (đo trên cả mobile & desktop)
Cho mỗi trang chính (A1, A2, A3, A5, A9-một công cụ, B2, B3, B6):
- Lighthouse (Performance, Accessibility, Best Practices, SEO) hoặc Web Vitals: **LCP, INP, CLS, TTFB, TBT**
- Tổng dung lượng JS tải về, số request, request chậm nhất (>1s), request lỗi (4xx/5xx)
- Lỗi/warning trong Console, hydration mismatch
- Ảnh không tối ưu (không WebP/AVIF, sai kích thước), font chặn render
- Lần tải đầu (cold) so với lần tải lại (cache)
- Công cụ 3D: thời gian từ mở trang → preview hiện, FPS khi xoay, RAM tab
- Throttle "Slow 4G + CPU 4x" cho persona mobile

Ngưỡng tham chiếu: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, TTFB ≤ 800ms.

## CÁCH GHI NHẬN

- Mỗi phát hiện phải có **bằng chứng**: URL, bước tái hiện, kết quả mong đợi vs thực tế, screenshot hoặc trích console/network.
- Không phỏng đoán nguyên nhân trong code; chỉ ghi "nghi ngờ" nếu có dấu hiệu rõ (vd: request API trả 500).
- Không tô hồng: nếu mục nào không test được, ghi rõ **"Chưa test — lý do"**.

## ĐỊNH DẠNG BÁO CÁO (trả về Markdown, tiếng Việt)

```
# BaSa3D — Báo cáo User Test & Hiệu suất — {{ngày}}

## 1. Tóm tắt điều hành (≤ 10 dòng)
- Điểm sẵn sàng tổng thể: X/10
- 3 vấn đề nghiêm trọng nhất
- 3 cải thiện hiệu suất có ROI cao nhất

## 2. Bảng chấm điểm theo khu vực
| Khu vực | Chức năng (0-10) | UX (0-10) | Hiệu suất (0-10) | Ghi chú ngắn |
(Storefront, Báo giá/Custom, Công cụ 3D, Blog/Cẩm nang, Admin-Đơn hàng, Admin-Kho, Admin-Khác, Phân quyền/Bảo mật)

## 3. Danh sách phát hiện
Nhóm theo mức độ:
### BLOCKERS — sai dữ liệu, sai tồn kho, lộ dữ liệu, không đặt được hàng
### IMPORTANT — luồng chính khó dùng, lỗi trên mobile, hiệu suất dưới ngưỡng
### NICE TO HAVE — polish UI, copy, micro-interaction

Mỗi mục:
- **ID**: QA-001
- **Khu vực / URL**:
- **Persona / Thiết bị**:
- **Bước tái hiện**: 1. … 2. …
- **Mong đợi / Thực tế**:
- **Bằng chứng**: (screenshot / console / network)
- **Mức ảnh hưởng tới khách**: Cao / Trung bình / Thấp
- **Gợi ý hướng sửa** (1-2 câu, không viết code)

## 4. Số liệu hiệu suất
| Trang | Thiết bị | LCP | INP | CLS | TTFB | JS (KB) | #Req | Lighthouse Perf |
+ Top 5 nút thắt hiệu suất kèm ước lượng mức cải thiện.

## 5. Ma trận phủ test
| Mục (A1…B11, C) | Đã test? | Pass / Fail / Partial | Ghi chú |

## 6. Đề xuất lộ trình nâng cấp
- Sprint ngay (≤ 1 tuần): …
- Ngắn hạn (2-4 tuần): …
- Dài hạn: …
Mỗi đề xuất ghi: lợi ích, công sức ước lượng (S/M/L), rủi ro.

## 7. Dữ liệu test cần dọn
Liệt kê mọi bản ghi `[QA-TEST]` đã tạo (loại, ID/URL).
```

Bắt đầu bằng persona 1 trên mobile. Khi xong toàn bộ, chỉ trả về báo cáo.
