import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQrPayload } from '../src/lib/tools/qr-generator';

test('buildQrPayload normalizes URLs without protocol', () => {
  assert.equal(buildQrPayload('url', { url: 'basa3d.com/bao-gia' }), 'https://basa3d.com/bao-gia');
  assert.equal(buildQrPayload('url', { url: 'https://basa3d.com' }), 'https://basa3d.com');
  assert.equal(buildQrPayload('url', { url: '   ' }), '');
});

test('buildQrPayload formats WiFi payload with escaped special characters', () => {
  assert.equal(
    buildQrPayload('wifi', {
      wifiSsid: 'BaSa3D;Workshop',
      wifiPassword: 'pass:123',
      wifiEncryption: 'WPA',
      wifiHidden: true,
    }),
    'WIFI:T:WPA;S:BaSa3D\\;Workshop;P:pass\\:123;H:true;;',
  );
  assert.equal(buildQrPayload('wifi', { wifiSsid: '' }), '');
});

test('buildQrPayload formats vCard 3.0 payload', () => {
  const vcard = buildQrPayload('vcard', {
    vcardName: 'BaSa3D Workshop',
    vcardOrg: 'BaSa3D',
    vcardPhone: '0901234567',
    vcardEmail: 'hello@basa3d.com',
    vcardUrl: 'https://basa3d.com',
  });
  assert.match(vcard, /^BEGIN:VCARD\nVERSION:3\.0/);
  assert.match(vcard, /\nFN:BaSa3D Workshop\n/);
  assert.match(vcard, /\nTEL;TYPE=CELL:0901234567\n/);
  assert.match(vcard, /\nEND:VCARD$/);
});

test('buildQrPayload formats email, phone, and sms payloads', () => {
  assert.equal(
    buildQrPayload('email', {
      emailTo: 'support@basa3d.com',
      emailSubject: 'Báo giá',
    }),
    'mailto:support@basa3d.com?subject=B%C3%A1o+gi%C3%A1',
  );
  assert.equal(buildQrPayload('phone', { phone: '0901234567' }), 'tel:0901234567');
  assert.equal(
    buildQrPayload('sms', { smsPhone: '0901234567', smsBody: 'In 3D' }),
    'SMSTO:0901234567:In 3D',
  );
});
