import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAdminLookup, parseAdminCsv } from '../dist/data.js';

const HEADER =
  'province_code,province_name,district_code,district_name,sector_code,sector_name,cell_code,cell_name,village_code,village_name';

test('reads one row per line', () => {
  const rows = parseAdminCsv(`${HEADER}\n1,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010102,Gihanga`);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].village_name, 'Gihanga');
});

test('builds an entry for every level', () => {
  const lookup = buildAdminLookup(
    parseAdminCsv(`${HEADER}\n1,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010102,Gihanga`)
  );
  assert.deepEqual(Object.values(lookup).map((e) => e.type).sort(), ['cell', 'district', 'province', 'sector', 'village']);
});

test('reads files with Windows line endings', () => {
  const rows = parseAdminCsv(`${HEADER}\r\n1,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010102,Gihanga\r\n`);
  assert.equal(rows[0].village_name, 'Gihanga');
});

test('keeps commas and quotes inside quoted values', () => {
  const [row] = parseAdminCsv('village_code,village_name\n1,"Kabeza, ""upper"""');
  assert.equal(row.village_name, 'Kabeza, "upper"');
});

test('is not misled by a village filed under the wrong province', () => {
  const lookup = buildAdminLookup(
    parseAdminCsv(
      [
        HEADER,
        '2,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010101,Gacyamo',
        '1,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010102,Gihanga',
        '1,Kigali,11,Nyarugenge,1101,Gitega,110101,Akabahizi,11010103,Iterambere',
        '2,South,21,Nyanza,2101,Busasamana,210101,Gahondo,21010101,Bigega',
        '2,South,21,Nyanza,2101,Busasamana,210101,Gahondo,21010102,Gahondo',
      ].join('\n')
    )
  );
  assert.equal(lookup['2'].name, 'South');
  assert.equal(lookup['11'].province, '1');
  assert.equal(lookup['11010101'].province, '1');
});
