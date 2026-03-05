import type { FeatureCollection, Feature, Polygon, MultiPolygon } from 'geojson';

// ── Admin level ─────────────────────────────────────────────────────────────

export type AdminLevel = 'province' | 'district' | 'sector' | 'cell' | 'village';

// ── Lookup types ─────────────────────────────────────────────────────────────

export interface ProvinceEntry {
  type: 'province';
  name: string;
}

export interface DistrictEntry {
  type: 'district';
  name: string;
  province: string;
}

export interface SectorEntry {
  type: 'sector';
  name: string;
  district: string;
  province: string;
}

export interface CellEntry {
  type: 'cell';
  name: string;
  sector: string;
  district: string;
  province: string;
}

export interface VillageEntry {
  type: 'village';
  name: string;
  cell: string;
  sector: string;
  district: string;
  province: string;
}

export type AdminEntry =
  | ProvinceEntry
  | DistrictEntry
  | SectorEntry
  | CellEntry
  | VillageEntry;

export type AdminLookup = Record<string, AdminEntry>;

// ── CSV admin row (from Villages Data.csv) ───────────────────────────────────

export interface AdminRow {
  province_name: string;
  province_code: string;
  district_name: string;
  district_code: string;
  sector_name: string;
  sector_code: string;
  cell_name: string;
  cell_code: string;
  village_name: string;
  village_code: string;
}

// ── GeoJSON properties for village features ──────────────────────────────────

export interface VillageProperties {
  village_code: string;
  village_name: string;
  cell_code: string;
  cell_name: string;
  sector_code: string;
  sector_name: string;
  district_code: string;
  district_name: string;
  province_code: string;
  province_name: string;
  population: number;
  households: number;
  area_km: number;
}

export type VillageFeature = Feature<Polygon | MultiPolygon, VillageProperties>;
export type VillageFeatureCollection = FeatureCollection<Polygon | MultiPolygon, VillageProperties>;

// ── Province GeoJSON properties ──────────────────────────────────────────────

export interface ProvinceProperties {
  name: string;
  code: string;
}

export type ProvinceFeature = Feature<Polygon | MultiPolygon, ProvinceProperties>;
export type ProvinceFeatureCollection = FeatureCollection<Polygon | MultiPolygon, ProvinceProperties>;

// ── Map component props ───────────────────────────────────────────────────────

export interface RwandaMapProps {
  /** Which boundary layer to draw. Default: 'provinces' */
  layer?: 'provinces' | 'villages';
  /** Height of the map container. Default: '500px' */
  height?: string | number;
  /** Width of the map container. Default: '100%' */
  width?: string | number;
  /** Map tile URL template. Default: CartoDB light */
  tileUrl?: string;
  /** Tile attribution string */
  tileAttribution?: string;
  /** Fill colour for boundaries. Default: '#3b82f6' */
  fillColor?: string;
  /** Fill opacity. Default: 0.15 */
  fillOpacity?: number;
  /** Border colour. Default: '#1d4ed8' */
  color?: string;
  /** Border weight. Default: 1 */
  weight?: number;
  /** Called when a province/village feature is clicked */
  onFeatureClick?: (properties: VillageProperties | ProvinceProperties) => void;
  /** Called when a province/village feature is hovered */
  onFeatureHover?: (properties: VillageProperties | ProvinceProperties | null) => void;
  /** Extra CSS class on the wrapper div */
  className?: string;
  /** Pin markers to show on the map */
  markers?: MarkerPin[];
}

export interface MarkerPin {
  lat: number;
  lng: number;
  /** Colour of the circle marker. Default: '#2563eb' */
  color?: string;
  /** Label shown on hover */
  label?: string;
  /** Popup content (plain text or React node) */
  popup?: string;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export interface UseRwandaAdminOptions {
  /** Pre-filter by province code */
  provinceCode?: string;
  /** Pre-filter by district code */
  districtCode?: string;
  /** Pre-filter by sector code */
  sectorCode?: string;
  /** Pre-filter by cell code */
  cellCode?: string;
}

export interface AdminOption {
  code: string;
  name: string;
}

export interface UseRwandaAdminResult {
  provinces: AdminOption[];
  districts: AdminOption[];
  sectors: AdminOption[];
  cells: AdminOption[];
  villages: AdminOption[];
  resolvePath: (code: string) => string;
}
