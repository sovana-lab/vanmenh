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
  tzOffsetMinutes: number;
  note?: string;
}

export const WEST_CITY_PRESETS: readonly WestCityPreset[] = [
  { id: 'london', label: 'London, UK', latitudeDeg: 51.5074, longitudeDeg: -0.1278, tzOffsetMinutes: 0 },
  { id: 'new-york', label: 'New York, US', latitudeDeg: 40.7128, longitudeDeg: -74.006, tzOffsetMinutes: -300 },
  { id: 'hanoi', label: 'Hanoi, VN', latitudeDeg: 21.0278, longitudeDeg: 105.8342, tzOffsetMinutes: 420 },
  { id: 'tokyo', label: 'Tokyo, JP', latitudeDeg: 35.6762, longitudeDeg: 139.6503, tzOffsetMinutes: 540 },
  { id: 'sydney', label: 'Sydney, AU', latitudeDeg: -33.8688, longitudeDeg: 151.2093, tzOffsetMinutes: 600 },
  {
    id: 'tromso',
    label: 'Tromsø, NO (69.65°N)',
    latitudeDeg: 69.6492,
    longitudeDeg: 18.9553,
    tzOffsetMinutes: 60,
    note: 'Polar fallback test',
  },
];

const WEST_REQUEST_TIMEOUT_MS = 15_000;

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
  let json: (T & { error?: { code?: string; message?: string } }) | null;
  try {
    res = await fetch(`/api/west/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: timeoutCtrl.signal,
    });
    json = (await res.json().catch(() => null)) as
      | (T & { error?: { code?: string; message?: string } })
      | null;
  } catch (err: unknown) {
    if (timedOut && !signal?.aborted) {
      throw new Error('Kết nối máy chủ Chiêm Tinh quá thời gian chờ (15 giây). Vui lòng kiểm tra mạng và thử lại.');
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  if (!res.ok) {
    const msg = json?.error?.message ?? `West API request failed (${res.status})`;
    throw new Error(msg);
  }
  if (!json) {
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
