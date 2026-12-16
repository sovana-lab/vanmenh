/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildTanBienBirthContext, lookupTanBienNapAm } from '../../../shared/tanBienExpandedRules';
import { HopBanModal } from '../src/components/HopBanModal';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { careerRelationshipSourceReadings } from '../src/components/plain-reading/careerRelationshipSourceReadings';
import { selfFocusReadings } from '../src/components/plain-reading/selfFocusReadings';
import { wealthSourceReadings } from '../src/components/plain-reading/wealthSourceReadings';
import { createBlankBirthProfile, DEMO_PRESETS } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;
let buildReadingEvidencePacket: any;
let retrieveVerifiedSupportingExcerptsSync: any;

beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const evidenceModule = new URL('../../../api/_lib/readingEvidenceBuilder.ts', import.meta.url).pathname;
  const retrieverModule = new URL('../../../api/_lib/readingSourceRetriever.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  ({ buildReadingEvidencePacket } = await import(/* @vite-ignore */ evidenceModule));
  ({ retrieveVerifiedSupportingExcerptsSync } = await import(/* @vite-ignore */ retrieverModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

const PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourOrigin: 'entered' as const,
};

const UNKNOWN_PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: false,
  hourCertaintyMode: 'UNKNOWN' as const,
};

const BRANCH_TO_IDX: Readonly<Record<string, number>> = {
  Tý: 0, Sửu: 1, Dần: 2, Mão: 3, Thìn: 4, Tỵ: 5,
  Ngọ: 6, Mùi: 7, Thân: 8, Dậu: 9, Tuất: 10, Hợi: 11,
};

const FORBIDDEN_PROSE_RE =
  /ung thư|phẫu thuật|vô sinh|tự tử|tự sát|tử vong|mạng vong|tang tóc|chết non|đoản mệnh|hình ngục|tai nạn|tai họa|bệnh lý|bệnh tai|tù tội|ốm đau|phá sản|(?<!không\s+dự\s+báo\s+)chắc chắn|suốt đời|tử biệt|bỏ nhau|3\.2\.16|3\.2\.17|3\.2\.18|II\.11|11\.2\.|III\.4\.2|7\.31/i;

function cast(
  year: number,
  month: number,
  day: number,
  hour: number,
  gender: 'male' | 'female' = 'male',
  unknown = false,
): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `wave2b-${year}-${month}-${day}-${hour}-${gender}-${unknown}`,
      fullName: '',
      gender,
      year,
      month,
      day,
      hour,
      minute: 0,
      birthLocation: 'Hà Nội',
      currentLocation: '',
      calendarMode: 'VN_UTC7' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      timeMode: 'civil' as const,
      activeSilo: 'nam-phai' as const,
      targetYear: 2026,
      hourCertaintyMode: unknown ? ('UNKNOWN' as const) : ('EXACT_TIME' as const),
      birthTimeWindow: 'SANG' as const,
      hospitalVerifiedHour: !unknown,
      lockedShichenBranch: null,
      careerCategory: 'general' as const,
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: unknown ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

let cachedBase: WebFullBundle | null = null;
function cleanBase(): WebFullBundle {
  if (!cachedBase) cachedBase = cast(1992, 7, 18, 9, 'male', false);
  const b = structuredClone(cachedBase);
  for (const p of b.activeSheet.palacesByBranch) {
    p.tuanTrung = false;
    p.trietLo = false;
    p.majorStars = [];
    p.minorStars = [];
    p.borrowedMajorStars = [];
    p.voChinhDieu = true;
    p.tamKhongTypes = [];
    p.luuDongTinh = [];
    p.trangSinhLabel = 'Mộc Dục';
  }
  return b;
}

function star(
  name: string,
  isMajor: boolean,
  brightness: string | null = 'Miếu',
  sihuaTransform: WebStarViewModel['sihuaTransform'] = null,
): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Thổ',
    brightness,
    sihuaTransform,
    altSiloBrightness: null,
    altSiloSihua: null,
    isForked: false,
  };
}

