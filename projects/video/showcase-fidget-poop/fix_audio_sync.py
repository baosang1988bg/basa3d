import os
import subprocess

RAW_DIR = "projects/video/showcase-tesvid/raw"
OUT_DIR = "projects/video/showcase-fidget-poop"

print("Cutting synced segments...")

# Seg 1: clip3 (clicking poop) - Keep native audio synced 1:1
subprocess.run([
    "ffmpeg", "-y", "-ss", "1.0", "-t", "6.0",
    "-i", f"{RAW_DIR}/1795749560794_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/sync_seg1.mp4"
], check=True)

# Seg 2: clip4 (parts layout)
subprocess.run([
    "ffmpeg", "-y", "-ss", "2.5", "-t", "4.1",
    "-i", f"{RAW_DIR}/1795749560823_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/sync_seg2.mp4"
], check=True)

# Seg 3: clip2 (assembly)
subprocess.run([
    "ffmpeg", "-y", "-ss", "10.0", "-t", "5.1",
    "-i", f"{RAW_DIR}/1795749560782_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/sync_seg3.mp4"
], check=True)

# Seg 4: clip1 (printer)
subprocess.run([
    "ffmpeg", "-y", "-ss", "3.0", "-t", "5.3",
    "-i", f"{RAW_DIR}/1795749560752_8998294973753641468_8998294973753641468.mp4",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    f"{OUT_DIR}/sync_seg4.mp4"
], check=True)

# Seg 5: Image with silent audio
subprocess.run([
    "ffmpeg", "-y", "-loop", "1",
    "-i", f"{RAW_DIR}/1795749560851_8998294973753641468_8998294973753641468_7c931bf54d8289b1d6f0a4745a53508e.jpg",
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
    "-t", "5.8", "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-shortest",
    f"{OUT_DIR}/sync_seg5.mp4"
], check=True)

print("Concatenating synchronized segments...")
with open(f"{OUT_DIR}/sync_concat.txt", "w") as f:
    for i in range(1, 6):
        f.write(f"file 'sync_seg{i}.mp4'\n")

subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0",
    "-i", "sync_concat.txt", "-c", "copy", "sync_combined.mp4"
], cwd=OUT_DIR, check=True)

print("Mixing voiceover with 100% synchronized native Foley audio...")
# Mix voiceover with native ambient sounds
subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/sync_combined.mp4",
    "-i", f"{OUT_DIR}/voice.mp3",
    "-filter_complex",
    "[0:a]volume=0.8[native_asmr];"
    "[1:a]volume=1.3[vocal];"
    "[native_asmr][vocal]amix=inputs=2:duration=first:dropout_transition=1[aout]",
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/showcase_subtitles.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-shortest",
    f"{OUT_DIR}/video_showcase_emoji_fidget.mp4"
], check=True)

print("Synced showcase video rendered successfully!")
