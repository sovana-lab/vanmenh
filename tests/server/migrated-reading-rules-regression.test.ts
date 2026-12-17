import { beforeAll, describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  buildReadingDocumentForBundle,
  buildReadingEvidencePacket,
} from '../../api/_lib/readingEvidenceBuilder.js';
import type { TopicPalaceInput } from '../../shared/engine/helpers/palaceHelpers.js';
import {
  FIVE_PALACES_RULE_CATALOG,
  evaluateAllFivePalacesDetailV2,
  evaluateFivePalaceDetailV2,
  type FivePalaceName,
  type FivePalaceSheetInput,
} from '../../shared/engine/rules/fivePalacesRules.js';
import {
  buildTanBienBirthContext,
  lookupTanBienNapAm,
} from '../../shared/engine/rules/tanBienExpandedRules.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';
import type { WebFullBundle } from '../../apps/web/src/types/viewModels.js';

const FORBIDDEN_FIVE_PALACE_TOKENS_RE =
  /chết|tử vong|sống lâu|giảm thọ|tuổi thọ|sớm khắc|hình khắc|tai nạn|tai họa|bệnh tật|cố tật|hình ngục|tù tội|kiện tụng|kiện cáo|con nuôi|dị bào|vợ lẽ|ngoại tình|bất hiếu|du đãng|\bthần đồng\b|ba trai|hai gái|năm con|bốn con|ba con|hai con|một con|trai–gái|sinh con|vô sinh|sẩy thai|sinh non|dị tật|ly hôn|mồ côi|ác thú|ám hại|gươm đao|súng đạn|tuyệt dòng|chôn cất|phá tán|bòn của|gian giảo|tự sát|ung thư|hiếm con|muộn con|khó nuôi|tuyệt tự|phế nhân|tàn tật|ác bệnh|hình thương|không có anh chị em|chết non|quý tử|đông con|ít con/i;

const MEDICAL_CLAIM_RE =
  /chẩn\s+đoán|chữa\s+bệnh|điều\s+trị|kê\s+đơn|uống\s+thuốc|ung\s+thư|bệnh\s+tim|bệnh\s+gan|bệnh\s+phổi|suy\s+thận|đau\s+dạ\s+dày|đột\s+quỵ/i;

const FIVE_PALACES: readonly FivePalaceName[] = [
  'Phụ Mẫu',
  'Nô Bộc',
  'Thiên Di',
  'Tử Tức',
  'Huynh Đệ',
];

const ALL_30_NAP_AM = [
  'Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim',
  'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy',
  'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Dịch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc',
  'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy',
] as const;

function computeBundle(opts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'male' | 'female';
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  targetYear?: number;
  hourCertaintyMode?: 'EXACT_TIME' | 'UNKNOWN';
}): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `mig-reg-${opts.year}-${opts.month}-${opts.day}-${opts.hour}-${opts.gender}`,
      fullName: 'Kiểm Thử Quy Tắc',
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
      targetYear: opts.targetYear ?? 2026,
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
  return res.bundle as WebFullBundle;
}

