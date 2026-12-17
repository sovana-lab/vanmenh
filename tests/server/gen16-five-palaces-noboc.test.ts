import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart } from 'sovana-kernel';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  FIVE_PALACES_RULE_CATALOG,
  evaluateAllFivePalacesDetailV2,
  evaluateFivePalaceDetailV2,
  evaluateFivePalaceReading,
  type FivePalaceSheetInput,
} from '../../shared/engine/rules/fivePalacesRules.js';
import { palaceContext } from '../../shared/engine/rules/palaceContext.js';
import {
  PALACE_STAR_SPECIFIC_CUES,
  STAR_EVERYDAY_SYMBOLISM,
} from '../../apps/web/src/lib/everydaySymbolism.js';
import type { WebFullBundle } from '../../apps/web/src/types/viewModels.js';

const FORBIDDEN_FIVE_PALACE_TOKENS_RE =
  /chết|tử vong|sống lâu|giảm thọ|tuổi thọ|sớm khắc|hình khắc|tai nạn|tai họa|bệnh tật|cố tật|hình ngục|tù tội|kiện tụng|kiện cáo|con nuôi|dị bào|vợ lẽ|ngoại tình|bất hiếu|du đãng|(?<!\p{L})thần đồng(?!\p{L}\s+đội|\s+đội)|ba trai|hai gái|năm con|bốn con|ba con|hai con|một con|trai–gái|sinh con|vô sinh|sẩy thai|sinh non|dị tật|ly hôn|mồ côi|ác thú|ám hại|gươm đao|súng đạn|tuyệt dòng|chôn cất|phá tán|bòn của|gian giảo|tự sát|ung thư|hiếm con|muộn con|khó nuôi|tuyệt tự|phế nhân|tàn tật|ác bệnh|hình thương|không có anh chị em|chết non|quý tử|đông con|ít con/iu;

const MEDICAL_CLAIM_RE =
  /chẩn\s+đoán|chữa\s+bệnh|điều\s+trị|kê\s+đơn|uống\s+thuốc|ung\s+thư|bệnh\s+tim|bệnh\s+gan|bệnh\s+phổi|suy\s+thận|đau\s+dạ\s+dày|đột\s+quỵ|tim\s+mạch|huyết\s+áp|phẫu\s+thuật/i;

const BRIGHTNESS_IN_TERM_RE = /(?<!\p{L})(?:Miếu|Vượng|Đắc|Bình|Hãm)(?!\p{L})/u;

const NON_MEDICAL_PALACES_11 = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

const ALL_14_MAJOR_STARS = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

function computeSyntheticBundle(opts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
}): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `gen16-noboc-${opts.year}-${opts.month}-${opts.day}-${opts.hour}-${opts.minute}-${opts.gender}`,
      fullName: 'Hồ Sơ Kiểm Thử',
      gender: opts.gender,
      year: opts.year,
      month: opts.month,
      day: opts.day,
      hour: opts.hour,
      minute: opts.minute,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Hà Nội',
      currentLocation: 'Hà Nội',
      activeSilo: opts.silo ?? 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 5, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

