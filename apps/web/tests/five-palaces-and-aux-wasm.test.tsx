/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { auxiliaryRules } from '../../../shared/auxiliaryRules';
import { palaceContext } from '../../../shared/palaceContext';
import {
  FIVE_PALACES_RULE_CATALOG,
  evaluateFivePalaceReading,
  fivePalacesSourceReadings,
  type FivePalaceName,
} from '../src/components/plain-reading/fivePalacesSourceReadings';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import type {
  WebFullBundle,
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../src/types/viewModels';

const FORBIDDEN_TOKENS_RE =
  /chết|tử vong|sống lâu|giảm thọ|tuổi thọ|sớm khắc|hình khắc|tai nạn|tai họa|bệnh tật|cố tật|hình ngục|tù tội|kiện tụng|kiện cáo|con nuôi|dị bào|vợ lẽ|ngoại tình|bất hiếu|du đãng|\bthần đồng\b|ba trai|hai gái|năm con|bốn con|ba con|hai con|một con|trai–gái|sinh con|vô sinh|sẩy thai|sinh non|dị tật|ly hôn|mồ côi|ác thú|ám hại|gươm đao|súng đạn|tuyệt dòng|chôn cất|phá tán|bòn của|gian giảo|tự sát|ung thư/i;

const EXTRA_SAFETY_TOKENS_RE =
  /hiếm con|muộn con|khó nuôi|tuyệt tự|phế nhân|tàn tật|ác bệnh|hình thương|không có anh chị em|chết non|quý tử|đông con|ít con/i;

const BRANCHES_VI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

const NEW_WAVE3_SECTIONS = [
  'II.5.2.11',
  'II.5.2.13',
  'II.5.2.25',
  'II.9.2.5',
  'II.10.11',
  'II.10.13',
  'II.10.22',
  'II.13.3.11',
  'II.13.3.13',
  'II.13.3.24',
  'II.15.2.11',
  'II.15.2.13',
  'II.15.2.21',
] as const;

const FIVE_PALACES: readonly FivePalaceName[] = [
  'Phụ Mẫu',
  'Nô Bộc',
  'Thiên Di',
  'Tử Tức',
  'Huynh Đệ',
];

const HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;

let computeServerChartBundle: (req: Record<string, unknown>) =>
  | { ok: true; bundle: WebFullBundle }
  | { ok: false; message: string };

beforeAll(async () => {
  const bundlePath = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataPath = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundlePath));
  const data = await import(/* @vite-ignore */ dataPath);
  await data.ensureServerDataReady();
});

afterEach(() => {
  cleanup();
});

function computeSheet(opts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'male' | 'female';
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  hourCertaintyMode?: 'EXACT_TIME' | 'UNKNOWN';
}): WebZiweiSheetViewModel {
  const res = computeServerChartBundle({
    birthInput: {
      id: `five-palaces-${opts.year}-${opts.month}-${opts.day}-${opts.hour}-${opts.gender}`,
      fullName: 'Kiểm Thử Năm Cung',
      gender: opts.gender,
      year: opts.year,
      month: opts.month,
      day: opts.day,
      hour: opts.hour,
      minute: 30,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Hà Nội',
      currentLocation: 'Hà Nội',
      activeSilo: opts.activeSilo ?? 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: opts.hourCertaintyMode ?? 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: opts.hourCertaintyMode !== 'UNKNOWN',
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 5, 1),
    rectAnswers: [],
    rectStatus: opts.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle.activeSheet;
}

function findPalace(sheet: WebZiweiSheetViewModel, name: string): WebPalaceViewModel {
  const found = sheet.palacesByBranch.find(
    (p) => p.palaceName === name || (name === 'Nô Bộc' && p.palaceName === 'Giao Hữu'),
  );
  if (!found) throw new Error(`Palace ${name} not found`);
  return found;
}

function makeStar(
  name: string,
  isMajor: boolean,
  opts?: { brightness?: string; sihuaTransform?: WebStarViewModel['sihuaTransform'] },
): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Thổ',
    brightness: opts?.brightness ?? (isMajor ? 'Miếu' : null),
    sihuaTransform: opts?.sihuaTransform ?? null,
  };
}

function cloneWithPalaceOverride(
  sheet: WebZiweiSheetViewModel,
  targetPalaceName: string,
  updater: (p: WebPalaceViewModel) => WebPalaceViewModel,
): { sheet: WebZiweiSheetViewModel; palace: WebPalaceViewModel } {
  const nextSheet = structuredClone(sheet);
  const idx = nextSheet.palacesByBranch.findIndex(
    (p) =>
      p.palaceName === targetPalaceName ||
      (targetPalaceName === 'Nô Bộc' && p.palaceName === 'Giao Hữu'),
  );
  if (idx < 0) throw new Error(`Missing palace ${targetPalaceName}`);
  const updated = updater(nextSheet.palacesByBranch[idx]!);
  const nextIdx = updated.branchIndex;
  if (nextIdx < 0 || nextIdx >= nextSheet.palacesByBranch.length) {
    throw new Error(`Invalid branchIndex ${nextIdx} for ${targetPalaceName}`);
  }
  if (nextIdx !== idx) {
    const displaced = nextSheet.palacesByBranch[nextIdx]!;
    nextSheet.palacesByBranch[idx] = {
      ...displaced,
      branchIndex: idx,
      branchVi: BRANCHES_VI[idx]!,
    };
  }
  nextSheet.palacesByBranch[nextIdx] = updated;
  return { sheet: nextSheet, palace: updated };
}

