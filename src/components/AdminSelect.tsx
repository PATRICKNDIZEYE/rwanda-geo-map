import React, { useState } from 'react';
import type { AdminLookup } from '../types.js';
import { useRwandaAdmin } from '../hooks/useRwandaAdmin.js';

export interface AdminSelectProps {
  lookup: AdminLookup;
  /** Minimum depth to show. Default: 'province' */
  maxDepth?: 'province' | 'district' | 'sector' | 'cell' | 'village';
  /** Called with the selected code + admin level whenever selection changes */
  onChange?: (code: string, level: string, path: string) => void;
  /** Label prefix. Default: '' */
  labelPrefix?: string;
  /** CSS class for each <select> element */
  selectClassName?: string;
  /** CSS class for each <label> element */
  labelClassName?: string;
  /** Wrapper div CSS class */
  className?: string;
}

const DEPTH_ORDER = ['province', 'district', 'sector', 'cell', 'village'] as const;

/**
 * Cascading admin select component.
 *
 * ```tsx
 * import adminLookup from 'rwanda-geo-map/data/admin-lookup';
 * import { AdminSelect } from 'rwanda-geo-map';
 *
 * <AdminSelect lookup={adminLookup} maxDepth="sector" onChange={(code, level, path) => ...} />
 * ```
 */
export function AdminSelect({
  lookup,
  maxDepth = 'village',
  onChange,
  labelPrefix = '',
  selectClassName,
  labelClassName,
  className,
}: AdminSelectProps) {
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [sectorCode, setSectorCode] = useState('');
  const [cellCode, setCellCode] = useState('');
  const [villageCode, setVillageCode] = useState('');

  const { provinces, districts, sectors, cells, villages, resolvePath } =
    useRwandaAdmin(lookup, { provinceCode, districtCode, sectorCode, cellCode });

  const maxIdx = DEPTH_ORDER.indexOf(maxDepth);

  function handleChange(level: typeof DEPTH_ORDER[number], code: string) {
    // Reset deeper levels
    if (level === 'province')  { setProvinceCode(code); setDistrictCode(''); setSectorCode(''); setCellCode(''); setVillageCode(''); }
    if (level === 'district')  { setDistrictCode(code); setSectorCode(''); setCellCode(''); setVillageCode(''); }
    if (level === 'sector')    { setSectorCode(code); setCellCode(''); setVillageCode(''); }
    if (level === 'cell')      { setCellCode(code); setVillageCode(''); }
    if (level === 'village')   { setVillageCode(code); }
    if (code) onChange?.(code, level, resolvePath(code));
  }

  const selectStyle: React.CSSProperties = !selectClassName
    ? { display: 'block', width: '100%', padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '0.875rem', background: '#fff', marginTop: 4 }
    : {};

  const labelStyle: React.CSSProperties = !labelClassName
    ? { display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 8 }
    : {};

  const wrapStyle: React.CSSProperties = !className
    ? { display: 'flex', flexDirection: 'column', gap: 12 }
    : {};

  return (
    <div className={className} style={wrapStyle}>
      {/* Province */}
      <label style={labelStyle} className={labelClassName}>
        {labelPrefix}Province
        <select
          style={selectStyle}
          className={selectClassName}
          value={provinceCode}
          onChange={(e) => handleChange('province', e.target.value)}
        >
          <option value="">— Select Province —</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>{p.name}</option>
          ))}
        </select>
      </label>

      {/* District */}
      {maxIdx >= 1 && provinceCode && (
        <label style={labelStyle} className={labelClassName}>
          {labelPrefix}District
          <select
            style={selectStyle}
            className={selectClassName}
            value={districtCode}
            onChange={(e) => handleChange('district', e.target.value)}
          >
            <option value="">— Select District —</option>
            {districts.map((d) => (
              <option key={d.code} value={d.code}>{d.name}</option>
            ))}
          </select>
        </label>
      )}

      {/* Sector */}
      {maxIdx >= 2 && districtCode && (
        <label style={labelStyle} className={labelClassName}>
          {labelPrefix}Sector
          <select
            style={selectStyle}
            className={selectClassName}
            value={sectorCode}
            onChange={(e) => handleChange('sector', e.target.value)}
          >
            <option value="">— Select Sector —</option>
            {sectors.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
        </label>
      )}

      {/* Cell */}
      {maxIdx >= 3 && sectorCode && (
        <label style={labelStyle} className={labelClassName}>
          {labelPrefix}Cell
          <select
            style={selectStyle}
            className={selectClassName}
            value={cellCode}
            onChange={(e) => handleChange('cell', e.target.value)}
          >
            <option value="">— Select Cell —</option>
            {cells.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </label>
      )}

      {/* Village */}
      {maxIdx >= 4 && cellCode && (
        <label style={labelStyle} className={labelClassName}>
          {labelPrefix}Village
          <select
            style={selectStyle}
            className={selectClassName}
            value={villageCode}
            onChange={(e) => handleChange('village', e.target.value)}
          >
            <option value="">— Select Village —</option>
            {villages.map((v) => (
              <option key={v.code} value={v.code}>{v.name}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