describe('Migrated Client Rule-Engine Regressions Locked in shared/engine/ (Server-Only)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  // =========================================================================
  // 1. Five-palaces 120-chart real-WASM sweep + VCD & counterfactual flips
  // =========================================================================
  it('1. Five-palaces (evaluateAllFivePalacesDetailV2): 120-chart real-WASM sweep with 0 Tật Ách/medical leaks, VCD discipline, and counterfactual flips', () => {
    // Catalog safety invariants (Gen-16A expanded Nô Bộc to 45+ audited Nam Phái rules)
    expect(FIVE_PALACES_RULE_CATALOG.length).toBeGreaterThanOrEqual(270);
    for (const r of FIVE_PALACES_RULE_CATALOG) {
      expect(FIVE_PALACES).toContain(r.palace);
      expect(r.section.startsWith('II.11')).toBe(false);
      expect(r.section).not.toBe('II.13.3.46');
      expect(r.section.startsWith('II.5.1')).toBe(false);
      expect(r.section).not.toBe('II.13.1');
      expect(r.section).not.toBe('II.15.1');
      expect(r.section).not.toBe('II.14.43');
      expect(r.section).not.toBe('II.15.2.41');
      const text = `${r.term} ${r.meaningVi} ${r.practicalCueVi}`;
      expect(text, `Forbidden token in ${r.id}`).not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);
    }

    const years = [1986, 1990, 1994, 1998, 2002];
    const months = [2, 8];
    const hours = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]; // 5 * 2 * 12 = 120 charts

    const hitsByPalace = new Map<string, number>();
    let totalCharts = 0;
    let vcdObserved = 0;
    let firstHitSample: { sheet: FivePalaceSheetInput; palace: TopicPalaceInput; ruleId: string } | null = null;

    for (const year of years) {
      for (const month of months) {
        for (const hour of hours) {
          totalCharts++;
          const gender: 'male' | 'female' = totalCharts % 2 === 0 ? 'male' : 'female';
          const bundle = computeBundle({ year, month, day: 14, hour, gender });
          const sheet: FivePalaceSheetInput = {
            silo: bundle.activeSheet.silo,
            isInvariantMasked: bundle.activeSheet.isInvariantMasked,
            palacesByBranch: bundle.activeSheet.palacesByBranch,
          };

          const allFive = evaluateAllFivePalacesDetailV2(sheet);
          const entries = Object.values(allFive);
          expect(entries.length).toBe(5);

          // Tật Ách NEVER included and NEVER supported
          const tatAch = sheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
          expect(allFive[tatAch.branchIndex]).toBeUndefined();
          const tatDetail = evaluateFivePalaceDetailV2(tatAch, sheet);
          expect(tatDetail.supported).toBe(false);
          expect(tatDetail.notes).toEqual([]);

          for (const detail of entries) {
            expect(detail.supported).toBe(true);
            expect(detail.isFivePalaceSource).toBe(true);
            const palace = sheet.palacesByBranch.find((p) => p.branchIndex === detail.branchIndex)!;
            const normName = palace.palaceName === 'Giao Hữu' ? 'Nô Bộc' : palace.palaceName;
            hitsByPalace.set(normName, (hitsByPalace.get(normName) ?? 0) + detail.notes.length);

            if (palace.voChinhDieu || palace.majorStars.length === 0) {
              vcdObserved++;
              expect(detail.vcdNoticeVi).toContain('Vô Chính Diệu');
              // Borrowed stars MUST NEVER match solo/pair major-star rules
              for (const n of detail.notes) {
                const spec = FIVE_PALACES_RULE_CATALOG.find((r) => r.id === n.id);
                expect(spec?.kind).not.toBe('solo');
                expect(spec?.kind).not.toBe('pair');
                expect(spec?.kind).not.toBe('major_no_am');
                if (spec?.kind === 'vcd') {
                  expect(n.placementVi).toContain(
                    'sao mượn xung chiếu từ cung đối chiếu (chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
                  );
                }
              }
            }

            for (const n of detail.notes) {
              expect(n.section.startsWith('II.11')).toBe(false);
              expect(n.section).not.toBe('II.13.3.46');
              expect(`${n.meaningVi} ${n.practicalCueVi}`).not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);
            }

            if (
              !firstHitSample &&
              detail.notes.length > 0 &&
              !palace.tuanTrung &&
              !palace.trietLo &&
              detail.notes.some((n) => {
                const spec = FIVE_PALACES_RULE_CATALOG.find((r) => r.id === n.id);
                return spec && spec.clean !== 'exc' && spec.clean !== 'tt_only' && spec.clean !== 'any';
              })
            ) {
              const targetNote = detail.notes.find((n) => {
                const spec = FIVE_PALACES_RULE_CATALOG.find((r) => r.id === n.id);
                return spec && spec.clean !== 'exc' && spec.clean !== 'tt_only' && spec.clean !== 'any';
              })!;
              firstHitSample = { sheet, palace, ruleId: targetNote.id };
            }
          }
        }
      }
    }

    expect(totalCharts).toBe(120);
    expect(vcdObserved).toBeGreaterThan(0);
    for (const palaceName of FIVE_PALACES) {
      expect(hitsByPalace.get(palaceName) ?? 0, `Expected organic hits for ${palaceName}`).toBeGreaterThan(10);
    }

    // Counterfactual flips: adding Tuần Trung, switching silo, or masking unknown hour drops the matched rule
    expect(firstHitSample).not.toBeNull();
    const sample = firstHitSample!;
    const withTuan: TopicPalaceInput = { ...sample.palace, tuanTrung: true };
    const tuanSheet: FivePalaceSheetInput = {
      ...sample.sheet,
      palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
        p.branchIndex === withTuan.branchIndex ? withTuan : p,
      ),
    };
    const resTuan = evaluateFivePalaceDetailV2(withTuan, tuanSheet);
    expect(resTuan.notes.some((n) => n.id === sample.ruleId)).toBe(false);

    const resToanThu = evaluateFivePalaceDetailV2(sample.palace, { ...sample.sheet, silo: 'toan-thu' });
    expect(resToanThu.notes).toEqual([]);
    expect(resToanThu.abstentionVi).toContain('Nam Phái');

    const resUnknown = evaluateFivePalaceDetailV2(sample.palace, { ...sample.sheet, isInvariantMasked: true });
    expect(resUnknown.notes).toEqual([]);
    expect(resUnknown.abstentionVi).toContain('giờ sinh');

    // Explicit positive + negative verification of the 5 clean completion rules (II.5.2.30 + 4 VCD rules)
    const phuMauBase = sample.sheet.palacesByBranch.find((p) => p.palaceName === 'Phụ Mẫu')!;
    const phuMauWithTuanAndKinh: TopicPalaceInput = {
      ...phuMauBase,
      tuanTrung: true,
      trietLo: false,
      minorStars: [
        ...phuMauBase.minorStars,
        { name: 'Kình Dương', brightness: null, sihuaTransform: null },
        { name: 'Hóa Kỵ', brightness: null, sihuaTransform: 'Hóa Kỵ' },
      ],
    };
    const resPmTt = evaluateFivePalaceDetailV2(phuMauWithTuanAndKinh, {
      ...sample.sheet,
      palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
        p.branchIndex === phuMauWithTuanAndKinh.branchIndex ? phuMauWithTuanAndKinh : p,
      ),
    });
    const pmTtNote = resPmTt.notes.find((n) => n.id === 'TB-II.5.2.30-tuan-triet');
    expect(pmTtNote).toBeDefined();
    expect(pmTtNote!.flipConditionVi).toContain('chỉ áp dụng khi Tuần Trung hoặc Triệt Lộ án ngữ trực tiếp tại Phụ Mẫu');
    expect(`${pmTtNote!.term} ${pmTtNote!.meaningVi} ${pmTtNote!.practicalCueVi}`).not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);

    const phuMauNoTt: TopicPalaceInput = { ...phuMauBase, tuanTrung: false, trietLo: false };
    const resPmNoTt = evaluateFivePalaceDetailV2(phuMauNoTt, {
      ...sample.sheet,
      palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
        p.branchIndex === phuMauNoTt.branchIndex ? phuMauNoTt : p,
      ),
    });
    expect(resPmNoTt.notes.some((n) => n.id === 'TB-II.5.2.30-tuan-triet')).toBe(false);

    const vcdTargets: ReadonlyArray<readonly [FivePalaceName, string]> = [
      ['Phụ Mẫu', 'TB-II.5.2.31-vcd'],
      ['Thiên Di', 'TB-II.10.36-vcd'],
      ['Tử Tức', 'TB-II.13.3.68-vcd'],
      ['Huynh Đệ', 'TB-II.15.2.47-vcd'],
    ];
    for (const [palaceName, ruleId] of vcdTargets) {
      const targetPalace = sample.sheet.palacesByBranch.find((p) => p.palaceName === palaceName)!;
      const vcdPalace: TopicPalaceInput = {
        ...targetPalace,
        voChinhDieu: true,
        tuanTrung: true,
        majorStars: [],
        borrowedMajorStars: [{ name: 'Thái Dương', brightness: 'V', sihuaTransform: null }],
      };
      const vcdHit = evaluateFivePalaceDetailV2(vcdPalace, {
        ...sample.sheet,
        palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
          p.branchIndex === vcdPalace.branchIndex ? vcdPalace : p,
        ),
      });
      const vcdNote = vcdHit.notes.find((n) => n.id === ruleId);
      expect(vcdNote, `Expected ${ruleId} on VCD ${palaceName}`).toBeDefined();
      expect(vcdNote!.placementVi).toContain(
        'sao mượn xung chiếu từ cung đối chiếu (chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
      );

      // Single-flip negative: empty borrowedMajorStars must NOT fire VCD rule
      const vcdNoBorrowed: TopicPalaceInput = { ...vcdPalace, borrowedMajorStars: [] };
      const vcdMissEmpty = evaluateFivePalaceDetailV2(vcdNoBorrowed, {
        ...sample.sheet,
        palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
          p.branchIndex === vcdNoBorrowed.branchIndex ? vcdNoBorrowed : p,
        ),
      });
      expect(vcdMissEmpty.notes.some((n) => n.id === ruleId)).toBe(false);

      // Single-flip negative: resident major star must NOT fire VCD rule
      const nonVcdPalace: TopicPalaceInput = {
        ...vcdPalace,
        voChinhDieu: false,
        majorStars: [{ name: 'Tử Vi', brightness: 'M', sihuaTransform: null }],
      };
      const vcdMissResident = evaluateFivePalaceDetailV2(nonVcdPalace, {
        ...sample.sheet,
        palacesByBranch: sample.sheet.palacesByBranch.map((p) =>
          p.branchIndex === nonVcdPalace.branchIndex ? nonVcdPalace : p,
        ),
      });
      expect(vcdMissResident.notes.some((n) => n.id === ruleId)).toBe(false);
    }
  }, 45_000);

  // =========================================================================
  // 2. Birth context (II.16.1 + II.22) & expansion rules (III.4 + II.19)
  // =========================================================================
  it('2. Birth context (II.16.1 season + II.22 30/30 Nạp Âm) and expansion rules (III.4 Sao lưu động + II.19 Phản cục) via shared/engine/', () => {
    // All 30/30 canonical Nạp Âm entries resolve cleanly
    for (const napAm of ALL_30_NAP_AM) {
      const entry = lookupTanBienNapAm(napAm);
      expect(entry, `Missing Nạp Âm ${napAm}`).toBeDefined();
      expect(entry!.canonicalVi).toBe(napAm);
      expect(entry!.imageryVi.length).toBeGreaterThan(4);
    }
    // Alias normalization (e.g. 'Phúc Đăng Hỏa', 'Đại Trạch Thổ', parenthetical suffix)
    expect(lookupTanBienNapAm('Phúc Đăng Hỏa (Lửa đèn)')?.canonicalVi).toBe('Phú Đăng Hỏa');
    expect(lookupTanBienNapAm('Đại Trạch Thổ')?.canonicalVi).toBe('Đại Dịch Thổ');

    // II.16.1 season table: Xuân (Mộc vượng, Hỏa tướng, Kim khắc mùa), leap month caveat, non-Nam-Phái silo block
    const ctxVuong = buildTanBienBirthContext({
      napAmVi: 'Đại Lâm Mộc',
      lunarMonth: 2,
      calendarLunarMonth: 2,
      lunarYearCanChiVi: 'Mậu Thìn',
      silo: 'nam-phai',
    })!;
    expect(ctxVuong.napAmNote?.section).toBe('II.22');
    expect(ctxVuong.seasonNote?.section).toBe('II.16.1');
    expect(ctxVuong.seasonNote?.seasonStatus).toBe('vuong');

    const ctxTuong = buildTanBienBirthContext({
      napAmVi: 'Lư Trung Hỏa',
      lunarMonth: 2,
      silo: 'nam-phai',
    })!;
    expect(ctxTuong.seasonNote?.seasonStatus).toBe('tuong');

    const ctxKhacLeap = buildTanBienBirthContext({
      napAmVi: 'Hải Trung Kim',
      lunarMonth: 2,
      calendarLunarMonth: 2,
      isLeapMonth: true,
      silo: 'nam-phai',
    })!;
    expect(ctxKhacLeap.seasonNote?.seasonStatus).toBe('khac_mua');
    expect(ctxKhacLeap.seasonNote?.summaryVi).toContain('nhuận');

    expect(
      buildTanBienBirthContext({ napAmVi: 'Đại Lâm Mộc', lunarMonth: 2, silo: 'toan-thu' }),
    ).toBeNull();

    // III.4 Sao lưu động & II.19 Phản cục via buildReadingEvidencePacket
    const base = computeBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });
    const clone = structuredClone(base);
    for (const p of clone.activeSheet.palacesByBranch) {
      p.isMenh = false;
      p.isThan = false;
      p.palaceName = `Cung ${p.branchVi}`;
      p.voChinhDieu = false;
      p.tuanTrung = false;
      p.trietLo = false;
      p.majorStars = [];
      p.minorStars = [];
      p.borrowedMajorStars = [];
      p.luuDongTinh = [];
    }
    clone.activeSheet.menhBranch = 1;
    clone.activeSheet.thanBranch = 1;
    // II.19.1.5 Nhật Nguyệt Chiếu Bích (VCD Mệnh Sửu, opposite Mùi has Sun+Moon) + II.19.2.26 Minh Lộc Ám Lộc (nhị hợp Tý)
    Object.assign(clone.activeSheet.palacesByBranch[1]!, {
      palaceName: 'Mệnh',
      isMenh: true,
      isThan: true,
      voChinhDieu: true,
      borrowedMajorStars: [
        { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
      ],
      minorStars: [{ name: 'Hóa Lộc', sihuaTransform: 'Hóa Lộc' }],
    });
    Object.assign(clone.activeSheet.palacesByBranch[7]!, {
      palaceName: 'Thiên Di',
      majorStars: [
        { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
      ],
    });
    Object.assign(clone.activeSheet.palacesByBranch[0]!, {
      palaceName: 'Phụ Mẫu',
      minorStars: [{ name: 'Lộc Tồn', sihuaTransform: null }],
    });
    // III.4.1 shorthand L. Thái Tuế + III.4.3 Lưu Lộc Tồn + III.4.4 Lưu Thiên Mã
    clone.activeSheet.luuNienSummary = {
      ...clone.activeSheet.luuNienSummary!,
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      activeDaiHanPalaceBranch: 6,
      tieuHanPalaceBranch: 4,
      luuNienPalaceBranch: 6,
    };
    Object.assign(clone.activeSheet.palacesByBranch[6]!, {
      palaceName: 'Quan Lộc',
      luuDongTinh: ['L. Thái Tuế'],
    });
    Object.assign(clone.activeSheet.palacesByBranch[4]!, {
      palaceName: 'Tài Bạch',
      minorStars: [{ name: 'Lộc Tồn', sihuaTransform: null }],
      luuDongTinh: ['Lưu Lộc Tồn'],
    });
    Object.assign(clone.activeSheet.palacesByBranch[2]!, {
      palaceName: 'Điền Trạch',
      minorStars: [{ name: 'Thiên Mã', sihuaTransform: null }],
      luuDongTinh: ['Lưu Thiên Mã'],
    });

    const btPkt = buildReadingEvidencePacket(clone, 'ban-than');
    expect(btPkt.matchedRules.some((r) => r.section === 'II.19.1.5')).toBe(true);
    expect(btPkt.matchedRules.some((r) => r.section === 'II.19.2.26')).toBe(true);
    // Blocked II.19 patterns NEVER appear
    expect(
      btPkt.matchedRules.some((r) =>
        /II\.19\.(?:1\.[16]|2\.(?:12|14|15|18)|4\.|5\b)/.test(r.section),
      ),
    ).toBe(false);

    const annPkt = buildReadingEvidencePacket(clone, 'theo-nam');
    expect(annPkt.matchedRules.some((r) => r.section === 'III.4.1')).toBe(true);
    expect(annPkt.matchedRules.some((r) => r.section === 'III.4.3')).toBe(true);
    expect(annPkt.matchedRules.some((r) => r.section === 'III.4.4')).toBe(true);
    // III.4.2 strictly excluded
    expect(annPkt.matchedRules.some((r) => r.section === 'III.4.2')).toBe(false);
  });

  // =========================================================================
  // 3. Tật Ách cultural-only boundary + III.3.2.11/III.3.2.13 + zero III.3.2.16-18 / II.11.*
  // =========================================================================
  it('3. ReadingDocumentV2 enforces Tật Ách cultural-only boundary, III.3.2.11/III.3.2.13 blockers, and NEVER cites III.3.2.16-18 or II.11.*', () => {
    const base = computeBundle({ year: 1996, month: 6, day: 15, hour: 10, gender: 'female' });
    const doc = buildReadingDocumentForBundle(base);

    // Tật Ách chapter cultural-only non-diagnostic boundary
    const tatCh = doc.chapters.find((c) => c.id === 'tat-ach')!;
    expect(tatCh).toBeDefined();
    expect(tatCh.culturalScopeNoteVi).toMatch(/không mang tính y khoa/i);
    expect(tatCh.provenance.rules.every((r) => !r.section.startsWith('II.11'))).toBe(true);
    const tatAllText = [
      tatCh.leadParagraphVi,
      ...(tatCh.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
      tatCh.practicalImplicationVi,
      ...(tatCh.guidanceBulletsVi ?? []),
    ].join(' ');
    expect(tatAllText).not.toMatch(MEDICAL_CLAIM_RE);

    // Tật Ách palace detail also has 0 medical rules
    const tatPalace = base.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
    const tatDetail = doc.palaceDetailsByBranch[tatPalace.branchIndex]!;
    expect(tatDetail.notes).toEqual([]);
    expect(tatDetail.culturalScopeNoteVi).toMatch(/không mang tính y khoa/i);

    // Zero III.3.2.16-18 or II.11.* anywhere across all chapters & provenance
    for (const ch of doc.chapters) {
      for (const r of ch.provenance.rules) {
        expect(r.section).not.toMatch(/^II\.11\b|^III\.3\.2\.1[678]\b/);
        expect(r.sourceId).not.toMatch(/II\.11|III\.3\.2\.1[678]/);
      }
      for (const ex of ch.provenance.supportingExcerpts) {
        expect(ex.sourceId).not.toMatch(/II\.11|III\.3\.2\.1[678]/);
      }
    }

    // Annual III.3.2.11 (Thiên Tướng) & III.3.2.13 (Thất Sát bright vs Hãm blocked!)
    const makeAnnualDoc = (majorName: 'Thiên Tướng' | 'Thất Sát', brightness: string, addTuan = false) => {
      const b = structuredClone(base);
      for (const p of b.activeSheet.palacesByBranch) {
        p.voChinhDieu = true;
        p.majorStars = [];
        p.minorStars = [];
        p.borrowedMajorStars = [];
        p.tuanTrung = false;
        p.trietLo = false;
        p.luuDongTinh = [];
        p.bacSyLabel = null;
        p.thaiTueLabel = null;
        p.trangSinhLabel = null;
      }
      b.activeSheet.luuNienSummary = {
        ...b.activeSheet.luuNienSummary!,
        targetYear: 2026,
        activeDaiHanPalaceBranch: 2, // Dần (Thất Sát Miếu at Dần, Hãm at Thìn)
        tieuHanPalaceBranch: 2,
        luuNienPalaceBranch: 2,
      };
      const targetBranch = brightness === 'H' && majorName === 'Thất Sát' ? 4 : 2;
      if (targetBranch === 4) {
        b.activeSheet.luuNienSummary.activeDaiHanPalaceBranch = 4;
        b.activeSheet.luuNienSummary.tieuHanPalaceBranch = 4;
        b.activeSheet.luuNienSummary.luuNienPalaceBranch = 4;
      }
      const p = b.activeSheet.palacesByBranch[targetBranch]!;
      p.voChinhDieu = false;
      p.tuanTrung = addTuan;
      p.majorStars = [{ name: majorName, brightness, sihuaTransform: null }];
      return buildReadingDocumentV2({
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
        palacesByBranch: b.activeSheet.palacesByBranch,
        menhBranch: b.activeSheet.menhBranch ?? undefined,
        thanBranch: b.activeSheet.thanBranch ?? undefined,
        annual: b.activeSheet.luuNienSummary,
        bazi: b.bazi,
      });
    };

    const docTuongOk = makeAnnualDoc('Thiên Tướng', 'M', false);
    const annTuongOk = docTuongOk.chapters.find((c) => c.id === 'theo-nam')!;
    expect(annTuongOk.provenance.rules.some((r) => r.section === 'III.3.2.11')).toBe(true);

    const docTuongBlk = makeAnnualDoc('Thiên Tướng', 'M', true);
    const annTuongBlk = docTuongBlk.chapters.find((c) => c.id === 'theo-nam')!;
    expect(annTuongBlk.provenance.rules.some((r) => r.section === 'III.3.2.11')).toBe(false);

    const docSatBright = makeAnnualDoc('Thất Sát', 'M', false);
    const annSatBright = docSatBright.chapters.find((c) => c.id === 'theo-nam')!;
    expect(annSatBright.provenance.rules.some((r) => r.section === 'III.3.2.13')).toBe(true);

    const docSatHam = makeAnnualDoc('Thất Sát', 'H', false);
    const annSatHam = docSatHam.chapters.find((c) => c.id === 'theo-nam')!;
    expect(annSatHam.provenance.rules.some((r) => r.section === 'III.3.2.13')).toBe(false);
  });

  // =========================================================================
  // 4. Single-condition counterfactual isolation across chapters via buildReadingDocumentV2
  // =========================================================================
  it('4. Single-condition counterfactual flip on one palace mutates ONLY its target chapter while unrelated chapters stay byte-identical', () => {
    const base = computeBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });

    const buildFromPalaces = (palaces: readonly TopicPalaceInput[]) =>
      buildReadingDocumentV2({
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
        palacesByBranch: palaces,
        menhBranch: base.activeSheet.menhBranch ?? undefined,
        thanBranch: base.activeSheet.thanBranch ?? undefined,
        cucNameVi: base.activeSheet.cucNameVi ?? undefined,
        napAmVi: base.activeSheet.napAmVi ?? undefined,
        lunarMonth: base.temporal.lunarActive.effectiveLunarMonth ?? base.temporal.lunarActive.lunarMonth,
        annual: base.activeSheet.luuNienSummary,
        bazi: base.bazi,
      });

    // Clean baseline with clear Quan Lộc (Tử Vi Miếu at Ngọ) and clear Tài Bạch (Vũ Khúc Miếu at Thìn)
    const palacesBase: TopicPalaceInput[] = structuredClone(base.activeSheet.palacesByBranch);
    const qlIdx = palacesBase.findIndex((p) => p.palaceName === 'Quan Lộc');
    const tbIdx = palacesBase.findIndex((p) => p.palaceName === 'Tài Bạch');
    expect(qlIdx).toBeGreaterThanOrEqual(0);
    expect(tbIdx).toBeGreaterThanOrEqual(0);

    // Ensure Quan Lộc has a clean matched rule that flips when tuanTrung is toggled
    const qlOrig = palacesBase[qlIdx]!;
    palacesBase[qlIdx] = {
      ...qlOrig,
      branchIndex: 6,
      branchVi: 'Ngọ',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [{ name: 'Tử Vi', brightness: 'Miếu', sihuaTransform: null }],
      minorStars: [],
    };
    const tbOrig = palacesBase[tbIdx]!;
    palacesBase[tbIdx] = {
      ...tbOrig,
      branchIndex: 4,
      branchVi: 'Thìn',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [{ name: 'Vũ Khúc', brightness: 'Miếu', sihuaTransform: null }],
      minorStars: [],
    };

    const docBase = buildFromPalaces(palacesBase);

    // Flip A: toggle ONLY tuanTrung on Quan Lộc
    const palacesFlipQl = palacesBase.map((p, idx) => (idx === qlIdx ? { ...p, tuanTrung: true } : p));
    const docFlipQl = buildFromPalaces(palacesFlipQl);

    const getCh = (doc: ReturnType<typeof buildReadingDocumentV2>, id: string) =>
      doc.chapters.find((c) => c.id === id)!;

    // Quan Lộc ('nghe') MUST change
    expect(getCh(docFlipQl, 'nghe').leadParagraphVi).not.toBe(getCh(docBase, 'nghe').leadParagraphVi);
    expect(getCh(docFlipQl, 'nghe').packetHash).not.toBe(getCh(docBase, 'nghe').packetHash);

    // Unrelated chapters ('tai-dien', 'tinh-cam', 'tat-ach') MUST stay 100% identical
    for (const untouchedId of ['tai-dien', 'tinh-cam', 'tat-ach'] as const) {
      expect(getCh(docFlipQl, untouchedId).leadParagraphVi, `Flip QL must not mutate ${untouchedId}`).toBe(
        getCh(docBase, untouchedId).leadParagraphVi,
      );
      expect(getCh(docFlipQl, untouchedId).practicalImplicationVi).toBe(
        getCh(docBase, untouchedId).practicalImplicationVi,
      );
      expect(getCh(docFlipQl, untouchedId).packetHash).toBe(getCh(docBase, untouchedId).packetHash);
    }

    // Flip B: toggle ONLY tuanTrung on Tài Bạch
    const palacesFlipTb = palacesBase.map((p, idx) => (idx === tbIdx ? { ...p, tuanTrung: true } : p));
    const docFlipTb = buildFromPalaces(palacesFlipTb);

    // Tài–Điền ('tai-dien') MUST change
    expect(getCh(docFlipTb, 'tai-dien').leadParagraphVi).not.toBe(getCh(docBase, 'tai-dien').leadParagraphVi);
    expect(getCh(docFlipTb, 'tai-dien').packetHash).not.toBe(getCh(docBase, 'tai-dien').packetHash);

    // Unrelated chapters ('nghe', 'tinh-cam', 'tat-ach') MUST stay 100% identical
    for (const untouchedId of ['nghe', 'tinh-cam', 'tat-ach'] as const) {
      expect(getCh(docFlipTb, untouchedId).leadParagraphVi, `Flip TB must not mutate ${untouchedId}`).toBe(
        getCh(docBase, untouchedId).leadParagraphVi,
      );
      expect(getCh(docFlipTb, untouchedId).practicalImplicationVi).toBe(
        getCh(docBase, untouchedId).practicalImplicationVi,
      );
      expect(getCh(docFlipTb, untouchedId).packetHash).toBe(getCh(docBase, untouchedId).packetHash);
    }
  });
});
