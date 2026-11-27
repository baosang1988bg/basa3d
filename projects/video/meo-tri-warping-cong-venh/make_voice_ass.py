ass_content = """[Script Info]
Title: BaSa3D Video Subtitles
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Subtitle,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,5,2,2,60,60,260,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.10,0:00:05.12,Subtitle,,0,0,0,,In cả chục tiếng đồng hồ,\\ngần xong thì đáy bị cong vút lên làm hỏng cả mẫu?
Dialogue: 0,0:00:05.12,0:00:07.70,Subtitle,,0,0,0,,{\\c&H00FFFF&}Đây là lỗi Warping kinh điển!{\\c}
Dialogue: 0,0:00:07.70,0:00:11.85,Subtitle,,0,0,0,,Do nhựa nguội quá nhanh gây co ngót\\nvà tự giật bong khỏi mặt bàn.
Dialogue: 0,0:00:11.85,0:00:13.92,Subtitle,,0,0,0,,{\\c&H00FFFF&}Cách trị dứt điểm nè:{\\c}
Dialogue: 0,0:00:13.92,0:00:18.62,Subtitle,,0,0,0,,Đầu tiên, rửa sạch bàn in bằng nước rửa chén\\nđể loại bỏ dầu vân tay.
Dialogue: 0,0:00:18.62,0:00:24.31,Subtitle,,0,0,0,,Sau đó vào slicer bật thêm viền Brim từ 5 đến 8 ly\\nvà tăng nhiệt bàn thêm 5 độ.
Dialogue: 0,0:00:24.31,0:00:29.95,Subtitle,,0,0,0,,Đặc biệt, nhớ che chắn,\\ntuyệt đối không để quạt gió hay máy lạnh phả thẳng vào máy in nhé!
Dialogue: 0,0:00:29.95,0:00:33.92,Subtitle,,0,0,0,,Cần tra cứu thêm mẹo in\\nhoặc in mẫu chuẩn nét không lo hỏng?
Dialogue: 0,0:00:33.92,0:00:36.80,Subtitle,,0,0,0,,{\\c&H00FFFF&}Ghé ngay BaSa3D chấm com nhé!{\\c}
"""

with open("projects/video/meo-tri-warping-cong-venh/voice_only.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("voice_only.ass generated")
