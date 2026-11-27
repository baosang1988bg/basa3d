---
name: "basa3d-video-in3d"
description: "Lên kịch bản và quy trình dựng video ngắn (TikTok, Shorts, Reels 30–60s) cho nền tảng in 3D BaSa3D: video quảng cáo tính năng web (/bao-gia, /tools/*, Bridge MakerWorld), video mẹo kỹ thuật in 3D, và video showcase sản phẩm kèm báo giá tự động. Dùng khi user muốn làm video marketing hoặc video kiến thức in 3D."
---

# BaSa3D Video In 3D & Marketing Pipeline

Tạo video ngắn định dạng dọc (1080x1920, 30–60 giây) cho nền tảng in 3D BaSa3D. Mục tiêu: Kéo traffic về website `basain3d.com` (kênh TikTok `@basain3d`), giữ chân người xem bằng các mẹo in 3D thực tế hoặc giải quyết nỗi đau của khách hàng khi đi in 3D bên ngoài.

---

## 1. Các chủ đề video chính của BaSa3D

Khi user yêu cầu làm video, xác định 1 trong 3 nhóm chủ đề sau:

### Nhóm A: Quảng bá tính năng độc quyền BaSa3D (Feature Ad)
Tập trung vào nỗi đau "chờ xưởng báo giá cả buổi" hoặc "không biết vẽ 3D":
1. **Báo giá tức thì (`/bao-gia`)**: Kéo thả file (.stl, .obj, .step), xem trước 3D, xoay lật đổi kích thước, biết giá ngay sau 3 giây.
2. **Bridge MakerWorld (`/tools` / MakerWorld Bridge)**: Khách chỉ cần copy link mô hình từ MakerWorld, BaSa3D tự động tải và báo giá in không cần tải về máy tính.
3. **Kho tùy biến không cần biết vẽ 3D (`/tools/*`)**:
   - `Flex Organizer`: Tự thiết kế khay ngăn kéo vừa khít tủ.
   - `Hinge Box Studio`: Hộp bản lề in liền một lần (in xong gập được ngay).
   - `Flex Keychain`: Tự gõ tên ra móc khóa 3D nhiều màu.
   - `Flex Dual Text`: Chữ ảo ảnh 2 góc nhìn (ví dụ nhìn trái thấy "ANH", nhìn phải thấy "EM").

### Nhóm B: Mẹo & Xử lý lỗi in 3D (Tips & Troubleshooting)
Video ngắn giải quyết lỗi phổ biến cho cộng đồng in 3D:
- Lỗi cong vênh đáy (Warping) & cách chỉnh nhiệt bàn / brim.
- Lỗi tơ nhựa (Stringing) & cách chỉnh retraction / sấy nhựa.
- So sánh vật liệu: PLA (dễ in, trang trí) vs PETG (chịu nhiệt, bền) vs ABS/ASA (ngoài trời, cơ khí).
- Bóc support: Kỹ thuật đặt support dạng cây (Tree support) để bóc mịn không để lại vết.

### Nhóm C: Chuyện nghề & Đơn hàng độc lạ (Showcase)
- In những món đồ giải cứu cuộc sống hàng ngày (bánh răng hỏng, chốt cửa, đồ chơi mod).
- "Khách gửi file STL bị rỗng ruột và cái kết".

---

## 2. Công thức Kịch bản Giữ chân (Retention Formula 30–45s)

Mỗi kịch bản video dọc bắt buộc tuân thủ 4 mốc thời gian:

- **0s – 3s (Hook giật tò mò):** Hình ảnh nghịch lý hoặc cảnh máy in đang chạy nhanh. Chữ to ngay giữa màn hình.  
  *Ví dụ:* "Đừng bao giờ gửi file in 3D cho xưởng nếu chưa biết mẹo này!" hoặc "Cần khay đựng vừa khít ngăn kéo mà không biết vẽ CAD?"
- **4s – 12s (Nỗi đau / Vấn đề):** Đợi báo giá mất cả ngày, in xong lắp không vừa, bóc support gãy luôn chi tiết.
- **13s – 28s (Giải pháp BaSa3D / Demo trực quan):** Mở web BaSa3D, thao tác kéo thả hoặc quay cận cảnh bản in hoàn thiện sắc nét.
- **29s – 35s (CTA - Kêu gọi hành động rõ ràng):** "Ghé ngay basa3d để thử tính năng này hoàn toàn miễn phí!"

---

## 3. Quy trình thực hiện (Workflow)

### Bước 1: Duyệt kịch bản (`script.md`)
Tạo thư mục `projects/video/<ten-video>/` và xuất `script.md` gồm bảng phân cảnh:
- Cột 1: Giây (0-3s, 4-8s...)
- Cột 2: Hình ảnh hiển thị (Mô tả clip quay máy in, màn hình web BaSa3D, hoặc ảnh động)
- Cột 3: Text to trên màn hình (Hook text)
- Cột 4: Lời đọc Voiceover (Tiếng Việt tự nhiên, súc tích)

