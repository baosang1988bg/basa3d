# Feature Plan: Bộ công cụ Staff (`/basaadmin/tools` — Xóa nhãn AI, Nén ảnh WebP & Tạo mã QR)

> **Status:** Implemented & Verified (Ready for Owner Review / Merge to `dev`)
> **Target Branch:** `feat/staff-media-qr-tools` (branch từ `dev`)
> **Owner / Author:** BaSa3D
> **Date:** 2026-11-29
> **Reference (REA Analysis):** `digiagent.vn/tool/remove-ai`, `/compress-image`, `/qr-code` (`ev_f629b8697c9fea71dad10bb6efb028d7441955af8366ea1d342b5479b6a92568`, `ev_6a7fb71379f3988891e6995259df3f245f6a534b57669e0138dff43258b9b740`)

---

## 1. Mục tiêu

Xây dựng trang công cụ nội bộ **100% client-side** cho Staff & Owner tại `/basaadmin/tools` (bảo vệ bởi `requireAdmin()`), giúp xử lý nhanh ảnh và tài nguyên vận hành xưởng in 3D mà **không tốn chi phí server / storage**:

1. **Xóa nhãn AI & Metadata ảnh:** Gỡ bỏ `C2PA / Content Credentials`, `IPTC DigitalSourceType`, `XMP`, `EXIF` (giữ hướng xoay ảnh), và prompt AI trong `PNG` trước khi staff đăng ảnh lên web hoặc Facebook/Instagram/Threads/TikTok.
2. **Nén ảnh & chuyển WebP hàng loạt:** Giảm dung lượng ảnh sản phẩm/blog/Zalo theo preset chuẩn của BaSa3D, hỗ trợ xuất lẻ hoặc tải về 1 file `.zip` (tận dụng `fflate` đã có sẵn trong `package.json`).
3. **Tạo mã QR tĩnh (PNG & SVG):** Tạo QR vĩnh viễn cho link `/bao-gia`, sản phẩm, WiFi xưởng, danh thiếp vCard để in tem/hộp hàng hoặc gửi khách.

> **Phạm vi loại trừ (để sau / không tự host):**
> - **Kiểm tra văn bản AI:** Không tự host model `Qwen2.5-0.5B` (tốn tài nguyên server).
> - **Rút gọn link + UTM (`/go/[slug]`):** Tách thành plan riêng nếu team có nhu cầu seeding đo lường theo từng group.
> - **Vòng quay may mắn 3D:** Tách riêng khi có chiến dịch livestream/minigame.

---

## 2. Kiến trúc & Nguyên tắc thiết kế

* **Zero-Backend / Zero-Storage:** Toàn bộ xử lý byte ảnh, Canvas nén ảnh, tạo QR và đóng gói ZIP (`fflate`) chạy ngay trong RAM trình duyệt. Không upload ảnh lên Supabase Storage, không tạo API route mới, không sửa database schema.
* **Bảo vệ quyền truy cập:** Route `/basaadmin/tools` nằm trong `src/app/basaadmin/(protected)/`, kế thừa `requireAdmin()` (`STAFF` và `OWNER` đều dùng được).
* **UI/UX nhất quán:** Dùng `shadcn/ui` + `@base-ui/react` + semantic color tokens sẵn có của BaSa3D, responsive trên cả desktop và mobile drawer.
* **Dependency tối thiểu (Rule 8 `AGENTS.md`):**
  * Đóng gói ZIP: dùng `fflate` (đã có sẵn trong `package.json`).
  * Xóa metadata ảnh (JPEG/PNG/WebP): tự viết module TypeScript thuần (~250–350 dòng) thao tác `Uint8Array` / `DataView` ở mức byte — không cần cài thêm thư viện ngoài, dễ viết unit test.
  * Tạo mã QR: cài thêm `qrcode` + `@types/qrcode` (nhẹ, chuẩn, hỗ trợ xuất cả `Canvas/PNG` và `SVG vector` trực tiếp trên browser).

---

## 3. Thiết kế chi tiết từng phần

### 3.1. Module xử lý byte-level Metadata (`src/lib/tools/image-metadata.ts`)
Đọc `ArrayBuffer` / `Uint8Array`, nhận diện định dạng qua magic bytes, liệt kê các nhãn AI/metadata tìm thấy để hiển thị cho staff, sau đó loại bỏ các khối metadata mà **không giải nén hay nén lại điểm ảnh**:

