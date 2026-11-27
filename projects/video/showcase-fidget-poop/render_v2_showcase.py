import subprocess
import os

OUT_DIR = "projects/video/showcase-fidget-poop"
RAW_DIR = "projects/video/showcase-tesvid/raw"

print("1. Trimming individual video clips...")

# Clip 1: Clicking fidgets (raw 1795749560794...) - 9.0s
# From ss=0.5 to t=9.0
subprocess.run([
    "ffmpeg", "-y", "-ss", "0.5", "-t", "9.0",
    "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/v2_clip1.mp4"
], check=True)

# Clip 2: Parts layout (raw 1795749560823...) - 8.5s
# From ss=1.0 to t=8.5
subprocess.run([
    "ffmpeg", "-y", "-ss", "1.0", "-t", "8.5",
    "-i", f"{RAW_DIR}/1795749560823_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/v2_clip2.mp4"
], check=True)

# Clip 3: Assembly (raw 1795749560782...) - 5.7s
# From ss=9.5 to t=5.7
subprocess.run([
    "ffmpeg", "-y", "-ss", "9.5", "-t", "5.7",
    "-i", f"{RAW_DIR}/1795749560782_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/v2_clip3.mp4"
], check=True)

# Clip 4: Printer in action (raw 1795749560752...) - 5.8s
# From ss=3.0 to t=5.8
subprocess.run([
    "ffmpeg", "-y", "-ss", "3.0", "-t", "5.8",
    "-i", f"{RAW_DIR}/1795749560752_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/v2_clip4.mp4"
], check=True)

# Clip 5: Photo showcase (trio emojis) with slight zoom - 9.8s
subprocess.run([
    "ffmpeg", "-y", "-loop", "1",
    "-i", f"{RAW_DIR}/1795749560851_8998294973753641468_8998294973753641468_7c931bf54d8289b1d6f0a4745a53508e.jpg",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30",
    "-t", "9.8",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/v2_clip5.mp4"
], check=True)

print("2. Applying xfade transitions across 5 video clips...")
# Offsets:
# c1: 9.0s -> offset1 = 9.0 - 0.4 = 8.6s (trans: smoothleft)
# c2: 8.5s -> offset2 = 8.6 + 8.5 - 0.4 = 16.7s (trans: fade)
# c3: 5.7s -> offset3 = 16.7 + 5.7 - 0.4 = 22.0s (trans: circleopen)
# c4: 5.8s -> offset4 = 22.0 + 5.8 - 0.4 = 27.4s (trans: smoothleft)
# c5: 9.8s -> total = 27.4 + 9.8 - 0.4 = 36.8s
filter_xfade = (
    "[0:v][1:v]xfade=transition=smoothleft:duration=0.4:offset=8.6[v01];"
    "[v01][2:v]xfade=transition=fade:duration=0.4:offset=16.7[v02];"
    "[v02][3:v]xfade=transition=circleopen:duration=0.4:offset=22.0[v03];"
    "[v03][4:v]xfade=transition=smoothleft:duration=0.4:offset=27.4[vout]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v2_clip1.mp4",
    "-i", f"{OUT_DIR}/v2_clip2.mp4",
    "-i", f"{OUT_DIR}/v2_clip3.mp4",
    "-i", f"{OUT_DIR}/v2_clip4.mp4",
    "-i", f"{OUT_DIR}/v2_clip5.mp4",
    "-filter_complex", filter_xfade,
    "-map", "[vout]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    f"{OUT_DIR}/v2_transitions.mp4"
], check=True)

print("Transitions rendered!")
