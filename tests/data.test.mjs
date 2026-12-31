import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const lookup = read('admin-lookup.json');
const entries = Object.entries(lookup);

test('has every unit at every level', () => {
  const totals = {};
  for (const [, { type }] of entries) totals[type] = (totals[type] ?? 0) + 1;
  assert.deepEqual(totals, { province: 5, district: 30, sector: 417, cell: 2149, village: 14815 });
});

test('points only to parents that exist and agree', () => {
  for (const [code, entry] of entries) {
    for (const level of ['district', 'sector', 'cell']) {
      if (!entry[level]) continue;
      const parent = lookup[entry[level]];
      assert.equal(parent?.type, level, `${code} has no ${level}`);
      assert.equal(parent.province, entry.province, `${code} and its ${level} are in different provinces`);
    }
  }
});

test('gives the five provinces five different names', () => {
  const names = entries.filter(([, e]) => e.type === 'province').map(([, e]) => e.name);
  assert.equal(new Set(names).size, 5);
});

test('writes names cleanly', () => {
  for (const [code, { name }] of entries) {
    assert.equal(name, name.trim().replace(/\s+/g, ' '), `${code} has stray spaces`);
    assert.doesNotMatch(name, / (Ii|Iii|Iv|Vi|Vii|Viii|Ix)$/, `${code} has a badly written numeral`);
  }
});
