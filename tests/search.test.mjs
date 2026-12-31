import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getDistricts, resolveAdminPath, searchAdmin } from '../dist/data.js';

const lookup = JSON.parse(readFileSync(new URL('../data/admin-lookup.json', import.meta.url), 'utf8'));

test('finds every village with a common name', () => {
  assert.equal(searchAdmin(lookup, 'kabeza', { level: 'village', limit: Infinity }).filter((m) => m.name === 'Kabeza').length, 148);
});

test('puts exact matches first', () => {
  assert.equal(searchAdmin(lookup, 'Huye', { level: 'district' })[0].name, 'Huye');
});

test('returns nothing for an empty search, and respects the limit', () => {
  assert.deepEqual(searchAdmin(lookup, '  '), []);
  assert.equal(searchAdmin(lookup, 'ka', { limit: 5 }).length, 5);
});

test('lists the districts of a province', () => {
  assert.deepEqual(getDistricts(lookup, '1').map((d) => d.name), ['Gasabo', 'Kicukiro', 'Nyarugenge']);
});

test('writes the path from province to village', () => {
  assert.equal(resolveAdminPath(lookup, '11010102'), 'Kigali Town/Umujyi wa Kigali / Nyarugenge / Gitega / Akabahizi / Gihanga');
});
