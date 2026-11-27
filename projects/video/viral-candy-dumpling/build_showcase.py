import subprocess
import os

OUT_DIR = "projects/video/viral-candy-dumpling"
RAW_FILE = f"{OUT_DIR}/raw_dumpling.mp4.webm"

VOICE = "vi-VN-NamMinhNeural"
RATE = "+20%"

script_text = (
    "Mẫu Bánh Bao Kẹo Clicker đang cực hot tuần này, nhìn cưng xỉu luôn! "
    "In ba đê đa màu siêu nét, bên trong là nút bấm phím cơ gõ nảy tanh tách bao đã tai. "
    "Lắp ráp chỉ mất vài giây, để bàn làm việc xả stress cực cuốn. "
    "Bạn muốn xưởng in mẫu nào tiếp theo? Comment bên dưới hoặc ghé BaSa in ba đê chấm com nhé!"
)

# 1. Voiceover
print("1. Generating voiceover...")
text_file = f"{OUT_DIR}/voice_script.txt"
with open(text_file, "w", encoding="utf-8") as f:
    f.write(script_text)

subprocess.run([
    "edge-tts", "--voice", VOICE, f"--rate={RATE}",
    "-f", text_file,
    "--write-media", f"{OUT_DIR}/voice.mp3",
    "--write-subtitles", f"{OUT_DIR}/subs.vtt"
], check=True)

# 2. ASS Subtitles
print("2. Writing ASS subtitles...")
ass_content = """[Script Info]
Title: BaSa3D Candy Dumpling Clicker
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 720
PlayResY: 1280

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ProductTitle,Arial,30,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3.0,1.5,8,30,30,90,1
Style: Subtitle,Arial,23,&H00FFFFFF,&H000000FF,&H00000000,&HB0000000,-1,0,0,0,100,100,0,0,1,2.8,1.2,2,40,40,110,1
Style: Watermark,Arial,18,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,2.0,1.0,2,30,30,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:12.00,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Static Product Name
Dialogue: 1,0:00:00.00,0:00:12.00,ProductTitle,,0,0,0,,{\\c&H00FFFF&}BÁNH BAO CLICKER{\\c} • MẪU HOT TREND

; Compact Subtitles
Dialogue: 2,0:00:00.10,0:00:03.20,Subtitle,,0,0,0,,Mẫu {\\c&H00FFFF&}Bánh Bao Kẹo Clicker{\\c} đang cực hot tuần này!
Dialogue: 2,0:00:03.20,0:00:06.50,Subtitle,,0,0,0,,In 3D đa màu siêu nét, bên trong là {\\c&H00FFFF&}nút phím cơ nảy tanh tách{\\c}.
Dialogue: 2,0:00:06.50,0:00:09.00,Subtitle,,0,0,0,,Lắp ráp chỉ mất vài giây, để bàn làm việc {\\c&H00FFFF&}xả stress cực cuốn{\\c}.
Dialogue: 2,0:00:09.00,0:00:11.60,Subtitle,,0,0,0,,{\\c&H00FFFF&}Bạn muốn in mẫu nào tiếp theo?{\\c} Comment hoặc ghé BaSaIn3D.com nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

# 3. Audio Mixing with EBU R128
print("3. Mixing audio & burning video...")
audio_mix_filter = (
    "[0:a]volume=0.5[native];"
    "[1:a]volume=1.3[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

out_video = f"{OUT_DIR}/video_hot_trend_banh_bao_clicker.mp4"

subprocess.run([
    "ffmpeg", "-y",
    "-i", RAW_FILE,
    "-i", f"{OUT_DIR}/voice.mp3",
    "-filter_complex", audio_mix_filter,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,ass={OUT_DIR}/subtitles.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "11.6",
    out_video
], check=True)

# 4. Preview Grid (6 frames: 1s, 3s, 5s, 7s, 9s, 11s)
print("4. Generating preview grid...")
timestamps = [1, 3, 5, 7, 9, 11]
for i, ts in enumerate(timestamps):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/grid_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/grid_1.jpg",
    "-i", f"{OUT_DIR}/grid_2.jpg",
    "-i", f"{OUT_DIR}/grid_3.jpg",
    "-i", f"{OUT_DIR}/grid_4.jpg",
    "-i", f"{OUT_DIR}/grid_5.jpg",
    "-i", f"{OUT_DIR}/grid_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/banh_bao_preview_grid.jpg"
], check=True)

print("All done!")
