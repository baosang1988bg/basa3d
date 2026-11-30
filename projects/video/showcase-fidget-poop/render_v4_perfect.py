import subprocess
import os
import shutil

OUT_DIR = "projects/video/showcase-fidget-poop"

# 1. Update Subtitles (.ass)
# - Top Header: STATIC "EMOJI CLICKER" throughout the entire video. NO jumping, NO changes.
# - Bottom Subtitle: Compact, small (Fontsize 24), positioned in bottom safe zone (MarginV 110), leaving the middle 100% clear.
ass_content = """[Script Info]
Title: BaSa3D Clean TikTok Style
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
; Watermark (Bottom edge)
Dialogue: 0,0:00:00.00,0:00:27.60,Watermark,,0,0,0,,{\\c&H00D7FF&}BaSaIn3D.com{\\c&HFFFFFF&} • In 3D & Báo Giá Tức Thì

; Top Static Product Name - Completely steady throughout the entire video!
Dialogue: 1,0:00:00.00,0:00:27.60,ProductTitle,,0,0,0,,{\\c&H00FFFF&}EMOJI CLICKER{\\c} • PHÍM CƠ IN 3D

; Compact, Non-intrusive Subtitles
Dialogue: 2,0:00:00.10,0:00:02.24,Subtitle,,0,0,0,,Bạn đang căng thẳng khi làm việc?
Dialogue: 2,0:00:02.24,0:00:06.33,Subtitle,,0,0,0,,Bấm thử em {\\c&H00FFFF&}Emoji đáng yêu{\\c} này đi, bao đã tai luôn!
Dialogue: 2,0:00:06.33,0:00:11.39,Subtitle,,0,0,0,,Bên trong là {\\c&H00FFFF&}nút bấm phím cơ thật 100%{\\c}, gõ nảy tanh tách!
Dialogue: 2,0:00:11.39,0:00:16.57,Subtitle,,0,0,0,,Từng chi tiết được in 3D chuẩn xác, {\\c&H00FFFF&}lắp ráp chỉ mất vài giây{\\c}!
Dialogue: 2,0:00:16.57,0:00:21.89,Subtitle,,0,0,0,,Sản xuất bằng nhựa cao cấp tại {\\c&H00FFFF&}xưởng BaSa3D{\\c}, bề mặt bóng mịn bền bỉ.
Dialogue: 2,0:00:21.89,0:00:24.49,Subtitle,,0,0,0,,Vừa làm móc khóa vừa xả stress cực cuốn.
Dialogue: 2,0:00:24.49,0:00:27.55,Subtitle,,0,0,0,,{\\c&H00FFFF&}Ghé ngay BaSaIn3D.com để đặt in nhé!{\\c}
"""

with open(f"{OUT_DIR}/showcase_v4.ass", "w", encoding="utf-8") as f:
    f.write(ass_content)

print("1. Subtitles updated with compact, static style.")

# 2. Synchronized & Leveled Audio
# - Clean Foley click audio from clip 1 (0-6.25s) with smooth fade-out.
# - Voiceover mixed with constant volume.
# - Subtle soft transition whooshes (volume 0.18, very gentle, no harsh volume jumps).
# - Pass the combined audio through loudnorm / dynaudnorm to ensure 100% constant, broadcast-standard loudness!

print("2. Normalizing and mixing audio with dynaudnorm + loudnorm...")

# Pre-render gentle whoosh
subprocess.run([
    "ffmpeg", "-y", "-f", "lavfi",
    "-i", "anoisesrc=d=0.3:c=pink,bandpass=f=900:w=600,afade=t=in:ss=0:d=0.08,afade=t=out:st=0.12:d=0.18,volume=0.2",
    f"{OUT_DIR}/soft_whoosh.wav"
], check=True)

audio_mix_filter = (
    # Native Foley click audio (0-6s), normalized gently
    "[1:a]afade=t=out:st=5.8:d=0.5,apad=whole_dur=28,volume=0.75[native];"
    # Pure VN Voice
    "[2:a]volume=1.25[voice];"
    # Soft Whooshes at transitions
    "[3:a]adelay=6150|6150,volume=0.15[w1];"
    "[3:a]adelay=11300|11300,volume=0.15[w2];"
    "[3:a]adelay=16450|16450,volume=0.15[w3];"
    "[3:a]adelay=21700|21700,volume=0.15[w4];"
    "[native][voice][w1][w2][w3][w4]amix=inputs=6:duration=first:normalize=0[mixed];"
    # EBU R128 Loudness Normalization to keep total audio volume perfectly consistent (-16 LUFS, true peak -1.5)
    "[mixed]loudnorm=I=-16:TP=-1.5:LRA=7[aout]"
)

out_v4 = f"{OUT_DIR}/video_showcase_emoji_fidget.mp4"
out_v4_copy = f"{OUT_DIR}/video_showcase_emoji_fidget_v4.mp4"

print("3. Burning video with new subtitle & leveled audio...")
subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v3_transitions.mp4",
    "-i", f"{OUT_DIR}/v3_clip1.mp4",
    "-i", f"{OUT_DIR}/voice_pure_vn.mp3",
    "-i", f"{OUT_DIR}/soft_whoosh.wav",
    "-filter_complex", audio_mix_filter,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/showcase_v4.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "27.6",
    out_v4
], check=True)

shutil.copyfile(out_v4, out_v4_copy)
print("Video rendered successfully!")

# 4. Extract Preview Grid (6 frames: 2s, 6.3s, 9s, 13s, 18s, 24s)
print("4. Extracting preview grid...")
timestamps = [2, 6.3, 9, 13, 18, 24]
for i, ts in enumerate(timestamps):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_v4,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/frame_v4_{i+1}.jpg"
    ], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_v4_1.jpg",
    "-i", f"{OUT_DIR}/frame_v4_2.jpg",
    "-i", f"{OUT_DIR}/frame_v4_3.jpg",
    "-i", f"{OUT_DIR}/frame_v4_4.jpg",
    "-i", f"{OUT_DIR}/frame_v4_5.jpg",
    "-i", f"{OUT_DIR}/frame_v4_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/showcase_preview_grid_v4.jpg"
], check=True)

print("Preview grid v4 generated!")
