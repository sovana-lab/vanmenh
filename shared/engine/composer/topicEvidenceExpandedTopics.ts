/**
 * Pure deterministic Tử Vi Nam Phái rule extractors for the expanded grounded
 * reading topics:
 * - 'ban-than'  (Mệnh – Thân – Phúc Đức: menhThanReading + selfSourceReading + selfFocusReadings parity)
 * - 'tai-dien'  (Tài Bạch – Điền Trạch: wealthSourceReadings parity; II.7.31 Đẩu Quân Điền Trạch stays BLOCKED)
 * - 'theo-nam'  (Đại hạn – Tiểu hạn: annualScopeReading + annualFocusReadings parity; III.3.2.16–18 stays MISSING)
 *
 * Strictly zero-PII, zero Node/DOM dependencies, zero Tật Ách (II.11) medical rules.
 */
import type {
  EvidenceBlockedRule,
  EvidenceFact,
  EvidenceMatchedRule,
  HourCertaintyMode,
  IndependentDirection,
} from '../../contracts/groundedReadingTypes.js';
import type { TopicBaziInput as BaseTopicBaziInput } from '../helpers/baziHelpers.js';

export interface TopicBaziActiveDaiVanInput {
  readonly labelVi: string;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly napAmVi?: string | undefined;
}

export interface TopicBaziInput extends BaseTopicBaziInput {
  readonly activeDaiVan?: TopicBaziActiveDaiVanInput | null | undefined;
  readonly phuUcDungThanVi?: string | undefined;
  readonly nominalAge?: number | undefined;
}
import {
  BRIGHT_RAW,
  DIM_RAW,
  HOA_KY_DAC_BRANCHES,
  hasPalaceResident,
  isPalaceClear,
  type ExpandedTopicHelperKit,
  type PalaceFactsBundle,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';
import { matchDirectPairReading } from '../rules/pairReadings.js';
import {
  extractExpandedAnnualLuuDongRules,
  extractExpandedAnnualRulesForTarget,
  extractExpandedDienTrachRules,
  extractExpandedMenhPhanCucRules,
  extractExpandedMenhRules,
  extractExpandedPhucDucRules,
  extractExpandedTaiBachRules,
  extractExpandedWealthPhanCucRules,
} from '../rules/tanBienExpandedRules.js';
import {
  extractWave3AnnualRules,
  extractWave3BanThanRules,
  extractWave3TaiDienRules,
} from '../rules/tanBienWave3Rules.js';

export type { ExpandedTopicHelperKit, PalaceFactsBundle };

export interface TopicChartInput {
  readonly silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly menhBranch?: number | undefined;
  readonly thanBranch?: number | undefined;
  readonly lunarYearStemVi?: string | undefined;
  readonly lunarYearBranchVi?: string | undefined;
  readonly lunarSeasonVi?: 'Xuân' | 'Hạ' | 'Thu' | 'Đông' | undefined;
  readonly shichenBranchVi?: string | undefined;
  readonly napAmElementVi?: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ' | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly bazi?: TopicBaziInput | undefined;
}

export interface ExpandedTopicExtractionResult {
  readonly facts: EvidenceFact[];
  readonly focusPalaces: string[];
  readonly rules: EvidenceMatchedRule[];
  readonly blockers: EvidenceBlockedRule[];
  readonly extraAllowedSourceIds: string[];
  readonly abstentionReasonVi?: string | undefined;
  readonly tuviAnchorVi: string;
}

export const MAJOR_STAR_SET: ReadonlySet<string> = new Set([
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
]);

export const TAM_PHUONG_SAT_STARS: ReadonlySet<string> = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Kình Dương',
  'Đà La',
]);

const ANNUAL_SAT_BLOCKERS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
]);

export function getDirectMajorStars(palace: TopicPalaceInput): readonly TopicStarInput[] {
  return palace.majorStars.filter((s) => MAJOR_STAR_SET.has(s.name));
}

export function getDirectMinorStars(palace: TopicPalaceInput): readonly TopicStarInput[] {
  return palace.minorStars.filter((s) => !MAJOR_STAR_SET.has(s.name));
}

export function findHoaKyHost(palace: TopicPalaceInput): TopicStarInput | undefined {
  return (
    palace.majorStars.find((s) => s.sihuaTransform === 'Hóa Kỵ') ??
    palace.minorStars.find((s) => s.sihuaTransform === 'Hóa Kỵ') ??
    palace.minorStars.find((s) => s.name === 'Hóa Kỵ') ??
    palace.majorStars.find((s) => s.name === 'Hóa Kỵ')
  );
}

export function formatHoaKySubject(host: TopicStarInput | undefined): string {
  if (!host || host.name === 'Hóa Kỵ') return 'Hóa Kỵ';
  return `${host.name} Hóa Kỵ`;
}

export function isTamPhuongClearOfSatAndKhong(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  extraStars: readonly string[] = [],
): boolean {
  const idx = palace.branchIndex;
  const indices = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  for (const targetIdx of indices) {
    const p = palacesByBranch.find((x) => x.branchIndex === targetIdx);
    if (!p) continue;
    if (p.tuanTrung || p.trietLo) return false;
    if ((p.tamKhongTypes?.length ?? 0) > 0) return false;
    const residents = [...p.majorStars, ...p.minorStars];
    if (residents.some((s) => TAM_PHUONG_SAT_STARS.has(s.name))) return false;
    if (extraStars.some((name) => hasPalaceResident(p, name))) return false;
  }
  return true;
}

export interface VcdBorrowedStarEval {
  readonly name: string;
  readonly brightnessVi?: string | undefined;
  readonly sihuaTransform?: string | null | undefined;
  readonly isBorrowed: true;
  readonly sourcePalaceName?: string | undefined;
  readonly sourceBranchVi?: string | undefined;
}

export interface VcdPalaceEvaluation {
  readonly isVcd: boolean;
  readonly borrowedMajorStars: readonly VcdBorrowedStarEval[];
  readonly hasBrightBorrowed: boolean;
  readonly hasTuanShield: boolean;
  readonly hasTrietShield: boolean;
  readonly hasTamKhongShield: boolean;
  readonly isShielded: boolean;
  readonly shieldingSummaryVi: string;
  readonly tamHopBrightCount: number;
  readonly tamHopDimCount: number;
  readonly tamHopTotalMajorCount: number;
  readonly tamHopDensityLabelVi: string;
  readonly structuralSummaryVi: string;
}

export function evaluateVcdPalaceStructure(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  formatBr: (raw: string | null | undefined) => string | undefined,
): VcdPalaceEvaluation {
  const directMajors = getDirectMajorStars(palace);
  const isVcd = palace.voChinhDieu || directMajors.length === 0;
  const oppIdx = (palace.branchIndex + 6) % 12;
  const oppPalace = palacesByBranch.find((p) => p.branchIndex === oppIdx);
  const normalizeBr = (raw: string | null | undefined): string | undefined => {
    const br = formatBr(raw);
    if (!br) return undefined;
    if (br === 'Bất' || br === 'Bất đắc') return 'Bất đắc địa';
    if (br === 'Lợi') return 'Lợi địa';
    return br;
  };
  const rawBorrowed = palace.borrowedMajorStars;
  const borrowedMajorStars: VcdBorrowedStarEval[] = rawBorrowed
    .filter((s) => MAJOR_STAR_SET.has(s.name))
    .map((s) => ({
      name: s.name,
      brightnessVi: normalizeBr(s.brightness),
      sihuaTransform: s.sihuaTransform ?? null,
      isBorrowed: true as const,
      sourcePalaceName: oppPalace?.palaceName,
      sourceBranchVi: oppPalace?.branchVi,
    }));

  const hasBrightBorrowed = borrowedMajorStars.some((s) =>
    Boolean(s.brightnessVi && ['Miếu', 'Vượng', 'Đắc'].includes(s.brightnessVi)),
  );
  const hasTuanShield = Boolean(palace.tuanTrung);
  const hasTrietShield = Boolean(palace.trietLo);
  const hasTamKhongShield = Boolean(
    (palace.tamKhongTypes?.length ?? 0) > 0 ||
    hasPalaceResident(palace, 'Địa Không') ||
    hasPalaceResident(palace, 'Thiên Không'),
  );
  const isShielded = hasTuanShield || hasTrietShield || hasTamKhongShield;

  const shieldParts: string[] = [];
  if (hasTuanShield) shieldParts.push('Tuần Trung');
  if (hasTrietShield) shieldParts.push('Triệt Lộ');
  if (hasTamKhongShield && !hasTuanShield && !hasTrietShield) shieldParts.push('Tam Không');
  const shieldingSummaryVi = isShielded
    ? `có ${shieldParts.join(' và ')} án ngữ giữ thế (đắc Không, giúp gom lực và giảm độ tán khí của cung trống)`
    : 'không có Tuần Trung, Triệt Lộ hay Tam Không che chắn nên thế cung phụ thuộc lớn vào độ sáng của đối cung và tam hợp';

  const tamHopIndices = [(palace.branchIndex + 4) % 12, (palace.branchIndex + 8) % 12];
  let tamHopBrightCount = 0;
  let tamHopDimCount = 0;
  let tamHopTotalMajorCount = 0;
  for (const idx of tamHopIndices) {
    const trine = palacesByBranch.find((p) => p.branchIndex === idx);
    if (!trine) continue;
    for (const st of getDirectMajorStars(trine)) {
      tamHopTotalMajorCount++;
      const br = formatBr(st.brightness);
      if (br && ['Miếu', 'Vượng', 'Đắc'].includes(br)) tamHopBrightCount++;
      else if (br === 'Hãm') tamHopDimCount++;
    }
  }
  const tamHopDensityLabelVi =
    tamHopTotalMajorCount === 0
      ? 'hai cung tam hợp thưa chính tinh nâng đỡ'
      : tamHopBrightCount > 0 && tamHopDimCount === 0
        ? 'hai cung tam hợp đều hội chính tinh sáng nâng lực'
        : tamHopBrightCount === 0 && tamHopDimCount > 0
          ? 'hai cung tam hợp nghiêng về thế toàn hãm nên lực nâng mỏng'
          : 'hai cung tam hợp có chính tinh sáng – hãm đan xen';

  const borrowedText = borrowedMajorStars.length > 0
    ? `mượn ${borrowedMajorStars.map((s) => {
        const meta = [s.brightnessVi, s.sihuaTransform].filter(Boolean).join(', ');
        return meta ? `${s.name} (${meta})` : s.name;
      }).join(' và ')} từ cung đối chiếu${oppPalace ? ` (${oppPalace.branchVi})` : ''} xung chiếu (chỉ tính lực chiếu, không tính như sao cư trực tiếp)`
    : 'không có chính tinh xung chiếu trực tiếp từ cung đối chiếu';

  const structuralSummaryVi = `Cung ${palace.palaceName} (${palace.branchVi}) thuộc thế Vô Chính Diệu, ${borrowedText}; bản cung ${shieldingSummaryVi}, đồng thời ${tamHopDensityLabelVi}.`;

  return {
    isVcd,
    borrowedMajorStars,
    hasBrightBorrowed,
    hasTuanShield,
    hasTrietShield,
    hasTamKhongShield,
    isShielded,
    shieldingSummaryVi,
    tamHopBrightCount,
    tamHopDimCount,
    tamHopTotalMajorCount,
    tamHopDensityLabelVi,
    structuralSummaryVi,
  };
}

function hasResident(palace: TopicPalaceInput, name: string): boolean {
  return hasPalaceResident(palace, name);
}

function isClearOfAnnualSat(palace: TopicPalaceInput): boolean {
  return (
    !palace.tuanTrung &&
    !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) => ANNUAL_SAT_BLOCKERS.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
    )
  );
}

