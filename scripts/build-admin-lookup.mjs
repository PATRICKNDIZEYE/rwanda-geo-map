/**
 * build-admin-lookup.mjs
 *
 * Builds data/admin-lookup.json from a villages CSV. Run "npm run build" first.
 *
 * Usage:
 *   node scripts/build-admin-lookup.mjs path/to/villages.csv
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { buildAdminLookup, parseAdminCsv } from '../dist/data.js';

const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/build-admin-lookup.mjs path/to/villages.csv');
  process.exit(1);
}

const tidy = (name) =>
  name.trim().replace(/\s+/g, ' ').replace(/ (Ii|Iii|Iv|Vi|Vii|Viii|Ix)$/, (numeral) => numeral.toUpperCase());

const lookup = buildAdminLookup(parseAdminCsv(readFileSync(source, 'utf8')));
for (const entry of Object.values(lookup)) entry.name = tidy(entry.name);

writeFileSync(new URL('../data/admin-lookup.json', import.meta.url), JSON.stringify(lookup, null, 2));
console.log(`Wrote data/admin-lookup.json (${Object.keys(lookup).length} entries)`);
