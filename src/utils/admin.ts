import type { AdminLevel, AdminLookup, AdminOption, AdminRow } from '../types.js';

/** Split one CSV line, keeping commas that are inside quotes. */
function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === ',' && !quoted) {
      cells.push(cell.trim());
      cell = '';
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

/**
 * Parse the admin CSV text (from Villages Data.csv or bundled string)
 * into an array of AdminRow objects.
 */
export function parseAdminCsv(csvText: string): AdminRow[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const header = splitCsvLine(lines[0]) as Array<keyof AdminRow>;
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    const row: Record<string, string> = {};
    header.forEach((key, i) => {
      row[key] = values[i] ?? '';
    });
    return row as unknown as AdminRow;
  });
}

/** The value that appears most often. */
function mostCommon(counts: Map<string, number>): string {
  return [...counts].reduce((best, next) => (next[1] > best[1] ? next : best))[0];
}

/**
 * Build a flat lookup map from parsed admin rows.
 *
 * The source has a few villages filed under the wrong province. A district's
 * province is therefore decided by most of its rows, and a province's name by
 * most of its own, so that one bad row cannot rename a province.
 */
export function buildAdminLookup(rows: AdminRow[]): AdminLookup {
  const provincesOf = new Map<string, Map<string, number>>();
  const namesOf = new Map<string, Map<string, number>>();
  const count = (into: typeof namesOf, key: string, value: string) => {
    if (!key || !value) return;
    const counts = into.get(key) ?? new Map<string, number>();
    counts.set(value, (counts.get(value) ?? 0) + 1);
    into.set(key, counts);
  };
  for (const row of rows) {
    count(provincesOf, row.district_code, row.province_code);
    count(namesOf, row.province_code, row.province_name);
  }

  const lookup: AdminLookup = {};
  for (const row of rows) {
    const { district_code: district, sector_code: sector, cell_code: cell, village_code: village } = row;
    const provinces = provincesOf.get(district);
    const province = provinces ? mostCommon(provinces) : row.province_code;
    if (province && !lookup[province]) {
      const names = namesOf.get(province);
      lookup[province] = { type: 'province', name: names ? mostCommon(names) : row.province_name };
    }
    if (district && !lookup[district]) lookup[district] = { type: 'district', name: row.district_name, province };
    if (sector && !lookup[sector]) lookup[sector] = { type: 'sector', name: row.sector_name, district, province };
    if (cell && !lookup[cell]) lookup[cell] = { type: 'cell', name: row.cell_name, sector, district, province };
    if (village && !lookup[village]) {
      lookup[village] = { type: 'village', name: row.village_name, cell, sector, district, province };
    }
  }
  return lookup;
}

/**
 * Get all provinces from the lookup as { code, name }[].
 */
export function getProvinces(lookup: AdminLookup): AdminOption[] {
  return Object.entries(lookup)
    .filter(([, v]) => v.type === 'province')
    .map(([code, v]) => ({ code, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Get districts optionally filtered by province code.
 */
export function getDistricts(lookup: AdminLookup, provinceCode?: string): AdminOption[] {
  return Object.entries(lookup)
    .filter(([, v]) => v.type === 'district' && (!provinceCode || v.province === provinceCode))
    .map(([code, v]) => ({ code, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Get sectors optionally filtered by district code.
 */
export function getSectors(lookup: AdminLookup, districtCode?: string): AdminOption[] {
  return Object.entries(lookup)
    .filter(([, v]) => v.type === 'sector' && (!districtCode || v.district === districtCode))
    .map(([code, v]) => ({ code, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Get cells optionally filtered by sector code.
 */
export function getCells(lookup: AdminLookup, sectorCode?: string): AdminOption[] {
  return Object.entries(lookup)
    .filter(([, v]) => v.type === 'cell' && (!sectorCode || v.sector === sectorCode))
    .map(([code, v]) => ({ code, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Get villages optionally filtered by cell code.
 */
export function getVillages(lookup: AdminLookup, cellCode?: string): AdminOption[] {
  return Object.entries(lookup)
    .filter(([, v]) => v.type === 'village' && (!cellCode || v.cell === cellCode))
    .map(([code, v]) => ({ code, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Resolve a code to its full path string, e.g.:
 *   "Southern / Nyaruguru / Ngoma / Rubona / Agasaka"
 */
export function resolveAdminPath(lookup: AdminLookup, code: string): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  let currentCode: string | undefined = code;
  while (currentCode && !seen.has(currentCode)) {
    seen.add(currentCode);
    const current: AdminLookup[string] | undefined = lookup[currentCode];
    if (!current) break;
    parts.unshift(current.name);
    if (current.type === 'village') { currentCode = current.cell; }
    else if (current.type === 'cell') { currentCode = current.sector; }
    else if (current.type === 'sector') { currentCode = current.district; }
    else if (current.type === 'district') { currentCode = current.province; }
    else { break; }
  }
  return parts.join(' / ');
}

export interface AdminMatch extends AdminOption {
  level: AdminLevel;
  path: string;
}

/**
 * Find places by name at any level. Case and accents are ignored, and names
 * that match exactly come before names that only start with the text.
 */
export function searchAdmin(
  lookup: AdminLookup,
  text: string,
  options: { level?: AdminLevel; limit?: number } = {},
): AdminMatch[] {
  const { level, limit = 20 } = options;
  if (limit <= 0) return [];
  const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const wanted = plain(text);
  if (!wanted) return [];
  const exact: string[] = [];
  const starts: string[] = [];
  for (const [code, entry] of Object.entries(lookup)) {
    if (level && entry.type !== level) continue;
    const name = plain(entry.name);
    if (name === wanted) exact.push(code);
    else if (name.startsWith(wanted)) starts.push(code);
  }
  const byName = (a: string, b: string) => lookup[a].name.localeCompare(lookup[b].name);
  exact.sort(byName);
  starts.sort(byName);
  return [...exact, ...starts].slice(0, limit).map((code) => ({
    code,
    name: lookup[code].name,
    level: lookup[code].type,
    path: resolveAdminPath(lookup, code),
  }));
}
