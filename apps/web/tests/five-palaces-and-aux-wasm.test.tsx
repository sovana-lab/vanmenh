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
  nextSheet.palacesByBranch[idx] = updated;
  return { sheet: nextSheet, palace: updated };
}

describe('Five Non-Default Palaces Tân Biên Readings & Auxiliary Scope Verification (Real WASM + DOM)', () => {
  it('enforces catalog safety invariants: 194 rules across 93 safe sections, zero II.11/bi_chan/forbidden tokens', () => {
    expect(FIVE_PALACES_RULE_CATALOG.length).toBe(194);
    const uniqueIds = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.id));
    expect(uniqueIds.size).toBe(FIVE_PALACES_RULE_CATALOG.length);

    const uniqueSections = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.section));
    expect(uniqueSections.size).toBe(93);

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
    }

    for (const p of FIVE_PALACES) {
      expect(byPalace.get(p) ?? 0).toBeGreaterThanOrEqual(5);
    }

    // Auxiliary rules safety guard
    expect(auxiliaryRules.some((r) => r.section === '14.43' || r.section === '15.2.41')).toBe(false);
    expect(auxiliaryRules.some((r) => r.palace === 'Tật Ách' || r.section.startsWith('11.'))).toBe(false);
  });

  it('sweeps 120 real WASM Nam Phái charts: hits all 5 palaces, 0 Tật Ách rules, 0 VCD major leaks, 0 forbidden tokens', () => {
    const hitsByPalace = new Map<FivePalaceName, Set<string>>(
      FIVE_PALACES.map((p) => [p, new Set<string>()]),
    );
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
  });
});
