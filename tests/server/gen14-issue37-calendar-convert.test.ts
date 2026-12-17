import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import calendarConvertRoute from '../../api/calendar/convert.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

function assertSecurityHeaders(res: Response, label: string): void {
  expect(res.headers.get('cache-control')?.toLowerCase(), `${label} cache-control`).toContain('no-store');
  expect(res.headers.get('x-content-type-options')?.toLowerCase(), `${label} nosniff`).toBe('nosniff');
  expect(res.headers.get('x-frame-options')?.toUpperCase(), `${label} x-frame-options`).toBe('DENY');
  expect(res.headers.get('referrer-policy')?.toLowerCase(), `${label} referrer-policy`).toBe('no-referrer');
}

async function postConvert(payload: Record<string, unknown>, label: string): Promise<{ res: Response; json: Record<string, unknown> }> {
  resetRateLimitStore();
  const res = await calendarConvertRoute.fetch(
    new Request('http://localhost/api/calendar/convert', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify(payload),
    }),
  );
  assertSecurityHeaders(res, label);
  const json = (await res.json()) as Record<string, unknown>;
  return { res, json };
}

interface SolarToLunarBody {
  solar: { year: number; month: number; day: number; isoDate: string };
  lunar: {
    lunarYear: number;
    lunarMonth: number;
    lunarDay: number;
    isLeapMonth: boolean;
    effectiveLunarMonth: number;
    offsetSeconds: number;
    calendarMode: string;
    leapMonthPolicy: string;
  };
}

interface LunarToSolarBody {
  solar: { year: number; month: number; day: number; epochDay: number; isoDate: string };
  lunar: {
    lunarYear: number;
    lunarMonth: number;
    lunarDay: number;
    isLeapMonth: boolean;
    effectiveLunarMonth: number;
    calendarMode: string;
    effectiveLunarCalendar: string;
    offsetSeconds: number;
    leapMonthPolicy: string;
  };
}

