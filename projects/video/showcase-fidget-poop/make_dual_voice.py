import asyncio
import edge_tts
import os
import subprocess

OUT_DIR = "projects/video/showcase-fidget-poop/audio_parts"
os.makedirs(OUT_DIR, exist_ok=True)

VOICE_VN = "vi-VN-NamMinhNeural"
VOICE_EN = "en-GB-RyanNeural"  # British English male voice

# Segments to generate
parts = [
    # (id, voice, rate, text)
    ("01_vn", VOICE_VN, "+20%", "Bạn đang căng thẳng khi làm việc? Thử ngay em"),
    ("02_en", VOICE_EN, "+5%", "Emoji Fidget Clicker"),
    ("03_vn", VOICE_VN, "+20%", "siêu đáng yêu này đi, bao đã tai luôn! Nhìn vui nhộn vậy thôi nhưng bên trong là"),
    ("04_en", VOICE_EN, "+5%", "Mechanical Switch"),
    ("05_vn", VOICE_VN, "+20%", "thật một trăm phần trăm, gõ nảy tanh tách! Từng chi tiết được in ba đê chuẩn xác, mắt miệng tách màu rõ nét, lắp ráp chỉ mất vài giây là xong."),
    ("06_vn", VOICE_VN, "+20%", "Toàn bộ được sản xuất bằng nhựa cao cấp tại xưởng BaSa ba đê, bề mặt bóng mịn, bền bỉ cực kỳ."),
    ("07_vn", VOICE_VN, "+20%", "Vừa làm móc khóa vừa xả stress cực cuốn."),
    ("08_en", VOICE_EN, "+5%", "Custom 3D Printing at BaSa3D."),
    ("09_vn", VOICE_VN, "+20%", "Ghé ngay BaSa3D chấm com để đặt in ngay nhé!"),
]

async def gen_all():
    for name, voice, rate, text in parts:
        out_path = f"{OUT_DIR}/{name}.mp3"
        print(f"Generating {name} ({voice}): {text}")
        comm = edge_tts.Communicate(text, voice, rate=rate)
        await comm.save(out_path)

asyncio.run(gen_all())
print("All audio snippets generated!")
