'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, QrCode, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  buildQrPayload,
  renderQrToCanvas,
  renderQrToSvg,
  type QrContentType,
  type QrErrorCorrection,
  type QrPayloadFields,
} from '@/lib/tools/qr-generator';

const CONTENT_TYPES: Array<{ id: QrContentType; label: string }> = [
  { id: 'url', label: 'Link URL' },
  { id: 'wifi', label: 'WiFi' },
  { id: 'vcard', label: 'Danh thiếp' },
  { id: 'text', label: 'Văn bản' },
  { id: 'phone', label: 'Điện thoại' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'SMS' },
];

export function QrGeneratorPanel() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [type, setType] = useState<QrContentType>('url');
  const [fields, setFields] = useState<QrPayloadFields>({
    url: 'https://basa3d.com/bao-gia',
    wifiEncryption: 'WPA',
    vcardOrg: 'BaSa3D',
  });

  const [darkColor, setDarkColor] = useState('#0f172a');
  const [lightColor, setLightColor] = useState('#ffffff');
  const [transparentBg, setTransparentBg] = useState(false);
  const [errorLevel, setErrorLevel] = useState<QrErrorCorrection>('M');
  const [margin, setMargin] = useState(2);
  const [sizePx, setSizePx] = useState(1024);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const payload = buildQrPayload(type, fields);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    void renderQrToCanvas(canvas, payload, {
      darkColor,
      lightColor,
      transparentBg,
      errorCorrectionLevel: errorLevel,
      margin,
      sizePx: 320,
      logoDataUrl,
    });
  }, [payload, darkColor, lightColor, transparentBg, errorLevel, margin, logoDataUrl]);

  const updateField = <K extends keyof QrPayloadFields>(key: K, value: QrPayloadFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        // Recommend H (30%) error correction when embedding a logo
        setErrorLevel('H');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = async () => {
    if (!payload) return;
    const offscreen = document.createElement('canvas');
    await renderQrToCanvas(offscreen, payload, {
      darkColor,
      lightColor,
      transparentBg,
      errorCorrectionLevel: errorLevel,
      margin,
      sizePx,
      logoDataUrl,
    });
    const url = offscreen.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `basa3d-qr-${type}-${sizePx}px.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownloadSvg = async () => {
    if (!payload) return;
    const svg = await renderQrToSvg(payload, {
      darkColor,
      lightColor,
      transparentBg,
      errorCorrectionLevel: errorLevel,
      margin,
      sizePx,
      logoDataUrl,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `basa3d-qr-${type}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyPng = async () => {
    if (!payload) return;
    const offscreen = document.createElement('canvas');
    await renderQrToCanvas(offscreen, payload, {
      darkColor,
      lightColor,
      transparentBg,
      errorCorrectionLevel: errorLevel,
      margin,
      sizePx: 1024,
      logoDataUrl,
    });
    const blob = await new Promise<Blob | null>((resolve) => offscreen.toBlob(resolve, 'image/png'));
    if (!blob || !navigator.clipboard?.write) return;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <QrCode className="h-5 w-5 text-primary" />
            Tạo mã QR tĩnh (In tem, hộp hàng, WiFi, vCard)
          </CardTitle>
          <CardDescription>
            Mã QR tĩnh chứa trực tiếp nội dung, không hết hạn và không phụ thuộc máy chủ trung gian. Xuất PNG tới 4096px hoặc SVG vector.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {CONTENT_TYPES.map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={type === item.id ? 'default' : 'outline'}
                onClick={() => setType(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          {type === 'url' && (
            <div className="space-y-2">
              <Label htmlFor="qr-url">Đường link</Label>
              <Input
                id="qr-url"
                value={fields.url ?? ''}
                onChange={(e) => updateField('url', e.target.value)}
                placeholder="https://basa3d.com/bao-gia"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => updateField('url', 'https://basa3d.com/bao-gia')}
                >
                  Link Báo giá
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => updateField('url', 'https://basa3d.com/products')}
                >
                  Link Sản phẩm
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => updateField('url', 'https://basa3d.com')}
                >
                  Trang chủ BaSa3D
                </Button>
              </div>
            </div>
          )}

          {type === 'text' && (
            <div className="space-y-2">
              <Label htmlFor="qr-text">Nội dung văn bản</Label>
              <Textarea
                id="qr-text"
                rows={4}
                value={fields.text ?? ''}
                onChange={(e) => updateField('text', e.target.value)}
                placeholder="Nhập ghi chú đơn hàng, hướng dẫn lắp ráp..."
              />
            </div>
          )}

          {type === 'wifi' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-wifi-ssid">Tên WiFi (SSID)</Label>
                <Input
                  id="qr-wifi-ssid"
                  value={fields.wifiSsid ?? ''}
                  onChange={(e) => updateField('wifiSsid', e.target.value)}
                  placeholder="BaSa3D-Workshop"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-wifi-enc">Bảo mật</Label>
                <select
                  id="qr-wifi-enc"
                  value={fields.wifiEncryption ?? 'WPA'}
                  onChange={(e) =>
                    updateField('wifiEncryption', e.target.value as 'WPA' | 'WEP' | 'nopass')
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Không mật khẩu</option>
                </select>
              </div>
              {fields.wifiEncryption !== 'nopass' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="qr-wifi-pass">Mật khẩu WiFi</Label>
                  <Input
                    id="qr-wifi-pass"
                    value={fields.wifiPassword ?? ''}
                    onChange={(e) => updateField('wifiPassword', e.target.value)}
                    placeholder="Nhập mật khẩu"
                  />
                </div>
              )}
            </div>
          )}

          {type === 'vcard' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-vcard-name">Họ tên / Tên shop</Label>
                <Input
                  id="qr-vcard-name"
                  value={fields.vcardName ?? ''}
                  onChange={(e) => updateField('vcardName', e.target.value)}
                  placeholder="BaSa3D Xưởng In 3D"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-vcard-phone">Số điện thoại / Zalo</Label>
                <Input
                  id="qr-vcard-phone"
                  value={fields.vcardPhone ?? ''}
                  onChange={(e) => updateField('vcardPhone', e.target.value)}
                  placeholder="0901234567"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-vcard-email">Email</Label>
                <Input
                  id="qr-vcard-email"
                  value={fields.vcardEmail ?? ''}
                  onChange={(e) => updateField('vcardEmail', e.target.value)}
                  placeholder="hello@basa3d.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-vcard-url">Website</Label>
                <Input
                  id="qr-vcard-url"
                  value={fields.vcardUrl ?? ''}
                  onChange={(e) => updateField('vcardUrl', e.target.value)}
                  placeholder="https://basa3d.com"
                />
              </div>
            </div>
          )}

          {type === 'phone' && (
            <div className="space-y-2">
              <Label htmlFor="qr-phone">Số điện thoại</Label>
              <Input
                id="qr-phone"
                value={fields.phone ?? ''}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="0901234567"
              />
            </div>
          )}

          {type === 'email' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-email-to">Email nhận</Label>
                <Input
                  id="qr-email-to"
                  value={fields.emailTo ?? ''}
                  onChange={(e) => updateField('emailTo', e.target.value)}
                  placeholder="support@basa3d.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-email-sub">Tiêu đề</Label>
                <Input
                  id="qr-email-sub"
                  value={fields.emailSubject ?? ''}
                  onChange={(e) => updateField('emailSubject', e.target.value)}
                  placeholder="Yêu cầu báo giá in 3D"
                />
              </div>
            </div>
          )}

          {type === 'sms' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-sms-phone">Số điện thoại</Label>
                <Input
                  id="qr-sms-phone"
                  value={fields.smsPhone ?? ''}
                  onChange={(e) => updateField('smsPhone', e.target.value)}
                  placeholder="0901234567"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qr-sms-body">Nội dung tin nhắn</Label>
                <Input
                  id="qr-sms-body"
                  value={fields.smsBody ?? ''}
                  onChange={(e) => updateField('smsBody', e.target.value)}
                  placeholder="Tư vấn in 3D"
                />
              </div>
            </div>
          )}

          {/* Style customization */}
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
            <p className="text-sm font-medium">Giao diện & Xuất file</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="qr-dark-color">Màu mã</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="qr-dark-color"
                    type="color"
                    value={darkColor}
                    onChange={(e) => setDarkColor(e.target.value)}
                    className="h-9 w-10 cursor-pointer rounded border border-input bg-background p-0.5"
                  />
                  <Input
                    value={darkColor}
                    onChange={(e) => setDarkColor(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qr-light-color">Màu nền</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="qr-light-color"
                    type="color"
                    value={lightColor}
                    disabled={transparentBg}
                    onChange={(e) => setLightColor(e.target.value)}
                    className="h-9 w-10 cursor-pointer rounded border border-input bg-background p-0.5 disabled:opacity-50"
                  />
                  <Input
                    value={lightColor}
                    disabled={transparentBg}
                    onChange={(e) => setLightColor(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qr-ecl">Mức sửa lỗi</Label>
                <select
                  id="qr-ecl"
                  value={errorLevel}
                  onChange={(e) => setErrorLevel(e.target.value as QrErrorCorrection)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30% - Chèn logo)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qr-size">Kích thước PNG</Label>
                <select
                  id="qr-size"
                  value={String(sizePx)}
                  onChange={(e) => setSizePx(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="512">512 px</option>
                  <option value="1024">1024 px</option>
                  <option value="2048">2048 px</option>
                  <option value="4096">4096 px (In ấn)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Nền trong suốt</span>
              </label>

              <div className="flex items-center gap-2 text-sm">
                <Label htmlFor="qr-margin" className="text-sm font-normal">
                  Lề:
                </Label>
                <select
                  id="qr-margin"
                  value={String(margin)}
                  onChange={(e) => setMargin(Number(e.target.value))}
                  className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {[0, 1, 2, 3, 4, 6].map((m) => (
                    <option key={m} value={String(m)}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                    e.target.value = '';
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => logoInputRef.current?.click()}
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  {logoDataUrl ? 'Đổi logo' : 'Chèn logo'}
                </Button>
                {logoDataUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setLogoDataUrl(null)}
                  >
                    <X className="mr-1 h-3.5 w-3.5" />
                    Gỡ logo
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview & Download */}
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Xem trước & Tải về</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div
            className="flex aspect-square w-full max-w-[280px] items-center justify-center rounded-xl border border-border p-4"
            style={{
              backgroundColor: transparentBg ? undefined : lightColor,
              backgroundImage: transparentBg
                ? 'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)'
                : undefined,
              backgroundSize: transparentBg ? '16px 16px' : undefined,
              backgroundPosition: transparentBg ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
            }}
          >
            {payload ? (
              <canvas ref={canvasRef} className="h-auto w-full max-w-[240px]" />
            ) : (
              <p className="text-center text-xs text-muted-foreground">
                Nhập nội dung bên trái để tạo mã QR
              </p>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-2">
            <Button type="button" disabled={!payload} onClick={() => void handleDownloadPng()}>
              <Download className="mr-1.5 h-4 w-4" />
              Tải PNG
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!payload}
              onClick={() => void handleDownloadSvg()}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Tải SVG
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="col-span-2"
              disabled={!payload}
              onClick={() => void handleCopyPng()}
            >
              {copied ? (
                <>
                  <Check className="mr-1.5 h-4 w-4" />
                  Đã sao chép ảnh QR
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-4 w-4" />
                  Sao chép ảnh vào Clipboard
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
