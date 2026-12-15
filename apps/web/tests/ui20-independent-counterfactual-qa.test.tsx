/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  evaluateCareerCrossCheck,
  evaluateRelationshipCrossCheck,
} from '../src/components/plain-reading/baziCrossCheck';
import { annualFocusReadings } from '../src/components/plain-reading/annualFocusReadings';
import { buildContinuousReadingChapters } from '../src/components/plain-reading/continuousReadingChapters';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;

beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(() => {
  cleanup();
});

function buildChart(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender?: 'male' | 'female';
  birthLocation?: string;
}): WebFullBundle {
  const birthInput = {
    id: 'qa-blind-counterfactual',
    fullName: '',
    gender: params.gender ?? 'male',
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute ?? 0,
    birthLocation: params.birthLocation ?? 'Hà Nội',
    currentLocation: '',
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'general' as const,
  };
  const res = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 10),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

function makeProfile(year: number, month: number, day: number, hour: number): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: true,
    year,
    month,
    day,
    hour,
    minute: 0,
    gender: 'male',
    birthLocation: 'Hà Nội',
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
  };
}

function renderReading(bundle: WebFullBundle, profile: BirthProfileState) {
  return render(
    <PlainReadingView
      profile={profile}
      bundle={bundle}
      isInvariantBundle={false}
      feedbackChartContext={null}
      onOpenBoard={vi.fn()}
      onOpenBaziLiuyao={vi.fn()}
      onOpenRectification={vi.fn()}
    />,
  );
}

function getPalace(bundle: WebFullBundle, name: string): WebPalaceViewModel {
  const found = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === name);
  if (!found) throw new Error(`Missing palace ${name}`);
  return found;
}

