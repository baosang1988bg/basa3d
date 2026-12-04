import assert from 'node:assert/strict';
import test from 'node:test';
import {
  loadTrendShortlists,
  parseTrendShortlistMarkdown,
} from '../src/lib/trend/trend-shortlist-parser';

test('loadTrendShortlists parses docs/marketing/trend-models-2026-12.md accurately', () => {
  const docs = loadTrendShortlists();
  assert.ok(docs.length >= 1, 'Expected at least one trend-models-*.md shortlist file');

  const dec2026 = docs.find((d) => d.slug === 'trend-models-2026-12');
  assert.ok(dec2026, 'Expected trend-models-2026-12 to be loaded');
  assert.match(dec2026.title, /Noel 2026/);
  assert.ok(dec2026.updatedNote && dec2026.updatedNote.includes('2026-12-04'));

  assert.equal(dec2026.licenseRules.length, 5);
  assert.equal(dec2026.commercialModels.length, 12);
  assert.equal(dec2026.referenceNcModels.length, 12);
  assert.equal(dec2026.manualLinks.length, 8);

  // Every commercial model must pass commercial license safety (CC0 / CC-BY / CC-BY-SA)
  for (const item of dec2026.commercialModels) {
    assert.equal(item.licenseSafety.canDirectSell, true, `Expected commercial model "${item.title}" to allow direct sell`);
    assert.equal(item.platform, 'THINGIVERSE');
  }

  // Every NC reference model must be blocked from direct commercial sale
  for (const item of dec2026.referenceNcModels) {
    assert.equal(item.licenseSafety.canDirectSell, false, `Expected NC model "${item.title}" to block direct sell`);
    assert.equal(item.licenseSafety.status, 'NON_COMMERCIAL');
  }

  // Remix hint extraction check (Flexi-Unicorn & Flexi-Horse)
  const flexiHorse = dec2026.commercialModels.find((m) => m.title.includes('Flexi-Horse'));
  assert.ok(flexiHorse);
  assert.equal(flexiHorse.author, 'Benchy4Life');
  assert.match(flexiHorse.remixHint ?? '', /con dê Tết/i);

  // Manual links platform detection check
  const mwCn = dec2026.manualLinks.find((l) => l.platform === 'MAKERWORLD_CN');
  const printables = dec2026.manualLinks.find((l) => l.platform === 'PRINTABLES');
  assert.ok(mwCn, 'Expected MakerWorld CN manual link');
  assert.ok(printables, 'Expected Printables manual link');
});

test('parseTrendShortlistMarkdown handles markdown links and enforces NC strictness even with unknown license text', () => {
  const md = [
    '# Shortlist Test',
    '',
    '## ✅ Dùng được cho bán hàng / quảng bá',
    '| Nhóm | Mẫu | Giấy phép | Link |',
    '|---|---|---|---|',
    '| Quà tặng | Star Lamp — MakerA | **CC0** | [Link](https://www.printables.com/model/12345-star-lamp) |',
    '',
    '## ❌ Hot nhưng là NC — chỉ tham khảo, KHÔNG in bán / quảng cáo',
    '| Mẫu | Giấy phép | Link |',
    '|---|---|---|',
    '| Cool Figure — MakerB | Custom | https://www.thingiverse.com/thing:999999 |',
  ].join('\n');

  const doc = parseTrendShortlistMarkdown('trend-models-test', md);
  assert.equal(doc.commercialModels.length, 1);
  assert.equal(doc.commercialModels[0].platform, 'PRINTABLES');
  assert.equal(doc.commercialModels[0].licenseSafety.canDirectSell, true);
  assert.equal(doc.commercialModels[0].licenseSafety.requiresAttribution, false);

  assert.equal(doc.referenceNcModels.length, 1);
  assert.equal(doc.referenceNcModels[0].licenseSafety.canDirectSell, false);
  assert.equal(doc.referenceNcModels[0].licenseSafety.status, 'NON_COMMERCIAL');
});
