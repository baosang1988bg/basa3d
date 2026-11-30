import subprocess
import os

OUT_DIR = "projects/video/keychain-custom-plate"
RAW_VIDEO = f"{OUT_DIR}/plate_layerx.mp4"
voice_file = f"{OUT_DIR}/voice.mp3"

# Subtitles ASS
ass_content = """[Script Info]
Title: License Plate Custom Keychain
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TopBanner,Arial,38,&H0000FFFF,&H000000FF,&H00000000,&HFF000000,-1,0,0,0,100,100,0,0,3,16,0,8,40,40,250,1
Style: Subtitle,Arial,34,&H00FFFFFF,&H000000FF,&H00000000,&HFF000000,-1,0,0,0,100,100,0,0,3,14,0,2,40,40,450,1
Style: Watermark,Arial,28,&H00FFFFFF,&H000000FF,&H00000000,&HFF000000,-1,0,0,0,100,100,0,0,3,12,0,2,40,40,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark Bar at Bottom
Dialogue: 0,0:00:00.00,0:00:12.00,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • Tự Thiết Kế & In 3D Theo Yêu Cầu

; Top Title Banner
Dialogue: 1,0:00:00.00,0:00:12.00,TopBanner,,0,0,0,,MÓC KHÓA BIỂN SỐ XE • KHẮC TÊN IN 3D

; Subtitles inside lower banner
Dialogue: 2,0:00:00.10,0:00:03.80,Subtitle,,0,0,0,,Móc khóa {\\c&H00FFFF&}biển số xe và SĐT{\\c} in 3D siêu độc đáo!
Dialogue: 2,0:00:03.80,0:00:07.50,Subtitle,,0,0,0,,Chống thất lạc, {\\c&H00FFFF&}tự do đổi màu và khắc tên{\\c} theo ý thích.
Dialogue: 2,0:00:07.50,0:00:12.00,Subtitle,,0,0,0,,Tự tạo mẫu & đặt in tại {\\c&H00FFFF&}BaSaIn3D.com{\\c} nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

out_video = f"{OUT_DIR}/video_moc_khoa_bien_so.mp4"

filter_complex = (
    f"[0:v]scale=1080:1920,"
    "drawbox=x=0:y=160:w=1080:h=270:color=black:t=fill,"
    "drawbox=x=0:y=1360:w=1080:h=160:color=black:t=fill,"
    f"ass={OUT_DIR}/subtitles.ass[vout];"
    "[0:a]volume=0.35[native];"
    "[1:a]volume=1.2[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-ss", "3.5",
    "-i", RAW_VIDEO,
    "-i", voice_file,
    "-filter_complex", filter_complex,
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "12.0",
    out_video
], check=True)

# Generate preview frames
for i, ts in enumerate([1.5, 4.5, 7.5, 10.5]):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1", "-q:v", "2",
        f"{OUT_DIR}/grid_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/grid_1.jpg",
    "-i", f"{OUT_DIR}/grid_2.jpg",
    "-i", f"{OUT_DIR}/grid_3.jpg",
    "-i", f"{OUT_DIR}/grid_4.jpg",
    "-filter_complex",
    "[0][1]hstack=inputs=2[top];[2][3]hstack=inputs=2[bottom];[top][bottom]vstack=inputs=2,scale=720:-1[out]",
    "-map", "[out]",
    "-update", "1",
    f"{OUT_DIR}/preview_grid.jpg"
], check=True)

print("Video 4 successfully rendered!")
