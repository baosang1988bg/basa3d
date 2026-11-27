import subprocess

OUT_DIR = "projects/video/showcase-fidget-poop"

ass_content = """[Script Info]
Title: BaSa3D Dual Voice Showcase
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 720
PlayResY: 1280

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&HA0000000,-1,0,0,0,100,100,0,0,1,3.5,2,8,25,25,120,1
Style: Subtitle,Arial,34,&H00FFFFFF,&H000000FF,&H00000000,&HB0000000,-1,0,0,0,100,100,0,0,1,3.5,2,2,30,30,170,1
Style: SubEnglish,Arial,36,&H0000FFFF,&H000000FF,&H00000000,&HB0000000,-1,0,0,0,100,100,0,0,1,4.0,2,2,30,30,170,1
Style: Watermark,Arial,22,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,2.5,1,2,30,30,70,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:37.20,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Headers
Dialogue: 1,0:00:00.00,0:00:03.62,Header,,0,0,0,,{\\c&H00FFFF&}★ ĐỒ CHƠI XẢ STRESS CỰC TREND ★
Dialogue: 1,0:00:03.62,0:00:05.81,Header,,0,0,0,,{\\c&H00E5FF&}★ BRITISH ACCENT REVIEW ★
Dialogue: 1,0:00:05.81,0:00:08.66,Header,,0,0,0,,{\\c&H00FFFF&}ÂM THANH CƠ CLICKY CỰC ĐÃ TAI
Dialogue: 1,0:00:08.66,0:00:11.57,Header,,0,0,0,,{\\c&H00D7FF&}BÊN TRONG CÓ GÌ BẤT NGỜ?
Dialogue: 1,0:00:11.57,0:00:14.06,Header,,0,0,0,,{\\c&H0055FF&}LÕI SWITCH PHÍM CƠ THẬT 100%
Dialogue: 1,0:00:14.06,0:00:16.78,Header,,0,0,0,,{\\c&H0055FF&}CẢM GIÁC BẤM NẢY TANH TÁCH
Dialogue: 1,0:00:16.78,0:00:22.08,Header,,0,0,0,,{\\c&H00FF55&}LẮP RÁP DỄ DÀNG TRONG VÀI GIÂY
Dialogue: 1,0:00:22.08,0:00:27.40,Header,,0,0,0,,{\\c&H00FFFF&}IN 3D TẠI XƯỞNG BASA3D VIỆT NAM
Dialogue: 1,0:00:27.40,0:00:30.17,Header,,0,0,0,,{\\c&H00D7FF&}MÓC KHÓA HOẶC ĐỂ BÀN LÀM VIỆC
Dialogue: 1,0:00:30.17,0:00:33.50,Header,,0,0,0,,{\\c&H00FFFF&}★ BASA3D 3D-PRINTING STUDIO ★
Dialogue: 1,0:00:33.50,0:00:37.20,Header,,0,0,0,,{\\c&H00D7FF&}ĐẶT IN NGAY TẠI: BASAIN3D.COM

; Subtitles
Dialogue: 2,0:00:00.00,0:00:03.62,Subtitle,,0,0,0,,Bạn đang căng thẳng khi làm việc?\\nThử ngay em...
Dialogue: 2,0:00:03.62,0:00:05.81,SubEnglish,,0,0,0,,{\\c&H00FFFF&}★ EMOJI FIDGET CLICKER! ★{\\c}
Dialogue: 2,0:00:05.81,0:00:08.66,Subtitle,,0,0,0,,...siêu đáng yêu này đi,\\n{\\c&H00FFFF&}bao đã tai luôn!{\\c}
Dialogue: 2,0:00:08.66,0:00:11.57,Subtitle,,0,0,0,,Nhìn vui nhộn vậy thôi,\\nnhưng bên trong là...
Dialogue: 2,0:00:11.57,0:00:14.06,SubEnglish,,0,0,0,,{\\c&H00FFFF&}★ MECHANICAL KEYBOARD SWITCH! ★{\\c}
Dialogue: 2,0:00:14.06,0:00:16.78,Subtitle,,0,0,0,,...thật một trăm phần trăm,\\n{\\c&H00FFFF&}gõ nảy tanh tách!{\\c}
Dialogue: 2,0:00:16.78,0:00:22.08,Subtitle,,0,0,0,,Từng chi tiết được in 3D chuẩn xác, mắt miệng tách màu rõ nét,\\n{\\c&H00FFFF&}lắp ráp chỉ mất vài giây là xong.{\\c}
Dialogue: 2,0:00:22.08,0:00:27.40,Subtitle,,0,0,0,,Toàn bộ được in bằng nhựa cao cấp tại xưởng BaSa3D,\\n{\\c&H00FFFF&}bề mặt bóng mịn, bền bỉ cực kỳ.{\\c}
Dialogue: 2,0:00:27.40,0:00:30.17,Subtitle,,0,0,0,,Vừa làm móc khóa vừa xả stress cực cuốn.
Dialogue: 2,0:00:30.17,0:00:33.50,SubEnglish,,0,0,0,,{\\c&H00FFFF&}★ CUSTOM 3D PRINTING AT BASA3D ★{\\c}
Dialogue: 2,0:00:33.50,0:00:37.20,Subtitle,,0,0,0,,{\\c&H00FFFF&}Ghé ngay BaSa3D chấm com để đặt in ngay nhé!{\\c}
"""

with open(f"{OUT_DIR}/showcase_v2.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

filter_complex = (
    "[1:a]afade=t=out:st=8.0:d=1.0,apad=whole_dur=38,volume=0.85[native_asmr];"
    "[2:a]volume=1.35[vocal];"
    "[native_asmr][vocal]amix=inputs=2:duration=first:dropout_transition=1[aout]"
)

out_video = f"{OUT_DIR}/video_showcase_emoji_fidget_v2.mp4"

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v2_transitions.mp4",
    "-i", f"{OUT_DIR}/v2_clip1.mp4",
    "-i", f"{OUT_DIR}/dual_voice.mp3",
    "-filter_complex", filter_complex,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/showcase_v2.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "37.0",
    out_video
], check=True)

# Re-extract frame 1 & 2
for i, ts in enumerate([2, 5]):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/frame_v2_{i+1}.jpg"
    ], check=True)

# Re-create grid
subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_v2_1.jpg",
    "-i", f"{OUT_DIR}/frame_v2_2.jpg",
    "-i", f"{OUT_DIR}/frame_v2_3.jpg",
    "-i", f"{OUT_DIR}/frame_v2_4.jpg",
    "-i", f"{OUT_DIR}/frame_v2_5.jpg",
    "-i", f"{OUT_DIR}/frame_v2_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/showcase_preview_grid_v2.jpg"
], check=True)

print("Glyphs fixed and grid updated!")