* **JPEG (`FF D8`):**
  * Quét từng segment `FF xx`.
  * Gỡ `APP1` (`FF E1`) chứa XMP (`http://ns.adobe.com/xap/1.0/`) hoặc EXIF (trừ trường hợp cần giữ Orientation — hoặc giữ lại tag Orientation `0x0112` tối giản / cảnh báo).
  * Gỡ `APP11` (`FF EB`) — nơi lưu **C2PA / JUMBF**.
  * Gỡ `APP13` (`FF ED`) — Photoshop IRB / **IPTC** (`DigitalSourceType`).
  * Giữ nguyên toàn bộ `SOF`, `DHT`, `DQT`, `SOS` và entropy-coded data.
* **PNG (`89 50 4E 47 0D 0A 1A 0A`):**
  * Quét từng chunk `[length][type][data][crc]`.
  * Gỡ `caBX` (**C2PA**).
  * Gỡ `eXIf` (EXIF).
  * Gỡ `tEXt`, `zTXt`, `iTXt` nếu keyword là `XML:com.adobe.xmp`, `parameters`, `prompt`, `workflow`, `Comment`, `Software`, `Description` (prompt của Stable Diffusion / ComfyUI / Automatic1111).
  * Giữ nguyên `IHDR`, `PLTE`, `IDAT`, `IEND`, `sRGB`, `gAMA`, `pHYs`.
* **WebP (`RIFF....WEBP`):**
  * Quét các RIFF chunks.
  * Gỡ `C2PA`, `EXIF`, `XMP ` (lưu ý padding byte chẵn theo chuẩn RIFF và cập nhật lại kích thước tổng `RIFF` ở bytes `4..7`).
  * Giữ nguyên `VP8 `, `VP8L`, `VP8X` (cập nhật lại flags EXIF/XMP trong `VP8X` nếu có), `ALPH`, `ANIM`, `ANMF`.
* **Định dạng khác (HEIC/AVIF/GIF):** Fallback vẽ lại qua `<canvas>` (tự động sạch metadata, hiển thị thông báo rõ cho staff).

### 3.2. Module nén ảnh trình duyệt (`src/lib/tools/image-compress.ts`)
* Sử dụng `createImageBitmap` / `HTMLImageElement` + `<canvas>` (`canvas.toBlob`).
* **Preset cho BaSa3D Staff:**
  * `Website BaSa3D`: WebP, Quality `80`, Max cạnh dài `2000px`.
  * `Facebook / Zalo`: JPG, Max cạnh dài `1920px`, tự động giảm quality (binary search) để dung lượng `< 1024 KB`.
  * `Email / Tài liệu`: WebP/JPG, Max cạnh dài `1280px`, mục tiêu `< 300 KB`.
  * `Tùy chỉnh`: Định dạng (`WebP` / `JPG` / `PNG`), Quality (`10–100`), Max cạnh dài (`Giữ nguyên`, `3840`, `2560`, `2000`, `1920`, `1600`, `1280`, `1080`, `800`, `512`), Dung lượng tối đa (`KB`).
* **Đóng gói ZIP:** Dùng `zipSync` từ `fflate` để tải toàn bộ ảnh đã xử lý trong 1 file `.zip`.

### 3.3. Module tạo mã QR tĩnh (`src/lib/tools/qr-generator.ts`)
* Hỗ trợ các loại payload chuẩn:
  * **Link URL** (kèm nút điền nhanh URL BaSa3D: Trang chủ, `/bao-gia`, `/products`).
  * **Văn bản thuần**.
  * **WiFi** (`WIFI:T:WPA;S:<ssid>;P:<pass>;H:<hidden>;;`).
  * **Danh thiếp vCard 3.0** (Họ tên, SĐT, Email, Công ty `BaSa3D`, Website).
  * **Email / Điện thoại / SMS**.
* Tùy chỉnh hiển thị: Màu mã, Màu nền (hoặc Nền trong suốt), Mức sửa lỗi (`L / M / Q / H`), Lề (`0–8`), Kích thước PNG (`512 / 1024 / 2048 / 4096 px`), Chèn logo (upload ảnh hoặc chọn nhanh logo BaSa3D; tự gợi ý bật mức `H 30%` khi có logo).
* Xuất file: **Tải PNG**, **Tải SVG (vector)**, **Sao chép ảnh vào Clipboard**.

