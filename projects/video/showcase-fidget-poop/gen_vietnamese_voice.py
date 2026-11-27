import asyncio
import edge_tts
import subprocess
import os

OUT_DIR = "projects/video/showcase-fidget-poop"
VOICE = "vi-VN-NamMinhNeural"
RATE = "+20%"

script_lines = [
    "Bạn đang bị stress khi làm việc?",
    "Bấm thử em Emoji siêu đáng yêu này đi, bao đã tai luôn!",
    "Nhìn vui nhộn vậy thôi, nhưng bên trong là nút bấm phím cơ thật một trăm phần trăm, gõ nảy tanh tách!",
    "Từng chi tiết được in ba đê chuẩn xác, mắt miệng tách màu rõ nét, lắp ráp chỉ mất vài giây là xong.",
    "Toàn bộ được sản xuất bằng nhựa cao cấp tại xưởng BaSa ba đê, bề mặt bóng mịn, bền bỉ cực kỳ.",
    "Vừa làm móc khóa vừa xả stress cực cuốn.",
    "Ghé ngay BaSa in ba đê chấm com để đặt in ngay nhé!"
]

full_text = " ".join(script_lines)

async def main():
    print("Generating pure Vietnamese voice...")
    comm = edge_tts.Communicate(full_text, VOICE, rate=RATE)
    await comm.save(f"{OUT_DIR}/voice_pure_vn.mp3")
    print("Voice generated successfully!")

asyncio.run(main())

res = subprocess.run([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", f"{OUT_DIR}/voice_pure_vn.mp3"
], capture_output=True, text=True, check=True)
dur = float(res.stdout.strip())
print(f"Total pure VN voice duration: {dur:.2f} seconds")
