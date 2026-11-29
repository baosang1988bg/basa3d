export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'other';

export type MetadataTagKind = 'C2PA' | 'IPTC' | 'XMP' | 'EXIF' | 'AI_PROMPT' | 'OTHER';

export interface DetectedMetadataTag {
  kind: MetadataTagKind;
  label: string;
  detail?: string;
  bytes: number;
}

export interface ImageMetadataResult {
  format: ImageFormat;
  detected: DetectedMetadataTag[];
  strippedBytes: Uint8Array;
  removedCount: number;
  originalSize: number;
  cleanedSize: number;
}

const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const textDecoder = new TextDecoder('utf-8', { fatal: false });
const asciiDecoder = new TextDecoder('ascii');

const AI_PROMPT_KEYWORDS = new Set([
  'parameters',
  'prompt',
  'workflow',
  'generation_data',
  'sd-metadata',
  'dream',
]);

const STRIPPABLE_PNG_TEXT_KEYWORDS = new Set([
  'software',
  'comment',
  'description',
  'author',
  'copyright',
  'creation time',
  'source',
  'raw profile type exif',
  'raw profile type xmp',
  'raw profile type iptc',
]);

function matchesBytes(buf: Uint8Array, offset: number, sig: Uint8Array): boolean {
  if (offset + sig.length > buf.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (buf[offset + i] !== sig[i]) return false;
  }
  return true;
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function detectImageFormat(bytes: Uint8Array): ImageFormat {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'jpeg';
  }
  if (matchesBytes(bytes, 0, PNG_SIGNATURE)) {
    return 'png';
  }
  if (
    bytes.length >= 12 &&
    asciiDecoder.decode(bytes.subarray(0, 4)) === 'RIFF' &&
    asciiDecoder.decode(bytes.subarray(8, 12)) === 'WEBP'
  ) {
    return 'webp';
  }
  return 'other';
}

function stripJpeg(bytes: Uint8Array): ImageMetadataResult {
  const detected: DetectedMetadataTag[] = [];
  const kept: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI (FF D8)
  let pos = 2;

  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) {
      // Unexpected byte outside marker; keep remainder safely
      kept.push(bytes.subarray(pos));
      break;
    }

    // Skip fill bytes 0xFF
    while (pos + 1 < bytes.length && bytes[pos + 1] === 0xff) {
      pos += 1;
    }
    if (pos + 1 >= bytes.length) {
      kept.push(bytes.subarray(pos));
      break;
    }

    const marker = bytes[pos + 1];

    // Standalone markers without length (RST0-7, SOI, EOI, TEM)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      kept.push(bytes.subarray(pos, pos + 2));
      pos += 2;
      if (marker === 0xd9) break; // EOI
      continue;
    }

    // Start of Scan (FF DA): everything from here to EOI is entropy-coded scan data
    if (marker === 0xda) {
      kept.push(bytes.subarray(pos));
      break;
    }

    if (pos + 4 > bytes.length) {
      kept.push(bytes.subarray(pos));
      break;
    }

    const segLength = (bytes[pos + 2] << 8) | bytes[pos + 3];
    const segEnd = Math.min(bytes.length, pos + 2 + segLength);
    const payload = bytes.subarray(pos + 4, segEnd);
    const segBytes = segEnd - pos;

    let stripTag: DetectedMetadataTag | null = null;

    if (marker === 0xe1) {
      // APP1: EXIF or XMP
      const header = asciiDecoder.decode(payload.subarray(0, Math.min(36, payload.length)));
      if (header.startsWith('Exif\0\0')) {
        stripTag = {
          kind: 'EXIF',
          label: 'EXIF metadata',
          detail: 'Thông tin máy ảnh, phần mềm, thời gian, GPS',
          bytes: segBytes,
        };
      } else if (
        header.startsWith('http://ns.adobe.com/xap/1.0/\0') ||
        header.startsWith('http://ns.adobe.com/xmp/extension/\0')
      ) {
        stripTag = {
          kind: 'XMP',
          label: 'XMP metadata',
          detail: 'Công cụ tạo ảnh & lịch sử chỉnh sửa',
          bytes: segBytes,
        };
      }
    } else if (marker === 0xeb) {
      // APP11: JUMBF / C2PA Content Credentials
      const textProbe = textDecoder.decode(payload.subarray(0, Math.min(64, payload.length))).toLowerCase();
      const isC2pa = textProbe.includes('c2pa') || textProbe.includes('jumb');
      stripTag = {
        kind: isC2pa ? 'C2PA' : 'OTHER',
        label: isC2pa ? 'C2PA / Content Credentials (APP11)' : 'APP11 JUMBF metadata',
        detail: isC2pa ? 'Nhãn nguồn gốc AI (ChatGPT, Gemini, Firefly...)' : undefined,
        bytes: segBytes,
      };
    } else if (marker === 0xed) {
      // APP13: Photoshop IRB / IPTC (DigitalSourceType)
      const header = asciiDecoder.decode(payload.subarray(0, Math.min(14, payload.length)));
      if (header.startsWith('Photoshop 3.0\0')) {
        stripTag = {
          kind: 'IPTC',
          label: 'IPTC / Photoshop IRB (APP13)',
          detail: 'Có thể chứa nhãn IPTC DigitalSourceType (trainedAlgorithmicMedia)',
          bytes: segBytes,
        };
      }
    } else if (marker === 0xfe) {
      stripTag = {
        kind: 'OTHER',
        label: 'JPEG Comment (COM)',
        bytes: segBytes,
      };
    }

    if (stripTag) {
      detected.push(stripTag);
    } else {
      kept.push(bytes.subarray(pos, segEnd));
    }

    pos = segEnd;
  }

  const strippedBytes = concatChunks(kept);
  return {
    format: 'jpeg',
    detected,
    strippedBytes,
    removedCount: detected.length,
    originalSize: bytes.length,
    cleanedSize: strippedBytes.length,
  };
}