function factIdsForStars(
  pf: PalaceFactsBundle,
  starNames: readonly string[],
  extraIds: readonly string[] = [],
): string[] {
  const out = [pf.palaceFactId];
  for (const s of starNames) {
    if (s === 'Hóa Kỵ' && pf.hoaKyFactId) {
      if (!out.includes(pf.hoaKyFactId)) out.push(pf.hoaKyFactId);
    } else {
      const fid = pf.factIdByStarName.get(s);
      if (fid && !out.includes(fid)) out.push(fid);
    }
  }
  for (const id of extraIds) {
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

function buildMultiPalaceAbstention(
  palaces: readonly (TopicPalaceInput | undefined)[],
  topicLabel: string,
  extraBlockers: readonly EvidenceBlockedRule[],
  kit: ExpandedTopicHelperKit,
  allPalaces: readonly TopicPalaceInput[] = [],
): { blockers: EvidenceBlockedRule[]; abstentionReasonVi: string } {
  const blockers: EvidenceBlockedRule[] = [...extraBlockers];
  const seenBlocker = new Set(blockers.map((b) => b.ruleId));
  const detailSentences: string[] = [];

  for (const p of palaces) {
    if (!p) continue;
    const sub = kit.buildPalaceBlockers(p, topicLabel);
    for (const b of sub.blockers) {
      if (!seenBlocker.has(b.ruleId)) {
        seenBlocker.add(b.ruleId);
        blockers.push(b);
      }
    }
    if (p.voChinhDieu || getDirectMajorStars(p).length === 0) {
      detailSentences.push(evaluateVcdPalaceStructure(p, allPalaces, kit.formatBrightnessVi).structuralSummaryVi);
    } else if (sub.abstentionReasonVi) {
      detailSentences.push(sub.abstentionReasonVi);
    }
  }

  const fallback = `Cấu trúc ${topicLabel} trên lá số này cần đọc tổng hợp theo thế chính tinh, độ sáng và tương tác tam phương tứ chính thay vì tách rời từng sao đơn lẻ.`;
  return {
    blockers,
    abstentionReasonVi: detailSentences.length > 0 ? detailSentences.join(' ') : fallback,
  };
}

function summarizeAnchor(
  palaces: readonly (TopicPalaceInput | undefined)[],
  rules: readonly EvidenceMatchedRule[],
  fallbackLabel: string,
): string {
  const parts: string[] = [];
  const seenBranches = new Set<number>();
  for (const p of palaces) {
    if (!p || seenBranches.has(p.branchIndex)) continue;
    seenBranches.add(p.branchIndex);
    const matchedInPalace = rules.filter((r) => r.system === 'tuvi-nam-phai' && r.palace === p.palaceName);
    if (matchedInPalace.length === 0) continue;

    const rawTerms = [...new Set(matchedInPalace.map((r) => r.term.trim()).filter(Boolean))];
    const hasThanVcd = rawTerms.some((t) => /Thân cư/i.test(t) && /Vô Chính Diệu/i.test(t));

    if (hasThanVcd) {
      const otherTerms = rawTerms
        .filter((t) => !/Vô Chính Diệu/i.test(t) && !/Thân cư/i.test(t))
        .map((t) => t.replace(new RegExp(`\\s+tại\\s+${p.palaceName}$`, 'i'), '').trim())
        .filter(Boolean);
      const dedupOther = [...new Set(otherTerms)];
      const extraClause = dedupOther.length > 0 ? ` hội ${dedupOther.join(', ')}` : '';
      parts.push(`cung ${p.palaceName} ở ${p.branchVi} với trục Thân cư ${p.palaceName} Vô Chính Diệu${extraClause}`);
      continue;
    }

    const normalized: string[] = [];
    const seenLower = new Set<string>();
    for (const raw of rawTerms) {
      const cleaned = raw
        .replace(new RegExp(`\\s+tại\\s+${p.palaceName}$`, 'i'), '')
        .replace(/\(Vô Chính Diệu\)/gi, 'Vô Chính Diệu')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenLower.has(key)) continue;
      seenLower.add(key);
      normalized.push(cleaned);
    }

    const terms = normalized.join(', ');
    if (!terms) {
      parts.push(`cung ${p.palaceName} ở ${p.branchVi}`);
    } else if (terms.includes('(')) {
      parts.push(`cung ${p.palaceName} ở ${p.branchVi} với ${terms}`);
    } else {
      parts.push(`cung ${p.palaceName} ở ${p.branchVi} (${terms})`);
    }
  }
  return parts.length > 0 ? parts.join(' và ') : fallbackLabel;
}

// ---------------------------------------------------------------------------
// 1. Bản thân (Mệnh – Thân – Phúc Đức)
// ---------------------------------------------------------------------------

const PHUC_DUC_PAIR_DIRECTION: Readonly<Record<string, IndependentDirection>> = {
  'Tử Vi|Thiên Phủ': 'steady',
  'Tử Vi|Thất Sát': 'undetermined',
  'Tử Vi|Phá Quân': 'friction',
  'Tử Vi|Thiên Tướng': 'steady',
  'Thiên Cơ|Cự Môn': 'friction',
  'Thiên Cơ|Thiên Lương': 'steady',
  'Thái Dương|Thái Âm': 'friction',
  'Vũ Khúc|Thiên Phủ': 'steady',
  'Vũ Khúc|Tham Lang': 'steady',
  'Liêm Trinh|Thất Sát': 'undetermined',
};

export function extractBanThanEvidence(
  chart: TopicChartInput,
  kit: ExpandedTopicHelperKit,
): ExpandedTopicExtractionResult {
  const palaces = chart.palacesByBranch;
  const menh =
    palaces.find((p) => p.isMenh && p.palaceName === 'Mệnh') ??
    palaces.find((p) => chart.menhBranch !== undefined && p.branchIndex === chart.menhBranch && p.palaceName === 'Mệnh') ??
    palaces.find((p) => p.palaceName === 'Mệnh');
  const than =
    palaces.find((p) => p.isThan) ??
    (chart.thanBranch !== undefined ? palaces.find((p) => p.branchIndex === chart.thanBranch) : undefined);
  const pd = palaces.find((p) => p.palaceName === 'Phúc Đức');

  const facts: EvidenceFact[] = [];
  const focusPalaces: string[] = [];
  const rules: EvidenceMatchedRule[] = [];
  const blockers: EvidenceBlockedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const seenRuleIds = new Set<string>();
  const seenSectionTerm = new Set<string>();

  const pushRule = (rule: EvidenceMatchedRule) => {
    const sk = `${rule.palace}|${rule.section}|${rule.term}`;
    if (seenRuleIds.has(rule.ruleId) || seenSectionTerm.has(sk)) return;
    seenRuleIds.add(rule.ruleId);
    seenSectionTerm.add(sk);
    rules.push(rule);
  };
  const pushSource = (sid: string) => {
    if (!extraAllowedSourceIds.includes(sid)) extraAllowedSourceIds.push(sid);
  };

  const menhPf = menh ? kit.collectPalaceFacts(menh) : undefined;
  const pdPf = pd ? kit.collectPalaceFacts(pd) : undefined;
  if (menh && menhPf) {
    facts.push(...menhPf.facts);
    focusPalaces.push('Mệnh');
  }
  if (pd && pdPf) {
    facts.push(...pdPf.facts);
    focusPalaces.push('Phúc Đức');
  }

  let thanFactId: string | undefined;
  if (than) {
    if (than.palaceName === 'Mệnh' && menhPf) {
      thanFactId = menhPf.palaceFactId;
    } else if (than.palaceName === 'Phúc Đức' && pdPf) {
      thanFactId = pdPf.palaceFactId;
    } else {
      thanFactId = `tuvi:than:${kit.slugifyId(than.palaceName)}`;
      facts.push({
        factId: thanFactId,
        system: 'tuvi-nam-phai',
        kind: 'palace_placement',
        palace: than.palaceName,
        branchVi: than.branchVi,
        summaryVi: `Cung Thân đồng cư tại ${than.palaceName} (${than.branchVi}).`,
      });
    }
  }

  let lunarStemFactId: string | undefined;
  if (chart.lunarYearStemVi) {
    lunarStemFactId = 'tuvi:meta:lunar-year-stem';
    facts.push({
      factId: lunarStemFactId,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      stemVi: chart.lunarYearStemVi,
      summaryVi: `Can năm âm lịch: ${chart.lunarYearStemVi}.`,
    });
  }

  const thanCue = than
    ? than.palaceName === 'Mệnh'
      ? 'Thân đồng cung Mệnh nên từ giai đoạn sau 30 tuổi, trọng tâm vẫn giữ liền mạch ngay tại cung Mệnh.'
      : `Thân cư cung ${than.palaceName} (${than.branchVi}) nên từ sau 30 tuổi cần đối chiếu song song trục Mệnh và cung ${than.palaceName}.`
    : undefined;
  const thanExtras = thanFactId ? [thanFactId] : [];

  // 1a. menhThanReading.ts parity: Thiên Đồng (II.4.2.3) & Thiên Cơ (II.4.2.6) solo bright at Mệnh
  if (menh && menhPf && than && !menh.voChinhDieu && menh.majorStars.length === 1 && isPalaceClear(menh)) {
    const star = menh.majorStars[0]!;
    const brRaw = star.brightness ?? '';
    const brVi = kit.formatBrightnessVi(star.brightness);
    if (BRIGHT_RAW.has(brRaw) && (star.name === 'Thiên Đồng' || star.name === 'Thiên Cơ')) {
      const isDong = star.name === 'Thiên Đồng';
      const section = isDong ? '4.2.3' : '4.2.6';
      const thanText = than.palaceName === 'Mệnh'
        ? 'Thân cùng vị trí với Mệnh: khi đọc giai đoạn từ 30 tuổi trở đi, nguồn vẫn xét ngay tại cung này.'
        : `Thân nằm ở cung ${than.palaceName}: theo nguồn, từ 30 tuổi trở đi cần xem thêm cung này mà vẫn chú ý đến Mệnh.`;
      pushSource('TB-II.4.1.1');
      pushRule({
        ruleId: `TB-II.${section}-${kit.slugifyId(star.name)}-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: `II.${section}`,
        sourceId: `TB-II.${section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section} và 4.1.1`,
        palace: 'Mệnh',
        term: star.name,
        conditionVi: `${star.name} đơn thủ tại Mệnh ${menh.branchVi}, độ ${brVi ?? brRaw}`,
        placementVi: kit.describePalacePlacement(menh, [star.name]),
        flipConditionVi: kit.buildFlipCondition(
          `chỉ áp dụng khi ${star.name} đơn thủ sáng (Miếu/Vượng/Đắc) cư trực tiếp tại Mệnh; đổi hướng nếu đồng cung chính tinh khác hoặc ở vị trí Hãm`,
        ),
        meaningVi: isDong
          ? 'Theo cách đọc này, sự khoan hòa có thể đi cùng việc cân nhắc và thay đổi ý kiến trước khi quyết định.'
          : 'Theo cách đọc này, điểm đáng chú ý là khả năng linh hoạt tìm cách ứng phó khi hoàn cảnh thay đổi.',
        practicalCueVi: thanText,
        direction: isDong ? 'undetermined' : 'steady',
        status: 'matched',
        factIds: factIdsForStars(menhPf, [star.name], thanExtras),
      });
    }
  }

  // 1b. selfFocusReadings.ts Mệnh focus stars: II.4.2.11 Thiên Tướng & II.4.2.13 Thất Sát (guarded against Thiên Hình)
  if (menh && menhPf && !menh.voChinhDieu && isPalaceClear(menh)) {
    const hasThienHinh = hasResident(menh, 'Thiên Hình');
    const tt = menh.majorStars.find((s) => s.name === 'Thiên Tướng');
    const ts = menh.majorStars.find((s) => s.name === 'Thất Sát');

    if (hasThienHinh && (tt || ts)) {
      blockers.push({
        ruleId: 'BLOCK-menh-THIEN-HINH',
        system: 'tuvi-nam-phai',
        palace: 'Mệnh',
        blockerCode: 'thien_hinh',
        reasonVi: `Cung Mệnh (${menh.branchVi}) có Thiên Hình đồng cung nên nhánh luận đơn lẻ này không áp dụng.`,
        status: 'blocked',
      });
    } else {
      if (tt) {
        const brRaw = tt.brightness ?? '';
        const brVi = kit.formatBrightnessVi(tt.brightness);
        if (BRIGHT_RAW.has(brRaw)) {
          pushSource('TB-II.4.1.1');
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.4.2.11-thien-tuong-menh-sang-${kit.slugifyId(menh.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.4.2.11',
            sourceId: 'TB-II.4.2.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ sáng tại mục 3.11',
            palace: 'Mệnh',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi ?? brRaw}`,
            placementVi: kit.describePalacePlacement(menh, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng sáng (Miếu/Vượng/Đắc) khác với vị trí Hãm tại Mão/Dậu; đồng thời đổi hướng rõ rệt nếu có Thiên Hình đồng cung',
            ),
            ...(thanCue ? { practicalCueVi: thanCue } : {}),
            meaningVi:
              'Thế sao khắc họa khí chất thiên về đôn hậu, thẳng thắn, coi trọng chừng mực và hình thức; chuộng sự rõ ràng trong cách cư xử. Đây là diễn ý tính cách tham khảo, không gán nhãn cố định hay dự báo giàu sang, tuổi thọ.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(menhPf, ['Thiên Tướng'], thanExtras),
          });
        } else if (DIM_RAW.has(brRaw) && ['Mão', 'Dậu'].includes(menh.branchVi)) {
          pushSource('TB-II.4.1.1');
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.4.2.11-thien-tuong-menh-ham-${kit.slugifyId(menh.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.4.2.11',
            sourceId: 'TB-II.4.2.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ Hãm tại mục 3.11',
            palace: 'Mệnh',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(menh, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng Hãm tại Mão/Dậu khác với các vị trí Miếu/Vượng/Đắc; đồng thời đổi chiều nếu có Thiên Hình đồng cung',
            ),
            ...(thanCue ? { practicalCueVi: thanCue } : {}),
            meaningVi:
              'Thế sao khắc họa bản tính vẫn có nét đôn hậu nhưng dễ đam mê nhất thời và đôi lúc thiếu tính toán đường dài nếu không tự giữ kỷ luật. Đây là diễn ý có điều kiện, không dự báo cuộc đời.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(menhPf, ['Thiên Tướng'], thanExtras),
          });
        }
      }

      if (ts) {
        const brRaw = ts.brightness ?? '';
        const brVi = kit.formatBrightnessVi(ts.brightness);
        if (BRIGHT_RAW.has(brRaw)) {
          const posture = ['Dần', 'Thân'].includes(menh.branchVi)
            ? ` (ở vị trí ${menh.branchVi}, xếp thế Triều Đẩu)`
            : ['Tý', 'Ngọ'].includes(menh.branchVi)
              ? ` (ở vị trí ${menh.branchVi}, xếp thế Ngưỡng Đẩu)`
              : '';
          pushSource('TB-II.4.1.1');
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.4.2.13-that-sat-menh-sang-${kit.slugifyId(menh.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.4.2.13',
            sourceId: 'TB-II.4.2.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ sáng tại mục 3.13',
            palace: 'Mệnh',
            term: 'Thất Sát',
            conditionVi: `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi ?? brRaw}`,
            placementVi: kit.describePalacePlacement(menh, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát Miếu/Vượng/Đắc khác với vị trí Hãm tại Mão/Dậu/Thìn/Tuất (riêng Mão/Dậu tuổi can Ất/Tân có nhánh giảm bất lợi); đồng thời đổi chiều nếu có Thiên Hình đồng cung',
            ),
            ...(thanCue ? { practicalCueVi: thanCue } : {}),
            meaningVi: `Thế sao khắc họa khí chất can đảm, cương nghị, dám gánh việc khó nhưng nhịp đời thường có nhiều bước lên xuống mạnh${posture}. Đây là diễn ý tính cách tham khảo, không dự báo biến cố hay tuổi thọ.`,
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(menhPf, ['Thất Sát'], thanExtras),
          });
        } else if (DIM_RAW.has(brRaw) && ['Mão', 'Dậu', 'Thìn', 'Tuất'].includes(menh.branchVi)) {
          const lunarStem = chart.lunarYearStemVi ?? '';
          const isAtTanMaoDau = ['Mão', 'Dậu'].includes(menh.branchVi) && ['Ất', 'Tân'].includes(lunarStem);
          pushSource('TB-II.4.1.1');
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: isAtTanMaoDau
              ? `TB-II.4.2.13-that-sat-menh-ham-at-tan-${kit.slugifyId(menh.branchVi)}`
              : `TB-II.4.2.13-that-sat-menh-ham-${kit.slugifyId(menh.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.4.2.13',
            sourceId: 'TB-II.4.2.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ Hãm tại mục 3.13',
            palace: 'Mệnh',
            term: 'Thất Sát',
            conditionVi: isAtTanMaoDau
              ? `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm, tuổi can ${lunarStem}`
              : `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(menh, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              isAtTanMaoDau
                ? 'nhánh giảm bất lợi này chỉ áp dụng khi Thất Sát Hãm tại Mão/Dậu gặp tuổi can Ất hoặc Tân; ở can năm khác hoặc tại Thìn/Tuất sẽ đổi sang nhánh Hãm thông thường, và đổi chiều nếu có Thiên Hình đồng cung'
                : 'tại Mão/Dậu nếu thuộc tuổi can Ất hoặc Tân thì thế sao mở ra yếu tố ứng hợp đỡ bất lợi hơn; khác hẳn các vị trí Miếu/Vượng/Đắc và đổi chiều nếu có Thiên Hình đồng cung',
            ),
            ...(thanCue ? { practicalCueVi: thanCue } : {}),
            meaningVi: isAtTanMaoDau
              ? `Thất Sát ở vị trí Hãm thường nhiều vất vả, nhưng riêng ở vị trí ${menh.branchVi} với tuổi can ${lunarStem} (nhóm can Ất hoặc Tân) thì có yếu tố ứng hợp giúp giảm bớt phần bất lợi so với các can tuổi khác. Đây là diễn ý có điều kiện, không dự báo biến cố hay tuổi thọ.`
              : 'Thất Sát ở vị trí Hãm dễ tạo cảm giác vất vả, thiếu điểm tựa ổn định và phải tự xoay xở nhiều hơn so với các vị trí sáng. Đây là diễn ý tham khảo, không suy diễn tai họa hay số phận cố định.',
            direction: isAtTanMaoDau ? 'undetermined' : 'friction',
            status: 'matched',
            factIds: factIdsForStars(
              menhPf,
              ['Thất Sát'],
              [...thanExtras, ...(isAtTanMaoDau && lunarStemFactId ? [lunarStemFactId] : [])],
            ),
          });
        }
      }
    }
  }

  // 1c. Expanded verified Mệnh 12 remaining major stars (+14 rules, completing 14/14 in II.4.2.1–14)
  if (menh && menhPf) {
    const expMenh = extractExpandedMenhRules(menh, menhPf, thanCue, thanExtras, kit);
    for (const sid of expMenh.extraAllowedSourceIds) pushSource(sid);
    for (const r of expMenh.rules) pushRule(r);

    // 1d. Slice 5C + Wave 2B: II.19 Verified high & medium Phân cục patterns on Mệnh & Thân (27 patterns)
    const expMenhPc = extractExpandedMenhPhanCucRules(palaces, menh, menhPf, kit, than, thanFactId);
    const seenFactIds = new Set(facts.map((f) => f.factId));
    for (const f of expMenhPc.extraFacts) {
      if (!seenFactIds.has(f.factId)) {
        seenFactIds.add(f.factId);
        facts.push(f);
      }
    }
    for (const sid of expMenhPc.extraAllowedSourceIds) pushSource(sid);
    for (const r of expMenhPc.rules) pushRule(r);

    // 1e. Dedicated Vô Chính Diệu evaluation for Mệnh (never silently dropped)
    if (
      (menh.voChinhDieu || getDirectMajorStars(menh).length === 0) &&
      !rules.some((r) => r.palace === 'Mệnh' && r.section === 'II.19.1.5')
    ) {
      const vcd = evaluateVcdPalaceStructure(menh, palaces, kit.formatBrightnessVi);
      const menhFactIds = new Set(menhPf.facts.map((f) => f.factId));
      const vcdFactIds = [menhPf.palaceFactId, ...thanExtras];
      const menhSlug = kit.slugifyId(menh.palaceName);
      for (const b of menh.borrowedMajorStars) {
        const bFid = `tuvi:borrowed:${menhSlug}:${kit.slugifyId(b.name)}`;
        if (menhFactIds.has(bFid) && !vcdFactIds.includes(bFid)) vcdFactIds.push(bFid);
      }
      if (menh.tuanTrung && menhFactIds.has(`tuvi:mark:${menhSlug}:tuan-trung`)) {
        vcdFactIds.push(`tuvi:mark:${menhSlug}:tuan-trung`);
      }
      if (menh.trietLo && menhFactIds.has(`tuvi:mark:${menhSlug}:triet-lo`)) {
        vcdFactIds.push(`tuvi:mark:${menhSlug}:triet-lo`);
      }
      pushSource('TB-II.4.1.1');
      pushRule({
        ruleId: `TB-II.4.1.1-vcd-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.4.1.1',
        sourceId: 'TB-II.4.1.1',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.1.1: xét Mệnh – Thân và thế cung Vô Chính Diệu',
        palace: 'Mệnh',
        term: vcd.isShielded ? 'Vô Chính Diệu (đắc Tuần/Triệt/Không)' : 'Vô Chính Diệu (mượn chiếu đối cung)',
        conditionVi: `Cung Mệnh (${menh.branchVi}) thuộc thế Vô Chính Diệu, ${vcd.isShielded ? 'có Tuần/Triệt hoặc Tam Không án ngữ' : 'xét lực xung chiếu đối cung và tam hợp'}`,
        placementVi: vcd.structuralSummaryVi,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: thế cung Vô Chính Diệu biến chuyển mạnh theo độ sáng của sao xung chiếu từ đối cung, trạng thái Tuần/Triệt/Tam Không án ngữ và độ vững của hai cung tam hợp; không tính sao mượn như sao cư trực tiếp.',
        practicalCueVi: vcd.isShielded
          ? 'Bản cung Vô Chính Diệu có lực che chắn nên thuận cho lối đi uyển chuyển, biết chọn môi trường và đồng đội phù hợp để phát huy sức bền dài hạn.'
          : 'Với Mệnh Vô Chính Diệu không có Tuần/Triệt che chắn, việc chọn môi trường sống, thầy dẫn dắt và đối tác đáng tin cậy giữ vai trò định hình quỹ đạo rất rõ.',
        meaningVi: `${vcd.structuralSummaryVi} ${vcd.isShielded ? 'Nhờ có điểm tựa án ngữ, khí chất linh hoạt dễ tụ lực và giữ thế chủ động trước biến động hoàn cảnh.' : 'Khí chất có độ thích nghi cao với hoàn cảnh bên ngoài, cần xây nền nguyên tắc cá nhân rõ ràng để giữ định hướng bền vững.'}`,
        direction: 'undetermined',
        status: 'matched',
        factIds: vcdFactIds,
      });
    }
  }

  // 2. Phúc Đức: selfSourceReading.ts + selfFocusReadings.ts parity
  if (pd && pdPf) {
    const pdMajors = pd.majorStars;
    const pdNames = new Set(pdMajors.map((s) => s.name));

    if (!pd.voChinhDieu && isPalaceClear(pd)) {
      // 2a. II.6.1.11 Thiên Tướng (solo Đắc/Hãm, Liêm–Tướng Tý/Ngọ, Vũ–Tướng Dần/Thân)
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thiên Tướng') {
        const br = kit.formatBrightnessVi(pdMajors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(pd.branchVi) && br === 'Đắc') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.6.1.11-thien-tuong-dac-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.11',
            sourceId: 'TB-II.6.1.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Đắc tại mục 3.11',
            palace: 'Phúc Đức',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Đắc`,
            placementVi: kit.describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao khắc họa nền tinh thần và không khí họ hàng tương đối yên ổn, có điểm tựa để giữ sự bình tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ hay kết cục.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Thiên Tướng']),
          });
        } else if (['Mão', 'Dậu'].includes(pd.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.6.1.11-thien-tuong-ham-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.11',
            sourceId: 'TB-II.6.1.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Hãm tại mục 3.11',
            palace: 'Phúc Đức',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý giai đoạn đầu dễ có trắc trở hoặc kém yên tâm về nền tinh thần, về sau có xu hướng thuận ổn hơn. Đây là diễn ý có điều kiện, không dự báo cố định.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Thiên Tướng']),
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thiên Tướng')) {
        if (pdNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(pd.branchVi)) {
          pushRule({
            ruleId: `TB-II.6.1.11-liem-trinh-thien-tuong-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.11',
            sourceId: 'TB-II.6.1.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11',
            palace: 'Phúc Đức',
            term: 'Liêm Trinh – Thiên Tướng',
            conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: kit.describePalacePlacement(pd, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng',
            ),
            meaningVi:
              'Thế sao này lưu ý đời sống tinh thần dễ vướng bận lo toan và khó giữ nhịp nhàn tĩnh nếu ôm nhiều việc cùng lúc. Đây là diễn ý tham khảo, không gán nhãn cố định.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Liêm Trinh', 'Thiên Tướng']),
          });
        } else if (pdNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(pd.branchVi)) {
          pushRule({
            ruleId: `TB-II.6.1.11-vu-khuc-thien-tuong-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.11',
            sourceId: 'TB-II.6.1.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11',
            palace: 'Phúc Đức',
            term: 'Vũ Khúc – Thiên Tướng',
            conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: kit.describePalacePlacement(pd, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng',
            ),
            meaningVi:
              'Bố cục sao mở ra nền tảng gia đình và đời sống tinh thần có chỗ dựa thực tế, dễ duy trì nhịp sinh hoạt ngăn nắp. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Vũ Khúc', 'Thiên Tướng']),
          });
        }
      }

      // 2b. II.6.1.13 Thất Sát (solo Miếu/Hãm & Vũ–Sát Mão/Dậu)
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thất Sát') {
        const br = kit.formatBrightnessVi(pdMajors[0].brightness);
        if (['Dần', 'Thân'].includes(pd.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.6.1.13-that-sat-mieu-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.13',
            sourceId: 'TB-II.6.1.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Phúc Đức',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Điểm nhấn của thế sao nằm ở xu hướng tự lập, dễ tạo chỗ đứng riêng khi đi xa quê hoặc rời môi trường quen thuộc; họ hàng thường sống phân tán hơn là ở gần nhau. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Thất Sát']),
          });
        } else if (['Tý', 'Ngọ'].includes(pd.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.6.1.13-that-sat-mieu-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.13',
            sourceId: 'TB-II.6.1.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Phúc Đức',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao khắc họa thuận lợi và trắc trở dễ đan xen, khuynh hướng tự lập xa nhà rõ nét hơn là dựa vào nền sẵn có. Đây là diễn ý có điều kiện, không dự báo biến cố.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Thất Sát']),
          });
        } else if (['Thìn', 'Tuất'].includes(pd.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.6.1.13-that-sat-ham-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.13',
            sourceId: 'TB-II.6.1.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Hãm tại mục 3.13',
            palace: 'Phúc Đức',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng áp lực lo toan hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý đời sống tinh thần dễ chịu nhiều thử thách và áp lực lo toan hơn so với các vị trí sáng; cần chủ động giữ nhịp nghỉ ngơi và chỗ dựa lành mạnh. Không suy diễn tai họa hay tuổi thọ.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(pdPf, ['Thất Sát']),
          });
        }
      } else if (
        pdMajors.length === 2 &&
        pdNames.has('Thất Sát') &&
        pdNames.has('Vũ Khúc') &&
        ['Mão', 'Dậu'].includes(pd.branchVi)
      ) {
        pushRule({
          ruleId: `TB-II.6.1.13-vu-khuc-that-sat-${kit.slugifyId(pd.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.6.1.13',
          sourceId: 'TB-II.6.1.13',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13',
          palace: 'Phúc Đức',
          term: 'Vũ Khúc – Thất Sát',
          conditionVi: `Vũ Khúc và Thất Sát đồng cung tại Phúc Đức ${pd.branchVi}`,
          placementVi: kit.describePalacePlacement(pd, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: kit.buildFlipCondition(
            'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát',
          ),
          meaningVi:
            'Thế sao này lưu ý tâm thế dễ căng thẳng và nhiều lo toan khi tự gánh vác nhiều việc; nên tách rạch ròi giữa công việc và thời gian hồi phục tinh thần. Không suy diễn biến cố hay tuổi thọ.',
          direction: 'friction',
          status: 'matched',
          factIds: factIdsForStars(pdPf, ['Vũ Khúc', 'Thất Sát']),
        });
      }

      // 2c. All reviewed Phúc Đức pairReadings (covers both selfSourceReading II.6.1.1 and selfFocusReadings pairs)
      if (pdMajors.length === 2) {
        const pair = matchDirectPairReading(pd, 'Phúc Đức');
        if (pair) {
          const [, first, second, , section, reading] = pair;
          const isSelfSourceTuViPair =
            first === 'Tử Vi' && ['Thiên Phủ', 'Thất Sát', 'Phá Quân'].includes(second);
          const extraFlip =
            first === 'Thái Dương' && second === 'Thái Âm'
              ? `chỉ áp dụng khi cặp Thái Dương – Thái Âm cư trực tiếp tại ${pd.branchVi} mà không có Hóa Kỵ; nếu thêm Hóa Kỵ đồng cung tại Sửu/Mùi thì chuyển sang ngoại lệ thuận`
              : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại ${pd.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`;
          pushRule({
            ruleId: `TB-II.${section}-${kit.slugifyId(first)}-${kit.slugifyId(second)}-phuc-duc`,
            system: 'tuvi-nam-phai',
            section: `II.${section}`,
            sourceId: `TB-II.${section}`,
            sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}`,
            palace: 'Phúc Đức',
            term: `${first} – ${second}`,
            conditionVi: `${first} và ${second} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: kit.describePalacePlacement(pd, [first, second]),
            flipConditionVi: kit.buildFlipCondition(extraFlip),
            meaningVi: isSelfSourceTuViPair
              ? reading
              : `${reading} Đây là diễn ý theo tổ hợp tại cung Phúc Đức, không dự báo số phận.`,
            direction: PHUC_DUC_PAIR_DIRECTION[`${first}|${second}`] ?? 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(pdPf, [first, second]),
          });
        }
      }
    }

    // 2c-ext. Expanded verified Phúc Đức solo, pair, Hóa Lộc, and VCD (II.6.1.61) rules
    const expPd = extractExpandedPhucDucRules(pd, pdPf, kit, palaces);
    const seenPdFactIds = new Set(facts.map((f) => f.factId));
    for (const f of expPd.extraFacts) {
      if (!seenPdFactIds.has(f.factId)) {
        seenPdFactIds.add(f.factId);
        facts.push(f);
      }
    }
    for (const sid of expPd.extraAllowedSourceIds) pushSource(sid);
    for (const r of expPd.rules) pushRule(r);

    // 2d. Hóa Kỵ at Phúc Đức: II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu/Mùi positive flip) vs II.6.1.25 (general)
    const kyStar =
      pd.majorStars.find((s) => s.sihuaTransform === 'Hóa Kỵ') ??
      pd.minorStars.find((s) => s.sihuaTransform === 'Hóa Kỵ') ??
      pd.minorStars.find((s) => s.name === 'Hóa Kỵ') ??
      pd.majorStars.find((s) => s.name === 'Hóa Kỵ');
    if (kyStar && !pd.tuanTrung && !pd.trietLo) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(pd.branchVi) && pdNames.has('Thái Dương') && pdNames.has('Thái Âm');
      if (isNhatNguyetSuuMui) {
        pushSource('TB-II.3.26');
        pushRule({
          ruleId: `TB-II.6.1.43-nhat-nguyet-hoa-ky-${kit.slugifyId(pd.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.6.1.43',
          sourceId: 'TB-II.6.1.43',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.43; đối chiếu mục 3.26',
          palace: 'Phúc Đức',
          term: 'Thái Dương – Thái Âm – Hóa Kỵ',
          conditionVi: `Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Phúc Đức ${pd.branchVi}`,
          placementVi: kit.describePalacePlacement(pd, ['Thái Dương', 'Thái Âm', 'Hóa Kỵ']),
          flipConditionVi: kit.buildFlipCondition(
            'ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; nếu thiếu một chính tinh hoặc khác chi sẽ đổi sang',
            ['Hóa Kỵ'],
          ),
          meaningVi:
            'Ngoại lệ thuận tại Phúc Đức: thế sao mở ra đời sống tinh thần dễ giữ được nền ổn định, đi xa quê có thể dễ xoay xở hơn dù họ hàng khó gần gũi thường xuyên. Đây là diễn ý có điều kiện, không dự báo tuổi thọ.',
          direction: 'steady',
          status: 'matched',
          factIds: factIdsForStars(pdPf, ['Thái Dương', 'Thái Âm', 'Hóa Kỵ']),
        });
      } else {
        const hasCompoundKyClause =
          pdNames.has('Cự Môn') ||
          hasResident(pd, 'Kình Dương') ||
          hasResident(pd, 'Đà La') ||
          (hasResident(pd, 'Địa Không') && hasResident(pd, 'Địa Kiếp'));
        if (hasCompoundKyClause) {
          blockers.push({
            ruleId: 'BLOCK-phuc-duc-COMPOUND-HOA-KY',
            system: 'tuvi-nam-phai',
            palace: 'Phúc Đức',
            blockerCode: 'compound_hoa_ky',
            reasonVi: `Hóa Kỵ tại Phúc Đức (${pd.branchVi}) đi cùng Cự Môn, Kình Dương, Đà La hoặc Không–Kiếp nên rơi vào điều kiện hợp cách khác, không áp dụng nhánh đơn lẻ.`,
            status: 'blocked',
          });
        } else {
          const kyLabel = formatHoaKySubject(kyStar);
          const dacNote = HOA_KY_DAC_BRANCHES.has(pd.branchVi)
            ? ` Ở vị trí ${pd.branchVi}, ${kyLabel} ở thế Đắc địa nên mức trở ngại dịu hơn so với các cung khác.`
            : '';
          pushSource('TB-II.3.26');
          pushRule({
            ruleId: `TB-II.6.1.25-hoa-ky-phuc-duc-${kit.slugifyId(pd.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.6.1.25',
            sourceId: 'TB-II.6.1.25',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.25; đối chiếu mục 3.26',
            palace: 'Phúc Đức',
            term: kyLabel,
            conditionVi: `Hóa Kỵ cư trực tiếp tại Phúc Đức ${pd.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
            placementVi: kit.describePalacePlacement(pd, ['Hóa Kỵ']),
            flipConditionVi:
              'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Sửu/Mùi thì chuyển sang ngoại lệ thuận; nếu gặp thêm Cự Môn, Kình Dương, Đà La, Không–Kiếp hoặc Tuần/Triệt thì rơi vào các điều kiện khác; đồng thời không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
            meaningVi: `${kyLabel} tại Phúc Đức dễ đi cùng tâm lý bận lòng hoặc bất hòa trong quan hệ họ hàng.${dacNote} Một biến hóa đơn lẻ không ấn định toàn bộ đời sống tinh thần.`,
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(pdPf, kyStar.name !== 'Hóa Kỵ' ? [kyStar.name, 'Hóa Kỵ'] : ['Hóa Kỵ']),
          });
        }
      }
    }

    // 2e. Dedicated Vô Chính Diệu evaluation for Phúc Đức when Thân cư Phúc Đức (e.g. Thân cư Phúc Đức VCD)
    if (
      (pd.voChinhDieu || getDirectMajorStars(pd).length === 0) &&
      than?.palaceName === 'Phúc Đức' &&
      !rules.some((r) => r.palace === 'Phúc Đức' && r.section === 'II.19.1.5')
    ) {
      const vcd = evaluateVcdPalaceStructure(pd, palaces, kit.formatBrightnessVi);
      const pdFactIds = new Set(pdPf.facts.map((f) => f.factId));
      const vcdFactIds = [pdPf.palaceFactId];
      const pdSlug = kit.slugifyId(pd.palaceName);
      for (const b of pd.borrowedMajorStars) {
        const bFid = `tuvi:borrowed:${pdSlug}:${kit.slugifyId(b.name)}`;
        if (pdFactIds.has(bFid) && !vcdFactIds.includes(bFid)) vcdFactIds.push(bFid);
      }
      if (pd.tuanTrung && pdFactIds.has(`tuvi:mark:${pdSlug}:tuan-trung`)) {
        vcdFactIds.push(`tuvi:mark:${pdSlug}:tuan-trung`);
      }
      if (pd.trietLo && pdFactIds.has(`tuvi:mark:${pdSlug}:triet-lo`)) {
        vcdFactIds.push(`tuvi:mark:${pdSlug}:triet-lo`);
      }
      pushSource('TB-II.4.1.1');
      pushRule({
        ruleId: `TB-II.4.1.1-vcd-than-phuc-duc-${kit.slugifyId(pd.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.4.1.1',
        sourceId: 'TB-II.4.1.1',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.1.1: Thân cư Phúc Đức Vô Chính Diệu',
        palace: 'Phúc Đức',
        term: 'Thân cư Phúc Đức (Vô Chính Diệu)',
        conditionVi: `Cung Thân đồng cư Phúc Đức (${pd.branchVi}) thuộc thế Vô Chính Diệu`,
        placementVi: vcd.structuralSummaryVi,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: khi Thân cư Phúc Đức Vô Chính Diệu, hậu vận từ sau 30 tuổi chịu ảnh hưởng rõ của sao xung chiếu từ đối cung Tài Bạch, các văn tinh/cát tinh đồng cung và thế tam hợp; không tính sao mượn như sao cư trực tiếp.',
        practicalCueVi:
          'Vì Thân cư Phúc Đức Vô Chính Diệu, càng về giai đoạn hậu vận càng cần bồi đắp đời sống tinh thần điềm tĩnh, giữ chữ tín và nền học hỏi sâu thay vì chạy theo biến động bên ngoài.',
        meaningVi: `${vcd.structuralSummaryVi} Do cung Thân đóng tại Phúc Đức, nền tinh thần và khả năng tự điều tiết tâm thế trở thành trục nâng đỡ chính cho chặng đường từ trung niên trở đi.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: vcdFactIds,
      });
    }
  }

  // 3. Wave 3 clean Bản thân rules (+13 sections: II.4.1.2/3, II.16.2/3.1, II.6.1.17/28/30/31/45, II.19.2.1/4, II.19.3.4, II.20.14)
  const wave3Self = extractWave3BanThanRules(
    {
      palacesByBranch: chart.palacesByBranch,
      menh,
      menhPf,
      than,
      phucDuc: pd,
      phucDucPf: pdPf,
      hourKnown: chart.hourKnown,
      lunarYearStemVi: chart.lunarYearStemVi,
      lunarStemFactId,
      napAmElementVi: chart.napAmElementVi,
      lunarSeasonVi: chart.lunarSeasonVi,
      shichenBranchVi: chart.shichenBranchVi,
      thanFactId,
    },
    kit,
  );
  const seenSelfFacts = new Set(facts.map((f) => f.factId));
  for (const f of wave3Self.extraFacts) {
    if (!seenSelfFacts.has(f.factId)) {
      seenSelfFacts.add(f.factId);
      facts.push(f);
    }
  }
  for (const sid of wave3Self.extraAllowedSourceIds) pushSource(sid);
  for (const r of wave3Self.rules) pushRule(r);

  if (rules.length === 0) {
    const abs = buildMultiPalaceAbstention([menh, pd], 'Mệnh, Thân hoặc Phúc Đức', blockers, kit, palaces);
    return {
      facts,
      focusPalaces,
      rules,
      blockers: abs.blockers,
      extraAllowedSourceIds,
      abstentionReasonVi: abs.abstentionReasonVi,
      tuviAnchorVi: 'cung Mệnh – Phúc Đức',
    };
  }

  const anchorPalaces = [menh, ...(than && (!menh || than.branchIndex !== menh.branchIndex) ? [than] : []), pd];
  return {
    facts,
    focusPalaces,
    rules,
    blockers,
    extraAllowedSourceIds,
    tuviAnchorVi: summarizeAnchor(anchorPalaces, rules, 'cung Mệnh – Phúc Đức'),
  };
}

// ---------------------------------------------------------------------------
// 2. Tài–Điền (Tài Bạch – Điền Trạch)
// ---------------------------------------------------------------------------

const TAI_BACH_PAIR_DIRECTION: Readonly<Record<string, IndependentDirection>> = {
  'Tử Vi|Thiên Phủ': 'steady',
  'Tử Vi|Phá Quân': 'undetermined',
  'Tử Vi|Thất Sát': 'undetermined',
  'Tử Vi|Thiên Tướng': 'steady',
  'Thiên Cơ|Cự Môn': 'undetermined',
  'Thiên Cơ|Thiên Lương': 'steady',
  'Vũ Khúc|Thiên Phủ': 'steady',
  'Vũ Khúc|Tham Lang': 'steady',
  'Liêm Trinh|Thất Sát': 'undetermined',
};

const DIEN_TRACH_PAIR_DIRECTION: Readonly<Record<string, IndependentDirection>> = {
  'Tử Vi|Thiên Phủ': 'steady',
  'Tử Vi|Phá Quân': 'undetermined',
  'Tử Vi|Thất Sát': 'friction',
  'Tử Vi|Thiên Tướng': 'steady',
  'Thiên Cơ|Thiên Lương': 'undetermined',
  'Thái Dương|Thái Âm': 'undetermined',
  'Vũ Khúc|Thiên Phủ': 'steady',
  'Vũ Khúc|Tham Lang': 'undetermined',
  'Liêm Trinh|Thất Sát': 'undetermined',
};

export function extractTaiDienEvidence(
  chart: TopicChartInput,
  kit: ExpandedTopicHelperKit,
): ExpandedTopicExtractionResult {
  const taiBach = chart.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch');
  const dienTrach = chart.palacesByBranch.find((p) => p.palaceName === 'Điền Trạch');

  const facts: EvidenceFact[] = [];
  const focusPalaces: string[] = [];
  const rules: EvidenceMatchedRule[] = [];
  const blockers: EvidenceBlockedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const seenRuleIds = new Set<string>();
  const seenSectionTerm = new Set<string>();

  const pushRule = (rule: EvidenceMatchedRule) => {
    const sk = `${rule.palace}|${rule.section}|${rule.term}`;
    if (seenRuleIds.has(rule.ruleId) || seenSectionTerm.has(sk)) return;
    seenRuleIds.add(rule.ruleId);
    seenSectionTerm.add(sk);
    rules.push(rule);
  };
  const pushSource = (sid: string) => {
    if (!extraAllowedSourceIds.includes(sid)) extraAllowedSourceIds.push(sid);
  };

  const tbPf = taiBach ? kit.collectPalaceFacts(taiBach) : undefined;
  const dtPf = dienTrach ? kit.collectPalaceFacts(dienTrach) : undefined;
  if (taiBach && tbPf) {
    facts.push(...tbPf.facts);
    focusPalaces.push('Tài Bạch');
  }
  if (dienTrach && dtPf) {
    facts.push(...dtPf.facts);
    focusPalaces.push('Điền Trạch');
  }

  // 1. Baseline minor-star rules (II.7.22 Lộc Tồn Điền Trạch, II.12.24 Thiên Mã Tài Bạch)
  if (dienTrach && dtPf && isPalaceClear(dienTrach) && dienTrach.minorStars.some((s) => s.name === 'Lộc Tồn')) {
    pushRule({
      ruleId: `TB-II.7.22-loc-ton-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.22',
      sourceId: 'TB-II.7.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.22: Lộc Tồn cư Điền Trạch',
      palace: 'Điền Trạch',
      term: 'Lộc Tồn',
      conditionVi: `Lộc Tồn cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, ['Lộc Tồn']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ xét khi Lộc Tồn cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình Dương/Hóa Kỵ',
      ),
      meaningVi: 'Về nhà đất, cách đọc này chú ý phần tự gây dựng nhiều hơn phần được thừa kế.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsForStars(dtPf, ['Lộc Tồn']),
    });
  }

  if (taiBach && tbPf && isPalaceClear(taiBach) && taiBach.minorStars.some((s) => s.name === 'Thiên Mã')) {
    pushRule({
      ruleId: `TB-II.12.24-thien-ma-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.12.24',
      sourceId: 'TB-II.12.24',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.24: Thiên Mã cư Tài Bạch',
      palace: 'Tài Bạch',
      term: 'Thiên Mã',
      conditionVi: `Thiên Mã cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
      placementVi: kit.describePalacePlacement(taiBach, ['Thiên Mã']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ xét khi Thiên Mã cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình Dương/Hóa Kỵ; đổi chủ đề nếu ở Quan Lộc hay Phu Thê',
      ),
      meaningVi: 'Về tiền bạc, cách đọc này liên hệ việc tạo thu nhập với phương xa; điều đó không bảo đảm thu nhập.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsForStars(tbPf, ['Thiên Mã']),
    });
  }

  // 2. Joint Tuần + Triệt on Điền Trạch (II.7.33 — STRICTLY BOTH together)
  if (dienTrach && dtPf && dienTrach.tuanTrung && dienTrach.trietLo) {
    pushRule({
      ruleId: `TB-II.7.33-tuan-triet-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.33',
      sourceId: 'TB-II.7.33',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.33: Tuần và Triệt cùng án Điền Trạch',
      palace: 'Điền Trạch',
      term: 'Tuần và Triệt',
      conditionVi: `Đồng thời có cả Tuần Trung và Triệt Lộ tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: `Cung Điền Trạch (${dienTrach.branchVi}) có cả Tuần Trung và Triệt Lộ cùng án ngữ.`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: chỉ áp dụng khi đồng thời có cả Tuần Trung và Triệt Lộ tại Điền Trạch; nếu chỉ có một trong hai, thiếu giờ sinh hoặc đổi phái thì không áp dụng nhánh này.',
      meaningVi:
        'Ở Điền Trạch, cách đọc này nhấn vào phần chỗ ở tự gây dựng, không mặc định có sẵn nền nhà đất từ gia đình. Đây không phải dự đoán sở hữu nhà đất.',
      direction: 'undetermined',
      status: 'matched',
      factIds: [
        dtPf.palaceFactId,
        'tuvi:mark:dien-trach:tuan-trung',
        'tuvi:mark:dien-trach:triet-lo',
      ],
    });
  }

  // 3. Tài Bạch verified focus stars (II.12.29 Đẩu Quân, II.12.11, II.12.13, pairReadings, II.12.23 Hóa Kỵ)
  if (taiBach && tbPf) {
    const majors = taiBach.majorStars;
    const majorNames = new Set(majors.map((s) => s.name));
    const clear = isPalaceClear(taiBach);

    if (clear && taiBach.minorStars.some((s) => s.name === 'Đẩu Quân')) {
      pushRule({
        ruleId: `TB-II.12.29-dau-quan-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.29',
        sourceId: 'TB-II.12.29',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.29: Đẩu Quân cư trực tiếp Tài Bạch',
        palace: 'Tài Bạch',
        term: 'Đẩu Quân',
        conditionVi: `Đẩu Quân cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, ['Đẩu Quân']),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Đẩu Quân cư trực tiếp tại Tài Bạch (không suy sang Điền Trạch vốn thiếu định lượng sao); dễ đổi chiều nếu gặp Song Hao, sát tinh, Tuần hoặc Triệt',
        ),
        meaningVi:
          'Về quản lý tiền bạc, thế sao mở ra khuynh hướng giữ của chặt chẽ và có kỷ luật chi tiêu khi cung Tài Bạch không bị phá cách. Đây là nét tham khảo theo một phụ tinh, không bảo đảm tích lũy hay giàu có.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsForStars(tbPf, ['Đẩu Quân']),
      });
    }

    if (clear && !taiBach.voChinhDieu) {
      // II.12.11 Thiên Tướng
      if (majors.length === 1 && majors[0]?.name === 'Thiên Tướng') {
        const br = kit.formatBrightnessVi(majors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(taiBach.branchVi) && br === 'Đắc') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.12.11-thien-tuong-dac-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.11',
            sourceId: 'TB-II.12.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11; đối chiếu độ Đắc tại mục 3.11',
            palace: 'Tài Bạch',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Đắc`,
            placementVi: kit.describePalacePlacement(taiBach, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao khắc họa dòng tiền và khả năng tích lũy có nền tảng tương đối vững, thiên về nguồn thu đều và quản lý bài bản. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Thiên Tướng']),
          });
        } else if (['Mão', 'Dậu'].includes(taiBach.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.12.11-thien-tuong-ham-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.11',
            sourceId: 'TB-II.12.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11; đối chiếu độ Hãm tại mục 3.11',
            palace: 'Tài Bạch',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(taiBach, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Bố cục này cho thấy mức tài chính ở độ trung bình, thiên về nguồn thu từ tay nghề kỹ thuật hoặc công nghệ hơn là nguồn đột biến. Đây là cách đọc tham khảo, không giới hạn thu nhập.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Thiên Tướng']),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thiên Tướng')) {
        if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(taiBach.branchVi)) {
          pushRule({
            ruleId: `TB-II.12.11-liem-trinh-thien-tuong-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.11',
            sourceId: 'TB-II.12.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11: Liêm Trinh và Thiên Tướng đồng cung Tài Bạch',
            palace: 'Tài Bạch',
            term: 'Liêm Trinh – Thiên Tướng',
            conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại Tài Bạch ${taiBach.branchVi}`,
            placementVi: kit.describePalacePlacement(taiBach, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng',
            ),
            meaningVi:
              'Thế sao này lưu ý tạo nguồn thu có cơ sở thuận lợi nhưng cần chú ý kỷ luật giữ của bền và kiểm soát khoản chi phát sinh. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Liêm Trinh', 'Thiên Tướng']),
          });
        } else if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(taiBach.branchVi)) {
          pushRule({
            ruleId: `TB-II.12.11-vu-khuc-thien-tuong-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.11',
            sourceId: 'TB-II.12.11',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.11: Vũ Khúc và Thiên Tướng đồng cung Tài Bạch',
            palace: 'Tài Bạch',
            term: 'Vũ Khúc – Thiên Tướng',
            conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại Tài Bạch ${taiBach.branchVi}`,
            placementVi: kit.describePalacePlacement(taiBach, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng',
            ),
            meaningVi:
              'Bố cục sao mở ra việc gây dựng nguồn thu có thuận lợi và dễ gặp người hỗ trợ khi giữ cách làm rõ ràng. Đây là diễn ý tham khảo, không bảo đảm tài sản.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Vũ Khúc', 'Thiên Tướng']),
          });
        }
      }

      // II.12.13 Thất Sát
      if (majors.length === 1 && majors[0]?.name === 'Thất Sát') {
        const br = kit.formatBrightnessVi(majors[0].brightness);
        if (['Dần', 'Thân'].includes(taiBach.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.12.13-that-sat-mieu-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.13',
            sourceId: 'TB-II.12.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Tài Bạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Cấu trúc sao cho thấy nhịp tài chính có xu hướng trước ít sau tăng, càng có kinh nghiệm thực chiến càng dễ xây nền vững hơn. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Thất Sát']),
          });
        } else if (['Tý', 'Ngọ'].includes(taiBach.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.12.13-that-sat-mieu-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.13',
            sourceId: 'TB-II.12.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Tài Bạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý dòng tiền dễ tụ tán thất thường, có thể xuất hiện khoản thu bất ngờ nhưng cần kế hoạch giữ quỹ dự phòng. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Thất Sát']),
          });
        } else if (['Thìn', 'Tuất'].includes(taiBach.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.12.13-that-sat-ham-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.12.13',
            sourceId: 'TB-II.12.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13; đối chiếu độ Hãm tại mục 3.13',
            palace: 'Tài Bạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(taiBach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Thìn/Tuất (Hãm) khác hẳn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý dễ chịu áp lực thiếu hụt hoặc dòng tiền căng thẳng nếu thiếu kế hoạch tích lũy và giới hạn rủi ro. Đây là cảnh báo có điều kiện, không ấn định tình trạng tài chính.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(tbPf, ['Thất Sát']),
          });
        }
      } else if (
        majors.length === 2 &&
        majorNames.has('Thất Sát') &&
        majorNames.has('Vũ Khúc') &&
        ['Mão', 'Dậu'].includes(taiBach.branchVi)
      ) {
        pushRule({
          ruleId: `TB-II.12.13-vu-khuc-that-sat-${kit.slugifyId(taiBach.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.12.13',
          sourceId: 'TB-II.12.13',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.13: Vũ Khúc và Thất Sát đồng cung Tài Bạch',
          palace: 'Tài Bạch',
          term: 'Vũ Khúc – Thất Sát',
          conditionVi: `Vũ Khúc và Thất Sát đồng cung tại Tài Bạch ${taiBach.branchVi}`,
          placementVi: kit.describePalacePlacement(taiBach, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: kit.buildFlipCondition(
            'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát',
          ),
          meaningVi:
            'Thế sao khắc họa khuynh hướng tự lập gây dựng tài chính, giai đoạn đầu dễ vất vả nhưng về sau dần ổn hơn khi vào guồng. Đây là diễn ý tham khảo.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsForStars(tbPf, ['Vũ Khúc', 'Thất Sát']),
        });
      }

      // Reviewed pairReadings for Tài Bạch
      if (majors.length === 2) {
        const pair = matchDirectPairReading(taiBach, 'Tài Bạch');
        if (pair) {
          const [, first, second, , section, reading] = pair;
          pushRule({
            ruleId: `TB-II.${section}-${kit.slugifyId(first)}-${kit.slugifyId(second)}-tai-bach`,
            system: 'tuvi-nam-phai',
            section: `II.${section}`,
            sourceId: `TB-II.${section}`,
            sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}: ${first} và ${second} đồng cung Tài Bạch`,
            palace: 'Tài Bạch',
            term: `${first} – ${second}`,
            conditionVi: `${first} và ${second} đồng cung tại Tài Bạch ${taiBach.branchVi}`,
            placementVi: kit.describePalacePlacement(taiBach, [first, second]),
            flipConditionVi: kit.buildFlipCondition(
              `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại ${taiBach.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`,
            ),
            meaningVi: `${reading} Đây là diễn ý theo tổ hợp tại cung Tài Bạch, không bảo đảm kết quả tài chính.`,
            direction: TAI_BACH_PAIR_DIRECTION[`${first}|${second}`] ?? 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(tbPf, [first, second]),
          });
        }
      }
    }

    // Expanded Tài Bạch rules (+11: 12.1–8, 12.12, 12.14, 12.39)
    const expTb = extractExpandedTaiBachRules(taiBach, tbPf, kit);
    for (const sid of expTb.extraAllowedSourceIds) pushSource(sid);
    for (const r of expTb.rules) pushRule(r);

    // II.12.23 Hóa Kỵ Tài Bạch ("Tán tài"), guarded against II.3.26 exceptions
    const tbKy = findHoaKyHost(taiBach);
    if (tbKy && !taiBach.tuanTrung && !taiBach.trietLo) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(taiBach.branchVi) && majorNames.has('Thái Dương') && majorNames.has('Thái Âm');
      const isLiemThamTyHoi =
        ['Tỵ', 'Hợi'].includes(taiBach.branchVi) && majorNames.has('Liêm Trinh') && majorNames.has('Tham Lang');
      if (isNhatNguyetSuuMui || isLiemThamTyHoi) {
        blockers.push({
          ruleId: 'BLOCK-tai-bach-HOA-KY-EXCEPTION',
          system: 'tuvi-nam-phai',
          palace: 'Tài Bạch',
          blockerCode: 'hoa_ky_exception',
          reasonVi: `${formatHoaKySubject(tbKy)} tại Tài Bạch (${taiBach.branchVi}) rơi vào thế chế hóa riêng (Nhật–Nguyệt Sửu/Mùi hoặc Liêm–Tham Tỵ/Hợi) nên không luận theo chiều hao tán thông thường.`,
          status: 'blocked',
        });
      } else {
        const kyLabel = formatHoaKySubject(tbKy);
        const dacNote = HOA_KY_DAC_BRANCHES.has(taiBach.branchVi)
          ? ` Ở vị trí ${taiBach.branchVi}, ${kyLabel} ở thế Đắc địa nên mức thất thoát đỡ gắt hơn các cung khác.`
          : '';
        const hasDispute = hasResident(taiBach, 'Thái Tuế') && hasResident(taiBach, 'Đà La');
        const disputeNote = hasDispute
          ? ' Khi hội thêm Thái Tuế và Đà La, cần lưu ý nguy cơ tranh chấp tiền bạc đòi hỏi giấy tờ minh bạch.'
          : '';
        pushSource('TB-II.3.26');
        if (hasDispute) pushSource('TB-II.12.50');
        pushRule({
          ruleId: `TB-II.12.23-hoa-ky-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.12.23',
          sourceId: 'TB-II.12.23',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.23; đối chiếu mục 3.26',
          palace: 'Tài Bạch',
          term: kyLabel,
          conditionVi: `Hóa Kỵ cư trực tiếp tại Tài Bạch ${taiBach.branchVi}${tbKy.name !== 'Hóa Kỵ' ? ` (gắn với ${tbKy.name})` : ''}`,
          placementVi: kit.describePalacePlacement(taiBach, ['Hóa Kỵ']),
          flipConditionVi:
            'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương – Thái Âm tại Sửu/Mùi hoặc Liêm Trinh – Tham Lang tại Tỵ/Hợi thì xét cơ chế chế hóa riêng; tại Điền Trạch lại đổi hẳn sang ý giữ nhà đất bền vững; ngoài ra, nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không áp dụng.',
          meaningVi: `${kyLabel} tại Tài Bạch dễ đi cùng áp lực hao tán hoặc thất thoát dòng tiền nếu quản lý lỏng tay.${dacNote}${disputeNote} Đây là điểm cần rà soát kỷ luật chi tiêu, không ấn định thua lỗ.`,
          direction: 'friction',
          status: 'matched',
          factIds: factIdsForStars(
            tbPf,
            [...(tbKy.name !== 'Hóa Kỵ' ? [tbKy.name] : []), 'Hóa Kỵ', ...(hasDispute ? ['Thái Tuế', 'Đà La'] : [])],
          ),
        });
      }
    }
  }

  // 4. Điền Trạch verified focus stars (II.7.10, II.7.2, II.7.4, II.7.13, pairReadings, II.7.25 Hóa Kỵ positive; II.7.31 stays BLOCKED!)
  if (dienTrach && dtPf) {
    const majors = dienTrach.majorStars;
    const majorNames = new Set(majors.map((s) => s.name));
    const clear = isPalaceClear(dienTrach);

    if (clear && !dienTrach.voChinhDieu) {
      if (majors.length === 1 && majors[0]?.name === 'Thiên Tướng') {
        const br = kit.formatBrightnessVi(majors[0].brightness);
        if (['Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(dienTrach.branchVi) && br === 'Đắc') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.7.10-thien-tuong-dac-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.10',
            sourceId: 'TB-II.7.10',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.10; đối chiếu độ Đắc tại mục 3.11',
            palace: 'Điền Trạch',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ Đắc`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Sửu/Mùi/Tỵ/Hợi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi (7.10), Liêm Trinh (7.2), Vũ Khúc (7.4)',
            ),
            meaningVi:
              'Bố cục sao mở ra nền tảng nhà đất và chỗ ở có cơ sở ổn định, dễ từng bước giữ gìn và mở rộng không gian sống. Đây là diễn ý tham khảo, không bảo đảm sở hữu tài sản.',
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Thiên Tướng']),
          });
        } else if (['Mão', 'Dậu'].includes(dienTrach.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.11');
          pushRule({
            ruleId: `TB-II.7.10-thien-tuong-ham-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.10',
            sourceId: 'TB-II.7.10',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.10; đối chiếu độ Hãm tại mục 3.11',
            palace: 'Điền Trạch',
            term: 'Thiên Tướng',
            conditionVi: `Thiên Tướng đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Sửu/Mùi/Tỵ/Hợi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý phần nền tảng nhà đất từ gia đình có thể khó giữ nguyên trạng, thiên về tự gây dựng chỗ ở riêng về sau. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Thiên Tướng']),
          });
        }
      } else if (majors.length === 2 && majorNames.has('Thiên Tướng')) {
        if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(dienTrach.branchVi)) {
          pushRule({
            ruleId: `TB-II.7.2-liem-trinh-thien-tuong-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.2',
            sourceId: 'TB-II.7.2',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2: Liêm Trinh và Thiên Tướng đồng cung Điền Trạch',
            palace: 'Điền Trạch',
            term: 'Liêm Trinh – Thiên Tướng',
            conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; đổi hướng nếu tách đơn thủ hoặc gặp Tuần/Triệt/Kình/Kỵ',
            ),
            meaningVi:
              'Cấu trúc sao cho thấy quá trình gây dựng chỗ ở có xu hướng giai đoạn đầu còn mỏng, về sau mới tích lũy dần thêm. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Liêm Trinh', 'Thiên Tướng']),
          });
        } else if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(dienTrach.branchVi)) {
          pushRule({
            ruleId: `TB-II.7.4-vu-khuc-thien-tuong-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.4',
            sourceId: 'TB-II.7.4',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.4: Vũ Khúc và Thiên Tướng đồng cung Điền Trạch',
            palace: 'Điền Trạch',
            term: 'Vũ Khúc – Thiên Tướng',
            conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: kit.buildFlipCondition(
              'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; đổi hướng nếu tách đơn thủ hoặc gặp Tuần/Triệt/Kình/Kỵ',
            ),
            meaningVi:
              'Thế sao khắc họa giai đoạn đầu chuyện mua bán hoặc đổi nơi ở dễ có nhịp thất thường, về sau ổn định dần hơn. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Vũ Khúc', 'Thiên Tướng']),
          });
        }
      }

      // II.7.13 Thất Sát
      if (majors.length === 1 && majors[0]?.name === 'Thất Sát') {
        const br = kit.formatBrightnessVi(majors[0].brightness);
        if (['Dần', 'Thân'].includes(dienTrach.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.7.13-that-sat-mieu-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.13',
            sourceId: 'TB-II.7.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Điền Trạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Điểm nhấn của thế sao nằm ở xu hướng tự gây dựng chỗ ở bằng sức mình thay vì dựa vào nền tảng sẵn có. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Thất Sát']),
          });
        } else if (['Tý', 'Ngọ'].includes(dienTrach.branchVi) && br === 'Miếu') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.7.13-that-sat-mieu-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.13',
            sourceId: 'TB-II.7.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Miếu tại mục 3.13',
            palace: 'Điền Trạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ Miếu`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Cấu trúc sao cho thấy chuyện đổi chỗ ở hoặc giao dịch nhà đất dễ trải qua nhịp thất thường rồi tự dựng nền ổn định hơn về sau. Đây là diễn ý tham khảo.',
            direction: 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Thất Sát']),
          });
        } else if (['Thìn', 'Tuất'].includes(dienTrach.branchVi) && br === 'Hãm') {
          pushSource('TB-II.3.13');
          pushRule({
            ruleId: `TB-II.7.13-that-sat-ham-${kit.slugifyId(dienTrach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'II.7.13',
            sourceId: 'TB-II.7.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13; đối chiếu độ Hãm tại mục 3.13',
            palace: 'Điền Trạch',
            term: 'Thất Sát',
            conditionVi: `Thất Sát đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ Hãm`,
            placementVi: kit.describePalacePlacement(dienTrach, ['Thất Sát']),
            flipConditionVi: kit.buildFlipCondition(
              'Thất Sát đơn thủ tại Thìn/Tuất (Hãm) khác hẳn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
            ),
            meaningVi:
              'Thế sao này lưu ý việc giữ ổn định nhà đất gặp nhiều biến động và cần thận trọng pháp lý, tài chính trước khi cam kết mua bán lớn. Không dùng câu sách để suy diễn biến cố hay tuổi thọ.',
            direction: 'friction',
            status: 'matched',
            factIds: factIdsForStars(dtPf, ['Thất Sát']),
          });
        }
      } else if (
        majors.length === 2 &&
        majorNames.has('Thất Sát') &&
        majorNames.has('Vũ Khúc') &&
        ['Mão', 'Dậu'].includes(dienTrach.branchVi)
      ) {
        pushRule({
          ruleId: `TB-II.7.13-vu-khuc-that-sat-${kit.slugifyId(dienTrach.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.7.13',
          sourceId: 'TB-II.7.13',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.13: Vũ Khúc và Thất Sát đồng cung Điền Trạch',
          palace: 'Điền Trạch',
          term: 'Vũ Khúc – Thất Sát',
          conditionVi: `Vũ Khúc và Thất Sát đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
          placementVi: kit.describePalacePlacement(dienTrach, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: kit.buildFlipCondition(
            'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát',
          ),
          meaningVi:
            'Cấu trúc sao cho thấy giai đoạn đầu khó tích lũy nhà đất sớm, thiên về tự lo nơi ở từng bước theo thực lực. Đây là diễn ý tham khảo.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsForStars(dtPf, ['Vũ Khúc', 'Thất Sát']),
        });
      }

      // Reviewed pairReadings for Điền Trạch
      if (majors.length === 2) {
        const pair = matchDirectPairReading(dienTrach, 'Điền Trạch');
        if (pair) {
          const [, first, second, , section, reading] = pair;
          pushRule({
            ruleId: `TB-II.${section}-${kit.slugifyId(first)}-${kit.slugifyId(second)}-dien-trach`,
            system: 'tuvi-nam-phai',
            section: `II.${section}`,
            sourceId: `TB-II.${section}`,
            sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}: ${first} và ${second} đồng cung Điền Trạch`,
            palace: 'Điền Trạch',
            term: `${first} – ${second}`,
            conditionVi: `${first} và ${second} đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
            placementVi: kit.describePalacePlacement(dienTrach, [first, second]),
            flipConditionVi: kit.buildFlipCondition(
              `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại ${dienTrach.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`,
            ),
            meaningVi: `${reading} Đây là diễn ý theo tổ hợp tại cung Điền Trạch, không dự đoán sở hữu nhà đất.`,
            direction: DIEN_TRACH_PAIR_DIRECTION[`${first}|${second}`] ?? 'undetermined',
            status: 'matched',
            factIds: factIdsForStars(dtPf, [first, second]),
          });
        }
      }
    }

    // Expanded Điền Trạch rules (+8: 7.1, 7.3, 7.4, 7.5, 7.8, 7.11, 7.26, 7.29 + II.7.32; II.7.31 stays BLOCKED!)
    const expDt = extractExpandedDienTrachRules(dienTrach, dtPf, kit);
    const seenDtFactIds = new Set(facts.map((f) => f.factId));
    for (const f of expDt.extraFacts) {
      if (!seenDtFactIds.has(f.factId)) {
        seenDtFactIds.add(f.factId);
        facts.push(f);
      }
    }
    for (const sid of expDt.extraAllowedSourceIds) pushSource(sid);
    for (const r of expDt.rules) pushRule(r);

    // II.7.25 Hóa Kỵ Điền Trạch — POSITIVE polarity ("Nhà đất bền vững")
    const dtKy = findHoaKyHost(dienTrach);
    if (dtKy && !dienTrach.tuanTrung && !dienTrach.trietLo && !hasResident(dienTrach, 'Kình Dương')) {
      const kyLabel = formatHoaKySubject(dtKy);
      const dtKyBrVi = dtKy.brightness ? kit.formatBrightnessVi(dtKy.brightness) : undefined;
      const dtKyBrTag = dtKyBrVi ? ` (${dtKyBrVi})` : '';
      const isThaiAm = dtKy.name === 'Thái Âm';
      const isDimDtKy = dtKyBrVi === 'Hãm';
      const meaningVi = isThaiAm
        ? `${kyLabel}${dtKyBrTag} cư trực tiếp tại Điền Trạch (${dienTrach.branchVi}) và bản cung sạch Kình Dương, Tuần/Triệt nên thiên về xu hướng giữ chặt nhà đất, thận trọng giấy tờ pháp lý và ưu tiên bảo toàn sản nghiệp lâu dài${isDimDtKy ? ' dù nhịp tích lũy có thể chậm và đòi hỏi kiểm tra kỹ hồ sơ trước khi giao dịch' : ' thay vì xáo trộn hay phân tán chỗ ở'} — khác hẳn sắc thái hao hụt dòng tiền hay ma sát công việc khi Hóa Kỵ đóng ở Tài Bạch hoặc Quan Lộc. Đây là điểm tham khảo theo một biến hóa sao, không bảo đảm sở hữu tài sản.`
        : `${kyLabel}${dtKyBrTag} cư trực tiếp tại Điền Trạch (${dienTrach.branchVi}) và bản cung sạch Kình Dương, Tuần/Triệt nên thiên về xu hướng giữ nhà đất bền vững, ít muốn xáo trộn chỗ ở — khác hẳn chiều hao tán hay trắc trở khi Hóa Kỵ đóng ở Tài Bạch hoặc Quan Lộc. Đây là điểm tham khảo theo một biến hóa sao, không bảo đảm sở hữu tài sản.`;
      pushSource('TB-II.3.26');
      pushRule({
        ruleId: `TB-II.7.25-hoa-ky-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.7.25',
        sourceId: 'TB-II.7.25',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.25; đối chiếu mục 3.26',
        palace: 'Điền Trạch',
        term: kyLabel,
        conditionVi: `Hóa Kỵ cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}${dtKy.name !== 'Hóa Kỵ' ? ` (gắn với ${dtKy.name})` : ''}`,
        placementVi: kit.describePalacePlacement(dienTrach, ['Hóa Kỵ']),
        flipConditionVi:
          'Điều kiện làm đổi lời luận: nếu Điền Trạch gặp Tuần Trung, Triệt Lộ hay Kình Dương và các sát tinh đồng cung thì chiều bền vững này đổi hẳn; khác hẳn sắc thái của Hóa Kỵ ở Tài Bạch hay Quan Lộc; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
        meaningVi,
        direction: 'steady',
        status: 'matched',
        factIds: factIdsForStars(dtPf, dtKy.name !== 'Hóa Kỵ' ? [dtKy.name, 'Hóa Kỵ'] : ['Hóa Kỵ']),
      });
    }
  }

  // 5. Slice 5C: II.19.1 Verified high-priority Phú cục patterns on Tài Bạch & Điền Trạch (19.1.3, 19.1.4, 19.1.5)
  const seenWealthFactIds = new Set(facts.map((f) => f.factId));
  for (const [palace, pf] of [
    [taiBach, tbPf],
    [dienTrach, dtPf],
  ] as const) {
    if (!palace || !pf) continue;
    const expPc = extractExpandedWealthPhanCucRules(chart.palacesByBranch, palace, pf, kit);
    for (const f of expPc.extraFacts) {
      if (!seenWealthFactIds.has(f.factId)) {
        seenWealthFactIds.add(f.factId);
        facts.push(f);
      }
    }
    for (const sid of expPc.extraAllowedSourceIds) pushSource(sid);
    for (const r of expPc.rules) pushRule(r);
  }

  // Wave 3 clean Tài–Điền rules (+16 sections: II.7.14/16/17/18/20/28, II.12.16/17/20/21/42/44/48/51/55, II.20.3)
  const wave3Wealth = extractWave3TaiDienRules(
    {
      palacesByBranch: chart.palacesByBranch,
      taiBach,
      taiBachPf: tbPf,
      dienTrach,
      dienTrachPf: dtPf,
      menh: chart.palacesByBranch.find((p) => p.isMenh || p.palaceName === 'Mệnh'),
      than: chart.palacesByBranch.find((p) => p.isThan) ??
        (chart.thanBranch !== undefined ? chart.palacesByBranch.find((p) => p.branchIndex === chart.thanBranch) : undefined),
    },
    kit,
  );
  for (const f of wave3Wealth.extraFacts) {
    if (!seenWealthFactIds.has(f.factId)) {
      seenWealthFactIds.add(f.factId);
      facts.push(f);
    }
  }
  for (const sid of wave3Wealth.extraAllowedSourceIds) pushSource(sid);
  for (const r of wave3Wealth.rules) pushRule(r);

  if (rules.length === 0) {
    const abs = buildMultiPalaceAbstention([taiBach, dienTrach], 'Tài Bạch hoặc Điền Trạch', blockers, kit, chart.palacesByBranch);
    return {
      facts,
      focusPalaces,
      rules,
      blockers: abs.blockers,
      extraAllowedSourceIds,
      abstentionReasonVi: abs.abstentionReasonVi,
      tuviAnchorVi: 'cung Tài Bạch – Điền Trạch',
    };
  }

  return {
    facts,
    focusPalaces,
    rules,
    blockers,
    extraAllowedSourceIds,
    tuviAnchorVi: summarizeAnchor([taiBach, dienTrach], rules, 'cung Tài Bạch – Điền Trạch'),
  };
}

// ---------------------------------------------------------------------------
// 3. Theo năm (Đại hạn – Tiểu hạn, Phần III) — III.3.2.16–18 STRICTLY MISSING!
// ---------------------------------------------------------------------------

function describeAnnualFocusBlockers(
  palace: TopicPalaceInput,
  scopeSlug: string,
): EvidenceBlockedRule[] {
  const out: EvidenceBlockedRule[] = [];
  const residents: readonly TopicStarInput[] = [...palace.majorStars, ...palace.minorStars];
  const hasFocusStar = palace.majorStars.some((s) => s.name === 'Thiên Tướng' || s.name === 'Thất Sát');
  if (!hasFocusStar && !palace.voChinhDieu) return out;

  if (palace.voChinhDieu) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-VCD`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'vo_chinh_dieu',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ đối cung chỉ xét lực chiếu, không tính như sao cư trực tiếp.`,
      status: 'blocked',
    });
  }
  if (palace.tuanTrung) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-TUAN`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'tuan_trung',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Tuần Trung án ngữ nên không áp dụng nhánh sao nhập hạn thuần.`,
      status: 'blocked',
    });
  }
  if (palace.trietLo) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-TRIET`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'triet_lo',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Triệt Lộ án ngữ nên không áp dụng nhánh sao nhập hạn thuần.`,
      status: 'blocked',
    });
  }
  if (residents.some((s) => s.name === 'Kình Dương')) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-KINH`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'kinh_duong',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Kình Dương đồng cung nên không áp dụng nhánh sao nhập hạn đơn lẻ.`,
      status: 'blocked',
    });
  }
  if (residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-HOA-KY`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'hoa_ky',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Hóa Kỵ đồng cung nên không áp dụng nhánh sao nhập hạn đơn lẻ.`,
      status: 'blocked',
    });
  }
  if (
    residents.some((s) =>
      ['Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp'].includes(s.name),
    )
  ) {
    out.push({
      ruleId: `BLOCK-annual-${scopeSlug}-SAT-TINH`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'sat_tinh',
      reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có sát tinh đồng cung nên không áp dụng nhánh sao nhập hạn đơn lẻ.`,
      status: 'blocked',
    });
  }
  return out;
}

export function extractTheoNamEvidence(
  chart: TopicChartInput,
  kit: ExpandedTopicHelperKit,
): ExpandedTopicExtractionResult {
  const annual: TopicAnnualInput | undefined = chart.annual;
  const palaces = chart.palacesByBranch;
  const decade =
    annual && annual.activeDaiHanPalaceBranch != null
      ? palaces.find((p) => p.branchIndex === annual.activeDaiHanPalaceBranch)
      : undefined;
  const minor =
    annual && annual.tieuHanPalaceBranch != null
      ? palaces.find((p) => p.branchIndex === annual.tieuHanPalaceBranch)
      : undefined;

  if (chart.silo === 'bac-phai-phi-tinh') {
    const luuNienBp =
      annual && annual.luuNienPalaceBranch != null
        ? palaces.find((p) => p.branchIndex === annual.luuNienPalaceBranch)
        : undefined;
    const bpFacts: EvidenceFact[] = [];
    const bpFocus: string[] = [];
    if (decade) {
      bpFacts.push(...kit.collectPalaceFacts(decade).facts);
      bpFocus.push(decade.palaceName);
    }
    if (luuNienBp && (!decade || luuNienBp.branchIndex !== decade.branchIndex)) {
      bpFacts.push(...kit.collectPalaceFacts(luuNienBp).facts);
      bpFocus.push(luuNienBp.palaceName);
    }
    const anchorParts: string[] = [];
    if (decade) anchorParts.push(`Đại Vận ${decade.palaceName} (${decade.branchVi})`);
    if (luuNienBp) anchorParts.push(`Lưu Niên ${luuNienBp.palaceName} (${luuNienBp.branchVi})`);
    return {
      facts: bpFacts,
      focusPalaces: bpFocus,
      rules: [],
      blockers: [],
      extraAllowedSourceIds: [],
      tuviAnchorVi: anchorParts.length > 0 ? `trục ${anchorParts.join(' – ')}` : 'trục Đại Vận – Lưu Niên',
    };
  }

  if (!annual || !Number.isInteger(annual.targetYear) || !decade || !minor) {
    const abstentionReasonVi =
      'Chưa đủ dữ liệu Đại hạn và Tiểu hạn để phân tích vận trình năm trên lá số này.';
    return {
      facts: [],
      focusPalaces: [],
      rules: [],
      blockers: [
        {
          ruleId: 'ABSTAIN-THEO-NAM-MISSING-ANNUAL',
          system: 'tuvi-nam-phai',
          palace: 'Đại hạn – Tiểu hạn',
          blockerCode: 'missing_annual_summary',
          reasonVi: abstentionReasonVi,
          status: 'abstained',
        },
      ],
      extraAllowedSourceIds: [],
      abstentionReasonVi,
      tuviAnchorVi: 'trục Đại hạn và Tiểu hạn năm xem',
    };
  }

  const facts: EvidenceFact[] = [];
  const focusPalaces: string[] = [];
  const rules: EvidenceMatchedRule[] = [];
  const blockers: EvidenceBlockedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const pushSource = (sid: string) => {
    if (!extraAllowedSourceIds.includes(sid)) extraAllowedSourceIds.push(sid);
  };

  const luuNien =
    annual.luuNienPalaceBranch != null
      ? palaces.find((p) => p.branchIndex === annual.luuNienPalaceBranch)
      : undefined;
  const natalMenh = palaces.find((p) => p.isMenh && p.palaceName === 'Mệnh') ?? palaces.find((p) => p.palaceName === 'Mệnh');
  const natalQuan = palaces.find((p) => p.palaceName === 'Quan Lộc');
  const natalTai = palaces.find((p) => p.palaceName === 'Tài Bạch');

  const sameBranch = decade.branchIndex === minor.branchIndex;
  const luuNienTag = luuNien
    ? `; Lưu Niên ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''} nhập cung ${luuNien.palaceName} (${luuNien.branchVi})`
    : '';
  const scopeFactId = 'tuvi:annual:scope';
  facts.push({
    factId: scopeFactId,
    system: 'tuvi-nam-phai',
    kind: 'annual_scope',
    palace: minor.palaceName,
    branchVi: minor.branchVi,
    summaryVi: sameBranch
      ? `Năm ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}: Đại hạn và Tiểu hạn cùng nhập cung ${minor.palaceName} (${minor.branchVi})${luuNienTag}.`
      : `Năm ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}: Đại hạn nhập cung ${decade.palaceName} (${decade.branchVi}); Tiểu hạn nhập cung ${minor.palaceName} (${minor.branchVi})${luuNienTag}.`,
  });

  const decadePf = kit.collectPalaceFacts(decade);
  facts.push(...decadePf.facts);
  focusPalaces.push(decade.palaceName);

  const minorPf = sameBranch ? decadePf : kit.collectPalaceFacts(minor);
  if (!sameBranch) {
    facts.push(...minorPf.facts);
    focusPalaces.push(minor.palaceName);
  }

  const scopeFactIds: string[] = sameBranch
    ? [scopeFactId, minorPf.palaceFactId]
    : [scopeFactId, decadePf.palaceFactId, minorPf.palaceFactId];
  const pushScopeFactId = (fid: string) => {
    if (!scopeFactIds.includes(fid)) scopeFactIds.push(fid);
  };

  const ensureCompactScopePalaceFact = (target: TopicPalaceInput | undefined, idSuffix: string) => {
    if (!target) return;
    if (target.branchIndex === decade.branchIndex) {
      pushScopeFactId(decadePf.palaceFactId);
      return;
    }
    if (target.branchIndex === minor.branchIndex) {
      pushScopeFactId(minorPf.palaceFactId);
      return;
    }
    const existing = facts.find(
      (f) => f.palace === target.palaceName && f.branchVi === target.branchVi,
    );
    if (existing) {
      pushScopeFactId(existing.factId);
      return;
    }
    const fid = `tuvi:annual:${idSuffix}:${kit.slugifyId(target.palaceName)}`;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'annual_scope',
      palace: target.palaceName,
      branchVi: target.branchVi,
      summaryVi: `Cung ${target.palaceName} (${target.branchVi}) thuộc trục đối chiếu vận hạn năm ${annual.targetYear}.`,
    });
    pushScopeFactId(fid);
  };

  if (luuNien) {
    ensureCompactScopePalaceFact(luuNien, 'luu-nien');
  }

  const describeNatalInteractionVi = (target: TopicPalaceInput): string => {
    const coreTargets = [natalMenh, natalQuan, natalTai].filter((p): p is TopicPalaceInput => Boolean(p));
    for (const core of coreTargets) {
      if (target.branchIndex === core.branchIndex) {
        ensureCompactScopePalaceFact(core, 'natal-axis');
        return `nhập thẳng cung ${core.palaceName} (${core.branchVi}), kích hoạt trực diện trục Mệnh – Quan – Tài`;
      }
    }
    for (const core of coreTargets) {
      if ((target.branchIndex + 6) % 12 === core.branchIndex) {
        ensureCompactScopePalaceFact(core, 'natal-axis');
        return `xung chiếu trực tiếp cung ${core.palaceName} (${core.branchVi}), tạo lực kéo – đẩy rõ lên trục Mệnh – Quan – Tài`;
      }
    }
    if (natalMenh && (target.branchIndex - natalMenh.branchIndex + 12) % 4 === 0) {
      ensureCompactScopePalaceFact(natalMenh, 'natal-axis');
      return `hội tam hợp cùng trục Mệnh (${natalMenh.branchVi}) – Quan – Tài`;
    }
    const opp = palaces.find((p) => p.branchIndex === (target.branchIndex + 6) % 12);
    if (opp) {
      ensureCompactScopePalaceFact(opp, 'opp-axis');
      return `liên thông qua đối cung ${opp.palaceName} (${opp.branchVi}), điều tiết gián tiếp nguồn lực sang trục Mệnh – Quan – Tài`;
    }
    return 'điều tiết gián tiếp nguồn lực sang trục Mệnh – Quan – Tài';
  };

  // 1. annualScopeReading.ts parity (TB-III.1.1-1.2) — chart-specific Đại hạn × Tiểu hạn × Lưu Niên × Natal Mệnh/Quan/Tài reading
  const lnClauseVi = luuNien
    ? `, đồng thời Lưu Niên ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''} nhập cung ${luuNien.palaceName} (${luuNien.branchVi})`
    : '';
  const primaryInteractionVi = describeNatalInteractionVi(luuNien ?? minor);
  const decadeInteractionVi = describeNatalInteractionVi(decade);
  const scopeReading = sameBranch
    ? `Năm ${annual.targetYear}, Đại hạn và Tiểu hạn cùng hội tại cung ${minor.palaceName} (${minor.branchVi})${lnClauseVi}, ${decadeInteractionVi}.`
    : `Năm ${annual.targetYear}, Đại hạn đặt nền 10 năm tại cung ${decade.palaceName} (${decade.branchVi}), Tiểu hạn chuyển trọng điểm sang cung ${minor.palaceName} (${minor.branchVi})${lnClauseVi}; trục hạn ${primaryInteractionVi}.`;
  const scopeTermVi = sameBranch
    ? `Đại hạn & Tiểu hạn ${annual.targetYear} tại ${minor.palaceName} (${minor.branchVi})`
    : luuNien
      ? `Đại hạn ${decade.palaceName} (${decade.branchVi}) · Tiểu hạn ${minor.palaceName} (${minor.branchVi}) · Lưu Niên ${luuNien.palaceName} (${luuNien.branchVi})`
      : `Đại hạn ${decade.palaceName} (${decade.branchVi}) · Tiểu hạn ${minor.palaceName} (${minor.branchVi})`;
  rules.push({
    ruleId: sameBranch
      ? `TB-III.1.1-1.2-scope-same-${kit.slugifyId(minor.palaceName)}`
      : `TB-III.1.1-1.2-scope-${kit.slugifyId(decade.palaceName)}-${kit.slugifyId(minor.palaceName)}`,
    system: 'tuvi-nam-phai',
    section: 'III.1.1–1.2',
    sourceId: 'TB-III.1.1-1.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 1.1–1.2: xét hạn trong phạm vi cung nhập hạn',
    palace: sameBranch ? minor.palaceName : `${decade.palaceName} – ${minor.palaceName}`,
    term: scopeTermVi,
    conditionVi: sameBranch
      ? `Năm ${annual.targetYear}: Đại hạn và Tiểu hạn cùng nhập cung ${minor.palaceName} (${minor.branchVi})${luuNienTag}`
      : `Năm ${annual.targetYear}: Đại hạn nhập ${decade.palaceName} (${decade.branchVi}), Tiểu hạn nhập ${minor.palaceName} (${minor.branchVi})${luuNienTag}`,
    placementVi: sameBranch
      ? `Năm ${annual.targetYear}, Đại hạn và Tiểu hạn cùng nhập cung ${minor.palaceName} (${minor.branchVi})${luuNienTag}.`
      : `Năm ${annual.targetYear}, Đại hạn nhập cung ${decade.palaceName} (${decade.branchVi}); Tiểu hạn nhập cung ${minor.palaceName} (${minor.branchVi})${luuNienTag}.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: trục đối chiếu thay đổi theo năm xem hạn, bước chuyển đại hạn 10 năm và địa chi tiểu hạn từng năm; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
    meaningVi: scopeReading,
    direction: 'undetermined',
    status: 'matched',
    factIds: scopeFactIds,
  });

  // 2. annualFocusReadings.ts parity (III.3.2.11 Thiên Tướng & III.3.2.13 Thất Sát bright only)
  const targets: Array<{ scopeLabelVi: string; scopeSlug: string; palace: TopicPalaceInput; pf: PalaceFactsBundle }> =
    sameBranch
      ? [{ scopeLabelVi: `Đại hạn và Tiểu hạn năm ${annual.targetYear}`, scopeSlug: 'dai-tieu', palace: minor, pf: minorPf }]
      : [
          { scopeLabelVi: `Đại hạn (nền 10 năm đang xét năm ${annual.targetYear})`, scopeSlug: 'dai-han', palace: decade, pf: decadePf },
          { scopeLabelVi: `Tiểu hạn năm ${annual.targetYear}`, scopeSlug: 'tieu-han', palace: minor, pf: minorPf },
        ];

  const seenAnnualKeys = new Set<string>();
  const pushAnnualRule = (r: EvidenceMatchedRule) => {
    const k = `${r.placementVi.split(' — ')[0]}|${r.section}|${r.palace}`;
    if (seenAnnualKeys.has(k)) return;
    seenAnnualKeys.add(k);
    rules.push(r);
  };

  for (const { scopeLabelVi, scopeSlug, palace, pf } of targets) {
    // Dedicated Vô Chính Diệu evaluation for annual target palaces (Đại hạn / Tiểu hạn) — NEVER silently dropped!
    if (palace.voChinhDieu || getDirectMajorStars(palace).length === 0) {
      const vcd = evaluateVcdPalaceStructure(palace, palaces, kit.formatBrightnessVi);
      const pfFactIds = new Set(pf.facts.map((f) => f.factId));
      const vcdFactIds = [scopeFactId, pf.palaceFactId];
      const pSlug = kit.slugifyId(palace.palaceName);
      for (const b of palace.borrowedMajorStars) {
        const bFid = `tuvi:borrowed:${pSlug}:${kit.slugifyId(b.name)}`;
        if (pfFactIds.has(bFid) && !vcdFactIds.includes(bFid)) vcdFactIds.push(bFid);
      }
      if (palace.tuanTrung && pfFactIds.has(`tuvi:mark:${pSlug}:tuan-trung`)) {
        vcdFactIds.push(`tuvi:mark:${pSlug}:tuan-trung`);
      }
      if (palace.trietLo && pfFactIds.has(`tuvi:mark:${pSlug}:triet-lo`)) {
        vcdFactIds.push(`tuvi:mark:${pSlug}:triet-lo`);
      }
      pushSource('TB-III.2.1');
      pushAnnualRule({
        ruleId: `TB-III.2.1-${scopeSlug}-vcd-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'III.2.1',
        sourceId: 'TB-III.2.1',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 2.1: nguyên tắc xét cung Vô Chính Diệu khi nhập hạn',
        palace: palace.palaceName,
        term: vcd.isShielded ? 'Vô Chính Diệu nhập hạn (đắc Tuần/Triệt/Không)' : 'Vô Chính Diệu nhập hạn',
        conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) thuộc thế Vô Chính Diệu`,
        placementVi: `${scopeLabelVi} — ${vcd.structuralSummaryVi}`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: khi hạn nhập cung Vô Chính Diệu, cần xét đồng thời sao xung chiếu từ đối cung (không tính như sao cư trực tiếp), thế Tuần/Triệt/Tam Không che chắn và độ sáng của hai cung tam hợp.',
        practicalCueVi: vcd.isShielded
          ? `Trong phạm vi cung ${palace.palaceName} Vô Chính Diệu có lực che chắn, ưu tiên giữ nhịp chủ động, tận dụng cố vấn và kiểm soát bước chuyển từng chặng.`
          : `Trong phạm vi cung ${palace.palaceName} Vô Chính Diệu không có Tuần/Triệt che chắn, cần đặc biệt giữ kỷ luật dự phòng và chọn kỹ môi trường, đối tác hỗ trợ.`,
        meaningVi: `${vcd.structuralSummaryVi} ${vcd.isShielded ? 'Khi nhập hạn vào cung trống có lực án ngữ, biến động dễ được tiết chế nếu đi đúng nhịp chuẩn bị.' : 'Khi nhập hạn vào cung trống không có lực án ngữ, vận trình nhạy với hoàn cảnh bên ngoài và thế tam hợp nên cần giữ biên độ an toàn.'}`,
        direction: 'undetermined',
        status: 'matched',
        factIds: vcdFactIds,
      });
    }

    if (!isClearOfAnnualSat(palace)) {
      blockers.push(...describeAnnualFocusBlockers(palace, scopeSlug));
      continue;
    }

    if (palace.voChinhDieu) {
      blockers.push(...describeAnnualFocusBlockers(palace, scopeSlug));
    } else {
      const tpClear = isTamPhuongClearOfSatAndKhong(palace, palaces);
      const tt = getDirectMajorStars(palace).find((s) => s.name === 'Thiên Tướng');
      if (tt) {
        if (hasResident(palace, 'Thiên Khôi') && hasResident(palace, 'Thiên Hình')) {
          blockers.push({
            ruleId: `BLOCK-annual-${scopeSlug}-KHOI-HINH`,
            system: 'tuvi-nam-phai',
            palace: palace.palaceName,
            blockerCode: 'khoi_hinh',
            reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Thiên Khôi và Thiên Hình đồng cung nên không áp dụng nhánh Thiên Tướng thuận đơn lẻ.`,
            status: 'blocked',
          });
        } else {
          const brRaw = tt.brightness ?? '';
          const brVi = kit.formatBrightnessVi(tt.brightness);
          if (BRIGHT_RAW.has(brRaw)) {
            pushSource('TB-III.2.1');
            pushSource('TB-III.3.1');
            pushSource('TB-II.3.11');
            pushAnnualRule({
              ruleId: `TB-III.3.2.11-${scopeSlug}-thien-tuong-sang-${kit.slugifyId(palace.branchVi)}`,
              system: 'tuvi-nam-phai',
              section: 'III.3.2.11',
              sourceId: 'TB-III.3.2.11',
              sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.11',
              palace: palace.palaceName,
              term: 'Thiên Tướng',
              conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ ${brVi ?? brRaw}`,
              placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, ['Thiên Tướng'])}`,
              flipConditionVi:
                'Điều kiện làm đổi lời luận: nếu cung nhập hạn gặp Tuần, Triệt (cũng làm đổi nhịp nửa đầu/nửa sau), Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ hoặc bộ Thiên Khôi – Thiên Hình đồng cung thì cách đọc này đổi hẳn; vị trí Hãm tại Mão/Dậu đổi sắc thái; không áp dụng khi sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái.',
              meaningVi: tpClear
                ? 'Thiên Tướng (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: thế sao thuận nhịp cho việc mưu sự trong phạm vi cung nhập hạn, tác động rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả hay tài lộc.'
                : 'Thiên Tướng (Nam Đẩu tinh) ở vị trí sáng tại bản cung nhập hạn (cần lưu ý tam phương vẫn có sát tinh hoặc Tuần/Triệt hội chiếu nên độ thuần giảm bớt): thế sao vẫn hỗ trợ mưu sự có trật tự trong phạm vi cung nhập hạn, tác động rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả hay tài lộc.',
              direction: 'steady',
              status: 'matched',
              factIds: factIdsForStars(pf, ['Thiên Tướng'], [scopeFactId]),
            });
          } else if (DIM_RAW.has(brRaw) && ['Mão', 'Dậu'].includes(palace.branchVi)) {
            pushSource('TB-III.2.1');
            pushSource('TB-III.3.1');
            pushSource('TB-II.3.11');
            pushAnnualRule({
              ruleId: `TB-III.3.2.11-${scopeSlug}-thien-tuong-ham-${kit.slugifyId(palace.branchVi)}`,
              system: 'tuvi-nam-phai',
              section: 'III.3.2.11',
              sourceId: 'TB-III.3.2.11',
              sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ Hãm tại phần II mục 3.11',
              palace: palace.palaceName,
              term: 'Thiên Tướng',
              conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ Hãm`,
              placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, ['Thiên Tướng'])}`,
              flipConditionVi:
                'Điều kiện làm đổi lời luận: nếu Thiên Tướng Hãm nhập hạn gặp thêm sát tinh (Kình/Đà/Hỏa/Linh/Không/Kiếp), Hóa Kỵ, Tuần/Triệt hoặc bộ Thiên Khôi – Thiên Hình thì mức trở ngại đổi hẳn; khác với vị trí Miếu/Vượng/Đắc; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
              meaningVi:
                'Thiên Tướng ở vị trí Hãm khi nhập hạn nhưng bản cung không trực tiếp gặp sát tinh, Tuần/Triệt hay Khôi–Hình đồng cung: thế sao ở mức không đáng lo ngại khi giữ nhịp thận trọng trong phạm vi cung nhập hạn (Nam Đẩu tinh thường rõ hơn về nửa sau giai đoạn). Đây là diễn ý có điều kiện, không dự báo biến cố.',
              direction: 'undetermined',
              status: 'matched',
              factIds: factIdsForStars(pf, ['Thiên Tướng'], [scopeFactId]),
            });
          }
        }
      }

      const ts = getDirectMajorStars(palace).find((s) => s.name === 'Thất Sát');
      if (ts) {
        const brRaw = ts.brightness ?? '';
        if (DIM_RAW.has(brRaw)) {
          blockers.push({
            ruleId: `BLOCK-annual-${scopeSlug}-THAT-SAT-HAM`,
            system: 'tuvi-nam-phai',
            palace: palace.palaceName,
            blockerCode: 'that_sat_ham_blocked',
            reasonVi: `Thất Sát ở vị trí Hãm tại cung nhập hạn ${palace.palaceName} (${palace.branchVi}) cần luận tổng hợp theo bối cảnh toàn cục thay vì tách đơn lẻ.`,
            status: 'blocked',
          });
        } else if (
          hasResident(palace, 'Đại Hao') ||
          hasResident(palace, 'Tiểu Hao') ||
          hasResident(palace, 'Thiên Hình')
        ) {
          blockers.push({
            ruleId: `BLOCK-annual-${scopeSlug}-HAO-OR-HINH`,
            system: 'tuvi-nam-phai',
            palace: palace.palaceName,
            blockerCode: 'song_hao_or_thien_hinh',
            reasonVi: `Cung nhập hạn ${palace.palaceName} (${palace.branchVi}) có Đại Hao, Tiểu Hao hoặc Thiên Hình đồng cung nên không áp dụng nhánh Thất Sát thuần.`,
            status: 'blocked',
          });
        } else if (BRIGHT_RAW.has(brRaw)) {
          const brVi = kit.formatBrightnessVi(ts.brightness);
          const danThanNote = ['Dần', 'Thân'].includes(palace.branchVi)
            ? ` Tại vị trí chi ${palace.branchVi}, tiến độ xử lý việc trọng tâm có phần nhanh và quyết liệt hơn.`
            : '';
          pushSource('TB-III.2.1');
          pushSource('TB-III.3.1');
          pushSource('TB-II.3.13');
          pushAnnualRule({
            ruleId: `TB-III.3.2.13-${scopeSlug}-that-sat-sang-${kit.slugifyId(palace.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: 'III.3.2.13',
            sourceId: 'TB-III.3.2.13',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.13, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.13',
            palace: palace.palaceName,
            term: 'Thất Sát',
            conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thất Sát độ ${brVi ?? brRaw}`,
            placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, ['Thất Sát'])}`,
            flipConditionVi:
              'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thất Sát ở vị trí sáng (Miếu/Vượng/Đắc); vị trí Hãm (Mão/Dậu/Thìn/Tuất) được tách riêng; đồng thời đổi chiều nếu cung nhập hạn có Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ, Đại/Tiểu Hao, Thiên Hình hoặc Tuần/Triệt; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
            meaningVi: tpClear
              ? `Thất Sát (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh, Song Hao, Thiên Hình và Tuần/Triệt: thế sao thuận cho việc giữ hòa khí và xử lý việc trọng tâm trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn.${danThanNote} Đây là diễn ý tham khảo, không bảo đảm diễn biến xảy ra.`
              : `Thất Sát (Nam Đẩu tinh) ở vị trí sáng tại bản cung nhập hạn (lưu ý tam phương vẫn có sát tinh hoặc Tuần/Triệt hội chiếu nên cần giữ chừng mực): thế sao hỗ trợ quyết đoán xử lý việc trọng tâm trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn.${danThanNote} Đây là diễn ý tham khảo, không bảo đảm diễn biến xảy ra.`,
            direction: 'steady',
            status: 'matched',
            factIds: factIdsForStars(pf, ['Thất Sát'], [scopeFactId]),
          });
        }
      }
    }

    // Expanded 22 Part III rules (major stars strictly non-VCD; minor stars allowed on clean VCD; zero III.3.2.16–18!)
    const expAnnual = extractExpandedAnnualRulesForTarget(
      palace,
      palaces,
      pf,
      scopeLabelVi,
      scopeSlug,
      scopeFactId,
      kit,
    );
    const existingFactIds = new Set(facts.map((f) => f.factId));
    for (const f of expAnnual.extraFacts) {
      if (!existingFactIds.has(f.factId)) {
        existingFactIds.add(f.factId);
        facts.push(f);
      }
    }
    for (const sid of expAnnual.extraAllowedSourceIds) pushSource(sid);
    for (const r of expAnnual.rules) pushAnnualRule(r);
  }

  // 3. Slice 5C: Part III.4 — 5 verified clean dynamic annual star (Sao lưu động) rules on palace.luuDongTinh
  const expLuu = extractExpandedAnnualLuuDongRules(palaces, annual, scopeFactId, kit);
  const seenAnnualFactIds = new Set(facts.map((f) => f.factId));
  for (const f of expLuu.extraFacts) {
    if (!seenAnnualFactIds.has(f.factId)) {
      seenAnnualFactIds.add(f.factId);
      facts.push(f);
    }
  }
  for (const sid of expLuu.extraAllowedSourceIds) pushSource(sid);
  for (const r of expLuu.rules) pushAnnualRule(r);

  // 4. Wave 3 clean Part III rules (+2 sections: III.2.2 Tiểu–Lưu Nguyệt layering, III.3.2.39 Tướng Quân)
  const wave3Annual = extractWave3AnnualRules(
    {
      annual,
      scopeFactId,
      minorPalace: minor,
      minorPf,
      targets,
    },
    kit,
  );
  for (const f of wave3Annual.extraFacts) {
    if (!seenAnnualFactIds.has(f.factId)) {
      seenAnnualFactIds.add(f.factId);
      facts.push(f);
    }
  }
  for (const sid of wave3Annual.extraAllowedSourceIds) pushSource(sid);
  for (const r of wave3Annual.rules) pushAnnualRule(r);

  const tuviAnchorVi = sameBranch
    ? `Đại hạn và Tiểu hạn năm ${annual.targetYear} cùng tại cung ${minor.palaceName} (${minor.branchVi})`
    : `Đại hạn tại cung ${decade.palaceName} (${decade.branchVi}) và Tiểu hạn năm ${annual.targetYear} tại cung ${minor.palaceName} (${minor.branchVi})`;

  return {
    facts,
    focusPalaces,
    rules,
    blockers,
    extraAllowedSourceIds,
    tuviAnchorVi,
  };
}
