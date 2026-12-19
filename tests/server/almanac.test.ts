import { afterEach, describe, expect, it } from 'vitest';
import calendarRoute from '../../api/calendar/convert.js';
import {
  canChiForYear,
  findDay,
  findTuviTronDoi,
  normalizeText,
  parseIsoDate,
  ALMANAC_LAST_YEAR,
  ALMANAC_FIRST_YEAR,
} from '../../kb/almanac/index.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

/** Mirrors the vercel.json rewrite /api/almanac -> /api/calendar/convert?almanac=1 */
function get(query: string): Request {
  const sep = query ? '&' : '';
  return new Request(`http://localhost/api/calendar/convert?almanac=1${sep}${query.replace(/^\?/, '')}`, {
    method: 'GET',
  });
}

describe('Lịch Vạn Niên almanac corpus (/api/almanac + @vanmenh/kb/almanac)', () => {
  afterEach(() => {
    resetRateLimitStore();
  });

  it('exposes metadata for the 100-year window 1930..2029', async () => {
    const res = await calendarRoute.fetch(get('?action=meta'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { firstYear: number; lastYear: number; years: number };
    expect(body.firstYear).toBe(ALMANAC_FIRST_YEAR);
    expect(body.lastYear).toBe(ALMANAC_LAST_YEAR);
    expect(body.years).toBe(100);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('returns a full almanac day', async () => {
    const res = await calendarRoute.fetch(get('?date=2026-01-01'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      date: string;
      day: {
        weekday: string;
        lunar: string;
        dayCanChi: string;
        monthCanChi: string;
        yearCanChi: string;
        hoangDao: boolean;
        gioHoangDao: string;
        huongXuatHanh: string;
        tuoiXungKhac: string[];
        saoTot: string[];
        saoXau: string[];
        nenLam: string;
        khongNenLam: string;
      };
      lunarFestivals: unknown[];
      solarObservances: unknown[];
    };
    expect(body.date).toBe('2026-01-01');
    expect(body.day.weekday).toBe('Thứ năm');
    expect(body.day.lunar).toBe('13/11/2025');
    expect(body.day.dayCanChi).toBe('Ất Hợi');
    expect(body.day.gioHoangDao.length).toBeGreaterThan(10);
    expect(Array.isArray(body.day.saoTot)).toBe(true);
    expect(body.day.nenLam.length).toBeGreaterThan(5);
    expect(body.day.hoangDao).toBe(false);
    expect(Array.isArray(body.lunarFestivals)).toBe(true);
  });

  it('links lunar festivals (mùng 1 Tết 2026-02-17)', async () => {
    const res = await calendarRoute.fetch(get('?date=2026-02-17'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      day: { lunar: string };
      lunarFestivals: { day: string; month: string; name: string }[];
    };
    expect(body.day.lunar.startsWith('1/1/')).toBe(true);
    expect(body.lunarFestivals.length).toBeGreaterThan(0);
    expect(body.lunarFestivals.some((f) => f.day === '1' && f.month === '1')).toBe(true);
  });

  it('rejects malformed and out-of-range dates', async () => {
    expect((await calendarRoute.fetch(get('?date=2026-13-40'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=17/02/2026'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=2030-01-01'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?action=nope'))).status).toBe(400);
  });

  it('serves văn khấn list and body', async () => {
    const listRes = await calendarRoute.fetch(get('?action=van-khan'));
    const list = (await listRes.json()) as { count: number; groups: unknown[]; entries: unknown[] };
    expect(list.count).toBe(95);
    expect(list.entries.length).toBe(95);

    const oneRes = await calendarRoute.fetch(get('?action=van-khan&id=LTND1'));
    expect(oneRes.status).toBe(200);
    const one = (await oneRes.json()) as { title: string; paragraphs: string[] };
    expect(one.title.length).toBeGreaterThan(5);
    expect(one.paragraphs.length).toBeGreaterThan(2);

    expect((await calendarRoute.fetch(get('?action=van-khan&id=NOPE'))).status).toBe(404);
  });

  it('looks up tuvi trọn đời by year and by can-chi, with gender split', async () => {
    const byYear = await calendarRoute.fetch(get('?action=tuvi-tron-doi&year=1990'));
    expect(byYear.status).toBe(200);
    const y = (await byYear.json()) as { canChi: string; verse: string; gender: number };
    expect(y.canChi).toBe('Canh Ngọ');
    expect(y.verse.length).toBeGreaterThan(80);

    const male = (await (
      await calendarRoute.fetch(get('?action=tuvi-tron-doi&year=1990&gender=1'))
    ).json()) as { gender: number };
    const female = (await (
      await calendarRoute.fetch(get('?action=tuvi-tron-doi&year=1990&gender=0'))
    ).json()) as { gender: number };
    expect(male.gender).toBe(1);
    expect(female.gender).toBe(0);

    expect((await calendarRoute.fetch(get('?action=tuvi-tron-doi&year=1850'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?action=tuvi-tron-doi&canChi=Kh%C3%B4ng%20C%C3%B3'))).status).toBe(404);
  });

  it('serves MBTI profiles and the remaining static collections', async () => {
    const mbti = (await (await calendarRoute.fetch(get('?action=mbti&type=intj'))).json()) as {
      id: string;
      label: string;
      careers: string;
    };
    expect(mbti.label).toBe('INTJ');
    expect(mbti.id).toBe('7');
    expect(mbti.careers.length).toBeGreaterThan(10);
    expect((await calendarRoute.fetch(get('?action=mbti&type=ZZZZ'))).status).toBe(404);

    const sao = (await (await calendarRoute.fetch(get('?action=sao'))).json()) as unknown[];
    expect(sao.length).toBe(9);
    const ngayLe = (await (await calendarRoute.fetch(get('?action=ngay-le'))).json()) as unknown[];
    expect(ngayLe.length).toBe(16);
    const cities = (await (await calendarRoute.fetch(get('?action=cities'))).json()) as unknown[];
    expect(cities.length).toBe(63);
  });

  it('rejects POST on the almanac branch and GET on the plain convert route', async () => {
    const postAlmanac = await calendarRoute.fetch(
      new Request('http://localhost/api/calendar/convert?almanac=1&date=2026-01-01', { method: 'POST' }),
    );
    expect(postAlmanac.status).toBeGreaterThanOrEqual(400);
    const plainGet = await calendarRoute.fetch(
      new Request('http://localhost/api/calendar/convert', { method: 'GET' }),
    );
    expect(plainGet.status).toBe(405);
    // direct-path branch (/api/almanac) also resolves
    const direct = await calendarRoute.fetch(
      new Request('http://localhost/api/almanac?date=2026-01-01', { method: 'GET' }),
    );
    expect(direct.status).toBe(200);
  });

  it('pure helpers behave (binary search, NFC, can-chi cycle)', () => {
    expect(canChiForYear(1984)).toBe('Giáp Tý');
    expect(canChiForYear(1990)).toBe('Canh Ngọ');
    expect(canChiForYear(2026)).toBe('Bính Ngọ');
    expect(parseIsoDate('2026-02-17')).toEqual({ year: 2026, month: 2, day: 17 });
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(normalizeText('  Lễ   Ông  ')).toBe('Lễ Ông');
    expect(normalizeText('  Lê̂̃  ')).toBe(normalizeText('  Lê̂̃  ').normalize('NFC'));

    const file = { year: 2026, days: [{ date: '2026-01-01' } as never, { date: '2026-06-01' } as never] };
    expect(findDay(file, '2026-06-01')?.date).toBe('2026-06-01');
    expect(findDay(file, '2026-03-01')).toBeNull();

    const rows = [
      { id: 1, canChi: 'Canh Ngọ', years: '1930, 1990', gender: 1, lucky2015: '', verse: '', loaiTuoi: 1 },
      { id: 2, canChi: 'Canh Ngọ', years: '1930, 1990', gender: 0, lucky2015: '', verse: '', loaiTuoi: 1 },
    ];
    expect(findTuviTronDoi(rows, 1990)?.id).toBe(1);
    expect(findTuviTronDoi(rows, 1990, 0)?.id).toBe(2);
    expect(findTuviTronDoi(rows, 'canh ngọ', 0)?.id).toBe(2);
    expect(findTuviTronDoi(rows, 'Giáp Tý')).toBeNull();
  });
});
