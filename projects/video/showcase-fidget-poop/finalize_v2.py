import subprocess
import os

OUT_DIR = "projects/video/showcase-fidget-poop"

print("Mixing audio & burning subtitles...")

filter_complex = (
    # Extract native audio from clip 1, fade out at 8s, pad with silence to 38s
    "[1:a]afade=t=out:st=8.0:d=1.0,apad=whole_dur=38,volume=0.85[native_asmr];"
    "[2:a]volume=1.35[vocal];"
    "[native_asmr][vocal]amix=inputs=2:duration=first:dropout_transition=1[aout]"
)

out_video = f"{OUT_DIR}/video_showcase_emoji_fidget_v2.mp4"

subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/v2_transitions.mp4",
    "-i", f"{OUT_DIR}/v2_clip1.mp4",
    "-i", f"{OUT_DIR}/dual_voice.mp3",
    "-filter_complex", filter_complex,
    "-map", "0:v",
    "-map", "[aout]",
    "-vf", f"ass={OUT_DIR}/showcase_v2.ass",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-t", "37.0",
    out_video
], check=True)

print("Video v2 rendered successfully!")

# Extract preview frames
print("Generating preview grid...")
timestamps = [2, 5, 12, 19, 25, 33]
for i, ts in enumerate(timestamps):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(ts),
        "-i", out_video,
        "-frames:v", "1",
        "-q:v", "2",
        f"{OUT_DIR}/frame_v2_{i+1}.jpg"
    ], check=True)

# 3x2 grid with tile filter
subprocess.run([
    "ffmpeg", "-y",
    "-i", f"{OUT_DIR}/frame_v2_1.jpg",
    "-i", f"{OUT_DIR}/frame_v2_2.jpg",
    "-i", f"{OUT_DIR}/frame_v2_3.jpg",
    "-i", f"{OUT_DIR}/frame_v2_4.jpg",
    "-i", f"{OUT_DIR}/frame_v2_5.jpg",
    "-i", f"{OUT_DIR}/frame_v2_6.jpg",
    "-filter_complex",
    "[0][1][2]hstack=inputs=3[top];"
    "[3][4][5]hstack=inputs=3[bottom];"
    "[top][bottom]vstack=inputs=2,scale=1080:-1[out]",
    "-map", "[out]",
    f"{OUT_DIR}/showcase_preview_grid_v2.jpg"
], check=True)

print("Preview grid generated successfully!")
