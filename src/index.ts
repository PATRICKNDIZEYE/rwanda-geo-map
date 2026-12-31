// ── Components (require react-leaflet + leaflet peer deps) ────────────────────
export { RwandaMap } from './components/RwandaMap.js';
export { AdminSelect } from './components/AdminSelect.js';

// ── Hooks ─────────────────────────────────────────────────────────────────────
export { useRwandaAdmin } from './hooks/useRwandaAdmin.js';

// ── Utility functions (framework-agnostic) ───────────────────────────────────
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

// ── TypeScript types ──────────────────────────────────────────────────────────
export type {
  AdminLevel,
  AdminRow,
  AdminEntry,
  AdminLookup,
  AdminOption,
  ProvinceEntry,
  DistrictEntry,
  SectorEntry,
  CellEntry,
  VillageEntry,
  VillageProperties,
  VillageFeature,
  VillageFeatureCollection,
  ProvinceProperties,
  ProvinceFeature,
  ProvinceFeatureCollection,
  RwandaMapProps,
  MarkerPin,
  UseRwandaAdminOptions,
  UseRwandaAdminResult,
} from './types.js';
