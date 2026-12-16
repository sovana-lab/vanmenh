import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  evaluateBaziAnnual,
  evaluateBaziSelf,
  evaluateBaziWealth,
  evaluateCungThongDieuHau,
  buildDayOnlyBaziObservations,
  resolveBaziAnnualCanChi,
  type ZbzqBaziInput,
  type ZbzqPillarInput,
} from '../../shared/engine/rules/baziZbzqEvaluators.js';
import {
  GROUNDED_READING_TOPICS,
  type ReadingDraft,
} from '../../shared/contracts/groundedReadingTypes.js';
import type { TopicPalaceInput } from '../../shared/engine/helpers/palaceHelpers.js';
import {
  buildTopicEvidencePacketCore,
  type BaziTopicEvaluator,
} from '../../shared/topicEvidenceCore.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  buildDeterministicReadingDraft,
  synthesizeGroundedTopicReading,
  synthesizeGroundedTopicReadingSync,
  verifyReadingDraft,
  type ReadingModelClient,
} from '../../api/_lib/readingAgent.js';
import { buildReadingEvidencePacket, findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import { RepoVerifiedSourceRetriever } from '../../api/_lib/readingSourceRetriever.js';

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const STEM_EL: Record<string, string> = {
  Giáp: 'Mộc', Ất: 'Mộc', Bính: 'Hỏa', Đinh: 'Hỏa', Mậu: 'Thổ',
  Kỷ: 'Thổ', Canh: 'Kim', Tân: 'Kim', Nhâm: 'Thủy', Quý: 'Thủy',
};
const BRANCH_EL: Record<string, string> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc', Thìn: 'Thổ', Tỵ: 'Hỏa',
  Ngọ: 'Hỏa', Mùi: 'Thổ', Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};
const HIDDEN: Record<string, ReadonlyArray<{ s: string; w: number }>> = {
  Tý: [{ s: 'Quý', w: 100 }],
  Sửu: [{ s: 'Kỷ', w: 60 }, { s: 'Quý', w: 30 }, { s: 'Tân', w: 10 }],
  Dần: [{ s: 'Giáp', w: 60 }, { s: 'Bính', w: 30 }, { s: 'Mậu', w: 10 }],
  Mão: [{ s: 'Ất', w: 100 }],
  Thìn: [{ s: 'Mậu', w: 60 }, { s: 'Ất', w: 30 }, { s: 'Quý', w: 10 }],
  Tỵ: [{ s: 'Bính', w: 60 }, { s: 'Canh', w: 30 }, { s: 'Mậu', w: 10 }],
  Ngọ: [{ s: 'Đinh', w: 70 }, { s: 'Kỷ', w: 30 }],
  Mùi: [{ s: 'Kỷ', w: 60 }, { s: 'Đinh', w: 30 }, { s: 'Ất', w: 10 }],
  Thân: [{ s: 'Canh', w: 60 }, { s: 'Nhâm', w: 30 }, { s: 'Mậu', w: 10 }],
  Dậu: [{ s: 'Tân', w: 100 }],
  Tuất: [{ s: 'Mậu', w: 60 }, { s: 'Tân', w: 30 }, { s: 'Đinh', w: 10 }],
  Hợi: [{ s: 'Nhâm', w: 70 }, { s: 'Giáp', w: 30 }],
};

function tenGod(dmStem: string, otherStem: string): string {
  const di = STEMS.indexOf(dmStem as (typeof STEMS)[number]);
  const oi = STEMS.indexOf(otherStem as (typeof STEMS)[number]);
  const de = Math.floor(di / 2);
  const oe = Math.floor(oi / 2);
  const samePol = di % 2 === oi % 2;
  const rel = (oe - de + 5) % 5;
  if (rel === 0) return samePol ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (rel === 1) return samePol ? 'Thực Thần' : 'Thương Quan';
  if (rel === 2) return samePol ? 'Thiên Tài' : 'Chính Tài';
  if (rel === 3) return samePol ? 'Thất Sát' : 'Chính Quan';
  return samePol ? 'Thiên Ấn' : 'Chính Ấn';
}

function makeBazi(
  pillarsSpec: ReadonlyArray<readonly [string, string]>,
  strengthClass: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG',
  luuNien?: { targetYear: number; stemVi: string; branchVi: string },
): ZbzqBaziInput {
  const dmStem = pillarsSpec[2]![0];
  const roles = ['Năm', 'Tháng', 'Ngày', 'Giờ'] as const;
  const strengthLabelVi =
    strengthClass === 'THAN_VUONG' ? 'Thân Vượng' : strengthClass === 'THAN_NHUOC' ? 'Thân Nhược' : 'Cân Bằng';
  const pillars: ZbzqPillarInput[] = pillarsSpec.map(([stemVi, branchVi], idx) => ({
    roleVi: roles[idx]!,
    stemVi,
    branchVi,
    stemElement: STEM_EL[stemVi],
    branchElement: BRANCH_EL[branchVi],
    tenGodStemVi: idx === 2 ? 'Nhật Chủ' : tenGod(dmStem, stemVi),
    hiddenStems: (HIDDEN[branchVi] ?? []).map((h) => ({
      stemVi: h.s,
      elementVi: STEM_EL[h.s],
      tenGodVi: tenGod(dmStem, h.s),
      weightPct: h.w,
    })),
  }));
  return {
    dayMasterStemVi: dmStem,
    dayMasterElement: STEM_EL[dmStem],
    strengthClass,
    strengthLabelVi,
    pillars,
    ...(luuNien
      ? {
          luuNien: {
            targetYear: luuNien.targetYear,
            stemVi: luuNien.stemVi,
            branchVi: luuNien.branchVi,
            stemTenGod: tenGod(dmStem, luuNien.stemVi),
            hiddenStems: (HIDDEN[luuNien.branchVi] ?? []).map((h) => ({
              stemVi: h.s,
              elementVi: STEM_EL[h.s],
              tenGodVi: tenGod(dmStem, h.s),
              weightPct: h.w,
            })),
          },
        }
      : {}),
  };
}

