import type { ResolvedLocation } from 'sovana-geo-time';
import { vanmenhWasm } from './wasmDispatch.js';

export type LocationSuggestionKind =
  | 'post2025'
  | 'legacy63'
  | 'district'
  | 'historical_alias'
  | 'special_zone';

export interface ServerLocationCandidate {
  id: string;
  queryValue: string;
  displayName: string;
  subtitle: string;
  badgeLabel: string;
  kind: LocationSuggestionKind;
  canonicalName: string;
  post2025Name?: string | undefined;
  lat: number;
  lon: number;
  wideLongitudeWarning?: boolean | undefined;
}

export function searchServerLocations(
  rawQuery: string,
  limit = 10,
): {
  items: ServerLocationCandidate[];
  resolved: ResolvedLocation | null;
} {
  return vanmenhWasm('helpers.searchLocations', { rawQuery, limit });
}
