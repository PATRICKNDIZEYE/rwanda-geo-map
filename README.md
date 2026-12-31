# rwanda-geo-map

Rwanda administrative boundary data + React map component.
Rwanda GIS data — provinces → districts → sectors → cells → **14,815 villages**, all in WGS84 GeoJSON, ready to use.

---

## Install

```bash
npm install github:PATRICKNDIZEYE/rwanda-geo-map leaflet react-leaflet
```

Only need the data and the lookup functions? Leave out the map libraries and import from `rwanda-geo-map/data`:

```bash
npm install github:PATRICKNDIZEYE/rwanda-geo-map
```

The download is large because it includes every village boundary.

---

## Quick start — map

```tsx
import 'leaflet/dist/leaflet.css';
import { RwandaMap } from 'rwanda-geo-map';

export default function App() {
  return (
    <RwandaMap
      layer="provinces"
      height="500px"
      onFeatureClick={(props) => console.log(props.name)}
    />
  );
}
```

Switch to village-level boundaries (lazy-loaded, ~62 MB GeoJSON — be patient):

```tsx
<RwandaMap layer="villages" height="600px" />
```

Add pins:

```tsx
<RwandaMap
  layer="provinces"
  markers={[
    { lat: -1.9441, lng: 30.0619, label: 'Kigali', color: '#ef4444', popup: 'Capital city' },
    { lat: -2.6010, lng: 29.7390, label: 'Butare', color: '#10b981' },
  ]}
/>
```

---

## Cascading admin select

Drop-in province → district → sector → cell → village select chain:

```tsx
import adminLookup from 'rwanda-geo-map/data/admin-lookup';
import { AdminSelect } from 'rwanda-geo-map';

<AdminSelect
  lookup={adminLookup}
  maxDepth="sector"
  onChange={(code, level, path) =>
    console.log(code, level, path) // "2309", "sector", "South/Amajyepfo / Nyaruguru / Ngoma"
  }
/>
```

---

## useRwandaAdmin hook

Build your own custom selects:

```tsx
import { useState } from 'react';
import { useRwandaAdmin } from 'rwanda-geo-map';
import adminLookup from 'rwanda-geo-map/data/admin-lookup';

function LocationPicker() {
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');

  const { provinces, districts, resolvePath } = useRwandaAdmin(adminLookup, {
    provinceCode,
  });

  return (
    <>
      <select onChange={(e) => setProvinceCode(e.target.value)}>
        <option value="">Province</option>
        {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
      </select>

      {provinceCode && (
        <select onChange={(e) => setDistrictCode(e.target.value)}>
          <option value="">District</option>
          {districts.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
        </select>
      )}

      {districtCode && <p>{resolvePath(districtCode)}</p>}
    </>
  );
}
```

---

## Raw data

### provinces.json
5 province polygons, simplified, in WGS84.

```js
import provinces from 'rwanda-geo-map/data/provinces';
// → GeoJSON FeatureCollection with { name, code } properties
```

### villages.json
14,815 village polygons, WGS84, with full admin hierarchy in properties.

```js
import villages from 'rwanda-geo-map/data/villages';
// → GeoJSON FeatureCollection
// Each feature.properties: {
//   village_code, village_name,
//   cell_code, cell_name,
//   sector_code, sector_name,
//   district_code, district_name,
//   province_code, province_name,
//   population, households, area_km
// }
```

> **Note**: villages.json is ~62 MB uncompressed. Dynamic import / lazy-load recommended.

### admin-lookup.json
Flat lookup of all 17,416 admin units:

```js
import lookup from 'rwanda-geo-map/data/admin-lookup';
// lookup["23090601"] → { type: "village", name: "Agasaka", cell: "230906", ... }
// lookup["23"] → { type: "district", name: "Nyaruguru", province: "2" }
```

---

## Utility functions (no React)

```ts
import {
  getProvinces,
  getDistricts,
  getSectors,
  getCells,
  getVillages,
  resolveAdminPath,
  parseAdminCsv,
  buildAdminLookup,
} from 'rwanda-geo-map/data';
import lookup from 'rwanda-geo-map/data/admin-lookup';

getProvinces(lookup);
// [{ code: "5", name: "East/Iburasirazuba" }, ...]

getDistricts(lookup, "2"); // filtered to Southern Province
getSectors(lookup, "23");
getCells(lookup, "2309");
getVillages(lookup, "230906");

resolveAdminPath(lookup, "23090601");
// "South/Amajyepfo / Nyaruguru / Ngoma / Rubona / Agasaka"
```

---

### Finding a place by name

```ts
import { searchAdmin } from 'rwanda-geo-map/data';

searchAdmin(lookup, 'kabeza', { level: 'village', limit: 5 });
// [{ code, name: "Kabeza", level: "village", path: "... / Kabeza" }, ...]
```

Exact names come first, then names that start with the text. Leave out `level` to search everything.

---

## Regenerating GeoJSON from the original shapefile

If you have your own copy of the RNRA village shapefile:

```bash
# Install build-time deps
npm install --save-dev shpjs proj4

# Run the conversion (reprojects TM_Rwanda → WGS84)
node scripts/convert-shapefile.mjs /path/to/Village.shp
```

The script reprojects coordinates from `TM_Rwanda` (EPSG Transverse Mercator, central meridian 30°E) to WGS84 and writes `data/villages.json`.

---

## Admin hierarchy

```
Province (5)
  └── District (30)
        └── Sector (417)
              └── Cell (2149)
                    └── Village (14,815)
```

Province codes: `1` (City of Kigali), `2` (Southern), `3` (Western), `4` (Northern), `5` (Eastern). A district code starts with its province's code, a sector code with its district's, and so on.

---

## Data source

Village boundaries from Rwanda Natural Resources Authority (RNRA), originally produced 2012, WGS84. Administrative lookup from NISR Rwanda Statistics.

---

### Known issue

Three of the 14,815 villages in `villages.json` carry the wrong province code or name, as they do in the source. They are in Nyarugenge, Ngororero and Kayonza districts. `admin-lookup.json` is correct, so prefer it when you need a village's province.

## Development

```bash
npm install
npm run typecheck
npm test          # builds, then checks the functions and the data
```
