import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectImageFormat,
  inspectAndStripImageMetadata,
} from '../src/lib/tools/image-metadata';

const encoder = new TextEncoder();

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function makeJpegSegment(marker: number, payload: Uint8Array): Uint8Array {
  const len = payload.length + 2;
  return concat(
    new Uint8Array([0xff, marker, (len >> 8) & 0xff, len & 0xff]),
    payload,
  );
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  out.set(encoder.encode(type), 4);
  out.set(data, 8);
  // Dummy CRC for synthetic test structure
  view.setUint32(8 + data.length, 0x12345678, false);
  return out;
}

function makeWebpChunk(fourCC: string, data: Uint8Array): Uint8Array {
  const pad = data.length % 2;
  const out = new Uint8Array(8 + data.length + pad);
  const view = new DataView(out.buffer);
  out.set(encoder.encode(fourCC), 0);
  view.setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

test('detectImageFormat identifies jpeg, png, webp, and other', () => {
  assert.equal(detectImageFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'jpeg');
  assert.equal(
    detectImageFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'png',
  );
  assert.equal(
    detectImageFormat(encoder.encode('RIFF\x10\x00\x00\x00WEBP')),
    'webp',
  );
  assert.equal(detectImageFormat(new Uint8Array([0x47, 0x49, 0x46, 0x38])), 'other');
});

test('stripJpeg removes APP1 EXIF/XMP, APP11 C2PA, and APP13 IPTC while preserving SOS/EOI', () => {
  const soi = new Uint8Array([0xff, 0xd8]);
  const app0 = makeJpegSegment(0xe0, encoder.encode('JFIF\0\x01\x01'));
  const app1Exif = makeJpegSegment(0xe1, encoder.encode('Exif\0\0MM\0*'));
  const app1Xmp = makeJpegSegment(0xe1, encoder.encode('http://ns.adobe.com/xap/1.0/\0<xmp/>'));
  const app11C2pa = makeJpegSegment(0xeb, encoder.encode('jumbc2pa-manifest'));
  const app13Iptc = makeJpegSegment(0xed, encoder.encode('Photoshop 3.0\x008BIM'));
  const sosAndPixels = new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0xff, 0xd9]);

  const input = concat(soi, app0, app1Exif, app1Xmp, app11C2pa, app13Iptc, sosAndPixels);
  const result = inspectAndStripImageMetadata(input);

  assert.equal(result.format, 'jpeg');
  assert.equal(result.removedCount, 4);
  assert.deepEqual(
    result.detected.map((d) => d.kind),
    ['EXIF', 'XMP', 'C2PA', 'IPTC'],
  );
  assert.deepEqual(result.strippedBytes, concat(soi, app0, sosAndPixels));
});

test('stripPng removes caBX C2PA, eXIf, and AI prompt tEXt chunks while keeping IHDR/IDAT/IEND', () => {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = makePngChunk('IHDR', new Uint8Array(13));
  const cabx = makePngChunk('caBX', encoder.encode('c2pa-data'));
  const exif = makePngChunk('eXIf', encoder.encode('MM\0*'));
  const promptTxt = makePngChunk('tEXt', encoder.encode('parameters\0masterpiece, 3d print'));
  const xmpItxt = makePngChunk('iTXt', encoder.encode('XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta/>'));
  const idat = makePngChunk('IDAT', new Uint8Array([1, 2, 3, 4]));
  const iend = makePngChunk('IEND', new Uint8Array(0));

  const input = concat(sig, ihdr, cabx, exif, promptTxt, xmpItxt, idat, iend);
  const result = inspectAndStripImageMetadata(input);

  assert.equal(result.format, 'png');
  assert.equal(result.removedCount, 4);
  assert.deepEqual(
    result.detected.map((d) => d.kind),
    ['C2PA', 'EXIF', 'AI_PROMPT', 'XMP'],
  );
  assert.deepEqual(result.strippedBytes, concat(sig, ihdr, idat, iend));
});

test('stripWebp removes C2PA, EXIF, XMP chunks, clears VP8X flags, and updates RIFF size', () => {
  const vp8xPayload = new Uint8Array(10);
  vp8xPayload[0] = 0x08 | 0x04 | 0x10; // EXIF + XMP + ALPHA
  const vp8x = makeWebpChunk('VP8X', vp8xPayload);
  const vp8 = makeWebpChunk('VP8 ', new Uint8Array([0x11, 0x22, 0x33]));
  const c2pa = makeWebpChunk('C2PA', encoder.encode('c2pa'));
  const exif = makeWebpChunk('EXIF', encoder.encode('exifdata'));
  const xmp = makeWebpChunk('XMP ', encoder.encode('<xmp/>'));

  const body = concat(vp8x, vp8, c2pa, exif, xmp);
  const header = new Uint8Array(12);
  header.set(encoder.encode('RIFF'), 0);
  new DataView(header.buffer).setUint32(4, 4 + body.length, true);
  header.set(encoder.encode('WEBP'), 8);

  const result = inspectAndStripImageMetadata(concat(header, body));
  assert.equal(result.format, 'webp');
  assert.equal(result.removedCount, 3);
  assert.deepEqual(
    result.detected.map((d) => d.kind),
    ['C2PA', 'EXIF', 'XMP'],
  );

  // RIFF size at bytes 4..7 must match cleanedBytes.length - 8
  const outView = new DataView(
    result.strippedBytes.buffer,
    result.strippedBytes.byteOffset,
    result.strippedBytes.byteLength,
  );
  assert.equal(outView.getUint32(4, true), result.strippedBytes.length - 8);
  // VP8X flags at byte 20 (12 header + 8 chunk header) should keep ALPHA (0x10) and clear EXIF/XMP
  assert.equal(result.strippedBytes[20], 0x10);
});

test('clean image returns empty detected array and unchanged bytes', () => {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = makePngChunk('IHDR', new Uint8Array(13));
  const idat = makePngChunk('IDAT', new Uint8Array([9, 8, 7]));
  const iend = makePngChunk('IEND', new Uint8Array(0));
  const cleanPng = concat(sig, ihdr, idat, iend);

  const result = inspectAndStripImageMetadata(cleanPng);
  assert.equal(result.removedCount, 0);
  assert.deepEqual(result.strippedBytes, cleanPng);
});
