import {
  loadGeoDataset,
  normalizeSearchKey,
  resolveLocation,
  type ResolvedLocation,
} from '@sovana/geo-time';

export type LocationSuggestionKind =
  | 'post2025'
  | 'legacy63'
  | 'district'
  | 'historical_alias'
  | 'special_zone';

export interface LocationSuggestion {
  id: string;
  queryValue: string;
  displayName: string;
  subtitle: string;
  badgeLabel: string;
  kind: LocationSuggestionKind;
  lat: number;
  lon: number;
  searchTokens: string;
  wideLongitudeWarning?: boolean;
}

let cachedSuggestions: LocationSuggestion[] | null = null;

export function getLocationCatalog(): LocationSuggestion[] {
  if (cachedSuggestions) return cachedSuggestions;
  const geo = loadGeoDataset();
  const list: LocationSuggestion[] = [];

  // 1. Historical Aliases (Sài Gòn, Hà Tây, Sông Bé, Minh Hải...)
  for (const h of geo.historicalAliases) {
    list.push({
      id: `alias:${h.name}`,
      queryValue: h.name,
      displayName: h.name,
      subtitle: `${h.note} · ${h.lat.toFixed(4)}°N, ${h.lon.toFixed(4)}°E`,
      badgeLabel: 'Địa danh lịch sử',
      kind: 'historical_alias',
      lat: h.lat,
      lon: h.lon,
      searchTokens: normalizeSearchKey([h.name, ...h.aliases, h.note].join(' '), false),
    });
  }

  // 2. Post-2025 34 Provinces/Cities
  for (const p34 of geo.provincesPost2025) {
    const mergedNote = p34.isMerged
      ? `Sáp nhập 2025 (${p34.mergedFrom63Names.join(' + ')})`
      : 'Tỉnh/TP giữ nguyên địa giới 2025';
    list.push({
      id: `p34:${p34.id}`,
      queryValue: p34.shortName,
      displayName: p34.name,
      subtitle: `${mergedNote} · ${p34.lat.toFixed(4)}°N, ${p34.lon.toFixed(4)}°E`,
      badgeLabel: '34 Tỉnh/TP (2025)',
      kind: 'post2025',
      lat: p34.lat,
      lon: p34.lon,
      wideLongitudeWarning: p34.wideLongitudeWarning,
      searchTokens: normalizeSearchKey(
        [p34.name, p34.shortName, p34.id, ...p34.mergedFrom63Names].join(' '),
        false,
      ),
    });
  }

  // 3. Legacy 63 Provinces
  for (const p63 of geo.provincesLegacy63) {
    list.push({
      id: `p63:${p63.code}`,
      queryValue: p63.shortName,
      displayName: `${p63.name} (63 tỉnh cũ)`,
      subtitle: `Nay thuộc ${p63.post2025Name} · ${p63.lat.toFixed(4)}°N, ${p63.lon.toFixed(4)}°E`,
      badgeLabel: '63 Tỉnh cũ',
      kind: 'legacy63',
      lat: p63.lat,
      lon: p63.lon,
      searchTokens: normalizeSearchKey(
        [p63.name, p63.shortName, p63.post2025Name, p63.code].join(' '),
        false,
      ),
    });
  }

  // 4. Special Zones & 24 Islands (Hoàng Sa, Trường Sa, Phú Quốc, Côn Đảo...)
  for (const sz of geo.specialZones) {
    list.push({
      id: `sz:${sz.id}`,
      queryValue: sz.shortName,
      displayName: sz.name,
      subtitle: `Hải đảo / Đặc khu · ${sz.lat.toFixed(4)}°N, ${sz.lon.toFixed(4)}°E`,
      badgeLabel: 'Hải đảo · Đặc khu',
      kind: 'special_zone',
      lat: sz.lat,
      lon: sz.lon,
      searchTokens: normalizeSearchKey([sz.name, sz.shortName, sz.id].join(' '), false),
    });
  }

  // 5. 696 Legacy Districts (Quận / Huyện / Thị xã)
  for (const d of geo.districtsLegacy) {
    const queryVal = `${d.name}, ${d.province63Name}`;
    list.push({
      id: `dist:${d.code}`,
      queryValue: queryVal,
      displayName: `${d.name} — ${d.province63Name}`,
      subtitle: `Tỉnh mới 2025: ${d.post2025Name} · ${d.lat.toFixed(4)}°N, ${d.lon.toFixed(4)}°E`,
      badgeLabel: 'Quận / Huyện',
      kind: 'district',
      lat: d.lat,
      lon: d.lon,
      searchTokens: normalizeSearchKey(
        [d.name, d.province63Name, d.post2025Name, d.code].join(' '),
        false,
      ),
    });
  }

  cachedSuggestions = list;
  return list;
}

export function searchLocations(rawQuery: string, limit = 12): LocationSuggestion[] {
  const catalog = getLocationCatalog();
  const q = normalizeSearchKey(rawQuery, false);
  if (!q) {
    return catalog.slice(0, limit);
  }
  const qShort = normalizeSearchKey(rawQuery, true);

  const scored: { item: LocationSuggestion; score: number }[] = [];
  for (const item of catalog) {
    const nameKey = normalizeSearchKey(item.queryValue, true);
    let score = 0;
    if (nameKey === qShort || nameKey === q) {
      score = 100;
    } else if (nameKey.startsWith(qShort) && qShort.length > 0) {
      score = 80;
    } else if (item.searchTokens.startsWith(q)) {
      score = 70;
    } else if (item.searchTokens.includes(q)) {
      score = 50;
    } else if (qShort.length >= 2 && item.searchTokens.includes(qShort)) {
      score = 40;
    }

    if (score > 0) {
      if (item.kind === 'historical_alias' || item.kind === 'post2025' || item.kind === 'special_zone') {
        score += 5;
      }
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

export function tryResolveLocation(query: string): ResolvedLocation | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  try {
    return resolveLocation(trimmed);
  } catch {
    return null;
  }
}
