import asyncio
import edge_tts
import subprocess
import os
import shutil

OUT_DIR = "projects/video/hot-trend-emoji-clicker"
RAW_DIR = "projects/video/showcase-tesvid/raw"
os.makedirs(OUT_DIR, exist_ok=True)

VOICE = "vi-VN-NamMinhNeural"
RATE = "+20%"

script_text = (
    "Mẫu đồ chơi cơ cấu đang hot rần rần trên Douyin tuần này, xưởng BaSa ba đê vừa lên máy in thử! "
    "Nhìn vui nhộn vậy thôi, nhưng bên trong là nút bấm phím cơ thật một trăm phần trăm, gõ nảy tanh tách cực đã tai! "
    "Từng chi tiết được thiết kế mô đun chuẩn xác, mắt miệng tách màu rõ nét, lắp ráp chỉ mất vài giây là xong. "
    "Toàn bộ được sản xuất bằng nhựa cao cấp tại xưởng BaSa ba đê, bề mặt bóng mịn, bền bỉ cực kỳ. "
    "Vừa làm móc khóa vừa xả stress cực cuốn. Bạn muốn xưởng in mẫu trend nào tiếp theo? Comment bên dưới hoặc ghé BaSa in ba đê chấm com nhé!"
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

# 2. Trimming video segments
# Total duration ~ 26.5s
# Transitions at 6.0s, 11.2s, 16.3s, 21.4s (4 transitions of 0.35s)
print("2. Trimming video clips...")

# Clip 1: Clicking fidget with native Foley audio (6.35s)
subprocess.run([
    "ffmpeg", "-y", "-ss", "0.5", "-t", "6.35",
    "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/clip1.mp4"
], check=True)

# Clip 2: Parts layout (5.55s)
subprocess.run([
    "ffmpeg", "-y", "-ss", "2.0", "-t", "5.55",
    "-i", f"{RAW_DIR}/1795749560823_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/clip2.mp4"
], check=True)

# Clip 3: Assembly (5.45s)
subprocess.run([
    "ffmpeg", "-y", "-ss", "10.0", "-t", "5.45",
    "-i", f"{RAW_DIR}/1795749560782_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/clip3.mp4"
], check=True)

# Clip 4: Bambu Lab printer (5.45s)
subprocess.run([
    "ffmpeg", "-y", "-ss", "3.0", "-t", "5.45",
    "-i", f"{RAW_DIR}/1795749560752_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/clip4.mp4"
], check=True)

# Clip 5: Photo showcase (5.5s)
subprocess.run([
    "ffmpeg", "-y", "-loop", "1",
    "-i", f"{RAW_DIR}/1795749560851_8998294973753641468_8998294973753641468_7c931bf54d8289b1d6f0a4745a53508e.jpg",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-t", "5.5",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/clip5.mp4"
], check=True)

# 3. Transitions (xfade)
print("3. Applying transitions...")
# c1: 6.35s -> offset1 = 6.00s
# c2: 5.55s -> offset2 = 6.00 + 5.55 - 0.35 = 11.20s
# c3: 5.45s -> offset3 = 11.20 + 5.45 - 0.35 = 16.30s
# c4: 5.45s -> offset4 = 16.30 + 5.45 - 0.35 = 21.40s
# c5: 5.50s -> total = 21.40 + 5.50 - 0.35 = 26.55s
filter_xfade = (
    "[0:v][1:v]xfade=transition=fadewhite:duration=0.35:offset=6.00[v01];"
    "[v01][2:v]xfade=transition=smoothleft:duration=0.35:offset=11.20[v02];"
    "[v02][3:v]xfade=transition=circleopen:duration=0.35:offset=16.30[v03];"
    "[v03][4:v]xfade=transition=fadewhite:duration=0.35:offset=21.40[vout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/clip1.mp4",
    "-i", f"{OUT_DIR}/clip2.mp4",
    "-i", f"{OUT_DIR}/clip3.mp4",
    "-i", f"{OUT_DIR}/clip4.mp4",
    "-i", f"{OUT_DIR}/clip5.mp4",
    "-filter_complex", filter_xfade,
    "-map", "[vout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/transitions.mp4"
], check=True)

