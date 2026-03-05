import { useMemo } from 'react';
import type { AdminLookup, UseRwandaAdminOptions, UseRwandaAdminResult } from '../types.js';
import {
  getProvinces,
  getDistricts,
  getSectors,
  getCells,
  getVillages,
  resolveAdminPath,
} from '../utils/admin.js';

/**
 * Hook that derives cascading admin option lists from a lookup map.
 *
 * ```tsx
 * import adminLookup from 'rwanda-geo-map/data/admin-lookup';
 * import { useRwandaAdmin } from 'rwanda-geo-map';
 *
 * const { provinces, districts } = useRwandaAdmin(adminLookup, {
 *   provinceCode: selectedProvince,
 * });
 * ```
 */
export function useRwandaAdmin(
  lookup: AdminLookup,
  options: UseRwandaAdminOptions = {},
): UseRwandaAdminResult {
  const { provinceCode, districtCode, sectorCode, cellCode } = options;

  const provinces = useMemo(() => getProvinces(lookup), [lookup]);
  const districts = useMemo(() => getDistricts(lookup, provinceCode), [lookup, provinceCode]);
  const sectors   = useMemo(() => getSectors(lookup, districtCode), [lookup, districtCode]);
  const cells     = useMemo(() => getCells(lookup, sectorCode), [lookup, sectorCode]);
  const villages  = useMemo(() => getVillages(lookup, cellCode), [lookup, cellCode]);

  const resolvePath = useMemo(
    () => (code: string) => resolveAdminPath(lookup, code),
    [lookup],
  );

  return { provinces, districts, sectors, cells, villages, resolvePath };
}
