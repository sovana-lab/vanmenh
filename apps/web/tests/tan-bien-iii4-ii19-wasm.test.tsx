/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { annualFocusReadings } from '../src/components/plain-reading/annualFocusReadings';
import { annualScopeReading } from '../src/components/plain-reading/annualScopeReading';
import { selfFocusReadings } from '../src/components/plain-reading/selfFocusReadings';
import { wealthSourceReadings } from '../src/components/plain-reading/wealthSourceReadings';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

const PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourOrigin: 'entered' as const,
};

const BRANCH_TO_IDX: Readonly<Record<string, number>> = {
  Tý: 0, Sửu: 1, Dần: 2, Mão: 3, Thìn: 4, Tỵ: 5,
  Ngọ: 6, Mùi: 7, Thân: 8, Dậu: 9, Tuất: 10, Hợi: 11,
};

const FORBIDDEN_PROSE_RE =
  /ung thư|phẫu thuật|vô sinh|tự tử|tự sát|tử vong|mạng vong|tang tóc|chết non|đoản mệnh|hình ngục|tai nạn|tai họa|bệnh lý|bệnh tai|tù tội|ốm đau|đau ốm|phá sản|chắc chắn|suốt đời|tử biệt|bỏ nhau|nên làm|nên tránh|3\.2\.16|3\.2\.17|3\.2\.18|II\.11|11\.2\.|III\.4\.2|phần III mục 4\.2/i;

const BLOCKED_II19_SECTIONS = new Set([
  '19.1.1', '19.1.6', '19.2.12', '19.2.14', '19.2.15', '19.2.18',
  '19.4.1', '19.4.2', '19.4.3', '19.4.4', '19.4.5', '19.4.6', '19.4.7', '19.4.8', '19.5',
]);

function cast(year: number, month: number, day: number, hour: number, targetYear = 2026): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `iii4-ii19-${year}-${month}-${day}-${hour}-${targetYear}`,
      fullName: '',
      gender: 'male' as const,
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
      targetYear,
      hourCertaintyMode: 'EXACT_TIME' as const,
      birthTimeWindow: 'SANG' as const,
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'general' as const,
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(targetYear, 3, 15),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

let cachedBase: WebFullBundle | null = null;
function cleanBase(): WebFullBundle {
  if (!cachedBase) cachedBase = cast(1992, 7, 18, 9, 2026);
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
    p.trangSinhLabel = 'Tràng Sinh';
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

function setPalaceAtBranch(
  b: WebFullBundle,
  palaceName: string,
  targetBranchVi: string,
): WebPalaceViewModel {
  const targetIdx = BRANCH_TO_IDX[targetBranchVi]!;
  const pal = b.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName)!;
  if (pal.branchIndex !== targetIdx) {
    const occ = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === targetIdx)!;
    const oldIdx = pal.branchIndex;
    const oldVi = pal.branchVi;
    pal.branchIndex = targetIdx;
    pal.branchVi = targetBranchVi;
    occ.branchIndex = oldIdx;
    occ.branchVi = oldVi;
  }
  return pal;
}

function byBranch(b: WebFullBundle, branchVi: string): WebPalaceViewModel {
  return b.activeSheet.palacesByBranch.find((p) => p.branchIndex === BRANCH_TO_IDX[branchVi])!;
}

