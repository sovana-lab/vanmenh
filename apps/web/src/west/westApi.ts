import type {
  JyotishAyanamsa,
  JyotishChartResponse,
  WestNatalRequest,
  WestNatalResponse,
  WestSynastryResponse,
  WestTransitsResponse,
} from './westTypes';

export interface WestCityPreset {
  id: string;
  label: string;
  latitudeDeg: number;
  longitudeDeg: number;
  timezone: string;
  tzOffsetMinutes: number;
  note?: string;
}

export const WEST_CITY_PRESETS: readonly WestCityPreset[] = [
  {
    id: 'london',
    label: 'London, UK',
    latitudeDeg: 51.5074,
    longitudeDeg: -0.1278,
    timezone: 'Europe/London',
    tzOffsetMinutes: 0,
  },
  {
    id: 'new-york',
    label: 'New York, US',
    latitudeDeg: 40.7128,
    longitudeDeg: -74.006,
    timezone: 'America/New_York',
    tzOffsetMinutes: -300,
  },
  {
    id: 'hanoi',
    label: 'Hà Nội, VN',
    latitudeDeg: 21.0278,
    longitudeDeg: 105.8342,
    timezone: 'Asia/Ho_Chi_Minh',
    tzOffsetMinutes: 420,
  },
  {
    id: 'hcmc',
    label: 'TP.HCM, VN',
    latitudeDeg: 10.8231,
    longitudeDeg: 106.6297,
    timezone: 'Asia/Ho_Chi_Minh',
    tzOffsetMinutes: 420,
  },
  {
    id: 'tokyo',
    label: 'Tokyo, JP',
    latitudeDeg: 35.6762,
    longitudeDeg: 139.6503,
    timezone: 'Asia/Tokyo',
    tzOffsetMinutes: 540,
  },
  {
    id: 'sydney',
    label: 'Sydney, AU',
    latitudeDeg: -33.8688,
    longitudeDeg: 151.2093,
    timezone: 'Australia/Sydney',
    tzOffsetMinutes: 600,
  },
  {
    id: 'tromso',
    label: 'Tromsø, NO (69.65°N)',
    latitudeDeg: 69.6492,
    longitudeDeg: 18.9553,
    timezone: 'Europe/Oslo',
    tzOffsetMinutes: 60,
    note: 'Polar fallback test',
  },
];

function extractZonedWallUtcMs(formatter: Intl.DateTimeFormat, utcMs: number): number | null {
  const parts = formatter.formatToParts(new Date(utcMs));
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const val = parts.find((p) => p.type === type)?.value;
    return val ? Number(val) : NaN;
  };
  const y = lookup('year');
  const m = lookup('month');
  const d = lookup('day');
  let h = lookup('hour');
  const min = lookup('minute');
  const s = lookup('second');
  if (![y, m, d, h, min, s].every(Number.isFinite)) return null;
  if (h === 24) h = 0;
  return Date.UTC(y, m - 1, d, h, min, s);
}

/**
 * Resolves exact integer UTC offset in minutes for a local wall-clock date/time
 * inside an IANA timezone, accounting for historical & seasonal DST rules.
 */
export function resolveIanaOffsetMinutes(
  dateStr: string,
  timeStr: string,
  timezone: string,
): number | null {
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const tMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr.trim());
  if (!dMatch || !tMatch || !timezone.trim()) return null;

  const year = Number(dMatch[1]);
  const month = Number(dMatch[2]);
  const day = Number(dMatch[3]);
  const hour = Number(tMatch[1]);
  const minute = Number(tMatch[2]);
  const second = tMatch[3] ? Number(tMatch[3]) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return null;

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    return null;
  }

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone.trim(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
  } catch {
    return null;
  }

  const targetWallUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  let guessUtcMs = targetWallUtcMs;
  let offsetMs = 0;

  // Iterate fixed-point wall-clock convergence so DST transitions settle cleanly.
  for (let pass = 0; pass < 3; pass += 1) {
    const wallMs = extractZonedWallUtcMs(formatter, guessUtcMs);
    if (wallMs === null) return null;
    offsetMs = wallMs - guessUtcMs;
    const nextGuess = targetWallUtcMs - offsetMs;
    if (nextGuess === guessUtcMs) break;
    guessUtcMs = nextGuess;
  }

  return Math.round(offsetMs / 60_000);
}