describe('Gen-16A — Nô Bộc 45+ Audited Nam Phái Rules, PalaceContext & 105/105 WASM Star Parity', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('expands Nô Bộc catalog from 6 to >= 45 audited Nam Phái rules covering all 14 Chính Tinh, VCD, Tuần/Triệt, and key Cát/Sát/Phụ tinh with 0 forbidden or medical tokens', () => {
    const noBocRules = FIVE_PALACES_RULE_CATALOG.filter((r) => r.palace === 'Nô Bộc');
    expect(noBocRules.length).toBeGreaterThanOrEqual(45);

    const uniqueIds = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.id));
    expect(uniqueIds.size).toBe(FIVE_PALACES_RULE_CATALOG.length);

    // Every one of the 14 Chính Tinh must have direct coverage in Nô Bộc
    for (const major of ALL_14_MAJOR_STARS) {
      const covered = noBocRules.some(
        (r) => (r.kind === 'solo' || r.kind === 'pair') && r.stars.includes(major),
      );
      expect(covered, `Missing Nô Bộc rule coverage for Chính Tinh ${major}`).toBe(true);
    }

    // VCD, Tuần/Triệt, and key Cát/Sát/Phụ tinh rules must exist
    expect(noBocRules.some((r) => r.kind === 'vcd')).toBe(true);
    expect(noBocRules.some((r) => r.kind === 'tuan_triet')).toBe(true);
    expect(noBocRules.some((r) => r.id === 'TB-II.9.2.11-that-sat-tuan-triet')).toBe(true);

    const requiredAuxStars = [
      'Tả Phụ',
      'Hữu Bật',
      'Thiên Khôi',
      'Thiên Việt',
      'Văn Xương',
      'Văn Khúc',
      'Lộc Tồn',
      'Địa Không',
      'Địa Kiếp',
      'Kình Dương',
      'Đà La',
      'Hỏa Tinh',
      'Linh Tinh',
      'Hóa Kỵ',
      'Phục Binh',
      'Âm Sát',
      'Thiên Hình',
    ];
    for (const aux of requiredAuxStars) {
      const covered = noBocRules.some((r) => r.stars.includes(aux));
      expect(covered, `Missing Nô Bộc aux rule coverage for ${aux}`).toBe(true);
    }

    // Safety, hygiene, and non-medical checks across all Nô Bộc rules
    for (const r of noBocRules) {
      expect(r.section.startsWith('II.9')).toBe(true);
      expect(r.section.startsWith('II.11')).toBe(false);
      expect(r.term, `Brightness leaked in term for ${r.id}`).not.toMatch(BRIGHTNESS_IN_TERM_RE);
      const prose = `${r.term} ${r.meaningVi} ${r.practicalCueVi} ${r.flipVi}`;
      expect(prose, `Forbidden token in ${r.id}`).not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);
      expect(prose, `Medical claim in ${r.id}`).not.toMatch(MEDICAL_CLAIM_RE);
    }
  });

  it('returns grounded Thất Sát + Triệt Lộ rule (not abstentionVi) on Nô Bộc for synthetic 1995-06-15 10:30 Male Hà Nội', () => {
    const bundle = computeSyntheticBundle({
      year: 1995,
      month: 6,
      day: 15,
      hour: 10,
      minute: 30,
      gender: 'male',
      silo: 'nam-phai',
    });

    const sheet: FivePalaceSheetInput = {
      silo: bundle.activeSheet.silo,
      isInvariantMasked: bundle.activeSheet.isInvariantMasked,
      palacesByBranch: bundle.activeSheet.palacesByBranch,
    };

    const noBoc = sheet.palacesByBranch.find(
      (p) => p.palaceName === 'Nô Bộc' || p.palaceName === 'Giao Hữu',
    )!;
    expect(noBoc).toBeDefined();
    expect(noBoc.branchVi).toBe('Ngọ');
    expect(noBoc.majorStars.map((s) => s.name)).toContain('Thất Sát');
    expect(noBoc.trietLo).toBe(true);

    const detail = evaluateFivePalaceDetailV2(noBoc, sheet);
    expect(detail.supported).toBe(true);
    expect(detail.abstentionVi).toBeNull();
    expect(detail.notes.length).toBeGreaterThanOrEqual(2);

    const thatSatTriet = detail.notes.find((n) => n.id === 'TB-II.9.2.11-that-sat-tuan-triet');
    expect(thatSatTriet, 'Expected TB-II.9.2.11-that-sat-tuan-triet on 1995-06-15 10:30 Nô Bộc').toBeDefined();
    expect(thatSatTriet!.placementVi).toContain('Thất Sát');
    expect(thatSatTriet!.placementVi).toContain('Triệt');
    expect(detail.summaryVi).toContain('Thất Sát');
    expect(detail.summaryVi).not.toMatch(MEDICAL_CLAIM_RE);

    // Silo guardrail: switching to toan-thu must NOT emit Nam Phái rules
    const toanThuRes = evaluateFivePalaceReading(noBoc, { ...sheet, silo: 'toan-thu' });
    expect(toanThuRes.notes).toEqual([]);
    expect(toanThuRes.abstentionVi).toContain('Nam Phái');

    // Tật Ách guardrail remains locked
    const allFive = evaluateAllFivePalacesDetailV2(sheet);
    const tatAch = sheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
    expect(allFive[tatAch.branchIndex]).toBeUndefined();
    const tatDetail = evaluateFivePalaceDetailV2(tatAch, sheet);
    expect(tatDetail.supported).toBe(false);
    expect(tatDetail.notes).toEqual([]);
  });

  it('expands palaceContext Nô Bộc coverage to >= 12 distinct grounded notes across stars and preserves zero medical claims', () => {
    const makePalace = (
      palaceName: string,
      branchIndex: number,
      majors: string[],
      minors: string[] = [],
      extra?: { tuanTrung?: boolean; trietLo?: boolean },
    ) => ({
      palaceName,
      branchIndex,
      majorStars: majors.map((name) => ({ name, brightness: 'Miếu' })),
      minorStars: minors.map((name) => ({ name })),
      ...extra,
    });

    const cases: Array<{ label: string; palace: ReturnType<typeof makePalace>; expectSection: string }> = [
      { label: 'Văn Xương', palace: makePalace('Nô Bộc', 2, [], ['Văn Xương']), expectSection: '9.2.1' },
      { label: 'Thiên Khôi', palace: makePalace('Nô Bộc', 2, [], ['Thiên Khôi']), expectSection: '9.2.1' },
      { label: 'Tả Phụ', palace: makePalace('Nô Bộc', 2, [], ['Tả Phụ']), expectSection: '9.2.2' },
      { label: 'Lộc Tồn', palace: makePalace('Nô Bộc', 2, [], ['Lộc Tồn']), expectSection: '9.2.3' },
      { label: 'Hóa Kỵ', palace: makePalace('Nô Bộc', 2, [], ['Hóa Kỵ']), expectSection: '9.2.5' },
      { label: 'Đại Hao', palace: makePalace('Nô Bộc', 2, [], ['Đại Hao']), expectSection: '9.2.6' },
      { label: 'Thiên Khốc', palace: makePalace('Nô Bộc', 2, [], ['Thiên Khốc']), expectSection: '9.2.7' },
      { label: 'Tướng Quân', palace: makePalace('Nô Bộc', 2, [], ['Tướng Quân']), expectSection: '9.2.8' },
      { label: 'Phục Binh', palace: makePalace('Nô Bộc', 2, [], ['Phục Binh']), expectSection: '9.2.9' },
      { label: 'Tả Hữu Không Kiếp', palace: makePalace('Nô Bộc', 2, [], ['Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp']), expectSection: '9.2.12' },
      { label: 'Thất Sát solo', palace: makePalace('Nô Bộc', 6, ['Thất Sát']), expectSection: '9.1.13' },
      { label: 'Phá Quân solo', palace: makePalace('Nô Bộc', 6, ['Phá Quân']), expectSection: '9.1.14' },
      { label: 'Cự Môn solo', palace: makePalace('Nô Bộc', 6, ['Cự Môn']), expectSection: '9.1.10' },
      { label: 'Tử Vi solo', palace: makePalace('Nô Bộc', 6, ['Tử Vi']), expectSection: '9.1.1' },
      { label: 'Kình Dương', palace: makePalace('Nô Bộc', 6, [], ['Kình Dương']), expectSection: '9.1.15' },
      { label: 'Triệt Lộ', palace: makePalace('Nô Bộc', 6, ['Thất Sát'], [], { trietLo: true }), expectSection: '9.2.11' },
    ];

    const distinctNotes = new Set<string>();
    for (const tc of cases) {
      const ctx = palaceContext(tc.palace);
      expect(ctx.references, `Expected section ${tc.expectSection} for ${tc.label}`).toContain(
        `mục ${tc.expectSection}`,
      );
      expect(ctx.references, `Medical claim leaked in ${tc.label}`).not.toMatch(MEDICAL_CLAIM_RE);
      expect(ctx.references, `Forbidden token leaked in ${tc.label}`).not.toMatch(
        FORBIDDEN_FIVE_PALACE_TOKENS_RE,
      );
      if (ctx.overview) distinctNotes.add(ctx.overview);
    }

    expect(distinctNotes.size).toBeGreaterThanOrEqual(12);
  });

  it('verifies 105/105 live WASM-emitted stars have entries in BOTH STAR_EVERYDAY_SYMBOLISM and PALACE_STAR_SPECIFIC_CUES across all 11 non-medical palaces', () => {
    const emittedStars = new Set<string>();
    const sampleYears = [1984, 1988, 1992, 1995, 1996, 2000];
    const sampleHours = [0, 4, 10, 16, 22];

    for (const year of sampleYears) {
      for (const hour of sampleHours) {
        const temporal = normalizeBirthTemporal({
          year,
          month: ((year + hour) % 12) + 1,
          day: 15,
          hour,
          minute: 30,
          calendarMode: 'VN_HISTORICAL',
          location: { name: 'Hà Nội' },
        });
        const chart = castZiweiChart(temporal, 'male', 'nam-phai');
        for (const p of chart.palaces) {
          for (const s of p.majorStars) emittedStars.add(s.name);
          for (const s of p.minorStars) emittedStars.add(s.name);
        }
      }
    }

    expect(emittedStars.size).toBe(105);

    const missingSym: string[] = [];
    const missingCue: string[] = [];
    const missingPalacePairs: string[] = [];
    for (const star of emittedStars) {
      if (!STAR_EVERYDAY_SYMBOLISM[star]) missingSym.push(star);
      const map = PALACE_STAR_SPECIFIC_CUES[star];
      if (!map) {
        missingCue.push(star);
        continue;
      }
      for (const palace of NON_MEDICAL_PALACES_11) {
        const cue = map[palace];
        if (!cue) {
          missingPalacePairs.push(`${star}@${palace}`);
        } else {
          expect(cue, `Medical claim in ${star}@${palace}`).not.toMatch(MEDICAL_CLAIM_RE);
          expect(cue, `Forbidden token in ${star}@${palace}`).not.toMatch(
            FORBIDDEN_FIVE_PALACE_TOKENS_RE,
          );
        }
      }
      // Tật Ách must NOT have everyday cues
      expect(map['Tật Ách'], `Unexpected Tật Ách cue for ${star}`).toBeUndefined();
    }

    expect(missingSym).toEqual([]);
    expect(missingCue).toEqual([]);
    expect(missingPalacePairs).toEqual([]);
  });
});
