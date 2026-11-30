import subprocess
import os

OUT_DIR = "projects/video/showcase-fidget-poop"
RAW_DIR = "projects/video/showcase-tesvid/raw"

print("1. Trimming 5 video segments with exact timings...")
# Total duration = 27.6s
# 4 transitions of 0.35s -> total loss = 4 * 0.35 = 1.4s
# Target offsets:
# c1: 6.6s -> offset1 = 6.6 - 0.35 = 6.25s
# c2: 5.5s -> offset2 = 6.25 + 5.5 - 0.35 = 11.40s
# c3: 5.5s -> offset3 = 11.40 + 5.5 - 0.35 = 16.55s
# c4: 5.6s -> offset4 = 16.55 + 5.6 - 0.35 = 21.80s
# c5: 6.2s -> total = 21.80 + 6.2 - 0.35 = 27.65s

# Clip 1: Clicking fidget (native click audio)
subprocess.run([
    "ffmpeg", "-y", "-ss", "0.5", "-t", "6.6",
    "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/v3_clip1.mp4"
], check=True)

# Clip 2: Parts layout
subprocess.run([
    "ffmpeg", "-y", "-ss", "2.0", "-t", "5.5",
    "-i", f"{RAW_DIR}/1795749560823_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/v3_clip2.mp4"
], check=True)

# Clip 3: Assembly
subprocess.run([
    "ffmpeg", "-y", "-ss", "10.0", "-t", "5.5",
    "-i", f"{RAW_DIR}/1795749560782_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/v3_clip3.mp4"
], check=True)

# Clip 4: Printer
subprocess.run([
    "ffmpeg", "-y", "-ss", "3.0", "-t", "5.6",
    "-i", f"{RAW_DIR}/1795749560752_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    f"{OUT_DIR}/v3_clip4.mp4"
], check=True)

# Clip 5: Photo showcase (trio)
subprocess.run([
    "ffmpeg", "-y", "-loop", "1",
    "-i", f"{RAW_DIR}/1795749560851_8998294973753641468_8998294973753641468_7c931bf54d8289b1d6f0a4745a53508e.jpg",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-t", "6.2",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/v3_clip5.mp4"
], check=True)

print("2. Merging video with visible transitions (fadewhite + smoothleft + circleopen)...")
filter_xfade = (
    "[0:v][1:v]xfade=transition=fadewhite:duration=0.35:offset=6.25[v01];"
    "[v01][2:v]xfade=transition=smoothleft:duration=0.35:offset=11.40[v02];"
    "[v02][3:v]xfade=transition=circleopen:duration=0.35:offset=16.55[v03];"
    "[v03][4:v]xfade=transition=fadewhite:duration=0.35:offset=21.80[vout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v3_clip1.mp4",
    "-i", f"{OUT_DIR}/v3_clip2.mp4",
    "-i", f"{OUT_DIR}/v3_clip3.mp4",
    "-i", f"{OUT_DIR}/v3_clip4.mp4",
    "-i", f"{OUT_DIR}/v3_clip5.mp4",
    "-filter_complex", filter_xfade,
    "-map", "[vout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/v3_transitions.mp4"
], check=True)

