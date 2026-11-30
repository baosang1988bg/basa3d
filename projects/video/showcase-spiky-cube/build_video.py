import subprocess
import os

OUT_DIR = "projects/video/showcase-spiky-cube"
RAW_VIDEO = "projects/video/sample-spiky-cube/spiky_cube.mp4"

# 1. Voiceover (tập trung 10s cực kỳ gọn gàng, khớp trọn vẹn video 10.5s)
script_text = (
    "Khối Lập Phương Gai Clicker in ba đê siêu ngầu! "
    "Gõ phím cơ nảy tanh tách cực đã tai. "
    "Để bàn làm việc xả stress bao cuốn, bạn thấy mẫu này thế nào?"
)

voice_file = f"{OUT_DIR}/voice.mp3"
vtt_file = f"{OUT_DIR}/subs.vtt"

with open(f"{OUT_DIR}/voice_script.txt", "w", encoding="utf-8") as f:
    f.write(script_text)

subprocess.run([
    "edge-tts", "--voice", "vi-VN-NamMinhNeural", "--rate=+24%",
    "-f", f"{OUT_DIR}/voice_script.txt",
    "--write-media", voice_file,
    "--write-subtitles", vtt_file
], check=True)

# 2. Subtitles ASS
ass_content = """[Script Info]
Title: Spiky Cube Clicker TikTok
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TopTitle,Arial,38,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,3.5,1.5,8,40,40,140,1
Style: Subtitle,Arial,34,&H00FFFFFF,&H000000FF,&H00000000,&HB0000000,-1,0,0,0,100,100,0,0,1,3.0,1.2,2,60,60,180,1
Style: Watermark,Arial,26,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,2.0,1.0,2,40,40,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:10.50,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Nhanh

; Static Top Product Name (không đổi, không nhảy)
Dialogue: 1,0:00:00.00,0:00:10.50,TopTitle,,0,0,0,,SPIKY CUBE CLICKER • MẪU IN 3D HOT

; Compact Subtitles
Dialogue: 2,0:00:00.10,0:00:03.50,Subtitle,,0,0,0,,Khối {\\c&H00FFFF&}Lập Phương Gai Clicker{\\c} in 3D siêu ngầu!
Dialogue: 2,0:00:03.50,0:00:06.80,Subtitle,,0,0,0,,Gõ {\\c&H00FFFF&}phím cơ nảy tanh tách{\\c} bao đã tai.
Dialogue: 2,0:00:06.80,0:00:10.40,Subtitle,,0,0,0,,Để bàn làm việc {\\c&H00FFFF&}xả stress cực cuốn{\\c}, bạn thấy sao?
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

# 3. Audio & Video Mixing (1080x1920 NATIVE, EBU R128 loudness)
out_video = f"{OUT_DIR}/video_spiky_cube_clicker.mp4"

filter_complex = (
    f"[0:v]ass={OUT_DIR}/subtitles.ass[vout];"
    "[0:a]volume=0.6[native];"
    "[1:a]volume=1.2[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", RAW_VIDEO,
    "-i", voice_file,
    "-filter_complex", filter_complex,
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "10.4",
    out_video
], check=True)

# 4. Preview Grid 4 frames
print("Generating preview grid...")
for i, ts in enumerate([1.5, 4.0, 7.0, 9.5]):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1", "-q:v", "2",
        f"{OUT_DIR}/frame_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_1.jpg",
    "-i", f"{OUT_DIR}/frame_2.jpg",
    "-i", f"{OUT_DIR}/frame_3.jpg",
    "-i", f"{OUT_DIR}/frame_4.jpg",
    "-filter_complex",
    "[0][1]hstack=inputs=2[top];[2][3]hstack=inputs=2[bottom];[top][bottom]vstack=inputs=2,scale=720:-1[out]",
    "-map", "[out]",
    "-update", "1",
    f"{OUT_DIR}/spiky_cube_preview_grid.jpg"
], check=True)

print("Finished!")
