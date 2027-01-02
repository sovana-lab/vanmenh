import { extractLifeEventsWithAiFallback, type ReviewedLifeEvent } from './lifeEventLlm.js';
import type { EventPolarity, LifeEventDomain } from './narrativeEventExtractor.js';

export interface SourcedLifeEvent extends ReviewedLifeEvent {
  sourceUrl: string;
  sourceLabel: string;
}

export interface PublicFigureLookupResult {
  ok: true;
  figure: {
    qid: string;
    label: string;
    birthDate: string;
    wikipediaUrl?: string;
  };
  extractor: 'wikidata' | 'gemini' | 'magpie' | 'offline';
  events: SourcedLifeEvent[];
}

export interface PublicFigureLookupError {
  ok: false;
  code: 'FIGURE_NOT_FOUND' | 'BIRTH_DATE_MISMATCH' | 'NO_EVENTS_FOUND' | 'UPSTREAM_ERROR';
  message: string;
}

export type PublicFigureResult = PublicFigureLookupResult | PublicFigureLookupError;

export interface LookupPublicFigureOptions {
  figureName: string;
  birthDate: string; // YYYY-MM-DD
  allowAi?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 8_000;
const USER_AGENT = 'VanMenhChronosRectify/1.0 (https://vanmenh-tuvi.vercel.app)';

interface WikidataClaim {
  mainsnak?: {
    datavalue?: {
      value?: {
        time?: string;
        id?: string;
      };
    };
  };
  qualifiers?: Record<
    string,
    Array<{
      datavalue?: {
        value?: {
          time?: string;
        };
      };
    }>
  >;
}

interface WikidataEntity {
  id: string;
  labels?: Record<string, { value: string }>;
  claims?: Record<string, WikidataClaim[]>;
  sitelinks?: Record<string, { title: string }>;
}

function parseWikidataDate(rawTime?: string): { year: number; isoDate?: string } | null {
  if (!rawTime) return null;
  const m = /^\+?(\d{4})-(\d{2})-(\d{2})T/.exec(rawTime);
  if (!m) return null;
  const year = Number(m[1]);
  const month = m[2]!;
  const day = m[3]!;
  if (!Number.isInteger(year) || year < 1800 || year > 2100) return null;
  if (month === '00' || day === '00') {
    return { year };
  }
  return { year, isoDate: `${m[1]}-${month}-${day}` };
}

function extractQualifierYear(claim: WikidataClaim, prop: string): number | null {
  const arr = claim.qualifiers?.[prop];
  if (!arr || arr.length === 0) return null;
  for (const q of arr) {
    const parsed = parseWikidataDate(q.datavalue?.value?.time);
    if (parsed) return parsed.year;
  }
  return null;
}

function isAllowedWikiUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'www.wikidata.org' ||
        u.hostname === 'vi.wikipedia.org' ||
        u.hostname === 'en.wikipedia.org')
    );
  } catch {
    return false;
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function extractWikidataStructuredEvents(
  entity: WikidataEntity,
  birthYear: number,
): SourcedLifeEvent[] {
  const claims = entity.claims ?? {};
  const sourceUrl = `https://www.wikidata.org/wiki/${encodeURIComponent(entity.id)}`;
  if (!isAllowedWikiUrl(sourceUrl)) return [];

  const maxAllowedYear = new Date().getUTCFullYear() + 1;
  const dedup = new Map<string, SourcedLifeEvent>();

  const pushEvent = (
    year: number | null,
    domain: LifeEventDomain,
    polarity: EventPolarity,
    weight: number,
    summary: string,
  ) => {
    if (year === null || year <= birthYear || year > maxAllowedYear) return;
    const key = `${year}:${domain}:${polarity}`;
    if (!dedup.has(key)) {
      dedup.set(key, {
        year,
        domain,
        polarity,
        weight,
        summary_vi: summary,
        quote: summary,
        implicit: false,
        sourceUrl,
        sourceLabel: 'Wikidata',
      });
    }
  };

  // P26: spouse (P580 start -> Marriage Positive, P582 end -> Marriage Negative)
  for (const c of claims.P26 ?? []) {
    const startYear = extractQualifierYear(c, 'P580');
    pushEvent(startYear, 'Marriage', 'Positive', 1.8, `${startYear} kết hôn (Wikidata P26)`);
    const endYear = extractQualifierYear(c, 'P582');
    pushEvent(endYear, 'Marriage', 'Negative', 1.8, `${endYear} ly hôn / kết thúc hôn nhân (Wikidata P26)`);
  }

  // P39: position held (P580 start -> Career Positive)
  for (const c of claims.P39 ?? []) {
    const startYear = extractQualifierYear(c, 'P580') ?? extractQualifierYear(c, 'P585');
    pushEvent(startYear, 'Career', 'Positive', 1.6, `${startYear} nhậm chức / giữ chức vụ mới (Wikidata P39)`);
  }

  // P166: award received (P585 point in time -> Career Positive)
  for (const c of claims.P166 ?? []) {
    const awardYear = extractQualifierYear(c, 'P585');
    pushEvent(awardYear, 'Career', 'Positive', 1.5, `${awardYear} nhận giải thưởng / vinh danh (Wikidata P166)`);
  }

  // P551: residence (P580 start -> Travel TurningPoint)
  for (const c of claims.P551 ?? []) {
    const moveYear = extractQualifierYear(c, 'P580');
    pushEvent(moveYear, 'Travel', 'TurningPoint', 1.4, `${moveYear} chuyển nơi cư trú (Wikidata P551)`);
  }

  // P570: date of death
  for (const c of claims.P570 ?? []) {
    const death = parseWikidataDate(c.mainsnak?.datavalue?.value?.time);
    if (death) {
      pushEvent(death.year, 'Health', 'Negative', 2.0, `${death.year} qua đời (Wikidata P570)`);
    }
  }

  return Array.from(dedup.values()).sort((a, b) => a.year - b.year);
}

export async function lookupPublicFigureEvents(
  options: LookupPublicFigureOptions,
): Promise<PublicFigureResult> {
  const name = options.figureName.trim();
  const birthDate = options.birthDate.trim();
  const birthYear = Number(birthDate.slice(0, 4));
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return {
      ok: false,
      code: 'FIGURE_NOT_FOUND',
      message: 'Thiếu tên nhân vật hoặc ngày sinh YYYY-MM-DD hợp lệ.',
    };
  }

  let candidateQids: string[] = [];
  for (const lang of ['vi', 'en']) {
    try {
      const searchUrl =
        `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(name)}` +
        `&language=${lang}&format=json&limit=5&type=item`;
      const searchJson = await fetchJsonWithTimeout<{ search?: Array<{ id: string }> }>(
        searchUrl,
        fetchImpl,
        timeoutMs,
      );
      for (const hit of searchJson.search ?? []) {
        if (hit.id && !candidateQids.includes(hit.id)) {
          candidateQids.push(hit.id);
        }
      }
      if (candidateQids.length > 0) break;
    } catch {
      // Try next language or fail below
    }
  }

  if (candidateQids.length === 0) {
    return {
      ok: false,
      code: 'FIGURE_NOT_FOUND',
      message: `Không tìm thấy hồ sơ Wikidata công khai cho "${name}".`,
    };
  }

  let entitiesData: { entities?: Record<string, WikidataEntity> };
  try {
    const entitiesUrl =
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(candidateQids.join('|'))}` +
      `&props=labels|claims|sitelinks&languages=vi|en&format=json`;
    entitiesData = await fetchJsonWithTimeout(entitiesUrl, fetchImpl, timeoutMs);
  } catch {
    return {
      ok: false,
      code: 'UPSTREAM_ERROR',
      message: 'Không thể kết nối tới Wikidata để đối chiếu nhân vật.',
    };
  }

  const entities = Object.values(entitiesData.entities ?? {});
  let matchedEntity: WikidataEntity | null = null;
  let sawAnyBirthDate = false;

  for (const ent of entities) {
    const p569 = ent.claims?.P569 ?? [];
    for (const c of p569) {
      const parsed = parseWikidataDate(c.mainsnak?.datavalue?.value?.time);
      if (parsed?.isoDate) {
        sawAnyBirthDate = true;
        if (parsed.isoDate === birthDate) {
          matchedEntity = ent;
          break;
        }
      }
    }
    if (matchedEntity) break;
  }

  if (!matchedEntity) {
    return {
      ok: false,
      code: sawAnyBirthDate ? 'BIRTH_DATE_MISMATCH' : 'FIGURE_NOT_FOUND',
      message: sawAnyBirthDate
        ? `Tìm thấy nhân vật trùng tên nhưng ngày sinh trên Wikidata không khớp ${birthDate}.`
        : `Hồ sơ Wikidata của "${name}" chưa có ngày sinh đầy đủ để xác thực.`,
    };
  }

  const label =
    matchedEntity.labels?.vi?.value ?? matchedEntity.labels?.en?.value ?? name;
  const wdEvents = extractWikidataStructuredEvents(matchedEntity, birthYear);

  let wikiEvents: SourcedLifeEvent[] = [];
  let wikiExtractor: 'gemini' | 'magpie' | 'offline' = 'offline';
  let wikipediaUrl: string | undefined;

  const wikiTarget =
    matchedEntity.sitelinks?.viwiki?.title
      ? { host: 'vi.wikipedia.org', title: matchedEntity.sitelinks.viwiki.title }
      : matchedEntity.sitelinks?.enwiki?.title
        ? { host: 'en.wikipedia.org', title: matchedEntity.sitelinks.enwiki.title }
        : null;

  if (wikiTarget) {
    try {
      const wikiApiUrl =
        `https://${wikiTarget.host}/w/api.php?action=query&titles=${encodeURIComponent(wikiTarget.title)}` +
        `&prop=extracts|revisions&exintro=false&explaintext=true&exchars=4500&rvprop=ids&format=json`;
      const wikiJson = await fetchJsonWithTimeout<{
        query?: {
          pages?: Record<
            string,
            {
              extract?: string;
              revisions?: Array<{ revid: number }>;
            }
          >;
        };
      }>(wikiApiUrl, fetchImpl, timeoutMs);

      const page = Object.values(wikiJson.query?.pages ?? {})[0];
      const extract = page?.extract?.trim() ?? '';
      const revid = page?.revisions?.[0]?.revid;
      const candidateWikiUrl = revid
        ? `https://${wikiTarget.host}/w/index.php?oldid=${revid}`
        : `https://${wikiTarget.host}/wiki/${encodeURIComponent(wikiTarget.title.replace(/ /g, '_'))}`;

      if (extract && isAllowedWikiUrl(candidateWikiUrl)) {
        wikipediaUrl = candidateWikiUrl;
        const extracted = await extractLifeEventsWithAiFallback(extract, {
          birthYear,
          ...(options.allowAi !== undefined ? { allowAi: options.allowAi } : {}),
          fetchImpl,
          timeoutMs,
        });
        wikiExtractor = extracted.extractor;
        wikiEvents = extracted.events
          .filter((ev) => ev.quote.includes(String(ev.year)))
          .map((ev) => ({
            ...ev,
            sourceUrl: candidateWikiUrl,
            sourceLabel: wikiTarget.host === 'vi.wikipedia.org' ? 'Wikipedia (vi)' : 'Wikipedia (en)',
          }));
      }
    } catch {
      // Keep Wikidata events even if Wikipedia supplement fails
    }
  }

  const merged = new Map<string, SourcedLifeEvent>();
  for (const ev of [...wdEvents, ...wikiEvents]) {
    if (!isAllowedWikiUrl(ev.sourceUrl)) continue;
    const key = `${ev.year}:${ev.domain}:${ev.polarity}`;
    if (!merged.has(key)) {
      merged.set(key, ev);
    }
  }

  const events = Array.from(merged.values())
    .sort((a, b) => a.year - b.year || b.weight - a.weight)
    .slice(0, 20);

  if (events.length === 0) {
    return {
      ok: false,
      code: 'NO_EVENTS_FOUND',
      message: `Đã khớp hồ sơ ${label} (${matchedEntity.id}), nhưng chưa trích được mốc sự kiện có năm cụ thể.`,
    };
  }

  return {
    ok: true,
    figure: {
      qid: matchedEntity.id,
      label,
      birthDate,
      ...(wikipediaUrl ? { wikipediaUrl } : {}),
    },
    extractor: wdEvents.length > 0 && wikiEvents.length === 0 ? 'wikidata' : wikiExtractor,
    events,
  };
}