function computeSyntheticBundle(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  gender?: 'male' | 'female';
  birthLocation?: string;
  targetYear?: number;
  hourCertaintyMode?: 'EXACT_TIME' | 'UNKNOWN';
}): Record<string, unknown> {
  const res = computeServerChartBundle({
    birthInput: {
      id: `slice4-syn-${params.year}-${params.month}-${params.day}-${params.hour}`,
      fullName: 'Trần Văn Kiểm Thử',
      gender: params.gender ?? 'male',
      year: params.year,
      month: params.month,
      day: params.day,
      hour: params.hour,
      minute: params.minute ?? 0,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: params.birthLocation ?? 'Hà Nội',
      currentLocation: 'Đà Nẵng',
      activeSilo: 'nam-phai',
      targetYear: params.targetYear ?? 2026,
      hourCertaintyMode: params.hourCertaintyMode ?? 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: params.hourCertaintyMode !== 'UNKNOWN',
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 10),
    rectAnswers: [],
    rectStatus: params.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle;
}

function validEchoClient(): ReadingModelClient {
  return {
    adapterName: 'slice4-mock-writer',
    async generateJson(req) {
      return {
        ok: true,
        parsedJson: buildDeterministicReadingDraft(req.payload.packet, req.payload.supportingExcerpts),
        modelId: 'offline-slice4-v1',
      };
    },
  };
}

describe('Slice 4: Tử Bình Chân Thuyên (ZBZQ) Evaluators, Cross-Checks, 3-Pillar Day-Only & #23 QA Fixes', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('evaluates all 10 Bản thân (ban-than) ZBZQ spec fixtures with exact ruleId, direction, and zero Tân Biên bleed', () => {
    const cases: Array<{
      id: string;
      bazi: ZbzqBaziInput;
      expectedDirection: 'steady' | 'friction' | 'undetermined';
      expectedRuleId: string;
    }> = [
      {
        id: 'BT-SELF-01-POS-CHINH-QUAN-THANH',
        bazi: makeBazi([['Kỷ', 'Hợi'], ['Quý', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']], 'CAN_BANG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-BAN-THAN-CHINH-QUAN-THANH',
      },
      {
        id: 'BT-SELF-02-FLIP-CHINH-QUAN-THUONG',
        bazi: makeBazi([['Mậu', 'Ngọ'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Đinh', 'Sửu']], 'CAN_BANG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-CHINH-QUAN-BAI',
      },
      {
        id: 'BT-SELF-03-POS-DUONG-NHAN-QUAN',
        bazi: makeBazi([['Canh', 'Thìn'], ['Nhâm', 'Ngọ'], ['Bính', 'Dần'], ['Canh', 'Dần']], 'THAN_VUONG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-BAN-THAN-DUONG-NHAN-THANH',
      },
      {
        id: 'BT-SELF-04-FRIC-DUONG-NHAN-VO-QUAN-SAT',
        bazi: makeBazi([['Giáp', 'Dần'], ['Giáp', 'Ngọ'], ['Bính', 'Dần'], ['Mậu', 'Tuất']], 'THAN_VUONG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-DUONG-NHAN-BAI',
      },
      {
        id: 'BT-SELF-05-POS-THUONG-QUAN-BOI-AN',
        bazi: makeBazi([['Nhâm', 'Thân'], ['Bính', 'Ngọ'], ['Giáp', 'Tuất'], ['Ất', 'Hợi']], 'THAN_NHUOC'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-BAN-THAN-THUONG-QUAN-THANH',
      },
      {
        id: 'BT-SELF-06-FRIC-THUONG-QUAN-KIEN-QUAN',
        bazi: makeBazi([['Tân', 'Mùi'], ['Giáp', 'Ngọ'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']], 'CAN_BANG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-THUONG-QUAN-BAI',
      },
      {
        // L176 Kim Thủy Thương Quan kiến Quan exemption -> NOT classified as friction!
        id: 'BT-SELF-07-NEARMISS-KIM-THUY-THUONG-QUAN',
        bazi: makeBazi([['Đinh', 'Sửu'], ['Nhâm', 'Tý'], ['Canh', 'Thân'], ['Canh', 'Thìn']], 'CAN_BANG'),
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-BAN-THAN-CHUA-CHOT',
      },
      {
        // Month branch Dậu clashed by Mão AND combined by Thìn -> undetermined complex interaction
        id: 'BT-SELF-08-NEARMISS-XUNG-XEN-HOP',
        bazi: makeBazi([['Kỷ', 'Mão'], ['Quý', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']], 'CAN_BANG'),
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-BAN-THAN-TUONG-TAC-PHUC-HOP',
      },
      {
        // Dụng thần tạp: Thìn month exposes both Mậu (Thiên Tài) and Quý (Chính Ấn) without Tỷ/Kiếp rescue
        id: 'BT-SELF-09-FRIC-DUNG-THAN-TAP',
        bazi: makeBazi([['Mậu', 'Tý'], ['Bính', 'Thìn'], ['Giáp', 'Dần'], ['Quý', 'Dậu']], 'CAN_BANG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-DUNG-THAN-TAP',
      },
      {
        // L44/L78: Giáp DM with Dậu/Tỵ/Tuất/Tý -> vô căn (no Wood root in 4 branches)
        id: 'BT-SELF-10-FRIC-NHAT-CHU-VO-CAN',
        bazi: makeBazi([['Đinh', 'Dậu'], ['Kỷ', 'Tỵ'], ['Giáp', 'Tuất'], ['Bính', 'Tý']], 'THAN_NHUOC'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-NHAT-CHU-VO-CAN-SUY',
      },
      {
        // L78 explicit negative test: Ất DM sitting on Tuất (with Dậu/Tỵ/Tý) -> Tuất is NOT a Wood root -> vô căn
        id: 'BT-SELF-L78-AT-TUAT-VO-CAN',
        bazi: makeBazi([['Đinh', 'Dậu'], ['Kỷ', 'Tỵ'], ['Ất', 'Tuất'], ['Bính', 'Tý']], 'THAN_NHUOC'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-BAN-THAN-NHAT-CHU-VO-CAN-SUY',
      },
    ];

    for (const c of cases) {
      const res = evaluateBaziSelf(c.bazi);
      expect(res.direction, c.id).toBe(c.expectedDirection);
      expect(res.ruleId, c.id).toBe(c.expectedRuleId);
      expect(res.sourceVi, c.id).toMatch(/Tử Bình Chân Thuyên/);
      expect(`${res.summaryVi} ${res.sourceVi} ${res.flipVi}`, c.id).not.toMatch(/tân\s+biên|tử\s+vi/i);
    }
  });

  it('evaluates all 9 Tài–Điền (tai-dien) ZBZQ spec fixtures (incl. L224 Thìn-Tuất water tomb vs L222 Earth tomb exemption)', () => {
    const cases: Array<{
      id: string;
      bazi: ZbzqBaziInput;
      expectedDirection: 'steady' | 'friction' | 'undetermined';
      expectedRuleId: string;
    }> = [
      {
        id: 'BT-WEALTH-01-POS-TAI-VUONG-SINH-QUAN',
        bazi: makeBazi([['Ất', 'Mùi'], ['Mậu', 'Tý'], ['Mậu', 'Thân'], ['Bính', 'Thìn']], 'THAN_VUONG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-TAI-DIEN-TAI-VUONG-SINH-QUAN',
      },
      {
        id: 'BT-WEALTH-02-POS-THUC-THUONG-SINH-TAI',
        bazi: makeBazi([['Mậu', 'Thìn'], ['Kỷ', 'Tỵ'], ['Giáp', 'Dần'], ['Giáp', 'Tý']], 'THAN_VUONG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-TAI-DIEN-THUC-THUONG-SINH-TAI',
      },
      {
        id: 'BT-WEALTH-03-POS-LOC-KIEP-HOA-SINH-TAI',
        bazi: makeBazi([['Mậu', 'Thìn'], ['Bính', 'Dần'], ['Giáp', 'Tý'], ['Mậu', 'Thìn']], 'THAN_VUONG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-TAI-DIEN-LOC-KIEP-HOA-SINH-TAI',
      },
      {
        id: 'BT-WEALTH-04-FLIP-TY-KIEP-DOAT-TAI',
        bazi: makeBazi([['Mậu', 'Thìn'], ['Giáp', 'Dần'], ['Giáp', 'Tý'], ['Giáp', 'Tý']], 'THAN_VUONG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-TAI-DIEN-TY-KIEP-DOAT-TAI',
      },
      {
        id: 'BT-WEALTH-05-FRIC-THAN-NHUOC-TAI-DA',
        bazi: makeBazi([['Mậu', 'Ngọ'], ['Bính', 'Tuất'], ['Giáp', 'Tuất'], ['Kỷ', 'Tỵ']], 'THAN_NHUOC'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-TAI-DIEN-THAN-NHUOC-TAI-DA',
      },
      {
        // L224: Mậu/Kỷ DM with Water-tomb Thìn clashed by Tuất -> activates Kiếp Tài Earth -> friction
        id: 'BT-WEALTH-06-FRIC-MO-KHO-THUY-XUNG-KIEP',
        bazi: makeBazi([['Nhâm', 'Ngọ'], ['Mậu', 'Thìn'], ['Kỷ', 'Hợi'], ['Bính', 'Tuất']], 'CAN_BANG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-TAI-DIEN-MO-KHO-THUY-XUNG-KIEP',
      },
      {
        // L206/L222: Giáp DM with Earth Tài tomb Thìn + Tuất clash -> Earth-tomb Tài exposed cleanly -> steady!
        id: 'BT-WEALTH-07-POS-TAI-KHO-THO-THAU-THANH',
        bazi: makeBazi([['Mậu', 'Tuất'], ['Mậu', 'Thìn'], ['Giáp', 'Dần'], ['Giáp', 'Ngọ']], 'THAN_VUONG'),
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-TAI-DIEN-TAI-KHO-THAU-THANH',
      },
      {
        // L222: Non-Earth Tài hidden inside Mùi (Ất) clashed by Sửu -> undetermined (refutes 'tài nhập mộ tất xung')
        id: 'BT-WEALTH-08-NEARMISS-MO-KHO-PHI-THO-XUNG',
        bazi: makeBazi([['Kỷ', 'Sửu'], ['Kỷ', 'Mùi'], ['Canh', 'Thân'], ['Nhâm', 'Tý']], 'THAN_VUONG'),
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-TAI-DIEN-MO-KHO-PHI-THO-XUNG',
      },
      {
        // L50/L64: Chính Tài (Kỷ) bound away by Giáp-Kỷ hợp without backup Tài
        id: 'BT-WEALTH-09-FRIC-CHINH-TAI-BI-HOP-KHU',
        bazi: makeBazi([['Kỷ', 'Mùi'], ['Giáp', 'Tý'], ['Giáp', 'Dần'], ['Bính', 'Dần']], 'THAN_VUONG'),
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-TAI-DIEN-CHINH-TAI-BI-HOP-KHU',
      },
    ];

    for (const c of cases) {
      const res = evaluateBaziWealth(c.bazi);
      expect(res.direction, c.id).toBe(c.expectedDirection);
      expect(res.ruleId, c.id).toBe(c.expectedRuleId);
      expect(res.sourceVi, c.id).toMatch(/Tử Bình Chân Thuyên/);
      expect(`${res.summaryVi} ${res.sourceVi} ${res.flipVi}`, c.id).not.toMatch(/tân\s+biên|tử\s+vi/i);
    }
  });

  it('evaluates all 8 Theo năm (theo-nam) ZBZQ spec fixtures (incl. L316 rescue, L330 hội hợp giải xung, TKDX, L62 sole Dụng Thần bound, L318/L328 split)', () => {
    const cases: Array<{
      id: string;
      bazi: ZbzqBaziInput;
      targetYear: number;
      expectedDirection: 'steady' | 'friction' | 'undetermined';
      expectedRuleId: string;
    }> = [
      {
        id: 'BT-ANNUAL-01-POS-HY-THAN-THANH-CACH',
        bazi: makeBazi([['Kỷ', 'Hợi'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']], 'CAN_BANG', {
          targetYear: 2022, stemVi: 'Nhâm', branchVi: 'Dần',
        }),
        targetYear: 2022,
        expectedDirection: 'steady',
        expectedRuleId: 'ZBZQ-THEO-NAM-HY-THAN-THANH-CACH',
      },
      {
        id: 'BT-ANNUAL-02-FRIC-TKDX-DE-CUONG',
        bazi: makeBazi([['Kỷ', 'Hợi'], ['Canh', 'Tý'], ['Tân', 'Tỵ'], ['Đinh', 'Dậu']], 'CAN_BANG', {
          targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ',
        }),
        targetYear: 2026,
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-THEO-NAM-TKDX-DE-CUONG',
      },
      {
        // L330: Annual Ngọ clashes Month Tý, but natal Sửu forms lục hợp Tý-Sửu giải xung
        id: 'BT-ANNUAL-03-FLIP-HOI-HOP-GIAI-XUNG',
        bazi: makeBazi([['Kỷ', 'Hợi'], ['Canh', 'Tý'], ['Tân', 'Tỵ'], ['Kỷ', 'Sửu']], 'CAN_BANG', {
          targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ',
        }),
        targetYear: 2026,
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-THEO-NAM-HOI-HOP-GIAI-XUNG',
      },
      {
        id: 'BT-ANNUAL-04-FRIC-KY-THAN-PHA-CACH',
        bazi: makeBazi([['Mậu', 'Tuất'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Kỷ', 'Tỵ']], 'CAN_BANG', {
          targetYear: 2027, stemVi: 'Đinh', branchVi: 'Mùi',
        }),
        targetYear: 2027,
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-THEO-NAM-KY-THAN-PHA-CACH',
      },
      {
        // L316: Annual Đinh (Thương Quan) vs Chính Quan month, but natal Quý Chính Ấn rescues!
        id: 'BT-ANNUAL-05-FLIP-LO-AN-CUU-UNG',
        bazi: makeBazi([['Quý', 'Hợi'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Kỷ', 'Tỵ']], 'CAN_BANG', {
          targetYear: 2027, stemVi: 'Đinh', branchVi: 'Mùi',
        }),
        targetYear: 2027,
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-THEO-NAM-CHUA-CHOT',
      },
      {
        // L62: Annual Bính binds sole exposed Tân Chính Quan on month stem
        id: 'BT-ANNUAL-06-FRIC-HOP-KHU-DUNG-THAN',
        bazi: makeBazi([['Kỷ', 'Sửu'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']], 'CAN_BANG', {
          targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ',
        }),
        targetYear: 2026,
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-THEO-NAM-HOP-KHU-DUNG-THAN',
      },
      {
        // TKDX Day pillar when Thân Nhược
        id: 'BT-ANNUAL-07-FRIC-TKDX-NHAT-TRU-NHUOC',
        bazi: makeBazi([['Ất', 'Mão'], ['Kỷ', 'Mão'], ['Canh', 'Tý'], ['Đinh', 'Hợi']], 'THAN_NHUOC', {
          targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ',
        }),
        targetYear: 2026,
        expectedDirection: 'friction',
        expectedRuleId: 'ZBZQ-THEO-NAM-TKDX-NHAT-TRU-NHUOC',
      },
      {
        // L318/L328: Can hỷ (Quý Ấn) + Chi xung (Mão clashes Dậu without giải) -> split undetermined
        id: 'BT-ANNUAL-08-NEARMISS-CAN-HY-CHI-XUNG',
        bazi: makeBazi([['Mậu', 'Ngọ'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Tý']], 'CAN_BANG', {
          targetYear: 2023, stemVi: 'Quý', branchVi: 'Mão',
        }),
        targetYear: 2023,
        expectedDirection: 'undetermined',
        expectedRuleId: 'ZBZQ-THEO-NAM-CAN-CHI-TRAI-CHIEU',
      },
    ];

    for (const c of cases) {
      const res = evaluateBaziAnnual(c.bazi, c.targetYear);
      expect(res.direction, c.id).toBe(c.expectedDirection);
      expect(res.ruleId, c.id).toBe(c.expectedRuleId);
      expect(res.sourceVi, c.id).toMatch(/Tử Bình Chân Thuyên/);
      expect(`${res.summaryVi} ${res.sourceVi} ${res.flipVi}`, c.id).not.toMatch(/tân\s+biên|tử\s+vi/i);
    }
  });

  it('enforces all 3 Day-Only 3-pillar ZBZQ invariants (confirmed root, unconfirmed no-root NEVER claiming vô căn, pending clash, 3 caveats, zero Thân Vượng/Nhược)', () => {
    // 1. Confirmed heavy root (Giáp DM with Dần day branch) + thuận dụng (Chính Quan Dậu)
    const threeWithRoot = makeBazi([['Kỷ', 'Hợi'], ['Quý', 'Dậu'], ['Giáp', 'Dần']], 'CAN_BANG');
    const r1 = buildDayOnlyBaziObservations(threeWithRoot, 2026)!;
    expect(r1).not.toBeNull();
    expect(r1.baziDirection).toBe('undetermined');
    expect(r1.crossCheck).toBeNull();
    expect(r1.strengthVerdictSuppressed).toBe(true);
    expect(r1.monthPatternGroup).toBe('thuan_dung');
    expect(r1.threePillarRootStatus).toBe('confirmed_heavy_root_in_3_pillars');
    expect(r1.caveats.map((c) => c.caveatId)).toEqual([
      'LATE_ZI_23_24_ROLLOVER',
      'SOLAR_TERM_BOUNDARY_SHIFT',
      'HOUR_PILLAR_SWING_NOTE',
    ]);

    // 2. Unconfirmed no-root in 3 pillars (Ất DM with Thân, Tuất, Dậu) -> NEVER calls it vô căn or Thân Nhược!
    // Even if a 4th dummy hour pillar were accidentally present on input, buildDayOnlyBaziObservations MUST ignore pillars[3]!
    const fourWithHiddenHourRoot = makeBazi(
      [['Mậu', 'Thân'], ['Canh', 'Tuất'], ['Ất', 'Dậu'], ['Giáp', 'Mão']],
      'THAN_NHUOC',
    );
    const r2 = buildDayOnlyBaziObservations(fourWithHiddenHourRoot, 2026)!;
    expect(r2.threePillarRootStatus).toBe('unconfirmed_no_root_in_3_pillars_hour_may_supply');
    const rootObs = r2.observations.find((o) => o.observationId === 'ZBZQ-DAY3-THONG-CAN-BA-TRU')!;
    expect(rootObs.textVi).toMatch(/tuyệt đối chưa kết luận vô căn/i);
    expect(rootObs.textVi).not.toContain('Mão');

    // 3. 3-pillar clash (Ngọ–Tý) marked strictly pending_hour_resolution
    const threeClash = makeBazi([['Giáp', 'Ngọ'], ['Quý', 'Tý'], ['Canh', 'Thân']], 'THAN_VUONG');
    const r3 = buildDayOnlyBaziObservations(threeClash, 2026)!;
    expect(r3.threePillarMonthHarmCount).toBe(1);
    const clashObs = r3.observations.find((o) => o.observationId === 'ZBZQ-DAY3-TUONG-TAC-BA-CHI')!;
    expect(clashObs.textVi).toMatch(/chưa chốt thành\/bại/i);

    // Zero Thân Vượng / Thân Nhược / Tử Vi / Tân Biên anywhere in all 3 reports
    for (const rep of [r1, r2, r3]) {
      const allText = [
        rep.sourceSummaryVi,
        ...rep.observations.map((o) => `${o.titleVi} ${o.textVi} ${o.citationVi}`),
        ...rep.caveats.map((c) => `${c.titleVi} ${c.textVi}`),
      ].join(' ');
      expect(allText).not.toMatch(/Thân\s+Vượng|Thân\s+Nhược|Tân\s+Biên|Tử\s+Vi/i);
    }
  });

  it('proves real synthetic WASM charts hit cung_huong, khac_huong, and thieu_can_cu across ban-than, tai-dien, and theo-nam with 1-to-1 shared/engine parity', async () => {
    const realCases: Array<{
      label: string;
      topic: 'ban-than' | 'tai-dien' | 'theo-nam';
      birth: { year: number; month: number; day: number; hour: number; gender: 'male' | 'female' };
      expectedVerdict: 'cung_huong' | 'khac_huong' | 'thieu_can_cu';
    }> = [
      // Bản thân
      { label: 'ban-than:cung_huong(steady)', topic: 'ban-than', birth: { year: 1990, month: 7, day: 15, hour: 0, gender: 'female' }, expectedVerdict: 'cung_huong' },
      { label: 'ban-than:cung_huong(friction)', topic: 'ban-than', birth: { year: 1990, month: 7, day: 3, hour: 16, gender: 'female' }, expectedVerdict: 'cung_huong' },
      { label: 'ban-than:khac_huong(tvS/bzF)', topic: 'ban-than', birth: { year: 1990, month: 7, day: 3, hour: 12, gender: 'male' }, expectedVerdict: 'khac_huong' },
      { label: 'ban-than:khac_huong(tvF/bzS)', topic: 'ban-than', birth: { year: 1990, month: 7, day: 9, hour: 12, gender: 'male' }, expectedVerdict: 'khac_huong' },
      { label: 'ban-than:thieu_can_cu', topic: 'ban-than', birth: { year: 1990, month: 1, day: 3, hour: 16, gender: 'female' }, expectedVerdict: 'thieu_can_cu' },
      // Tài–Điền
      { label: 'tai-dien:cung_huong(steady)', topic: 'tai-dien', birth: { year: 1990, month: 1, day: 4, hour: 20, gender: 'male' }, expectedVerdict: 'cung_huong' },
      { label: 'tai-dien:cung_huong(friction)', topic: 'tai-dien', birth: { year: 1990, month: 1, day: 27, hour: 12, gender: 'male' }, expectedVerdict: 'cung_huong' },
      { label: 'tai-dien:khac_huong', topic: 'tai-dien', birth: { year: 1990, month: 5, day: 1, hour: 20, gender: 'male' }, expectedVerdict: 'khac_huong' },
      { label: 'tai-dien:thieu_can_cu', topic: 'tai-dien', birth: { year: 1990, month: 1, day: 3, hour: 0, gender: 'female' }, expectedVerdict: 'thieu_can_cu' },
      // Theo năm
      { label: 'theo-nam:cung_huong', topic: 'theo-nam', birth: { year: 1990, month: 3, day: 3, hour: 8, gender: 'female' }, expectedVerdict: 'cung_huong' },
      { label: 'theo-nam:khac_huong', topic: 'theo-nam', birth: { year: 1990, month: 1, day: 15, hour: 8, gender: 'female' }, expectedVerdict: 'khac_huong' },
      { label: 'theo-nam:thieu_can_cu', topic: 'theo-nam', birth: { year: 1990, month: 1, day: 3, hour: 0, gender: 'female' }, expectedVerdict: 'thieu_can_cu' },
      // Edge regressions discovered by 1260-chart stress scan (month clash + partial tam hình, annual Bính Thất Sát anchor)
      { label: 'ban-than:clash_plus_partial_tam_hinh_no_undefined', topic: 'ban-than', birth: { year: 1995, month: 5, day: 9, hour: 4, gender: 'male' }, expectedVerdict: 'thieu_can_cu' },
      { label: 'theo-nam:annual_that_sat_anchor_verified', topic: 'theo-nam', birth: { year: 1990, month: 11, day: 21, hour: 16, gender: 'female' }, expectedVerdict: 'thieu_can_cu' },
    ];

    for (const c of realCases) {
      const bundle = computeSyntheticBundle(c.birth);
      const reading = await synthesizeGroundedTopicReading(bundle, c.topic, {
        modelClient: validEchoClient(),
      });
      expect(reading.mode, c.label).toBe('agent_verified');
      expect(reading.verified, c.label).toBe(true);
      expect(reading.packet.crossCheck?.verdict, c.label).toBe(c.expectedVerdict);
      expect(reading.draft.verdict, c.label).toBe(c.expectedVerdict);
      expect(reading.packet.crossCheck?.baziSummaryVi ?? '', c.label).not.toMatch(/tân\s+biên/i);
      expect(findForbiddenPiiKeys(reading.packet), c.label).toEqual([]);

      // 1-to-1 parity with direct Tier-2 shared/engine/rules/baziZbzqEvaluators & Tử Vi direction consistency
      const directBaziEval =
        c.topic === 'ban-than'
          ? evaluateBaziSelf((bundle as any).bazi)
          : c.topic === 'tai-dien'
            ? evaluateBaziWealth((bundle as any).bazi)
            : evaluateBaziAnnual((bundle as any).bazi, 2026);
      expect(directBaziEval.direction, `${c.label}:baziDirParity`).toBe(reading.packet.crossCheck?.baziDirection);
      expect(directBaziEval.sourceId, `${c.label}:baziSourceParity`).toBe(reading.packet.crossCheck?.baziSourceId);

      // Verify Tử Vi direction matches deterministic rule aggregation and reconciles with expectedVerdict
      const tuviRules = reading.packet.matchedRules.filter((r) => r.system === 'tuvi-nam-phai');
      const hasTvSteady = tuviRules.some((r) => r.direction === 'steady');
      const hasTvFriction = tuviRules.some((r) => r.direction === 'friction');
      const expectedTuViDir =
        hasTvSteady && !hasTvFriction ? 'steady' : !hasTvSteady && hasTvFriction ? 'friction' : 'undetermined';
      expect(reading.packet.crossCheck?.tuviDirection, `${c.label}:tuviDirParity`).toBe(expectedTuViDir);
      if (c.expectedVerdict === 'cung_huong') {
        expect(expectedTuViDir, `${c.label}:tuviDir`).toBe(directBaziEval.direction);
        expect(expectedTuViDir, `${c.label}:tuviDirNotUndet`).not.toBe('undetermined');
      } else if (c.expectedVerdict === 'khac_huong') {
        expect(expectedTuViDir, `${c.label}:tuviDirNotUndet`).not.toBe('undetermined');
        expect(expectedTuViDir, `${c.label}:tuviDirOpposite`).not.toBe(directBaziEval.direction);
      }
    }
  });

  it('proves single-condition Bát Tự counterfactual flip changes ONLY Bát Tự verdict & practicalImplicationVi while Tử Vi claims stay identical', async () => {
    // Hold Tử Vi 100% constant on 1990-05-05 00:00 (Mệnh Thiên Tướng Đắc -> steady)
    // Fix Year/Month/Day pillars identically and mutate ONLY Hour pillar (Mậu Thìn -> Đinh Sửu) to flip cung_huong -> khac_huong ([41])
    const baseBundle = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });

    const steadyBaziBundle = structuredClone(baseBundle);
    (steadyBaziBundle as any).bazi = makeBazi(
      [['Kỷ', 'Hợi'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Mậu', 'Thìn']],
      'CAN_BANG',
    );
    const steadyRes = await synthesizeGroundedTopicReading(steadyBaziBundle, 'ban-than', {
      modelClient: validEchoClient(),
    });
    expect(steadyRes.verified).toBe(true);
    expect(steadyRes.draft.verdict).toBe('cung_huong');

    const flippedBaziBundle = structuredClone(baseBundle);
    (flippedBaziBundle as any).bazi = makeBazi(
      [['Kỷ', 'Hợi'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Đinh', 'Sửu']],
      'CAN_BANG',
    );
    const flippedRes = await synthesizeGroundedTopicReading(flippedBaziBundle, 'ban-than', {
      modelClient: validEchoClient(),
    });
    expect(flippedRes.verified).toBe(true);
    expect(flippedRes.draft.verdict).toBe('khac_huong');

    // Tử Vi claims remain 100% identical while Bát Tự verdict and practicalImplicationVi flip!
    const steadyTuViClaims = steadyRes.draft.claims.filter((c) => c.system === 'tuvi-nam-phai');
    const flippedTuViClaims = flippedRes.draft.claims.filter((c) => c.system === 'tuvi-nam-phai');
    expect(flippedTuViClaims).toEqual(steadyTuViClaims);
    expect(flippedRes.draft.practicalImplicationVi).not.toBe(steadyRes.draft.practicalImplicationVi);
    expect(flippedRes.draft.crossCheckSummaryVi).not.toBe(steadyRes.draft.crossCheckSummaryVi);
  });

  it('retrieves all 7 curated bazi-zbzq excerpts (incl. EX-CTBG-DIEU-HAU) cleanly with zero Tân Biên bleed and strictly blocks III.3.2.16–18 & II.11', async () => {
    const retriever = new RepoVerifiedSourceRetriever();
    const expectedByTopic: Array<{ topic: 'ban-than' | 'tai-dien' | 'theo-nam'; sourceId: string; excerptId: string }> = [
      { topic: 'ban-than', sourceId: 'ZBZQ-CAN-CHI-THONG-CAN', excerptId: 'EX-ZBZQ-CAN-CHI-THONG-CAN' },
      { topic: 'ban-than', sourceId: 'ZBZQ-KIEN-LOC-DUONG-NHAN', excerptId: 'EX-ZBZQ-KIEN-LOC-DUONG-NHAN' },
      { topic: 'ban-than', sourceId: 'ZBZQ-THUONG-QUAN', excerptId: 'EX-ZBZQ-THUONG-QUAN' },
      { topic: 'ban-than', sourceId: 'CTBG-DIEU-HAU', excerptId: 'EX-CTBG-DIEU-HAU' },
      { topic: 'tai-dien', sourceId: 'ZBZQ-LUAN-TAI', excerptId: 'EX-ZBZQ-LUAN-TAI' },
      { topic: 'tai-dien', sourceId: 'ZBZQ-TAP-KHI-MO-KHO', excerptId: 'EX-ZBZQ-TAP-KHI-MO-KHO' },
      { topic: 'theo-nam', sourceId: 'ZBZQ-HANH-VAN', excerptId: 'EX-ZBZQ-HANH-VAN' },
      { topic: 'theo-nam', sourceId: 'CTBG-DIEU-HAU', excerptId: 'EX-CTBG-DIEU-HAU' },
    ];

    for (const item of expectedByTopic) {
      const excerpts = await retriever.retrieveSupportingExcerpts({
        topic: item.topic,
        sourceIds: [item.sourceId, 'TB-III.3.2.16', 'TB-II.11.2.1'],
        hourKnown: true,
      });
      expect(excerpts.map((e) => e.excerptId), item.excerptId).toEqual([item.excerptId]);
      expect(excerpts[0]!.system).toBe('bazi-zbzq');
      expect(excerpts[0]!.kind).toBe('supporting_excerpt');
      expect(excerpts[0]!.excerptVi).not.toMatch(/tân\s+biên|tử\s+vi/i);
    }
  });

  it('QA #23 Regression 1: dense 5-topic MCP/Oracle payloads stay strictly < 12,000 B with exact verdict parity and zero PII', () => {
    const denseCases = [
      {
        label: 'ChartA_1994_Dense5Topics',
        args: { action: 'chart', name: 'ChartA-Dense', date: '1994-05-19', time: '21:30', gender: 'female', location: 'Đà Nẵng', targetYear: 2026 },
        birth: { year: 1994, month: 5, day: 19, hour: 21, minute: 30, gender: 'female' as const, birthLocation: 'Đà Nẵng' },
      },
      {
        label: 'ChartB_1990_Dense',
        args: { action: 'chart', name: 'ChartB-Dense', date: '1990-03-15', time: '00:30', gender: 'male', location: 'Hà Nội', targetYear: 2026 },
        birth: { year: 1990, month: 3, day: 15, hour: 0, minute: 30, gender: 'male' as const, birthLocation: 'Hà Nội' },
      },
      {
        label: 'OpenClaw_1988',
        args: { action: 'chart', name: 'OpenClaw-Alpha', date: '1988-11-08', time: '08:30', gender: 'male', location: 'TP.HCM', targetYear: 2026 },
        birth: { year: 1988, month: 11, day: 8, hour: 8, minute: 30, gender: 'male' as const, birthLocation: 'TP.HCM' },
      },
    ];

    for (const dc of denseCases) {
      const oracle = executeAgentOracleAction(dc.args);
      expect(oracle.ok, dc.label).toBe(true);
      if (!oracle.ok) continue;

      const bytes = Buffer.byteLength(JSON.stringify(oracle.payload), 'utf8');
      expect(bytes, `${dc.label} (${bytes} B)`).toBeLessThan(12_000);

      const gr = oracle.payload.groundedReadings as Record<string, any>;
      expect(Object.keys(gr).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());
      expect(gr['suc-khoe']).toBeUndefined();

      const bundle = computeSyntheticBundle(dc.birth);
      for (const topic of GROUNDED_READING_TOPICS) {
        const direct = synthesizeGroundedTopicReadingSync(bundle, topic);
        expect(gr[topic].verified, `${dc.label}:${topic}`).toBe(true);
        expect(gr[topic].verdict, `${dc.label}:${topic}`).toBe(direct.draft.verdict);
        expect(gr[topic].matchedRuleIds, `${dc.label}:${topic}`).toEqual(
          direct.packet.matchedRules.map((r) => r.ruleId),
        );
      }
    }
  });

  it('QA #23 Regression 2: verifier blocks ALL 12-palace & omitted-"chi" unknown-hour bypasses, cross-check borrowed-star promotion, and Bát Tự citing Tân Biên', () => {
    const unknownBundle = computeSyntheticBundle({
      year: 1994,
      month: 5,
      day: 19,
      hour: 12,
      gender: 'female',
      hourCertaintyMode: 'UNKNOWN',
    });
    const unknownPacket = buildReadingEvidencePacket(unknownBundle, 'ban-than');

    // QA #38-1: deterministic unknown-hour drafts MUST pass verifyReadingDraft cleanly across all 5 topics
    // (safe phrase "12 cung Tử Vi" is stripped while genuine "sao Tử Vi" leaks remain blocked!)
    for (const topic of GROUNDED_READING_TOPICS) {
      const pkt = buildReadingEvidencePacket(unknownBundle, topic);
      const detUnknown = buildDeterministicReadingDraft(pkt, []);
      const okCheck = verifyReadingDraft(detUnknown, pkt, []);
      expect(okCheck.ok, `deterministic-unknown:${topic}:${okCheck.violations.join(',')}`).toBe(true);
    }

    const starLeakUnknown: ReadingDraft = {
      topic: 'ban-than',
      verdict: 'thieu_can_cu',
      claims: [],
      crossCheckSummaryVi: '',
      practicalImplicationVi: '',
      supportingExcerptIds: [],
      abstentionVi: 'Chưa có giờ sinh nhưng sao Tử Vi tọa thủ rất thuận lợi.',
    };
    const starLeakRes = verifyReadingDraft(starLeakUnknown, unknownPacket, []);
    expect(starLeakRes.ok).toBe(false);
    expect(starLeakRes.violations).toContain('unknown_hour_star_claim_forbidden:Tử Vi');

    const hostileUnknownTexts = [
      'Chưa có giờ sinh nhưng cung Phụ Mẫu tại chi Dần và cung Tật Ách tại chi Tý vẫn thuận.',
      'Chưa có giờ sinh nhưng cung Mệnh đóng ở Tý và cung Quan Lộc ở Mão.',
      'Chưa có giờ sinh nhưng cung Thiên Di cư Ngọ, cung Nô Bộc an tại Sửu.',
      'Chưa có giờ sinh nhưng cung Tử Tức tại Hợi và cung Huynh Đệ ở Mùi.',
    ];
    for (const hostileText of hostileUnknownTexts) {
      const draft: ReadingDraft = {
        topic: 'ban-than',
        verdict: 'thieu_can_cu',
        claims: [],
        crossCheckSummaryVi: '',
        practicalImplicationVi: '',
        supportingExcerptIds: [],
        abstentionVi: hostileText,
      };
      const res = verifyReadingDraft(draft, unknownPacket, []);
      expect(res.ok, hostileText).toBe(false);
      expect(res.violations, hostileText).toContain('unknown_hour_palace_or_hour_claim_forbidden');
    }

    // Borrowed-star promotion inside crossCheckSummaryVi on dual-palace topic (Tử Vi direct on Điền Trạch, borrowed on Tài Bạch)
    const dtBundle = computeSyntheticBundle({ year: 1990, month: 1, day: 5, hour: 0, gender: 'male' });
    const palaces = ((dtBundle.activeSheet as any).palacesByBranch ?? []) as any[];
    const tb = palaces.find((p) => p.palaceName === 'Tài Bạch');
    const dt = palaces.find((p) => p.palaceName === 'Điền Trạch');
    tb.majorStars = [];
    tb.voChinhDieu = true;
    tb.borrowedMajorStars = [{ name: 'Tử Vi', brightness: 'Miếu', sihuaTransform: null }];
    dt.majorStars = [{ name: 'Tử Vi', brightness: 'Miếu', sihuaTransform: null }];
    const tdPacket = buildReadingEvidencePacket(dtBundle, 'tai-dien');
    const tdBase = buildDeterministicReadingDraft(tdPacket, []);

    const promotedCrossCheck: ReadingDraft = {
      ...tdBase,
      crossCheckSummaryVi: 'Tại Tài Bạch có Tử Vi cư trực tiếp tạo nền tích lũy mạnh.',
    };
    const rBorrowedCc = verifyReadingDraft(promotedCrossCheck, tdPacket, []);
    expect(rBorrowedCc.ok).toBe(false);
    expect(rBorrowedCc.violations).toContain('crossCheckSummaryVi:borrowed_star_promoted_direct:Tử Vi');

    // Bát Tự citing Tân Biên inside crossCheckSummaryVi or Bát Tự claim MUST be rejected
    const selfBundle = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });
    const selfPacket = buildReadingEvidencePacket(selfBundle, 'ban-than');
    const selfBase = buildDeterministicReadingDraft(selfPacket, []);
    const baziClaimIdx = selfBase.claims.findIndex((c) => c.system === 'bazi-zbzq');
    expect(baziClaimIdx).toBeGreaterThanOrEqual(0);
    const leakedBaziDraft: ReadingDraft = {
      ...selfBase,
      claims: selfBase.claims.map((c, idx) =>
        idx === baziClaimIdx ? { ...c, explanationVi: `${c.explanationVi} Tham khảo thêm Tân Biên.` } : c,
      ),
    };
    const rLeak = verifyReadingDraft(leakedBaziDraft, selfPacket, []);
    expect(rLeak.ok).toBe(false);
    expect(rLeak.violations.some((v) => v.includes('bazi_text_cited_tan_bien'))).toBe(true);
  });

  it('Wave 3 Regressions [23], [26], [31], [33], [U4], [U5]: exact ZBZQ evaluator guards & annual year precedence', () => {
    // [23]: Dương Nhận checks ALL hidden stems (Sửu hides secondary Tân Chính Quan for Giáp DM -> must NOT claim Quan/Sát absent!)
    const duongNhanSecondary = makeBazi(
      [['Kỷ', 'Sửu'], ['Đinh', 'Mão'], ['Giáp', 'Dần'], ['Bính', 'Dần']],
      'CAN_BANG',
    );
    const r23 = evaluateBaziSelf(duongNhanSecondary);
    expect(r23.ruleId).not.toBe('ZBZQ-BAN-THAN-DUONG-NHAN-BAI');
    expect(r23.direction).toBe('undetermined');

    // [26]: Neutral TKDX Day in Prio 10 must NEVER describe neutral stem as 'nghiêng về trợ lực'
    const neutralTkdxDay = makeBazi(
      [['Nhâm', 'Ngọ'], ['Quý', 'Mão'], ['Canh', 'Tý'], ['Đinh', 'Hợi']],
      'CAN_BANG',
      { targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ' },
    );
    const r26 = evaluateBaziAnnual(neutralTkdxDay, 2026);
    expect(r26.ruleId).toBe('ZBZQ-THEO-NAM-CAN-CHI-TRAI-CHIEU');
    expect(r26.direction).toBe('undetermined');
    expect(r26.summaryVi).not.toContain('nghiêng về trợ lực');
    expect(r26.summaryVi).toMatch(/trung tính/i);

    // [31]: Thất Sát thành cách Ấn arm must label 'Sát Ấn tương sinh' even when Thực Thần is also exposed
    const thatSatAnArm = makeBazi(
      [['Tân', 'Mùi'], ['Tân', 'Mão'], ['Kỷ', 'Tỵ'], ['Bính', 'Dần']],
      'THAN_NHUOC',
    );
    const r31 = evaluateBaziSelf(thatSatAnArm);
    expect(r31.ruleId).toBe('ZBZQ-BAN-THAN-THAT-SAT-THANH');
    expect(r31.direction).toBe('steady');
    expect(r31.summaryVi).toContain('Sát Ấn tương sinh');
    expect(r31.summaryVi).not.toContain('Thực Thần chế Sát');

    // [33]: Tài khố Mộc-DM self-punishment Thìn–Thìn must NOT qualify for the pure Earth-tomb clash exemption
    const mocSelfPunish = makeBazi(
      [['Giáp', 'Ngọ'], ['Mậu', 'Thìn'], ['Giáp', 'Thìn'], ['Bính', 'Dần']],
      'CAN_BANG',
    );
    const r33 = evaluateBaziWealth(mocSelfPunish);
    expect(r33.ruleId).not.toBe('ZBZQ-TAI-DIEN-TAI-KHO-THAU-THANH');
    expect(r33.direction).toBe('undetermined');

    // [U4]: Missing or unrecognized strengthClass must NOT emit strength-dependent steady/friction verdicts
    const unknownStrengthSelf: ZbzqBaziInput = {
      ...makeBazi([['Mậu', 'Thìn'], ['Kỷ', 'Tỵ'], ['Giáp', 'Dần'], ['Giáp', 'Tý']], 'THAN_VUONG'),
      strengthClass: undefined,
      strengthLabelVi: undefined,
    };
    const rU4Self = evaluateBaziSelf(unknownStrengthSelf);
    expect(rU4Self.direction).toBe('undetermined');
    const rU4Wealth = evaluateBaziWealth({
      ...makeBazi([['Ất', 'Mùi'], ['Mậu', 'Tý'], ['Mậu', 'Thân'], ['Bính', 'Thìn']], 'THAN_VUONG'),
      strengthClass: 'UNRECOGNIZED',
      strengthLabelVi: undefined,
    });
    expect(rU4Wealth.direction).toBe('undetermined');
    const rU4Annual = evaluateBaziAnnual(
      {
        ...makeBazi([['Mậu', 'Thìn'], ['Kỷ', 'Tỵ'], ['Giáp', 'Dần'], ['Giáp', 'Tý']], 'THAN_VUONG'),
        strengthClass: undefined,
        strengthLabelVi: undefined,
      },
      2026,
    );
    expect(rU4Annual.direction).toBe('undetermined');

    // [U5]: Prefer targetYearFallback over stale bazi.luuNien and recompute Can-Chi for 2027 (Đinh Mùi)
    const stale2026Bazi = makeBazi(
      [['Mậu', 'Tuất'], ['Tân', 'Dậu'], ['Giáp', 'Dần'], ['Kỷ', 'Tỵ']],
      'CAN_BANG',
      { targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ' },
    );
    const rU5Annual = evaluateBaziAnnual(stale2026Bazi, 2027);
    expect(rU5Annual.summaryVi).toContain('2027');
    expect(rU5Annual.summaryVi).toContain('Đinh Mùi');
    expect(rU5Annual.summaryVi).not.toContain('Bính Ngọ');
    expect(rU5Annual.ruleId).toBe('ZBZQ-THEO-NAM-KY-THAN-PHA-CACH');

    const staleDayOnly = makeBazi(
      [['Nhâm', 'Sửu'], ['Quý', 'Mão'], ['Canh', 'Tý']],
      'CAN_BANG',
      { targetYear: 2026, stemVi: 'Bính', branchVi: 'Ngọ' },
    );
    const rU5DayOnly = buildDayOnlyBaziObservations(staleDayOnly, 2027)!;
    const annualObs = rU5DayOnly.observations.find((o) => o.observationId === 'ZBZQ-DAY3-LUU-NIEN-THAM-KHAO')!;
    expect(annualObs).toBeDefined();
    expect(annualObs.textVi).toContain('2027');
    expect(annualObs.textVi).toContain('Đinh Mùi');
    expect(annualObs.textVi).not.toContain('Bính Ngọ');
  });

  it('Wave 3 Regressions [24], [32], [34]: transformation host dedupe, unaudited override abstention, and annual bazi_annual facts', async () => {
    // [24]: Transformation host (Hóa Lộc on Liêm Trinh) is NOT listed again as its own co-resident
    const mockPalaces: TopicPalaceInput[] = Array.from({ length: 12 }, (_, idx) => ({
      branchIndex: idx,
      branchVi: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'][idx]!,
      palaceName: idx === 0 ? 'Mệnh' : `Cung ${idx}`,
      isMenh: idx === 0,
      voChinhDieu: idx !== 0,
      tuanTrung: false,
      trietLo: false,
      majorStars: idx === 0
        ? [
            { name: 'Liêm Trinh', brightness: 'Miếu', sihuaTransform: 'Hóa Lộc' },
            { name: 'Thiên Phủ', brightness: 'Vượng', sihuaTransform: null },
          ]
        : [],
      minorStars: idx === 0
        ? [{ name: 'Văn Khúc', brightness: 'Đắc', sihuaTransform: 'Hóa Quyền' }]
        : [],
      borrowedMajorStars: [],
      ...(idx === 0 ? { trangSinhLabel: 'Tràng Sinh' } : {}),
    }));
    const hostPkt = buildTopicEvidencePacketCore(
      {
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        palacesByBranch: mockPalaces,
        menhBranch: 0,
      },
      'ban-than',
    );
    const hoaLocRule = hostPkt.matchedRules.find((r) => r.placementVi.includes('Hóa Lộc (gắn với Liêm Trinh'));
    expect(hoaLocRule).toBeDefined();
    expect(hoaLocRule!.placementVi).toContain('đồng cung với Thiên Phủ');
    expect(hoaLocRule!.placementVi).not.toMatch(/đồng cung với[^.)]*Liêm Trinh/);

    // [32]: Unaudited pendingSourceAudit override NEVER emits matchedRule or cung_huong
    const bundle = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });
    const unauditedOverride: BaziTopicEvaluator = (ctx) => ({
      direction: 'steady',
      ruleId: 'UNAUDITED-FAKE-RULE',
      summaryVi: 'Quy tắc thử nghiệm chưa đối chiếu nguyên văn.',
      anchorVi: 'chưa kiểm duyệt',
      sourceId: 'ZBZQ-UNAUDITED',
      sourceVi: 'Nguồn chưa kiểm duyệt',
      flipVi: 'Chờ kiểm duyệt.',
      factIds: ctx.pillarFactIds,
      pendingSourceAudit: true,
    });
    const r32Pkt = buildReadingEvidencePacket(bundle, 'ban-than', {
      baziEvaluatorOverrides: { 'ban-than': unauditedOverride },
    });
    expect(r32Pkt.crossCheck?.verdict).toBe('thieu_can_cu');
    expect(r32Pkt.crossCheck?.baziDirection).toBe('undetermined');
    expect(r32Pkt.uncertainty.hasDeterminedBazi).toBe(false);
    expect(r32Pkt.matchedRules.some((r) => r.system === 'bazi-zbzq')).toBe(false);
    expect(r32Pkt.allowedSourceBySystem['bazi-zbzq']).not.toContain('ZBZQ-UNAUDITED');

    // [34]: Annual theo-nam packet emits explicit bazi_annual pillar & contact facts and cites them in matched Bát Tự rules
    const annualBundle = computeSyntheticBundle({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female', targetYear: 2026 });
    const annualReading = await synthesizeGroundedTopicReading(annualBundle, 'theo-nam', {
      modelClient: validEchoClient(),
    });
    expect(annualReading.mode).toBe('agent_verified');
    expect(annualReading.verified).toBe(true);
    const annualPillarFact = annualReading.packet.facts.find((f) => f.factId === 'bazi:annual:pillar');
    expect(annualPillarFact).toBeDefined();
    expect(annualPillarFact!.kind).toBe('bazi_annual');
    expect(annualPillarFact!.summaryVi).toContain('2026');
    expect(annualPillarFact!.summaryVi).toContain('Bính Ngọ');
    const baziAnnualRule = annualReading.packet.matchedRules.find((r) => r.system === 'bazi-zbzq');
    expect(baziAnnualRule).toBeDefined();
    expect(baziAnnualRule!.factIds).toContain('bazi:annual:pillar');

    // Also verify contact facts on a clashed annual case (1991-09-09 14:00 female in 2026)
    const clashBundle = computeSyntheticBundle({ year: 1991, month: 9, day: 9, hour: 14, gender: 'female', targetYear: 2026 });
    const clashReading = await synthesizeGroundedTopicReading(clashBundle, 'theo-nam', {
      modelClient: validEchoClient(),
    });
    expect(clashReading.mode).toBe('agent_verified');
    expect(clashReading.verified).toBe(true);
    const annualContacts = clashReading.packet.facts.filter((f) => f.factId.startsWith('bazi:annual:contact:'));
    expect(annualContacts.length).toBeGreaterThan(0);
    expect(annualContacts.every((f) => f.kind === 'bazi_annual')).toBe(true);
    const clashBaziRule = clashReading.packet.matchedRules.find((r) => r.system === 'bazi-zbzq');
    expect(clashBaziRule!.factIds).toContain('bazi:annual:pillar');
    expect(clashBaziRule!.factIds.some((id) => id.startsWith('bazi:annual:contact:'))).toBe(true);
  });

  it('Cùng Thông Bảo Giám Điều Hậu: 4-pillar exposed/hidden/missing + annual supplement + 3-pillar isolation + server crossCheck zero-PII', async () => {
    // 1. Exposed in 4 pillars
    const exposedBazi: ZbzqBaziInput = {
      ...makeBazi([['Bính', 'Dần'], ['Quý', 'Tý'], ['Giáp', 'Thân'], ['Mậu', 'Thìn']], 'CAN_BANG'),
      dieuHauGodsVi: ['Bính', 'Đinh'],
      dieuHauSummaryVi: 'Mùa Đông hàn lạnh, ưu tiên Hỏa ấm điều hậu.',
    };
    const dhExposed = evaluateCungThongDieuHau(exposedBazi, { hourKnown: true, targetYear: 2026 })!;
    expect(dhExposed.sourceId).toBe('CTBG-DIEU-HAU');
    expect(dhExposed.presenceStatus).toBe('exposed_in_chart');
    expect(dhExposed.exposedStemsVi).toEqual(['Bính']);
    expect(dhExposed.annualMatchedStemsVi).toEqual(['Bính', 'Đinh']);
    expect(dhExposed.summaryVi).toContain('đã lộ thiên can');
    expect(dhExposed.summaryVi).toContain('Lưu niên 2026 (Bính Ngọ) mang khí');
    expect(dhExposed.sourceVi).toContain('Cùng Thông Bảo Giám');
    expect(`${dhExposed.summaryVi} ${dhExposed.sourceVi}`).not.toMatch(/Tân Biên|Tử Vi/i);

    // 2. Hidden-only in 4 pillars
    const hiddenBazi: ZbzqBaziInput = {
      ...makeBazi([['Nhâm', 'Tý'], ['Quý', 'Sửu'], ['Giáp', 'Dần'], ['Canh', 'Ngọ']], 'CAN_BANG'),
      dieuHauGodsVi: ['Bính'],
      dieuHauSummaryVi: 'Mùa Đông lạnh, cần Bính Hỏa sưởi ấm.',
    };
    const dhHidden = evaluateCungThongDieuHau(hiddenBazi, { hourKnown: true })!;
    expect(dhHidden.presenceStatus).toBe('hidden_in_chart');
    expect(dhHidden.hiddenStemsVi).toEqual(['Bính']);
    expect(dhHidden.summaryVi).toContain('tàng ẩn trong địa chi');

    // 3. Missing in 4 pillars
    const missingBazi: ZbzqBaziInput = {
      ...makeBazi([['Nhâm', 'Tý'], ['Quý', 'Hợi'], ['Giáp', 'Thân'], ['Canh', 'Thân']], 'CAN_BANG'),
      dieuHauGodsVi: ['Bính'],
      dieuHauSummaryVi: 'Mùa Đông hàn lạnh, cần Bính Hỏa.',
    };
    const dhMissing = evaluateCungThongDieuHau(missingBazi, { hourKnown: true })!;
    expect(dhMissing.presenceStatus).toBe('missing_in_chart');
    expect(dhMissing.summaryVi).toContain('chưa thấy trong tứ trụ gốc, cần đại vận hoặc lưu niên bổ trợ');

    // 4. 3-pillar unknown-hour strictly ignores pillars[3] even when pillars[3] carries Bính!
    const hourHasBinh: ZbzqBaziInput = {
      ...makeBazi([['Nhâm', 'Tý'], ['Quý', 'Hợi'], ['Giáp', 'Thân'], ['Bính', 'Ngọ']], 'THAN_VUONG'),
      dieuHauGodsVi: ['Bính'],
      dieuHauSummaryVi: 'Mùa Đông hàn lạnh, cần Bính Hỏa.',
    };
    const dh3 = evaluateCungThongDieuHau(hourHasBinh, { hourKnown: false })!;
    expect(dh3.presenceStatus).toBe('missing_in_chart');
    expect(dh3.summaryVi).toContain('chưa thấy trong 3 trụ đã biết; trụ Giờ vẫn có thể bổ sung');
    expect(dh3.summaryVi).not.toMatch(/Thân\s+Vượng|Thân\s+Nhược|Tân\s+Biên|Tử\s+Vi/i);

    const dayOnlyRep = buildDayOnlyBaziObservations(hourHasBinh, 2026)!;
    const obs8 = dayOnlyRep.observations.find((o) => o.observationId === 'CTBG-DAY3-DIEU-HAU');
    expect(obs8).toBeDefined();
    expect(obs8!.titleVi).toBe('Điều Hậu theo mùa sinh (Cùng Thông Bảo Giám)');
    expect(dayOnlyRep.sourceSummaryVi).toContain('Cùng Thông Bảo Giám');

    // 5. Real WASM bundle -> server packet attaches dieuHauNoteVi & CTBG-DIEU-HAU on ban-than & theo-nam with zero PII & zero verdict mutation
    const realBundle = computeSyntheticBundle({ year: 1990, month: 7, day: 3, hour: 12, gender: 'male', targetYear: 2026 });
    const noDieuHauBundle = structuredClone(realBundle) as any;
    noDieuHauBundle.bazi.dieuHauGodsVi = [];
    noDieuHauBundle.bazi.dieuHauSummaryVi = '';
    const selfPkt = buildReadingEvidencePacket(realBundle, 'ban-than');
    const selfPktNoDh = buildReadingEvidencePacket(noDieuHauBundle, 'ban-than');
    const annualBundleDh = computeSyntheticBundle({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female', targetYear: 2026 });
    const annualPkt = buildReadingEvidencePacket(annualBundleDh, 'theo-nam');
    expect(findForbiddenPiiKeys(selfPkt)).toEqual([]);
    expect(findForbiddenPiiKeys(annualPkt)).toEqual([]);
    expect(selfPkt.crossCheck?.dieuHauNoteVi).toMatch(/Cùng Thông Bảo Giám/);
    expect(selfPkt.crossCheck?.dieuHauSourceVi).toMatch(/Cùng Thông Bảo Giám/);
    expect(selfPktNoDh.crossCheck?.dieuHauNoteVi).toBeUndefined();
    expect(selfPkt.crossCheck?.verdict).toBe('khac_huong');
    expect(selfPkt.crossCheck?.verdict).toBe(selfPktNoDh.crossCheck?.verdict);
    expect(selfPkt.allowedSourceBySystem['bazi-zbzq']).toContain('CTBG-DIEU-HAU');
    expect(annualPkt.crossCheck).not.toBeNull();
    expect(annualPkt.crossCheck!.dieuHauNoteVi).toMatch(/Cùng Thông Bảo Giám/);
    expect(annualPkt.allowedSourceBySystem['bazi-zbzq']).toContain('CTBG-DIEU-HAU');
    const selfVerified = await synthesizeGroundedTopicReading(realBundle, 'ban-than', {
      modelClient: validEchoClient(),
    });
    expect(selfVerified.mode).toBe('agent_verified');
    expect(selfVerified.verified).toBe(true);
    expect(selfVerified.draft.verdict).toBe('khac_huong');
  });

  it('CodeRabbit accuracy locks (#20, #23, #24, #27): both-side Thìn–Tuất protection, 3-pillar tam hình, Thực Thần full condition, and full-set sole Dụng Thần', () => {
    // #20: Thìn–Tuất clash protected on Tuất side by Mão lục hợp does NOT emit unresolved L224 friction
    const thinTuatProtectedByMao = makeBazi(
      [['Nhâm', 'Mão'], ['Mậu', 'Thìn'], ['Kỷ', 'Hợi'], ['Bính', 'Tuất']],
      'CAN_BANG',
    );
    const res20 = evaluateBaziWealth(thinTuatProtectedByMao);
    expect(res20.ruleId).not.toBe('ZBZQ-TAI-DIEN-MO-KHO-THUY-XUNG-KIEP');

    // #23: 3-pillar complete tam hình (Dần–Tỵ–Thân) is detected in Day-Only mode
    const threeTamHinh = makeBazi([['Giáp', 'Dần'], ['Bính', 'Tỵ'], ['Canh', 'Thân']], 'CAN_BANG');
    const rep23 = buildDayOnlyBaziObservations(threeTamHinh, 2026)!;
    expect(rep23.threePillarMonthHarmCount).toBeGreaterThanOrEqual(1);
    const obs23 = rep23.observations.find((o) => o.observationId === 'ZBZQ-DAY3-TUONG-TAC-BA-CHI')!;
    expect(obs23.textVi).toContain('tam hình đủ bộ Dần–Tỵ–Thân');

    // #24: Thực Thần + Thiên Ấn + Thiên Tài + Thất Sát must NOT falsely say "thiếu Tài chế"
    const thucAnTaiSat = makeBazi(
      [['Tân', 'Sửu'], ['Đinh', 'Mão'], ['Quý', 'Tỵ'], ['Kỷ', 'Thìn']], // Pure Mão month (Ất = Thực Thần for Quý DM); Tân=Thiên Ấn, Đinh=Thiên Tài, Kỷ=Thất Sát
      'CAN_BANG',
    );
    const res24 = evaluateBaziSelf(thucAnTaiSat);
    expect(res24.ruleId).toBe('ZBZQ-BAN-THAN-THUC-THAN-BAI');
    expect(res24.summaryVi).not.toContain('thiếu Tài chế');
    expect(res24.summaryVi).toContain('Thất Sát đảng Sát');

    // #27: TAI pattern exposing BOTH Chính Tài (Kỷ) and Thiên Tài (Mậu) must NOT treat binding Mậu as sole Dụng Thần bound away
    const twoTaiExposed = makeBazi(
      [['Kỷ', 'Sửu'], ['Mậu', 'Thìn'], ['Giáp', 'Dần'], ['Bính', 'Ngọ']],
      'THAN_VUONG',
      { targetYear: 2023, stemVi: 'Quý', branchVi: 'Mão' }, // Quý binds Mậu (Mậu-Quý hợp), but Kỷ Chính Tài remains!
    );
    const res27 = evaluateBaziAnnual(twoTaiExposed, 2023);
    expect(res27.ruleId).not.toBe('ZBZQ-THEO-NAM-HOP-KHU-DUNG-THAN');

    // #21: resolveBaziAnnualCanChi recalculates Ten Gods when dmStemOverride differs from original Day Master
    const origAnnual = resolveBaziAnnualCanChi(twoTaiExposed, 2023)!;
    expect(origAnnual.stemTenGod).toBe('Chính Ấn'); // Giáp DM vs Quý = Chính Ấn
    const overriddenAnnual = resolveBaziAnnualCanChi(twoTaiExposed, 2023, 'Bính')!;
    expect(overriddenAnnual.stemTenGod).toBe('Chính Quan'); // Bính DM vs Quý = Chính Quan
    expect(overriddenAnnual.hiddenMainTenGod).toBe('Chính Ấn'); // Bính DM vs Mão(Ất) = Chính Ấn
  });
});
