import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  CircleMarker,
  Tooltip,
  Popup,
  useMap,
} from 'react-leaflet';
import type { Layer, LeafletMouseEvent, PathOptions } from 'leaflet';
import type {
  RwandaMapProps,
  VillageProperties,
  ProvinceProperties,
} from '../types.js';

// ──────────────────────────────────────────────────────────────────────────────
// Rwanda bounds [SW, NE]
// ──────────────────────────────────────────────────────────────────────────────
const RWANDA_BOUNDS: [[number, number], [number, number]] = [
  [-2.95, 28.8],
  [-1.02, 30.95],
];

const DEFAULT_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
const DEFAULT_TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

// ──────────────────────────────────────────────────────────────────────────────
// Tiny subcomponent that resets view when layer prop changes
// ──────────────────────────────────────────────────────────────────────────────
function BoundsResetter() {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(RWANDA_BOUNDS);
  }, [map]);
  return null;
}

// ──────────────────────────────────────────────────────────────────────────────
// Main component
// ──────────────────────────────────────────────────────────────────────────────
export function RwandaMap({
  layer = 'provinces',
  height = '500px',
  width = '100%',
  tileUrl = DEFAULT_TILE_URL,
  tileAttribution = DEFAULT_TILE_ATTR,
  fillColor = '#3b82f6',
  fillOpacity = 0.15,
  color = '#1d4ed8',
  weight = 1,
  onFeatureClick,
  onFeatureHover,
  className,
  markers = [],
}: RwandaMapProps) {
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  // ── Lazy-load GeoJSON data ──────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // Dynamic import — bundlers (Vite, Webpack, Next.js) will split this chunk.
        // Falls back to fetch() if dynamic import of JSON is not supported.
        let data: GeoJSON.FeatureCollection | null = null;
        try {
          if (layer === 'villages') {
            const mod = await import('../../data/villages.json');
            data = (mod.default ?? mod) as unknown as GeoJSON.FeatureCollection;
          } else {
            const mod = await import('../../data/provinces.json');
            data = (mod.default ?? mod) as unknown as GeoJSON.FeatureCollection;
          }
        } catch {
          // Fallback: fetch from public path (works in Next.js / CRA)
          const url = layer === 'villages'
            ? '/rwanda-geo-map/villages.json'
            : '/rwanda-geo-map/provinces.json';
          const res = await fetch(url);
          data = await res.json() as GeoJSON.FeatureCollection;
        }
        if (!cancelled && data) setGeoData(data);
      } catch (err) {
        console.warn('[rwanda-geo-map] Could not load GeoJSON layer:', layer, err);
      }
    }
    setGeoData(null);
    load();
    return () => { cancelled = true; };
  }, [layer]);

  // ── Stable style function ───────────────────────────────────────────────
  const styleFunc = useCallback(
    (): PathOptions => ({ fillColor, fillOpacity, color, weight }),
    [fillColor, fillOpacity, color, weight],
  );

  // ── Interaction handlers ────────────────────────────────────────────────
  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature, leafletLayer: Layer) => {
      const props = feature.properties as VillageProperties | ProvinceProperties;
      if (!props) return;

      leafletLayer.on({
        mouseover(e: LeafletMouseEvent) {
          (e.target as L.Path).setStyle({ fillOpacity: fillOpacity + 0.25, weight: weight + 1 });
          const name = 'village_name' in props ? props.village_name : props.name;
          setHoveredName(name ?? null);
          onFeatureHover?.(props);
        },
        mouseout(e: LeafletMouseEvent) {
          (e.target as L.Path).setStyle({ fillOpacity, weight });
          setHoveredName(null);
          onFeatureHover?.(null);
        },
        click() {
          onFeatureClick?.(props);
        },
      });
    },
    [fillOpacity, weight, onFeatureClick, onFeatureHover],
  );

  // ── Stable GeoJSON key (re-mounts layer when data changes) ─────────────
  const geoJsonKey = useMemo(
    () => `${layer}-${geoData ? geoData.features.length : 0}`,
    [layer, geoData],
  );

  const wrapperStyle: React.CSSProperties = {
    position: 'relative',
    width,
    height,
  };

  return (
    <div className={className} style={wrapperStyle}>
      <MapContainer
        bounds={RWANDA_BOUNDS}
        maxBounds={RWANDA_BOUNDS}
        maxBoundsViscosity={0.8}
        zoomControl
        attributionControl
        minZoom={7}
        maxZoom={18}
        style={{ width: '100%', height: '100%' }}
      >
        <BoundsResetter />

        <TileLayer
          attribution={tileAttribution}
          url={tileUrl}
          noWrap
        />

        {geoData && (
          <GeoJSON
            key={geoJsonKey}
            data={geoData}
            style={styleFunc}
            onEachFeature={onEachFeature}
          />
        )}

        {markers.map((pin, idx) => (
          <CircleMarker
            key={idx}
            center={[pin.lat, pin.lng]}
            radius={10}
            pathOptions={{
              color: pin.color ?? '#2563eb',
              fillColor: pin.color ?? '#2563eb',
              fillOpacity: 0.8,
              weight: 2,
            }}
          >
            {pin.label && (
              <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{pin.label}</span>
              </Tooltip>
            )}
            {pin.popup && (
              <Popup closeButton={false} maxWidth={240}>
                <div style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>{pin.popup}</div>
              </Popup>
            )}
          </CircleMarker>
        ))}
      </MapContainer>

      {/* Hover label overlay */}
      {hoveredName && (
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15,23,42,0.85)',
            color: '#f8fafc',
            padding: '4px 12px',
            borderRadius: 99,
            fontSize: '0.78rem',
            fontWeight: 600,
            pointerEvents: 'none',
            zIndex: 1000,
            whiteSpace: 'nowrap',
          }}
        >
          {hoveredName}
        </div>
      )}
    </div>
  );
}