const WEST_REQUEST_TIMEOUT_MS = 15_000;
const WEST_TIMEOUT_ERROR_MESSAGE =
  'Kết nối máy chủ Chiêm Tinh quá thời gian chờ (15 giây). Vui lòng kiểm tra mạng và thử lại.';

function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { name?: unknown }).name === 'AbortError'
  );
}

function createAbortError(): DOMException {
  return typeof DOMException !== 'undefined'
    ? new DOMException('The operation was aborted.', 'AbortError')
    : (Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }) as unknown as DOMException);
}

function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

async function postWestEndpoint<T>(
  action: 'natal' | 'transits' | 'synastry' | 'vedic',
  payload: unknown,
  signal?: AbortSignal,
): Promise<T> {
  // ponytail: combine optional caller AbortSignal with 15s timeout without relying on AbortSignal.any
  const timeoutCtrl = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => timeoutCtrl.abort();
  if (signal) {
    if (signal.aborted) {
      timeoutCtrl.abort();
    } else {
      signal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true;
    timeoutCtrl.abort();
  }, WEST_REQUEST_TIMEOUT_MS);

  let res: Response;
  let json: (T & { error?: { code?: string; message?: string } }) | null = null;
  try {
    res = await fetch(`/api/west/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: timeoutCtrl.signal,
    });
    if (timedOut && !signal?.aborted) {
      throw new Error(WEST_TIMEOUT_ERROR_MESSAGE);
    }
    if (signal?.aborted || timeoutCtrl.signal.aborted) {
      throw createAbortError();
    }
    try {
      json = (await raceWithAbort(res.json(), timeoutCtrl.signal)) as
        | (T & { error?: { code?: string; message?: string } })
        | null;
    } catch (err: unknown) {
      if (timedOut && !signal?.aborted) {
        throw new Error(WEST_TIMEOUT_ERROR_MESSAGE);
      }
      if (signal?.aborted || timeoutCtrl.signal.aborted || isAbortError(err)) {
        throw isAbortError(err) ? err : createAbortError();
      }
      json = null;
    }
    if (timedOut && !signal?.aborted) {
      throw new Error(WEST_TIMEOUT_ERROR_MESSAGE);
    }
    if (signal?.aborted || timeoutCtrl.signal.aborted) {
      throw createAbortError();
    }
  } catch (err: unknown) {
    if (timedOut && !signal?.aborted) {
      throw new Error(WEST_TIMEOUT_ERROR_MESSAGE);
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  if (!res.ok) {
    const errMsg =
      json && typeof json === 'object' && !Array.isArray(json)
        ? json.error?.message
        : undefined;
    const msg = errMsg ?? `West API request failed (${res.status})`;
    throw new Error(msg);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error('Empty response from Western astrology API.');
  }
  return json as T;
}

export function fetchWestNatal(
  req: WestNatalRequest,
  signal?: AbortSignal,
): Promise<WestNatalResponse> {
  return postWestEndpoint<WestNatalResponse>('natal', req, signal);
}

export function fetchWestTransits(
  req: { natal: WestNatalRequest; transitDate?: string; transitTime?: string; transitUtcIso?: string },
  signal?: AbortSignal,
): Promise<WestTransitsResponse> {
  return postWestEndpoint<WestTransitsResponse>('transits', req, signal);
}

export function fetchWestSynastry(
  req: { personA: WestNatalRequest; personB: WestNatalRequest },
  signal?: AbortSignal,
): Promise<WestSynastryResponse> {
  return postWestEndpoint<WestSynastryResponse>('synastry', req, signal);
}

export function fetchWestVedic(
  req: WestNatalRequest & { ayanamsa?: JyotishAyanamsa; targetUtcIso?: string },
  signal?: AbortSignal,
): Promise<JyotishChartResponse> {
  return postWestEndpoint<JyotishChartResponse>('vedic', req, signal);
}
