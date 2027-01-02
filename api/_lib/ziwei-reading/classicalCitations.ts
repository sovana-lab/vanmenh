import {
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
  type ZiweiMultiLayerSihuaIR,
  type ZiweiPalaceIR,
  type ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import type { SolverReportIR } from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import { resolveEffectiveBaziDungThan } from '../../../shared/engine/helpers/baziPolicyGuard.js';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  isRuleConsistentWithBaziStrength,
  rankStructuralHierarchy,
  type BaziStrengthAssessment,
  type StructuralHierarchySummary,
} from '../expertScoring.js';
import type { ExpertCitation } from '../expertTypes.js';

export function cleanClassicalSource(raw: string): string {
  return raw
    .replace(/\s*·\s*zh_[^\s)]+/gi, '')
    .replace(/\s*\(\s*zh_[^)]*\)/gi, '')
    .replace(/(諸星問答論)\s*\([^)]+\)/g, '$1')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function capCitationText(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 3).trimEnd()}...` : text;
}

export interface TechnicalSynthesisNote {
  ruleId: string;
  labelVi: 'Tổng hợp kỹ thuật';
  sourceVi: string;
  noteVi: string;
  domain: string;
}

export interface VerifiedClassicalCitation extends ExpertCitation {
  ruleId?: string;
  classicalStatus: 'verified';
}

export function isVerifiedClassicalRule(
  rule: VanmenhRuleIR & { classicalQuoteVi?: string },
): boolean {
  if (rule.classicalStatus !== 'verified') return false;
  const hasHanzi = typeof rule.hanziOriginal === 'string' && rule.hanziOriginal.trim().length > 0;
  const hasClassicalQuoteVi =
    typeof rule.classicalQuoteVi === 'string' && rule.classicalQuoteVi.trim().length > 0;
  return hasHanzi || hasClassicalQuoteVi;
}

export function isEditorialSynthesisRule(rule: VanmenhRuleIR): boolean {
  return rule.classicalStatus === 'editorial_synthesis';
}

export const ORGAN_DISEASE_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đường huyết|dạ dày|tiêu hóa|thận thủy|gan thận|gan mật|phổi|phòng bệnh sớm|ung thư|đột quỵ|tai biến|tiểu đường|viêm loét|xương khớp|hô hấp|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị/i;

export const II11_CITATION_RE = /(?:II\.11|\b11\.[12](?:\.\d+)?\b)/i;

export function isFilteredZiweiTatAchNode(
  node: {
    domain?: string | null | undefined;
    silo?: string | null | undefined;
    classicalSource?: string | null | undefined;
    claimVi?: string | null | undefined;
    hanziOriginal?: string | null | undefined;
    actionableAdviceVi?: string | null | undefined;
  },
  rule: VanmenhRuleIR,
): boolean {
  const dom = String(node.domain || rule.domain || '');
  const silo = String(node.silo || rule.silo || '');
  if (dom === 'tat_ach' && silo !== 'bazi') return true;
  const src = String(node.classicalSource || rule.classicalSource || '');
  const claim = String(node.claimVi || rule.claimVi || '');
  const hanzi = String(node.hanziOriginal || rule.hanziOriginal || '');
  const advice = String(node.actionableAdviceVi || rule.actionableAdviceVi || '');
  return (
    II11_CITATION_RE.test(src) ||
    II11_CITATION_RE.test(claim) ||
    II11_CITATION_RE.test(hanzi) ||
    ORGAN_DISEASE_CLAIM_RE.test(advice) ||
    ORGAN_DISEASE_CLAIM_RE.test(claim)
  );
}

export interface EffectiveBaziAssessment extends BaziStrengthAssessment {
  isTrueTongCach: boolean;
  wasDowngradedFromFalseTong: boolean;
  wasHyThanReconciled: boolean;
  downgradeCaveatVi: string | null;
}

export function resolveEffectiveBaziAssessment(bazi: BaziChartIR): EffectiveBaziAssessment {
  const rawEval = assessBaziStrengthConsistency(bazi);
  const effective = resolveEffectiveBaziDungThan({
    dayMasterStemVi: bazi.dayMasterStemVi,
    dayMasterElement: bazi.dayMasterElementVi,
    strengthClass: bazi.strengthClass,
    yearPillar: bazi.yearPillar,
    monthPillar: bazi.monthPillar,
    dayPillar: bazi.dayPillar,
    hourPillar: bazi.hourPillar,
    phuUcDungThan: bazi.phuUcDungThan,
    dungThanSynthesis: bazi.dungThanSynthesis,
    strengthBreakdown: bazi.strengthBreakdown as unknown as Record<string, unknown>,
  });
  return {
    ...rawEval,
    priorityMode: effective.priorityMode ?? rawEval.priorityMode,
    specialPattern: effective.specialPattern,
    specialPatternLabelVi: effective.specialPatternLabelVi,
    dungThanElementVi: effective.dungThanElementVi ?? rawEval.dungThanElementVi,
    hyThanElementVi: effective.hyThanElementVi ?? rawEval.hyThanElementVi,
    kyThanElementsVi: [...effective.kyThanElementsVi],
    benhDuocSummaryVi: effective.benhDuocSummaryVi || rawEval.benhDuocSummaryVi,
    isTrueTongCach: effective.isTrueTongCach,
    wasDowngradedFromFalseTong: effective.wasDowngradedFromFalseTong,
    wasHyThanReconciled: effective.wasHyThanReconciled,
    downgradeCaveatVi: effective.downgradeCaveatVi,
  };
}

export function isRuleConsistentWithEffectiveBazi(
  rule: { id?: string; silo?: string; claimVi?: string; when?: unknown },
  baziEval: EffectiveBaziAssessment,
): boolean {
  if (!isRuleConsistentWithBaziStrength(rule, baziEval.effectiveStrengthClass)) {
    return false;
  }
  if (baziEval.isTrueTongCach && rule.silo === 'bazi') {
    const claim = rule.claimVi ?? '';
    const explicitlyAddressesTong = /Tòng/i.test(claim) || /TONG/i.test(rule.id ?? '');
    if (!explicitlyAddressesTong) {
      const whenJson = JSON.stringify(rule.when ?? '');
      if (
        whenJson.includes('THAN_NHUOC') ||
        /Thân\s+Nhược|phò\s+Nhật\s+Chủ|Ấn.*Tỷ\s+trợ\s+thân/i.test(claim)
      ) {
        return false;
      }
    }
  }
  return true;
}

export function buildBaziThreePillarBoundaryNoteVi(params: {
  yearPillarLabel: string;
  monthPillarLabel: string;
  dayPillarLabel: string;
  isSolarTermDayAmbiguity?: boolean;
  solarTermNameVi?: string;
}): string {
  const { yearPillarLabel, monthPillarLabel, dayPillarLabel, isSolarTermDayAmbiguity, solarTermNameVi } = params;
  const pillarsChain = `${yearPillarLabel} · ${monthPillarLabel} · ${dayPillarLabel}`;
  if (isSolarTermDayAmbiguity) {
    const termTag = solarTermNameVi ? `${solarTermNameVi} / Lập Xuân` : 'Tiết Khí / Lập Xuân';
    return `Ba trụ Năm – Tháng – Ngày (${pillarsChain}) đang tạm tính tại 12:00: ngày sinh chạm hoặc cách mốc giao tiết ${termTag} trong vòng 24 giờ nên Trụ Năm/Trụ Tháng phụ thuộc giờ sinh thực tế, còn Trụ Ngày chuyển từ 23:00 (Giờ Tý muộn).`;
  }
  return `Ba trụ Năm – Tháng – Ngày (${pillarsChain}) tạm tính tại 12:00 ổn định trong khung 00:00–22:59, riêng khung 23:00–23:59 (Giờ Tý muộn) sẽ chuyển Trụ Ngày sang ngày kế tiếp.`;
}

const PHI_TINH_FORBIDDEN_CROSS_RE =
  /Tuần|Triệt|Không\s+Vong|Miếu|Vượng|Đắc\b|Bình\b|Hãm|Thái\s+Tuế|Tràng\s+Sinh|Bác\s+Sỹ|Cô\s+Thần|Quả\s+Tú|Lộc\s+Tồn|Thiên\s+Mã|Kình\s+Dương|Đà\s+La|Hỏa\s+Tinh|Linh\s+Tinh|Địa\s+Không|Địa\s+Kiếp|Thiên\s+Khôi|Thiên\s+Việt|Hồng\s+Loan|Đào\s+Hoa|Thiên\s+Hình|star_brightness_in|tuanTrung|trietLo/i;

export function isPhiTinhForbiddenCross(
  node: {
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
    matchedFacts?: readonly string[] | undefined;
  },
  activeSilo: string | undefined,
  rule?: VanmenhRuleIR,
): boolean {
  if (activeSilo !== 'bac-phai-phi-tinh' || node.silo !== 'cross') return false;
  const factsStr = (node.matchedFacts ?? []).join(' ');
  const whenStr = rule?.when ? JSON.stringify(rule.when) : '';
  const combined = `${node.claimVi ?? ''} ${node.classicalSource ?? ''} ${factsStr} ${whenStr}`;
  return PHI_TINH_FORBIDDEN_CROSS_RE.test(combined);
}

export function isZhongzhouTamHopRule(rule: VanmenhRuleIR & { subTradition?: string }): boolean {
  return rule.id.startsWith('VM-ZZ60-') || rule.subTradition === 'zhongzhou-tam-hop';
}

export function isSiloAllowedForNode(
  node: {
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
    matchedFacts?: readonly string[] | undefined;
  },
  activeSilo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined,
  rule?: VanmenhRuleIR,
): boolean {
  if (!activeSilo) return true;
  return (
    node.silo === activeSilo ||
    node.silo === 'bazi' ||
    (node.silo === 'cross' && !isPhiTinhForbiddenCross(node, activeSilo, rule))
  );
}

export function collectTechnicalSynthesisNotes(params: {
  domains: readonly string[];
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  bazi?: BaziChartIR | undefined;
  maxCount?: number | undefined;
}): TechnicalSynthesisNote[] {
  const maxCount = params.maxCount ?? 4;
  const domainSet = new Set(params.domains);
  const baziEval = params.bazi ? resolveEffectiveBaziAssessment(params.bazi) : null;
  const out: TechnicalSynthesisNote[] = [];
  const seen = new Set<string>();

  const candidates = params.solverReport.nodes
    .filter((node) => {
      const rule = params.kbRuleMap.get(node.nodeId);
      if (!rule || !isEditorialSynthesisRule(rule)) return false;
      if (!isSiloAllowedForNode(node, params.activeSilo, rule)) return false;
      const dom = String(node.domain || rule.domain || '');
      if (!domainSet.has(dom)) return false;
      if (isFilteredZiweiTatAchNode(node, rule)) return false;
      if (baziEval && !isRuleConsistentWithEffectiveBazi(rule, baziEval)) {
        return false;
      }
      const rawNote = node.claimVi || rule.claimVi;
      if (ORGAN_DISEASE_CLAIM_RE.test(rawNote)) return false;
      return true;
    })
    .sort((a, b) => {
      const ra = params.kbRuleMap.get(a.nodeId);
      const rb = params.kbRuleMap.get(b.nodeId);
      const za = params.activeSilo === 'nam-phai' && ra && isZhongzhouTamHopRule(ra) ? 0 : 1;
      const zb = params.activeSilo === 'nam-phai' && rb && isZhongzhouTamHopRule(rb) ? 0 : 1;
      return za - zb;
    });

  for (const node of candidates) {
    if (out.length >= maxCount) break;
    const rule = params.kbRuleMap.get(node.nodeId)!;
    const dom = String(node.domain || rule.domain || '');
    const rawNote = node.claimVi || rule.claimVi;
    const noteVi = capCitationText(rawNote, 90);
    if (!noteVi || seen.has(noteVi)) continue;
    seen.add(noteVi);
    out.push({
      ruleId: rule.id,
      labelVi: 'Tổng hợp kỹ thuật',
      sourceVi: isZhongzhouTamHopRule(rule)
        ? 'Trung Châu Phái · Vương Đình Chi (60 Tinh Hệ — Tổng hợp kỹ thuật)'
        : 'Tổng hợp kỹ thuật Vận Mệnh (không phải trích dẫn cổ thư)',
      noteVi,
      domain: dom,
    });
  }

  return out;
}

export function collectClassicalCitations(params: {
  domains: readonly string[];
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  patterns: readonly ZiweiStructuredPatternIR[];
  palaceNames: readonly string[];
  fallbackAxioms: readonly ExpertCitation[];
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  bazi?: BaziChartIR | undefined;
  maxCount?: number | undefined;
}): ExpertCitation[] {
  const maxCount = params.maxCount ?? 2;
  const maxPatterns = maxCount >= 2 ? 1 : maxCount;
  const domainSet = new Set(params.domains);
  const palaceSet = new Set(params.palaceNames);
  const baziEval = params.bazi ? resolveEffectiveBaziAssessment(params.bazi) : null;
  const out: ExpertCitation[] = [];
  const seenQuotes = new Set<string>();

  const isHealthOnly = params.domains.length === 1 && params.domains[0] === 'tat_ach';

  let patternCount = 0;
  if (!isHealthOnly) {
    for (const pat of params.patterns) {
      if (out.length >= maxCount || patternCount >= maxPatterns) break;
      if (pat.palaces.some((p) => palaceSet.has(p))) {
        const desc = capCitationText(pat.descriptionVi, 34);
        const q = `${pat.nameVi}: ${desc}`;
        if (!seenQuotes.has(q)) {
          seenQuotes.add(q);
          patternCount += 1;
          out.push({
            kind: 'pattern',
            sourceVi: cleanClassicalSource(pat.classicalSource) || pat.classicalSource,
            quoteVi: q,
            ...(pat.hanziOriginal ? { hanziOriginal: pat.hanziOriginal } : {}),
          });
        }
      }
    }
  }

  const siloRank = (node: SolverReportIR['nodes'][number]): number => {
    if (isHealthOnly && node.silo === 'bazi') return 0;
    if (params.activeSilo && node.silo === params.activeSilo) {
      if (params.activeSilo === 'toan-thu' && node.nodeId.startsWith('VM-TT-')) return 0;
      if (params.activeSilo === 'nam-phai' && node.nodeId.startsWith('VM-CT-')) return 0;
      if (params.activeSilo === 'nam-phai' && node.nodeId.startsWith('VM-ZZ60-')) return 1;
      return 2;
    }
    if (node.silo === 'cross') return 3;
    if (node.silo === 'bazi') return 4;
    return 5;
  };
  const eligibleNodes = params.solverReport.nodes
    .filter((node) => {
      const rule = params.kbRuleMap.get(node.nodeId);
      if (!rule) return false;
      if (!isSiloAllowedForNode(node, params.activeSilo, rule)) return false;
      // Strict citation separation: verified classical rules with hanziOriginal/classicalQuoteVi,
      // plus the 60 Trung Châu Tinh Hệ rules (VM-ZZ60-*) surfaced under nam-phai.
      const isZhongzhouUnderNamPhai =
        params.activeSilo === 'nam-phai' &&
        rule.silo === 'nam-phai' &&
        isZhongzhouTamHopRule(rule);
      if (!isVerifiedClassicalRule(rule) && !isZhongzhouUnderNamPhai) return false;
      if (baziEval && !isRuleConsistentWithEffectiveBazi(rule, baziEval)) {
        return false;
      }
      const dom = String(node.domain || (rule as unknown as Record<string, unknown>).domain || '');
      if (!domainSet.has(dom)) return false;
      if (isFilteredZiweiTatAchNode(node, rule)) return false;
      const rawQuote = node.claimVi || rule.claimVi || '';
      if (ORGAN_DISEASE_CLAIM_RE.test(rawQuote)) return false;
      return true;
    })
    .sort((a, b) => siloRank(a) - siloRank(b));

  for (const node of eligibleNodes) {
    if (out.length >= maxCount) break;
    const rule = params.kbRuleMap.get(node.nodeId);
    if (!rule) continue;
    const rawQuote = node.claimVi || rule.claimVi;
    const quoteVi = capCitationText(rawQuote, 64);
    if (!quoteVi || seenQuotes.has(quoteVi)) continue;
    seenQuotes.add(quoteVi);
    const rarityRaw = rule.rarityPct;
    const hanziRaw = rule.hanziOriginal;
    const cleanSource = cleanClassicalSource(rule.classicalSource || 'Tử Vi Đẩu Số Toàn Thư');
    out.push({
      kind: 'kb_rule',
      sourceVi: cleanSource || 'Tử Vi Đẩu Số Toàn Thư',
      quoteVi,
      ...(typeof hanziRaw === 'string' && hanziRaw.trim() ? { hanziOriginal: hanziRaw.trim() } : {}),
      ...(typeof rarityRaw === 'number' && Number.isFinite(rarityRaw) ? { rarityPct: rarityRaw } : {}),
    });
  }

  for (const ax of params.fallbackAxioms) {
    if (out.length >= maxCount) break;
    const quoteVi = capCitationText(ax.quoteVi, 54);
    if (!seenQuotes.has(quoteVi)) {
      seenQuotes.add(quoteVi);
      out.push({
        ...ax,
        sourceVi: cleanClassicalSource(ax.sourceVi) || ax.sourceVi,
        quoteVi,
      });
    }
  }

  return out;
}

export interface CombinatorialSynthesisBrief {
  hierarchy: StructuralHierarchySummary;
  baziAssessment: BaziStrengthAssessment;
  verifiedRuleCitations: Array<{
    ruleId: string;
    sourceVi: string;
    quoteVi: string;
    hanziOriginal: string;
    classicalStatus: 'verified';
  }>;
  technicalSynthesisNotes: TechnicalSynthesisNote[];
}

export function buildCombinatorialSynthesisBrief(params: {
  chart: ChartIR;
  activeSheet: ZiweiChartIR;
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  domains: readonly string[];
  focusPalace?: ZiweiPalaceIR;
  multiSihua?: ZiweiMultiLayerSihuaIR | undefined;
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  maxCitations?: number | undefined;
}): CombinatorialSynthesisBrief {
  const scores = computeExpertPalaceScores(params.activeSheet, {
    multiSihua: params.multiSihua,
  });
  const patterns = detectStructuredPatterns(params.activeSheet);
  const hierarchy = rankStructuralHierarchy(
    params.activeSheet,
    scores,
    patterns,
    params.focusPalace,
    params.multiSihua,
  );
  const baziAssessment = resolveEffectiveBaziAssessment(params.chart.bazi);
  const domainSet = new Set(params.domains);

  const verifiedRuleCitations: CombinatorialSynthesisBrief['verifiedRuleCitations'] = [];
  const seenIds = new Set<string>();
  const maxCitations = params.maxCitations ?? 6;

  for (const node of params.solverReport.nodes) {
    if (verifiedRuleCitations.length >= maxCitations) break;
    const rule = params.kbRuleMap.get(node.nodeId);
    if (!rule || seenIds.has(rule.id)) continue;
    if (!isSiloAllowedForNode(node, params.activeSilo, rule)) continue;
    if (!isVerifiedClassicalRule(rule)) continue;
    if (!isRuleConsistentWithEffectiveBazi(rule, baziAssessment)) continue;
    const dom = String(node.domain || rule.domain || '');
    if (domainSet.size > 0 && !domainSet.has(dom)) continue;
    if (isFilteredZiweiTatAchNode(node, rule)) continue;
    const quoteVi = node.claimVi || rule.claimVi;
    if (ORGAN_DISEASE_CLAIM_RE.test(quoteVi)) continue;
    seenIds.add(rule.id);
    verifiedRuleCitations.push({
      ruleId: rule.id,
      sourceVi: cleanClassicalSource(rule.classicalSource || 'Tử Vi Đẩu Số Toàn Thư'),
      quoteVi,
      hanziOriginal: (rule.hanziOriginal ?? '').trim(),
      classicalStatus: 'verified',
    });
  }

  const technicalSynthesisNotes = collectTechnicalSynthesisNotes({
    domains: params.domains,
    solverReport: params.solverReport,
    kbRuleMap: params.kbRuleMap,
    activeSilo: params.activeSilo,
    bazi: params.chart.bazi,
    maxCount: 4,
  });

  return {
    hierarchy,
    baziAssessment,
    verifiedRuleCitations,
    technicalSynthesisNotes,
  };
}

const PALACE_PLAIN_LABEL: Record<string, string> = {
  Mệnh: 'bản thân và định hướng sống',
  'Phụ Mẫu': 'gia đình gốc và cấp trên',
  'Phúc Đức': 'đời sống tinh thần và gia đạo',
  'Điền Trạch': 'nhà cửa và tài sản tích lũy',
  'Quan Lộc': 'công việc và vị thế nghề nghiệp',
  'Nô Bộc': 'bạn bè, đồng nghiệp và đối tác',
  'Thiên Di': 'môi trường bên ngoài và cơ hội đi xa',
  'Tật Ách': 'sức khỏe và nhịp sinh hoạt',
  'Tài Bạch': 'dòng tiền và thu nhập',
  'Tử Tức': 'con cái và dự án tâm huyết',
  'Phu Thê': 'hôn nhân và người bạn đời',
  'Huynh Đệ': 'anh em và cộng sự thân cận',
};
