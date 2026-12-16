import { beforeAll, describe, expect, it } from 'vitest';
import type {
  EvidenceFact,
  EvidenceMatchedRule,
  GroundedReadingTopic,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../shared/groundedReadingTypes.js';
import {
  buildPalaceBlockers,
  collectPalaceFacts,
  createDefaultExpandedTopicHelperKit,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../../shared/engine/helpers/palaceHelpers.js';
import { palaceContext } from '../../shared/engine/rules/palaceContext.js';
import { extractExpandedMenhPhanCucRules } from '../../shared/engine/rules/tanBienExpandedRules.js';
import {
  extractWave3AnnualRules,
  extractWave3BanThanRules,
  extractWave3QuanLocRules,
  extractWave3TaiDienRules,
  toWebAnnualFocusNote,
  toWebGroundedNote,
  toWebWealthReading,
  WAVE3_DEFAULT_HELPER_KIT,
  WAVE3_SOURCE_IDS,
  type Wave3SourceId,
} from '../../shared/tanBienWave3Rules.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  buildDeterministicReadingDraft,
  verifyReadingDraft,
} from '../../api/_lib/readingAgent.js';
import { findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import { WAVE3_CURATED_EXCERPTS } from '../../api/_lib/readingSourceExcerptsWave3.js';
import { sanitizeSourceExcerpt } from '../../api/_lib/readingSourceRetriever.js';
import type { WebFullBundle } from '../../apps/web/src/types/viewModels.js';

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const PALACE_ORDER = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
] as const;

const FORBIDDEN_PROSE_RE =
  /(?:giảm\s+thọ|tăng\s+(?:thêm\s+)?tuổi\s+thọ|chết\s+non|đoản\s+mệnh|đao\s+thương|xe\s+cộ|ám\s+muội|bần\s+cùng|khốn\s+khổ|anh\s+hùng\s+dân\s+tộc|chiến\s+công|thời\s+loạn|hình\s+ngục|tù\s+tội|\bnên\s+làm\b|\bnên\s+tránh\b|chắc\s+chắn|100%|chẩn\s+đoán|chữa\s+bệnh|điều\s+trị|kê\s+đơn|uống\s+thuốc|xuất\s+gia)/i;

const INTERNAL_CORPUS_MARKER_RE = /L\d{3,4}|sót chữ|đảo cực|tách \d+\.\d+|\(\?\)/i;
const BRIGHTNESS_IN_TERM_RE = /(?<!\p{L})(?:Miếu|Vượng|Đắc|Bình|Hãm)(?!\p{L})/u;
const BARE_THAM_KHAO_RE = /(?:^|\.\s+)Tham khảo\.\s*$/i;

const EXCERPT_BY_SOURCE = new Map(WAVE3_CURATED_EXCERPTS.map((e) => [e.sourceId, e]));

interface PalaceOverride {
  majorStars?: TopicStarInput[];
  minorStars?: TopicStarInput[];
  borrowedMajorStars?: TopicStarInput[];
  tuanTrung?: boolean;
  trietLo?: boolean;
  isThan?: boolean;
  trangSinhLabel?: string | null;
  thaiTueLabel?: string | null;
  tamKhongTypes?: string[];
}

function makeChartPalaces(
  menhBranchIndex: number,
  overridesByBranch: Record<number, PalaceOverride> = {},
): TopicPalaceInput[] {
  return BRANCHES.map((branchVi, idx) => {
    const rel = (idx - menhBranchIndex + 12) % 12;
    const palaceName = PALACE_ORDER[rel]!;
    const ov = overridesByBranch[idx] ?? {};
    const majors = ov.majorStars ?? [];
    return {
      branchIndex: idx,
      branchVi,
      palaceName,
      isMenh: idx === menhBranchIndex,
      isThan: ov.isThan ?? idx === menhBranchIndex,
      voChinhDieu: majors.length === 0,
      tuanTrung: ov.tuanTrung ?? false,
      trietLo: ov.trietLo ?? false,
      majorStars: majors,
      minorStars: ov.minorStars ?? [],
      borrowedMajorStars: ov.borrowedMajorStars ?? [],
      trangSinhLabel: ov.trangSinhLabel ?? null,
      thaiTueLabel: ov.thaiTueLabel ?? null,
      tamKhongTypes: ov.tamKhongTypes ?? [],
    };
  });
}

function star(name: string, brightness?: string, sihuaTransform?: string): TopicStarInput {
  return {
    name,
    ...(brightness ? { brightness } : {}),
    ...(sihuaTransform ? { sihuaTransform } : {}),
  };
}

function byPalaceName(palaces: readonly TopicPalaceInput[], name: string): TopicPalaceInput {
  const p = palaces.find((x) => x.palaceName === name);
  if (!p) throw new Error(`Missing palace ${name}`);
  return p;
}

function assertRuleInvariants(
  rule: EvidenceMatchedRule,
  allFacts: readonly EvidenceFact[],
  topic: GroundedReadingTopic,
  focusPalaces: readonly string[],
): void {
  // 1. Zero PII keys
  expect(findForbiddenPiiKeys(rule)).toEqual([]);

  // 2. Every factId must exist in allFacts
  const factSet = new Set(allFacts.map((f) => f.factId));
  expect(rule.factIds.length, `rule ${rule.ruleId} must cite at least 1 fact`).toBeGreaterThan(0);
  for (const fid of rule.factIds) {
    expect(factSet.has(fid), `rule ${rule.ruleId} cites missing factId ${fid}`).toBe(true);
  }

  // 3. Zero forbidden fatalistic/medical/longevity/violent tokens & Task 3 prose-hygiene gates
  const prose = [
    rule.term,
    rule.conditionVi,
    rule.placementVi,
    rule.flipConditionVi,
    rule.meaningVi,
    rule.practicalCueVi ?? '',
  ].join(' | ');
  expect(prose, `forbidden prose token in ${rule.ruleId}`).not.toMatch(FORBIDDEN_PROSE_RE);
  expect(prose, `internal corpus marker leaked in ${rule.ruleId}: ${prose}`).not.toMatch(
    INTERNAL_CORPUS_MARKER_RE,
  );
  expect(rule.term, `brightness word inside term in ${rule.ruleId}: ${rule.term}`).not.toMatch(
    BRIGHTNESS_IN_TERM_RE,
  );
  expect(
    rule.meaningVi.length,
    `meaningVi too short (<45 chars) in ${rule.ruleId}: ${rule.meaningVi}`,
  ).toBeGreaterThanOrEqual(45);
  expect(
    rule.meaningVi,
    `bare "Tham khảo." fragment in ${rule.ruleId}: ${rule.meaningVi}`,
  ).not.toMatch(BARE_THAM_KHAO_RE);
  expect(
    rule.practicalCueVi,
    `missing practicalCueVi in ${rule.ruleId}`,
  ).toBeDefined();
  expect(
    (rule.practicalCueVi ?? '').length,
    `practicalCueVi too short (<35 chars) in ${rule.ruleId}: ${rule.practicalCueVi}`,
  ).toBeGreaterThanOrEqual(35);
  expect(
    rule.practicalCueVi ?? '',
    `bare "Tham khảo." fragment in practicalCueVi of ${rule.ruleId}`,
  ).not.toMatch(BARE_THAM_KHAO_RE);

  // 4. Curated excerpt exists and passes sanitization cleanly
  const rawEx = EXCERPT_BY_SOURCE.get(rule.sourceId as Wave3SourceId);
  expect(rawEx, `missing Wave 3 curated excerpt for ${rule.sourceId}`).toBeDefined();
  expect(rawEx!.topics).toContain(topic);
  const sanitizedEx: SourceExcerpt = sanitizeSourceExcerpt({
    excerptId: rawEx!.excerptId,
    kind: 'supporting_excerpt',
    system: rawEx!.system,
    sourceId: rawEx!.sourceId,
    sourceLabelVi: rawEx!.sourceLabelVi,
    locatorVi: rawEx!.locatorVi,
    topic,
    excerptVi: rawEx!.excerptVi,
    sanitized: true,
  });
  expect(sanitizedEx.injectionStripped).toBeUndefined();

  // 5. Full ReadingAgent post-generation verifier pass (hallucinated star/palace/branch, borrowed-star promotion, safety)
  const palaceScope =
    topic === 'ban-than'
      ? 'Mệnh – Phúc Đức'
      : topic === 'tai-dien'
        ? 'Tài Bạch – Điền Trạch'
        : topic === 'nghe-nghiep'
          ? 'Quan Lộc'
          : topic === 'theo-nam'
            ? 'Đại hạn – Tiểu hạn'
            : 'Phu Thê';
  const packet: ReadingEvidencePacket = {
    schemaVersion: '1.0.0',
    topic,
    topicLabelVi: topic,
    silo: 'nam-phai',
    hourKnown: true,
    palaceName: palaceScope,
    focusPalaces,
    facts: allFacts,
    matchedRules: [rule],
    blockedOrAbstained: [],
    allowedSourceIds: [rule.sourceId],
    allowedSourceBySystem: { 'tuvi-nam-phai': [rule.sourceId], 'bazi-zbzq': [] },
    crossCheck: null,
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      hasMatchedTuViRule: true,
      hasDeterminedBazi: false,
      missingSourceIds: ['III.3.2.16', 'III.3.2.17', 'III.3.2.18'],
    },
  };
  const draft = buildDeterministicReadingDraft(packet, [sanitizedEx]);
  const ver = verifyReadingDraft(draft, packet, [sanitizedEx]);
  expect(ver.violations, `verifyReadingDraft failed for ${rule.ruleId}`).toEqual([]);
  expect(ver.ok).toBe(true);
}

