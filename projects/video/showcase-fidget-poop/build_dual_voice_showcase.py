import asyncio
import edge_tts
import os
import subprocess
import json

OUT_DIR = "projects/video/showcase-fidget-poop"
PARTS_DIR = f"{OUT_DIR}/audio_parts"
RAW_DIR = "projects/video/showcase-tesvid/raw"
os.makedirs(PARTS_DIR, exist_ok=True)

VOICE_VN = "vi-VN-NamMinhNeural"
VOICE_EN = "en-GB-RyanNeural"  # Deep, punchy British English voice

# Audio segments
parts = [
    ("01_vn", VOICE_VN, "+20%", "Bạn đang căng thẳng khi làm việc? Thử ngay em..."),
    ("02_en", VOICE_EN, "+5%", "Emoji Fidget Clicker!"),
    ("03_vn", VOICE_VN, "+20%", "siêu đáng yêu này đi, bao đã tai luôn!"),
    ("04_vn", VOICE_VN, "+20%", "Nhìn vui nhộn vậy thôi, nhưng bên trong là..."),
    ("05_en", VOICE_EN, "+5%", "Mechanical Keyboard Switch!"),
    ("06_vn", VOICE_VN, "+20%", "thật một trăm phần trăm, gõ nảy tanh tách!"),
    ("07_vn", VOICE_VN, "+20%", "Từng chi tiết được in ba đê chuẩn xác, mắt miệng tách màu rõ nét, lắp ráp chỉ mất vài giây là xong."),
    ("08_vn", VOICE_VN, "+20%", "Toàn bộ được sản xuất bằng nhựa cao cấp tại xưởng BaSa ba đê, bề mặt bóng mịn, bền bỉ cực kỳ."),
    ("09_vn", VOICE_VN, "+20%", "Vừa làm móc khóa vừa xả stress cực cuốn."),
    ("10_en", VOICE_EN, "+5%", "Custom 3D Printing at BaSa3D."),
    ("11_vn", VOICE_VN, "+20%", "Ghé ngay BaSa3D chấm com để đặt in ngay nhé!"),
]

async def gen_all():
    for name, voice, rate, text in parts:
        out_path = f"{PARTS_DIR}/{name}.mp3"
        print(f"Generating {name} ({voice})...")
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice, rate=rate)
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 1000:
                    break
            except Exception as e:
                print(f"  Attempt {attempt+1} failed: {e}")
                await asyncio.sleep(1)

asyncio.run(gen_all())
print("All audio pieces generated!")

# Concat all audio pieces
audio_list_file = f"{PARTS_DIR}/audio_list.txt"
with open(audio_list_file, "w") as f:
    for name, _, _, _ in parts:
        f.write(f"file '{name}.mp3'\n")

subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0",
    "-i", "audio_list.txt",
    "-c", "copy", f"../dual_voice.mp3"
], cwd=PARTS_DIR, check=True)

# Check total duration of dual_voice.mp3
res = subprocess.run([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", f"{OUT_DIR}/dual_voice.mp3"
], capture_output=True, text=True, check=True)
total_dur = float(res.stdout.strip())
print(f"Total voice duration: {total_dur:.2f} seconds")

