/**
 * build-admin-lookup.mjs
 *
 * Builds data/admin-lookup.json from the bundled "Villages Data.csv".
 * This is fast and requires no extra dependencies.
 *
 * Usage:
 *   node scripts/build-admin-lookup.mjs [path/to/Villages Data.csv]
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const csvPath = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(ROOT, '../GIZ-ME/me-platform-frontend/public/maps/Villages Data.csv');

const csvText = readFileSync(csvPath, 'utf-8');
const lines = csvText.trim().split('\n');
const header = lines[0].replace(/"/g, '').split(',');

const lookup = {};

for (let i = 1; i < lines.length; i++) {
  const values = lines[i].replace(/"/g, '').split(',');
  const row = {};
  header.forEach((key, idx) => { row[key.trim()] = (values[idx] ?? '').trim(); });

  const { province_name, province_code, district_name, district_code,
          sector_name, sector_code, cell_name, cell_code,
          village_name, village_code } = row;

  if (province_code && !lookup[province_code])
    lookup[province_code] = { type: 'province', name: province_name };

  if (district_code && !lookup[district_code])
    lookup[district_code] = { type: 'district', name: district_name, province: province_code };

  if (sector_code && !lookup[sector_code])
    lookup[sector_code] = { type: 'sector', name: sector_name, district: district_code, province: province_code };

  if (cell_code && !lookup[cell_code])
    lookup[cell_code] = { type: 'cell', name: cell_name, sector: sector_code, district: district_code, province: province_code };

  if (village_code && !lookup[village_code])
    lookup[village_code] = { type: 'village', name: village_name, cell: cell_code, sector: sector_code, district: district_code, province: province_code };
}

mkdirSync(resolve(ROOT, 'data'), { recursive: true });
const out = resolve(ROOT, 'data/admin-lookup.json');
writeFileSync(out, JSON.stringify(lookup, null, 2));
const n = Object.keys(lookup).length;
console.log(`Wrote data/admin-lookup.json  (${n} entries)`);
