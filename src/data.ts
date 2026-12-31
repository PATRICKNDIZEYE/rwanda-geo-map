/**
 * Data-only entry point — no React required.
 *
 * Import the bundled GeoJSON + lookup directly:
 *   import { provincesGeoJson, adminLookup } from 'rwanda-geo-map/data';
 *
 * For the villages GeoJSON (large file), use the JSON path directly:
 *   import villages from 'rwanda-geo-map/data/villages';
 */

// Re-export the utility functions for non-React usage
export {
  parseAdminCsv,
  buildAdminLookup,
  getProvinces,
  getDistricts,
  getSectors,
  getCells,
  getVillages,
  resolveAdminPath,
  searchAdmin,
} from './utils/admin.js';
export type { AdminMatch } from './utils/admin.js';

export type {
  AdminLevel,
  AdminRow,
  AdminEntry,
  AdminLookup,
  AdminOption,
  ProvinceProperties,
  VillageProperties,
} from './types.js';