describe('Gen14 Issue #37 — POST /api/calendar/convert historical timezone & leap policy', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('round-trips 1947-04-01 solar->lunar->solar under VN_HISTORICAL for Sài Gòn, TP.HCM, Huế (UTC+8) and Hà Nội (UTC+7)', async () => {
    for (const location of ['TP. Hồ Chí Minh', 'Sài Gòn', 'Huế']) {
      const s2l = await postConvert(
        {
          mode: 'solar-to-lunar',
          year: 1947,
          month: 4,
          day: 1,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `s2l 1947-04-01 ${location}`,
      );
      expect(s2l.res.status, `s2l status ${location}`).toBe(200);
      const s2lBody = s2l.json as unknown as SolarToLunarBody;
      expect(s2lBody.solar).toMatchObject({ year: 1947, month: 4, day: 1, isoDate: '1947-04-01' });
      expect(s2lBody.lunar).toMatchObject({
        lunarYear: 1947,
        lunarMonth: 2,
        lunarDay: 10,
        isLeapMonth: true,
        offsetSeconds: 28_800,
      });

      const l2s = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: 1947,
          month: 2,
          day: 10,
          isLeapMonth: true,
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
          location,
        },
        `l2s 10/2N/1947 ${location}`,
      );
      expect(l2s.res.status, `l2s status ${location}`).toBe(200);
      const l2sBody = l2s.json as unknown as LunarToSolarBody;
      expect(l2sBody.solar).toMatchObject({ year: 1947, month: 4, day: 1, isoDate: '1947-04-01' });
      expect(l2sBody.lunar).toMatchObject({
        lunarYear: 1947,
        lunarMonth: 2,
        lunarDay: 10,
        isLeapMonth: true,
        offsetSeconds: 28_800,
        effectiveLunarCalendar: 'CN_UTC8',
      });
    }

    const hnS2l = await postConvert(
      {
        mode: 'solar-to-lunar',
        year: 1947,
        month: 4,
        day: 1,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      's2l 1947-04-01 Hà Nội',
    );
    expect(hnS2l.res.status).toBe(200);
    const hnS2lBody = hnS2l.json as unknown as SolarToLunarBody;
    expect(hnS2lBody.lunar).toMatchObject({
      lunarYear: 1947,
      lunarMonth: 2,
      lunarDay: 11,
      isLeapMonth: true,
      offsetSeconds: 25_200,
    });

    const hnL2s = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1947,
        month: 2,
        day: 11,
        isLeapMonth: true,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        location: 'Hà Nội',
      },
      'l2s 11/2N/1947 Hà Nội',
    );
    expect(hnL2s.res.status).toBe(200);
    const hnL2sBody = hnL2s.json as unknown as LunarToSolarBody;
    expect(hnL2sBody.solar).toMatchObject({ year: 1947, month: 4, day: 1, isoDate: '1947-04-01' });
    expect(hnL2sBody.lunar).toMatchObject({
      lunarYear: 1947,
      lunarMonth: 2,
      lunarDay: 11,
      isLeapMonth: true,
      offsetSeconds: 25_200,
      effectiveLunarCalendar: 'VN_UTC7',
    });
  });

  it('diverges 01/01/1968 AL cleanly between Hà Nội (1968-01-29, UTC+7) and TP.HCM / Sài Gòn / Huế (1968-01-30, UTC+8)', async () => {
    const hn = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1968,
        month: 1,
        day: 1,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      'l2s 01/01/1968 Hà Nội',
    );
    expect(hn.res.status).toBe(200);
    const hnBody = hn.json as unknown as LunarToSolarBody;
    expect(hnBody.solar).toMatchObject({ year: 1968, month: 1, day: 29, isoDate: '1968-01-29' });
    expect(hnBody.lunar.offsetSeconds).toBe(25_200);
    expect(hnBody.lunar.effectiveLunarCalendar).toBe('VN_UTC7');

    for (const location of ['TP. Hồ Chí Minh', 'Sài Gòn', 'Huế']) {
      const south = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: 1968,
          month: 1,
          day: 1,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `l2s 01/01/1968 ${location}`,
      );
      expect(south.res.status, location).toBe(200);
      const southBody = south.json as unknown as LunarToSolarBody;
      expect(southBody.solar, location).toMatchObject({ year: 1968, month: 1, day: 30, isoDate: '1968-01-30' });
      expect(southBody.lunar.offsetSeconds, location).toBe(28_800);
      expect(southBody.lunar.effectiveLunarCalendar, location).toBe('CN_UTC8');
    }
  });

  it('handles 1975-06-12 (UTC+8) vs 1975-06-13 (UTC+7) reunification boundary for Sài Gòn & Huế', async () => {
    for (const location of ['Sài Gòn', 'Huế']) {
      const june12S2l = await postConvert(
        {
          mode: 'solar-to-lunar',
          year: 1975,
          month: 6,
          day: 12,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `s2l 1975-06-12 ${location}`,
      );
      expect(june12S2l.res.status, `${location} 1975-06-12 s2l`).toBe(200);
      expect((june12S2l.json as unknown as SolarToLunarBody).lunar).toMatchObject({
        lunarYear: 1975,
        lunarMonth: 5,
        lunarDay: 3,
        isLeapMonth: false,
        offsetSeconds: 28_800,
      });

      const june12L2s = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: 1975,
          month: 5,
          day: 3,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `l2s 3/5/1975 ${location}`,
      );
      expect(june12L2s.res.status, `${location} 1975-06-12 l2s`).toBe(200);
      const june12L2sBody = june12L2s.json as unknown as LunarToSolarBody;
      expect(june12L2sBody.solar).toMatchObject({ year: 1975, month: 6, day: 12, isoDate: '1975-06-12' });
      expect(june12L2sBody.lunar.offsetSeconds).toBe(28_800);
      expect(june12L2sBody.lunar.effectiveLunarCalendar).toBe('CN_UTC8');

      const june13S2l = await postConvert(
        {
          mode: 'solar-to-lunar',
          year: 1975,
          month: 6,
          day: 13,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `s2l 1975-06-13 ${location}`,
      );
      expect(june13S2l.res.status, `${location} 1975-06-13 s2l`).toBe(200);
      expect((june13S2l.json as unknown as SolarToLunarBody).lunar).toMatchObject({
        lunarYear: 1975,
        lunarMonth: 5,
        lunarDay: 4,
        isLeapMonth: false,
        offsetSeconds: 25_200,
      });

      const june13L2s = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: 1975,
          month: 5,
          day: 4,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `l2s 4/5/1975 ${location}`,
      );
      expect(june13L2s.res.status, `${location} 1975-06-13 l2s`).toBe(200);
      const june13L2sBody = june13L2s.json as unknown as LunarToSolarBody;
      expect(june13L2sBody.solar).toMatchObject({ year: 1975, month: 6, day: 13, isoDate: '1975-06-13' });
      expect(june13L2sBody.lunar.offsetSeconds).toBe(25_200);
      expect(june13L2sBody.lunar.effectiveLunarCalendar).toBe('VN_UTC7');
    }
  });

  it('preserves 1945-05-01 UTC+9 (32400) wartime round-trip regression', async () => {
    for (const location of ['Hà Nội', 'Sài Gòn']) {
      const s2l = await postConvert(
        {
          mode: 'solar-to-lunar',
          year: 1945,
          month: 5,
          day: 1,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `s2l 1945-05-01 ${location}`,
      );
      expect(s2l.res.status, `${location} s2l`).toBe(200);
      const s2lBody = s2l.json as unknown as SolarToLunarBody;
      expect(s2lBody.lunar.offsetSeconds, `${location} s2l offset`).toBe(32_400);
      expect(s2lBody.lunar.calendarMode, `${location} s2l mode`).toBe('VN_HISTORICAL');

      const l2s = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: s2lBody.lunar.lunarYear,
          month: s2lBody.lunar.lunarMonth,
          day: s2lBody.lunar.lunarDay,
          isLeapMonth: s2lBody.lunar.isLeapMonth,
          calendarMode: 'VN_HISTORICAL',
          location,
        },
        `l2s 1945-05-01 ${location}`,
      );
      expect(l2s.res.status, `${location} l2s`).toBe(200);
      const l2sBody = l2s.json as unknown as LunarToSolarBody;
      expect(l2sBody.solar).toMatchObject({ year: 1945, month: 5, day: 1, isoDate: '1945-05-01' });
      expect(l2sBody.lunar.offsetSeconds).toBe(32_400);
      expect(l2sBody.lunar.effectiveLunarCalendar).toBe('VN_HISTORICAL');
    }
  });

  it('falls back cleanly for 1906-1911 Phu Lien LMT (+07:06:30 = 25590s) round-trip', async () => {
    const s2l = await postConvert(
      {
        mode: 'solar-to-lunar',
        year: 1908,
        month: 6,
        day: 15,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      's2l 1908-06-15 Hà Nội',
    );
    expect(s2l.res.status).toBe(200);
    const s2lBody = s2l.json as unknown as SolarToLunarBody;
    expect(s2lBody.lunar.offsetSeconds).toBe(25_590);
    expect(s2lBody.lunar.calendarMode).toBe('VN_HISTORICAL');

    const l2s = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: s2lBody.lunar.lunarYear,
        month: s2lBody.lunar.lunarMonth,
        day: s2lBody.lunar.lunarDay,
        isLeapMonth: s2lBody.lunar.isLeapMonth,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      'l2s 1908-06-15 Hà Nội',
    );
    expect(l2s.res.status).toBe(200);
    const l2sBody = l2s.json as unknown as LunarToSolarBody;
    expect(l2sBody.solar).toMatchObject({ year: 1908, month: 6, day: 15, isoDate: '1908-06-15' });
    expect(l2sBody.lunar.offsetSeconds).toBe(25_590);
    expect(l2sBody.lunar.effectiveLunarCalendar).toBe('VN_HISTORICAL');
  });

  it('rejects invalid lunar dates and non-existent leap months with 400 and security headers', async () => {
    const wrongLeapMonth = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1985,
        month: 5,
        day: 10,
        isLeapMonth: true,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      '400 wrong leap month 1985 M5N',
    );
    expect(wrongLeapMonth.res.status).toBe(400);
    expect((wrongLeapMonth.json as { error?: { code?: string } }).error?.code).toBe('INVALID_LEAP_MONTH');

    const nonLeapYear = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1992,
        month: 5,
        day: 15,
        isLeapMonth: true,
        calendarMode: 'VN_HISTORICAL',
        location: 'Huế',
      },
      '400 non-leap year 1992',
    );
    expect(nonLeapYear.res.status).toBe(400);
    expect((nonLeapYear.json as { error?: { code?: string } }).error?.code).toBe('INVALID_LEAP_MONTH');

    const invalidDaySg1968 = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1968,
        month: 1,
        day: 30,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
        location: 'Sài Gòn',
      },
      '400 invalid day 30/1/1968 SG',
    );
    expect(invalidDaySg1968.res.status).toBe(400);
    expect((invalidDaySg1968.json as { error?: { code?: string } }).error?.code).toBe('INVALID_LUNAR_DAY');

    const invalidDay31 = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1995,
        month: 2,
        day: 31,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      '400 invalid lunar day 31',
    );
    expect(invalidDay31.res.status).toBe(400);

    const invalidMonth13 = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1995,
        month: 13,
        day: 1,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
        location: 'Hà Nội',
      },
      '400 invalid lunar month 13',
    );
    expect(invalidMonth13.res.status).toBe(400);
  });

  it('applies prev-month leapMonthPolicy cleanly on lunar-to-solar', async () => {
    const res = await postConvert(
      {
        mode: 'lunar-to-solar',
        year: 1985,
        month: 2,
        day: 27,
        isLeapMonth: true,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'prev-month',
        location: 'Huế',
      },
      'l2s 27/2N/1985 prev-month',
    );
    expect(res.res.status).toBe(200);
    const body = res.json as unknown as LunarToSolarBody;
    expect(body.solar).toMatchObject({ year: 1985, month: 4, day: 16, isoDate: '1985-04-16' });
    expect(body.lunar).toMatchObject({
      lunarYear: 1985,
      lunarMonth: 2,
      lunarDay: 27,
      isLeapMonth: true,
      effectiveLunarMonth: 2,
      leapMonthPolicy: 'prev-month',
    });
  });

  it('normalizes raw TP.HCM / TPHCM / SG aliases to RVN UTC+8 TP. Hồ Chí Minh on 1968-01-01 lunar', async () => {
    for (const loc of ['TP.HCM', 'TPHCM', 'TP HCM', 'SG']) {
      const res = await postConvert(
        {
          mode: 'lunar-to-solar',
          year: 1968,
          month: 1,
          day: 1,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: loc,
        },
        `l2s 01/01/1968 ${loc}`,
      );
      expect(res.res.status, loc).toBe(200);
      const body = res.json as unknown as LunarToSolarBody;
      expect(body.solar.isoDate, `${loc} must resolve RVN UTC+8 1968-01-30`).toBe('1968-01-30');
    }
  });
});