# 4. Generate Subtitles ASS
print("4. Writing ASS subtitles...")
ass_content = """[Script Info]
Title: BaSa3D Hot Trend Douyin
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
Dialogue: 0,0:00:00.00,0:00:26.50,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Static Product Name
Dialogue: 1,0:00:00.00,0:00:26.50,ProductTitle,,0,0,0,,{\\c&H00FFFF&}EMOJI CLICKER{\\c} • MẪU HOT DOUYIN

; Compact, Clean Subtitles
Dialogue: 2,0:00:00.10,0:00:06.00,Subtitle,,0,0,0,,Mẫu đồ chơi cơ cấu {\\c&H00FFFF&}hot rần rần trên Douyin{\\c},\\nxưởng BaSa3D vừa lên máy in thử!
Dialogue: 2,0:00:06.00,0:00:11.20,Subtitle,,0,0,0,,Bên trong là {\\c&H00FFFF&}nút bấm phím cơ thật 100%{\\c},\\ngõ nảy tanh tách cực đã tai!
Dialogue: 2,0:00:11.20,0:00:16.30,Subtitle,,0,0,0,,Từng chi tiết được thiết kế mô đun chuẩn xác,\\n{\\c&H00FFFF&}lắp ráp chỉ mất vài giây{\\c} là xong.
Dialogue: 2,0:00:16.30,0:00:21.40,Subtitle,,0,0,0,,Sản xuất bằng nhựa cao cấp tại {\\c&H00FFFF&}xưởng BaSa3D{\\c},\\nbề mặt bóng mịn, bền bỉ cực kỳ.
Dialogue: 2,0:00:21.40,0:00:26.50,Subtitle,,0,0,0,,{\\c&H00FFFF&}Bạn muốn in mẫu trend nào tiếp theo?{\\c}\\nComment bên dưới hoặc ghé BaSaIn3D.com nhé!
"""

with open(f"{OUT_DIR}/subtitles.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

# 5. Audio Normalization & Mixing
print("5. Audio mixing & EBU R128 loudness normalization...")
subprocess.run([
    "ffmpeg", "-y", "-f", "lavfi",
    "-i", "anoisesrc=d=0.3:c=pink,bandpass=f=900:w=600,afade=t=in:ss=0:d=0.08,afade=t=out:st=0.12:d=0.18,volume=0.2",
    f"{OUT_DIR}/soft_whoosh.wav"
], check=True)

audio_mix_filter = (
    "[1:a]afade=t=out:st=5.6:d=0.4,apad=whole_dur=27,volume=0.75[native];"
    "[2:a]volume=1.25[voice];"
    "[3:a]adelay=5900|5900,volume=0.15[w1];"
    "[3:a]adelay=11100|11100,volume=0.15[w2];"
    "[3:a]adelay=16200|16200,volume=0.15[w3];"
    "[3:a]adelay=21300|21300,volume=0.15[w4];"
    "[native][voice][w1][w2][w3][w4]amix=inputs=6:duration=first:normalize=0[mixed];"
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

out_video = f"{OUT_DIR}/video_hot_trend_douyin_clicker.mp4"

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/transitions.mp4",
    "-i", f"{OUT_DIR}/clip1.mp4",
    "-i", f"{OUT_DIR}/voice.mp3",
    "-i", f"{OUT_DIR}/soft_whoosh.wav",
    "-filter_complex", audio_mix_filter,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/subtitles.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "26.5",
    out_video
], check=True)

print("Video rendered!")

# 6. Extract Preview Grid (6 frames: 2s, 6s, 8.5s, 13s, 18s, 23s)
print("6. Extracting preview grid...")
timestamps = [2, 6, 8.5, 13, 18, 23]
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
    f"{OUT_DIR}/hot_trend_preview_grid.jpg"
], check=True)

print("Complete!")