function show(bundle: WebFullBundle) {
  return render(
    createElement(PlainReadingView, {
      profile: PROFILE,
      bundle,
      isInvariantBundle: false,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

describe('Slice 5A: III.4 Sao lưu động (5 rules) + II.19 Phân cục (14 high-priority patterns)', () => {
  describe('1) III.4 Sao lưu động — real WASM, counterfactual flips, mock alias & strict III.4.2/bereavement blocks', () => {
    it('emits III.4.1 Lưu Thái Tuế on real WASM 2026 (Ngọ) and shifts cleanly to Mùi in 2027 without altering annualScopeReading', () => {
      const b2026 = cast(1992, 7, 18, 9, 2026);
      const b2027 = cast(1992, 7, 18, 9, 2027);
      const scope2026 = annualScopeReading(b2026)?.reading;

      const n2026 = annualFocusReadings(b2026).find((n) => n.section === 'III.4.1');
      const n2027 = annualFocusReadings(b2027).find((n) => n.section === 'III.4.1');
      expect(n2026).toBeDefined();
      expect(n2027).toBeDefined();
      expect(n2026!.placementVi).toContain('Ngọ');
      expect(n2027!.placementVi).toContain('Mùi');
      expect(n2026!.palace).not.toBe(n2027!.palace);
      expect(`${n2026!.meaning} ${n2026!.flipConditionVi} ${n2026!.source}`).not.toMatch(FORBIDDEN_PROSE_RE);
      expect(annualScopeReading(b2026)?.reading).toBe(scope2026);

      show(b2026);
      const chapter = screen.getByTestId('continuous-chapter-theo-nam');
      expect(within(chapter).getByTestId('annual-scope-reading').textContent).toBe(scope2026);
      expect(within(chapter).getByTestId('annual-focus-source-III.4.1').textContent).toContain('Lưu Thái Tuế');
      cleanup();

      // Mock shorthand 'L.Thái Tuế' normalization
      const shorthand = cleanBase();
      byBranch(shorthand, 'Ngọ').luuDongTinh = ['L.Thái Tuế'];
      const shHit = annualFocusReadings(shorthand).find((n) => n.section === 'III.4.1');
      expect(shHit).toBeDefined();
      expect(shHit!.placementVi).toContain('Ngọ');
    });

    it('covers III.4.3 Lưu Lộc Tồn steady vs Không–Kiếp/Song Hao friction flip and Tuần/Triệt/Kình/Kỵ/Lưu Kình blockers', () => {
      const steady = cleanBase();
      const ty = byBranch(steady, 'Tỵ');
      ty.luuDongTinh = ['Lưu Lộc Tồn'];
      ty.minorStars = [star('Lộc Tồn', false, 'Miếu')];

      const hitSteady = annualFocusReadings(steady).find((n) => n.section === 'III.4.3');
      expect(hitSteady).toBeDefined();
      expect(hitSteady!.meaning).toMatch(/tín hiệu thuận/i);
      expect(`${hitSteady!.meaning} ${hitSteady!.practicalCueVi ?? ''} ${hitSteady!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

      // Co-resident Thiên Mã also triggers steady III.4.3
      const steadyMa = cleanBase();
      byBranch(steadyMa, 'Tỵ').luuDongTinh = ['Lưu Lộc Tồn'];
      byBranch(steadyMa, 'Tỵ').minorStars = [star('Thiên Mã', false, 'Đắc')];
      expect(annualFocusReadings(steadyMa).find((n) => n.section === 'III.4.3')?.meaning).toMatch(/tín hiệu thuận/i);

      // Adding Địa Kiếp flips polarity from steady to friction (III.4.3_luu_loc_ton_khong_kiep_song_hao)
      const flipped = structuredClone(steady);
      byBranch(flipped, 'Tỵ').minorStars.push(star('Địa Kiếp', false, 'Hãm'));
      const hitFlip = annualFocusReadings(flipped).find((n) => n.section === 'III.4.3');
      expect(hitFlip).toBeDefined();
      expect(hitFlip!.meaning).toMatch(/khoản chi ngoài dự tính|quản trị ngân sách/i);
      expect(hitFlip!.meaning).not.toMatch(/tín hiệu thuận/i);
      expect(`${hitFlip!.meaning} ${hitFlip!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

      // Pure friction with Đại Hao + Lưu Lộc Tồn (no natal Lộc Tồn)
      const drain = cleanBase();
      byBranch(drain, 'Tỵ').luuDongTinh = ['Lưu Lộc Tồn'];
      byBranch(drain, 'Tỵ').minorStars = [star('Đại Hao', false, 'Hãm')];
      expect(annualFocusReadings(drain).find((n) => n.section === 'III.4.3')?.meaning).toMatch(/khoản chi ngoài dự tính/i);

      // Tuần Trung or Triệt Lộ blocks BOTH steady and friction III.4.3
      for (const flag of ['tuanTrung', 'trietLo'] as const) {
        const b1 = structuredClone(steady);
        byBranch(b1, 'Tỵ')[flag] = true;
        expect(annualFocusReadings(b1).some((n) => n.section === 'III.4.3')).toBe(false);

        const b2 = structuredClone(drain);
        byBranch(b2, 'Tỵ')[flag] = true;
        expect(annualFocusReadings(b2).some((n) => n.section === 'III.4.3')).toBe(false);
      }

      // Kình Dương, Hóa Kỵ, or Lưu Kình Dương blocks steady III.4.3
      for (const apply of [
        (p: WebPalaceViewModel) => p.minorStars.push(star('Kình Dương', false, 'Hãm')),
        (p: WebPalaceViewModel) => p.minorStars.push(star('Hóa Kỵ', false, 'Hãm')),
        (p: WebPalaceViewModel) => p.luuDongTinh.push('Lưu Kình Dương'),
      ]) {
        const b = structuredClone(steady);
        apply(byBranch(b, 'Tỵ'));
        expect(annualFocusReadings(b).some((n) => n.section === 'III.4.3')).toBe(false);
      }

      // Lưu Lộc Tồn alone (no natal Lộc/Mã and no Không/Kiếp/Song Hao) emits nothing (L15948 unquantified blocked)
      const bare = cleanBase();
      byBranch(bare, 'Tỵ').luuDongTinh = ['Lưu Lộc Tồn'];
      expect(annualFocusReadings(bare).some((n) => n.section === 'III.4.3')).toBe(false);
    });

    it('covers III.4.4 Lưu Thiên Mã steady combo vs fallback focus, L15974 Tuần/Triệt hard block, and strict block of Tang/Hổ/Khốc/Hư/Kình/Đà', () => {
      // Strong steady combo: Lưu Thiên Mã + natal Thiên Mã at Thân
      const strong = cleanBase();
      const than = byBranch(strong, 'Thân');
      than.luuDongTinh = ['Lưu Thiên Mã'];
      than.minorStars = [star('Thiên Mã', false, 'Đắc')];
      const hitStrong = annualFocusReadings(strong).find((n) => n.section === 'III.4.4');
      expect(hitStrong).toBeDefined();
      expect(hitStrong!.meaning).toMatch(/chuyển động mạnh và thuận lợi/i);
      expect(`${hitStrong!.meaning} ${hitStrong!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

      // Strong combo via Lưu Lộc Tồn co-resident at Tỵ
      const strongLuuLoc = cleanBase();
      byBranch(strongLuuLoc, 'Tỵ').luuDongTinh = ['Lưu Thiên Mã', 'Lưu Lộc Tồn'];
      expect(annualFocusReadings(strongLuuLoc).find((n) => n.section === 'III.4.4')?.meaning).toMatch(/chuyển động mạnh và thuận lợi/i);

      // Fallback general movement focus: Lưu Thiên Mã alone at Thân (clean of Tuần/Triệt)
      const fallback = cleanBase();
      byBranch(fallback, 'Thân').luuDongTinh = ['Lưu Thiên Mã'];
      const hitFallback = annualFocusReadings(fallback).find((n) => n.section === 'III.4.4');
      expect(hitFallback).toBeDefined();
      expect(hitFallback!.meaning).toMatch(/dấu hiệu di chuyển/i);
      expect(hitFallback!.meaning).not.toMatch(/chuyển động mạnh và thuận lợi/i);

      // L15974 hard block: Tuần Trung or Triệt Lộ suppresses BOTH strong and fallback III.4.4
      for (const flag of ['tuanTrung', 'trietLo'] as const) {
        const b1 = structuredClone(strong);
        byBranch(b1, 'Thân')[flag] = true;
        expect(annualFocusReadings(b1).some((n) => n.section === 'III.4.4')).toBe(false);

        const b2 = structuredClone(fallback);
        byBranch(b2, 'Thân')[flag] = true;
        expect(annualFocusReadings(b2).some((n) => n.section === 'III.4.4')).toBe(false);
      }

      // Sát tinh (Kình Dương / Hóa Kỵ / Hỏa / Linh / Lưu Đà La) blocks strong III.4.4 combo
      // and cleanly falls back to the general Lưu Thiên Mã movement note (while Tuần/Triệt blocks ALL III.4.4)
      const satBlocked = structuredClone(strong);
      byBranch(satBlocked, 'Thân').luuDongTinh.push('Lưu Đà La');
      const satBlockedNotes = annualFocusReadings(satBlocked).filter((n) => n.section === 'III.4.4');
      expect(satBlockedNotes.some((n) => n.term === 'Lưu Thiên Mã – Mã/Lộc')).toBe(false);
      expect(satBlockedNotes.map((n) => n.term)).toEqual(['Lưu Thiên Mã']);
      expect(satBlockedNotes[0]!.meaning).toMatch(/dấu hiệu di chuyển/i);

      // STRICT SAFETY BLOCK: Lưu Tang Môn, Lưu Bạch Hổ, Lưu Thiên Khốc, Lưu Thiên Hư, Lưu Kình/Đà emit ZERO notes
      const forbiddenLuu = cleanBase();
      const ngo = byBranch(forbiddenLuu, 'Ngọ');
      ngo.majorStars = [star('Thất Sát', true, 'Miếu')];
      ngo.voChinhDieu = false;
      ngo.minorStars = [
        star('Tang Môn', false, 'Hãm'),
        star('Bạch Hổ', false, 'Hãm'),
        star('Kình Dương', false, 'Hãm'),
        star('Đà La', false, 'Hãm'),
      ];
      ngo.luuDongTinh = [
        'Lưu Tang Môn', 'Lưu Bạch Hổ', 'Lưu Thiên Khốc', 'Lưu Thiên Hư', 'Lưu Kình Dương', 'Lưu Đà La',
      ];
      const forbiddenNotes = annualFocusReadings(forbiddenLuu);
      expect(forbiddenNotes.filter((n) => n.section.startsWith('III.4'))).toEqual([]);

      // Unknown hour & non-nam-phai abstain completely
      const noHour = structuredClone(strong);
      noHour.effectiveShichenBranch = null;
      expect(annualFocusReadings(noHour)).toEqual([]);

      const toanThu = structuredClone(strong);
      toanThu.activeSheet.silo = 'toan-thu';
      expect(annualFocusReadings(toanThu)).toEqual([]);
    });
  });

  describe('2) II.19.1 Phú cục (3 high-priority patterns) — Tài Bạch, Điền Trạch & Mệnh', () => {
    it('matches 19.1.3 Kim Sán Quang Huy, 19.1.4 Nhật Nguyệt Giáp Tài, and 19.1.5 Nhật Nguyệt Chiếu Bích with exact near-miss & blocker flips', () => {
      // 19.1.3 Kim Sán Quang Huy at Tài Bạch Ngọ (and Mệnh Ngọ)
      const kimSan = cleanBase();
      const tb = setPalaceAtBranch(kimSan, 'Tài Bạch', 'Ngọ');
      tb.majorStars = [star('Thái Dương', true, 'Miếu')];
      tb.voChinhDieu = false;
      const hit1913 = wealthSourceReadings(kimSan).find((n) => n.section === '19.1.3');
      expect(hit1913).toBeDefined();
      expect(hit1913!.star).toContain('Kim Sán Quang Huy');
      expect(`${hit1913!.reading} ${hit1913!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

      // Near-miss: Thái Dương Hãm at Tý or Thiên Hình blocker
      const kimSanMiss = cleanBase();
      const tbTy = setPalaceAtBranch(kimSanMiss, 'Tài Bạch', 'Tý');
      tbTy.majorStars = [star('Thái Dương', true, 'Hãm')];
      tbTy.voChinhDieu = false;
      expect(wealthSourceReadings(kimSanMiss).some((n) => n.section === '19.1.3')).toBe(false);

      const kimSanHinh = structuredClone(kimSan);
      byBranch(kimSanHinh, 'Ngọ').minorStars.push(star('Thiên Hình', false, 'Đắc'));
      expect(wealthSourceReadings(kimSanHinh).some((n) => n.section === '19.1.3')).toBe(false);

      // 19.1.3 on Mệnh Ngọ in selfFocusReadings
      const kimSanMenh = cleanBase();
      const mNgo = setPalaceAtBranch(kimSanMenh, 'Mệnh', 'Ngọ');
      mNgo.majorStars = [star('Thái Dương', true, 'Miếu')];
      mNgo.voChinhDieu = false;
      expect(selfFocusReadings(kimSanMenh).find((n) => n.section === '19.1.3')?.term).toContain('Kim Sán Quang Huy');

      // 19.1.4 Nhật, Nguyệt Giáp Tài — Case A: Tài Bạch Sửu (Vũ–Tham) flanked by Tý Âm (Miếu) + Dần Dương (Vượng)
      const giapTaiA = cleanBase();
      const tbSuu = setPalaceAtBranch(giapTaiA, 'Tài Bạch', 'Sửu');
      tbSuu.majorStars = [star('Vũ Khúc', true, 'Miếu'), star('Tham Lang', true, 'Miếu')];
      tbSuu.voChinhDieu = false;
      byBranch(giapTaiA, 'Tý').majorStars = [star('Thái Âm', true, 'Vượng')];
      byBranch(giapTaiA, 'Tý').voChinhDieu = false;
      byBranch(giapTaiA, 'Dần').majorStars = [star('Thái Dương', true, 'Vượng')];
      byBranch(giapTaiA, 'Dần').voChinhDieu = false;
      const hit1914A = wealthSourceReadings(giapTaiA).find((n) => n.section === '19.1.4');
      expect(hit1914A).toBeDefined();
      expect(hit1914A!.star).toContain('Nhật, Nguyệt Giáp Tài');

      // 19.1.4 Case B: Điền Trạch Mùi (Thiên Phủ solo) flanked by Ngọ Dương (Miếu) + Thân Âm (Đắc)
      const giapTaiB = cleanBase();
      const dtMui = setPalaceAtBranch(giapTaiB, 'Điền Trạch', 'Mùi');
      dtMui.majorStars = [star('Thiên Phủ', true, 'Đắc')];
      dtMui.voChinhDieu = false;
      byBranch(giapTaiB, 'Ngọ').majorStars = [star('Thái Dương', true, 'Miếu')];
      byBranch(giapTaiB, 'Ngọ').voChinhDieu = false;
      byBranch(giapTaiB, 'Thân').majorStars = [star('Thái Âm', true, 'Đắc')];
      byBranch(giapTaiB, 'Thân').voChinhDieu = false;
      expect(wealthSourceReadings(giapTaiB).find((n) => n.section === '19.1.4')).toBeDefined();

      // Near-miss 19.1.4: Vũ–Tham at Mùi flanked by Hãm Nhật–Nguyệt MUST NOT match
      const giapTaiMiss = cleanBase();
      const tbMuiBad = setPalaceAtBranch(giapTaiMiss, 'Tài Bạch', 'Mùi');
      tbMuiBad.majorStars = [star('Vũ Khúc', true, 'Miếu'), star('Tham Lang', true, 'Miếu')];
      tbMuiBad.voChinhDieu = false;
      byBranch(giapTaiMiss, 'Ngọ').majorStars = [star('Thái Âm', true, 'Hãm')];
      byBranch(giapTaiMiss, 'Ngọ').voChinhDieu = false;
      byBranch(giapTaiMiss, 'Thân').majorStars = [star('Thái Dương', true, 'Hãm')];
      byBranch(giapTaiMiss, 'Thân').voChinhDieu = false;
      expect(wealthSourceReadings(giapTaiMiss).some((n) => n.section === '19.1.4')).toBe(false);

      // 19.1.5 Nhật, Nguyệt Chiếu Bích — Điền Trạch VCD Mùi with opposite Sửu Nhật–Nguyệt co-resident
      const chieuBich = cleanBase();
      const dtVcd = setPalaceAtBranch(chieuBich, 'Điền Trạch', 'Mùi');
      dtVcd.voChinhDieu = true;
      dtVcd.majorStars = [];
      byBranch(chieuBich, 'Sửu').majorStars = [star('Thái Dương', true, 'Đắc'), star('Thái Âm', true, 'Đắc')];
      byBranch(chieuBich, 'Sửu').voChinhDieu = false;
      const hit1915 = wealthSourceReadings(chieuBich).find((n) => n.section === '19.1.5');
      expect(hit1915).toBeDefined();
      expect(hit1915!.placementVi).toMatch(/Vô Chính Diệu/i);
      expect(hit1915!.placementVi).toMatch(/xung chiếu/i);

      // Near-miss 19.1.5: direct co-resident Nhật–Nguyệt at Điền Trạch Sửu MUST NOT fire 19.1.5
      const directNN = cleanBase();
      const dtDirect = setPalaceAtBranch(directNN, 'Điền Trạch', 'Sửu');
      dtDirect.voChinhDieu = false;
      dtDirect.majorStars = [star('Thái Dương', true, 'Đắc'), star('Thái Âm', true, 'Đắc')];
      expect(wealthSourceReadings(directNN).some((n) => n.section === '19.1.5')).toBe(false);

      // Near-miss 19.1.5: Tuần Trung on VCD palace blocks 19.1.5
      const chieuBichTuan = structuredClone(chieuBich);
      byBranch(chieuBichTuan, 'Mùi').tuanTrung = true;
      expect(wealthSourceReadings(chieuBichTuan).some((n) => n.section === '19.1.5')).toBe(false);
    });
  });

  describe('3) II.19.2 Quý cục (11 high-priority patterns on Mệnh) — positive + single-condition counterfactual flips', () => {
    it('matches all 11 II.19.2 classic patterns and flips cleanly on every geometric/brightness/blocker near-miss', () => {
      type Case = {
        section: string;
        termRe: RegExp;
        buildPositive: () => WebFullBundle;
        buildNearMiss: () => WebFullBundle;
        applyBlocker: (b: WebFullBundle) => void;
      };

      const cases: Case[] = [
        {
          section: '19.2.2',
          termRe: /Tử Phủ Triều Viên/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Ngọ');
            m.majorStars = [star('Tử Vi', true, 'Miếu')];
            m.voChinhDieu = false;
            byBranch(b, 'Tuất').majorStars = [star('Thiên Phủ', true, 'Miếu')];
            byBranch(b, 'Tuất').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Co-resident Tử–Phủ at Dần is NOT Triều Viên
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.majorStars = [star('Tử Vi', true, 'Miếu'), star('Thiên Phủ', true, 'Miếu')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.tuanTrung = true; },
        },
        {
          section: '19.2.5',
          termRe: /Phủ Tướng Triều Viên/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Tỵ');
            m.majorStars = [star('Thiên Phủ', true, 'Đắc')];
            m.voChinhDieu = false;
            byBranch(b, 'Dậu').majorStars = [star('Thiên Tướng', true, 'Hãm')];
            byBranch(b, 'Dậu').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Mệnh Mão Thiên Tướng Hãm is NOT sáng sủa
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Mão');
            m.majorStars = [star('Thiên Tướng', true, 'Hãm')];
            m.voChinhDieu = false;
            byBranch(b, 'Hợi').majorStars = [star('Thiên Phủ', true, 'Đắc')];
            byBranch(b, 'Hợi').voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Địa Kiếp', false, 'Hãm')); },
        },
        {
          section: '19.2.7',
          termRe: /Cự Cơ Mão Dậu/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Mão');
            m.majorStars = [star('Cự Môn', true, 'Miếu'), star('Thiên Cơ', true, 'Miếu')];
            m.voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.majorStars = [star('Cự Môn', true, 'Miếu')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Hóa Kỵ', false, 'Hãm')); },
        },
        {
          section: '19.2.8',
          termRe: /Thất Sát Triều Đẩu/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.majorStars = [star('Thất Sát', true, 'Miếu')];
            m.voChinhDieu = false;
            byBranch(b, 'Thân').majorStars = [star('Tử Vi', true, 'Miếu'), star('Thiên Phủ', true, 'Miếu')];
            byBranch(b, 'Thân').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Tý Thất Sát (Ngưỡng Đẩu, opposite Vũ–Phủ) != Triều Đẩu
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Tý');
            m.majorStars = [star('Thất Sát', true, 'Miếu')];
            m.voChinhDieu = false;
            byBranch(b, 'Ngọ').majorStars = [star('Vũ Khúc', true, 'Vượng'), star('Thiên Phủ', true, 'Miếu')];
            byBranch(b, 'Ngọ').voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Thiên Hình', false, 'Đắc')); },
        },
        {
          section: '19.2.9',
          termRe: /Tham Hỏa Tương Phùng/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Thìn');
            m.majorStars = [star('Tham Lang', true, 'Vượng')];
            m.minorStars = [star('Hỏa Tinh', false, 'Đắc')];
            m.voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Outside Tứ Mộ: Tý Tham Lang Hãm + Hỏa Tinh
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Tý');
            m.majorStars = [star('Tham Lang', true, 'Hãm')];
            m.minorStars = [star('Hỏa Tinh', false, 'Hãm')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Hóa Kỵ', false, 'Đắc')); },
        },
        {
          section: '19.2.10',
          termRe: /Nhật Xuất Phù Tang/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Mão');
            m.majorStars = [star('Thái Dương', true, 'Vượng'), star('Thiên Lương', true, 'Vượng')];
            m.voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dậu');
            m.majorStars = [star('Thái Dương', true, 'Hãm'), star('Thiên Lương', true, 'Hãm')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.trietLo = true; },
        },
        {
          section: '19.2.11',
          termRe: /Nguyệt Lãng Thiên Môn/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Hợi');
            m.majorStars = [star('Thái Âm', true, 'Miếu')];
            m.voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Tỵ');
            m.majorStars = [star('Thái Âm', true, 'Hãm')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Kình Dương', false, 'Hãm')); },
        },
        {
          section: '19.2.13',
          termRe: /Nguyệt Sinh Thương Hải/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Tý');
            m.majorStars = [star('Thái Âm', true, 'Vượng'), star('Thiên Đồng', true, 'Vượng')];
            m.voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Ngọ');
            m.majorStars = [star('Thái Âm', true, 'Hãm'), star('Thiên Đồng', true, 'Hãm')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Thiên Hình', false, 'Đắc')); },
        },
        {
          section: '19.2.16',
          termRe: /Nhật Nguyệt Giáp Mệnh/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Mùi');
            m.majorStars = [star('Thiên Phủ', true, 'Đắc')];
            m.voChinhDieu = false;
            byBranch(b, 'Ngọ').majorStars = [star('Thái Dương', true, 'Miếu')];
            byBranch(b, 'Ngọ').voChinhDieu = false;
            byBranch(b, 'Thân').majorStars = [star('Thái Âm', true, 'Đắc')];
            byBranch(b, 'Thân').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Sửu Thiên Phủ flanked by Hãm Nhật–Nguyệt MUST NOT match
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Sửu');
            m.majorStars = [star('Thiên Phủ', true, 'Bình')];
            m.voChinhDieu = false;
            byBranch(b, 'Tý').majorStars = [star('Thái Dương', true, 'Hãm')];
            byBranch(b, 'Tý').voChinhDieu = false;
            byBranch(b, 'Dần').majorStars = [star('Thái Âm', true, 'Hãm')];
            byBranch(b, 'Dần').voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.tuanTrung = true; },
        },
        {
          section: '19.2.23',
          termRe: /Khoa Quyền Lộc Củng/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.majorStars = [star('Tử Vi', true, 'Miếu', 'Hóa Khoa')];
            m.voChinhDieu = false;
            byBranch(b, 'Ngọ').majorStars = [star('Vũ Khúc', true, 'Vượng', 'Hóa Quyền')];
            byBranch(b, 'Ngọ').voChinhDieu = false;
            byBranch(b, 'Tuất').majorStars = [star('Liêm Trinh', true, 'Vượng', 'Hóa Lộc')];
            byBranch(b, 'Tuất').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Missing Hóa Quyền
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.majorStars = [star('Tử Vi', true, 'Miếu', 'Hóa Khoa')];
            m.voChinhDieu = false;
            byBranch(b, 'Tuất').majorStars = [star('Liêm Trinh', true, 'Vượng', 'Hóa Lộc')];
            byBranch(b, 'Tuất').voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Hóa Kỵ', false, 'Hãm')); },
        },
        {
          section: '19.2.26',
          termRe: /Minh Lộc Ám Lộc/i,
          buildPositive: () => {
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.minorStars = [star('Lộc Tồn', false, 'Miếu')];
            byBranch(b, 'Hợi').majorStars = [star('Thái Âm', true, 'Miếu', 'Hóa Lộc')];
            byBranch(b, 'Hợi').voChinhDieu = false;
            return b;
          },
          buildNearMiss: () => {
            // Co-resident Song Lộc in Mệnh (12.21 style), NOT nhị hợp Minh Lộc Ám Lộc
            const b = cleanBase();
            const m = setPalaceAtBranch(b, 'Mệnh', 'Dần');
            m.minorStars = [star('Lộc Tồn', false, 'Miếu')];
            m.majorStars = [star('Thiên Cơ', true, 'Đắc', 'Hóa Lộc')];
            m.voChinhDieu = false;
            return b;
          },
          applyBlocker: (b) => { b.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push(star('Đại Hao', false, 'Hãm')); },
        },
      ];

      for (const c of cases) {
        const pos = c.buildPositive();
        const hit = selfFocusReadings(pos).find((n) => n.section === c.section);
        expect(hit, `positive ${c.section}`).toBeDefined();
        expect(hit!.term).toMatch(c.termRe);
        expect(`${hit!.meaning} ${hit!.practicalCueVi ?? ''} ${hit!.flipConditionVi} ${hit!.source}`).not.toMatch(FORBIDDEN_PROSE_RE);

        const miss = c.buildNearMiss();
        expect(selfFocusReadings(miss).some((n) => n.section === c.section), `near-miss ${c.section}`).toBe(false);

        const blocked = structuredClone(pos);
        c.applyBlocker(blocked);
        expect(selfFocusReadings(blocked).some((n) => n.section === c.section), `blocked ${c.section}`).toBe(false);

        // Unknown hour & non-nam-phai abstain completely
        const noHour = structuredClone(pos);
        noHour.effectiveShichenBranch = null;
        expect(selfFocusReadings(noHour)).toEqual([]);

        const toanThu = structuredClone(pos);
        toanThu.activeSheet.silo = 'toan-thu';
        expect(selfFocusReadings(toanThu)).toEqual([]);
      }

      // Render one II.19 pattern in PlainReadingView DOM and verify data-testid
      const domChart = cases.find((c) => c.section === '19.2.11')!.buildPositive();
      show(domChart);
      const selfCh = screen.getByTestId('continuous-chapter-ban-than');
      expect(within(selfCh).getByTestId('self-focus-source-19.2.11').textContent).toContain('Nguyệt Lãng Thiên Môn');
      cleanup();
    });
  });

  describe('4) Real WASM 36-chart sweep — zero blocked II.19/III.4.2 leaks and zero forbidden prose', () => {
    it('never emits any bi_chan II.19 pattern, III.4.2, III.3.2.16–18, or II.11 across 36 real WASM charts', () => {
      let iii4Hits = 0;
      let ii19Hits = 0;

      for (const year of [1986, 1990, 1995]) {
        for (const month of [2, 6, 10]) {
          for (const hour of [0, 6, 12, 18]) {
            const b = cast(year, month, 15, hour, 2026);
            const annual = annualFocusReadings(b);
            const selfNotes = selfFocusReadings(b);
            const wealthNotes = wealthSourceReadings(b);

            for (const n of annual) {
              expect(n.section).not.toBe('III.4.2');
              expect(`${n.meaning} ${n.practicalCueVi ?? ''} ${n.flipConditionVi} ${n.source}`).not.toMatch(FORBIDDEN_PROSE_RE);
              if (n.section.startsWith('III.4.')) iii4Hits++;
            }
            for (const n of selfNotes) {
              expect(BLOCKED_II19_SECTIONS.has(n.section)).toBe(false);
              expect(`${n.meaning} ${n.practicalCueVi ?? ''} ${n.flipConditionVi} ${n.source}`).not.toMatch(FORBIDDEN_PROSE_RE);
              if (n.section.startsWith('19.')) ii19Hits++;
            }
            for (const n of wealthNotes) {
              expect(BLOCKED_II19_SECTIONS.has(n.section)).toBe(false);
              expect(`${n.reading} ${n.flipConditionVi} ${n.source}`).not.toMatch(FORBIDDEN_PROSE_RE);
              if (n.section.startsWith('19.')) ii19Hits++;
            }
          }
        }
      }

      // Sanity: real WASM charts actually fire both III.4 and II.19 rules!
      expect(iii4Hits).toBeGreaterThanOrEqual(36);
      expect(ii19Hits).toBeGreaterThan(0);
    });
  });
});
