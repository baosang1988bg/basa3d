import sys

ass_content = """[Script Info]
Title: BaSa3D Video - Meo Tri Warping
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,Arial,58,&H0000FFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,3,8,40,40,240,1
Style: Subtitle,Arial,50,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,2,2,60,60,420,1
Style: Watermark,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,40,40,160,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:36.80,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Hook Headers
Dialogue: 1,0:00:00.00,0:00:05.10,Header,,0,0,0,,{\\c&H00FFFF&}IN 10 TIẾNG... BỊ CONG ĐÁY? 🤬
Dialogue: 1,0:00:05.10,0:00:11.85,Header,,0,0,0,,{\\c&H0055FF&}LỖI WARPING (CO NGÓT NHỰA) ⚠️
Dialogue: 1,0:00:11.85,0:00:18.60,Header,,0,0,0,,{\\c&H00FF55&}BƯỚC 1: RỬA SẠCH BÀN IN 🧼
Dialogue: 1,0:00:18.60,0:00:24.30,Header,,0,0,0,,{\\c&H00FF55&}BƯỚC 2: BẬT BRIM + TĂNG NHIỆT 🌡️
Dialogue: 1,0:00:24.30,0:00:29.90,Header,,0,0,0,,{\\c&H00FFFF&}BƯỚC 3: TRÁNH GIÓ LÙA & LẠNH 🛑
Dialogue: 1,0:00:29.90,0:00:36.80,Header,,0,0,0,,{\\c&H00D7FF&}TRA CỨU CẨM NANG: BASAIN3D.COM 🚀

; Voice Subtitles
Dialogue: 2,0:00:00.10,0:00:05.12,Subtitle,,0,0,0,,In cả chục tiếng đồng hồ,\\ngần xong thì đáy bị cong vút lên làm hỏng cả mẫu?
Dialogue: 2,0:00:05.12,0:00:07.70,Subtitle,,0,0,0,,{\\c&H00FFFF&}Đây là lỗi Warping kinh điển!{\\c}
Dialogue: 2,0:00:07.70,0:00:11.85,Subtitle,,0,0,0,,Do nhựa nguội quá nhanh gây co ngót\\nvà tự giật bong khỏi mặt bàn.
Dialogue: 2,0:00:11.85,0:00:13.92,Subtitle,,0,0,0,,{\\c&H00FFFF&}Cách trị dứt điểm nè:{\\c}
Dialogue: 2,0:00:13.92,0:00:18.62,Subtitle,,0,0,0,,Đầu tiên, rửa sạch bàn in bằng nước rửa chén\\nđể loại bỏ dầu vân tay.
Dialogue: 2,0:00:18.62,0:00:24.31,Subtitle,,0,0,0,,Sau đó vào slicer bật thêm viền Brim từ 5 đến 8 ly\\nvà tăng nhiệt bàn thêm 5 độ.
Dialogue: 2,0:00:24.31,0:00:29.95,Subtitle,,0,0,0,,Đặc biệt, nhớ che chắn,\\ntuyệt đối không để quạt gió hay máy lạnh phả thẳng vào máy in nhé!
Dialogue: 2,0:00:29.95,0:00:33.92,Subtitle,,0,0,0,,Cần tra cứu thêm mẹo in\\nhoặc in mẫu chuẩn nét không lo hỏng?
Dialogue: 2,0:00:33.92,0:00:36.80,Subtitle,,0,0,0,,{\\c&H00FFFF&}Ghé ngay BaSa3D chấm com nhé!{\\c}
"""

with open("projects/video/meo-tri-warping-cong-venh/styled_subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("Generated styled_subtitles.ass successfully")