function stripDirectMinorTriggers(palace: WebPalaceViewModel): void {
  const triggerNames = new Set([
    'Văn Xương',
    'Văn Khúc',
    'Lộc Tồn',
    'Thiên Mã',
    'Bạch Hổ',
    'Tấu Thư',
    'Thái Tuế',
    'Phục Binh',
    'Ân Quang',
    'Thiên Quý',
    'Hóa Kỵ',
  ]);
  palace.minorStars = palace.minorStars.filter(
    (s) => !triggerNames.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
}

const OPPOSITE_BRANCH: Readonly<Record<string, string>> = {
  'Tý': 'Ngọ',
  'Sửu': 'Mùi',
  'Dần': 'Thân',
  'Mão': 'Dậu',
  'Thìn': 'Tuất',
  'Tỵ': 'Hợi',
  'Ngọ': 'Tý',
  'Mùi': 'Sửu',
  'Thân': 'Dần',
  'Dậu': 'Mão',
  'Tuất': 'Thìn',
  'Hợi': 'Tỵ',
};

describe('Slice A Blind Counterfactual QA — Nghề nghiệp & Phu Thê', () => {
  describe('Nghề nghiệp single-condition counterfactuals', () => {
    it('1. Toggling Tuần Trung or Triệt Lộ on Quan Lộc flips Quan Lộc to explained abstention while Phu Thê DOM stays 100% identical', () => {
      // Synthetic chart with grounded Quan Lộc (Thất Sát Miếu Thân) + grounded Phu Thê (Tử Vi–Thiên Phủ Dần)
      const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const profile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(base, 'Quan Lộc'));

      renderReading(base, profile);
      const baseNgheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      const baseTinhCamText = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(screen.queryByTestId('chapter-abstention-nghe')).toBeNull();
      expect(screen.getByTestId('career-relationship-source-8.13')).toBeTruthy();
      expect(screen.queryByTestId('chapter-abstention-tinh-cam')).toBeNull();
      expect(baseNgheText.length).toBeGreaterThan(40);
      expect(baseTinhCamText.length).toBeGreaterThan(40);
      cleanup();

      // Toggle ONLY Tuần Trung on Quan Lộc
      const withTuan = structuredClone(base);
      getPalace(withTuan, 'Quan Lộc').tuanTrung = true;
      renderReading(withTuan, profile);
      const tuanAbstention = screen.getByTestId('chapter-abstention-nghe').textContent ?? '';
      expect(tuanAbstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(tuanAbstention).toMatch(/Tuần Trung/i);
      expect(screen.queryByTestId('career-relationship-source-8.13')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
      cleanup();

      // Toggle ONLY Triệt Lộ on Quan Lộc
      const withTriet = structuredClone(base);
      getPalace(withTriet, 'Quan Lộc').trietLo = true;
      renderReading(withTriet, profile);
      const trietAbstention = screen.getByTestId('chapter-abstention-nghe').textContent ?? '';
      expect(trietAbstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(trietAbstention).toMatch(/Triệt Lộ/i);
      expect(screen.queryByTestId('career-relationship-source-8.13')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
    });

    it('2. Flipping Thiên Tướng Quan Lộc Đắc (Sửu/Mùi) -> Hãm (Mão/Dậu) and -> co-star Liêm–Tướng changes Nghề text/source/flip cleanly while Phu Thê stays unchanged', () => {
      const base = buildChart({ year: 1988, month: 9, day: 4, hour: 10 });
      const profile = makeProfile(1988, 9, 4, 10);
      const baseQl = getPalace(base, 'Quan Lộc');
      expect(baseQl.majorStars.map((s) => s.name)).toEqual(['Thiên Tướng']);
      expect(['Sửu', 'Mùi']).toContain(baseQl.branchVi);

      renderReading(base, profile);
      const baseNgheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      const baseTinhCamText = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(baseNgheText).toMatch(/8\.11/);
      expect(baseNgheText).toMatch(/Đắc/);
      expect(baseNgheText).toMatch(/Mão\/Dậu \(Hãm\)/);
      cleanup();

      // Flip ONLY Quan Lộc Thiên Tướng to Mão (Hãm)
      const hamVariant = structuredClone(base);
      const hamQl = getPalace(hamVariant, 'Quan Lộc');
      hamQl.branchIndex = 3;
      hamQl.branchVi = 'Mão';
      hamQl.majorStars[0]!.brightness = 'Hãm';
      renderReading(hamVariant, profile);
      const hamNgheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(hamNgheText).not.toBe(baseNgheText);
      expect(screen.getByTestId('career-relationship-source-8.11')).toBeTruthy();
      expect(hamNgheText).toMatch(/Mão/);
      expect(hamNgheText).toMatch(/Hãm/);
      expect(hamNgheText).toMatch(/mục 8\.11/);
      expect(hamNgheText).toMatch(/mục 3\.11/);
      expect(hamNgheText).toMatch(/Sửu\/Mùi|Tỵ\/Hợi/);
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
      cleanup();

      // Flip ONLY Quan Lộc to co-star Liêm Trinh – Thiên Tướng at Tý
      const liemTuongVariant = structuredClone(base);
      const ltQl = getPalace(liemTuongVariant, 'Quan Lộc');
      ltQl.branchIndex = 0;
      ltQl.branchVi = 'Tý';
      ltQl.majorStars = [
        {
          name: 'Liêm Trinh',
          isMajor: true,
          elementVi: 'Hỏa',
          brightness: 'Vượng',
          sihuaTransform: null,
          altSiloBrightness: null,
          altSiloSihua: null,
          isForked: false,
        },
        {
          ...ltQl.majorStars[0]!,
          brightness: 'Vượng',
        },
      ];
      renderReading(liemTuongVariant, profile);
      const ltNgheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(ltNgheText).not.toBe(baseNgheText);
      expect(ltNgheText).not.toBe(hamNgheText);
      expect(ltNgheText).toMatch(/Liêm Trinh/);
      expect(ltNgheText).toMatch(/Thiên Tướng/);
      expect(ltNgheText).toMatch(/Tý/);
      expect(ltNgheText).toMatch(/mục 8\.11/);
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
    });

    it('3. Adding Hóa Kỵ to clean Thất Sát Quan Lộc turns 8.13 OFF and 8.19 ON while Phu Thê stays 100% identical', () => {
      const base = buildChart({ year: 1988, month: 7, day: 22, hour: 6 });
      const profile = makeProfile(1988, 7, 22, 6);
      stripDirectMinorTriggers(getPalace(base, 'Quan Lộc'));

      renderReading(base, profile);
      const baseTinhCamText = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(screen.getByTestId('career-relationship-source-8.13')).toBeTruthy();
      expect(screen.queryByTestId('career-relationship-source-8.19')).toBeNull();
      cleanup();

      const withKy = structuredClone(base);
      getPalace(withKy, 'Quan Lộc').minorStars.push({
        name: 'Hóa Kỵ',
        isMajor: false,
        elementVi: 'Thủy',
        brightness: 'Bình',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });

      renderReading(withKy, profile);
      expect(screen.queryByTestId('career-relationship-source-8.13')).toBeNull();
      const kyNote = screen.getByTestId('career-relationship-source-8.19').textContent ?? '';
      expect(kyNote).toMatch(/Hóa Kỵ/);
      expect(kyNote).toMatch(/mục 8\.19/);
      expect(kyNote).toMatch(/mục 3\.26/);
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
    });

    it('4. Moving Quan Lộc major star to borrowedMajorStars (voChinhDieu = true) turns direct rule OFF and explains sao mượn while Phu Thê stays 100% identical', () => {
      const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const profile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(base, 'Quan Lộc'));

      renderReading(base, profile);
      const baseTinhCamText = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(screen.getByTestId('career-relationship-source-8.13')).toBeTruthy();
      cleanup();

      const vcdVariant = structuredClone(base);
      const ql = getPalace(vcdVariant, 'Quan Lộc');
      ql.borrowedMajorStars = structuredClone(ql.majorStars);
      ql.majorStars = [];
      ql.voChinhDieu = true;

      renderReading(vcdVariant, profile);
      expect(screen.queryByTestId('career-relationship-source-8.13')).toBeNull();
      const abstention = screen.getByTestId('chapter-abstention-nghe').textContent ?? '';
      expect(abstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(abstention).toMatch(/Vô Chính Diệu/i);
      expect(abstention).toMatch(/sao mượn/i);
      expect(abstention).toMatch(/không tính như sao cư trực tiếp/i);
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseTinhCamText);
    });

    it('5. Mutating ONLY Bát Tự Month/Day branch to unresolved Month–Day Lục Xung keeps Tử Vi Nghề byte-identical while flipping career-bazi-crosscheck verdict and practicalShiftVi', () => {
      const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const profile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(base, 'Quan Lộc'));

      // Build clean calm baseline Bát Tự (no hình/xung/hợp on Month branch) vs unresolved Month–Day Lục Xung
      const calmBazi = structuredClone(base);
      // Year Thìn, Month Mão (Chính Ấn), Day Bính Thân (no clash/hop with Mão), Hour Kỷ Sửu (no clash/hop with Mão)
      // Wait: keep original stems/hiddenStems intact and vary ONLY pillar branches!
      calmBazi.bazi.pillars[0]!.branchVi = 'Sửu';
      calmBazi.bazi.pillars[1]!.branchVi = 'Mão';
      calmBazi.bazi.pillars[2]!.branchVi = 'Thân';
      calmBazi.bazi.pillars[3]!.branchVi = 'Tỵ';

      const clashBazi = structuredClone(calmBazi);
      // Mutate ONLY Day branch from Thân -> Dậu, creating unresolved Month(Mão)–Day(Dậu) Lục Xung!
      clashBazi.bazi.pillars[2]!.branchVi = OPPOSITE_BRANCH[clashBazi.bazi.pillars[1]!.branchVi]!;

      const calmChapters = buildContinuousReadingChapters(calmBazi, profile);
      const clashChapters = buildContinuousReadingChapters(clashBazi, profile);
      const calmNghe = calmChapters.find((c) => c.id === 'nghe')!;
      const clashNghe = clashChapters.find((c) => c.id === 'nghe')!;
      expect(calmNghe.baziCrossCheck).toBeDefined();
      expect(clashNghe.baziCrossCheck).toBeDefined();
      expect(calmNghe.baziCrossCheck!.verdict).not.toBe(clashNghe.baziCrossCheck!.verdict);
      expect(clashNghe.baziCrossCheck!.baziDirection).toBe('friction');
      expect(clashNghe.baziCrossCheck!.verdict).toBe('khac_huong');
      expect(clashNghe.baziCrossCheck!.practicalShiftVi).not.toBe(calmNghe.baziCrossCheck!.practicalShiftVi);

      renderReading(calmBazi, profile);
      const calmTuViNote = screen.getByTestId('career-relationship-source-8.13').textContent ?? '';
      const calmCross = screen.getByTestId('career-bazi-crosscheck').textContent ?? '';
      const calmShift = screen.getByTestId('career-bazi-practical-shift').textContent ?? '';
      cleanup();

      renderReading(clashBazi, profile);
      const clashTuViNote = screen.getByTestId('career-relationship-source-8.13').textContent ?? '';
      const clashCross = screen.getByTestId('career-bazi-crosscheck').textContent ?? '';
      const clashShift = screen.getByTestId('career-bazi-practical-shift').textContent ?? '';

      // Tử Vi Nghề note stays 100% byte-identical
      expect(clashTuViNote).toBe(calmTuViNote);
      // Bát Tự cross-check verdict and practicalShiftVi flip and explain the exact Month–Day clash
      expect(clashCross).not.toBe(calmCross);
      expect(clashShift).not.toBe(calmShift);
      expect(clashCross).toMatch(/lục xung.*chi tháng Mão.*chi ngày Dậu/i);
      expect(clashShift).toMatch(/lục xung.*chi tháng Mão.*chi ngày Dậu/i);
    });
  });

  describe('Phu Thê single-condition counterfactuals & classical guardrails', () => {
    it('1. Thiên Tướng Đắc (14.11 reviewedCard) is NOT misclassified as friction in relationship-bazi-crosscheck', () => {
      const base = buildChart({ year: 1988, month: 5, day: 13, hour: 14 });
      const profile = makeProfile(1988, 5, 13, 14);
      stripDirectMinorTriggers(getPalace(base, 'Phu Thê'));

      const chapters = buildContinuousReadingChapters(base, profile);
      const love = chapters.find((c) => c.id === 'tinh-cam')!;
      expect(love.reviewedCard).toBeDefined();
      expect(love.reviewedCard!.scholarlyBasis.sourceNoteVi).toMatch(/mục 14\.11/);

      const crossCheck = evaluateRelationshipCrossCheck(base, love.reviewedCard, love.notes, true);
      expect(crossCheck).toBeDefined();
      expect(crossCheck!.tuviDirection).not.toBe('friction');

      // Contrast: flipping ONLY Thiên Tướng to Hãm Mão/Dậu MUST classify as friction
      const hamVariant = structuredClone(base);
      const pt = getPalace(hamVariant, 'Phu Thê');
      pt.branchIndex = 3;
      pt.branchVi = 'Mão';
      pt.majorStars[0]!.brightness = 'Hãm';
      const hamChapters = buildContinuousReadingChapters(hamVariant, profile);
      const hamLove = hamChapters.find((c) => c.id === 'tinh-cam')!;
      const hamCross = evaluateRelationshipCrossCheck(hamVariant, hamLove.reviewedCard, hamLove.notes, true);
      expect(hamCross).toBeDefined();
      expect(hamCross!.tuviDirection).toBe('friction');
    });

    it('2. Toggling Triệt Lộ on Phu Thê flips Phu Thê to explained abstention naming Triệt Lộ while Quan Lộc DOM stays 100% identical', () => {
      // Synthetic chart with grounded Phu Thê (Thất Sát Miếu Thân) + grounded Quan Lộc (Tử Vi–Thiên Phủ Dần)
      const base = buildChart({ year: 1988, month: 9, day: 13, hour: 22 });
      const profile = makeProfile(1988, 9, 13, 22);
      stripDirectMinorTriggers(getPalace(base, 'Phu Thê'));

      renderReading(base, profile);
      const baseNgheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(screen.queryByTestId('chapter-abstention-nghe')).toBeNull();
      expect(screen.getByTestId('career-relationship-source-14.13')).toBeTruthy();
      expect(screen.queryByTestId('chapter-abstention-tinh-cam')).toBeNull();
      cleanup();

      const withTriet = structuredClone(base);
      getPalace(withTriet, 'Phu Thê').trietLo = true;

      renderReading(withTriet, profile);
      const abstention = screen.getByTestId('chapter-abstention-tinh-cam').textContent ?? '';
      expect(abstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(abstention).toMatch(/Triệt Lộ/i);
      expect(screen.queryByTestId('career-relationship-source-14.13')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(baseNgheText);
      cleanup();

      // Also verify Phu Thê pair card (14.7) flips cleanly on Kình Dương, Hóa Kỵ, and Vô Chính Diệu while Quan Lộc stays byte-identical
      const basePair = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const pairProfile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(basePair, 'Phu Thê'));

      renderReading(basePair, pairProfile);
      const basePairCareer = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(screen.queryByTestId('chapter-abstention-tinh-cam')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toMatch(/14\.7/);
      cleanup();

      // Add Kình Dương to Phu Thê -> abstains naming Kình Dương, Quan Lộc identical
      const withKinh = structuredClone(basePair);
      getPalace(withKinh, 'Phu Thê').minorStars.push({
        name: 'Kình Dương',
        isMajor: false,
        elementVi: 'Kim',
        brightness: 'Hãm',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
      renderReading(withKinh, pairProfile);
      const kinhAbstention = screen.getByTestId('chapter-abstention-tinh-cam').textContent ?? '';
      expect(kinhAbstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(kinhAbstention).toMatch(/Kình Dương/);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(basePairCareer);
      cleanup();

      // Add Hóa Kỵ to Phu Thê -> 14.7 pair card turns OFF, 14.22 turns ON, Quan Lộc identical
      const withKy = structuredClone(basePair);
      getPalace(withKy, 'Phu Thê').minorStars.push({
        name: 'Hóa Kỵ',
        isMajor: false,
        elementVi: 'Thủy',
        brightness: 'Bình',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
      renderReading(withKy, pairProfile);
      expect(screen.getByTestId('career-relationship-source-14.22')).toBeTruthy();
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').not.toMatch(/mục 14\.7/);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(basePairCareer);
      cleanup();

      // Move Phu Thê major stars to borrowedMajorStars -> abstains naming Vô Chính Diệu / sao mượn, Quan Lộc identical
      const vcdLove = structuredClone(basePair);
      const ptVcd = getPalace(vcdLove, 'Phu Thê');
      ptVcd.borrowedMajorStars = structuredClone(ptVcd.majorStars);
      ptVcd.majorStars = [];
      ptVcd.voChinhDieu = true;
      renderReading(vcdLove, pairProfile);
      const vcdAbstention = screen.getByTestId('chapter-abstention-tinh-cam').textContent ?? '';
      expect(vcdAbstention).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(vcdAbstention).toMatch(/Vô Chính Diệu/i);
      expect(vcdAbstention).toMatch(/sao mượn/i);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(basePairCareer);
    });

    it('3. Flipping Phu Thê branch/brightness (Thiên Tướng Đắc <-> Hãm Mão/Dậu AND Thất Sát Miếu <-> Hãm Thìn/Tuất) flips Phu Thê cleanly while Quan Lộc stays 100% identical', () => {
      // Case A: Thiên Tướng Đắc -> Hãm Mão
      const ttBase = buildChart({ year: 1988, month: 5, day: 13, hour: 14 });
      const ttProfile = makeProfile(1988, 5, 13, 14);
      stripDirectMinorTriggers(getPalace(ttBase, 'Phu Thê'));

      renderReading(ttBase, ttProfile);
      const ttBaseLove = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      const ttBaseCareer = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(ttBaseLove).toMatch(/14\.11/);
      expect(ttBaseLove).toMatch(/Đắc/);
      cleanup();

      const ttHam = structuredClone(ttBase);
      const ttPt = getPalace(ttHam, 'Phu Thê');
      ttPt.branchIndex = 3;
      ttPt.branchVi = 'Mão';
      ttPt.majorStars[0]!.brightness = 'Hãm';
      renderReading(ttHam, ttProfile);
      const ttHamLove = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(ttHamLove).not.toBe(ttBaseLove);
      expect(screen.getByTestId('career-relationship-source-14.11')).toBeTruthy();
      expect(ttHamLove).toMatch(/Mão/);
      expect(ttHamLove).toMatch(/Hãm/);
      expect(ttHamLove).toMatch(/mục 14\.11/);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(ttBaseCareer);
      cleanup();

      // Case B: Thất Sát Miếu Thân -> Hãm Thìn
      const tsBase = buildChart({ year: 1988, month: 9, day: 13, hour: 22 });
      const tsProfile = makeProfile(1988, 9, 13, 22);
      stripDirectMinorTriggers(getPalace(tsBase, 'Phu Thê'));

      renderReading(tsBase, tsProfile);
      const tsBaseLove = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      const tsBaseCareer = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      expect(screen.getByTestId('career-relationship-source-14.13')).toBeTruthy();
      expect(tsBaseLove).toMatch(/Thân/);
      cleanup();

      const tsHam = structuredClone(tsBase);
      const tsPt = getPalace(tsHam, 'Phu Thê');
      tsPt.branchIndex = 4;
      tsPt.branchVi = 'Thìn';
      tsPt.majorStars[0]!.brightness = 'Hãm';
      renderReading(tsHam, tsProfile);
      const tsHamLove = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      expect(tsHamLove).not.toBe(tsBaseLove);
      expect(screen.getByTestId('career-relationship-source-14.13')).toBeTruthy();
      expect(tsHamLove).toMatch(/Thìn/);
      expect(tsHamLove).toMatch(/Hãm/);
      expect(tsHamLove).toMatch(/mục 14\.13/);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(tsBaseCareer);
    });

    it('4. Mutating ONLY Bát Tự Day/Hour branch to unresolved Day–Hour Lục Xung keeps Tử Vi Phu Thê byte-identical while flipping relationship-bazi-crosscheck verdict and practicalShiftVi', () => {
      // Synthetic chart with grounded steady Phu Thê (Tử Vi–Thiên Phủ Dần, 14.7)
      const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const profile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(base, 'Phu Thê'));

      const calmBazi = structuredClone(base);
      // Ensure calm spouse palace with zero hình/xung/phá/hại on Day(Thân) and Month(Mão)
      calmBazi.bazi.pillars[0]!.branchVi = 'Sửu';
      calmBazi.bazi.pillars[1]!.branchVi = 'Mão';
      calmBazi.bazi.pillars[2]!.branchVi = 'Thân';
      calmBazi.bazi.pillars[3]!.branchVi = 'Tuất';

      const clashBazi = structuredClone(calmBazi);
      // Mutate ONLY Hour branch -> Dần, creating unresolved Day(Thân)–Hour(Dần) Lục Xung hitting spouse palace!
      clashBazi.bazi.pillars[3]!.branchVi = OPPOSITE_BRANCH[clashBazi.bazi.pillars[2]!.branchVi]!;

      const calmLove = buildContinuousReadingChapters(calmBazi, profile).find((c) => c.id === 'tinh-cam')!;
      const clashLove = buildContinuousReadingChapters(clashBazi, profile).find((c) => c.id === 'tinh-cam')!;
      expect(calmLove.baziCrossCheck).toBeDefined();
      expect(clashLove.baziCrossCheck).toBeDefined();
      expect(calmLove.baziCrossCheck!.verdict).not.toBe(clashLove.baziCrossCheck!.verdict);
      expect(clashLove.baziCrossCheck!.baziDirection).toBe('friction');
      expect(clashLove.baziCrossCheck!.verdict).toBe('khac_huong');
      expect(clashLove.baziCrossCheck!.practicalShiftVi).not.toBe(calmLove.baziCrossCheck!.practicalShiftVi);

      renderReading(calmBazi, profile);
      const calmSection = screen.getByTestId('continuous-chapter-tinh-cam');
      const calmCrossEl = screen.getByTestId('relationship-bazi-crosscheck');
      const calmTuViOnly = (calmSection.textContent ?? '').replace(calmCrossEl.textContent ?? '', '');
      const calmShift = screen.getByTestId('relationship-bazi-practical-shift').textContent ?? '';
      cleanup();

      renderReading(clashBazi, profile);
      const clashSection = screen.getByTestId('continuous-chapter-tinh-cam');
      const clashCrossEl = screen.getByTestId('relationship-bazi-crosscheck');
      const clashTuViOnly = (clashSection.textContent ?? '').replace(clashCrossEl.textContent ?? '', '');
      const clashShift = screen.getByTestId('relationship-bazi-practical-shift').textContent ?? '';

      // Tử Vi Phu Thê reading stays 100% byte-identical
      expect(clashTuViOnly).toBe(calmTuViOnly);
      // Bát Tự cross-check flips and names exact Day–Hour Lục Xung
      expect(clashShift).not.toBe(calmShift);
      expect(clashCrossEl.textContent ?? '').toMatch(/lục xung.*chi ngày Thân.*chi giờ Dần/i);
      expect(clashShift).toMatch(/lục xung.*chi ngày Thân.*chi giờ Dần/i);
    });

    it('5. Enforces zero Tân Biên in Bát Tự sections, zero fixed good/bad labels, zero deterministic forecasts, and zero filler nên làm/nên tránh', () => {
      const samples = [
        { year: 1988, month: 3, day: 22, hour: 22 },
        { year: 1988, month: 9, day: 4, hour: 10 },
        { year: 1988, month: 5, day: 13, hour: 14 },
        { year: 1988, month: 9, day: 13, hour: 22 },
      ];

      for (const s of samples) {
        const bundle = buildChart(s);
        const profile = makeProfile(s.year, s.month, s.day, s.hour);
        renderReading(bundle, profile);

        for (const testId of [
          'career-bazi-crosscheck',
          'relationship-bazi-crosscheck',
          'career-source-comparison',
          'relationship-source-comparison',
        ]) {
          const el = screen.queryByTestId(testId);
          if (!el) continue;
          const txt = el.textContent ?? '';
          expect(txt, `${testId} must never cite Tân Biên`).not.toMatch(/Tân Biên/i);
          if (testId.endsWith('bazi-crosscheck')) {
            expect(txt, `${testId} must cite Tử Bình Chân Thuyên`).toMatch(/Tử Bình Chân Thuyên/i);
          }
        }

        const careerCross = screen.queryByTestId('career-bazi-crosscheck')?.textContent ?? '';
        const relCross = screen.queryByTestId('relationship-bazi-crosscheck')?.textContent ?? '';
        for (const block of [careerCross, relCross]) {
          if (!block) continue;
          expect(block).not.toMatch(/chắc chắn|chết non|đoản mệnh|phát tài lớn|chắc chắn ly hôn/i);
          expect(block).not.toMatch(/nên làm|nên tránh/i);
          expect(block).not.toMatch(/xếp loại:\s*(tốt|xấu)/i);
        }

        const ngheText = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
        const tinhCamText = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
        for (const txt of [ngheText, tinhCamText]) {
          expect(txt).not.toMatch(/chắc chắn giàu|chắc chắn ly hôn|chết non|đoản mệnh/i);
          expect(txt).not.toMatch(/\bNên làm\b|\bNên tránh\b/);
        }

        cleanup();
      }
    });

    it('6. Distinct chart-anchored practicalShiftVi across all 3 verdicts (cung_huong, khac_huong, thieu_can_cu) and decoupled rendering when baziComparison is absent', () => {
      const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
      const profile = makeProfile(1988, 3, 22, 22);
      stripDirectMinorTriggers(getPalace(base, 'Quan Lộc'));
      stripDirectMinorTriggers(getPalace(base, 'Phu Thê'));

      // Verify 14.1 (Tử Vi – Phá Quân) is still classified as friction (boundary regex did not break 14.1)
      const tvPqBundle = structuredClone(base);
      const ptPq = getPalace(tvPqBundle, 'Phu Thê');
      ptPq.branchIndex = 1;
      ptPq.branchVi = 'Sửu';
      ptPq.majorStars = [
        { ...ptPq.majorStars[0]!, name: 'Tử Vi', brightness: 'Miếu' },
        { ...ptPq.majorStars[1]!, name: 'Phá Quân', brightness: 'Vượng' },
      ];
      const pqLove = buildContinuousReadingChapters(tvPqBundle, profile).find((c) => c.id === 'tinh-cam')!;
      expect(pqLove.reviewedCard?.scholarlyBasis.sourceNoteVi).toMatch(/mục 14\.1\./);
      const pqCross = evaluateRelationshipCrossCheck(tvPqBundle, pqLove.reviewedCard, pqLove.notes, true);
      expect(pqCross?.tuviDirection).toBe('friction');

      // Exercise all 3 verdicts for Career (cung_huong, khac_huong, thieu_can_cu)
      const steadyCareerBazi = structuredClone(base);
      steadyCareerBazi.bazi.pillars[0]!.branchVi = 'Sửu';
      steadyCareerBazi.bazi.pillars[1]!.branchVi = 'Mão';
      steadyCareerBazi.bazi.pillars[2]!.branchVi = 'Thân';
      steadyCareerBazi.bazi.pillars[3]!.branchVi = 'Tỵ';
      steadyCareerBazi.bazi.pillars[1]!.hiddenStems = [{ stemVi: 'Ất', elementVi: 'Mộc', tenGodVi: 'Chính Ấn', weightPct: 100 }];
      steadyCareerBazi.bazi.pillars[0]!.tenGodStemVi = 'Chính Quan';
      steadyCareerBazi.bazi.pillars[1]!.tenGodStemVi = 'Chính Ấn';
      steadyCareerBazi.bazi.pillars[3]!.tenGodStemVi = 'Tỷ Kiên';

      const clashCareerBazi = structuredClone(steadyCareerBazi);
      clashCareerBazi.bazi.pillars[2]!.branchVi = 'Dậu';

      const unsureCareerBazi = structuredClone(steadyCareerBazi);
      unsureCareerBazi.bazi.pillars[1]!.hiddenStems = [{ stemVi: 'Ất', elementVi: 'Mộc', tenGodVi: 'Tỷ Kiên', weightPct: 100 }];

      const careerChapters = [steadyCareerBazi, clashCareerBazi, unsureCareerBazi].map(
        (b) => buildContinuousReadingChapters(b, profile).find((c) => c.id === 'nghe')!,
      );
      const careerChecks = careerChapters.map((ch, idx) =>
        evaluateCareerCrossCheck([steadyCareerBazi, clashCareerBazi, unsureCareerBazi][idx]!, ch.reviewedCard, ch.notes, true)!,
      );
      expect(careerChecks.map((c) => c.verdict)).toEqual(['cung_huong', 'khac_huong', 'thieu_can_cu']);
      expect(new Set(careerChecks.map((c) => c.practicalShiftVi)).size).toBe(3);
      for (const c of careerChecks) {
        expect(c.practicalShiftVi).toMatch(/Quan Lộc/i);
        expect(c.practicalShiftVi).toMatch(/Mão/i);
      }

      // Decoupled render: even when career-source-comparison is absent (missing month hiddenStems),
      // career-bazi-crosscheck STILL renders inside PlainReadingView!
      const noCompBundle = structuredClone(base);
      noCompBundle.bazi.pillars[1]!.hiddenStems = [];
      renderReading(noCompBundle, profile);
      expect(screen.queryByTestId('career-source-comparison')).toBeNull();
      expect(screen.getByTestId('career-bazi-crosscheck')).toBeTruthy();
      expect(screen.getByTestId('career-bazi-practical-shift')).toBeTruthy();
    });
  });
});

describe('Slice B Blind Counterfactual QA — Bản thân (Mệnh–Thân–Phúc Đức) & Tài–Điền', () => {
  describe('Bản thân single-condition counterfactuals', () => {
    it('1. Mệnh Thiên Tướng (4.2.11) flips Đắc -> Hãm Mão, blocks on Thiên Hình / Tuần / Vô Chính Diệu, while Tài–Điền stays 100% identical', () => {
      const base = buildChart({ year: 1988, month: 11, day: 4, hour: 6 });
      const profile = makeProfile(1988, 11, 4, 6);
      const menhBase = getPalace(base, 'Mệnh');
      expect(menhBase.majorStars.map((s) => s.name)).toContain('Thiên Tướng');
      // Keep Phúc Đức clean of extra focus triggers so Mệnh abstention isolation is sharp if needed
      renderReading(base, profile);
      const baseTaiDien = screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '';
      const brightNote = screen.getByTestId('self-focus-source-4.2.11').textContent ?? '';
      expect(brightNote).toMatch(/4\.2\.11/);
      expect(brightNote).toMatch(/4\.1\.1/);
      expect(brightNote).toMatch(/đôn hậu/i);
      cleanup();

      // Flip ONLY Mệnh Thiên Tướng to Mão (Hãm)
      const hamVariant = structuredClone(base);
      const hm = getPalace(hamVariant, 'Mệnh');
      hm.branchIndex = 3;
      hm.branchVi = 'Mão';
      hm.majorStars.find((s) => s.name === 'Thiên Tướng')!.brightness = 'Hãm';
      renderReading(hamVariant, profile);
      const hamNote = screen.getByTestId('self-focus-source-4.2.11').textContent ?? '';
      expect(hamNote).not.toBe(brightNote);
      expect(hamNote).toMatch(/Mão/);
      expect(hamNote).toMatch(/Hãm/);
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDien);
      cleanup();

      // Add ONLY Thiên Hình to Mệnh -> 4.2.11 turns OFF (per Tân Biên L5237), Tài–Điền identical
      const withHinh = structuredClone(base);
      getPalace(withHinh, 'Mệnh').minorStars.push({
        name: 'Thiên Hình',
        isMajor: false,
        elementVi: 'Hỏa',
        brightness: 'Đắc',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
      renderReading(withHinh, profile);
      expect(screen.queryByTestId('self-focus-source-4.2.11')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDien);
      cleanup();

      // Toggle Tuần Trung on Mệnh -> 4.2.11 turns OFF
      const withTuan = structuredClone(base);
      getPalace(withTuan, 'Mệnh').tuanTrung = true;
      renderReading(withTuan, profile);
      expect(screen.queryByTestId('self-focus-source-4.2.11')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDien);
      cleanup();

      // Move Mệnh major star to borrowedMajorStars (voChinhDieu = true) -> 4.2.11 turns OFF
      const vcd = structuredClone(base);
      const vm = getPalace(vcd, 'Mệnh');
      vm.borrowedMajorStars = structuredClone(vm.majorStars);
      vm.majorStars = [];
      vm.voChinhDieu = true;
      renderReading(vcd, profile);
      expect(screen.queryByTestId('self-focus-source-4.2.11')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDien);
    });

    it('2. Mệnh Thất Sát Hãm Mão/Dậu (4.2.13) flips on year stem Ất/Tân vs non-Ất/Tân and blocks on Thiên Hình without leaking mortality/prison claims', () => {
      const base = buildChart({ year: 1991, month: 3, day: 4, hour: 22 });
      const profile = makeProfile(1991, 3, 4, 22);
      const m = getPalace(base, 'Mệnh');
      const ts = m.majorStars.find((s) => s.name === 'Thất Sát')!;
      // Ensure explicit Hãm at Mão with year stem Tân
      m.branchIndex = 3;
      m.branchVi = 'Mão';
      ts.brightness = 'Hãm';
      base.temporal.pillars.lunarYearPillar.stemVi = 'Tân';

      renderReading(base, profile);
      const baseTaiDien = screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '';
      const tanNote = screen.getByTestId('self-focus-source-4.2.13').textContent ?? '';
      expect(tanNote).toMatch(/4\.2\.13/);
      expect(tanNote).toMatch(/tuổi can Tân/i);
      expect(tanNote).toMatch(/ứng hợp.*giảm bớt phần bất lợi/i);
      expect(tanNote).not.toMatch(/chết non|đoản mệnh|hình ngục|tù tội|đao thương/i);
      cleanup();

      // Flip ONLY lunarYearPillar.stemVi from Tân -> Giáp
      const giapVariant = structuredClone(base);
      giapVariant.temporal.pillars.lunarYearPillar.stemVi = 'Giáp';
      renderReading(giapVariant, profile);
      const giapNote = screen.getByTestId('self-focus-source-4.2.13').textContent ?? '';
      expect(giapNote).not.toBe(tanNote);
      expect(giapNote).not.toMatch(/tuổi can Tân/i);
      expect(giapNote).toMatch(/vất vả/i);
      expect(giapNote).not.toMatch(/chết non|đoản mệnh|hình ngục|tù tội|đao thương/i);
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDien);
      cleanup();

      // Add Thiên Hình -> 4.2.13 turns OFF cleanly
      const withHinh = structuredClone(base);
      getPalace(withHinh, 'Mệnh').minorStars.push({
        name: 'Thiên Hình',
        isMajor: false,
        elementVi: 'Hỏa',
        brightness: 'Đắc',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
      renderReading(withHinh, profile);
      expect(screen.queryByTestId('self-focus-source-4.2.13')).toBeNull();
    });

    it('3. Phúc Đức II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu/Mùi positive flip) switches to II.6.1.25 when branch or star changes and blocks on Tuần/Triệt', () => {
      const base = buildChart({ year: 1990, month: 11, day: 13, hour: 22 });
      const profile = makeProfile(1990, 11, 13, 22);

      renderReading(base, profile);
      const baseNghe = screen.getByTestId('continuous-chapter-nghe').textContent ?? '';
      const positiveNote = screen.getByTestId('self-focus-source-6.1.43').textContent ?? '';
      expect(positiveNote).toMatch(/6\.1\.43/);
      expect(positiveNote).toMatch(/Ngoại lệ thuận/i);
      expect(screen.queryByTestId('self-focus-source-6.1.25')).toBeNull();
      cleanup();

      // Mutate ONLY Phúc Đức branch from Sửu -> Tỵ (leaving Hóa Kỵ intact) -> 6.1.43 OFF, 6.1.25 ON!
      const nonSuuMui = structuredClone(base);
      const pd = getPalace(nonSuuMui, 'Phúc Đức');
      pd.branchIndex = 5;
      pd.branchVi = 'Tỵ';
      pd.minorStars = pd.minorStars.filter((s) => !['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp'].includes(s.name));
      pd.majorStars = pd.majorStars.filter((s) => s.name !== 'Cự Môn');
      renderReading(nonSuuMui, profile);
      expect(screen.queryByTestId('self-focus-source-6.1.43')).toBeNull();
      const generalKy = screen.getByTestId('self-focus-source-6.1.25').textContent ?? '';
      expect(generalKy).toMatch(/6\.1\.25/);
      expect(generalKy).not.toMatch(/giảm thọ|chết non/i);
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(baseNghe);
      cleanup();

      // Toggle Tuần Trung on Phúc Đức -> BOTH 6.1.43 and 6.1.25 turn OFF!
      const withTuan = structuredClone(base);
      getPalace(withTuan, 'Phúc Đức').tuanTrung = true;
      renderReading(withTuan, profile);
      expect(screen.queryByTestId('self-focus-source-6.1.43')).toBeNull();
      expect(screen.queryByTestId('self-focus-source-6.1.25')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-nghe').textContent ?? '').toBe(baseNghe);
    });
  });

  describe('Tài–Điền single-condition counterfactuals', () => {
    it('4. II.7.33 joint Tuần + Triệt on Điền Trạch activates ONLY when BOTH are present (strictly OFF for Tuần-only, Triệt-only, or neither)', () => {
      // Real synthetic WASM chart where Điền Trạch has BOTH tuanTrung && trietLo
      const base = buildChart({ year: 1994, month: 3, day: 4, hour: 18 });
      const profile = makeProfile(1994, 3, 4, 18);
      const dtBase = getPalace(base, 'Điền Trạch');
      expect(dtBase.tuanTrung).toBe(true);
      expect(dtBase.trietLo).toBe(true);

      renderReading(base, profile);
      const baseBanThan = screen.getByTestId('continuous-chapter-ban-than').textContent ?? '';
      const note733 = screen.getByTestId('wealth-source-7.33').textContent ?? '';
      expect(note733).toMatch(/7\.33/);
      expect(note733).toMatch(/Tuần.*Triệt/i);
      cleanup();

      for (const [tuan, triet] of [[true, false], [false, true], [false, false]] as const) {
        const variant = structuredClone(base);
        const dt = getPalace(variant, 'Điền Trạch');
        dt.tuanTrung = tuan;
        dt.trietLo = triet;
        renderReading(variant, profile);
        expect(screen.queryByTestId('wealth-source-7.33')).toBeNull();
        expect(screen.getByTestId('continuous-chapter-ban-than').textContent ?? '').toBe(baseBanThan);
        cleanup();
      }
    });

    it('5. II.7.22 (Lộc Tồn Điền Trạch) and II.12.24 (Thiên Mã Tài Bạch) turn OFF on ANY single blocker (Tuần, Triệt, Kình Dương, Hóa Kỵ)', () => {
      const base = buildChart({ year: 1988, month: 9, day: 4, hour: 18 });
      const profile = makeProfile(1988, 9, 4, 18);

      // Make Điền Trạch clean with Lộc Tồn & Tài Bạch clean with Thiên Mã
      const clean = structuredClone(base);
      const dt = getPalace(clean, 'Điền Trạch');
      const tb = getPalace(clean, 'Tài Bạch');
      dt.tuanTrung = false;
      dt.trietLo = false;
      tb.tuanTrung = false;
      tb.trietLo = false;
      dt.minorStars = [{ name: 'Lộc Tồn', isMajor: false, elementVi: 'Thổ', brightness: 'Miếu', sihuaTransform: null, altSiloSihua: null, isForked: false }];
      tb.minorStars = [{ name: 'Thiên Mã', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false }];
      dt.majorStars.forEach((s) => { s.sihuaTransform = null; });
      tb.majorStars.forEach((s) => { s.sihuaTransform = null; });

      renderReading(clean, profile);
      expect(screen.getByTestId('wealth-source-7.22')).toBeTruthy();
      expect(screen.getByTestId('wealth-source-12.24')).toBeTruthy();
      cleanup();

      const blockers: Array<(p: WebPalaceViewModel) => void> = [
        (p) => { p.tuanTrung = true; },
        (p) => { p.trietLo = true; },
        (p) => { p.minorStars.push({ name: 'Kình Dương', isMajor: false, elementVi: 'Kim', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
        (p) => { p.minorStars.push({ name: 'Hóa Kỵ', isMajor: false, elementVi: 'Thủy', brightness: 'Bình', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      ];

      for (const applyBlocker of blockers) {
        const vDt = structuredClone(clean);
        applyBlocker(getPalace(vDt, 'Điền Trạch'));
        renderReading(vDt, profile);
        expect(screen.queryByTestId('wealth-source-7.22')).toBeNull();
        expect(screen.getByTestId('wealth-source-12.24')).toBeTruthy();
        cleanup();

        const vTb = structuredClone(clean);
        applyBlocker(getPalace(vTb, 'Tài Bạch'));
        renderReading(vTb, profile);
        expect(screen.getByTestId('wealth-source-7.22')).toBeTruthy();
        expect(screen.queryByTestId('wealth-source-12.24')).toBeNull();
        cleanup();
      }
    });

    it('6. II.12.29 Đẩu Quân fires on clean Tài Bạch (blocks on Tuần/Triệt/Kình/Kỵ) while II.7.31 Đẩu Quân on Điền Trạch stays STRICTLY BLOCKED', () => {
      const base = buildChart({ year: 1988, month: 3, day: 4, hour: 6 });
      const profile = makeProfile(1988, 3, 4, 6);

      renderReading(base, profile);
      const baseBanThan = screen.getByTestId('continuous-chapter-ban-than').textContent ?? '';
      const dauQuanText = screen.getByTestId('wealth-source-12.29').textContent ?? '';
      expect(dauQuanText).toMatch(/12\.29/);
      expect(dauQuanText).toMatch(/Đẩu Quân/);
      cleanup();

      // Blocker on Tài Bạch turns 12.29 OFF
      const blocked = structuredClone(base);
      getPalace(blocked, 'Tài Bạch').trietLo = true;
      renderReading(blocked, profile);
      expect(screen.queryByTestId('wealth-source-12.29')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-ban-than').textContent ?? '').toBe(baseBanThan);
      cleanup();

      // Moving Đẩu Quân off Tài Bạch onto clean Điền Trạch turns 12.29 OFF and MUST NEVER trigger 7.31!
      const dtDauQuan = structuredClone(base);
      const tbMoved = getPalace(dtDauQuan, 'Tài Bạch');
      tbMoved.minorStars = tbMoved.minorStars.filter((s) => s.name !== 'Đẩu Quân');
      const dt = getPalace(dtDauQuan, 'Điền Trạch');
      dt.tuanTrung = false;
      dt.trietLo = false;
      dt.minorStars = [{ name: 'Đẩu Quân', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false }];
      dt.majorStars.forEach((s) => { s.sihuaTransform = null; });
      renderReading(dtDauQuan, profile);
      expect(screen.queryByTestId('wealth-source-12.29')).toBeNull();
      expect(screen.queryByTestId('wealth-source-7.31')).toBeNull();
      expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').not.toMatch(/Đẩu Quân/);
    });

    it('7. II.7.25 Hóa Kỵ Điền Trạch (positive polarity, blocked by Tuần/Triệt/Kình) vs II.12.23 Tài Bạch, plus Điền Trạch 7.10 vs 7.2/7.4 exact citations', () => {
      // Real synthetic WASM chart with Hóa Kỵ on clean Điền Trạch
      const base = buildChart({ year: 1988, month: 1, day: 22, hour: 22 });
      const profile = makeProfile(1988, 1, 22, 22);

      renderReading(base, profile);
      const kyDt = screen.getByTestId('wealth-source-7.25').textContent ?? '';
      expect(kyDt).toMatch(/7\.25/);
      expect(kyDt).toMatch(/giữ nhà đất bền vững/i);
      cleanup();

      // Toggle Tuần Trung or Kình Dương on Điền Trạch -> 7.25 turns OFF!
      const dtTuan = structuredClone(base);
      getPalace(dtTuan, 'Điền Trạch').tuanTrung = true;
      renderReading(dtTuan, profile);
      expect(screen.queryByTestId('wealth-source-7.25')).toBeNull();
      cleanup();

      const dtKinh = structuredClone(base);
      getPalace(dtKinh, 'Điền Trạch').minorStars.push({
        name: 'Kình Dương',
        isMajor: false,
        elementVi: 'Kim',
        brightness: 'Hãm',
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
      renderReading(dtKinh, profile);
      expect(screen.queryByTestId('wealth-source-7.25')).toBeNull();
      cleanup();

      // Điền Trạch Liêm–Tướng at Tý MUST cite 7.2 (NEVER 7.10); Vũ–Tướng at Dần MUST cite 7.4 (NEVER 7.10)
      const ltDien = structuredClone(base);
      const dt1 = getPalace(ltDien, 'Điền Trạch');
      dt1.tuanTrung = false;
      dt1.trietLo = false;
      dt1.voChinhDieu = false;
      dt1.branchIndex = 0;
      dt1.branchVi = 'Tý';
      dt1.minorStars = [];
      dt1.majorStars = [
        { name: 'Liêm Trinh', isMajor: true, elementVi: 'Hỏa', brightness: 'Vượng', sihuaTransform: null, altSiloBrightness: null, altSiloSihua: null, isForked: false },
        { name: 'Thiên Tướng', isMajor: true, elementVi: 'Thủy', brightness: 'Vượng', sihuaTransform: null, altSiloBrightness: null, altSiloSihua: null, isForked: false },
      ];
      renderReading(ltDien, profile);
      expect(screen.getByTestId('wealth-source-7.2').textContent ?? '').toMatch(/mục 7\.2/);
      expect(screen.queryByTestId('wealth-source-7.10')).toBeNull();
      cleanup();

      const vtDien = structuredClone(ltDien);
      const dt2 = getPalace(vtDien, 'Điền Trạch');
      dt2.branchIndex = 2;
      dt2.branchVi = 'Dần';
      dt2.majorStars[0]!.name = 'Vũ Khúc';
      renderReading(vtDien, profile);
      expect(screen.getByTestId('wealth-source-7.4').textContent ?? '').toMatch(/mục 7\.4/);
      expect(screen.queryByTestId('wealth-source-7.10')).toBeNull();
      cleanup();

      // Tài Bạch Thiên Tướng Đắc -> Hãm flip + Vô Chính Diệu turns off direct rule
      const tbBase = buildChart({ year: 1988, month: 9, day: 4, hour: 18 });
      const tbProfile = makeProfile(1988, 9, 4, 18);
      renderReading(tbBase, tbProfile);
      const tbDac = screen.getByTestId('wealth-source-12.11').textContent ?? '';
      expect(tbDac).toMatch(/12\.11/);
      expect(tbDac).toMatch(/Đắc/);
      expect(tbDac).not.toMatch(/chết non|đoản mệnh|chắc chắn giàu|Nên làm|Nên tránh/i);
      cleanup();

      const tbHam = structuredClone(tbBase);
      const tbP = getPalace(tbHam, 'Tài Bạch');
      tbP.branchIndex = 3;
      tbP.branchVi = 'Mão';
      tbP.majorStars[0]!.brightness = 'Hãm';
      renderReading(tbHam, tbProfile);
      const tbHamText = screen.getByTestId('wealth-source-12.11').textContent ?? '';
      expect(tbHamText).not.toBe(tbDac);
      expect(tbHamText).toMatch(/Mão/);
      expect(tbHamText).toMatch(/Hãm/);
      cleanup();

      const tbVcd = structuredClone(tbBase);
      const tbVp = getPalace(tbVcd, 'Tài Bạch');
      tbVp.borrowedMajorStars = structuredClone(tbVp.majorStars);
      tbVp.majorStars = [];
      tbVp.voChinhDieu = true;
      renderReading(tbVcd, tbProfile);
      expect(screen.queryByTestId('wealth-source-12.11')).toBeNull();
    });
  });
});

describe('Slice C Blind Counterfactual QA — Tật Ách (cultural-only) & Theo năm (Part III)', () => {
  const MEDICAL_DISEASE_BAN_RE =
    /ung thư|phẫu thuật|đau bụng|vô sinh|tự tử|tự sát|bệnh trĩ|sẹo mặt|bệnh da|bệnh mắt|bệnh gan|bệnh thận|tim mạch|chấn thương đầu|đao thương|uống thuốc|khám bác sĩ|triệu chứng|tử vong|chết non|đoản mệnh|hình ngục/i;

  it('1. Tật Ách stays cultural-only (supported: false, ZERO medical/disease/organ claims) even with Thiên Tướng, Thất Sát, Hóa Kỵ, Tuần/Triệt, or Vô Chính Diệu, and never perturbs Theo năm', () => {
    const base = buildChart({ year: 1988, month: 3, day: 22, hour: 22 });
    const profile = makeProfile(1988, 3, 22, 22);

    renderReading(base, profile);
    const baseAnnualText = screen.getByTestId('continuous-chapter-theo-nam').textContent ?? '';
    cleanup();

    const mutations: Array<(p: WebPalaceViewModel) => void> = [
      () => {},
      (p) => {
        p.voChinhDieu = false;
        p.majorStars = [{ name: 'Thiên Tướng', isMajor: true, elementVi: 'Thủy', brightness: 'Đắc', sihuaTransform: null, altSiloBrightness: null, altSiloSihua: null, isForked: false }];
        p.minorStars = [];
      },
      (p) => {
        p.voChinhDieu = false;
        p.majorStars = [{ name: 'Thất Sát', isMajor: true, elementVi: 'Kim', brightness: 'Hãm', sihuaTransform: null, altSiloBrightness: null, altSiloSihua: null, isForked: false }];
        p.minorStars = [{ name: 'Hóa Kỵ', isMajor: false, elementVi: 'Thủy', brightness: 'Bình', sihuaTransform: null, altSiloSihua: null, isForked: false }];
      },
      (p) => {
        p.tuanTrung = true;
        p.trietLo = true;
        p.borrowedMajorStars = structuredClone(p.majorStars);
        p.majorStars = [];
        p.voChinhDieu = true;
      },
    ];

    for (const mutate of mutations) {
      const variant = structuredClone(base);
      const tatAch = getPalace(variant, 'Tật Ách');
      mutate(tatAch);

      const healthChapter = buildContinuousReadingChapters(variant, profile).find((c) => c.id === 'suc-khoe')!;
      expect(healthChapter.supported).toBe(false);

      renderReading(variant, profile);
      const sectionText = screen.getByTestId('continuous-chapter-suc-khoe').textContent ?? '';
      const factsText = screen.getByTestId('health-cultural-facts').textContent ?? '';
      const abstentionText = screen.getByTestId('chapter-abstention-suc-khoe').textContent ?? '';

      expect(factsText).toMatch(/Cung Tật Ách nằm tại chi/i);
      expect(factsText).toMatch(/không phải nhận định về cơ quan hay thể trạng/i);
      expect(abstentionText).toMatch(/^Chưa có quy tắc nguồn đã rà cho Tật Ách/);
      expect(sectionText).not.toMatch(MEDICAL_DISEASE_BAN_RE);
      expect(sectionText).not.toMatch(/11\.2\.9|11\.2\.11|11\.2\.18/);
      expect(sectionText).not.toMatch(/\bNên làm\b|\bNên tránh\b/);
      expect(screen.getByTestId('continuous-chapter-theo-nam').textContent ?? '').toBe(baseAnnualText);
      cleanup();
    }
  });

  it('2. Theo năm III.3.2.11 (Thiên Tướng nhập hạn) flips Bright <-> Clear-Hãm, blocks on Sát tinh / Tuần / Triệt / Khôi+Hình / VCD, and keeps annual-scope-reading & Tật Ách byte-identical', () => {
    const base = buildChart({ year: 1992, month: 9, day: 14, hour: 10 });
    const profile = makeProfile(1992, 9, 14, 10);
    const tieuBranch = base.activeSheet.luuNienSummary!.tieuHanPalaceBranch;
    const daiBranch = base.activeSheet.luuNienSummary!.activeDaiHanPalaceBranch!;

    const prepareCleanAnnualPalace = (
      star: { name: string; brightness: string; branchIndex?: number; branchVi?: string },
    ): WebFullBundle => {
      const b = structuredClone(base);
      // Clear both active daiHan and tieuHan palaces so only our controlled tieuHan placement fires
      for (const br of new Set([tieuBranch, daiBranch])) {
        const pal = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === br)!;
        pal.tuanTrung = false;
        pal.trietLo = false;
        pal.voChinhDieu = false;
        pal.minorStars = [];
        pal.majorStars = [];
      }
      const tieu = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!;
      if (star.branchVi) tieu.branchVi = star.branchVi;
      tieu.majorStars = [
        {
          name: star.name,
          isMajor: true,
          elementVi: 'Thủy',
          brightness: star.brightness,
          sihuaTransform: null,
          altSiloBrightness: null,
          altSiloSihua: null,
          isForked: false,
        },
      ];
      return b;
    };

    const bright = prepareCleanAnnualPalace({ name: 'Thiên Tướng', brightness: 'Đắc', branchVi: 'Sửu' });
    renderReading(bright, profile);
    const baseScope = screen.getByTestId('annual-scope-reading').textContent ?? '';
    const baseHealth = screen.getByTestId('continuous-chapter-suc-khoe').textContent ?? '';
    expect(baseScope).not.toMatch(/mạnh hơn|chắc chắn|tốt|xấu/i);
    const brightText = screen.getByTestId('annual-focus-source-III.3.2.11').textContent ?? '';
    expect(brightText).toMatch(/3\.2\.11/);
    expect(brightText).toMatch(/3\.1/);
    expect(brightText).toMatch(/thuận nhịp/i);
    expect(brightText).not.toMatch(MEDICAL_DISEASE_BAN_RE);
    cleanup();

    // Flip ONLY to clear Hãm at Mão -> switches to "không đáng lo ngại" clear-Hãm reading
    const clearHam = prepareCleanAnnualPalace({ name: 'Thiên Tướng', brightness: 'Hãm', branchVi: 'Mão' });
    renderReading(clearHam, profile);
    const hamText = screen.getByTestId('annual-focus-source-III.3.2.11').textContent ?? '';
    expect(hamText).not.toBe(brightText);
    expect(hamText).toMatch(/Hãm/);
    expect(hamText).toMatch(/không đáng lo ngại/i);
    expect(hamText).not.toMatch(MEDICAL_DISEASE_BAN_RE);
    expect(screen.getByTestId('annual-scope-reading').textContent ?? '').toBe(baseScope);
    expect(screen.getByTestId('continuous-chapter-suc-khoe').textContent ?? '').toBe(baseHealth);
    cleanup();

    // Control: Thiên Khôi alone (without Thiên Hình) keeps III.3.2.11 ON; adding BOTH Thiên Khôi + Thiên Hình blocks it!
    const khoiOnly = structuredClone(bright);
    khoiOnly.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!.minorStars.push({
      name: 'Thiên Khôi', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false,
    });
    renderReading(khoiOnly, profile);
    expect(screen.getByTestId('annual-focus-source-III.3.2.11')).toBeTruthy();
    cleanup();

    const blockers: Array<(p: WebPalaceViewModel) => void> = [
      (p) => { p.tuanTrung = true; },
      (p) => { p.trietLo = true; },
      (p) => { p.minorStars.push({ name: 'Kình Dương', isMajor: false, elementVi: 'Kim', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Đà La', isMajor: false, elementVi: 'Kim', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Hỏa Tinh', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Địa Kiếp', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Hóa Kỵ', isMajor: false, elementVi: 'Thủy', brightness: 'Bình', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => {
        p.minorStars.push(
          { name: 'Thiên Khôi', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false },
          { name: 'Thiên Hình', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false },
        );
      },
      (p) => {
        p.borrowedMajorStars = structuredClone(p.majorStars);
        p.majorStars = [];
        p.voChinhDieu = true;
      },
    ];

    for (const applyBlocker of blockers) {
      const blocked = structuredClone(bright);
      applyBlocker(blocked.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!);
      renderReading(blocked, profile);
      expect(screen.queryByTestId('annual-focus-source-III.3.2.11')).toBeNull();
      expect(screen.getByTestId('annual-scope-reading').textContent ?? '').toBe(baseScope);
      expect(screen.getByTestId('continuous-chapter-suc-khoe').textContent ?? '').toBe(baseHealth);
      cleanup();
    }
  });

  it('3. Theo năm III.3.2.13 (Thất Sát nhập hạn) fires ONLY when bright & clear; Hãm Thất Sát and Song Hao / Thiên Hình / Sát tinh / Tuần-Triệt are STRICTLY BLOCKED', () => {
    const base = buildChart({ year: 1992, month: 9, day: 14, hour: 10 });
    const profile = makeProfile(1992, 9, 14, 10);
    const tieuBranch = base.activeSheet.luuNienSummary!.tieuHanPalaceBranch;
    const daiBranch = base.activeSheet.luuNienSummary!.activeDaiHanPalaceBranch!;

    const makeSat = (brightness: string, branchVi: string): WebFullBundle => {
      const b = structuredClone(base);
      for (const br of new Set([tieuBranch, daiBranch])) {
        const pal = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === br)!;
        pal.tuanTrung = false;
        pal.trietLo = false;
        pal.voChinhDieu = false;
        pal.minorStars = [];
        pal.majorStars = [];
      }
      const tieu = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!;
      tieu.branchVi = branchVi;
      tieu.majorStars = [
        { name: 'Thất Sát', isMajor: true, elementVi: 'Kim', brightness, sihuaTransform: null, altSiloBrightness: null, altSiloSihua: null, isForked: false },
      ];
      return b;
    };

    const bright = makeSat('Miếu', 'Dần');
    renderReading(bright, profile);
    const baseScope = screen.getByTestId('annual-scope-reading').textContent ?? '';
    const satText = screen.getByTestId('annual-focus-source-III.3.2.13').textContent ?? '';
    expect(satText).toMatch(/3\.2\.13/);
    expect(satText).toMatch(/Dần\/Thân/);
    expect(satText).not.toMatch(MEDICAL_DISEASE_BAN_RE);
    cleanup();

    // Hãm Thất Sát MUST stay strictly blocked (zero rendering)
    for (const branchVi of ['Mão', 'Dậu', 'Thìn', 'Tuất']) {
      const ham = makeSat('Hãm', branchVi);
      renderReading(ham, profile);
      expect(screen.queryByTestId('annual-focus-source-III.3.2.13')).toBeNull();
      expect(screen.getByTestId('annual-scope-reading').textContent ?? '').toBe(baseScope);
      cleanup();
    }

    // Extra blockers for III.3.2.13: Đại Hao, Tiểu Hao, Thiên Hình, Hóa Kỵ, Tuần Trung, Triệt Lộ, VCD
    const satBlockers: Array<(p: WebPalaceViewModel) => void> = [
      (p) => { p.minorStars.push({ name: 'Đại Hao', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Tiểu Hao', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Thiên Hình', isMajor: false, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.minorStars.push({ name: 'Hóa Kỵ', isMajor: false, elementVi: 'Thủy', brightness: 'Bình', sihuaTransform: null, altSiloSihua: null, isForked: false }); },
      (p) => { p.tuanTrung = true; },
      (p) => { p.trietLo = true; },
      (p) => {
        p.borrowedMajorStars = structuredClone(p.majorStars);
        p.majorStars = [];
        p.voChinhDieu = true;
      },
    ];
    for (const applyBlocker of satBlockers) {
      const blocked = structuredClone(bright);
      applyBlocker(blocked.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!);
      renderReading(blocked, profile);
      expect(screen.queryByTestId('annual-focus-source-III.3.2.13')).toBeNull();
      expect(screen.getByTestId('annual-scope-reading').textContent ?? '').toBe(baseScope);
      cleanup();
    }
  });

  it('4. Missing III.3.2.16–18 are NEVER cited or wired, and non-nam-phai silos return empty Part III notes', () => {
    const base = buildChart({ year: 1988, month: 7, day: 22, hour: 6 });
    const profile = makeProfile(1988, 7, 22, 6);
    const tieuBranch = base.activeSheet.luuNienSummary!.tieuHanPalaceBranch;
    const tieu = base.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuBranch)!;
    tieu.minorStars.push(
      { name: 'Đà La', isMajor: false, elementVi: 'Kim', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false },
      { name: 'Hỏa Tinh', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false },
      { name: 'Linh Tinh', isMajor: false, elementVi: 'Hỏa', brightness: 'Hãm', sihuaTransform: null, altSiloSihua: null, isForked: false },
    );

    renderReading(base, profile);
    const annualSection = screen.getByTestId('continuous-chapter-theo-nam').textContent ?? '';
    expect(annualSection).not.toMatch(/3\.2\.16|3\.2\.17|3\.2\.18/);
    expect(screen.queryByTestId('annual-focus-source-III.3.2.16')).toBeNull();
    expect(screen.queryByTestId('annual-focus-source-III.3.2.17')).toBeNull();
    expect(screen.queryByTestId('annual-focus-source-III.3.2.18')).toBeNull();

    // Non-nam-phai silos must abstain on Part III Tân Biên notes
    const nonNamPhai = structuredClone(base);
    nonNamPhai.activeSheet.silo = 'toan-thu';
    expect(annualFocusReadings(nonNamPhai)).toEqual([]);
  });
});