function stripPng(bytes: Uint8Array): ImageMetadataResult {
  const detected: DetectedMetadataTag[] = [];
  const kept: Uint8Array[] = [bytes.subarray(0, 8)]; // PNG signature
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;

  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos, false);
    const chunkEnd = pos + 12 + length;
    if (chunkEnd > bytes.length) {
      kept.push(bytes.subarray(pos));
      break;
    }

    const type = asciiDecoder.decode(bytes.subarray(pos + 4, pos + 8));
    const data = bytes.subarray(pos + 8, pos + 8 + length);
    const totalChunkBytes = 12 + length;

    let stripTag: DetectedMetadataTag | null = null;

    if (type === 'caBX') {
      stripTag = {
        kind: 'C2PA',
        label: 'C2PA / Content Credentials (caBX)',
        detail: 'Nhãn nguồn gốc AI trong PNG',
        bytes: totalChunkBytes,
      };
    } else if (type === 'eXIf') {
      stripTag = {
        kind: 'EXIF',
        label: 'EXIF chunk (eXIf)',
        bytes: totalChunkBytes,
      };
    } else if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
      const nulIdx = data.indexOf(0);
      const keyword = textDecoder.decode(nulIdx >= 0 ? data.subarray(0, nulIdx) : data);
      const lower = keyword.toLowerCase();

      if (keyword === 'XML:com.adobe.xmp') {
        stripTag = {
          kind: 'XMP',
          label: 'XMP metadata (iTXt)',
          detail: 'Công cụ tạo ảnh & lịch sử chỉnh sửa',
          bytes: totalChunkBytes,
        };
      } else if (AI_PROMPT_KEYWORDS.has(lower)) {
        stripTag = {
          kind: 'AI_PROMPT',
          label: `PNG AI Prompt (${keyword})`,
          detail: 'Thông số / prompt từ Stable Diffusion, ComfyUI...',
          bytes: totalChunkBytes,
        };
      } else if (STRIPPABLE_PNG_TEXT_KEYWORDS.has(lower)) {
        stripTag = {
          kind: 'OTHER',
          label: `PNG metadata (${keyword})`,
          bytes: totalChunkBytes,
        };
      }
    }

    if (stripTag) {
      detected.push(stripTag);
    } else {
      kept.push(bytes.subarray(pos, chunkEnd));
    }

    pos = chunkEnd;
    if (type === 'IEND') break;
  }

  const strippedBytes = concatChunks(kept);
  return {
    format: 'png',
    detected,
    strippedBytes,
    removedCount: detected.length,
    originalSize: bytes.length,
    cleanedSize: strippedBytes.length,
  };
}