describe('Five Non-Default Palaces Tân Biên Readings & Auxiliary Scope Verification (Real WASM + DOM)', () => {
  it('enforces catalog safety invariants: 225 rules across 106 safe sections, zero duplicates/II.11/bi_chan/forbidden tokens', () => {
    expect(FIVE_PALACES_RULE_CATALOG.length).toBe(225);
    const uniqueIds = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.id));
    expect(uniqueIds.size).toBe(FIVE_PALACES_RULE_CATALOG.length);

    const uniqueSections = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.section));
    expect(uniqueSections.size).toBe(106);
    for (const sec of NEW_WAVE3_SECTIONS) {
      expect(uniqueSections.has(sec), `Expected section ${sec} in catalog`).toBe(true);
    }
    expect(uniqueSections.has('II.13.3.46')).toBe(false);

    const seenMajorSlots = new Set<string>();
    const byPalace = new Map<string, number>();
    for (const r of FIVE_PALACES_RULE_CATALOG) {
      byPalace.set(r.palace, (byPalace.get(r.palace) ?? 0) + 1);
      expect(FIVE_PALACES).toContain(r.palace);
      expect(r.section.startsWith('II.11')).toBe(false);
      expect(r.section.startsWith('II.5.1')).toBe(false);
      expect(r.section).not.toBe('II.13.1');
      expect(r.section).not.toBe('II.15.1');
      expect(r.section).not.toBe('II.14.43');
      expect(r.section).not.toBe('II.15.2.41');
      expect(FORBIDDEN_TOKENS_RE.test(r.term)).toBe(false);
      expect(FORBIDDEN_TOKENS_RE.test(r.meaningVi)).toBe(false);
      expect(FORBIDDEN_TOKENS_RE.test(r.practicalCueVi)).toBe(false);
      expect(FORBIDDEN_TOKENS_RE.test(r.flipVi)).toBe(false);
      if (r.palace === 'Tử Tức' || r.palace === 'Huynh Đệ') {
        expect(EXTRA_SAFETY_TOKENS_RE.test(r.term)).toBe(false);
        expect(EXTRA_SAFETY_TOKENS_RE.test(r.meaningVi)).toBe(false);
        expect(EXTRA_SAFETY_TOKENS_RE.test(r.practicalCueVi)).toBe(false);
        expect(EXTRA_SAFETY_TOKENS_RE.test(r.flipVi)).toBe(false);
      }
      if (r.kind === 'solo' || r.kind === 'pair') {
        const starKey = [...r.stars].sort().join('+');
        for (const br of r.branches ?? ['*']) {
          const slot = `${r.palace}|${r.kind}|${starKey}|${br}`;
          expect(seenMajorSlots.has(slot), `Duplicate major slot ${slot} on ${r.id}`).toBe(false);
          seenMajorSlots.add(slot);
        }
      }
    }

    for (const p of FIVE_PALACES) {
      expect(byPalace.get(p) ?? 0).toBeGreaterThanOrEqual(6);
    }

    // Auxiliary rules safety guard
    expect(auxiliaryRules.some((r) => r.section === '14.43' || r.section === '15.2.41')).toBe(false);
    expect(auxiliaryRules.some((r) => r.palace === 'Tật Ách' || r.section.startsWith('11.'))).toBe(false);
  });

  it('sweeps 120 real WASM Nam Phái charts: hits all 5 palaces, 0 Tật Ách rules, 0 VCD major leaks, 0 forbidden tokens', () => {
    const hitsByPalace = new Map<FivePalaceName, Set<string>>(
      FIVE_PALACES.map((p) => [p, new Set<string>()]),
    );
    const hitSections = new Set<string>();
    const auxTpSectionsHit = new Set<string>();
    let totalNotesEvaluated = 0;

    const distinctInputs = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const year = 1960 + Math.floor(i / 2);
      const month = (i % 12) + 1;
      const day = ((i * 5) % 28) + 1;
      const hour = HOURS[(i * 7) % 12]!;
      const gender = i % 2 === 0 ? 'male' : 'female';
      distinctInputs.add(`${year}-${month}-${day}-${hour}-${gender}`);
      const sheet = computeSheet({ year, month, day, hour, gender });

      // 1) Tật Ách MUST ALWAYS return []
      const tatAch = findPalace(sheet, 'Tật Ách');
      expect(fivePalacesSourceReadings(tatAch, sheet)).toEqual([]);
      expect(evaluateFivePalaceReading(tatAch, sheet).supported).toBe(false);

      // 2) All 5 non-default palaces
      for (const palaceName of FIVE_PALACES) {
        const palace = findPalace(sheet, palaceName);
        const notes = fivePalacesSourceReadings(palace, sheet);
        for (const note of notes) {
          totalNotesEvaluated++;
          hitsByPalace.get(palaceName)!.add(note.id);
          hitSections.add(note.section);
          expect(note.palace).toBe(palaceName);
          expect(note.sourceVi).toMatch(/^Tử Vi Đẩu Số Tân Biên, phần II, mục /);
          expect(note.placementVi.length).toBeGreaterThan(10);
          expect(note.flipConditionVi).toContain('Điều kiện làm đổi lời luận:');
          expect(note.practicalCueVi.length).toBeGreaterThan(10);

          // Zero forbidden fatalistic/child-count/mortality tokens anywhere
          for (const field of [
            note.term,
            note.placementVi,
            note.meaningVi,
            note.practicalCueVi,
            note.flipConditionVi,
            note.sourceVi,
            note.toanThuNoteVi ?? '',
          ]) {
            expect(FORBIDDEN_TOKENS_RE.test(field), `Forbidden token in ${note.id}: ${field}`).toBe(false);
          }

          // Never match direct major-star rules on a VCD palace via borrowedMajorStars
          if (palace.voChinhDieu || palace.majorStars.length === 0) {
            const spec = FIVE_PALACES_RULE_CATALOG.find((s) => s.id === note.id)!;
            expect(['solo', 'pair', 'major_no_am', 'pair_exc']).not.toContain(spec.kind);
          }
        }
      }

      // 3) Check upgraded tam_phuong auxiliaryRules fire cleanly via palaceContext
      for (const p of sheet.palacesByBranch) {
        const ctx = palaceContext(p, sheet.palacesByBranch);
        expect(ctx.references).not.toContain('mục 14.43)');
        expect(ctx.references).not.toContain('mục 15.2.41)');
        for (const r of auxiliaryRules) {
          if ((r.scope === 'tam_phuong' || r.scope === 'tam_hop') && ctx.references.includes(`mục ${r.section})`)) {
            auxTpSectionsHit.add(r.section);
          }
        }
      }
    }

    expect(distinctInputs.size).toBe(120);
    expect(totalNotesEvaluated).toBeGreaterThan(300);
    for (const p of FIVE_PALACES) {
      expect(hitsByPalace.get(p)!.size, `Expected positive matches in ${p}`).toBeGreaterThanOrEqual(4);
    }
    for (const sec of NEW_WAVE3_SECTIONS) {
      expect(hitSections.has(sec), `Expected organic real-WASM hit for ${sec}`).toBe(true);
    }
    expect(auxTpSectionsHit.size).toBeGreaterThanOrEqual(8);
  }, 60000);

  it('verifies single-condition counterfactual flips (branch, companion, Tuần/Triệt/Kình/Hóa Kỵ, VCD, unknown-hour, silo)', () => {
    const baseSheet = computeSheet({ year: 1990, month: 5, day: 15, hour: 10, gender: 'male' });

    // (a) Branch flip: Thiên Di Thái Dương Tý (special favorable) vs Hợi (Hãm) vs Ngọ (Miếu)
    const tdTy = cloneWithPalaceOverride(baseSheet, 'Thiên Di', (p) => ({
      ...p,
      branchIndex: 0,
      branchVi: 'Tý',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Thái Dương', true, { brightness: 'Hãm' })],
      minorStars: [],
    }));
    expect(fivePalacesSourceReadings(tdTy.palace, tdTy.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.5-nhat-ty-special',
    ]);

    const tdHoi = cloneWithPalaceOverride(baseSheet, 'Thiên Di', (p) => ({
      ...p,
      branchIndex: 11,
      branchVi: 'Hợi',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Thái Dương', true, { brightness: 'Hãm' })],
      minorStars: [],
    }));
    expect(fivePalacesSourceReadings(tdHoi.palace, tdHoi.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.5-nhat-ham',
    ]);

    const tdNgo = cloneWithPalaceOverride(baseSheet, 'Thiên Di', (p) => ({
      ...p,
      branchIndex: 6,
      branchVi: 'Ngọ',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Thái Dương', true, { brightness: 'Miếu' })],
      minorStars: [],
    }));
    expect(fivePalacesSourceReadings(tdNgo.palace, tdNgo.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.5-nhat-sang',
    ]);

    // (b) Single-condition blocker flips: Tuần, Triệt, Kình Dương, Hóa Kỵ individually block Phụ Mẫu Tử Vi Ngọ
    const pmClean = cloneWithPalaceOverride(baseSheet, 'Phụ Mẫu', (p) => ({
      ...p,
      branchIndex: 6,
      branchVi: 'Ngọ',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Tử Vi', true, { brightness: 'Miếu' })],
      minorStars: [],
    }));
    expect(fivePalacesSourceReadings(pmClean.palace, pmClean.sheet).map((n) => n.id)).toEqual([
      'TB-II.5.2.1-tu-vi-ngo',
    ]);

    const blockerPatches: ReadonlyArray<[string, Partial<WebPalaceViewModel>]> = [
      ['Tuần', { tuanTrung: true }],
      ['Triệt', { trietLo: true }],
      ['Kình Dương', { minorStars: [makeStar('Kình Dương', false)] }],
      ['Hóa Kỵ', { minorStars: [makeStar('Văn Khúc', false, { sihuaTransform: 'Hóa Kỵ' })] }],
    ];
    for (const [label, patch] of blockerPatches) {
      const blocked = cloneWithPalaceOverride(pmClean.sheet, 'Phụ Mẫu', (p) => ({ ...p, ...patch }));
      const evalRes = evaluateFivePalaceReading(blocked.palace, blocked.sheet);
      expect(evalRes.notes, `${label} must block II.5.2.1`).toEqual([]);
      expect(evalRes.abstentionVi).toContain(label);
    }

    // (c) Nam Phái exception II.10.5 Nhật–Nguyệt Sửu/Mùi + Tuần/Triệt/Hóa Kỵ
    const tdSunMoonClean = cloneWithPalaceOverride(baseSheet, 'Thiên Di', (p) => ({
      ...p,
      branchIndex: 1,
      branchVi: 'Sửu',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [
        makeStar('Thái Dương', true, { brightness: 'Đắc' }),
        makeStar('Thái Âm', true, { brightness: 'Đắc' }),
      ],
      minorStars: [],
    }));
    expect(fivePalacesSourceReadings(tdSunMoonClean.palace, tdSunMoonClean.sheet)).toEqual([]);

    const tdSunMoonTuan = cloneWithPalaceOverride(tdSunMoonClean.sheet, 'Thiên Di', (p) => ({
      ...p,
      tuanTrung: true,
    }));
    expect(fivePalacesSourceReadings(tdSunMoonTuan.palace, tdSunMoonTuan.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.5-nhat-nguyet-tuan-ky',
    ]);

    // CodeRabbit [09]: Kình Dương MUST reject exc BEFORE evaluating Tuần/Triệt/Hóa Kỵ
    const tdSunMoonTriet = cloneWithPalaceOverride(tdSunMoonClean.sheet, 'Thiên Di', (p) => ({
      ...p,
      trietLo: true,
    }));
    expect(fivePalacesSourceReadings(tdSunMoonTriet.palace, tdSunMoonTriet.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.5-nhat-nguyet-tuan-ky',
    ]);
    for (const excPatch of [
      { trietLo: true },
      { tuanTrung: true },
      { minorStars: [makeStar('Văn Khúc', false, { sihuaTransform: 'Hóa Kỵ' })] },
    ] as Partial<WebPalaceViewModel>[]) {
      const blockedByKinh = cloneWithPalaceOverride(tdSunMoonClean.sheet, 'Thiên Di', (p) => ({
        ...p,
        ...excPatch,
        minorStars: [...(excPatch.minorStars ?? []), makeStar('Kình Dương', false)],
      }));
      expect(fivePalacesSourceReadings(blockedByKinh.palace, blockedByKinh.sheet)).toEqual([]);
    }

    // CodeRabbit [12]: Phụ Mẫu Xương–Khúc (II.5.2.18) rejects ALL 6 sát tinh
    const pmXuongKhuc = cloneWithPalaceOverride(baseSheet, 'Phụ Mẫu', (p) => ({
      ...p,
      voChinhDieu: true,
      tuanTrung: false,
      trietLo: false,
      majorStars: [],
      minorStars: [makeStar('Văn Xương', false), makeStar('Văn Khúc', false)],
      trangSinhLabel: 'Đế Vượng',
      thaiTueLabel: 'Thiếu Dương',
      bacSyLabel: 'Bác Sỹ',
    }));
    expect(fivePalacesSourceReadings(pmXuongKhuc.palace, pmXuongKhuc.sheet).map((n) => n.id)).toEqual([
      'TB-II.5.2.18-xuong-khuc',
    ]);
    for (const satStar of ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp']) {
      const blockedSat = cloneWithPalaceOverride(pmXuongKhuc.sheet, 'Phụ Mẫu', (p) => ({
        ...p,
        minorStars: [...p.minorStars, makeStar(satStar, false)],
      }));
      expect(
        fivePalacesSourceReadings(blockedSat.palace, blockedSat.sheet).map((n) => n.id),
        `${satStar} must block TB-II.5.2.18-xuong-khuc`,
      ).not.toContain('TB-II.5.2.18-xuong-khuc');
    }

    // CodeRabbit [21]: cloneWithPalaceOverride preserves branch-indexed palacesByBranch contract
    for (const sample of [tdTy, tdHoi, tdNgo, pmClean, tdSunMoonClean]) {
      expect(sample.sheet.palacesByBranch[sample.palace.branchIndex]).toBe(sample.palace);
      sample.sheet.palacesByBranch.forEach((palaceAtBranch, branchIdx) => {
        expect(palaceAtBranch.branchIndex).toBe(branchIdx);
        expect(palaceAtBranch.branchVi).toBe(BRANCHES_VI[branchIdx]);
      });
    }

    // (d) Companion flip: Huynh Đệ II.15.2.35 (Tử–Tả–Hữu) vs II.15.2.36 (+Tang Môn)
    const hdClean = cloneWithPalaceOverride(baseSheet, 'Huynh Đệ', (p) => ({
      ...p,
      branchIndex: 1,
      branchVi: 'Sửu',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Tử Vi', true, { brightness: 'Đắc' }), makeStar('Phá Quân', true, { brightness: 'Vượng' })],
      minorStars: [makeStar('Tả Phụ', false), makeStar('Hữu Bật', false)],
      trangSinhLabel: 'Đế Vượng',
    }));
    const hdCleanIds = fivePalacesSourceReadings(hdClean.palace, hdClean.sheet).map((n) => n.id);
    expect(hdCleanIds).toContain('TB-II.15.2.35-tu-vi-ta-huu');
    expect(hdCleanIds).not.toContain('TB-II.15.2.36-tu-vi-tang-ta-huu');

    const hdTang = cloneWithPalaceOverride(hdClean.sheet, 'Huynh Đệ', (p) => ({
      ...p,
      minorStars: [...p.minorStars, makeStar('Tang Môn', false)],
    }));
    const hdTangIds = fivePalacesSourceReadings(hdTang.palace, hdTang.sheet).map((n) => n.id);
    expect(hdTangIds).toContain('TB-II.15.2.36-tu-vi-tang-ta-huu');
    expect(hdTangIds).not.toContain('TB-II.15.2.35-tu-vi-ta-huu');

    // (e) VCD / borrowed major stars MUST NEVER trigger direct-resident major rules
    const pmVcd = cloneWithPalaceOverride(pmClean.sheet, 'Phụ Mẫu', (p) => ({
      ...p,
      voChinhDieu: true,
      majorStars: [],
      borrowedMajorStars: [makeStar('Tử Vi', true, { brightness: 'Miếu' })],
      minorStars: [],
    }));
    const vcdEval = evaluateFivePalaceReading(pmVcd.palace, pmVcd.sheet);
    expect(vcdEval.notes).toEqual([]);
    expect(vcdEval.vcdNoticeVi).toContain('Vô Chính Diệu');
    expect(vcdEval.abstentionVi).toContain('Vô Chính Diệu');

    // (e2) Branch flip on Phụ Mẫu Cơ–Nguyệt: Thân (Vượng) vs Dần (Hãm)
    const pmCoNguyetThan = cloneWithPalaceOverride(baseSheet, 'Phụ Mẫu', (p) => ({
      ...p,
      branchIndex: 8,
      branchVi: 'Thân',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [
        makeStar('Thiên Cơ', true, { brightness: 'Vượng' }),
        makeStar('Thái Âm', true, { brightness: 'Vượng' }),
      ],
      minorStars: [],
    }));
    const pmCoNguyetDan = cloneWithPalaceOverride(pmCoNguyetThan.sheet, 'Phụ Mẫu', (p) => ({
      ...p,
      branchIndex: 2,
      branchVi: 'Dần',
      majorStars: [
        makeStar('Thiên Cơ', true, { brightness: 'Hãm' }),
        makeStar('Thái Âm', true, { brightness: 'Hãm' }),
      ],
    }));
    expect(fivePalacesSourceReadings(pmCoNguyetThan.palace, pmCoNguyetThan.sheet).map((n) => n.id)).toEqual([
      'TB-II.5.2.6-co-nguyet-than',
    ]);
    expect(fivePalacesSourceReadings(pmCoNguyetDan.palace, pmCoNguyetDan.sheet).map((n) => n.id)).toEqual([
      'TB-II.5.2.6-co-nguyet-dan',
    ]);

    // (e3) Companion flip on Thiên Di Thiên Mã (10.24) -> +Hóa Lộc upgrades to Lộc Mã (10.29)
    const tdMaOnly = cloneWithPalaceOverride(baseSheet, 'Thiên Di', (p) => ({
      ...p,
      branchIndex: 2,
      branchVi: 'Dần',
      voChinhDieu: true,
      tuanTrung: false,
      trietLo: false,
      majorStars: [],
      minorStars: [makeStar('Thiên Mã', false)],
      trangSinhLabel: 'Tràng Sinh',
    }));
    expect(fivePalacesSourceReadings(tdMaOnly.palace, tdMaOnly.sheet).map((n) => n.id)).toEqual([
      'TB-II.10.24-thien-ma',
    ]);
    const tdLocMa = cloneWithPalaceOverride(tdMaOnly.sheet, 'Thiên Di', (p) => ({
      ...p,
      minorStars: [
        makeStar('Thiên Mã', false),
        makeStar('Thiên Khôi', false, { sihuaTransform: 'Hóa Lộc' }),
      ],
    }));
    const tdLocMaNotes = fivePalacesSourceReadings(tdLocMa.palace, tdLocMa.sheet);
    expect(tdLocMaNotes.map((n) => n.id)).toEqual(['TB-II.10.29-loc-ma']);
    expect(tdLocMaNotes[0]!.placementVi).toContain('Hóa Lộc');

    // (f) Unknown-hour & non-Nam-Phái silo abstention
    const unknownSheet = computeSheet({
      year: 1990,
      month: 5,
      day: 15,
      hour: 10,
      gender: 'male',
      hourCertaintyMode: 'UNKNOWN',
    });
    expect(unknownSheet.isInvariantMasked).toBe(true);
    for (const maskedPalace of unknownSheet.palacesByBranch) {
      expect(fivePalacesSourceReadings(maskedPalace, unknownSheet)).toEqual([]);
    }
    const maskedWithNamedPalace = evaluateFivePalaceReading(pmClean.palace, {
      ...pmClean.sheet,
      isInvariantMasked: true,
    });
    expect(maskedWithNamedPalace.notes).toEqual([]);
    expect(maskedWithNamedPalace.abstentionVi).toContain('Chưa xác định rõ giờ sinh');

    const toanThuSheet = { ...pmClean.sheet, silo: 'toan-thu' as const };
    const toanThuEval = evaluateFivePalaceReading(pmClean.palace, toanThuSheet);
    expect(toanThuEval.notes).toEqual([]);
    expect(toanThuEval.abstentionVi).toContain('Nam Phái');

    // (g) Giao Hữu alias normalizes cleanly to Nô Bộc & keeps separate Toàn Thư divergence note
    const nbAlias = cloneWithPalaceOverride(baseSheet, 'Nô Bộc', (p) => ({
      ...p,
      palaceName: 'Giao Hữu',
      tuanTrung: false,
      trietLo: false,
      majorStars: [],
      minorStars: [makeStar('Lộc Tồn', false)],
    }));
    const nbNotes = fivePalacesSourceReadings(nbAlias.palace, nbAlias.sheet);
    expect(nbNotes.map((n) => n.id)).toContain('TB-II.9.2.3-loc-ton');
    expect(nbNotes.find((n) => n.id === 'TB-II.9.2.3-loc-ton')?.toanThuNoteVi).toContain('Toàn Thư');
  });

  it('verifies all 13 new Wave 3 sections (Thiên Tướng, Thất Sát, Hóa Kỵ across 5 palaces) with counterfactual flips', () => {
    const baseSheet = computeSheet({ year: 1990, month: 5, day: 15, hour: 10, gender: 'male' });

    const makeCleanPalace = (
      palaceName: FivePalaceName,
      branchVi: (typeof BRANCHES_VI)[number],
      majors: WebStarViewModel[],
      minors: WebStarViewModel[] = [],
      extra?: Partial<WebPalaceViewModel>,
    ) => {
      const branchIndex = BRANCHES_VI.indexOf(branchVi);
      return cloneWithPalaceOverride(baseSheet, palaceName, (p) => ({
        ...p,
        branchIndex,
        branchVi,
        voChinhDieu: majors.length === 0,
        tuanTrung: false,
        trietLo: false,
        majorStars: majors,
        minorStars: minors,
        trangSinhLabel: 'Đế Vượng',
        thaiTueLabel: 'Thiếu Dương',
        bacSyLabel: 'Bác Sỹ',
        ...extra,
      }));
    };

    const expectExact = (
      palaceName: FivePalaceName,
      branchVi: (typeof BRANCHES_VI)[number],
      majors: WebStarViewModel[],
      expectedIds: string[],
      minors: WebStarViewModel[] = [],
    ) => {
      const { sheet, palace } = makeCleanPalace(palaceName, branchVi, majors, minors);
      const notes = fivePalacesSourceReadings(palace, sheet);
      expect(notes.map((n) => n.id)).toEqual(expectedIds);
      for (const n of notes) {
        for (const f of [n.term, n.placementVi, n.meaningVi, n.practicalCueVi, n.flipConditionVi, n.sourceVi, n.toanThuNoteVi ?? '']) {
          expect(FORBIDDEN_TOKENS_RE.test(f), `Forbidden token in ${n.id}: ${f}`).toBe(false);
          if (palaceName === 'Tử Tức' || palaceName === 'Huynh Đệ') {
            expect(EXTRA_SAFETY_TOKENS_RE.test(f), `Extra safety token in ${n.id}: ${f}`).toBe(false);
          }
        }
      }
      return notes;
    };

    // 1) Phụ Mẫu: II.5.2.11 Thiên Tướng, II.5.2.13 Thất Sát, II.5.2.25 Hóa Kỵ
    expectExact('Phụ Mẫu', 'Tỵ', [makeStar('Thiên Tướng', true, { brightness: 'Đắc' })], ['TB-II.5.2.11-tuong-dac']);
    expectExact('Phụ Mẫu', 'Mão', [makeStar('Thiên Tướng', true, { brightness: 'Hãm' })], ['TB-II.5.2.11-tuong-ham']);
    expectExact('Phụ Mẫu', 'Dần', [makeStar('Thất Sát', true, { brightness: 'Miếu' })], ['TB-II.5.2.13-sat-dan-than']);
    expectExact('Phụ Mẫu', 'Tý', [makeStar('Thất Sát', true, { brightness: 'Vượng' })], ['TB-II.5.2.13-sat-ty-ngo']);
    expectExact('Phụ Mẫu', 'Thìn', [makeStar('Thất Sát', true, { brightness: 'Hãm' })], ['TB-II.5.2.13-sat-thin-tuat']);

    // II.5.2.25 positive exception Nhật–Nguyệt Sửu/Mùi + Hóa Kỵ vs general Hóa Kỵ
    const pmKyExcNotes = expectExact(
      'Phụ Mẫu',
      'Sửu',
      [
        makeStar('Thái Dương', true, { brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' }),
        makeStar('Thái Âm', true, { brightness: 'Đắc' }),
      ],
      ['TB-II.5.2.25-ky-nhat-nguyet'],
    );
    expect(pmKyExcNotes[0]!.flipConditionVi).toContain('Kình Dương');
    expect(pmKyExcNotes[0]!.flipConditionVi).not.toMatch(/nếu cung gặp[^;]*Hóa Kỵ/);
    expectExact(
      'Phụ Mẫu',
      'Sửu',
      [
        makeStar('Thái Dương', true, { brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' }),
        makeStar('Thái Âm', true, { brightness: 'Đắc' }),
      ],
      [],
      [makeStar('Kình Dương', false)],
    );
    expectExact(
      'Phụ Mẫu',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.5.2.25-hoa-ky'],
    );
    // Xương/Khúc longevity clause excluded cleanly
    expectExact(
      'Phụ Mẫu',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      [makeStar('Văn Xương', false)],
    );

    // 2) Nô Bộc: II.9.2.5 Hóa Kỵ (blocked by Kình Dương / Đà La / Tuần / Triệt)
    expectExact(
      'Nô Bộc',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.9.2.5-hoa-ky'],
    );
    expectExact(
      'Nô Bộc',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      [makeStar('Đà La', false)],
    );
    expectExact(
      'Nô Bộc',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      [makeStar('Kình Dương', false)],
    );
    const nbAliasKy = makeCleanPalace(
      'Nô Bộc',
      'Tý',
      [makeStar('Cự Môn', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      { palaceName: 'Giao Hữu' },
    );
    expect(fivePalacesSourceReadings(nbAliasKy.palace, nbAliasKy.sheet).map((n) => n.id)).toEqual([
      'TB-II.9.2.5-hoa-ky',
    ]);

    // 3) Thiên Di: II.10.11 Thiên Tướng, II.10.13 Thất Sát, II.10.22 Hóa Kỵ
    expectExact('Thiên Di', 'Hợi', [makeStar('Thiên Tướng', true, { brightness: 'Đắc' })], ['TB-II.10.11-tuong-dac']);
    expectExact('Thiên Di', 'Dậu', [makeStar('Thiên Tướng', true, { brightness: 'Hãm' })], ['TB-II.10.11-tuong-ham']);
    const tdTuongTuan = makeCleanPalace('Thiên Di', 'Hợi', [makeStar('Thiên Tướng', true, { brightness: 'Đắc' })], [], {
      tuanTrung: true,
    });
    expect(fivePalacesSourceReadings(tdTuongTuan.palace, tdTuongTuan.sheet)).toEqual([]);
    expectExact('Thiên Di', 'Thân', [makeStar('Thất Sát', true, { brightness: 'Miếu' })], ['TB-II.10.13-sat-dan-than']);
    expectExact('Thiên Di', 'Ngọ', [makeStar('Thất Sát', true, { brightness: 'Vượng' })], ['TB-II.10.13-sat-ty-ngo']);
    expectExact('Thiên Di', 'Tuất', [makeStar('Thất Sát', true, { brightness: 'Hãm' })], ['TB-II.10.13-sat-thin-tuat']);
    expectExact(
      'Thiên Di',
      'Dần',
      [makeStar('Liêm Trinh', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.10.22-hoa-ky'],
    );
    // Avoid overlap with 10.5 Nhật–Nguyệt–Kỵ & 10.30 Tuế–Đà–Kỵ
    expectExact(
      'Thiên Di',
      'Mùi',
      [
        makeStar('Thái Dương', true, { brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' }),
        makeStar('Thái Âm', true, { brightness: 'Đắc' }),
      ],
      ['TB-II.10.5-nhat-nguyet-tuan-ky'],
    );
    expectExact(
      'Thiên Di',
      'Dần',
      [makeStar('Liêm Trinh', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.10.30-tue-da-ky'],
      [makeStar('Thái Tuế', false), makeStar('Đà La', false)],
    );

    // 4) Tử Tức: II.13.3.11 Thiên Tướng, II.13.3.13 Thất Sát, II.13.3.24 Hóa Kỵ
    expectExact('Tử Tức', 'Sửu', [makeStar('Thiên Tướng', true, { brightness: 'Đắc' })], ['TB-II.13.3.11-tuong-dac']);
    expectExact('Tử Tức', 'Mão', [makeStar('Thiên Tướng', true, { brightness: 'Hãm' })], ['TB-II.13.3.11-tuong-ham']);
    expectExact(
      'Tử Tức',
      'Dần',
      [makeStar('Vũ Khúc', true, { brightness: 'Đắc' }), makeStar('Thiên Tướng', true, { brightness: 'Đắc' })],
      ['TB-II.13.3.11-vu-tuong'],
    );
    expectExact('Tử Tức', 'Dần', [makeStar('Thất Sát', true, { brightness: 'Miếu' })], ['TB-II.13.3.13-sat-dan-than']);
    expectExact('Tử Tức', 'Tý', [makeStar('Thất Sát', true, { brightness: 'Vượng' })], ['TB-II.13.3.13-sat-ty-ngo']);
    expectExact('Tử Tức', 'Thìn', [makeStar('Thất Sát', true, { brightness: 'Hãm' })], ['TB-II.13.3.13-sat-thin-tuat']);
    expectExact(
      'Tử Tức',
      'Sửu',
      [makeStar('Liêm Trinh', true, { brightness: 'Lợi' }), makeStar('Thất Sát', true, { brightness: 'Đắc' })],
      ['TB-II.13.3.13-liem-sat'],
    );
    expectExact(
      'Tử Tức',
      'Mão',
      [makeStar('Vũ Khúc', true, { brightness: 'Bình' }), makeStar('Thất Sát', true, { brightness: 'Đắc' })],
      ['TB-II.13.3.13-vu-sat'],
    );
    expectExact(
      'Tử Tức',
      'Tý',
      [makeStar('Thiên Đồng', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.13.3.24-hoa-ky'],
    );
    const ttKyBlocked = makeCleanPalace(
      'Tử Tức',
      'Tý',
      [makeStar('Thiên Đồng', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      { tuanTrung: true },
    );
    expect(fivePalacesSourceReadings(ttKyBlocked.palace, ttKyBlocked.sheet)).toEqual([]);

    // 5) Huynh Đệ: II.15.2.11 Thiên Tướng, II.15.2.13 Thất Sát, II.15.2.21 Hóa Kỵ
    expectExact('Huynh Đệ', 'Mùi', [makeStar('Thiên Tướng', true, { brightness: 'Đắc' })], ['TB-II.15.2.11-tuong-dac']);
    expectExact('Huynh Đệ', 'Dậu', [makeStar('Thiên Tướng', true, { brightness: 'Hãm' })], ['TB-II.15.2.11-tuong-ham']);
    expectExact(
      'Huynh Đệ',
      'Thân',
      [makeStar('Vũ Khúc', true, { brightness: 'Đắc' }), makeStar('Thiên Tướng', true, { brightness: 'Đắc' })],
      ['TB-II.15.2.11-vu-tuong'],
    );
    expectExact('Huynh Đệ', 'Thân', [makeStar('Thất Sát', true, { brightness: 'Miếu' })], ['TB-II.15.2.13-sat-dan-than']);
    expectExact('Huynh Đệ', 'Ngọ', [makeStar('Thất Sát', true, { brightness: 'Vượng' })], ['TB-II.15.2.13-sat-ty-ngo']);
    expectExact('Huynh Đệ', 'Tuất', [makeStar('Thất Sát', true, { brightness: 'Hãm' })], ['TB-II.15.2.13-sat-thin-tuat']);
    expectExact(
      'Huynh Đệ',
      'Dậu',
      [makeStar('Vũ Khúc', true, { brightness: 'Bình' }), makeStar('Thất Sát', true, { brightness: 'Đắc' })],
      ['TB-II.15.2.13-vu-sat'],
    );
    expectExact(
      'Huynh Đệ',
      'Tý',
      [makeStar('Thiên Đồng', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      ['TB-II.15.2.21-hoa-ky'],
    );
    const hdKyBlocked = makeCleanPalace(
      'Huynh Đệ',
      'Tý',
      [makeStar('Thiên Đồng', true, { brightness: 'Vượng', sihuaTransform: 'Hóa Kỵ' })],
      [],
      { trietLo: true },
    );
    expect(fivePalacesSourceReadings(hdKyBlocked.palace, hdKyBlocked.sheet)).toEqual([]);
  });

  it('renders data-testid="palace-grounded-tan-bien" in PalaceDetailContent with >=44px summary, collapsible details, and excludes Tật Ách', () => {
    const baseSheet = computeSheet({ year: 1990, month: 5, day: 15, hour: 10, gender: 'male' });

    // Positive render on Phụ Mẫu (Tử Vi Ngọ) with Toàn Thư variant note inside collapsible <details>
    const pmCase = cloneWithPalaceOverride(baseSheet, 'Phụ Mẫu', (p) => ({
      ...p,
      branchIndex: 6,
      branchVi: 'Ngọ',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Tử Vi', true, { brightness: 'Miếu' })],
      minorStars: [],
    }));
    const { container } = render(
      <PalaceDetailContent palace={pmCase.palace} sheet={pmCase.sheet} readingMode="plain" />,
    );
    const section = screen.getByTestId('palace-grounded-tan-bien');
    expect(section.textContent).toContain('Đối chiếu Tân Biên (Phụ Mẫu)');
    expect(section.textContent).toContain('Tử Vi đơn thủ (Ngọ)');
    expect(section.textContent).toContain('Tử Vi Đẩu Số Tân Biên, phần II, mục 5.2.1 (L7484).');
    expect(section.textContent).toContain('Điều kiện làm đổi lời luận:');
    expect(section.textContent).toContain('Dị bản Toàn Thư');
    const summary = section.querySelector('details > summary') as HTMLElement | null;
    expect(summary).not.toBeNull();
    expect(summary!.style.minHeight).toBe('44px');
    expect(container.querySelectorAll('[data-testid="palace-grounded-tan-bien"]')).toHaveLength(1);
    cleanup();

    // Tật Ách MUST NEVER render palace-grounded-tan-bien
    const tatAch = findPalace(baseSheet, 'Tật Ách');
    render(<PalaceDetailContent palace={tatAch} sheet={baseSheet} readingMode="plain" />);
    expect(screen.queryByTestId('palace-grounded-tan-bien')).toBeNull();
    cleanup();

    // Toàn Thư silo abstention renders cleanly with zero rule cards
    const toanThuSheet = { ...pmCase.sheet, silo: 'toan-thu' as const };
    render(<PalaceDetailContent palace={pmCase.palace} sheet={toanThuSheet} readingMode="expert" />);
    const abstainSection = screen.getByTestId('palace-grounded-tan-bien');
    expect(within(abstainSection).getByTestId('palace-grounded-abstention').textContent).toContain(
      'chỉ áp dụng riêng trên hệ Nam Phái',
    );
    expect(abstainSection.querySelectorAll('[data-rule-id]')).toHaveLength(0);
    cleanup();

    // DOM verification on newly integrated Wave 3 rules (Phụ Mẫu II.5.2.25 Nhật–Nguyệt–Kỵ & Tử Tức II.13.3.13)
    const pmKyDom = cloneWithPalaceOverride(baseSheet, 'Phụ Mẫu', (p) => ({
      ...p,
      branchIndex: 1,
      branchVi: 'Sửu',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [
        makeStar('Thái Dương', true, { brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' }),
        makeStar('Thái Âm', true, { brightness: 'Đắc' }),
      ],
      minorStars: [],
      trangSinhLabel: 'Đế Vượng',
      thaiTueLabel: 'Thiếu Dương',
      bacSyLabel: 'Bác Sỹ',
    }));
    render(<PalaceDetailContent palace={pmKyDom.palace} sheet={pmKyDom.sheet} readingMode="plain" />);
    const pmKySection = screen.getByTestId('palace-grounded-tan-bien');
    expect(pmKySection.querySelector('[data-rule-id="TB-II.5.2.25-ky-nhat-nguyet"]')).not.toBeNull();
    expect(pmKySection.textContent).toContain('mục 5.2.25');
    expect(FORBIDDEN_TOKENS_RE.test(pmKySection.textContent ?? '')).toBe(false);
    cleanup();

    const ttSatDom = cloneWithPalaceOverride(baseSheet, 'Tử Tức', (p) => ({
      ...p,
      branchIndex: 2,
      branchVi: 'Dần',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [makeStar('Thất Sát', true, { brightness: 'Miếu' })],
      minorStars: [],
      trangSinhLabel: 'Đế Vượng',
      thaiTueLabel: 'Thiếu Dương',
      bacSyLabel: 'Bác Sỹ',
    }));
    render(<PalaceDetailContent palace={ttSatDom.palace} sheet={ttSatDom.sheet} readingMode="plain" />);
    const ttSatSection = screen.getByTestId('palace-grounded-tan-bien');
    expect(ttSatSection.querySelector('[data-rule-id="TB-II.13.3.13-sat-dan-than"]')).not.toBeNull();
    expect(ttSatSection.textContent).toContain('mục 13.3.13');
    expect(FORBIDDEN_TOKENS_RE.test(ttSatSection.textContent ?? '')).toBe(false);
    expect(EXTRA_SAFETY_TOKENS_RE.test(ttSatSection.textContent ?? '')).toBe(false);
    cleanup();
  });
});
