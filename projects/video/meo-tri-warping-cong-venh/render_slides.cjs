const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const logoBase64 = fs.readFileSync(path.resolve(__dirname, '../../../public/brand/basa3d-logo-full.png')).toString('base64');
const bannerBase64 = fs.readFileSync(path.resolve(__dirname, '../../../public/brand/home-banner-1200.webp')).toString('base64');

const slides = [
  {
    name: 'scene1_hook.png',
    duration: 5.1,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #1e1b4b 0%, #0f172a 60%, #030712 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 120px 80px 200px; box-sizing: border-box; position: relative;">
        <!-- Header Badge -->
        <div style="background: rgba(239, 68, 68, 0.2); border: 2px solid #ef4444; color: #fca5a5; padding: 16px 36px; border-radius: 9999px; font-size: 34px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">
          ⚠️ SỰ CỐ IN 3D PHỔ BIẾN NHẤT
        </div>

        <!-- Main Graphic / Illustration -->
        <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
          <div style="font-size: 72px; font-weight: 900; text-align: center; line-height: 1.2; margin-bottom: 30px; text-shadow: 0 4px 20px rgba(0,0,0,0.8);">
            IN 10 TIẾNG...<br>
            <span style="color: #facc15; font-size: 84px; text-decoration: underline;">BỊ CONG ĐÁY? 🤬</span>
          </div>

          <!-- SVG Graphic of Warped Print -->
          <div style="width: 800px; height: 550px; background: rgba(30, 41, 59, 0.7); border: 3px solid rgba(255,255,255,0.1); border-radius: 36px; padding: 40px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.6);">
            <svg width="680" height="340" viewBox="0 0 680 340" fill="none">
              <!-- Bed Plate -->
              <rect x="40" y="260" width="600" height="24" rx="6" fill="#475569" stroke="#94a3b8" stroke-width="4"/>
              <text x="340" y="315" fill="#94a3b8" font-size="24" font-weight="700" text-anchor="middle">BÀN IN PEI (BUILD PLATE)</text>
              
              <!-- Warped Printed Object -->
              <!-- Left side lifted up curve, right side flat on bed -->
              <path d="M 120 180 Q 200 240, 300 260 L 540 260 L 540 100 L 120 100 Z" fill="#3b82f6" stroke="#60a5fa" stroke-width="6"/>
              
              <!-- Red Curve Arrow showing peeling lift -->
              <path d="M 100 280 C 80 230, 90 200, 110 160" stroke="#ef4444" stroke-width="8" stroke-linecap="round" fill="none"/>
              <polygon points="110,145 95,165 125,165" fill="#ef4444"/>

              <!-- Warning Alert Box -->
              <rect x="60" y="30" width="300" height="60" rx="30" fill="#ef4444"/>
              <text x="210" y="70" fill="white" font-size="28" font-weight="900" text-anchor="middle">BONG GÓC (WARPING)</text>
            </svg>
            <div style="font-size: 32px; color: #f87171; font-weight: 700; margin-top: 10px;">
              Góc bị co ngót kéo nhấc bổng khỏi bàn!
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div style="display: flex; align-items: center; gap: 16px; opacity: 0.85;">
          <img src="data:image/png;base64,${logoBase64}" style="height: 60px; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.5));" />
          <span style="font-size: 32px; font-weight: 700; color: #93c5fd;">BaSaIn3D.com • Cẩm Nang In 3D</span>
        </div>
      </div>
    `
  },
  {
    name: 'scene2_cause.png',
    duration: 6.75,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #1e1b4b 0%, #0f172a 60%, #030712 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 120px 80px 200px; box-sizing: border-box;">
        <div style="background: rgba(59, 130, 246, 0.2); border: 2px solid #3b82f6; color: #93c5fd; padding: 16px 36px; border-radius: 9999px; font-size: 34px; font-weight: 800; letter-spacing: 2px;">
          NGUYÊN NHÂN GỐC RỄ
        </div>

        <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
          <div style="font-size: 68px; font-weight: 900; text-align: center; line-height: 1.2; margin-bottom: 40px;">
            VÌ SAO NHỰA BỊ CONG?
          </div>

          <!-- Comparison Cards -->
          <div style="display: flex; gap: 30px; width: 100%; margin-bottom: 30px;">
            <div style="flex: 1; background: rgba(239, 68, 68, 0.15); border: 3px solid #ef4444; border-radius: 28px; padding: 40px 30px; text-align: center;">
              <div style="font-size: 36px; font-weight: 800; color: #fca5a5;">ĐẦU PHUN</div>
              <div style="font-size: 72px; font-weight: 900; color: #ef4444; margin: 16px 0;">210°C</div>
              <div style="font-size: 28px; color: #e2e8f0;">Nhựa nóng chảy giãn nở tối đa</div>
            </div>

            <div style="flex: 1; background: rgba(59, 130, 246, 0.15); border: 3px solid #3b82f6; border-radius: 28px; padding: 40px 30px; text-align: center;">
              <div style="font-size: 36px; font-weight: 800; color: #93c5fd;">PHÒNG LẠNH</div>
              <div style="font-size: 72px; font-weight: 900; color: #38bdf8; margin: 16px 0;">26°C</div>
              <div style="font-size: 28px; color: #e2e8f0;">Gió máy lạnh làm nguội đột ngột</div>
            </div>
          </div>

          <!-- Explanation Banner -->
          <div style="background: rgba(30, 41, 59, 0.85); border: 2px solid rgba(255,255,255,0.15); border-radius: 28px; padding: 36px; width: 100%; box-sizing: border-box; text-align: center;">
            <div style="font-size: 40px; font-weight: 800; color: #facc15; margin-bottom: 12px;">
              ⚡ HIỆN TƯỢNG CO NGÓT NHIỆT
            </div>
            <div style="font-size: 30px; color: #cbd5e1; line-height: 1.4;">
              Các lớp trên nguội nhanh co lại, tạo lực kéo cực mạnh giật bung đáy in ra khỏi bàn!
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; opacity: 0.85;">
          <img src="data:image/png;base64,${logoBase64}" style="height: 60px;" />
          <span style="font-size: 32px; font-weight: 700; color: #93c5fd;">BaSaIn3D.com • Cẩm Nang In 3D</span>
        </div>
      </div>
    `
  },
  {
    name: 'scene3_step1.png',
    duration: 6.75,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #064e3b 0%, #0f172a 60%, #022c22 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 120px 80px 200px; box-sizing: border-box;">
        <div style="background: rgba(34, 197, 94, 0.2); border: 2px solid #22c55e; color: #86efac; padding: 16px 36px; border-radius: 9999px; font-size: 34px; font-weight: 800; letter-spacing: 2px;">
          BƯỚC 1: XỬ LÝ BÀN IN
        </div>

        <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
          <div style="font-size: 68px; font-weight: 900; text-align: center; line-height: 1.2; margin-bottom: 30px;">
            RỬA BÀN PEI BẰNG<br>
            <span style="color: #4ade80; font-size: 80px;">NƯỚC RỬA CHÉN 🧼</span>
          </div>

          <div style="background: rgba(15, 23, 42, 0.85); border: 3px solid rgba(74, 222, 128, 0.3); border-radius: 32px; padding: 48px; width: 100%; box-sizing: border-box; box-shadow: 0 20px 50px rgba(0,0,0,0.5);">
            <div style="display: flex; align-items: center; gap: 24px; margin-bottom: 32px;">
              <div style="background: #22c55e; width: 70px; height: 70px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: 900;">1</div>
              <div style="font-size: 36px; font-weight: 700; color: #f0fdf4;">Loại bỏ 100% dầu mỡ vân tay</div>
            </div>

            <div style="display: flex; align-items: center; gap: 24px; margin-bottom: 32px;">
              <div style="background: #22c55e; width: 70px; height: 70px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: 900;">2</div>
              <div style="font-size: 36px; font-weight: 700; color: #f0fdf4;">Dùng nước ấm + xà phòng rửa chén</div>
            </div>

            <div style="display: flex; align-items: center; gap: 24px;">
              <div style="background: #22c55e; width: 70px; height: 70px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: 900;">3</div>
              <div style="font-size: 36px; font-weight: 700; color: #f0fdf4;">Lau khô bằng khăn microfiber sạch</div>
            </div>

            <div style="margin-top: 40px; background: rgba(239, 68, 68, 0.15); border-left: 6px solid #ef4444; padding: 20px 24px; border-radius: 12px; font-size: 28px; color: #fca5a5;">
              ⚠️ Cồn IPA đôi khi chỉ làm loang dầu vân tay, rửa xà phòng mới sạch dứt điểm!
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; opacity: 0.85;">
          <img src="data:image/png;base64,${logoBase64}" style="height: 60px;" />
          <span style="font-size: 32px; font-weight: 700; color: #86efac;">BaSaIn3D.com • Cẩm Nang In 3D</span>
        </div>
      </div>
    `
  },
  {
    name: 'scene4_step2.png',
    duration: 5.7,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #1e1b4b 0%, #0f172a 60%, #030712 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 120px 80px 200px; box-sizing: border-box;">
        <div style="background: rgba(168, 85, 247, 0.2); border: 2px solid #a855f7; color: #d8b4fe; padding: 16px 36px; border-radius: 9999px; font-size: 34px; font-weight: 800; letter-spacing: 2px;">
          BƯỚC 2: CÀI ĐẶT SLICER
        </div>

        <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
          <div style="font-size: 68px; font-weight: 900; text-align: center; line-height: 1.2; margin-bottom: 30px;">
            BẬT BRIM & TĂNG NHIỆT 🌡️
          </div>

          <!-- Slicer UI Mockup Card -->
          <div style="background: #1e293b; border: 3px solid #334155; border-radius: 32px; padding: 48px; width: 100%; box-sizing: border-box; box-shadow: 0 25px 50px rgba(0,0,0,0.6);">
            <div style="font-size: 26px; color: #94a3b8; font-weight: 800; letter-spacing: 1px; margin-bottom: 24px; text-transform: uppercase;">
              Cài đặt trong Bambu Studio / Orca / Cura:
            </div>

            <div style="background: #0f172a; border-radius: 20px; padding: 28px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-size: 36px; font-weight: 800; color: #38bdf8;">Brim Type</div>
                <div style="font-size: 26px; color: #64748b;">Mở rộng viền bám bàn</div>
              </div>
              <div style="background: #0284c7; color: white; font-weight: 800; font-size: 32px; padding: 12px 28px; border-radius: 12px;">Outer Only (5–8 mm)</div>
            </div>

            <div style="background: #0f172a; border-radius: 20px; padding: 28px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-size: 36px; font-weight: 800; color: #f59e0b;">Nhiệt độ bàn in</div>
                <div style="font-size: 26px; color: #64748b;">Tăng thêm 5°C so với mặc định</div>
              </div>
              <div style="background: #d97706; color: white; font-weight: 800; font-size: 32px; padding: 12px 28px; border-radius: 12px;">60°C ➔ 65°C</div>
            </div>

            <div style="margin-top: 36px; text-align: center; font-size: 30px; font-weight: 700; color: #a7f3d0;">
              ✅ Tăng diện tích tiếp xúc + giữ nhiệt đáy lâu hơn!
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; opacity: 0.85;">
          <img src="data:image/png;base64,${logoBase64}" style="height: 60px;" />
          <span style="font-size: 32px; font-weight: 700; color: #d8b4fe;">BaSaIn3D.com • Cẩm Nang In 3D</span>
        </div>
      </div>
    `
  },
  {
    name: 'scene5_step3.png',
    duration: 5.6,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #1e1b4b 0%, #0f172a 60%, #030712 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 120px 80px 200px; box-sizing: border-box;">
        <div style="background: rgba(234, 179, 8, 0.2); border: 2px solid #eab308; color: #fde047; padding: 16px 36px; border-radius: 9999px; font-size: 34px; font-weight: 800; letter-spacing: 2px;">
          BƯỚC 3: MÔI TRƯỜNG IN
        </div>

        <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
          <div style="font-size: 68px; font-weight: 900; text-align: center; line-height: 1.2; margin-bottom: 40px;">
            TRÁNH GIÓ LÙA & PHÒNG LẠNH 🛑
          </div>

          <div style="display: flex; flex-direction: column; gap: 28px; width: 100%;">
            <div style="background: rgba(239, 68, 68, 0.15); border: 3px solid #ef4444; border-radius: 28px; padding: 36px 40px; display: flex; align-items: center; gap: 30px;">
              <div style="font-size: 60px;">❌</div>
              <div>
                <div style="font-size: 38px; font-weight: 800; color: #fca5a5;">KHÔNG ĐỂ QUẠT THỔI VÀO</div>
                <div style="font-size: 28px; color: #cbd5e1; margin-top: 8px;">Gió máy lạnh hoặc quạt trần làm mép nhựa co giật đột ngột</div>
              </div>
            </div>

            <div style="background: rgba(34, 197, 94, 0.15); border: 3px solid #22c55e; border-radius: 28px; padding: 36px 40px; display: flex; align-items: center; gap: 30px;">
              <div style="font-size: 60px;">✅</div>
              <div>
                <div style="font-size: 38px; font-weight: 800; color: #86efac;">ĐÓNG KÍN CỬA BUỒNG LỒNG</div>
                <div style="font-size: 28px; color: #cbd5e1; margin-top: 8px;">Giữ nhiệt độ môi trường ổn định quanh 35–45°C</div>
              </div>
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; opacity: 0.85;">
          <img src="data:image/png;base64,${logoBase64}" style="height: 60px;" />
          <span style="font-size: 32px; font-weight: 700; color: #fde047;">BaSaIn3D.com • Cẩm Nang In 3D</span>
        </div>
      </div>
    `
  },
  {
    name: 'scene6_cta.png',
    duration: 6.9,
    html: `
      <div style="width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 30%, #172554 0%, #0f172a 60%, #030712 100%); color: white; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 100px 60px 180px; box-sizing: border-box;">
        <!-- Top Logo -->
        <div style="display: flex; flex-direction: column; align-items: center; margin-top: 20px;">
          <img src="data:image/png;base64,${logoBase64}" style="width: 450px; filter: drop-shadow(0 4px 20px rgba(59,130,246,0.5)); margin-bottom: 24px;" />
          <div style="font-size: 58px; font-weight: 900; text-align: center; color: #60a5fa;">
            NỀN TẢNG IN 3D TỰ ĐỘNG
          </div>
        </div>

        <!-- Real 3D Printed Showcase Banner -->
        <div style="width: 100%; border-radius: 28px; overflow: hidden; border: 3px solid rgba(59,130,246,0.4); box-shadow: 0 20px 40px rgba(0,0,0,0.8);">
          <img src="data:image/webp;base64,${bannerBase64}" style="width: 100%; display: block;" />
        </div>

        <!-- Call to Actions -->
        <div style="width: 100%; display: flex; flex-direction: column; gap: 20px;">
          <div style="background: linear-gradient(90deg, #2563eb, #1d4ed8); border-radius: 24px; padding: 28px 36px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 10px 30px rgba(37,99,235,0.4);">
            <div>
              <div style="font-size: 38px; font-weight: 900; color: white;">⚡ BÁO GIÁ ONLINE 3 GIÂY</div>
              <div style="font-size: 26px; color: #bfdbfe;">Kéo thả file STL/STEP biết giá ngay</div>
            </div>
            <div style="background: white; color: #1d4ed8; font-weight: 900; font-size: 30px; padding: 12px 28px; border-radius: 9999px;">/bao-gia</div>
          </div>

          <div style="background: rgba(30, 41, 59, 0.85); border: 2px solid #475569; border-radius: 24px; padding: 28px 36px; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 38px; font-weight: 900; color: #facc15;">📖 CẨM NANG KỸ THUẬT IN</div>
              <div style="font-size: 26px; color: #cbd5e1;">Mẹo chỉnh máy, tra cứu dung sai</div>
            </div>
            <div style="background: #334155; color: #facc15; font-weight: 900; font-size: 30px; padding: 12px 28px; border-radius: 9999px;">/cam-nang</div>
          </div>
        </div>

        <!-- Footer Web Address -->
        <div style="font-size: 42px; font-weight: 900; color: #38bdf8; letter-spacing: 2px; text-transform: uppercase;">
          👉 GHÉ NGAY: BASAIN3D.COM
        </div>
      </div>
    `
  }
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  
  for (const slide of slides) {
    console.log(`Rendering ${slide.name}...`);
    await page.setContent(slide.html);
    await page.screenshot({ path: path.resolve(__dirname, slide.name) });
  }

  await browser.close();
  console.log('All slides rendered successfully!');
})();
