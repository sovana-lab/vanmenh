import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import calendarRoute from '../../api/calendar/convert.js';
import {
  ALMANAC_FIRST_YEAR,
  ALMANAC_LAST_YEAR,
  canChiForYear,
  ensureAlmanacReady,
  getBranchRelations,
  getTravelDirections,
  getWeekdayVi,
  loadCulturalNotes,
  loadLunarFestivals,
  loadSolarObservances,
  loadSolarTermNotes,
  normalizeText,
  parseIsoDate,
} from '../../api/_lib/almanac.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

/** Mirrors the vercel.json rewrite /api/almanac -> /api/calendar/convert?almanac=1 */
function get(query: string): Request {
  const sep = query ? '&' : '';
  return new Request(
    `http://localhost/api/calendar/convert?almanac=1${sep}${query.replace(/^\?/, '')}`,
    { method: 'GET' },
  );
}

describe('Clean-Room Lịch Vạn Niên (/api/almanac + sovana-geo-time)', () => {
  beforeAll(async () => {
    await ensureAlmanacReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('removes legacy APK-derived kb/almanac directory completely', () => {
    expect(fs.existsSync(path.resolve(process.cwd(), 'kb', 'almanac'))).toBe(false);
    expect(
      fs.existsSync(path.resolve(process.cwd(), 'kb', 'src', 'vn_cultural_almanac_notes.mjs')),
    ).toBe(true);
  });

  it('exposes metadata for the 201-year deterministic window 1900..2100', async () => {
    const res = await calendarRoute.fetch(get('?action=meta'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      firstYear: number;
      lastYear: number;
      years: number;
      engine: string;
      actions: string[];
      provenance: { license: string; id: string };
    };
    expect(body.firstYear).toBe(ALMANAC_FIRST_YEAR);
    expect(body.lastYear).toBe(ALMANAC_LAST_YEAR);
    expect(body.firstYear).toBe(1900);
    expect(body.lastYear).toBe(2100);
    expect(body.years).toBe(201);
    expect(body.engine).toBe('sovana-geo-time');
    expect(body.provenance.license).toBe('Apache-2.0');
    expect(body.actions).toEqual([
      'day',
      'ngay-le',
      'special-day',
      'solar-terms',
      'cultural-notes',
      'cities',
      'meta',
    ]);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('computes a full deterministic almanac day for 2026-01-01', async () => {
    const res = await calendarRoute.fetch(get('?date=2026-01-01'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      date: string;
      calendarMode: string;
      location: string;
      day: {
        weekday: string;
        lunar: string;
        dayCanChi: string;
        monthCanChi: string;
        yearCanChi: string;
        solarTerm: { termNameVi: string; nextTermNameVi: string; culturalNote: { nameVi: string } };
        hoangDao: boolean;
        hoangDaoGodVi: string;
        gioHoangDao: string;
        gioHacDao: string;
        hoangDaoHours: unknown[];
        hacDaoHours: unknown[];
        truc12: { nameVi: string; culturalNoteVi: string };
        tu28: { nameVi: string; fullNameVi: string };
        huongXuatHanh: string;
        travelDirections: { hyThan: string; taiThan: string };
        tuoiXungKhac: string[];
        nenLam: string;
        khongNenLam: string;
      };
      lunarFestivals: unknown[];
      solarObservances: Array<{ date: string; name: string }>;
    };
    expect(body.date).toBe('2026-01-01');
    expect(body.calendarMode).toBe('VN_UTC7');
    expect(body.location).toBe('Thành phố Hà Nội');
    expect(body.day.weekday).toBe('Thứ năm');
    expect(body.day.lunar).toBe('13/11/2025');
    expect(body.day.dayCanChi).toBe('Ất Hợi');
    expect(body.day.monthCanChi).toBe('Mậu Tý');
    expect(body.day.yearCanChi).toBe('Ất Tỵ');
    expect(body.day.solarTerm.termNameVi).toBe('Đông Chí');
    expect(body.day.solarTerm.nextTermNameVi).toBe('Tiểu Hàn');
    expect(body.day.solarTerm.culturalNote.nameVi).toBe('Đông Chí');
    expect(body.day.hoangDao).toBe(false);
    expect(body.day.hoangDaoGodVi).toBe('Chu Tước');
    expect(body.day.truc12.nameVi).toBe('Bế');
    expect(body.day.tu28.fullNameVi).toBe('Tỉnh Mộc Hãn');
    expect(body.day.hoangDaoHours).toHaveLength(6);
    expect(body.day.hacDaoHours).toHaveLength(6);
    expect(body.day.gioHoangDao.length).toBeGreaterThan(20);
    expect(body.day.gioHacDao.length).toBeGreaterThan(20);
    expect(body.day.travelDirections.hyThan).toBe('Tây Bắc');
    expect(body.day.travelDirections.taiThan).toBe('Đông Nam');
    expect(body.day.tuoiXungKhac).toEqual(['Kỷ Tỵ', 'Tân Tỵ']);
    expect(body.day.nenLam.length).toBeGreaterThan(10);
    expect(body.day.khongNenLam.length).toBeGreaterThan(10);
    expect(body.solarObservances.some((s) => s.date === '01/01')).toBe(true);
  });

  it('links lunar festivals (Mùng 1 Tết 2026-02-17) and works across 1900..2100 boundaries', async () => {
    const tetRes = await calendarRoute.fetch(get('?date=2026-02-17'));
    expect(tetRes.status).toBe(200);
    const tet = (await tetRes.json()) as {
      day: { lunar: string; hoangDao: boolean; truc12: { nameVi: string }; tu28: { fullNameVi: string } };
      lunarFestivals: Array<{ day: number; month: number; name: string }>;
    };
    expect(tet.day.lunar).toBe('1/1/2026');
    expect(tet.day.hoangDao).toBe(true);
    expect(tet.day.truc12.nameVi).toBe('Thành');
    expect(tet.day.tu28.fullNameVi).toBe('Thất Hỏa Trư');
    expect(tet.lunarFestivals.some((f) => f.day === 1 && f.month === 1)).toBe(true);

    const earlyRes = await calendarRoute.fetch(get('?date=1900-01-01'));
    expect(earlyRes.status).toBe(200);
    const lateRes = await calendarRoute.fetch(get('?date=2100-12-31'));
    expect(lateRes.status).toBe(200);
  });

  it('honors historical calendar mode and location (1947-04-01 Sài Gòn UTC+8 vs Hà Nội UTC+7)', async () => {
    const sgRes = await calendarRoute.fetch(
      get('?date=1947-04-01&calendarMode=VN_HISTORICAL&location=S%C3%A0i%20G%C3%B2n'),
    );
    expect(sgRes.status).toBe(200);
    const sg = (await sgRes.json()) as {
      location: string;
      day: { lunarDate: { day: number; month: number; isLeapMonth: boolean; offsetSeconds: number } };
    };
    expect(sg.location).toBe('Sài Gòn');
    expect(sg.day.lunarDate.month).toBe(2);
    expect(sg.day.lunarDate.day).toBe(10);
    expect(sg.day.lunarDate.isLeapMonth).toBe(true);
    expect(sg.day.lunarDate.offsetSeconds).toBe(28_800);

    const hnRes = await calendarRoute.fetch(
      get('?date=1947-04-01&calendarMode=VN_HISTORICAL&location=H%C3%A0%20N%E1%BB%99i'),
    );
    expect(hnRes.status).toBe(200);
    const hn = (await hnRes.json()) as {
      location: string;
      day: { lunarDate: { day: number; month: number; isLeapMonth: boolean; offsetSeconds: number } };
    };
    expect(hn.location).toBe('Thành phố Hà Nội');
    expect(hn.day.lunarDate.month).toBe(2);
    expect(hn.day.lunarDate.day).toBe(11);
    expect(hn.day.lunarDate.isLeapMonth).toBe(true);
    expect(hn.day.lunarDate.offsetSeconds).toBe(25_200);
  });

  it('rejects malformed dates, out-of-range dates, invalid params, and removed APK actions', async () => {
    expect((await calendarRoute.fetch(get('?date=2026-13-40'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=17/02/2026'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=1899-12-31'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=2101-01-01'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=2026-01-01&calendarMode=INVALID'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?date=2026-01-01&location=Ha%00Noi'))).status).toBe(400);
    expect((await calendarRoute.fetch(get('?action=nope'))).status).toBe(400);

    for (const removed of ['van-khan', 'tuvi-tron-doi', 'mbti', 'danh-ngon', 'sao']) {
      expect((await calendarRoute.fetch(get(`?action=${removed}`))).status, removed).toBe(400);
    }
  });

  it('serves clean-room lunar festivals, solar observances, 24 solar terms, cultural notes & provinces', async () => {
    const ngayLe = (await (await calendarRoute.fetch(get('?action=ngay-le'))).json()) as {
      count: number;
      items: Array<{ id: string; name: string }>;
    };
    expect(ngayLe.count).toBeGreaterThanOrEqual(16);
    expect(ngayLe.items.some((e) => e.id === 'LN-01-01')).toBe(true);

    const special = (await (await calendarRoute.fetch(get('?action=special-day'))).json()) as {
      count: number;
      items: Array<{ date: string; name: string }>;
    };
    expect(special.count).toBeGreaterThanOrEqual(15);
    expect(special.items.some((s) => s.date === '02/09')).toBe(true);

    const termsRes = await calendarRoute.fetch(get('?action=solar-terms'));
    expect(termsRes.status).toBe(200);
    const terms = (await termsRes.json()) as { count: number; items: Array<{ nameVi: string }> };
    expect(terms.count).toBe(24);
    expect(terms.items[1]?.nameVi).toBe('Thanh Minh');

    const oneTermRes = await calendarRoute.fetch(get('?action=solar-terms&term=Thanh%20Minh'));
    expect(oneTermRes.status).toBe(200);
    const oneTerm = (await oneTermRes.json()) as { termIndex: number; solarLongitudeDeg: number };
    expect(oneTerm.termIndex).toBe(1);
    expect(oneTerm.solarLongitudeDeg).toBe(15);

    const notesListRes = await calendarRoute.fetch(get('?action=cultural-notes'));
    expect(notesListRes.status).toBe(200);
    const notesList = (await notesListRes.json()) as { count: number; items: Array<{ id: string }> };
    expect(notesList.count).toBeGreaterThanOrEqual(5);

    const oneNoteRes = await calendarRoute.fetch(get('?action=cultural-notes&topic=trach-nhat'));
    expect(oneNoteRes.status).toBe(200);
    expect((await calendarRoute.fetch(get('?action=cultural-notes&id=NOPE'))).status).toBe(404);

    const cities = (await (await calendarRoute.fetch(get('?action=cities'))).json()) as {
      count63: number;
      count34: number;
      provinces63: unknown[];
      provinces34: unknown[];
    };
    expect(cities.count63).toBe(63);
    expect(cities.count34).toBe(34);
    expect(cities.provinces63).toHaveLength(63);
    expect(cities.provinces34).toHaveLength(34);
  });

  it('enforces NFC hygiene, zero APK provenance, and zero fatalism across clean-room cultural notes', () => {
    const serialized = JSON.stringify({
      festivals: loadLunarFestivals(),
      observances: loadSolarObservances(),
      terms: loadSolarTermNotes(),
      notes: loadCulturalNotes(),
    });
    expect(serialized).toBe(serialized.normalize('NFC'));
    expect(serialized).not.toMatch(/lichvannien|hdviet|tuvi209/i);
    expect(serialized).not.toMatch(/[\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af]/u);
    expect(serialized).not.toMatch(/trùng tang|chết chóc|giải hạn|bùa phép/i);
  });

  it('rejects POST on the almanac branch and GET on the plain convert route', async () => {
    const postAlmanac = await calendarRoute.fetch(
      new Request('http://localhost/api/calendar/convert?almanac=1&date=2026-01-01', {
        method: 'POST',
      }),
    );
    expect(postAlmanac.status).toBeGreaterThanOrEqual(400);
    const plainGet = await calendarRoute.fetch(
      new Request('http://localhost/api/calendar/convert', { method: 'GET' }),
    );
    expect(plainGet.status).toBe(405);
    const direct = await calendarRoute.fetch(
      new Request('http://localhost/api/almanac?date=2026-01-01', { method: 'GET' }),
    );
    expect(direct.status).toBe(200);
  });

  it('pure helpers behave deterministically (NFC, date parse, can-chi, directions, relations)', () => {
    expect(canChiForYear(1984)).toBe('Giáp Tý');
    expect(canChiForYear(1990)).toBe('Canh Ngọ');
    expect(canChiForYear(2026)).toBe('Bính Ngọ');
    expect(getWeekdayVi(2026, 1, 1)).toBe('Thứ năm');
    expect(parseIsoDate('2026-02-17')).toEqual({ year: 2026, month: 2, day: 17 });
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('1899-12-31')).toBeNull();
    expect(parseIsoDate('2101-01-01')).toBeNull();
    expect(normalizeText('  Lễ   Ông  ')).toBe('Lễ Ông');
    expect(getTravelDirections(1)).toEqual({
      hyThan: 'Tây Bắc',
      taiThan: 'Đông Nam',
      formatted: 'Hỷ Thần Tây Bắc, Tài Thần Đông Nam',
    });
    expect(getBranchRelations(1, 11)).toEqual({
      lucXungBranch: 'Tỵ',
      thienKhacDiaXung: ['Kỷ Tỵ', 'Tân Tỵ'],
      tamHop: ['Hợi', 'Mão', 'Mùi'],
      lucHop: 'Dần',
    });
  });
});
