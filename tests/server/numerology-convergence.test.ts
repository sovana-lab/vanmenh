import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import chartBundleRoute from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeNumerology,
  normalizeVietnameseLetters,
} from '../../api/_lib/numerology.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const FIXED_INQUIRY_MS = 1_770_000_000_000;

async function postChartBundle(payload: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await chartBundleRoute.fetch(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ includeXray: true, ...payload }),
    }),
  );
  expect(res.status).toBe(200);
  return (await res.json()) as Record<string, any>;
}

describe('Numerology (Pythagorean + Chaldean) & 3-Tradition Convergence', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('normalizes Vietnamese names with diacritics and đ/Đ accurately', () => {
    expect(normalizeVietnameseLetters('Nguyễn Hoàng Anh')).toBe('NGUYENHOANGANH');
    expect(normalizeVietnameseLetters('Đặng Thị Thúy Vy')).toBe('DANGTHITHUYVY');
    expect(normalizeVietnameseLetters('  123 --- ')).toBe('');
  });

  it('preserves Pythagorean Master Numbers 11, 22, 33 in lifePath and computes base ages for Pinnacles', () => {
    // 1990-10-09 -> reduce(9) + reduce(10)=1 + reduce(1990)=1 => 11
    const m11 = computeNumerology({ year: 1990, month: 10, day: 9, targetYear: 2026 });
    expect(m11.lifePath).toBe(11);
    expect(m11.lifePathBase).toBe(2);
    expect(m11.pinnacles[0]!.endAge).toBe(34); // 36 - 2

    // 1980-02-11 -> reduce(11)=11 + reduce(2)=2 + reduce(1980)=9 => 22
    const m22 = computeNumerology({ year: 1980, month: 2, day: 11, targetYear: 2026 });
    expect(m22.lifePath).toBe(22);
    expect(m22.lifePathBase).toBe(4);
    expect(m22.birthday).toBe(11);
    expect(m22.pinnacles[0]!.endAge).toBe(32); // 36 - 4

    // 1984-06-14 -> reduce(14)=5 + reduce(6)=6 + reduce(1984)=22 => 33
    const m33 = computeNumerology({ year: 1984, month: 6, day: 14, targetYear: 2026 });
    expect(m33.lifePath).toBe(33);
    expect(m33.lifePathBase).toBe(6);
    expect(m33.pinnacles[0]!.endAge).toBe(30); // 36 - 6
  });

  it('computes Pythagorean Expression, Soul Urge, Personality, and Chaldean for synthetic Vietnamese name Nguyễn Hoàng Anh', () => {
    const res = computeNumerology({
      fullName: 'Nguyễn Hoàng Anh',
      year: 1996,
      month: 7,
      day: 24,
      targetYear: 2026,
    });
    expect(res.normalizedName).toBe('NGUYENHOANGANH');
    expect(res.expression).toBe(1);
    // Vietnamese 'yê' in 'Nguyễn' treats Y (7) as vowel -> Soul Urge 23->5, Personality 50->5
    expect(res.soulUrge).toBe(5);
    expect(res.personality).toBe(5);
    expect(res.chaldeanCompound).toBe(57);
    expect(res.chaldeanExpression).toBe(3);
    expect(res.birthday).toBe(6);
    expect(res.lifePath).toBe(2); // reduce(24)=6 + reduce(7)=7 + reduce(1996)=7 => 20 -> 2
    expect(res.personalYear).toBe(5); // 6 + 7 + 1 (2026->10->1) = 14 -> 5
    expect(res.solarSignVi).toBe('Sư Tử');
    expect(res.solarElementVi).toBe('Lửa');

    // Pinnacles: lifePathBase=2 => end1=34; P1(0-34), P2(35-43), P3(44-52), P4(53+)
    expect(res.pinnacles).toHaveLength(4);
    expect(res.pinnacles[0]!.startAge).toBe(0);
    expect(res.pinnacles[0]!.endAge).toBe(34);
    expect(res.pinnacles[0]!.isActive).toBe(true); // age 30 in 2026
    expect(res.pinnacles[1]!.startAge).toBe(35);
    expect(res.pinnacles[1]!.endAge).toBe(43);
    expect(res.pinnacles[2]!.startAge).toBe(44);
    expect(res.pinnacles[2]!.endAge).toBe(52);
    expect(res.pinnacles[3]!.startAge).toBe(53);
    expect(res.pinnacles[3]!.endAge).toBeNull();
    expect(res.pinnacles.filter((p) => p.isActive)).toHaveLength(1);
    expect(res.challenges).toHaveLength(4);
  });

  it('returns null name-derived fields when fullName is omitted or blank', () => {
    const empty = computeNumerology({
      fullName: '   ',
      year: 1995,
      month: 5,
      day: 20,
      targetYear: 2026,
    });
    expect(empty.expression).toBeNull();
    expect(empty.soulUrge).toBeNull();
    expect(empty.personality).toBeNull();
    expect(empty.chaldeanExpression).toBeNull();
    expect(empty.chaldeanCompound).toBeNull();
  });

  it('detects Karmic Debts (13/4, 14/5, 16/7, 19/1) from day, lifePath, and expression sums', () => {
    // Day 14 + LifePath sum 13 (1980-02-02) + Expression 'SII' = 19 (19/1) & 'GI' = 16 (16/7)
    const d14 = computeNumerology({
      fullName: 'Sii',
      year: 1980,
      month: 2,
      day: 14,
      targetYear: 2026,
    });
    expect(d14.karmicDebts).toContain('14/5');
    expect(d14.karmicDebts).toContain('19/1');

    const d13And16 = computeNumerology({
      fullName: 'Gi',
      year: 1980,
      month: 2,
      day: 13,
      targetYear: 2026,
    });
    expect(d13And16.karmicDebts).toContain('13/4');
    expect(d13And16.karmicDebts).toContain('16/7');
  });

  it('/api/chart/bundle returns numerology & 3-tradition convergence in FULL mode', async () => {
    const bundle = await postChartBundle({
      birthInput: {
        name: 'Nguyễn Hoàng Anh',
        gender: 'male',
        year: 1996,
        month: 7,
        day: 24,
        hour: 9,
        minute: 30,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        birthLocation: 'Hà Nội',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        birthTimeMode: 'EXACT_TIME',
        hospitalVerifiedHour: true,
        lockedShichenBranch: null,
      },
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
    });

    expect(bundle.numerology).toBeDefined();
    expect(bundle.numerology.lifePath).toBe(2);
    expect(bundle.numerology.expression).toBe(1);
    expect(bundle.numerology.chaldeanExpression).toBe(3);
    expect(bundle.numerology.pinnacles).toHaveLength(4);

    expect(bundle.convergence).toBeDefined();
    expect(bundle.convergence.alignmentScore).toBeGreaterThanOrEqual(35);
    expect(bundle.convergence.alignmentScore).toBeLessThanOrEqual(96);
    expect(bundle.convergence.pillars.tuViVi.length).toBeGreaterThan(10);
    expect(bundle.convergence.pillars.batTuVi.length).toBeGreaterThan(10);
    expect(bundle.convergence.pillars.thanSoHocVi.length).toBeGreaterThan(10);
    expect(bundle.convergence.sharedThemesVi.length).toBeGreaterThanOrEqual(2);
    expect(bundle.convergence.sharedThemesVi.length).toBeLessThanOrEqual(4);
    expect(bundle.convergence.timingPulseVi).toContain('Đại Hạn');
    expect(bundle.convergence.disclaimerVi.length).toBeGreaterThan(10);
  });

  it('/api/chart/bundle numerology & convergence are 100% invariant across dummy hours in INVARIANT_ONLY mode', async () => {
    const makePayload = (hour: number, minute: number) => ({
      birthInput: {
        name: 'Phạm Quốc Hưng',
        gender: 'male',
        year: 2006,
        month: 5,
        day: 18,
        hour,
        minute,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        birthLocation: 'Hà Nội',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        birthTimeMode: 'UNKNOWN',
        birthTimeWindow: 'SANG',
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
      },
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
    });

    const b3 = await postChartBundle(makePayload(3, 15));
    const b15 = await postChartBundle(makePayload(15, 15));
    const b23 = await postChartBundle(makePayload(23, 30));

    expect(JSON.stringify(b3.numerology)).toBe(JSON.stringify(b15.numerology));
    expect(JSON.stringify(b3.numerology)).toBe(JSON.stringify(b23.numerology));
    expect(JSON.stringify(b3.convergence)).toBe(JSON.stringify(b15.convergence));
    expect(JSON.stringify(b3.convergence)).toBe(JSON.stringify(b23.convergence));
    expect(b3.convergence.pillars.tuViVi).toContain('tạm ẩn 12 cung');
    expect(b3.convergence.timingPulseVi).not.toContain('Đại Hạn Tử Vi');
  });
});
