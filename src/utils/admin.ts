import type { AdminLookup, AdminOption, AdminRow } from '../types.js';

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

/**
 * Build a flat lookup map from parsed admin rows.
 */
export function buildAdminLookup(rows: AdminRow[]): AdminLookup {
  const lookup: AdminLookup = {};
  for (const row of rows) {
    if (row.province_code && !lookup[row.province_code]) {
      lookup[row.province_code] = { type: 'province', name: row.province_name };
    }
    if (row.district_code && !lookup[row.district_code]) {
      lookup[row.district_code] = { type: 'district', name: row.district_name, province: row.province_code };
    }
    if (row.sector_code && !lookup[row.sector_code]) {
      lookup[row.sector_code] = { type: 'sector', name: row.sector_name, district: row.district_code, province: row.province_code };
    }
    if (row.cell_code && !lookup[row.cell_code]) {
      lookup[row.cell_code] = { type: 'cell', name: row.cell_name, sector: row.sector_code, district: row.district_code, province: row.province_code };
    }
    if (row.village_code && !lookup[row.village_code]) {
      lookup[row.village_code] = {
        type: 'village',
        name: row.village_name,
        cell: row.cell_code,
        sector: row.sector_code,
        district: row.district_code,
        province: row.province_code,
      };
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
  let current: AdminLookup[string] | undefined = lookup[code];
  while (current) {
    parts.unshift(current.name);
    if (current.type === 'village') { current = lookup[current.cell]; }
    else if (current.type === 'cell') { current = lookup[current.sector]; }
    else if (current.type === 'sector') { current = lookup[current.district]; }
    else if (current.type === 'district') { current = lookup[current.province]; }
    else { break; }
  }
  return parts.join(' / ');
}
