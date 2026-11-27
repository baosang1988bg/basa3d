import subprocess
import os

OUT_DIR = "projects/video/keychain-soda-can-clicker"
RAW_VIDEO = f"{OUT_DIR}/raw.mp4"

# 1. Voiceover
script_text = (
    "Móc khóa lon nước ngọt mini có nút phím cơ siêu cưng! "
    "Gõ tanh tách xả stress trên từng cung đường. "
    "Bạn thích lon vị nào nhất? Ghé BaSa in ba đê chấm com nhé!"
)

voice_file = f"{OUT_DIR}/voice.mp3"
vtt_file = f"{OUT_DIR}/subs.vtt"

with open(f"{OUT_DIR}/voice_script.txt", "w", encoding="utf-8") as f:
    f.write(script_text)

subprocess.run([
    "edge-tts", "--voice", "vi-VN-NamMinhNeural", "--rate=+22%",
    "-f", f"{OUT_DIR}/voice_script.txt",
    "--write-media", voice_file,
    "--write-subtitles", vtt_file
], check=True)

# 2. Subtitles ASS
ass_content = """[Script Info]
Title: Soda Can Clicker Keychain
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
Dialogue: 0,0:00:00.00,0:00:11.50,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • Móc Khóa In 3D Độc Lạ

; Top Title
Dialogue: 1,0:00:00.00,0:00:11.50,TopTitle,,0,0,0,,MÓC KHÓA LON NƯỚC • PHÍM CƠ CLICKER

; Subtitles
Dialogue: 2,0:00:00.10,0:00:04.00,Subtitle,,0,0,0,,Móc khóa {\\c&H00FFFF&}lon nước ngọt mini{\\c} có phím cơ siêu cưng!
Dialogue: 2,0:00:04.00,0:00:07.50,Subtitle,,0,0,0,,Gõ {\\c&H00FFFF&}tanh tách xả stress{\\c} trên từng cung đường.
Dialogue: 2,0:00:07.50,0:00:11.50,Subtitle,,0,0,0,,Bạn thích vị nào? Ghé {\\c&H00FFFF&}BaSaIn3D.com{\\c} nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

out_video = f"{OUT_DIR}/video_moc_khoa_lon_nuoc.mp4"

# Scale 2160x3840 down to 1080x1920 with high quality, loop video stream to match voice duration ~11.5s
filter_complex = (
    f"[0:v]scale=1080:1920,ass={OUT_DIR}/subtitles.ass[vout];"
    "[0:a]volume=0.55[native];"
    "[1:a]volume=1.2[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-stream_loop", "1",
    "-i", RAW_VIDEO,
    "-i", voice_file,
    "-filter_complex", filter_complex,
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "11.5",
    out_video
], check=True)

# Generate preview grid
for i, ts in enumerate([1.5, 4.5, 7.5, 10.0]):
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

print("Clip 1 done!")