function stripWebp(bytes: Uint8Array): ImageMetadataResult {
  const detected: DetectedMetadataTag[] = [];
  const kept: Uint8Array[] = [bytes.subarray(0, 12)]; // RIFF + size + WEBP
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 12;
  let strippedExifOrXmp = false;
  let vp8xIndex = -1;

  while (pos + 8 <= bytes.length) {
    const fourCC = asciiDecoder.decode(bytes.subarray(pos, pos + 4));
    const chunkSize = view.getUint32(pos + 4, true);
    const paddedSize = chunkSize + (chunkSize % 2);
    const chunkEnd = Math.min(bytes.length, pos + 8 + paddedSize);
    const totalChunkBytes = chunkEnd - pos;

    let stripTag: DetectedMetadataTag | null = null;
    if (fourCC === 'C2PA') {
      stripTag = {
        kind: 'C2PA',
        label: 'C2PA / Content Credentials (WebP)',
        bytes: totalChunkBytes,
      };
    } else if (fourCC === 'EXIF') {
      strippedExifOrXmp = true;
      stripTag = {
        kind: 'EXIF',
        label: 'EXIF metadata (WebP)',
        bytes: totalChunkBytes,
      };
    } else if (fourCC === 'XMP ') {
      strippedExifOrXmp = true;
      stripTag = {
        kind: 'XMP',
        label: 'XMP metadata (WebP)',
        bytes: totalChunkBytes,
      };
    }

    if (stripTag) {
      detected.push(stripTag);
    } else {
      const slice = bytes.slice(pos, chunkEnd);
      if (fourCC === 'VP8X' && slice.length >= 12) {
        vp8xIndex = kept.length;
      }
      kept.push(slice);
    }

    pos = chunkEnd;
  }

  // Clear EXIF (bit 3 = 0x08) and XMP (bit 2 = 0x04) flags in VP8X if removed
  if (strippedExifOrXmp && vp8xIndex >= 0) {
    kept[vp8xIndex][8] &= ~(0x08 | 0x04);
  }

  const strippedBytes = concatChunks(kept);
  // Update RIFF payload length (bytes 4..7, little-endian)
  const outView = new DataView(strippedBytes.buffer, strippedBytes.byteOffset, strippedBytes.byteLength);
  outView.setUint32(4, strippedBytes.length - 8, true);

  return {
    format: 'webp',
    detected,
    strippedBytes,
    removedCount: detected.length,
    originalSize: bytes.length,
    cleanedSize: strippedBytes.length,
  };
}

/**
 * Inspects and removes AI labels (C2PA, IPTC DigitalSourceType, PNG prompts) and
 * tracking metadata (XMP, EXIF) at the byte level for JPEG, PNG, and WebP.
 */
export function inspectAndStripImageMetadata(bytes: Uint8Array): ImageMetadataResult {
  const format = detectImageFormat(bytes);
  if (format === 'jpeg') return stripJpeg(bytes);
  if (format === 'png') return stripPng(bytes);
  if (format === 'webp') return stripWebp(bytes);

  return {
    format: 'other',
    detected: [],
    strippedBytes: bytes,
    removedCount: 0,
    originalSize: bytes.length,
    cleanedSize: bytes.length,
  };
}