print("3. Generating Pop-in animated ASS subtitles...")
ass_content = """[Script Info]
Title: BaSa3D Pop Animated Subtitles
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: 720
PlayResY: 1280

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,Arial,38,&H0000FFFF,&H000000FF,&H00000000,&HB0000000,-1,0,0,0,100,100,0,0,1,4.0,2,8,25,25,120,1
Style: Subtitle,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&HD0000000,-1,0,0,0,100,100,0,0,1,4.5,2.5,2,30,30,175,1
Style: Watermark,Arial,22,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,2.5,1,2,30,30,70,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
; Watermark
Dialogue: 0,0:00:00.00,0:00:27.60,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Headers with pop animation
Dialogue: 1,0:00:00.10,0:00:06.33,Header,,0,0,0,,{\\t(0,180,\\fscx110\\fscy110)\\t(180,320,\\fscx100\\fscy100)}{\\c&H00FFFF&}★ ĐỒ CHƠI XẢ STRESS CỰC TREND ★
Dialogue: 1,0:00:06.33,0:00:11.39,Header,,0,0,0,,{\\t(0,180,\\fscx110\\fscy110)\\t(180,320,\\fscx100\\fscy100)}{\\c&H0055FF&}★ LÕI SWITCH PHÍM CƠ THẬT 100% ★
Dialogue: 1,0:00:11.39,0:00:16.57,Header,,0,0,0,,{\\t(0,180,\\fscx110\\fscy110)\\t(180,320,\\fscx100\\fscy100)}{\\c&H00FF55&}★ LẮP RÁP CỰC DỄ TRONG VÀI GIÂY ★
Dialogue: 1,0:00:16.57,0:00:21.89,Header,,0,0,0,,{\\t(0,180,\\fscx110\\fscy110)\\t(180,320,\\fscx100\\fscy100)}{\\c&H00FFFF&}★ SẢN XUẤT TẠI XƯỞNG BASA3D ★
Dialogue: 1,0:00:21.89,0:00:27.60,Header,,0,0,0,,{\\t(0,180,\\fscx110\\fscy110)\\t(180,320,\\fscx100\\fscy100)}{\\c&H00D7FF&}★ ĐẶT IN NGAY TẠI: BASAIN3D.COM ★

; Subtitles with pop animation and neon highlights
Dialogue: 2,0:00:00.10,0:00:02.24,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Bạn đang căng thẳng khi làm việc?
Dialogue: 2,0:00:02.24,0:00:06.33,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Bấm thử em {\\c&H00FFFF&}Emoji siêu đáng yêu{\\c} này đi,\\n{\\c&H00FFFF&}bao đã tai luôn!{\\c}
Dialogue: 2,0:00:06.33,0:00:11.39,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Nhìn vui nhộn vậy thôi, nhưng bên trong\\nlà {\\c&H00FFFF&}nút bấm phím cơ thật 100%{\\c}, gõ nảy tanh tách!
Dialogue: 2,0:00:11.39,0:00:16.57,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Từng chi tiết được in 3D chuẩn xác,\\n{\\c&H00FFFF&}lắp ráp chỉ mất vài giây{\\c} là xong!
Dialogue: 2,0:00:16.57,0:00:21.89,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Toàn bộ được sản xuất bằng nhựa cao cấp tại {\\c&H00FFFF&}xưởng BaSa3D{\\c},\\nbề mặt bóng mịn, bền bỉ cực kỳ.
Dialogue: 2,0:00:21.89,0:00:24.49,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}Vừa làm móc khóa vừa xả stress cực cuốn.
Dialogue: 2,0:00:24.49,0:00:27.55,Subtitle,,0,0,0,,{\\t(0,150,\\fscx110\\fscy110)\\t(150,300,\\fscx100\\fscy100)}{\\c&H00FFFF&}Ghé ngay BaSaIn3D.com để đặt in ngay nhé!{\\c}
"""

with open(f"{OUT_DIR}/showcase_v3.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("4. Mixing audio (Click Foley + Whoosh Swooshes at transitions + Pure VN Voice)...")
# Generate whoosh swooshes at 6.25s, 11.40s, 16.55s, 21.80s
# Create a 0.3s whoosh
subprocess.run([
    "ffmpeg", "-y", "-f", "lavfi",
    "-i", "anoisesrc=d=0.35:c=white,bandpass=f=1200:w=800,afade=t=in:ss=0:d=0.1,afade=t=out:st=0.15:d=0.2,volume=0.45",
    f"{OUT_DIR}/whoosh.wav"
], check=True)

# Build audio mix filter
audio_filter = (
    # Native Foley from clip 1 (0-6.25s)
    "[1:a]afade=t=out:st=5.8:d=0.5,apad=whole_dur=28,volume=0.85[native];"
    # Pure VN Voice
    "[2:a]volume=1.3[voice];"
    # Whooshes delayed at transition timestamps
    "[3:a]adelay=6150|6150,volume=0.5[w1];"
    "[3:a]adelay=11300|11300,volume=0.5[w2];"
    "[3:a]adelay=16450|16450,volume=0.5[w3];"
    "[3:a]adelay=21700|21700,volume=0.5[w4];"
    "[native][voice][w1][w2][w3][w4]amix=inputs=6:duration=first:dropout_transition=1[aout]"
)

out_v3 = f"{OUT_DIR}/video_showcase_emoji_fidget.mp4"
out_v3_copy = f"{OUT_DIR}/video_showcase_emoji_fidget_v3.mp4"

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v3_transitions.mp4",
    "-i", f"{OUT_DIR}/v3_clip1.mp4",
    "-i", f"{OUT_DIR}/voice_pure_vn.mp3",
    "-i", f"{OUT_DIR}/whoosh.wav",
    "-filter_complex", audio_filter,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/showcase_v3.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "27.6",
    out_v3
], check=True)

# Copy to v3 as well
import shutil
shutil.copyfile(out_v3, out_v3_copy)

print("5. Generating preview grid...")
# Extract frames around transitions to show the actual transition in action!
# 2s (clip1), 6.3s (fadewhite transition), 9s (clip2 parts), 11.5s (smoothleft transition), 14s (clip3 assembly), 19s (clip4 printer)
timestamps = [2, 6.3, 9, 11.5, 14, 19]
for i, ts in enumerate(timestamps):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_v3,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/frame_v3_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_v3_1.jpg",
    "-i", f"{OUT_DIR}/frame_v3_2.jpg",
    "-i", f"{OUT_DIR}/frame_v3_3.jpg",
    "-i", f"{OUT_DIR}/frame_v3_4.jpg",
    "-i", f"{OUT_DIR}/frame_v3_5.jpg",
    "-i", f"{OUT_DIR}/frame_v3_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/showcase_preview_grid_v3.jpg"
], check=True)

print("Everything rendered successfully!")
