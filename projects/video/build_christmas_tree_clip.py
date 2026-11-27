import subprocess
import os

OUT_DIR = "projects/video/hot-trend-christmas-tree"
RAW_FILE = "projects/video/showcase-tesvid/raw/sample_ref.mp4"
os.makedirs(OUT_DIR, exist_ok=True)

VOICE = "vi-VN-NamMinhNeural"
RATE = "+20%"

script_text = (
    "Mẫu cây thông Noel clicker đang hot rần rần mùa Giáng Sinh năm nay, xưởng BaSa ba đê vừa lên máy in thử! "
    "Bóc ngay từ bàn in ra là bấm được liền, bên trong là lõi nút phím cơ gõ nảy tanh tách bao đã tai! "
    "Từng chi tiết cây thông và ngôi sao vàng tách màu cực sắc nét, để bàn làm việc hay làm quà tặng Noel thì hết nước chấm. "
    "Bạn muốn xưởng in mẫu Noel nào tiếp theo? Comment bên dưới hoặc ghé BaSa in ba đê chấm com nhé!"
)

# 1. Generate Voiceover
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

res = subprocess.run([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", f"{OUT_DIR}/voice.mp3"
], capture_output=True, text=True, check=True)
voice_dur = float(res.stdout.strip())
print(f"Voice duration: {voice_dur:.2f}s")

# 2. Cut segments from sample_ref.mp4 (duration = 18.9s)
# Total target duration: 18.8s
# Clip 1: Bóc từ bàn in & bấm clicker (0s - 7.5s)
# Clip 2: Trên tay bấm & xoay (7.5s - 13.0s)
# Clip 3: 5 cây thông Noel xếp hàng nhảy múa (13.0s - 18.8s)

print("2. Writing ASS subtitles...")
ass_content = """[Script Info]
Title: BaSa3D Christmas Tree Clicker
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
Dialogue: 0,0:00:00.00,0:00:19.00,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Static Product Name
Dialogue: 1,0:00:00.00,0:00:19.00,ProductTitle,,0,0,0,,{\\c&H00FFFF&}CÂY THÔNG CLICKER{\\c} • MẪU HOT NOEL

; Compact Subtitles
Dialogue: 2,0:00:00.10,0:00:05.50,Subtitle,,0,0,0,,Mẫu cây thông Noel clicker {\\c&H00FFFF&}hot rần rần mùa Giáng Sinh{\\c},\\nxưởng BaSa3D vừa lên máy in thử!
Dialogue: 2,0:00:05.50,0:00:10.50,Subtitle,,0,0,0,,Bóc ngay từ bàn in ra là bấm được liền,\\nbên trong là {\\c&H00FFFF&}lõi nút phím cơ{\\c} nảy tanh tách!
Dialogue: 2,0:00:10.50,0:00:15.00,Subtitle,,0,0,0,,Từng chi tiết tách màu sắc nét, để bàn làm việc\\nhay làm {\\c&H00FFFF&}quà tặng Noel{\\c} thì hết nước chấm.
Dialogue: 2,0:00:15.00,0:00:18.80,Subtitle,,0,0,0,,{\\c&H00FFFF&}Bạn muốn in mẫu Noel nào tiếp theo?{\\c}\\nComment bên dưới hoặc ghé BaSaIn3D.com nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("3. Mixing audio & burning video with EBU R128 loudness normalization...")
# Keep native clicking Foley audio at 0.6 volume + voice at 1.25, normalized with loudnorm
audio_mix_filter = (
    "[0:a]volume=0.55[native];"
    "[1:a]volume=1.3[voice];"
    "[native][voice]amix=inputs=2:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

out_video = f"{OUT_DIR}/video_hot_trend_cay_thong_noel.mp4"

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
    "-t", "18.8",
    out_video
], check=True)

print("Video rendered!")

# 4. Extract Preview Grid (6 frames: 2s, 5s, 8s, 11s, 14s, 17s)
print("4. Extracting preview grid...")
timestamps = [2, 5, 8, 11, 14, 17]
for i, ts in enumerate(timestamps):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/frame_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_1.jpg",
    "-i", f"{OUT_DIR}/frame_2.jpg",
    "-i", f"{OUT_DIR}/frame_3.jpg",
    "-i", f"{OUT_DIR}/frame_4.jpg",
    "-i", f"{OUT_DIR}/frame_5.jpg",
    "-i", f"{OUT_DIR}/frame_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/cay_thong_preview_grid.jpg"
], check=True)

print("All done!")
