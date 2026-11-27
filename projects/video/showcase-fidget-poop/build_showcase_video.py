import os
import subprocess

RAW_DIR = "projects/video/showcase-tesvid/raw"
OUT_DIR = "projects/video/showcase-fidget-poop"
LOGO_PATH = "public/brand/basa3d-logo-full.png"

# Make ASS Subtitles for 720x1280
ass_content = """[Script Info]
Title: BaSa3D Showcase Poop Fidget
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 720
PlayResY: 1280

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,Arial,42,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,4,2,8,30,30,120,1
Style: Subtitle,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,4,2,2,40,40,160,1
Style: Watermark,Arial,24,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,2,1,2,30,30,70,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:27.00,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Hook Headers
Dialogue: 1,0:00:00.00,0:00:06.00,Header,,0,0,0,,{\\c&H00FFFF&}MÓN ĐỒ XẢ STRESS SIÊU BẮT TREND!
Dialogue: 1,0:00:06.00,0:00:10.10,Header,,0,0,0,,{\\c&H0055FF&}SWITCH BÀN PHÍM CƠ THẬT 100%
Dialogue: 1,0:00:10.10,0:00:15.20,Header,,0,0,0,,{\\c&H00FF55&}LẮP RÁP CỰC DỄ - ĐA MÀU SẮC
Dialogue: 1,0:00:15.20,0:00:20.50,Header,,0,0,0,,{\\c&H00FFFF&}IN 3D TẠI XƯỞNG BASA3D
Dialogue: 1,0:00:20.50,0:00:27.00,Header,,0,0,0,,{\\c&H00D7FF&}ĐẶT IN HOẶC TẢI FILE: BASAIN3D.COM

; Voice Subtitles
Dialogue: 2,0:00:00.10,0:00:02.28,Subtitle,,0,0,0,,Bạn đang căng thẳng khi làm việc?
Dialogue: 2,0:00:02.28,0:00:05.98,Subtitle,,0,0,0,,{\\c&H00FFFF&}Bấm thử em Emoji siêu đáng yêu này đi,{\\c}\\nbao đã tai luôn!
Dialogue: 2,0:00:05.98,0:00:10.08,Subtitle,,0,0,0,,Nhìn vui nhộn vậy thôi nhưng bên trong\\n{\\c&H00FFFF&}là switch bàn phím cơ thật{\\c}, gõ nảy tanh tách!
Dialogue: 2,0:00:10.08,0:00:15.21,Subtitle,,0,0,0,,Chi tiết được in 3D chuẩn xác, mắt miệng tách màu rõ nét,\\nlắp ráp chỉ mất vài giây là xong.
Dialogue: 2,0:00:15.21,0:00:20.48,Subtitle,,0,0,0,,Toàn bộ được in bằng nhựa cao cấp tại xưởng BaSa3D,\\nbề mặt bóng mịn, bền bỉ cực kỳ.
Dialogue: 2,0:00:20.48,0:00:23.05,Subtitle,,0,0,0,,Vừa làm móc khóa vừa xả stress cực cuốn.
Dialogue: 2,0:00:23.05,0:00:26.50,Subtitle,,0,0,0,,{\\c&H00FFFF&}Ghé ngay BaSa3D chấm com để đặt in ngay nhé!{\\c}
"""

with open(f"{OUT_DIR}/showcase_subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("Created showcase_subtitles.ass")

# Step 1: Cut 4 segments from user clips
# Segment 1: clip3 (1795749560794) 0s to 6s
cmd_s1 = [
    "ffmpeg", "-y", "-ss", "1.0", "-t", "6.0",
    "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-an", f"{OUT_DIR}/seg1.mp4"
]
subprocess.run(cmd_s1, check=True)

# Segment 2: clip4 (1795749560823) 3s to 7.1s (4.1s)
cmd_s2 = [
    "ffmpeg", "-y", "-ss", "2.5", "-t", "4.1",
    "-i", f"{RAW_DIR}/1795749560823_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-an", f"{OUT_DIR}/seg2.mp4"
]
subprocess.run(cmd_s2, check=True)

# Segment 3: clip2 (1795749560782) 11s to 16.1s (5.1s)
cmd_s3 = [
    "ffmpeg", "-y", "-ss", "10.0", "-t", "5.1",
    "-i", f"{RAW_DIR}/1795749560782_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-an", f"{OUT_DIR}/seg3.mp4"
]
subprocess.run(cmd_s3, check=True)

# Segment 4: clip1 (1795749560752) 3s to 8.3s (5.3s)
cmd_s4 = [
    "ffmpeg", "-y", "-ss", "3.0", "-t", "5.3",
    "-i", f"{RAW_DIR}/1795749560752_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-an", f"{OUT_DIR}/seg4.mp4"
]
subprocess.run(cmd_s4, check=True)

# Segment 5: Image 179574...jpg (5.8s)
cmd_s5 = [
    "ffmpeg", "-y", "-loop", "1",
    "-i", f"{RAW_DIR}/1795749560851_8998294973753641468_8998294973753641468_7c931bf54d8289b1d6f0a4745a53508e.jpg",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-t", "5.8", "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-an", f"{OUT_DIR}/seg5.mp4"
]
subprocess.run(cmd_s5, check=True)

print("All segments created successfully!")

# Step 2: Concat the 5 segments
concat_txt = f"{OUT_DIR}/concat_list.txt"
with open(concat_txt, "w") as f:
    for i in range(1, 6):
        f.write(f"file 'seg{i}.mp4'\n")

cmd_concat = [
    "ffmpeg", "-y", "-f", "concat", "-safe", "0",
    "-i", "concat_list.txt", "-c", "copy", "combined_visual.mp4"
]
subprocess.run(cmd_concat, check=True, cwd=OUT_DIR)
print("Combined video created!")

# Step 3: Mix Audio
# - voice.mp3 (Speech) at volume 1.3
# - clicky ASMR audio from clip3 during 0-6s at volume 0.8
# - bgm from sample_ref.mp4 looped at volume 0.12
cmd_audio = [
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/voice.mp3",
    "-ss", "1.0", "-t", "6.0", "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-stream_loop", "-1", "-i", "/tmp/sample_audio.mp3",
    "-filter_complex",
    "[0:a]volume=1.3[vocal];"
    "[1:a]adelay=0|0,volume=0.9[clicks];"
    "[2:a]volume=0.12,atrim=0:27,afade=t=out:st=25:d=2[bgm];"
    "[vocal][clicks][bgm]amix=inputs=3:duration=first:dropout_transition=2[aout]",
    "-map", "[aout]", "-c:a", "aac", "-b:a", "192k", f"{OUT_DIR}/final_audio.aac"
]
subprocess.run(cmd_audio, check=True)
print("Audio mixed successfully!")

# Step 4: Final composite with subtitles & watermark
cmd_final = [
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/combined_visual.mp4",
    "-i", f"{OUT_DIR}/final_audio.aac",
    "-vf", f"ass={OUT_DIR}/showcase_subtitles.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "copy",
    "-shortest",
    f"{OUT_DIR}/video_showcase_emoji_fidget.mp4"
]
subprocess.run(cmd_final, check=True)
print("Final showcase video rendered successfully!")
