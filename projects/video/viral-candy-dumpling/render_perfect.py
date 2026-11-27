import subprocess
import os

OUT_DIR = "projects/video/viral-candy-dumpling"
RAW_FILE = f"{OUT_DIR}/raw_dumpling.mp4.webm"
VOICE_FILE = f"{OUT_DIR}/voice_v2.mp3"
OUT_VIDEO = f"{OUT_DIR}/video_hot_trend_banh_bao_clicker.mp4"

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
; Watermark bottom
Dialogue: 0,0:00:00.00,0:00:15.70,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Static Product Name
Dialogue: 1,0:00:00.00,0:00:15.70,ProductTitle,,0,0,0,,{\\c&H00FFFF&}BÁNH BAO CLICKER{\\c} • MẪU HOT TREND

; Compact Subtitles
Dialogue: 2,0:00:00.10,0:00:04.00,Subtitle,,0,0,0,,Mẫu {\\c&H00FFFF&}Bánh Bao Kẹo Clicker{\\c} đang cực hot tuần này!
Dialogue: 2,0:00:04.00,0:00:08.00,Subtitle,,0,0,0,,In 3D đa màu siêu nét, {\\c&H00FFFF&}nút phím cơ gõ tanh tách{\\c} đã tai.
Dialogue: 2,0:00:08.00,0:00:11.00,Subtitle,,0,0,0,,Lắp ráp siêu nhanh, để bàn làm việc {\\c&H00FFFF&}xả stress cực cuốn{\\c}.
Dialogue: 2,0:00:11.00,0:00:15.70,Subtitle,,0,0,0,,{\\c&H00FFFF&}Bạn muốn in mẫu nào?{\\c} Comment hoặc ghé BaSaIn3D.com nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

filter_complex = (
    "[0:v]trim=0:11.6,setpts=PTS-STARTPTS[v1];"
    "[0:v]trim=7.55:11.6,setpts=PTS-STARTPTS[v2];"
    "[v1][v2]concat=n=2:v=1:a=0[vcat];"
    "[vcat]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,ass=" + f"{OUT_DIR}/subtitles.ass" + "[vout];"
    "[0:a]atrim=0:11.6,asetpts=PTS-STARTPTS[a1];"
    "[0:a]atrim=7.55:11.6,asetpts=PTS-STARTPTS[a2];"
    "[a1][a2]concat=n=2:v=0:a=1[acat];"
    "[acat]volume=0.55[native];"
    "[1:a]volume=1.3[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

print("Rendering video...")
subprocess.run([
    "ffmpeg", "-y",
    "-i", RAW_FILE,
    "-i", VOICE_FILE,
    "-filter_complex", filter_complex,
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "15.7",
    OUT_VIDEO
], check=True)

# Generate preview grid (6 frames: 1s, 4s, 7s, 10s, 13s, 15s)
print("Generating preview grid...")
for i, ts in enumerate([1, 4, 7, 10, 13, 15]):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", OUT_VIDEO,
        "-frames:v", "1", "-q:v", "2",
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
    "-update", "1",
    f"{OUT_DIR}/banh_bao_preview_grid.jpg"
], check=True)

print("Render complete!")