describe('Tân Biên Wave 3 — 42/42 Clean 6-Chapter Actionable Rules', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  const verifiedSources = new Set<string>();

  it('Curated Excerpts cover 42/42 Wave 3 source IDs with clean non-fatalistic prose and <=600 chars', () => {
    expect(WAVE3_SOURCE_IDS.length).toBe(42);
    expect(WAVE3_CURATED_EXCERPTS.length).toBe(42);
    const seenIds = new Set<string>();
    const seenEx = new Set<string>();
    for (const ex of WAVE3_CURATED_EXCERPTS) {
      expect(seenIds.has(ex.sourceId), `duplicate sourceId ${ex.sourceId}`).toBe(false);
      expect(seenEx.has(ex.excerptId), `duplicate excerptId ${ex.excerptId}`).toBe(false);
      seenIds.add(ex.sourceId);
      seenEx.add(ex.excerptId);
      expect(ex.excerptVi.length).toBeLessThanOrEqual(600);
      expect(`${ex.locatorVi} ${ex.excerptVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
      expect(`${ex.locatorVi} ${ex.excerptVi}`, `internal corpus marker in excerpt ${ex.sourceId}`).not.toMatch(
        INTERNAL_CORPUS_MARKER_RE,
      );
      expect(findForbiddenPiiKeys(ex)).toEqual([]);
      const clean = sanitizeSourceExcerpt({
        excerptId: ex.excerptId,
        kind: 'supporting_excerpt',
        system: ex.system,
        sourceId: ex.sourceId,
        sourceLabelVi: ex.sourceLabelVi,
        locatorVi: ex.locatorVi,
        topic: ex.topics[0]!,
        excerptVi: ex.excerptVi,
        sanitized: true,
      });
      expect(clean.injectionStripped).toBeUndefined();
    }
    for (const sid of WAVE3_SOURCE_IDS) {
      expect(EXCERPT_BY_SOURCE.has(sid), `missing excerpt for ${sid}`).toBe(true);
    }
  });

  // =========================================================================
  // GROUP A: BẢN THÂN (13 sections)
  // =========================================================================

  it('A1-A4: II.4.1.2, II.4.1.3 (SVBT + Tuyệt rescue + Ngũ hành), II.16.2, II.16.3.1 (plus unknown-hour gate)', () => {
    // 1. II.4.1.2 Dương cư Dương vị (Giáp + Dần) vs Nghịch lý (Ất + Dần)
    const pDan = makeChartPalaces(2, {
      2: { majorStars: [star('Thái Dương', 'V')] },
    });
    const mDan = byPalaceName(pDan, 'Mệnh');
    const mDanPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(mDan);
    const out412Thuan = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: true, lunarYearStemVi: 'Giáp',
    });
    const r412T = out412Thuan.rules.find((r) => r.sourceId === 'TB-II.4.1.2')!;
    expect(r412T.direction).toBe('undetermined');
    expect(r412T.conditionVi).toContain('thuận lý');
    expect(r412T.flipConditionVi).not.toMatch(/gặp\s+Tuần/);
    assertRuleInvariants(r412T, [...mDanPf.facts, ...out412Thuan.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(r412T.sourceId);

    const out412Nghich = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: true, lunarYearStemVi: 'Ất',
    });
    const r412N = out412Nghich.rules.find((r) => r.sourceId === 'TB-II.4.1.2')!;
    expect(r412N.conditionVi).toContain('nghịch lý');

    // Unknown hour blocks all 4 structural rules
    const outUnknown = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: false,
      lunarYearStemVi: 'Giáp', napAmElementVi: 'Hỏa', lunarSeasonVi: 'Xuân', shichenBranchVi: 'Thìn',
    });
    expect(outUnknown.rules).toEqual([]);

    // 2. II.4.1.3 (a) Tuyệt địa + bright generating major star rescue: Thủy Mệnh at Tỵ (5) + Vũ Khúc (Kim, M/D) -> Kim sinh Thủy!
    const pTy = makeChartPalaces(5, {
      5: { majorStars: [star('Vũ Khúc', 'M')] },
    });
    const mTy = byPalaceName(pTy, 'Mệnh');
    const mTyPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(mTy);
    const out413Rescue = extractWave3BanThanRules({
      palacesByBranch: pTy, menh: mTy, menhPf: mTyPf, hourKnown: true, napAmVi: 'Đại Hải Thủy (Nước trong biển lớn)',
    });
    const rSvbt = out413Rescue.rules.find((r) => r.ruleId.includes('svbt'))!;
    expect(rSvbt.sourceId).toBe('TB-II.4.1.3');
    expect(rSvbt.meaningVi).toContain('Tuyệt xứ phùng sinh');
    expect(rSvbt.factIds).toContain(mTyPf.factIdByStarName.get('Vũ Khúc'));
    assertRuleInvariants(rSvbt, [...mTyPf.facts, ...out413Rescue.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);

    // 2b. II.4.1.3 (b) Thuận lý Ngũ hành exact 1956 example: Mão (Mộc) -> Thái Dương (Hỏa) -> Thổ Mệnh
    const pMao = makeChartPalaces(3, {
      3: { majorStars: [star('Thái Dương', 'M')] },
    });
    const mMao = byPalaceName(pMao, 'Mệnh');
    const mMaoPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(mMao);
    const out413Nh = extractWave3BanThanRules({
      palacesByBranch: pMao, menh: mMao, menhPf: mMaoPf, hourKnown: true, napAmElementVi: 'Thổ',
    });
    const rNh = out413Nh.rules.find((r) => r.ruleId.includes('nh-thuan'))!;
    expect(rNh.sourceId).toBe('TB-II.4.1.3');
    expect(rNh.meaningVi.toLowerCase()).toContain('tương sinh liên hoàn');
    assertRuleInvariants(rNh, [...mMaoPf.facts, ...out413Nh.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    // Flip: change Bản Mệnh to Kim (Hỏa khắc Kim -> nghịch lý khắc!)
    const out413Khac = extractWave3BanThanRules({
      palacesByBranch: pMao, menh: mMao, menhPf: mMaoPf, hourKnown: true, napAmElementVi: 'Kim',
    });
    expect(out413Khac.rules.some((r) => r.ruleId.includes('nh-khac'))).toBe(true);
    verifiedSources.add('TB-II.4.1.3');

    // 3. II.16.2 Thuận giờ sinh (Xuân + Thìn matches; Xuân + Tý does NOT match!)
    const out162 = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: true, lunarMonth: 2, shichenBranch: 4, // Thìn
    });
    const r162 = out162.rules.find((r) => r.sourceId === 'TB-II.16.2')!;
    expect(r162.direction).toBe('undetermined');
    assertRuleInvariants(r162, [...mDanPf.facts, ...out162.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(r162.sourceId);

    const out162Flip = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: true, lunarMonth: 2, shichenBranch: 0, // Tý not in Xuân
    });
    expect(out162Flip.rules.some((r) => r.sourceId === 'TB-II.16.2')).toBe(false);

    // 4. II.16.3.1 Giờ sinh – cung Mệnh thuận lý (Dần=2 Dương + Thìn=4 Dương) vs nghịch lý (Sửu=1 Âm)
    const r1631T = out162.rules.find((r) => r.sourceId === 'TB-II.16.3.1')!;
    expect(r1631T.conditionVi).toContain('thuận lý');
    assertRuleInvariants(r1631T, [...mDanPf.facts, ...out162.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(r1631T.sourceId);

    const out1631N = extractWave3BanThanRules({
      palacesByBranch: pDan, menh: mDan, menhPf: mDanPf, hourKnown: true, shichenBranchVi: 'Sửu',
    });
    expect(out1631N.rules.find((r) => r.sourceId === 'TB-II.16.3.1')?.conditionVi).toContain('nghịch lý');
  });

  it('A5-A9: Phúc Đức II.6.1.17, II.6.1.28, II.6.1.30, II.6.1.31, II.6.1.45', () => {
    // Menh at Tý (0) -> Phúc Đức at Dần (2, Tứ Sinh -> Đắc địa for Không/Kiếp!)
    const p1 = makeChartPalaces(0, {
      2: {
        minorStars: [star('Địa Không', 'D'), star('Thiên Khốc'), star('Long Trì')],
        thaiTueLabel: 'Thái Tuế',
      },
    });
    const m1 = byPalaceName(p1, 'Mệnh');
    const pd1 = byPalaceName(p1, 'Phúc Đức');
    const m1Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(m1);
    const pd1Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(pd1);
    const out1 = extractWave3BanThanRules({
      palacesByBranch: p1, menh: m1, menhPf: m1Pf, phucDuc: pd1, phucDucPf: pd1Pf, hourKnown: true,
    });
    const facts1 = [...m1Pf.facts, ...pd1Pf.facts, ...out1.extraFacts];

    for (const [sid, dir] of [
      ['TB-II.6.1.17', 'undetermined'],
      ['TB-II.6.1.28', 'friction'],
      ['TB-II.6.1.30', 'friction'],
      ['TB-II.6.1.31', 'steady'],
    ] as const) {
      const r = out1.rules.find((x) => x.sourceId === sid);
      expect(r, `expected ${sid}`).toBeDefined();
      expect(r!.direction).toBe(dir);
      assertRuleInvariants(r!, facts1, 'ban-than', ['Mệnh', 'Phúc Đức']);
      verifiedSources.add(sid);
    }

    // Counterfactual: Hãm địa (Phúc Đức at Mão=3) BLOCKS II.6.1.17; Tuần BLOCKS all 4!
    const pHam = makeChartPalaces(1, { 3: { minorStars: [star('Địa Không', 'H')] } });
    const outHam = extractWave3BanThanRules({
      palacesByBranch: pHam, menh: byPalaceName(pHam, 'Mệnh'), phucDuc: byPalaceName(pHam, 'Phúc Đức'), hourKnown: true,
    });
    expect(outHam.rules.some((r) => r.sourceId === 'TB-II.6.1.17')).toBe(false);

    const pTuan = makeChartPalaces(0, {
      2: { tuanTrung: true, minorStars: [star('Địa Không', 'D'), star('Thiên Khốc'), star('Long Trì')], thaiTueLabel: 'Thái Tuế' },
    });
    const outTuan = extractWave3BanThanRules({
      palacesByBranch: pTuan, menh: byPalaceName(pTuan, 'Mệnh'), phucDuc: byPalaceName(pTuan, 'Phúc Đức'), hourKnown: true,
    });
    for (const sid of ['TB-II.6.1.17', 'TB-II.6.1.28', 'TB-II.6.1.30', 'TB-II.6.1.31']) {
      expect(outTuan.rules.some((r) => r.sourceId === sid)).toBe(false);
    }

    // 9. II.6.1.45 Vũ–Tham–Hỏa/Linh đồng cung Sửu/Mùi tại Phúc Đức (Menh at Hợi=11 -> Phúc Đức at Sửu=1)
    const p45 = makeChartPalaces(11, {
      1: { majorStars: [star('Vũ Khúc', 'M'), star('Tham Lang', 'M')], minorStars: [star('Hỏa Tinh', 'D')] },
    });
    const m45 = byPalaceName(p45, 'Mệnh');
    const pd45 = byPalaceName(p45, 'Phúc Đức');
    const m45Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(m45);
    const pd45Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(pd45);
    const out45 = extractWave3BanThanRules({
      palacesByBranch: p45, menh: m45, menhPf: m45Pf, phucDuc: pd45, phucDucPf: pd45Pf, hourKnown: true,
    });
    const r45 = out45.rules.find((r) => r.sourceId === 'TB-II.6.1.45')!;
    expect(r45.direction).toBe('steady');
    assertRuleInvariants(r45, [...m45Pf.facts, ...pd45Pf.facts, ...out45.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(r45.sourceId);

    // Counterfactual: missing Hỏa/Linh -> no II.6.1.45
    const p45No = makeChartPalaces(11, { 1: { majorStars: [star('Vũ Khúc', 'M'), star('Tham Lang', 'M')] } });
    expect(extractWave3BanThanRules({
      palacesByBranch: p45No, menh: byPalaceName(p45No, 'Mệnh'), phucDuc: byPalaceName(p45No, 'Phúc Đức'), hourKnown: true,
    }).rules.some((r) => r.sourceId === 'TB-II.6.1.45')).toBe(false);
  });

  it('A10-A13: II.19.2.1 (Kim Dư Phù Giá), II.19.2.4 (Quân Thần), II.19.3.4 (Nhật Nguyệt Tàng Hung), II.20.14 (Tu hành)', () => {
    // 10 & 11. Menh at Sửu(1) with Tử Vi (Đắc), flanked by Tý(0) [Tả Phụ, Thiếu Dương] & Dần(2) [Hữu Bật, Thiếu Âm]
    // Plus 8 cát tinh in tam phương tứ chính [1, 5, 9, 7]
    const p19 = makeChartPalaces(1, {
      1: { majorStars: [star('Tử Vi', 'D')], minorStars: [star('Tả Phụ'), star('Văn Xương')] },
      0: { minorStars: [star('Tả Phụ')], thaiTueLabel: 'Thiếu Dương' },
      2: { minorStars: [star('Hữu Bật')], thaiTueLabel: 'Thiếu Âm' },
      5: { minorStars: [star('Hữu Bật'), star('Văn Khúc')] },
      9: { minorStars: [star('Thiên Khôi'), star('Long Trì')] },
      7: { minorStars: [star('Thiên Việt'), star('Phượng Các')] },
    });
    const m19 = byPalaceName(p19, 'Mệnh');
    const m19Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(m19);
    const out19 = extractWave3BanThanRules({ palacesByBranch: p19, menh: m19, menhPf: m19Pf, hourKnown: true });
    const facts19 = [...m19Pf.facts, ...out19.extraFacts];
    const rKdp = out19.rules.find((r) => r.sourceId === 'TB-II.19.2.1')!;
    const rQtkh = out19.rules.find((r) => r.sourceId === 'TB-II.19.2.4')!;
    expect(rKdp.direction).toBe('steady');
    expect(rQtkh.direction).toBe('steady');
    assertRuleInvariants(rKdp, facts19, 'ban-than', ['Mệnh', 'Phúc Đức']);
    assertRuleInvariants(rQtkh, facts19, 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(rKdp.sourceId);
    verifiedSources.add(rQtkh.sourceId);

    // Counterfactual: add Kình Dương to Mệnh -> BOTH 19.2.1 & 19.2.4 blocked
    const p19Blk = makeChartPalaces(1, {
      1: { majorStars: [star('Tử Vi', 'D')], minorStars: [star('Tả Phụ'), star('Văn Xương'), star('Kình Dương')] },
      0: { minorStars: [star('Tả Phụ')], thaiTueLabel: 'Thiếu Dương' },
      2: { minorStars: [star('Hữu Bật')], thaiTueLabel: 'Thiếu Âm' },
      5: { minorStars: [star('Hữu Bật'), star('Văn Khúc')] },
      9: { minorStars: [star('Thiên Khôi'), star('Long Trì')] },
      7: { minorStars: [star('Thiên Việt'), star('Phượng Các')] },
    });
    const out19Blk = extractWave3BanThanRules({ palacesByBranch: p19Blk, menh: byPalaceName(p19Blk, 'Mệnh'), hourKnown: true });
    expect(out19Blk.rules.some((r) => r.sourceId === 'TB-II.19.2.1' || r.sourceId === 'TB-II.19.2.4')).toBe(false);

    // 12. II.19.3.4 Nhật Nguyệt Tàng Hung: (a) giáp Mệnh Hãm at Sửu(1) flanked by Tý(0) Sun Hãm + Dần(2) Moon Hãm
    const pNnHam = makeChartPalaces(1, {
      1: { majorStars: [star('Thiên Phủ', 'M')] },
      0: { majorStars: [star('Thái Dương', 'H')] },
      2: { majorStars: [star('Thái Âm', 'H')] },
    });
    const mNn = byPalaceName(pNnHam, 'Mệnh');
    const mNnPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(mNn);
    const outNn = extractWave3BanThanRules({ palacesByBranch: pNnHam, menh: mNn, menhPf: mNnPf, hourKnown: true });
    const rNn = outNn.rules.find((r) => r.sourceId === 'TB-II.19.3.4')!;
    expect(rNn.direction).toBe('friction');
    assertRuleInvariants(rNn, [...mNnPf.facts, ...outNn.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(rNn.sourceId);

    // Counterfactual 1: Bright-flank Sửu (Tý Moon Miếu + Dần Sun Vượng) MUST BE EXCLUDED!
    const pNnBright = makeChartPalaces(1, {
      1: { majorStars: [star('Vũ Khúc', 'M'), star('Tham Lang', 'M')] },
      0: { majorStars: [star('Thái Âm', 'M')] },
      2: { majorStars: [star('Thái Dương', 'V')] },
    });
    expect(extractWave3BanThanRules({
      palacesByBranch: pNnBright, menh: byPalaceName(pNnBright, 'Mệnh'), hourKnown: true,
    }).rules.some((r) => r.sourceId === 'TB-II.19.3.4')).toBe(false);

    // Counterfactual 2: Tuần phản sáng on Mệnh blocks II.19.3.4!
    const pNnTuan = makeChartPalaces(1, {
      1: { majorStars: [star('Thiên Phủ', 'M')], tuanTrung: true },
      0: { majorStars: [star('Thái Dương', 'H')] },
      2: { majorStars: [star('Thái Âm', 'H')] },
    });
    expect(extractWave3BanThanRules({
      palacesByBranch: pNnTuan, menh: byPalaceName(pNnTuan, 'Mệnh'), hourKnown: true,
    }).rules.some((r) => r.sourceId === 'TB-II.19.3.4')).toBe(false);

    // 13. II.20.14 Tu hành: (a) Tử–Tham Mão + Địa Không on Mệnh; (b) Thiên Phủ + Tuần Trung on Thân (Quan Lộc)
    const p2014a = makeChartPalaces(3, {
      3: { majorStars: [star('Tử Vi', 'B'), star('Tham Lang', 'B')], minorStars: [star('Địa Không', 'H')] },
    });
    const m2014a = byPalaceName(p2014a, 'Mệnh');
    const m2014aPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(m2014a);
    const out2014a = extractWave3BanThanRules({ palacesByBranch: p2014a, menh: m2014a, menhPf: m2014aPf, hourKnown: true });
    const r2014a = out2014a.rules.find((r) => r.sourceId === 'TB-II.20.14')!;
    expect(r2014a.direction).toBe('undetermined');
    expect(r2014a.flipConditionVi).not.toMatch(/gặp\s+Tuần/);
    assertRuleInvariants(r2014a, [...m2014aPf.facts, ...out2014a.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);
    verifiedSources.add(r2014a.sourceId);

    const p2014b = makeChartPalaces(0, {
      0: { isThan: false, majorStars: [star('Thiên Đồng', 'V')] },
      4: { isThan: true, majorStars: [star('Thiên Phủ', 'M')], tuanTrung: true },
    });
    const m2014b = byPalaceName(p2014b, 'Mệnh');
    const m2014bPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(m2014b);
    const out2014b = extractWave3BanThanRules({ palacesByBranch: p2014b, menh: m2014b, menhPf: m2014bPf, hourKnown: true });
    const r2014b = out2014b.rules.find((r) => r.sourceId === 'TB-II.20.14')!;
    assertRuleInvariants(r2014b, [...m2014bPf.facts, ...out2014b.extraFacts], 'ban-than', ['Mệnh', 'Phúc Đức']);

    // Counterfactual: Thiên Phủ clean of Tam Không -> no II.20.14
    const p2014c = makeChartPalaces(0, { 0: { majorStars: [star('Thiên Phủ', 'M')] } });
    expect(extractWave3BanThanRules({
      palacesByBranch: p2014c, menh: byPalaceName(p2014c, 'Mệnh'), hourKnown: true,
    }).rules.some((r) => r.sourceId === 'TB-II.20.14')).toBe(false);
  });

  // =========================================================================
  // GROUP B: TÀI–ĐIỀN (16 sections)
  // =========================================================================

  it('B14-B19: Điền Trạch II.7.14 (Kình), II.7.16, II.7.17, II.7.18, II.7.20, II.7.28', () => {
    // Menh at Sửu(1) -> Điền Trạch at Thìn(4, Tứ Mộ -> Kình Đắc)
    const pDt1 = makeChartPalaces(1, {
      4: { minorStars: [star('Kình Dương', 'D'), star('Đà La'), star('Hỏa Tinh')] },
    });
    const dt1 = byPalaceName(pDt1, 'Điền Trạch');
    const dt1Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(dt1);
    const outDt1 = extractWave3TaiDienRules({ palacesByBranch: pDt1, dienTrach: dt1, dienTrachPf: dt1Pf });
    const factsDt1 = [...dt1Pf.facts, ...outDt1.extraFacts];
    const r714Dac = outDt1.rules.find((r) => r.sourceId === 'TB-II.7.14-KINH')!;
    expect(r714Dac.section).toBe('II.7.14');
    expect(r714Dac.direction).toBe('undetermined');
    expect(r714Dac.flipConditionVi).not.toMatch(/gặp[^.]*Kình Dương/);
    assertRuleInvariants(r714Dac, factsDt1, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
    verifiedSources.add(r714Dac.sourceId);

    const r716 = outDt1.rules.find((r) => r.sourceId === 'TB-II.7.16')!;
    expect(r716.direction).toBe('friction');
    assertRuleInvariants(r716, factsDt1, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
    verifiedSources.add(r716.sourceId);

    const r717Solo = outDt1.rules.find((r) => r.sourceId === 'TB-II.7.17')!;
    expect(r717Solo.direction).toBe('undetermined');
    assertRuleInvariants(r717Solo, factsDt1, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
    verifiedSources.add(r717Solo.sourceId);

    // II.7.17 Tham+Vũ+Hỏa Sửu -> steady; II.7.14 +KK -> friction; II.7.18 Đắc(Tứ Sinh) vs Hãm
    const pDt2 = makeChartPalaces(10, { // Menh at Tuất(10) -> Điền Trạch at Sửu(1)
      1: {
        majorStars: [star('Vũ Khúc', 'M'), star('Tham Lang', 'M')],
        minorStars: [star('Linh Tinh'), star('Thiên Khôi'), star('Long Trì')],
      },
    });
    const dt2 = byPalaceName(pDt2, 'Điền Trạch');
    const dt2Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(dt2);
    const outDt2 = extractWave3TaiDienRules({ palacesByBranch: pDt2, dienTrach: dt2, dienTrachPf: dt2Pf });
    const factsDt2 = [...dt2Pf.facts, ...outDt2.extraFacts];
    expect(outDt2.rules.find((r) => r.sourceId === 'TB-II.7.17')!.direction).toBe('steady');
    for (const sid of ['TB-II.7.20', 'TB-II.7.28'] as const) {
      const r = outDt2.rules.find((x) => x.sourceId === sid)!;
      expect(r.direction).toBe('steady');
      assertRuleInvariants(r, factsDt2, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
      verifiedSources.add(sid);
    }

    // II.7.18 Đắc at Tỵ(5) (Menh at Dần=2) + Kình Dương + Địa Không -> 7.14 kk friction, 7.18 dac undetermined
    const pDt3 = makeChartPalaces(2, {
      5: { minorStars: [star('Kình Dương', 'H'), star('Địa Không', 'D'), star('Hỏa Tinh')] },
    });
    const dt3 = byPalaceName(pDt3, 'Điền Trạch');
    const dt3Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(dt3);
    const outDt3 = extractWave3TaiDienRules({ palacesByBranch: pDt3, dienTrach: dt3, dienTrachPf: dt3Pf });
    const factsDt3 = [...dt3Pf.facts, ...outDt3.extraFacts];
    expect(outDt3.rules.find((r) => r.sourceId === 'TB-II.7.14-KINH')!.direction).toBe('friction');
    expect(outDt3.rules.find((r) => r.sourceId === 'TB-II.7.17')!.direction).toBe('friction');
    const r718Dac = outDt3.rules.find((r) => r.sourceId === 'TB-II.7.18')!;
    expect(r718Dac.direction).toBe('undetermined');
    assertRuleInvariants(r718Dac, factsDt3, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
    verifiedSources.add(r718Dac.sourceId);

    // Counterfactual: Tuần Trung blocks all 6 Điền Trạch rules
    const pDtTuan = makeChartPalaces(2, {
      5: { tuanTrung: true, minorStars: [star('Kình Dương'), star('Đà La'), star('Hỏa Tinh'), star('Địa Không'), star('Thiên Khôi'), star('Long Trì')] },
    });
    expect(extractWave3TaiDienRules({
      palacesByBranch: pDtTuan, dienTrach: byPalaceName(pDtTuan, 'Điền Trạch'),
    }).rules).toEqual([]);
  });

  it('B20-B29: Tài Bạch II.12.16/17/20/21/42/44/48/51/55 & II.20.3', () => {
    // Group B-1: Menh at Thân(8) -> Tài Bạch at Thìn(4: Hỏa/Linh Đắc; Địa Kiếp Hãm) + Hóa Lộc + Tang Môn + Đà La + Thiên Không
    const pTb1 = makeChartPalaces(8, {
      4: {
        majorStars: [star('Thiên Đồng', 'H', 'Hóa Lộc')],
        minorStars: [star('Hỏa Tinh', 'D'), star('Địa Kiếp', 'H'), star('Đà La'), star('Thiên Không')],
        thaiTueLabel: 'Tang Môn',
      },
    });
    const tb1 = byPalaceName(pTb1, 'Tài Bạch');
    const tb1Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(tb1);
    const outTb1 = extractWave3TaiDienRules({ palacesByBranch: pTb1, taiBach: tb1, taiBachPf: tb1Pf });
    const factsTb1 = [...tb1Pf.facts, ...outTb1.extraFacts];
    for (const [sid, dir] of [
      ['TB-II.12.16', 'undetermined'],
      ['TB-II.12.17', 'friction'],
      ['TB-II.12.42', 'steady'],
      ['TB-II.12.55', 'friction'],
    ] as const) {
      const r = outTb1.rules.find((x) => x.sourceId === sid)!;
      expect(r, `expected ${sid}`).toBeDefined();
      expect(r.direction).toBe(dir);
      assertRuleInvariants(r, factsTb1, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
      verifiedSources.add(sid);
    }
    // Counterfactual: II.12.42 NEVER fires with Lộc Tồn (only Hóa Lộc!)
    const p42No = makeChartPalaces(8, {
      4: { minorStars: [star('Lộc Tồn'), star('Đà La')], thaiTueLabel: 'Tang Môn' },
    });
    expect(extractWave3TaiDienRules({
      palacesByBranch: p42No, taiBach: byPalaceName(p42No, 'Tài Bạch'),
    }).rules.some((r) => r.sourceId === 'TB-II.12.42')).toBe(false);

    // Group B-2: Menh at Dậu(9) -> Tài Bạch at Tỵ(5: Không/Kiếp Đắc, Hỏa Hãm? No Tỵ is Đắc for both; let's use Tý(0) for Hỏa Hãm)
    // Menh at Tỵ(5) -> Tài Bạch at Sửu(1: Tứ Mộ!) -> Vũ Khúc(M), Tả Phụ, Lộc Tồn, Long Trì, Phượng Các, Mộ;
    // tam hợp Tỵ(5) has Thiên Mã -> II.12.44 hội chiếu (NOT co-resident II.12.39!); Điền Trạch at Thân(8) has Thái Âm(V) -> II.20.3!
    const pTb2 = makeChartPalaces(5, {
      1: {
        majorStars: [star('Vũ Khúc', 'M')],
        minorStars: [star('Tả Phụ'), star('Lộc Tồn'), star('Long Trì'), star('Phượng Các')],
        trangSinhLabel: 'Mộ',
      },
      5: { minorStars: [star('Thiên Mã')] },
      8: { majorStars: [star('Thái Âm', 'V')] },
    });
    const tb2 = byPalaceName(pTb2, 'Tài Bạch');
    const dt2 = byPalaceName(pTb2, 'Điền Trạch');
    const tb2Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(tb2);
    const dt2Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(dt2);
    const outTb2 = extractWave3TaiDienRules({ palacesByBranch: pTb2, taiBach: tb2, taiBachPf: tb2Pf, dienTrach: dt2, dienTrachPf: dt2Pf });
    const factsTb2 = [...tb2Pf.facts, ...dt2Pf.facts, ...outTb2.extraFacts];
    for (const sid of ['TB-II.12.20', 'TB-II.12.21', 'TB-II.12.44', 'TB-II.12.48', 'TB-II.20.3'] as const) {
      const r = outTb2.rules.find((x) => x.sourceId === sid)!;
      expect(r, `expected ${sid}`).toBeDefined();
      expect(r.direction).toBe('steady');
      assertRuleInvariants(r, factsTb2, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
      verifiedSources.add(sid);
    }

    // Counterfactual: II.12.44 MUST NOT fire when Lộc Tồn & Thiên Mã are co-resident (that's II.12.39!)
    const pCoLocMa = makeChartPalaces(5, {
      1: { minorStars: [star('Lộc Tồn'), star('Thiên Mã')] },
      5: { minorStars: [star('Thiên Mã')] },
    });
    expect(extractWave3TaiDienRules({
      palacesByBranch: pCoLocMa, taiBach: byPalaceName(pCoLocMa, 'Tài Bạch'),
    }).rules.some((r) => r.sourceId === 'TB-II.12.44')).toBe(false);

    // Counterfactual: II.20.3 blocked when Mệnh has Đại Hao
    const p203Blk = makeChartPalaces(5, {
      5: { minorStars: [star('Đại Hao')] },
      1: { majorStars: [star('Vũ Khúc', 'M')] },
      8: { majorStars: [star('Thái Âm', 'V')] },
    });
    expect(extractWave3TaiDienRules({
      palacesByBranch: p203Blk, taiBach: byPalaceName(p203Blk, 'Tài Bạch'), dienTrach: byPalaceName(p203Blk, 'Điền Trạch'),
    }).rules.some((r) => r.sourceId === 'TB-II.20.3')).toBe(false);

    // Group B-3: II.12.51 Thiên Hình + Thiên Cơ + Thái Tuế đồng cung Tài Bạch
    const p51 = makeChartPalaces(0, {
      8: { majorStars: [star('Thiên Cơ', 'M')], minorStars: [star('Thiên Hình')], thaiTueLabel: 'Thái Tuế' },
    });
    const tb51 = byPalaceName(p51, 'Tài Bạch');
    const tb51Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(tb51);
    const out51 = extractWave3TaiDienRules({ palacesByBranch: p51, taiBach: tb51, taiBachPf: tb51Pf });
    const r51 = out51.rules.find((r) => r.sourceId === 'TB-II.12.51')!;
    expect(r51.direction).toBe('steady');
    assertRuleInvariants(r51, [...tb51Pf.facts, ...out51.extraFacts], 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
    verifiedSources.add(r51.sourceId);
  });

  // =========================================================================
  // GROUP C: QUAN LỘC (11 sections)
  // =========================================================================

  it('C30-C36: Quan Lộc II.8.21, II.8.24, II.8.25, II.8.27, II.8.35, II.8.42, II.8.44', () => {
    // 30 (Đắc) & 32 (Đồng–Âm–Kình Ngọ): Menh at Dần(2) -> Quan Lộc at Ngọ(6)
    const pNgo = makeChartPalaces(2, {
      6: {
        majorStars: [star('Thiên Đồng', 'H'), star('Thái Âm', 'H')],
        minorStars: [star('Kình Dương', 'H')],
      },
    });
    const qlNgo = byPalaceName(pNgo, 'Quan Lộc');
    const qlNgoPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(qlNgo);
    const outNgo = extractWave3QuanLocRules({ palacesByBranch: pNgo, quanLoc: qlNgo, quanLocPf: qlNgoPf });
    const r825 = outNgo.rules.find((r) => r.sourceId === 'TB-II.8.25')!;
    expect(r825.direction).toBe('steady');
    expect(r825.flipConditionVi).not.toMatch(/gặp[^.]*Kình Dương/);
    assertRuleInvariants(r825, [...qlNgoPf.facts, ...outNgo.extraFacts], 'nghe-nghiep', ['Quan Lộc']);
    verifiedSources.add(r825.sourceId);

    // Counterfactual: II.8.25 at Tý (not Ngọ) does NOT match
    const pTy = makeChartPalaces(8, {
      0: { majorStars: [star('Thiên Đồng', 'V'), star('Thái Âm', 'M')], minorStars: [star('Kình Dương')] },
    });
    expect(extractWave3QuanLocRules({
      palacesByBranch: pTy, quanLoc: byPalaceName(pTy, 'Quan Lộc'),
    }).rules.some((r) => r.sourceId === 'TB-II.8.25')).toBe(false);

    // 30 (Đắc: Mão–Dậu xung chiếu) + 34 (II.8.35) + 35 (II.8.42) + 36 (II.8.44 Thiên Lương + Phá Toái tại Dậu):
    // Menh at Tỵ(5) -> Quan Lộc at Dậu(9)
    const pDau = makeChartPalaces(5, {
      9: {
        majorStars: [star('Thiên Lương', 'H')],
        minorStars: [star('Phá Toái'), star('Thiên Khốc', 'D'), star('Văn Xương'), star('Đào Hoa')],
      },
      3: { minorStars: [star('Thiên Hư', 'D'), star('Văn Khúc'), star('Tấu Thư')] },
      1: { minorStars: [star('Long Trì'), star('Tam Thai')] },
      5: { minorStars: [star('Phượng Các'), star('Bát Tọa'), star('Hồng Loan')] },
    });
    const qlDau = byPalaceName(pDau, 'Quan Lộc');
    const qlDauPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(qlDau);
    const outDau = extractWave3QuanLocRules({ palacesByBranch: pDau, quanLoc: qlDau, quanLocPf: qlDauPf });
    const factsDau = [...qlDauPf.facts, ...outDau.extraFacts];
    for (const sid of ['TB-II.8.21', 'TB-II.8.35', 'TB-II.8.42', 'TB-II.8.44'] as const) {
      const r = outDau.rules.find((x) => x.sourceId === sid)!;
      expect(r, `expected ${sid}`).toBeDefined();
      expect(r.direction).toBe('steady');
      assertRuleInvariants(r, factsDau, 'nghe-nghiep', ['Quan Lộc']);
      verifiedSources.add(sid);
    }

    // 30 (Hãm: Thìn–Thân tam hợp -> friction) & 33 (II.8.27 Cơ–Nguyệt–Đồng–Lương tại Thân + Xương Khúc Tả Hữu):
    // Menh at Thìn(4) -> Quan Lộc at Thân(8)
    const pThan = makeChartPalaces(4, {
      8: { majorStars: [star('Thiên Cơ', 'V'), star('Thái Âm', 'V')], minorStars: [star('Thiên Khốc', 'H'), star('Văn Xương')] },
      4: { majorStars: [star('Thiên Đồng', 'H')], minorStars: [star('Thiên Hư', 'H'), star('Văn Khúc')] },
      0: { majorStars: [star('Thiên Lương', 'V')], minorStars: [star('Tả Phụ')] },
      2: { minorStars: [star('Hữu Bật')] },
    });
    const qlThan = byPalaceName(pThan, 'Quan Lộc');
    const qlThanPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(qlThan);
    const outThan = extractWave3QuanLocRules({ palacesByBranch: pThan, quanLoc: qlThan, quanLocPf: qlThanPf });
    const factsThan = [...qlThanPf.facts, ...outThan.extraFacts];
    expect(outThan.rules.find((r) => r.sourceId === 'TB-II.8.21')!.direction).toBe('friction');
    const r827 = outThan.rules.find((r) => r.sourceId === 'TB-II.8.27')!;
    expect(r827.direction).toBe('steady');
    assertRuleInvariants(r827, factsThan, 'nghe-nghiep', ['Quan Lộc']);
    verifiedSources.add(r827.sourceId);

    // 31. II.8.24 Cự–Đồng Sửu/Mùi + Thiên Hình (Menh at Dậu(9) -> Quan Lộc at Sửu(1))
    const pSuu = makeChartPalaces(9, {
      1: { majorStars: [star('Cự Môn', 'H'), star('Thiên Đồng', 'H')] },
      5: { minorStars: [star('Thiên Hình')] },
    });
    const qlSuu = byPalaceName(pSuu, 'Quan Lộc');
    const qlSuuPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(qlSuu);
    const outSuu = extractWave3QuanLocRules({ palacesByBranch: pSuu, quanLoc: qlSuu, quanLocPf: qlSuuPf });
    const r824 = outSuu.rules.find((r) => r.sourceId === 'TB-II.8.24')!;
    expect(r824.direction).toBe('undetermined');
    assertRuleInvariants(r824, [...qlSuuPf.facts, ...outSuu.extraFacts], 'nghe-nghiep', ['Quan Lộc']);
    verifiedSources.add(r824.sourceId);
  });

  it('C37-C40: Quan Lộc II.20.8 (Văn chức), II.20.9 (Văn nghệ), II.20.12 (Buôn bán), II.20.13 (Kỹ nghệ)', () => {
    // Menh at Tỵ(5) [Vũ Khúc + Phá Quân -> II.20.13; Địa Không -> II.20.12 KK Tứ Sinh],
    // Quan Lộc at Dậu(9), Thiên Di at Hợi(11) — wait: for Vũ Khúc Thiên Di Tứ Mộ, let's test both!
    const p20 = makeChartPalaces(5, {
      5: {
        majorStars: [star('Vũ Khúc', 'H', 'Hóa Lộc'), star('Phá Quân', 'H')],
        minorStars: [star('Địa Không', 'D'), star('Tả Phụ'), star('Văn Xương')],
      },
      9: {
        majorStars: [star('Thiên Cơ', 'V', 'Hóa Quyền')],
        minorStars: [star('Hữu Bật'), star('Văn Khúc'), star('Thiên Khôi')],
      },
      1: {
        majorStars: [star('Thiên Lương', 'V', 'Hóa Khoa')],
        minorStars: [star('Thiên Việt'), star('Long Trì'), star('Phượng Các')],
      },
      3: { minorStars: [star('Đào Hoa'), star('Hồng Loan'), star('Tam Thai'), star('Bát Tọa'), star('Tấu Thư'), star('Thiên Riêu')] },
    });
    const ql20 = byPalaceName(p20, 'Quan Lộc');
    const ql20Pf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(ql20);
    const out20 = extractWave3QuanLocRules({ palacesByBranch: p20, quanLoc: ql20, quanLocPf: ql20Pf });
    const facts20 = [...ql20Pf.facts, ...out20.extraFacts];
    for (const [sid, dir] of [
      ['TB-II.20.8', 'steady'],
      ['TB-II.20.9', 'undetermined'],
      ['TB-II.20.12', 'undetermined'],
      ['TB-II.20.13', 'undetermined'],
    ] as const) {
      const r = out20.rules.find((x) => x.sourceId === sid)!;
      expect(r, `expected ${sid}`).toBeDefined();
      expect(r.direction).toBe(dir);
      assertRuleInvariants(r, facts20, 'nghe-nghiep', ['Quan Lộc']);
      verifiedSources.add(sid);
    }

    // II.20.12 branch A (Vũ Khúc Thiên Di Tứ Mộ) + II.20.13 branch B (Liêm–Phá Mão)
    const p20b = makeChartPalaces(4, { // Menh Thìn(4) -> Thiên Di Tuất(10, Tứ Mộ)
      10: { majorStars: [star('Vũ Khúc', 'M')] },
      3: { isThan: true, majorStars: [star('Liêm Trinh', 'H'), star('Phá Quân', 'H')] },
    });
    const ql20b = byPalaceName(p20b, 'Quan Lộc');
    const ql20bPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(ql20b);
    const out20b = extractWave3QuanLocRules({ palacesByBranch: p20b, quanLoc: ql20b, quanLocPf: ql20bPf });
    const facts20b = [...ql20bPf.facts, ...out20b.extraFacts];
    const rVuDi = out20b.rules.find((r) => r.ruleId.includes('vu-di'))!;
    const rLp = out20b.rules.find((r) => r.ruleId.includes('20.13-lp'))!;
    assertRuleInvariants(rVuDi, facts20b, 'nghe-nghiep', ['Quan Lộc']);
    assertRuleInvariants(rLp, facts20b, 'nghe-nghiep', ['Quan Lộc']);

    // Counterfactual: Hóa Kỵ on Quan Lộc triad blocks II.20.8 & II.20.9 even when all 9 II.20.8 stars (incl. Hóa Quyền) remain present!
    const p20Ky = makeChartPalaces(5, {
      5: { majorStars: [star('Vũ Khúc', 'H', 'Hóa Lộc')], minorStars: [star('Tả Phụ'), star('Văn Xương')] },
      9: { majorStars: [star('Thiên Cơ', 'V', 'Hóa Quyền')], minorStars: [star('Hữu Bật'), star('Văn Khúc', null, 'Hóa Kỵ'), star('Thiên Khôi')] },
      1: { majorStars: [star('Thiên Lương', 'V', 'Hóa Khoa')], minorStars: [star('Thiên Việt')] },
    });
    const out20Ky = extractWave3QuanLocRules({ palacesByBranch: p20Ky, quanLoc: byPalaceName(p20Ky, 'Quan Lộc') });
    expect(out20Ky.rules.some((r) => r.sourceId === 'TB-II.20.8')).toBe(false);
    expect(out20Ky.rules.some((r) => r.sourceId === 'TB-II.20.9')).toBe(false);
  });

  // =========================================================================
  // GROUP D: THEO NĂM (2 sections)
  // =========================================================================

  it('D41-D42: Theo năm III.2.2 & III.3.2.39 (plus strict Tuần/Triệt block + Web adapters)', () => {
    const pAnn = makeChartPalaces(0, {
      6: {
        majorStars: [star('Thiên Tướng', 'M')],
        minorStars: [star('Tướng Quân'), star('Thiên Hình'), star('Quốc Ấn')],
      },
    });
    const minor = byPalaceName(pAnn, 'Thiên Di');
    const minorPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(minor);
    const scopeFact: EvidenceFact = {
      factId: 'tuvi:annual:scope:2026',
      system: 'tuvi-nam-phai',
      kind: 'annual_scope',
      summaryVi: 'Năm xem hạn 2026 (Bính Ngọ): Tiểu hạn tại Thiên Di (Ngọ).',
    };
    const outAnn = extractWave3AnnualRules({
      annual: { targetYear: 2026, yearCanChiVi: 'Bính Ngọ', tieuHanPalaceBranch: 6, activeDaiHanPalaceBranch: 6 },
      scopeFactId: scopeFact.factId,
      minorPalace: minor,
      minorPf,
      targets: [{ scopeLabelVi: 'Tiểu hạn năm 2026', scopeSlug: 'tieu-han', palace: minor, pf: minorPf }],
    });
    const factsAnn = [scopeFact, ...minorPf.facts, ...outAnn.extraFacts];
    const r22 = outAnn.rules.find((r) => r.sourceId === 'TB-III.2.2')!;
    const r39 = outAnn.rules.find((r) => r.sourceId === 'TB-III.3.2.39')!;
    expect(r22.direction).toBe('undetermined');
    expect(r39.direction).toBe('steady');
    expect(r39.meaningVi).toContain('Thiên Tướng');
    expect(r39.meaningVi).toContain('Quốc Ấn');
    assertRuleInvariants(r22, factsAnn, 'theo-nam', [minor.palaceName]);
    assertRuleInvariants(r39, factsAnn, 'theo-nam', [minor.palaceName]);
    verifiedSources.add(r22.sourceId);
    verifiedSources.add(r39.sourceId);

    // Counterfactual: Tuần Trung STRICTLY blocks III.3.2.39 (L15989-15990!)
    const pAnnTuan = makeChartPalaces(0, {
      6: { tuanTrung: true, majorStars: [star('Thiên Tướng', 'M')], minorStars: [star('Tướng Quân')] },
    });
    const mTuan = byPalaceName(pAnnTuan, 'Thiên Di');
    const outTuan = extractWave3AnnualRules({
      annual: { targetYear: 2026, tieuHanPalaceBranch: 6 },
      scopeFactId: scopeFact.factId,
      minorPalace: mTuan,
      targets: [{ scopeLabelVi: 'Tiểu hạn năm 2026', scopeSlug: 'tieu-han', palace: mTuan }],
    });
    expect(outTuan.rules.some((r) => r.sourceId === 'TB-III.3.2.39')).toBe(false);

    // Web adapter helpers parity
    const note = toWebGroundedNote(r22);
    expect(note.section).toBe('2.2');
    expect(note.meaning).toBe(r22.meaningVi);
    const wealth = toWebWealthReading(r39);
    expect(wealth.star).toBe(r39.term);
    expect(wealth.source).toContain('Đây là diễn ý.');
    const annNote = toWebAnnualFocusNote(r39, 2026);
    expect(annNote.section).toBe('III.3.2.39');
    expect(annNote.scopeLabelVi).toBe('Tiểu hạn năm 2026');
    expect(annNote.targetYear).toBe(2026);
  });

  it('Aggregate coverage: all 42/42 Wave 3 source IDs exercised in full-file run', () => {
    expect(verifiedSources.size).toBe(42);
    for (const sid of WAVE3_SOURCE_IDS) {
      expect(verifiedSources.has(sid), `section ${sid} was not exercised`).toBe(true);
    }
  });

  it('CodeRabbit accuracy locks (#22, #25, #26, #28, #35): Thiên Di Triệt exception, Hóa Kỵ blocker, bacSyLabel fact, II.19.1.2 Thân fact, Unicode brightness regex', () => {
    // #35: Unicode-aware brightness check catches Vietnamese Đ (Đắc) inside term
    expect(BRIGHTNESS_IN_TERM_RE.test('Thiên Tướng Đắc')).toBe(true);
    expect(BRIGHTNESS_IN_TERM_RE.test('Thái Dương Miếu')).toBe(true);
    expect(BRIGHTNESS_IN_TERM_RE.test('Thiên Tướng')).toBe(false);

    // #22: Thiên Di Sửu Thái Dương–Thái Âm with Triệt-only triggers II.10.5 helpful exception
    const tdTriet = {
      palaceName: 'Thiên Di',
      branchIndex: 1,
      majorStars: [star('Thái Dương', 'D'), star('Thái Âm', 'D')],
      minorStars: [],
      tuanTrung: false,
      trietLo: true,
    };
    const ctx22 = palaceContext(tdTriet, [tdTriet]);
    expect(ctx22.helpfulBlock).toBe(true);
    expect(ctx22.references).toContain('mục 10.5');
    expect(ctx22.references).not.toContain('mục 10.27');

    // #25 & #26: collectPalaceFacts emits bacSyLabel direct_star fact & buildPalaceBlockers emits hoa_ky blocker
    const p25: TopicPalaceInput = {
      branchIndex: 2,
      branchVi: 'Dần',
      palaceName: 'Quan Lộc',
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      majorStars: [star('Thiên Cơ', 'V', 'Hóa Kỵ')],
      minorStars: [],
      borrowedMajorStars: [],
      bacSyLabel: 'Lực Sĩ',
    };
    const pf26 = collectPalaceFacts(p25);
    expect(pf26.factIdByStarName.get('Lực Sĩ')).toBe('tuvi:bacsy:quan-loc:luc-si');
    expect(pf26.facts.some((f) => f.factId === 'tuvi:bacsy:quan-loc:luc-si' && f.kind === 'direct_star')).toBe(true);
    const blk25 = buildPalaceBlockers(p25, 'Nghề nghiệp');
    expect(blk25.blockers.some((b) => b.blockerCode === 'hoa_ky')).toBe(true);

    // #28: II.19.1.2 Phủ Ấn Củng Thân cites resolved Thân placement fact (not Mệnh) when Mệnh != Thân and thanFactId omitted
    const palaces28 = makeChartPalaces(0, {
      0: { isThan: false, majorStars: [star('Tử Vi', 'B')] },
      2: { isThan: true, majorStars: [star('Thiên Cơ', 'V')] }, // Thân at Phúc Đức (Dần=2)
      6: { majorStars: [star('Thiên Phủ', 'M')] }, // trine (2+4)=6
      10: { majorStars: [star('Thiên Tướng', 'D')] }, // trine (2+8)=10
    });
    const menh28 = byPalaceName(palaces28, 'Mệnh');
    const than28 = byPalaceName(palaces28, 'Phúc Đức');
    const menh28Pf = collectPalaceFacts(menh28);
    const out28 = extractExpandedMenhPhanCucRules(
      palaces28,
      menh28,
      menh28Pf,
      createDefaultExpandedTopicHelperKit(),
      than28,
      undefined,
    );
    const r1912 = out28.rules.find((r) => r.section === 'II.19.1.2')!;
    expect(r1912).toBeDefined();
    expect(r1912.factIds).toContain('tuvi:palace:phuc-duc');
    expect(r1912.factIds).not.toContain('tuvi:palace:menh');
    expect(out28.extraFacts.some((f) => f.factId === 'tuvi:palace:phuc-duc' && f.kind === 'palace_placement')).toBe(true);
  });

  // =========================================================================
  // ORGANIC REAL-WASM CHART SWEEP
  // =========================================================================

  it('Organic real-WASM chart sweep hits Wave 3 rules across all 4 chapters with 100% valid facts and verifier pass', () => {
    const organicHits = new Set<string>();
    const years = [1984, 1988, 1992, 1996, 2001, 2006];
    const months = [1, 2, 4, 7, 10];
    const hours = [0, 3, 6, 9, 12, 15, 18, 21];

    for (const year of years) {
      for (const month of months) {
        for (const hour of hours) {
          const res = computeServerChartBundle({
            birthInput: {
              id: `w3-sweep-${year}-${month}-${hour}`,
              fullName: 'Kiểm Thử Sóng Ba',
              gender: (year + month) % 2 === 0 ? 'male' : 'female',
              year,
              month,
              day: 12,
              hour,
              minute: 30,
              calendarMode: 'VN_UTC7',
              leapMonthPolicy: 'keep',
              lateZiPolicy: 'next-day',
              timeMode: 'civil',
              birthLocation: 'Hà Nội',
              currentLocation: 'Hà Nội',
              activeSilo: 'nam-phai',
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
          const b = res.bundle as WebFullBundle;
          const palaces = b.activeSheet.palacesByBranch;
          const menh = palaces.find((p) => p.palaceName === 'Mệnh');
          const pd = palaces.find((p) => p.palaceName === 'Phúc Đức');
          const tb = palaces.find((p) => p.palaceName === 'Tài Bạch');
          const dt = palaces.find((p) => p.palaceName === 'Điền Trạch');
          const ql = palaces.find((p) => p.palaceName === 'Quan Lộc');

          // A. Bản thân
          const mPf = menh ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(menh) : undefined;
          const pdPf = pd ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(pd) : undefined;
          const btOut = extractWave3BanThanRules({
            palacesByBranch: palaces,
            menh,
            menhPf: mPf,
            phucDuc: pd,
            phucDucPf: pdPf,
            hourKnown: true,
            lunarYearStemVi: b.temporal.pillars.lunarYearPillar.stemVi,
            napAmVi: b.activeSheet.napAmVi,
            lunarMonth: b.temporal.lunarActive.effectiveLunarMonth ?? b.temporal.lunarActive.lunarMonth,
            shichenBranch: b.effectiveShichenBranch,
          });
          const btFacts = [...(mPf?.facts ?? []), ...(pdPf?.facts ?? []), ...btOut.extraFacts];
          for (const r of btOut.rules) {
            organicHits.add(r.sourceId);
            assertRuleInvariants(r, btFacts, 'ban-than', ['Mệnh', 'Phúc Đức']);
          }

          // B. Tài–Điền
          const tbPf = tb ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(tb) : undefined;
          const dtPf = dt ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(dt) : undefined;
          const tdOut = extractWave3TaiDienRules({
            palacesByBranch: palaces, taiBach: tb, taiBachPf: tbPf, dienTrach: dt, dienTrachPf: dtPf,
          });
          const tdFacts = [...(tbPf?.facts ?? []), ...(dtPf?.facts ?? []), ...tdOut.extraFacts];
          for (const r of tdOut.rules) {
            organicHits.add(r.sourceId);
            assertRuleInvariants(r, tdFacts, 'tai-dien', ['Tài Bạch', 'Điền Trạch']);
          }

          // C. Quan Lộc
          if (ql) {
            const qlPf = WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(ql);
            const qlOut = extractWave3QuanLocRules({ palacesByBranch: palaces, quanLoc: ql, quanLocPf: qlPf });
            const qlFacts = [...qlPf.facts, ...qlOut.extraFacts];
            for (const r of qlOut.rules) {
              organicHits.add(r.sourceId);
              assertRuleInvariants(r, qlFacts, 'nghe-nghiep', ['Quan Lộc']);
            }
          }

          // D. Theo năm
          const ln = b.activeSheet.luuNienSummary;
          if (ln) {
            const minor = palaces.find((p) => p.branchIndex === ln.tieuHanPalaceBranch);
            const decade = ln.activeDaiHanPalaceBranch != null
              ? palaces.find((p) => p.branchIndex === ln.activeDaiHanPalaceBranch)
              : undefined;
            const scopeFact: EvidenceFact = {
              factId: `tuvi:annual:scope:${ln.targetYear}`,
              system: 'tuvi-nam-phai',
              kind: 'annual_scope',
              summaryVi: `Năm xem hạn ${ln.targetYear} (${ln.yearCanChiVi}).`,
            };
            const minorPf = minor ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(minor) : undefined;
            const decPf = decade ? WAVE3_DEFAULT_HELPER_KIT.collectPalaceFacts(decade) : undefined;
            const targets = [];
            if (decade && decPf && (!minor || decade.branchIndex !== minor.branchIndex)) {
              targets.push({ scopeLabelVi: `Đại hạn năm ${ln.targetYear}`, scopeSlug: 'dai-han', palace: decade, pf: decPf });
            }
            if (minor && minorPf) {
              targets.push({ scopeLabelVi: `Tiểu hạn năm ${ln.targetYear}`, scopeSlug: 'tieu-han', palace: minor, pf: minorPf });
            }
            const annOut = extractWave3AnnualRules({
              annual: ln,
              scopeFactId: scopeFact.factId,
              minorPalace: minor,
              minorPf,
              targets,
            });
            const annFacts = [scopeFact, ...(minorPf?.facts ?? []), ...(decPf?.facts ?? []), ...annOut.extraFacts];
            const focusPals = [...new Set([minor?.palaceName, decade?.palaceName].filter((x): x is string => Boolean(x)))];
            for (const r of annOut.rules) {
              organicHits.add(r.sourceId);
              assertRuleInvariants(r, annFacts, 'theo-nam', focusPals);
            }
          }
        }
      }
    }

    // Real 240-chart WASM sweep must organically fire a substantial cross-section of Wave 3 rules across all 4 chapters!
    expect(organicHits.size).toBeGreaterThanOrEqual(22);
    for (const mustHit of [
      'TB-II.4.1.2', 'TB-II.4.1.3', 'TB-II.16.2', 'TB-II.16.3.1',
      'TB-II.6.1.28', 'TB-II.6.1.30', 'TB-II.6.1.31',
      'TB-II.7.14-KINH', 'TB-II.7.16', 'TB-II.7.17', 'TB-II.7.18', 'TB-II.7.20', 'TB-II.7.28',
      'TB-II.12.16', 'TB-II.12.17', 'TB-II.12.20', 'TB-II.12.21',
      'TB-II.8.21', 'TB-II.20.12',
      'TB-III.2.2', 'TB-III.3.2.39',
    ]) {
      expect(organicHits.has(mustHit), `expected real WASM sweep to organically hit ${mustHit}`).toBe(true);
    }
  }, 45_000);
});