### 3.4. Giao diện & Điều hướng Admin
* `src/app/basaadmin/(protected)/tools/page.tsx`: Server Component gọi `requireAdmin()`, render `StaffToolsClient`.
* `src/components/admin/tools/StaffToolsClient.tsx`: Tabs chuyển nhanh giữa:
  1. **Xử lý ảnh (Xóa nhãn AI & Nén)** — Có switch `"Nén ảnh luôn"`, kéo thả + chọn nhiều file + dán `Ctrl+V`, bảng xem trước metadata đã phát hiện & % giảm dung lượng.
  2. **Tạo mã QR** — Form bên trái, preview live + nút tải PNG/SVG/Copy bên phải.
* `src/components/admin/admin-nav.tsx`: Thêm `{ href: '/basaadmin/tools', label: 'Công cụ Staff', icon: Wrench }` vào nhóm `Hệ thống`.

---

## 4. Danh sách công việc (Tasks Checklist)

### Bước 1: Chuẩn bị & Branch
- [x] Tạo branch `feat/staff-media-qr-tools` từ `dev`.
- [x] Chạy `npm run check:agent` xác nhận baseline trước khi code.
- [x] Cài đặt `qrcode` và `@types/qrcode` (`npm install qrcode && npm install -D @types/qrcode`).

### Bước 2: Core Logic & Unit Tests
- [x] Viết `src/lib/tools/image-metadata.ts` (nhận diện & gỡ C2PA/IPTC/XMP/EXIF/PNG-prompt cho JPEG, PNG, WebP).
- [x] Viết `tests/staff-image-metadata.test.ts` test các case:
  - JPEG có `APP11` (C2PA), `APP13` (IPTC), `APP1` (XMP) → gỡ sạch, giữ nguyên header `FF D8` và `SOS/EOI`.
  - PNG có `caBX` (C2PA), `tEXt` (`parameters` / `prompt`) → gỡ sạch, giữ nguyên `IHDR`/`IDAT`/`IEND` và CRC hợp lệ.
  - WebP có `C2PA` / `EXIF` / `XMP ` chunk → gỡ sạch, cập nhật đúng kích thước RIFF và flags `VP8X`.
  - File ảnh bình thường không có nhãn AI → trả về danh sách rỗng, không làm hỏng ảnh.
- [x] Viết `src/lib/tools/image-compress.ts` (preset BaSa3D, binary search theo target KB, đóng gói ZIP bằng `fflate`).
- [x] Viết `src/lib/tools/qr-generator.ts` (format payload Link/WiFi/vCard/Email/Phone/SMS, render Canvas PNG + logo overlay + xuất SVG).
- [x] Viết unit test cho QR payload builder (`tests/staff-qr-payload.test.ts`).

### Bước 3: UI & Tích hợp `/basaadmin/tools`
- [x] Tạo `src/app/basaadmin/(protected)/tools/page.tsx`.
- [x] Tạo `src/components/admin/tools/ImageProcessorPanel.tsx` (hỗ trợ kéo thả, `Ctrl+V`, toggle "Nén ảnh luôn", preset, tải lẻ & tải ZIP).
- [x] Tạo `src/components/admin/tools/QrGeneratorPanel.tsx` (live preview, tùy chỉnh màu/lề/logo/size, tải PNG/SVG/Copy).
- [x] Tạo `src/components/admin/tools/StaffToolsClient.tsx` kết nối 2 tab.
- [x] Cập nhật `src/components/admin/admin-nav.tsx` thêm menu **Công cụ Staff**.

### Bước 4: Kiểm thử & Nghiệm thu (Definition of Done)
- [x] Chạy Layer 1: `npm run lint`, `npm run typecheck`, `npm run check:arch` (6 rules passed), `npx tsx --test tests/staff-image-metadata.test.ts tests/staff-qr-payload.test.ts` (9/9 passed).
- [x] Chạy `npm run build` — production build xanh (`ƒ /basaadmin/tools 22.7 kB / 148 kB`).
- [ ] Kiểm tra giao diện thực tế `/basaadmin/tools` (desktop + mobile) trên trình duyệt sau khi đăng nhập admin.
- [x] Cập nhật `PROGRESS.md` và tick đầy đủ bằng chứng vào plan này trước khi đóng.