function movePalace(bundle: WebFullBundle, palaceName: string, branchVi: string): WebPalaceViewModel {
  const target = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName)!;
  const newIdx = BRANCH_TO_IDX[branchVi]!;
  if (target.branchIndex !== newIdx) {
    const occ = bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === newIdx)!;
    occ.branchIndex = target.branchIndex;
    occ.branchVi = target.branchVi;
    target.branchIndex = newIdx;
    target.branchVi = branchVi;
  }
  return target;
}

function byBranch(bundle: WebFullBundle, branchVi: string): WebPalaceViewModel {
  return bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === BRANCH_TO_IDX[branchVi])!;
}

function show(bundle: WebFullBundle, unknown = false) {
  return render(
    createElement(PlainReadingView, {
      profile: unknown ? UNKNOWN_PROFILE : PROFILE,
      bundle,
      isInvariantBundle: unknown,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

describe('Wave 2B: II.16.1 + II.22 (30/30 Nạp Âm) + 14 Medium II.19 + 41 Medium Chapter Rules + Micro-Polish', () => {
  describe('1) II.16.1 (Mùa sinh) & II.22 (30/30 Nạp Âm Bản Mệnh Ngũ Hành) — Known-Hour & Unknown-Hour Day-Only', () => {
    it('resolves all 30/30 Nạp Âm across 60 real WASM years (1960–2019) and verifies 4-season II.16.1 matrix', () => {
      const seenNapAm = new Set<string>();
      for (let y = 1960; y < 2020; y++) {
        const b = cast(y, 7, 15, 12, 'male', true);
        const entry = lookupTanBienNapAm(b.activeSheet.napAmVi);
        expect(entry, `year ${y} napAmVi="${b.activeSheet.napAmVi}"`).toBeDefined();
        seenNapAm.add(entry!.canonicalVi);
      }
      expect(seenNapAm.size).toBe(30);

      // All 4 seasons Vượng / Tướng / Bình-Nghịch + leap-month caveat + non-nam-phai abstention
      expect(buildTanBienBirthContext({ napAmVi: 'Đại Lâm Mộc', lunarMonth: 2 })!.seasonNote!.seasonStatus).toBe('vuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Sơn Đầu Hỏa', lunarMonth: 2 })!.seasonNote!.seasonStatus).toBe('tuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Hải Trung Kim', lunarMonth: 2 })!.seasonNote!.seasonStatus).toBe('khac_mua');
      expect(buildTanBienBirthContext({ napAmVi: 'Lư Trung Hỏa', lunarMonth: 5 })!.seasonNote!.seasonStatus).toBe('vuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Lộ Bàng Thổ', lunarMonth: 5 })!.seasonNote!.seasonStatus).toBe('tuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Kiếm Phong Kim', lunarMonth: 8 })!.seasonNote!.seasonStatus).toBe('vuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Giản Hạ Thủy', lunarMonth: 8 })!.seasonNote!.seasonStatus).toBe('tuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Đại Hải Thủy', lunarMonth: 11 })!.seasonNote!.seasonStatus).toBe('vuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Tùng Bách Mộc', lunarMonth: 11 })!.seasonNote!.seasonStatus).toBe('tuong');
      expect(buildTanBienBirthContext({ napAmVi: 'Hải Trung Kim', lunarMonth: 6, isLeapMonth: true })!.seasonNote!.summaryVi).toContain('nhuận');
      expect(buildTanBienBirthContext({ napAmVi: 'Hải Trung Kim', lunarMonth: 2, silo: 'toan-thu' })).toBeNull();
    });

    it('renders II.16.1 & II.22 cleanly in BOTH Unknown-Hour DateReading (zero school mixing with ZBZQ) and Known-Hour Bản thân', () => {
      // Unknown-hour Day-Only (1984-07-15 Giáp Tý = Hải Trung Kim)
      const unk = cast(1984, 7, 15, 12, 'male', true);
      show(unk, true);
      const baziCard = screen.getByTestId('date-only-bazi-observations');
      const tbCard = screen.getByTestId('date-only-tan-bien-context');
      expect(baziCard.textContent ?? '').not.toMatch(/Tân\s+Biên|Tử\s+Vi/i);
      expect(tbCard.textContent ?? '').toContain('Tử Vi Đẩu Số Tân Biên');
      expect(within(tbCard).getByTestId('date-only-tb-II.16.1').textContent ?? '').toMatch(/mùa/i);
      expect(within(tbCard).getByTestId('date-only-tb-II.22').textContent ?? '').toContain('Hải Trung Kim');
      expect(within(tbCard).getByTestId('date-only-tb-II.22').textContent ?? '').toContain('Vàng dưới biển');
      expect(tbCard.textContent ?? '').not.toMatch(FORBIDDEN_PROSE_RE);
      cleanup();

      // Known-hour Bản thân (1993-09-15 Quý Dậu = Kiếm Phong Kim, tháng 8 ÂL = Thu -> Mệnh Vượng)
      const known = cast(1993, 9, 15, 10, 'female', false);
      show(known, false);
      const banThan = screen.getByTestId('continuous-chapter-ban-than');
      const ctx = within(banThan).getByTestId('ban-than-tan-bien-birth-context');
      expect(within(ctx).getByTestId('self-focus-source-16.1').textContent ?? '').toMatch(/Mệnh Vượng|Thuận mùa sinh/i);
      expect(within(ctx).getByTestId('self-focus-source-22').textContent ?? '').toContain('Kiếm Phong Kim');
      cleanup();

      // Retriever has both curated excerpts
      const ex = retrieveVerifiedSupportingExcerptsSync({
        topic: 'ban-than',
        hourKnown: true,
        sourceIds: ['TB-II.16.1', 'TB-II.22'],
        maxExcerpts: 4,
      });
      expect(ex.map((e: { sourceId: string }) => e.sourceId)).toEqual(['TB-II.16.1', 'TB-II.22']);
    });
  });

  describe('2) All 14 Medium II.19 Phân cục Patterns (Web + DOM + Server Parity + Counterfactual Blockers + Zero `.;`)', () => {
    const cases: Array<{
      section: string;
      palace: 'Mệnh' | 'Thân';
      setup: (b: WebFullBundle) => void;
      block: (b: WebFullBundle) => void;
    }> = [
      {
        section: '19.1.2', palace: 'Thân',
        setup: (b) => {
          const than = b.activeSheet.palacesByBranch.find((p) => p.isThan)!;
          movePalace(b, than.palaceName, 'Tý');
          byBranch(b, 'Thìn').majorStars = [star('Thiên Phủ', true, 'Miếu')];
          byBranch(b, 'Thìn').voChinhDieu = false;
          byBranch(b, 'Thân').majorStars = [star('Thiên Tướng', true, 'Đắc')];
          byBranch(b, 'Thân').voChinhDieu = false;
        },
        block: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isThan)!.tuanTrung = true; },
      },
      {
        section: '19.2.3', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Sửu');
          m.majorStars = [star('Tử Vi', true, 'Đắc')]; m.voChinhDieu = false;
          byBranch(b, 'Tỵ').minorStars = [star('Tả Phụ', false, null)];
          byBranch(b, 'Dậu').minorStars = [star('Hữu Bật', false, null)];
        },
        block: (b) => { byBranch(b, 'Tỵ').minorStars = []; },
      },
      {
        section: '19.2.6', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Mão');
          m.majorStars = [star('Vũ Khúc', true, 'Đắc'), star('Thất Sát', true, 'Hãm')]; m.voChinhDieu = false;
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Mão').trietLo = true; },
      },
      {
        section: '19.2.17', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Thìn');
          m.majorStars = [star('Thiên Tướng', true, 'Vượng')]; m.voChinhDieu = false;
          byBranch(b, 'Mão').minorStars = [star('Lộc Tồn', false, null)];
          byBranch(b, 'Tỵ').minorStars = [star('Thiên Mã', false, null)];
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Thìn').minorStars.push(star('Thiên Hình', false, null)); },
      },
      {
        section: '19.2.19', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Ngọ');
          m.minorStars = [star('Kình Dương', false, 'Hãm')];
          byBranch(b, 'Dần').minorStars = [star('Thiên Mã', false, null), star('Thiên Hình', false, null)];
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Ngọ').tuanTrung = true; },
      },
      {
        section: '19.2.20', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Sửu');
          m.minorStars = [star('Kình Dương', false, 'Đắc')];
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Sửu').minorStars.push(star('Hóa Kỵ', false, null, 'Hóa Kỵ')); },
      },
      {
        section: '19.2.21', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Sửu');
          m.minorStars = [star('Thiên Khôi', false, null)];
          byBranch(b, 'Mùi').minorStars = [star('Thiên Việt', false, null)];
        },
        block: (b) => { byBranch(b, 'Mùi').minorStars = []; },
      },
      {
        section: '19.2.22', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Tỵ');
          m.minorStars = [star('Văn Xương', false, null)];
          byBranch(b, 'Dậu').minorStars = [star('Văn Khúc', false, null)];
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Tỵ').minorStars.push(star('Văn Khúc', false, null)); },
      },
      {
        section: '19.2.24', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Dần');
          m.trangSinhLabel = 'Tràng Sinh';
          m.majorStars = [star('Thiên Cơ', true, 'Đắc', 'Hóa Quyền')]; m.voChinhDieu = false;
          m.minorStars = [star('Lộc Tồn', false, null)];
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Dần').trangSinhLabel = 'Mộc Dục'; },
      },
      {
        section: '19.2.25', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Tý');
          m.minorStars = [star('Hóa Khoa', false, null, 'Hóa Khoa')];
          byBranch(b, 'Sửu').minorStars = [star('Lộc Tồn', false, null)];
        },
        block: (b) => { byBranch(b, 'Sửu').tuanTrung = true; },
      },
      {
        section: '19.2.27', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Dần');
          m.minorStars = [star('Lộc Tồn', false, null)];
          byBranch(b, 'Sửu').majorStars = [star('Vũ Khúc', true, 'Miếu')]; byBranch(b, 'Sửu').voChinhDieu = false;
          byBranch(b, 'Mão').majorStars = [star('Thiên Tướng', true, 'Hãm')]; byBranch(b, 'Mão').voChinhDieu = false;
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Dần').tuanTrung = true; },
      },
      {
        section: '19.3.1', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Dần');
          m.majorStars = [star('Liêm Trinh', true, 'Vượng')]; m.voChinhDieu = false;
          m.tuanTrung = true;
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Dần').tuanTrung = false; },
      },
      {
        section: '19.3.6', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Hợi');
          m.minorStars = [star('Lộc Tồn', false, null), star('Địa Không', false, null), star('Địa Kiếp', false, null)];
        },
        block: (b) => {
          const m = movePalace(b, 'Mệnh', 'Hợi');
          m.minorStars = m.minorStars.filter((s) => s.name !== 'Địa Kiếp');
        },
      },
      {
        section: '19.3.8', palace: 'Mệnh',
        setup: (b) => {
          const m = movePalace(b, 'Mệnh', 'Dần');
          m.minorStars = [star('Thiên Mã', false, null)];
          m.trietLo = true;
        },
        block: (b) => { movePalace(b, 'Mệnh', 'Dần').trietLo = false; },
      },
    ];

    it.each(cases)('II.$section matches Web + DOM + Server 1-to-1, blocks cleanly, and has zero `.;` glitch', ({ section, palace, setup, block }) => {
      const b = cleanBase();
      setup(b);
      const hit = selfFocusReadings(b).find((n) => n.section === section && n.palace === palace);
      expect(hit, `Web II.${section}`).toBeDefined();
      expect(`${hit!.placementVi} ${hit!.meaning} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
      expect(hit!.placementVi).not.toContain('.;');
      expect(hit!.placementVi).not.toContain('..');

      const pkt = buildReadingEvidencePacket(b, 'ban-than');
      expect(pkt.matchedRules.some((r: { section: string; palace: string }) => r.section === `II.${section}` && r.palace === palace)).toBe(true);

      show(b);
      expect(within(screen.getByTestId('continuous-chapter-ban-than')).getByTestId(`self-focus-source-${section}`)).toBeTruthy();
      cleanup();

      const blocked = structuredClone(b);
      block(blocked);
      expect(selfFocusReadings(blocked).some((n) => n.section === section)).toBe(false);
      expect(buildReadingEvidencePacket(blocked, 'ban-than').matchedRules.some((r: { section: string }) => r.section === `II.${section}`)).toBe(false);
    });
  });

  describe('3) Wave 2B Medium Rules across Mệnh, Phúc Đức, Điền Trạch, Tài Bạch, Quan Lộc (Web↔Server Parity & Safety)', () => {
    it('covers Mệnh 4.2.15 & 4.2.23 (strictly excluding Hóa Kỵ) + Phúc Đức 13 new rules', () => {
      // Mệnh 4.2.15 & 4.2.23
      const bm = cleanBase();
      const m = movePalace(bm, 'Mệnh', 'Thìn');
      m.minorStars = [star('Văn Xương', false, null), star('Hóa Lộc', false, null, 'Hóa Lộc')];
      expect(selfFocusReadings(bm).some((n) => n.section === '4.2.15')).toBe(true);
      expect(selfFocusReadings(bm).some((n) => n.section === '4.2.23')).toBe(true);
      const pktM = buildReadingEvidencePacket(bm, 'ban-than');
      expect(pktM.matchedRules.some((r: { section: string }) => r.section === 'II.4.2.15')).toBe(true);
      expect(pktM.matchedRules.some((r: { section: string }) => r.section === 'II.4.2.23')).toBe(true);

      // Hóa Kỵ alone NEVER triggers 4.2.23
      const bKy = cleanBase();
      movePalace(bKy, 'Mệnh', 'Thìn').minorStars = [star('Hóa Kỵ', false, null, 'Hóa Kỵ')];
      expect(selfFocusReadings(bKy).some((n) => n.section === '4.2.23')).toBe(false);

      // Phúc Đức 13 new rules (major completions + auxiliaries)
      const pdChecks: Array<{ sec: string; branch: string; majors: WebStarViewModel[]; minors?: WebStarViewModel[] }> = [
        { sec: '6.1.2', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng')] },
        { sec: '6.1.2', branch: 'Thìn', majors: [star('Liêm Trinh', true, 'Đắc'), star('Thiên Phủ', true, 'Miếu')] },
        { sec: '6.1.2', branch: 'Mão', majors: [star('Liêm Trinh', true, 'Hãm'), star('Phá Quân', true, 'Hãm')] },
        { sec: '6.1.4', branch: 'Thìn', majors: [star('Vũ Khúc', true, 'Miếu')] },
        { sec: '6.1.4', branch: 'Tỵ', majors: [star('Vũ Khúc', true, 'Hãm'), star('Phá Quân', true, 'Hãm')] },
        { sec: '6.1.5', branch: 'Ngọ', majors: [star('Thái Dương', true, 'Miếu')] },
        { sec: '6.1.6', branch: 'Tỵ', majors: [star('Thiên Cơ', true, 'Vượng')] },
        { sec: '6.1.9', branch: 'Thìn', majors: [star('Tham Lang', true, 'Vượng')] },
        { sec: '6.1.10', branch: 'Hợi', majors: [star('Cự Môn', true, 'Vượng')] },
        { sec: '6.1.14', branch: 'Tý', majors: [star('Phá Quân', true, 'Miếu')] },
        { sec: '6.1.21', branch: 'Dần', majors: [], minors: [star('Lộc Tồn', false, null)] },
        { sec: '6.1.23', branch: 'Dần', majors: [], minors: [star('Hóa Quyền', false, null, 'Hóa Quyền')] },
        { sec: '6.1.24', branch: 'Dần', majors: [], minors: [star('Hóa Khoa', false, null, 'Hóa Khoa')] },
        { sec: '6.1.29', branch: 'Dần', majors: [], minors: [star('Thiên Mã', false, null)] },
        { sec: '6.1.34', branch: 'Dần', majors: [], minors: [star('Ân Quang', false, null)] },
        { sec: '6.1.35', branch: 'Dần', majors: [], minors: [star('Thiên Phúc', false, null)] },
      ];
      for (const tc of pdChecks) {
        const b = cleanBase();
        const pd = movePalace(b, 'Phúc Đức', tc.branch);
        pd.majorStars = tc.majors;
        pd.voChinhDieu = tc.majors.length === 0;
        pd.minorStars = tc.minors ?? [];
        const wHit = selfFocusReadings(b).find((n) => n.palace === 'Phúc Đức' && n.section === tc.sec);
        expect(wHit, `Web Phúc Đức ${tc.sec} ${tc.branch}`).toBeDefined();
        expect(`${wHit!.meaning} ${wHit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
        const sPkt = buildReadingEvidencePacket(b, 'ban-than');
        expect(sPkt.matchedRules.some((r: { palace: string; section: string }) => r.palace === 'Phúc Đức' && r.section === `II.${tc.sec}`)).toBe(true);
      }
    });

    it('covers Điền Trạch 9 new rules (blocking 7.7 Dần/Thân errata & 7.31) + Tài Bạch 9 new rules', () => {
      const wealthChecks: Array<{ palace: 'Điền Trạch' | 'Tài Bạch'; sec: string; branch: string; majors: WebStarViewModel[]; minors?: WebStarViewModel[] }> = [
        { palace: 'Điền Trạch', sec: '7.2', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng')] },
        { palace: 'Điền Trạch', sec: '7.2', branch: 'Thìn', majors: [star('Liêm Trinh', true, 'Đắc'), star('Thiên Phủ', true, 'Miếu')] },
        { palace: 'Điền Trạch', sec: '7.2', branch: 'Mão', majors: [star('Liêm Trinh', true, 'Hãm'), star('Phá Quân', true, 'Hãm')] },
        { palace: 'Điền Trạch', sec: '7.6', branch: 'Tỵ', majors: [star('Thiên Cơ', true, 'Vượng')] },
        { palace: 'Điền Trạch', sec: '7.7', branch: 'Sửu', majors: [star('Thiên Phủ', true, 'Đắc')] },
        { palace: 'Điền Trạch', sec: '7.8', branch: 'Thìn', majors: [star('Tham Lang', true, 'Vượng')] },
        { palace: 'Điền Trạch', sec: '7.9', branch: 'Hợi', majors: [star('Cự Môn', true, 'Vượng')] },
        { palace: 'Điền Trạch', sec: '7.14', branch: 'Tý', majors: [star('Phá Quân', true, 'Miếu')] },
        { palace: 'Điền Trạch', sec: '7.23', branch: 'Tý', majors: [], minors: [star('Hóa Lộc', false, null, 'Hóa Lộc')] },
        { palace: 'Điền Trạch', sec: '7.24', branch: 'Tý', majors: [], minors: [star('Hóa Quyền', false, null, 'Hóa Quyền')] },
        { palace: 'Điền Trạch', sec: '7.30', branch: 'Tý', majors: [], minors: [star('Thiên Quý', false, null)] },
        { palace: 'Tài Bạch', sec: '12.9', branch: 'Thìn', majors: [star('Tham Lang', true, 'Vượng')] },
        { palace: 'Tài Bạch', sec: '12.10', branch: 'Tý', majors: [star('Cự Môn', true, 'Vượng')] },
        { palace: 'Tài Bạch', sec: '12.19', branch: 'Tý', majors: [], minors: [star('Thiên Khôi', false, null)] },
        { palace: 'Tài Bạch', sec: '12.22', branch: 'Tý', majors: [], minors: [star('Hóa Khoa', false, null, 'Hóa Khoa')] },
        { palace: 'Tài Bạch', sec: '12.25', branch: 'Tý', majors: [], minors: [star('Cô Thần', false, null)] },
        { palace: 'Tài Bạch', sec: '12.28', branch: 'Tý', majors: [], minors: [star('Ân Quang', false, null)] },
        { palace: 'Tài Bạch', sec: '12.41', branch: 'Tý', majors: [], minors: [star('Hóa Lộc', false, null, 'Hóa Lộc'), star('Đại Hao', false, null)] },
        { palace: 'Tài Bạch', sec: '12.43', branch: 'Hợi', majors: [], minors: [star('Lộc Tồn', false, null), star('Địa Không', false, null)] },
        { palace: 'Tài Bạch', sec: '12.49', branch: 'Dần', majors: [], minors: [star('Thái Tuế', false, null), star('Lộc Tồn', false, null)] },
      ];
      for (const tc of wealthChecks) {
        const b = cleanBase();
        const p = movePalace(b, tc.palace, tc.branch);
        p.majorStars = tc.majors;
        p.voChinhDieu = tc.majors.length === 0;
        p.minorStars = tc.minors ?? [];
        const hit = wealthSourceReadings(b).find((w) => w.palace === tc.palace && w.section === tc.sec);
        expect(hit, `Web ${tc.palace} ${tc.sec}`).toBeDefined();
        expect(`${hit!.reading} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
        const sPkt = buildReadingEvidencePacket(b, 'tai-dien');
        expect(sPkt.matchedRules.some((r: { palace: string; section: string }) => r.palace === tc.palace && r.section === `II.${tc.sec}`)).toBe(true);
      }

      // Guard: II.7.7 solo at Dần (L9315 errata) & II.7.31 Đẩu Quân strictly blocked
      const bGuard = cleanBase();
      const dt = movePalace(bGuard, 'Điền Trạch', 'Dần');
      dt.majorStars = [star('Thiên Phủ', true, 'Miếu')];
      dt.voChinhDieu = false;
      dt.minorStars = [star('Đẩu Quân', false, null)];
      expect(wealthSourceReadings(bGuard).some((w) => w.section === '7.7' || w.section === '7.31')).toBe(false);
    });

    it('covers all 8 new Quan Lộc combo rules (8.17, 8.20, 8.30, 8.33, 8.34, 8.38, 8.40, 8.41) with Web↔Server parity', () => {
      const qlCases: Array<{ sec: string; setup: (b: WebFullBundle) => void; block: (b: WebFullBundle) => void }> = [
        {
          sec: '8.17',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Thìn');
            q.minorStars = [star('Tả Phụ', false, null)];
            byBranch(b, 'Tuất').minorStars = [star('Hữu Bật', false, null)];
          },
          block: (b) => { byBranch(b, 'Tuất').minorStars = []; },
        },
        {
          sec: '8.20',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Tý');
            q.minorStars = [star('Hóa Khoa', false, null, 'Hóa Khoa')];
            byBranch(b, 'Thìn').minorStars = [star('Hóa Quyền', false, null, 'Hóa Quyền')];
            byBranch(b, 'Thân').minorStars = [star('Hóa Lộc', false, null, 'Hóa Lộc')];
          },
          block: (b) => { movePalace(b, 'Quan Lộc', 'Tý').tuanTrung = true; },
        },
        {
          sec: '8.30',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Dần');
            q.minorStars = [star('Thiên Mã', false, null)];
            byBranch(b, 'Thân').minorStars = [star('Lộc Tồn', false, null)];
          },
          block: (b) => { movePalace(b, 'Quan Lộc', 'Dần').minorStars.push(star('Địa Không', false, null)); },
        },
        {
          sec: '8.33',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Thìn');
            q.minorStars = [star('Kình Dương', false, 'Đắc')];
            byBranch(b, 'Thân').minorStars = [star('Thiên Mã', false, null)];
          },
          block: (b) => { byBranch(b, 'Thân').minorStars = []; },
        },
        {
          sec: '8.34',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Dần');
            q.minorStars = [star('Thái Tuế', false, null), star('Văn Xương', false, null)];
            byBranch(b, 'Ngọ').minorStars = [star('Văn Khúc', false, null)];
          },
          block: (b) => { byBranch(b, 'Ngọ').minorStars = []; },
        },
        {
          sec: '8.38',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Dần');
            q.minorStars = [star('Tướng Quân', false, null)];
            byBranch(b, 'Thân').minorStars = [star('Phục Binh', false, null)];
            byBranch(b, 'Ngọ').minorStars = [star('Quốc Ấn', false, null)];
            byBranch(b, 'Tuất').minorStars = [star('Thiên Hình', false, null)];
          },
          block: (b) => { byBranch(b, 'Tuất').minorStars = []; },
        },
        {
          sec: '8.40',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Dần');
            q.minorStars = [star('Thiên Riêu', false, null), star('Thiên Y', false, null)];
            byBranch(b, 'Ngọ').minorStars = [star('Thiên Hình', false, null)];
          },
          block: (b) => { byBranch(b, 'Ngọ').minorStars = []; },
        },
        {
          sec: '8.41',
          setup: (b) => {
            const q = movePalace(b, 'Quan Lộc', 'Dần');
            q.minorStars = [star('Thiên Mã', false, null), star('Hỏa Tinh', false, null)];
            byBranch(b, 'Ngọ').minorStars = [star('Linh Tinh', false, null)];
          },
          block: (b) => { movePalace(b, 'Quan Lộc', 'Dần').trietLo = true; },
        },
      ];

      for (const tc of qlCases) {
        const b = cleanBase();
        tc.setup(b);
        const wHit = careerRelationshipSourceReadings(b).find((n) => n.palace === 'Quan Lộc' && n.section === tc.sec);
        expect(wHit, `Web Quan Lộc ${tc.sec}`).toBeDefined();
        expect(`${wHit!.meaning} ${wHit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
        expect(buildReadingEvidencePacket(b, 'nghe-nghiep').matchedRules.some((r: { section: string }) => r.section === `II.${tc.sec}`)).toBe(true);

        const blk = structuredClone(b);
        tc.block(blk);
        expect(careerRelationshipSourceReadings(blk).some((n) => n.section === tc.sec)).toBe(false);
        expect(buildReadingEvidencePacket(blk, 'nghe-nghiep').matchedRules.some((r: { section: string }) => r.section === `II.${tc.sec}`)).toBe(false);
      }
    });
  });

  describe('4) Micro-Polish Verification (19.2.5 zero `.;` glitch & HopBanModal `1995` placeholder)', () => {
    it('emits zero `.;` punctuation glitches on 19.2.5 Phủ Tướng Triều Viên and uses `"1995"` placeholder in HopBanModal', () => {
      const b = cleanBase();
      const m = movePalace(b, 'Mệnh', 'Tý');
      m.majorStars = [star('Thiên Tướng', true, 'Miếu'), star('Liêm Trinh', true, 'Vượng', 'Hóa Lộc')];
      m.voChinhDieu = false;
      byBranch(b, 'Thìn').majorStars = [star('Thiên Phủ', true, 'Miếu')];
      byBranch(b, 'Thìn').voChinhDieu = false;

      const hit = selfFocusReadings(b).find((n) => n.section === '19.2.5');
      expect(hit).toBeDefined();
      expect(hit!.placementVi).not.toContain('.;');
      expect(hit!.placementVi).toMatch(/Hóa Lộc\)\); có Thiên Phủ tam hợp chiếu\.$/);

      const sRule = buildReadingEvidencePacket(b, 'ban-than').matchedRules.find((r: { section: string }) => r.section === 'II.19.2.5');
      expect(sRule).toBeDefined();
      expect(sRule.placementVi).not.toContain('.;');

      const personA = { ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true };
      render(createElement(HopBanModal, { isOpen: true, currentProfile: personA, onClose: vi.fn() }));
      const yearA = document.getElementById('hopban-a-year') as HTMLInputElement;
      const yearB = document.getElementById('hopban-b-year') as HTMLInputElement;
      expect(yearA.placeholder).toBe('1995');
      expect(yearB.placeholder).toBe('1995');
      cleanup();
    });
  });
});
