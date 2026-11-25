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

interface IndexedLocationEntry {
  candidate: ServerLocationCandidate;
  searchTokens: string;
}

let cachedCatalog: IndexedLocationEntry[] | null = null;

function getLocationCatalog(): IndexedLocationEntry[] {
  if (cachedCatalog) return cachedCatalog;
  const geo = loadGeoDataset();
  const list: IndexedLocationEntry[] = [];

  for (const h of geo.historicalAliases) {
    list.push({
      candidate: {
        id: `alias:${h.name}`,
        queryValue: h.name,
        displayName: h.name,
        subtitle: `${h.note} · ${h.lat.toFixed(4)}°N, ${h.lon.toFixed(4)}°E`,
        badgeLabel: 'Địa danh lịch sử',
        kind: 'historical_alias',
        canonicalName: h.name,
        lat: h.lat,
        lon: h.lon,
      },
      searchTokens: normalizeSearchKey([h.name, ...h.aliases, h.note].join(' '), false),
    });
  }

  for (const p34 of geo.provincesPost2025) {
    const mergedNote = p34.isMerged
      ? `Sáp nhập 2025 (${p34.mergedFrom63Names.join(' + ')})`
      : 'Tỉnh/TP giữ nguyên địa giới 2025';
    list.push({
      candidate: {
        id: `p34:${p34.id}`,
        queryValue: p34.shortName,
        displayName: p34.name,
        subtitle: `${mergedNote} · ${p34.lat.toFixed(4)}°N, ${p34.lon.toFixed(4)}°E`,
        badgeLabel: '34 Tỉnh/TP (2025)',
        kind: 'post2025',
        canonicalName: p34.name,
        post2025Name: p34.name,
        lat: p34.lat,
        lon: p34.lon,
        wideLongitudeWarning: p34.wideLongitudeWarning,
      },
      searchTokens: normalizeSearchKey(
        [p34.name, p34.shortName, p34.id, ...p34.mergedFrom63Names].join(' '),
        false,
      ),
    });
  }

  for (const p63 of geo.provincesLegacy63) {
    list.push({
      candidate: {
        id: `p63:${p63.code}`,
        queryValue: p63.shortName,
        displayName: `${p63.name} (63 tỉnh cũ)`,
        subtitle: `Nay thuộc ${p63.post2025Name} · ${p63.lat.toFixed(4)}°N, ${p63.lon.toFixed(4)}°E`,
        badgeLabel: '63 Tỉnh cũ',
        kind: 'legacy63',
        canonicalName: p63.name,
        post2025Name: p63.post2025Name,
        lat: p63.lat,
        lon: p63.lon,
      },
      searchTokens: normalizeSearchKey(
        [p63.name, p63.shortName, p63.post2025Name, p63.code].join(' '),
        false,
      ),
    });
  }

  for (const sz of geo.specialZones) {
    list.push({
      candidate: {
        id: `sz:${sz.id}`,
        queryValue: sz.shortName,
        displayName: sz.name,
        subtitle: `Hải đảo / Đặc khu · ${sz.lat.toFixed(4)}°N, ${sz.lon.toFixed(4)}°E`,
        badgeLabel: 'Hải đảo · Đặc khu',
        kind: 'special_zone',
        canonicalName: sz.name,
        lat: sz.lat,
        lon: sz.lon,
      },
      searchTokens: normalizeSearchKey([sz.name, sz.shortName, sz.id].join(' '), false),
    });
  }

  for (const d of geo.districtsLegacy) {
    const queryVal = `${d.name}, ${d.province63Name}`;
    list.push({
      candidate: {
        id: `dist:${d.code}`,
        queryValue: queryVal,
        displayName: `${d.name} — ${d.province63Name}`,
        subtitle: `Tỉnh mới 2025: ${d.post2025Name} · ${d.lat.toFixed(4)}°N, ${d.lon.toFixed(4)}°E`,
        badgeLabel: 'Quận / Huyện',
        kind: 'district',
        canonicalName: queryVal,
        post2025Name: d.post2025Name,
        lat: d.lat,
        lon: d.lon,
      },
      searchTokens: normalizeSearchKey(
        [d.name, d.province63Name, d.post2025Name, d.code].join(' '),
        false,
      ),
    });
  }

  cachedCatalog = list;
  return list;
}

export function searchServerLocations(
  rawQuery: string,
  limit = 10,
): {
  items: ServerLocationCandidate[];
  resolved: ResolvedLocation | null;
} {
  const catalog = getLocationCatalog();
  const q = normalizeSearchKey(rawQuery, false);

  let resolved: ResolvedLocation | null = null;
  if (rawQuery.trim()) {
    try {
      resolved = resolveLocation(rawQuery.trim());
    } catch {
      resolved = null;
    }
  }

  if (!q) {
    return {
      items: catalog.slice(0, limit).map((e) => e.candidate),
      resolved,
    };
  }

  const qShort = normalizeSearchKey(rawQuery, true);
  const scored: { item: ServerLocationCandidate; score: number }[] = [];

  for (const entry of catalog) {
    const item = entry.candidate;
    const nameKey = normalizeSearchKey(item.queryValue, true);
    let score = 0;
    if (nameKey === qShort || nameKey === q) {
      score = 100;
    } else if (nameKey.startsWith(qShort) && qShort.length > 0) {
      score = 80;
    } else if (entry.searchTokens.startsWith(q)) {
      score = 70;
    } else if (entry.searchTokens.includes(q)) {
      score = 50;
    } else if (qShort.length >= 2 && entry.searchTokens.includes(qShort)) {
      score = 40;
    }

    if (score > 0) {
      if (
        item.kind === 'historical_alias' ||
        item.kind === 'post2025' ||
        item.kind === 'special_zone'
      ) {
        score += 5;
      }
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    items: scored.slice(0, limit).map((s) => s.item),
    resolved,
  };
}
