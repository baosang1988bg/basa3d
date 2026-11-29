import QRCode from 'qrcode';

export type QrContentType = 'url' | 'text' | 'wifi' | 'vcard' | 'email' | 'phone' | 'sms';
export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface QrPayloadFields {
  url?: string;
  text?: string;
  wifiSsid?: string;
  wifiPassword?: string;
  wifiEncryption?: 'WPA' | 'WEP' | 'nopass';
  wifiHidden?: boolean;
  vcardName?: string;
  vcardPhone?: string;
  vcardEmail?: string;
  vcardOrg?: string;
  vcardUrl?: string;
  emailTo?: string;
  emailSubject?: string;
  emailBody?: string;
  phone?: string;
  smsPhone?: string;
  smsBody?: string;
}

export interface QrStyleOptions {
  darkColor: string;
  lightColor: string;
  transparentBg: boolean;
  errorCorrectionLevel: QrErrorCorrection;
  margin: number;
  sizePx: number;
  logoDataUrl?: string | null;
}

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildQrPayload(type: QrContentType, fields: QrPayloadFields): string {
  switch (type) {
    case 'url': {
      const raw = (fields.url ?? '').trim();
      if (!raw) return '';
      if (/^https?:\/\//i.test(raw)) return raw;
      return `https://${raw}`;
    }
    case 'text':
      return (fields.text ?? '').trim();
    case 'wifi': {
      const ssid = (fields.wifiSsid ?? '').trim();
      if (!ssid) return '';
      const enc = fields.wifiEncryption ?? 'WPA';
      const pass = enc === 'nopass' ? '' : (fields.wifiPassword ?? '');
      const hidden = fields.wifiHidden ? 'true' : 'false';
      return `WIFI:T:${enc};S:${escapeWifiField(ssid)};P:${escapeWifiField(pass)};H:${hidden};;`;
    }
    case 'vcard': {
      const name = (fields.vcardName ?? '').trim();
      const phone = (fields.vcardPhone ?? '').trim();
      const email = (fields.vcardEmail ?? '').trim();
      const org = (fields.vcardOrg ?? '').trim();
      const url = (fields.vcardUrl ?? '').trim();
      if (!name && !phone && !email) return '';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      if (name) lines.push(`FN:${name}`);
      if (org) lines.push(`ORG:${org}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);
      if (email) lines.push(`EMAIL:${email}`);
      if (url) lines.push(`URL:${url}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'email': {
      const to = (fields.emailTo ?? '').trim();
      if (!to) return '';
      const params = new URLSearchParams();
      if (fields.emailSubject?.trim()) params.set('subject', fields.emailSubject.trim());
      if (fields.emailBody?.trim()) params.set('body', fields.emailBody.trim());
      const qs = params.toString();
      return qs ? `mailto:${to}?${qs}` : `mailto:${to}`;
    }
    case 'phone': {
      const phone = (fields.phone ?? '').trim();
      return phone ? `tel:${phone}` : '';
    }
    case 'sms': {
      const phone = (fields.smsPhone ?? '').trim();
      if (!phone) return '';
      const body = (fields.smsBody ?? '').trim();
      return body ? `SMSTO:${phone}:${body}` : `SMSTO:${phone}`;
    }
  }
}

export async function renderQrToCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  options: QrStyleOptions,
): Promise<void> {
  await QRCode.toCanvas(canvas, text, {
    width: options.sizePx,
    margin: options.margin,
    errorCorrectionLevel: options.errorCorrectionLevel,
    color: {
      dark: options.darkColor,
      light: options.transparentBg ? '#00000000' : options.lightColor,
    },
  });

  if (options.logoDataUrl) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không tải được ảnh logo.'));
      el.src = options.logoDataUrl!;
    });

    const logoBoxSize = Math.round(options.sizePx * 0.2);
    const pad = Math.round(logoBoxSize * 0.14);
    const totalBox = logoBoxSize + pad * 2;
    const x = Math.round((options.sizePx - totalBox) / 2);
    const y = Math.round((options.sizePx - totalBox) / 2);
    const radius = Math.round(totalBox * 0.16);

    ctx.save();
    ctx.fillStyle = options.transparentBg ? '#ffffff' : options.lightColor;
    ctx.beginPath();
    ctx.roundRect(x, y, totalBox, totalBox, radius);
    ctx.fill();
    ctx.drawImage(img, x + pad, y + pad, logoBoxSize, logoBoxSize);
    ctx.restore();
  }
}

export async function renderQrToSvg(text: string, options: QrStyleOptions): Promise<string> {
  const svg = await QRCode.toString(text, {
    type: 'svg',
    width: options.sizePx,
    margin: options.margin,
    errorCorrectionLevel: options.errorCorrectionLevel,
    color: {
      dark: options.darkColor,
      light: options.transparentBg ? '#00000000' : options.lightColor,
    },
  });

  if (!options.logoDataUrl) return svg;

  const boxSize = Math.round(options.sizePx * 0.22);
  const imgSize = Math.round(options.sizePx * 0.18);
  const boxPos = Math.round((options.sizePx - boxSize) / 2);
  const imgPos = Math.round((options.sizePx - imgSize) / 2);
  const rx = Math.round(boxSize * 0.16);
  const bgFill = options.transparentBg ? '#ffffff' : options.lightColor;

  const overlay = `<rect x="${boxPos}" y="${boxPos}" width="${boxSize}" height="${boxSize}" rx="${rx}" fill="${bgFill}"/><image href="${options.logoDataUrl}" x="${imgPos}" y="${imgPos}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid meet"/>`;

  return svg.replace('</svg>', `${overlay}</svg>`);
}
