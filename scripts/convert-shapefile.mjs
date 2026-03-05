/**
 * convert-shapefile.mjs
 *
 * Converts the Rwanda Village.shp (TM_Rwanda / EPSG-like projected CRS)
 * to WGS84 GeoJSON, writes two output files:
 *   data/villages.json      – full GeoJSON FeatureCollection (may be large)
 *   data/admin-lookup.json  – flat lookup: code → { name, parent codes }
 *
 * Usage:
 *   node scripts/convert-shapefile.mjs [path/to/Village.shp]
 *
 * Requires: shpjs, proj4   (npm install --save-dev shpjs proj4)
 *
 * The shapefile uses TM_Rwanda:
 *   Transverse Mercator, Central Meridian 30°E, False Easting 500000,
 *   False Northing 5000000, Scale 0.9999, Origin lat 0°
 *   Datum: ITRF_2005 ≈ WGS84
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// ──────────────────────────────────────────────────
// TM_Rwanda → WGS84 reprojection using proj4
// ──────────────────────────────────────────────────
let proj4;
try {
  const m = await import('proj4');
  proj4 = m.default ?? m;
} catch {
  console.error('\nMissing dependency. Run:\n  npm install --save-dev shpjs proj4\n');
  process.exit(1);
}

const TM_RWANDA =
  '+proj=tmerc +lat_0=0 +lon_0=30 +k=0.9999 +x_0=500000 +y_0=5000000 ' +
  '+ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';

const WGS84 = '+proj=longlat +datum=WGS84 +no_defs';

proj4.defs('TM_RWANDA', TM_RWANDA);
proj4.defs('WGS84', WGS84);

function tmToWgs84(coord) {
  // coord = [easting, northing]
  return proj4('TM_RWANDA', 'WGS84', coord);
}

function reprojectRing(ring) {
  return ring.map(([x, y]) => {
    const [lng, lat] = tmToWgs84([x, y]);
    // Round to 5 decimal places (~1 m precision) to shrink file size
    return [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];
  });
}

function reprojectGeometry(geom) {
  if (!geom) return geom;
  if (geom.type === 'Polygon') {
    return { ...geom, coordinates: geom.coordinates.map(reprojectRing) };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      ...geom,
      coordinates: geom.coordinates.map((poly) => poly.map(reprojectRing)),
    };
  }
  return geom;
}

// ──────────────────────────────────────────────────
// Load shapefile
// ──────────────────────────────────────────────────
let combine, parseShp, parseDbf;
try {
  const m = await import('shpjs');
  combine  = m.combine;
  parseShp = m.parseShp;
  parseDbf = m.parseDbf;
} catch {
  console.error('\nMissing dependency. Run:\n  npm install --save-dev shpjs proj4\n');
  process.exit(1);
}

const shpPath = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(ROOT, 'me-platform-frontend/public/maps/RWA Villages/Village.shp');

// shpjs needs the .shp/.dbf as ArrayBuffers
const shpBuf = readFileSync(shpPath).buffer.slice(
  readFileSync(shpPath).byteOffset,
  readFileSync(shpPath).byteOffset + readFileSync(shpPath).byteLength,
);
const dbfRaw = readFileSync(shpPath.replace('.shp', '.dbf'));
const dbfBuf = dbfRaw.buffer.slice(dbfRaw.byteOffset, dbfRaw.byteOffset + dbfRaw.byteLength);

console.log(`Reading shapefile: ${shpPath}`);
const rawGeojson = await combine([
  parseShp(shpBuf),
  parseDbf(dbfBuf),
]);

console.log(`Loaded ${rawGeojson.features.length} features`);

// ──────────────────────────────────────────────────
// Reproject + clean features
// ──────────────────────────────────────────────────
const adminLookup = {};

const features = rawGeojson.features
  .filter((f) => f.geometry != null)
  .map((f) => {
    const p = f.properties ?? {};

    // Normalise property names (vary by shapefile version)
    const villageCode = String(p.Village_ID ?? p.Code_vill_ ?? p.Code_vill1 ?? '').trim();
    const villageName = String(p.Village ?? p.Name ?? '').trim();
    const cellCode    = String(p.Cell_ID ?? p.Code_cell_ ?? '').trim();
    const cellName    = String(p.Cellule_1 ?? p.Cell ?? '').trim();
    const sectorCode  = String(p.Sector_ID ?? p.Code_Sect ?? '').trim();
    const sectorName  = String(p.Sector_1 ?? p.Sector ?? '').trim();
    const distCode    = String(p.Distr_ID ?? p.code_Dist ?? '').trim();
    const distName    = String(p.District ?? '').trim();
    const provCode    = String(p.Prov_ID ?? p.Code_Prov ?? '').trim();
    const provName    = String(p.Province ?? p.Prov_name ?? '').trim();
    const population  = Number(p.Population ?? p.SUM_Popula ?? 0) || 0;
    const households  = Number(p.Household ?? p.SUM_Househ ?? 0) || 0;
    const areaKm      = Number(p.Area_KM ?? 0) || 0;

    // Build lookup entry
    if (villageCode) {
      adminLookup[villageCode] = {
        type: 'village',
        name: villageName,
        cell: cellCode,
        sector: sectorCode,
        district: distCode,
        province: provCode,
      };
    }
    if (cellCode && !adminLookup[cellCode]) {
      adminLookup[cellCode] = { type: 'cell', name: cellName, sector: sectorCode, district: distCode, province: provCode };
    }
    if (sectorCode && !adminLookup[sectorCode]) {
      adminLookup[sectorCode] = { type: 'sector', name: sectorName, district: distCode, province: provCode };
    }
    if (distCode && !adminLookup[distCode]) {
      adminLookup[distCode] = { type: 'district', name: distName, province: provCode };
    }
    if (provCode && !adminLookup[provCode]) {
      adminLookup[provCode] = { type: 'province', name: provName };
    }

    return {
      type: 'Feature',
      id: villageCode || undefined,
      properties: {
        village_code: villageCode,
        village_name: villageName,
        cell_code: cellCode,
        cell_name: cellName,
        sector_code: sectorCode,
        sector_name: sectorName,
        district_code: distCode,
        district_name: distName,
        province_code: provCode,
        province_name: provName,
        population,
        households,
        area_km: areaKm,
      },
      geometry: reprojectGeometry(f.geometry),
    };
  });

const geojson = { type: 'FeatureCollection', features };

// ──────────────────────────────────────────────────
// Write outputs
// ──────────────────────────────────────────────────
mkdirSync(resolve(ROOT, 'data'), { recursive: true });

const villagesPath = resolve(ROOT, 'data/villages.json');
writeFileSync(villagesPath, JSON.stringify(geojson));
const sizeMb = (readFileSync(villagesPath).length / 1024 / 1024).toFixed(1);
console.log(`Wrote data/villages.json  (${features.length} features, ${sizeMb} MB)`);

const lookupPath = resolve(ROOT, 'data/admin-lookup.json');
writeFileSync(lookupPath, JSON.stringify(adminLookup, null, 2));
console.log(`Wrote data/admin-lookup.json  (${Object.keys(adminLookup).length} entries)`);

console.log('\nDone! Run `npm run build` to bundle the package.');