> **DỪNG LẠI** chờ user duyệt kịch bản trước khi tạo giọng hoặc render!

### Bước 2: Tạo giọng đọc AI (Voiceover)
- Sử dụng công cụ `edge-tts` giọng Việt tự nhiên (`vi-VN-HoaiMyNeural` hoặc `vi-VN-NamMinhNeural`):
  ```bash
  edge-tts --voice vi-VN-HoaiMyNeural --text "Lời thoại kịch bản" --write-media voice.mp3
  ```

### Bước 3: Đóng gói tài nguyên dựng video
- Xuất file phụ đề `subs.srt` (hoặc dùng `faster-whisper` tạo phụ đề tự động canh chuẩn mili-giây).
- Liệt kê danh sách các footage/b-roll user cần quay (ví dụ: "Clip 5s quay đầu phun Bambu/Ender", "Clip 3s bóc khay in").
- Ghép bằng `ffmpeg` hoặc tạo khung đồ họa web qua HyperFrames.

### Bước 4: Gói đăng bài (`publish.md`)
- 3 phương án tiêu đề giật tò mò (chuẩn TikTok/YouTube Shorts SEO).
- Đoạn mô tả gắn link web BaSa3D.
- Bộ hashtag: `#in3d #basa3d #3dprinting #meoin3d #makerworld #diyvietnam`.

---

## 4. Chuẩn dựng Video Showcase Sản phẩm TikTok (@basain3d)

Công thức dựng video sản phẩm chuẩn hóa theo kênh TikTok `@basain3d` đã kiểm chứng:

### A. Bố cục Text & Tiêu đề
- **Tiêu đề sản phẩm (Top Title)**:
  - Cố định, đứng yên suốt clip ở 1/3 trên (`PlayResX=720, PlayResY=1280`, `Fontsize=30`, `MarginV=90`).
  - **Không đổi banner hay nhảy chữ liên tục**.
  - Cú pháp chuẩn: `[TÊN SẢN PHẨM] • [MÔ TẢ NGẮN]` (VD: `EMOJI CLICKER • PHÍM CƠ IN 3D`, `CLICKER AXOLOT • MÓC KHÓA IN 3D`).
- **Phụ đề dẫn dắt (Bottom Subtitle)**:
  - Kích thước nhỏ gọn (`Fontsize=23-24`, `MarginV=110`), viền đen mỏng sắc sảo (`Outline=2.8`), tuyệt đối không choán vùng giữa màn hình để người xem nhìn rõ sản phẩm và tay thao tác.
  - Nhấn nhá từ khóa bằng màu vàng neon `{\c&H00FFFF&}`.

### B. Giọng đọc & Âm thanh
- **Giọng đọc thuần Việt 100%**: Sử dụng `vi-VN-NamMinhNeural` (tốc độ `rate=+20%`).
- **Không chêm tiếng Anh gượng gạo**: Việt hóa tự nhiên ("nút bấm phím cơ thật 100%", "in ba đê", "xưởng BaSa ba đê").
- **Chuẩn hóa âm thanh (EBU R128 Loudness)**:
  - Bắt buộc qua bộ lọc: `loudnorm=I=-16:TP=-1.5:LRA=7` để cân bằng giữa tiếng click bấm ASMR, giọng đọc dẫn dắt và tiếng chuyển cảnh, triệt tiêu hoàn toàn hiện tượng âm lượng lúc to lúc nhỏ.
- **Chuyển cảnh (Transitions)**:
  - Dùng `fadewhite` (flash trắng) và `smoothleft` (trượt nhẹ) kết hợp tiếng vút nhẹ `soft_whoosh` (pink noise băng thông 900Hz).

### C. Chiến lược Báo giá trên Video (Nên hay Không?)
- **KHUYẾN NGHỊ: KHÔNG để giá số tiền cụ thể lên video**.
  - **Lý do thuật toán TikTok**: Không để giá sẽ kích thích người xem để lại bình luận hỏi giá (*"Bao nhiêu 1 con vậy shop?"*, *"Xin giá"*, *"Có ship không"*). Bình luận là trọng số tương tác cao nhất giúp đẩy clip lên For You Page (FYP).
  - **Tránh lệch giá**: Giá in có thể thay đổi theo đợt khuyến mãi hoặc giá nhựa.
  - **Kéo traffic về web / giỏ hàng**: Lời thoại chỉ cần nói khéo: *"Giá hạt dẻ chỉ bằng ly trà sữa, bấm giỏ hàng hoặc ghé BaSa3D chấm com xem báo giá tức thì nhé!"*.
