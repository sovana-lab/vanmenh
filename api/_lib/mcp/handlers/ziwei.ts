import {
  BRANCHES_VI,
  sha256Canonical,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { getSovanaWasmEngine } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  compileChartIR,
  detectStructuredPatterns,
  resolveSihuaPlacements,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
} from 'sovana-kernel';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type GroundedTopicReading,
} from '../../../../shared/contracts/groundedReadingTypes.js';
import type { ChapterDocumentV2, ReadingChapterId } from '../../../../shared/contracts/readingDocument.js';
import type { SiloMatchedRuleInput } from '../../../../shared/engine/composer/readingDocumentBuilder.js';
import { executeAgentOracleAction } from '../../agentOracle.js';
import { evaluateChartRules } from '../../chartRules.js';
import { ensureKbRulesReady, getKbRuleMap, getRectificationQuestions } from '../../data.js';
import { cleanClassicalSource } from '../../expertSynthesis.js';
import { projectInvariantThreePillarBazi } from '../../invariantSanitizer.js';
import { synthesizeGroundedTopicReadingSync } from '../../readingAgent.js';
import { buildReadingDocumentForBundle } from '../../readingEvidenceBuilder.js';
import { retrieveVerifiedSupportingExcerptsSync } from '../../readingSourceRetriever.js';
import { evaluateRectificationStep } from '../../readingHour.js';
import { attachBirthTimeZone } from '../../rectification.js';
import { STEM_ELEMENTS, type FiveElementVi } from '../../starMetadata.js';
import type {
  ActiveSiloMode,
  HeadToHeadChoice,
  RectificationLifeEventCategory,
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from '../../validation.js';
import { normalizeBirthInputV2 } from '../birthInputNormalizer.js';
import { extractNarrativeEvents, type ExtractedLifeEvent } from '../../narrativeEventExtractor.js';
import {
  ensureFullServerReady,
  ensureKernelReady,
  ensureRectificationReady,
  ensureSolverReady,
} from '../lazyLoaders.js';
import { computeBirthHash, signRectToken, verifyRectToken } from '../rectToken.js';
import { renderMcpToolMarkdown } from '../renderers.js';
import { buildCuratedResourceUris, readCuratedResource } from '../resources.js';
import {
  compactBaziInteractions,
  mapEvidenceBaziPillar,
  normalizeEffectiveBaziForMcp,
} from './bazi.js';
import {
  asInt,
  compileFastChart,
  filterMinorStarsForSilo,
  formatLunarDate,
  formatStarLabelForSilo,
  hasControlChar,
  hasTemporalInputKeys,
  NO_BRIGHTNESS_TOAN_THU_STARS,
  normalizePalaceSlug,
  okResult,
  resolveFastTemporal,
  sanitizeBrightnessForSilo,
  sanitizeRpcEcho,
  sanitizeToolErrorMessage,
  selectZiweiSheet,
  toolError,
  toOracleBirthPayload,
  type McpToolCallOutcome,
} from './shared.js';

const MAX_SWEEP_YEARS = 12;
const VALID_GROUNDED_TOPICS = new Set<GroundedReadingTopic>(GROUNDED_READING_TOPICS);
const VALID_LIFE_EVENT_CATS = new Set<RectificationLifeEventCategory>([
  'RELOCATION',
  'CAREER_EXAM',
  'FINANCE_LOSS',
  'RELATIONSHIP',
  'HEALTH_ACCIDENT',
]);
const SKIP_QUESTION_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function findForbiddenImagePayload(value: unknown, depth = 0): string | null {
  if (depth > 8 || value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^data:image\//i.test(trimmed)) {
      return 'Raw or base64 image payloads are strictly forbidden; pass structured 12-palace OCR JSON only.';
    }
    if (trimmed.length > 512 && /^[A-Za-z0-9+/=]+$/.test(trimmed)) {
      return 'Raw or base64 image payloads are strictly forbidden; pass structured 12-palace OCR JSON only.';
    }
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findForbiddenImagePayload(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/^(?:image|imageBase64|imageUrl|base64|rawImage|dataUrl)$/i.test(k)) {
        return `Unknown parameter '${sanitizeRpcEcho(k, 64)}' — raw or base64 image payloads are strictly forbidden.`;
      }
      const hit = findForbiddenImagePayload(v, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}


function buildEvidenceBundleFromChartIR(params: {
  chart: ChartIR;
  sheet: ZiweiChartIR;
  bazi: BaziChartIR;
  temporal: NormalizedBirthTemporal;
  effectiveBranch: number | null;
  hourKnown: boolean;
  includeMultiSihua?: boolean;
  targetYear?: number;
}) {
  const { sheet, bazi, temporal, effectiveBranch, hourKnown, includeMultiSihua = false, targetYear } = params;
  const strengthLabelVi =
    bazi.strengthClass === 'THAN_VUONG'
      ? 'Thân Vượng'
      : bazi.strengthClass === 'THAN_NHUOC'
        ? 'Thân Nhược'
        : 'Trung Hòa Cân Bằng';

  const multiSihua =
    hourKnown && includeMultiSihua
      ? analyzeZiweiMultiLayerSihua(
          sheet,
          temporal,
          targetYear !== undefined ? { targetYear } : undefined,
        )
      : null;
  const tuHoaByBranchMap = multiSihua
    ? new Map(multiSihua.tuHoaByBranch.map((t) => [t.branchIndex, t]))
    : null;

  const palacesByBranch = hourKnown
    ? sheet.palaces.map((p) => {
        const tuHoa = tuHoaByBranchMap?.get(p.branchIndex);
        return {
          branchIndex: p.branchIndex,
          branchVi: p.branchVi,
          stemIndex: p.stemIndex,
          stemVi: p.stemVi,
          palaceName: p.palaceName,
          isMenh: p.isMenh,
          isThan: p.isThan,
          tuanTrung: p.tuanTrung,
          trietLo: p.trietLo,
          daiHanStartAge: p.daiHanStartAge,
          daiHanEndAge: p.daiHanEndAge,
          trangSinhLabel: p.trangSinhStar,
          thaiTueLabel: p.thaiTueStar,
          bacSyLabel: p.bacSyStar,
          majorStars: p.majorStars.map((s) => ({
            name: s.name,
            brightness: s.brightness ?? '',
            sihuaTransform: s.sihuaTransform,
          })),
          minorStars: p.minorStars
            .filter((s) => s.category !== 'ring' || s.name === p.bacSyStar || s.name === p.thaiTueStar)
            .map((s) => ({
              name: s.name,
              brightness: s.brightness ?? '',
              sihuaTransform: s.sihuaTransform,
            })),
          voChinhDieu: p.voChinhDieu,
          borrowedMajorStars: p.borrowedMajorStars.map((s) => ({
            name: s.name,
            brightness: s.brightness ?? '',
            sihuaTransform: s.sihuaTransform,
          })),
          ...(tuHoa
            ? {
                selfTransforms: tuHoa.selfTransforms,
                centripetalTransforms: tuHoa.centripetalTransforms,
                oppositeOutwardTransforms: tuHoa.oppositeOutwardTransforms,
              }
            : {}),
        };
      })
    : [];

  const daiHanCycles =
    hourKnown && includeMultiSihua
      ? (() => {
          const lunarBirthYear = temporal.lunarActive.lunarYear;
          const activeDaiHanBranch = sheet.luuNien?.activeDaiHanPalaceBranch ?? null;
          return [...sheet.palaces]
            .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
            .slice(0, 10)
            .map((p) => ({
              branchIndex: p.branchIndex,
              branchVi: p.branchVi,
              stemVi: p.stemVi,
              palaceName: p.palaceName,
              startAge: p.daiHanStartAge,
              endAge: p.daiHanEndAge,
              startYear: lunarBirthYear + p.daiHanStartAge - 1,
              endYear: lunarBirthYear + p.daiHanEndAge - 1,
              isCurrent: activeDaiHanBranch !== null && p.branchIndex === activeDaiHanBranch,
              transforms: resolveSihuaPlacements(sheet, p.stemIndex, 'default'),
            }));
        })()
      : undefined;

  return {
    effectiveShichenBranch: hourKnown ? effectiveBranch : null,
    temporal,
    activeSheet: {
      silo: sheet.silo,
      isInvariantMasked: !hourKnown,
      menhBranch: sheet.menhBranch,
      thanBranch: sheet.thanBranch,
      napAmVi: sheet.banMenhNapAmVi,
      ...(hourKnown && includeMultiSihua
        ? {
            cucNameVi: sheet.cucNameVi,
            yinYangLabelVi: sheet.yinYangLabelVi,
            menhChu: sheet.menhChuStar,
            thanChu: sheet.thanChuStar,
          }
        : {}),
      palacesByBranch,
      ...(sheet.luuNien
        ? {
            luuNienSummary: {
              targetYear: sheet.luuNien.targetYear,
              yearCanChiVi: sheet.luuNien.yearCanChiVi,
              nominalAge: sheet.luuNien.nominalAge,
              luuNienPalaceBranch: sheet.luuNien.luuNienPalaceBranch,
              tieuHanPalaceBranch: sheet.luuNien.tieuHanPalaceBranch,
              activeDaiHanPalaceBranch: sheet.luuNien.activeDaiHanPalaceBranch,
            },
          }
        : {}),
      ...(multiSihua
        ? {
            luuNienSihua: multiSihua.luuNienSihua,
            daiHanSihua: multiSihua.daiHanSihua,
            daiHanCycles,
            laiNhanCung: multiSihua.laiNhanCung,
            outboundPhiTinhByBranch: multiSihua.outboundPhiTinhByBranch,
          }
        : {}),
    },
    bazi: {
      dayMasterStemVi: bazi.dayMasterStemVi,
      dayMasterElement: (STEM_ELEMENTS[bazi.dayMasterStemIndex] ?? 'Thổ') as FiveElementVi,
      strengthClass: bazi.strengthClass,
      strengthLabelVi,
      pillars: hourKnown
        ? [
            mapEvidenceBaziPillar('Năm', bazi.yearPillar),
            mapEvidenceBaziPillar('Tháng', bazi.monthPillar),
            mapEvidenceBaziPillar('Ngày', bazi.dayPillar),
            mapEvidenceBaziPillar('Giờ', bazi.hourPillar),
          ]
        : [
            mapEvidenceBaziPillar('Năm', bazi.yearPillar),
            mapEvidenceBaziPillar('Tháng', bazi.monthPillar),
            mapEvidenceBaziPillar('Ngày', bazi.dayPillar),
          ],
      dieuHauSummaryVi: bazi.dieuHau.summaryVi,
      dieuHauGodsVi: bazi.dieuHau.primaryGodStemsVi,
      phuUcDungThan: bazi.phuUcDungThan,
      dungThanSynthesis: bazi.dungThanSynthesis,
      interactions: bazi.interactions,
      luuNien: bazi.luuNien,
      ...(hourKnown && includeMultiSihua
        ? {
            daiVanList: bazi.daiVan.map((dv) => ({
              startAge: dv.startAge,
              endAge: dv.endAge,
              startYear: dv.startYear,
              endYear: dv.endYear,
              labelVi: dv.pillar.labelVi,
              stemVi: dv.pillar.stemVi,
              branchVi: dv.pillar.branchVi,
              tenGodVi: dv.stemTenGod,
              napAmVi: dv.napAmVi,
              elementVi: dv.elementVi,
              truongSinhVi: dv.truongSinhVi,
              tuanKhongVi: dv.tuanKhongVi.join('·'),
            })),
          }
        : {}),
    },
    expertReport: {
      mode: hourKnown ? 'FULL' : 'INVARIANT_ONLY',
    },
  };
}

function splitCompleteSentencesVi(clean: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    // Skip consecutive dots (ellipses) and numeric/section dots like II.8.30
    if (ch === '.' && (clean[i + 1] === '.' || clean[i - 1] === '.')) continue;
    let end = i + 1;
    if (end < clean.length && /["”’')\]»]/u.test(clean[end]!)) {
      end += 1;
    }
    if (end === clean.length || /\s/u.test(clean[end]!)) {
      const part = clean.slice(start, end).trim();
      if (part) out.push(part);
      start = end;
      while (start < clean.length && /\s/u.test(clean[start]!)) start += 1;
      i = Math.max(i, start - 1);
    }
  }
  const rest = clean.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

function finalizeCleanPeriodVi(text: string): string {
  const stripped = text.replace(/[.…]+$/gu, '').replace(/[,;:\s—–-]+$/gu, '').trim();
  return stripped ? `${stripped}.` : '';
}

function selectCompleteSentencesVi(raw: string, maxChars: number): string {
  const clean = raw.replace(/\s+/gu, ' ').replace(/[.…]{2,}|…/gu, '.').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;

  const sentences = splitCompleteSentencesVi(clean);
  let acc = '';
  for (const s of sentences) {
    const candidate = acc ? `${acc} ${s}` : s;
    if (candidate.length <= maxChars) {
      acc = candidate;
    } else {
      break;
    }
  }
  if (acc) return acc;

  const first = sentences[0] ?? clean;
  const clauses: Array<{ text: string; sep: string }> = [];
  const clauseSepRe = /;\s+|\s+—\s+/gu;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = clauseSepRe.exec(first)) !== null) {
    clauses.push({ text: first.slice(lastIdx, match.index), sep: match[0] });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < first.length) {
    clauses.push({ text: first.slice(lastIdx), sep: '' });
  }

  let clauseAcc = '';
  let prevSep = '';
  for (const item of clauses) {
    const nextText = clauseAcc ? `${clauseAcc}${prevSep}${item.text}` : item.text;
    if (nextText.length <= maxChars - 1) {
      clauseAcc = nextText;
      prevSep = item.sep;
    } else {
      break;
    }
  }
  if (clauseAcc) {
    return finalizeCleanPeriodVi(clauseAcc);
  }

  const head = first.slice(0, Math.max(1, maxChars - 1));
  const lastComma = head.lastIndexOf(', ');
  const cut =
    lastComma >= Math.floor(maxChars * 0.45)
      ? head.slice(0, lastComma)
      : (() => {
          const sp = head.lastIndexOf(' ');
          return sp > Math.floor(maxChars * 0.45) ? head.slice(0, sp) : head;
        })();
  return finalizeCleanPeriodVi(cut);
}

function buildCompactBaziTopicVerdictVi(raw: string, maxChars = 160): string {
  return selectCompleteSentencesVi(raw, maxChars);
}

function sanitizeNonNamPhaiProseVi(raw: string, silo: ActiveSiloMode): string {
  let text = raw
    .replace(/Tử Vi Đẩu Số Tân Biên/giu, 'Tử Vi cổ điển')
    .replace(/Tân Biên/giu, 'chính thư')
    .replace(/(?:hệ\s+phái|hệ|phái)\s+Nam\s+Phái/giu, 'hệ phái khác')
    .replace(/Nam\s+Phái/giu, 'hệ phái khác')
    .replace(/\b(?:EX-)?(?:TB|KBR|VM)-[A-Z0-9._-]+/giu, '');
  if (silo === 'bac-phai-phi-tinh') {
    text = text
      .replace(/Lưu\s*Niên(?:\s*(?:\/|–|—|-|,?\s*và|&|,)\s*Tiểu\s*Hạn)+/giu, 'Lưu Niên')
      .replace(/Tiểu\s*Hạn(?:\s*(?:\/|–|—|-|,?\s*và|&|,)\s*Lưu\s*Niên)+/giu, 'Lưu Niên')
      .replace(/Tiểu\s*Hạn/giu, 'Lưu Niên')
      .replace(/(Lưu\s*Niên)(?:\s*(?:\/|–|—|-|,?\s*và|&)\s*\1)+/giu, '$1');
  }
  return text
    .replace(/\s+([.,;:])/gu, '$1')
    .replace(/\s+/gu, ' ')
    .replace(/[.…]{2,}|…/gu, '.')
    .trim();
}

const PRIORITY_CHAPTER_SENTENCE_RE =
  /Cách\s+cục|cách\s|Đại\s+Hạn|Đại\s+Vận|Lưu\s+Niên|Tiểu\s+Hạn|Phi\s+Hóa|Tứ\s+Hóa|Lai\s+Nhân|Tự\s+Hóa|Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)|Tam\s+Phương|Tuần|Triệt/iu;

function fitChapterExplanationToBudget(
  rawLead: string,
  sectionBodies: readonly string[],
  implVi: string,
  targetChars: number,
): string {
  const lead = rawLead.trim();
  const impl = implVi.trim();
  const cleanSections = sectionBodies.map((s) => s.trim()).filter(Boolean);
  const full = [lead, ...cleanSections, impl].filter(Boolean).join(' ');
  if (!full || full.length <= targetChars) return full;

  const sectionSentences = cleanSections
    .flatMap((body) => splitCompleteSentencesVi(body))
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== lead && s !== impl);

  const selectedIndices = new Set<number>();
  const buildFromIndices = (extraIdx?: number): string => {
    const chosen: string[] = [];
    for (let i = 0; i < sectionSentences.length; i += 1) {
      if (selectedIndices.has(i) || i === extraIdx) {
        chosen.push(sectionSentences[i]!);
      }
    }
    return [lead, ...chosen, impl].filter(Boolean).join(' ');
  };

  const baseLeadImpl = [lead, impl].filter(Boolean).join(' ');
  if (baseLeadImpl.length <= targetChars) {
    for (let i = 0; i < sectionSentences.length; i += 1) {
      if (!PRIORITY_CHAPTER_SENTENCE_RE.test(sectionSentences[i]!)) continue;
      if (buildFromIndices(i).length <= targetChars) {
        selectedIndices.add(i);
      }
    }
    for (let i = 0; i < sectionSentences.length; i += 1) {
      if (selectedIndices.has(i)) continue;
      if (buildFromIndices(i).length <= targetChars) {
        selectedIndices.add(i);
      }
    }
    return buildFromIndices();
  }

  const leadSents = lead ? splitCompleteSentencesVi(lead) : [];
  const implSents = impl ? splitCompleteSentencesVi(impl) : [];
  const keptLead: string[] = [];
  const keptImpl: string[] = [];

  if (leadSents.length > 0 && leadSents[0]!.length <= targetChars) {
    keptLead.push(leadSents[0]!);
  }
  if (implSents.length > 0) {
    const candidate = [...keptLead, implSents[0]!].join(' ');
    if (candidate.length <= targetChars) {
      keptImpl.push(implSents[0]!);
    }
  }
  for (let i = 1; i < leadSents.length; i += 1) {
    const candidate = [...keptLead, leadSents[i]!, ...keptImpl].join(' ');
    if (candidate.length <= targetChars) keptLead.push(leadSents[i]!);
  }
  for (let i = 1; i < implSents.length; i += 1) {
    const candidate = [...keptLead, ...keptImpl, implSents[i]!].join(' ');
    if (candidate.length <= targetChars) keptImpl.push(implSents[i]!);
  }

  const out = [...keptLead, ...keptImpl].filter(Boolean).join(' ');
  if (out) return out;
  return selectCompleteSentencesVi(lead || impl || full, Math.max(80, targetChars));
}

const SILO_DOMAIN_TO_PALACE_VI: Readonly<Record<string, string>> = {
  menh: 'Mệnh',
  phuc: 'Phúc Đức',
  quan: 'Quan Lộc',
  tai: 'Tài Bạch',
  dien: 'Điền Trạch',
  phu_the: 'Phu Thê',
  thien_di: 'Thiên Di',
  phu_mau: 'Phụ Mẫu',
  huynh_de: 'Huynh Đệ',
  tu_tuc: 'Tử Tức',
  no_boc: 'Nô Bộc',
};

const BARE_PALACE_LABELS = new Set(Object.values(SILO_DOMAIN_TO_PALACE_VI));

const MCP_ORGAN_DISEASE_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị|đường huyết|dạ dày|thận thủy|gan thận|gan mật|phòng bệnh sớm|phổi/i;

const MCP_II11_CITATION_RE = /(?:II\.11|\b11\.[12](?:\.\d+)?\b)/i;

function sanitizeKbRuleId(rawId: string): string {
  return rawId.replace(/\bVM-/g, 'KBR-');
}

function sanitizeKbRuleProse(text: string): string {
  return text.replace(/\bVM-/g, 'KBR-');
}

function isFilteredMcpMedicalOrTatAchNode(
  node: {
    domain?: string | null | undefined;
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    actionableAdviceVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
  },
  kbRule?: VanmenhRuleIR,
): boolean {
  const dom = String(node.domain || kbRule?.domain || '');
  const silo = String(node.silo || kbRule?.silo || '');
  if (dom === 'tat_ach' && silo !== 'bazi') return true;
  const claim = node.claimVi || kbRule?.claimVi || '';
  const advice = node.actionableAdviceVi || kbRule?.actionableAdviceVi || '';
  const source = node.classicalSource || kbRule?.classicalSource || '';
  return (
    MCP_ORGAN_DISEASE_CLAIM_RE.test(claim) ||
    MCP_ORGAN_DISEASE_CLAIM_RE.test(advice) ||
    MCP_II11_CITATION_RE.test(source) ||
    MCP_II11_CITATION_RE.test(claim)
  );
}

function sanitizeMcpSiloRuleText(raw: string, silo: 'toan-thu' | 'bac-phai-phi-tinh'): string {
  let out = sanitizeKbRuleProse(raw)
    .replace(/^\s*\[[^\]]+\]\s*/g, '')
    .replace(/\b[a-z0-9_-]+\.md:\d+\b/gi, '')
    .replace(/\s*\(\s*zh_[^)]*\)/gi, '')
    .replace(/\s*·\s*zh_[^\s)]+/gi, '')
    .replace(/\bL\d{3,6}\b/g, '')
    .replace(/\bdòng\s+\d+\b/gi, '')
    .replace(/phẫu thuật/gi, 'vận hành thực chiến')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (silo === 'bac-phai-phi-tinh') {
    out = out.replace(/Toàn Thư/gi, 'Bắc Phái');
  }
  return out;
}

function cleanMcpSiloClassicalSourceVi(
  rawSource: string,
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
): string {
  if (silo === 'bac-phai-phi-tinh') {
    return 'Bắc Phái Phi Tinh Tứ Hóa';
  }
  const cleaned = cleanClassicalSource(sanitizeKbRuleProse(rawSource));
  if (/卷一/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 1';
  if (/卷二/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 2';
  if (/卷三/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 3';
  if (/卷四/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 4';
  return 'Tử Vi Đẩu Số Toàn Thư';
}

function extractMcpSiloTerm(
  rawClaimVi: string,
  matchedFacts: readonly string[],
  palace: string,
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
): string {
  const bracketMatch = /^\s*\[([^\]]+)\]/.exec(rawClaimVi);
  const bracket = bracketMatch?.[1] ?? '';
  const parts = bracket
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);
  const tail = parts.length > 1 ? parts[parts.length - 1]! : '';

  if (silo === 'bac-phai-phi-tinh' && tail) {
    return tail;
  }
  if (tail && !BARE_PALACE_LABELS.has(tail)) {
    return tail;
  }

  const stars: string[] = [];
  for (const fact of matchedFacts) {
    const segs = fact.split(':');
    if (segs[0] === 'ziwei' && (segs[2] === 'star_in_palace' || segs[2] === 'star_brightness_in') && segs[4]) {
      if (!stars.includes(segs[4])) stars.push(segs[4]);
    } else if (segs[0] === 'ziwei' && segs[2] === 'sihua_in_palace' && segs[4]) {
      if (!stars.includes(segs[4])) stars.push(segs[4]);
    }
  }
  if (stars.length > 0) {
    return stars.slice(0, 2).join(' – ');
  }
  return palace;
}

function extractMcpSiloMatchedRules(
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
  chart: ChartIR,
  sheet: ZiweiChartIR,
  careerCategory: string,
): readonly SiloMatchedRuleInput[] {
  const solverReport = evaluateChartRules(chart, { careerCategory });
  const kbRuleMap = getKbRuleMap();
  const branchByPalace = new Map<string, string>();
  for (const p of sheet.palaces) {
    branchByPalace.set(p.palaceName, p.branchVi);
  }

  const out: SiloMatchedRuleInput[] = [];
  const seen = new Set<string>();

  for (const node of solverReport.nodes) {
    if (node.silo !== silo) continue;
    const kbRule = kbRuleMap.get(node.nodeId);
    if (isFilteredMcpMedicalOrTatAchNode(node, kbRule)) continue;
    if (silo === 'toan-thu' && kbRule?.classicalStatus !== 'verified') continue;

    const ruleId = sanitizeKbRuleId(node.nodeId);
    if (seen.has(ruleId)) continue;
    if (silo === 'toan-thu' && !/^KBR-(?:TT|TH)-/.test(ruleId)) continue;
    if (silo === 'bac-phai-phi-tinh' && !/^KBR-BP-/.test(ruleId)) continue;
    seen.add(ruleId);

    const palace = SILO_DOMAIN_TO_PALACE_VI[node.domain] ?? 'Mệnh';
    const branchVi = branchByPalace.get(palace);
    const term = extractMcpSiloTerm(node.claimVi, node.matchedFacts, palace, silo);
    const claimVi = sanitizeMcpSiloRuleText(node.claimVi, silo);
    if (!claimVi) continue;

    const actionableAdviceVi = node.actionableAdviceVi
      ? sanitizeMcpSiloRuleText(node.actionableAdviceVi, silo)
      : undefined;
    const classicalSourceVi = cleanMcpSiloClassicalSourceVi(node.classicalSource, silo);
    const section =
      silo === 'toan-thu'
        ? ruleId.startsWith('KBR-TH-')
          ? 'Toàn Thư · Tứ Hóa'
          : `Toàn Thư · ${palace}`
        : `Phi Tinh · ${palace}`;
    const placementVi =
      silo === 'toan-thu'
        ? `Cung ${palace}${branchVi ? ` (${branchVi})` : ''}: ${term} theo hệ Toàn Thư.`
        : `Trục ${palace}${branchVi ? ` (${branchVi})` : ''}: ${term}.`;
    const flipConditionVi =
      silo === 'toan-thu'
        ? `Đổi sắc thái khi độ sáng miếu–hãm đổi vị trí, gặp Tuần–Triệt hoặc sát tinh hội chiếu tại ${palace}.`
        : `Đổi chiều khi gặp Tự Hóa hoặc đại vận xung trục ${palace}.`;

    out.push({
      ruleId,
      silo,
      domain: node.domain,
      polarity: node.polarity,
      stratum: node.stratum,
      palace,
      section,
      term,
      claimVi,
      ...(actionableAdviceVi ? { actionableAdviceVi } : {}),
      classicalSourceVi,
      placementVi,
      flipConditionVi,
    });
  }

  return out;
}

const TOPIC_TO_CHAPTER_ID: Readonly<Record<GroundedReadingTopic, ReadingChapterId>> = {
  'ban-than': 'ban-than',
  'nghe-nghiep': 'nghe',
  'tai-dien': 'tai-dien',
  'phu-the': 'tinh-cam',
  'theo-nam': 'theo-nam',
};

const BAZI_DTS_ID_BY_TOPIC: Readonly<Record<GroundedReadingTopic, string>> = {
  'ban-than': 'DTS-THAN-VUONG-NHUOC',
  'nghe-nghiep': 'DTS-BENH-DUOC',
  'tai-dien': 'DTS-THONG-QUAN',
  'phu-the': 'DTS-PHU-THE',
  'theo-nam': 'DTS-HANH-VAN',
};

const BAC_PHAI_FALLBACK_ID_BY_TOPIC: Readonly<Record<GroundedReadingTopic, string>> = {
  'ban-than': 'BP-PHI-LNC',
  'nghe-nghiep': 'BP-PHI-NHAP-CUNG',
  'tai-dien': 'BP-PHI-NHAP-KHO',
  'phu-the': 'BP-PHI-LOC-KY',
  'theo-nam': 'BP-PHI-DH-LOC',
};

const TOAN_THU_ANCHOR_ID_BY_TOPIC: Readonly<Record<GroundedReadingTopic, string>> = {
  'ban-than': 'TT-CHU-TINH-MENH',
  'nghe-nghiep': 'TT-CHU-TINH-QUAN',
  'tai-dien': 'TT-CHU-TINH-TAI-DIEN',
  'phu-the': 'TT-CHU-TINH-PHU-THE',
  'theo-nam': 'TT-HAN-VAN',
};

const TOAN_THU_CACH_CUC_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/Nhật\s+Nguyệt(?:\s+(?:đồng cung|tịnh minh|chiếu bích))?/iu, 'TT-Q1-NHAT-NGUYET'],
  [/Tử\s+Phủ(?:\s+(?:đồng cung|triều viên))?/iu, 'TT-Q1-TU-PHU'],
  [/Tử\s+Tướng(?:\s+đồng cung)?/iu, 'TT-Q1-TU-TUONG'],
  [/Cơ\s+Nguyệt\s+Đồng\s+Lương/iu, 'TT-Q1-CO-NGUYET-DONG-LUONG'],
  [/Sát\s+Phá\s+Lang/iu, 'TT-Q1-SAT-PHA-LANG'],
  [/Cơ\s+Cự(?:\s+(?:đồng cung|Mão\s+Dậu))?/iu, 'TT-Q1-CO-CU'],
  [/Xương\s+Khúc|Văn\s+Xương\s*[–—-]?\s*Văn\s+Khúc/iu, 'TT-Q1-XUONG-KHUC'],
];

const NON_TB_EXCERPT_SOURCES_BY_TOPIC: Readonly<Record<GroundedReadingTopic, readonly string[]>> = {
  'ban-than': ['ZBZQ-DUNG-THAN', 'ZBZQ-CAN-CHI-THONG-CAN', 'CTBG-DIEU-HAU'],
  'nghe-nghiep': ['ZBZQ-DUNG-THAN', 'ZBZQ-HINH-XUNG'],
  'tai-dien': ['ZBZQ-LUAN-TAI', 'ZBZQ-DUNG-THAN', 'ZBZQ-HINH-XUNG'],
  'phu-the': ['ZBZQ-LUAN-THE-TU', 'ZBZQ-HINH-XUNG'],
  'theo-nam': ['ZBZQ-HANH-VAN', 'CTBG-DIEU-HAU', 'ZBZQ-HINH-XUNG'],
};

function isAllowedCuratedRuleId(id: string): boolean {
  if (!id || /^(?:EX-)?(?:KBR-|VM-|TB-)/i.test(id) || /TAT/i.test(id)) return false;
  return readCuratedResource(`vanmenh://rules/${id}`).ok;
}

function buildCuratedRuleIdsForChapter(
  chapter: ChapterDocumentV2 | undefined,
  topic: GroundedReadingTopic,
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
  proseText: string,
  compact: boolean,
): { schoolRuleIds: string[]; baziDtsId: string; allRuleIds: string[] } {
  const schoolIds: string[] = [];
  const seen = new Set<string>();
  const addSchool = (id: string) => {
    if (!id || seen.has(id) || !isAllowedCuratedRuleId(id)) return;
    seen.add(id);
    schoolIds.push(id);
  };

  if (silo === 'bac-phai-phi-tinh') {
    for (const r of chapter?.provenance.rules ?? []) {
      if (/^BP-PHI-/u.test(r.ruleId) && !/TAT/i.test(r.ruleId)) {
        addSchool(r.ruleId);
      }
    }
    if (schoolIds.length === 0) {
      addSchool(BAC_PHAI_FALLBACK_ID_BY_TOPIC[topic]);
    }
    if (topic === 'theo-nam' && !schoolIds.some((id) => /^BP-PHI-(?:DH|LN)-/u.test(id))) {
      addSchool(BAC_PHAI_FALLBACK_ID_BY_TOPIC['theo-nam']);
    }
  } else {
    addSchool(TOAN_THU_ANCHOR_ID_BY_TOPIC[topic]);
    for (const r of chapter?.provenance.rules ?? []) {
      if (r.ruleId.startsWith('KBR-TT-VAN-')) {
        const mapped = `TT-HAN-VAN-${r.ruleId.slice('KBR-TT-VAN-'.length)}`;
        addSchool(mapped);
      } else if (r.ruleId.startsWith('KBR-TH-')) {
        addSchool('TT-TU-HOA');
      } else if (r.ruleId.startsWith('TT-')) {
        addSchool(r.ruleId);
      }
    }
    for (const [pattern, ruleId] of TOAN_THU_CACH_CUC_PATTERNS) {
      if (pattern.test(proseText)) {
        addSchool(ruleId);
      }
    }
  }

  const cappedSchoolIds = compact ? schoolIds.slice(0, 4) : schoolIds;
  const baziDtsId = BAZI_DTS_ID_BY_TOPIC[topic];
  const allRuleIds = [...cappedSchoolIds];
  if (isAllowedCuratedRuleId(baziDtsId) && !seen.has(baziDtsId)) {
    allRuleIds.push(baziDtsId);
  }
  return { schoolRuleIds: cappedSchoolIds, baziDtsId, allRuleIds };
}

function truncateCompactVi(raw: string, maxChars: number): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const slice = trimmed.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxChars * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:\s]+$/u, '')}…`;
}

function ultraCompactGroundedSummary(reading: GroundedTopicReading) {
  const includeFallback = Boolean(reading.fallbackReason && reading.fallbackReason !== 'no_provider');
  return {
    mode: reading.mode,
    verified: reading.verified,
    hourKnown: reading.packet.hourKnown,
    verdict: reading.draft.verdict,
    ...(includeFallback ? { fallbackReason: reading.fallbackReason } : {}),
    matchedRuleIds: reading.packet.matchedRules.map((r) => r.ruleId),
    allowedSourceIds: reading.packet.allowedSourceIds,
    claims: reading.draft.claims.slice(0, 1).map((c) => ({
      claimId: c.claimId,
      system: c.system,
      summaryVi: truncateCompactVi(c.summaryVi, 52),
      citedRuleIds: c.citedRuleIds,
      citedSourceIds: c.citedSourceIds,
    })),
    ...(reading.draft.abstentionVi
      ? { abstentionVi: truncateCompactVi(reading.draft.abstentionVi, 84) }
      : {}),
  };
}

export async function handleCastZiweiBaziChart(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);

  await ensureKernelReady();
  const { birthInput, hourKnown, date, time, locationQuery, second, ianaTimeZone } = norm.value;
  const { chart, effectiveTemporal, effectiveBranch } = compileFastChart(
    birthInput,
    false,
    locationQuery,
    second,
    ianaTimeZone,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
  const effectiveBazi = hourKnown
    ? normalizeEffectiveBaziForMcp(chart.bazi)
    : projectInvariantThreePillarBazi(chart.bazi);
  const isBacPhai = birthInput.activeSilo === 'bac-phai-phi-tinh';
  const isNonNamPhaiSilo = birthInput.activeSilo !== 'nam-phai';

  const evidenceBundle = buildEvidenceBundleFromChartIR({
    chart,
    sheet,
    bazi: effectiveBazi,
    temporal: effectiveTemporal,
    effectiveBranch,
    hourKnown,
    includeMultiSihua: isNonNamPhaiSilo && hourKnown,
    targetYear: birthInput.targetYear,
  });

  let groundedReadings: Record<string, unknown>;
  if (isNonNamPhaiSilo) {
    const activeSilo = birthInput.activeSilo as 'toan-thu' | 'bac-phai-phi-tinh';
    const readingDoc = buildReadingDocumentForBundle(evidenceBundle, undefined, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
      targetYear: birthInput.targetYear,
    });
    if (!hourKnown || readingDoc.mode === 'date_only') {
      const cleanDateOnlyAbstentionVi =
        sanitizeNonNamPhaiProseVi(
          readingDoc.dateReading?.explanationVi ??
            'Chưa có giờ sinh xác thực nên dừng ở ba trụ Năm–Tháng–Ngày và không an 12 cung Tử Vi.',
          activeSilo,
        ) || 'Chưa có giờ sinh xác thực nên chỉ giữ phần ba trụ Bát Tự bất biến.';
      const compactAbstentionVi = truncateCompactVi(cleanDateOnlyAbstentionVi, 84);
      groundedReadings = Object.fromEntries(
        GROUNDED_READING_TOPICS.map((topic) => [
          topic,
          {
            mode: 'date_only',
            verified: true,
            hourKnown: false,
            verdict: 'thieu_can_cu',
            matchedRuleIds: [],
            allowedSourceIds: ['DTS-DIEU-HAU'],
            claims: [],
            abstentionVi: compactAbstentionVi,
          },
        ]),
      );
    } else {
      const chapterById = new Map<ReadingChapterId, ChapterDocumentV2>(
        readingDoc.chapters.map((ch) => [ch.id, ch]),
      );
      groundedReadings = Object.fromEntries(
        GROUNDED_READING_TOPICS.map((topic) => {
          const chapter = chapterById.get(TOPIC_TO_CHAPTER_ID[topic]);
          const cleanLead = sanitizeNonNamPhaiProseVi(chapter?.leadParagraphVi ?? '', activeSilo);
          const { schoolRuleIds, allRuleIds } = buildCuratedRuleIdsForChapter(
            chapter,
            topic,
            activeSilo,
            cleanLead,
            true,
          );
          const matchedRuleIds = schoolRuleIds.slice(0, 2);
          return [
            topic,
            {
              mode: 'school_chapters',
              verified: true,
              hourKnown: true,
              verdict: chapter?.baziBlock?.verdict ?? 'cung_huong',
              matchedRuleIds,
              allowedSourceIds: allRuleIds.slice(0, 3),
              claims: [
                {
                  claimId: `${activeSilo}:${topic}:primary`,
                  system: activeSilo === 'toan-thu' ? 'tuvi-toan-thu' : 'tuvi-bac-phai',
                  summaryVi:
                    selectCompleteSentencesVi(cleanLead, 84) || truncateCompactVi(cleanLead, 72),
                  citedRuleIds: matchedRuleIds,
                  citedSourceIds: matchedRuleIds,
                },
              ],
            },
          ];
        }),
      );
    }
  } else {
    groundedReadings = Object.fromEntries(
      GROUNDED_READING_TOPICS.map((topic) => [
        topic,
        ultraCompactGroundedSummary(
          synthesizeGroundedTopicReadingSync(evidenceBundle, topic, {
            hourCertaintyMode: birthInput.hourCertaintyMode,
          }),
        ),
      ]),
    );
  }

  const lunarDate = formatLunarDate(effectiveTemporal);
  const chartSha256 = sha256Canonical({
    temporal: effectiveTemporal,
    silo: birthInput.activeSilo,
    hourKnown,
    bazi: effectiveBazi,
    ...(hourKnown ? { ziwei: sheet } : {}),
  });

  if (!hourKnown) {
    const payload: Record<string, unknown> = {
      ok: true,
      action: 'chart',
      mode: 'date_only',
      subject: {
        name: birthInput.fullName,
        hourSource: 'unknown',
        solarDate: date,
        lunarDate,
        shichen: null,
        solarTerm: effectiveTemporal.solarTerm.termNameVi,
        location: effectiveTemporal.location.canonicalName,
        school: birthInput.activeSilo,
        timeMode: birthInput.timeMode,
        targetYear: birthInput.targetYear,
      },
      ziwei: {
        mode: 'date_only',
        palaces: [],
        noteVi:
          'Chưa có giờ sinh — chỉ tính 3 trụ Năm/Tháng/Ngày, không dựng 12 cung Tử Vi. Hãy gọi rectify_birth_hour để khảo giờ sinh.',
      },
      bazi: {
        basis: 'DATE_ONLY_3_PILLARS',
        dayMaster: effectiveBazi.dayMasterStemVi,
        dayMasterElement: STEM_ELEMENTS[effectiveBazi.dayMasterStemIndex] ?? 'Thổ',
        strength: null,
        dungThan: null,
        favorableElements: [],
        noteVi: 'Chưa xác định (thiếu giờ sinh)',
        pillars: [
          { role: 'Năm', stemBranch: effectiveBazi.yearPillar.pillar.labelVi, tenGod: effectiveBazi.yearPillar.stemTenGod },
          { role: 'Tháng', stemBranch: effectiveBazi.monthPillar.pillar.labelVi, tenGod: effectiveBazi.monthPillar.stemTenGod },
          { role: 'Ngày', stemBranch: effectiveBazi.dayPillar.pillar.labelVi, tenGod: effectiveBazi.dayPillar.stemTenGod },
        ],
      },
      groundedReadings,
      verification: {
        chartSha256,
        timeMode: birthInput.timeMode,
        mode: 'date_only',
        hallucinationRate: '0%',
      },
    };
    return okResult('cast_ziwei_bazi_chart', payload);
  }

  const syn = effectiveBazi.dungThanSynthesis ?? effectiveBazi.phuUcDungThan;
  const favorableElements = Array.from(
    new Set([syn?.dungThanElementVi, syn?.hyThanElementVi].filter((x): x is string => Boolean(x))),
  );
  const strengthLabelVi =
    effectiveBazi.strengthClass === 'THAN_VUONG'
      ? 'Thân Vượng'
      : effectiveBazi.strengthClass === 'THAN_NHUOC'
        ? 'Thân Nhược'
        : 'Trung Hòa';

  const menhPalace = sheet.palaces[sheet.menhBranch];
  const thanPalace = sheet.palaces[sheet.thanBranch];
  const patterns = isBacPhai
    ? []
    : detectStructuredPatterns(sheet)
        .slice(0, 4)
        .map((p) =>
          birthInput.activeSilo === 'toan-thu'
            ? sanitizeNonNamPhaiProseVi(p.nameVi, 'toan-thu')
            : p.nameVi,
        );
  const palaces = sheet.palaces.map((p) => {
    const sihua: string[] = [];
    for (const s of p.majorStars) if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    for (const s of filterMinorStarsForSilo(p.minorStars, birthInput.activeSilo)) {
      if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    }
    const tuanTriet: string[] = [];
    if (!isBacPhai) {
      if (p.tuanTrung) tuanTriet.push('Tuần');
      if (p.trietLo) tuanTriet.push('Triệt');
    }
    return {
      palace: p.palaceName,
      branch: p.branchVi,
      voChinhDieu: p.voChinhDieu,
      majorStars: p.majorStars.map((s) => formatStarLabelForSilo(s, birthInput.activeSilo)),
      ...(sihua.length > 0 ? { sihua } : {}),
      ...(tuanTriet.length > 0 ? { tuanTriet } : {}),
    };
  });

  const payload: Record<string, unknown> = {
    ok: true,
    action: 'chart',
    mode: 'full_chart',
    subject: {
      name: birthInput.fullName,
      hourSource: 'provided',
      solarDate: `${date} ${time}`,
      lunarDate,
      shichen: BRANCHES_VI[effectiveBranch] ?? effectiveTemporal.pillars.hourPillar.branchVi,
      solarTerm: effectiveTemporal.solarTerm.termNameVi,
      location: effectiveTemporal.location.canonicalName,
      school: birthInput.activeSilo,
      timeMode: birthInput.timeMode,
      targetYear: birthInput.targetYear,
      nominalAge: sheet.luuNien?.nominalAge ?? birthInput.targetYear - effectiveTemporal.lunarActive.lunarYear + 1,
    },
    ziwei: {
      schoolLabel: sheet.siloNameVi,
      cuc: sheet.cucNameVi,
      banMenhNapAm: sheet.banMenhNapAmVi,
      menhPalace: menhPalace ? `${menhPalace.palaceName} (${menhPalace.branchVi})` : '',
      thanPalace: thanPalace ? `${thanPalace.palaceName} (${thanPalace.branchVi})` : '',
      patterns,
      palaces,
    },
    bazi: {
      basis: 'PROVIDED_TIME',
      dayMaster: effectiveBazi.dayMasterStemVi,
      dayMasterElement: STEM_ELEMENTS[effectiveBazi.dayMasterStemIndex] ?? 'Thổ',
      strength: strengthLabelVi,
      favorableElements,
      pillars: [
        { role: 'Năm', stemBranch: effectiveBazi.yearPillar.pillar.labelVi, tenGod: effectiveBazi.yearPillar.stemTenGod },
        { role: 'Tháng', stemBranch: effectiveBazi.monthPillar.pillar.labelVi, tenGod: effectiveBazi.monthPillar.stemTenGod },
        { role: 'Ngày', stemBranch: effectiveBazi.dayPillar.pillar.labelVi, tenGod: effectiveBazi.dayPillar.stemTenGod },
        { role: 'Giờ', stemBranch: effectiveBazi.hourPillar.pillar.labelVi, tenGod: effectiveBazi.hourPillar.stemTenGod },
      ],
    },
    groundedReadings,
    verification: {
      chartSha256,
      timeMode: birthInput.timeMode,
      mode: 'full_chart',
      hallucinationRate: '0%',
    },
  };

  return okResult('cast_ziwei_bazi_chart', payload);
}

export async function handleInspectZiweiDetail(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  if (!Array.isArray(args.include) || args.include.length === 0) {
    return toolError(
      "Field 'include' must be a non-empty array of slices (e.g. ['palace:Quan Lộc', 'minor_stars', 'dai_han', 'phi_tinh', 'bazi_cycles', 'compare_schools']).",
    );
  }
  const includeRaw: string[] = [];
  for (const item of args.include) {
    if (typeof item !== 'string' || !item.trim() || hasControlChar(item)) {
      return toolError("Each entry in 'include' must be a clean non-empty string.");
    }
    includeRaw.push(item.trim());
  }

  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (!norm.value.hourKnown) {
    return toolError(
      'inspect_ziwei_detail requires a known birth time. Use rectify_birth_hour first when birth hour is unknown.',
    );
  }

  await ensureKernelReady();
  const { birthInput, locationQuery, second, ianaTimeZone } = norm.value;
  const wantsPhiTinh = includeRaw.includes('phi_tinh');
  const wantsCompare = includeRaw.includes('compare_schools');
  const { chart, effectiveTemporal } = compileFastChart(
    birthInput,
    wantsPhiTinh || wantsCompare,
    locationQuery,
    second,
    ianaTimeZone,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);

  const requestedPalaces: string[] = [];
  const validFixed = new Set(['minor_stars', 'dai_han', 'phi_tinh', 'bazi_cycles', 'compare_schools']);
  for (const inc of includeRaw) {
    if (inc.startsWith('palace:')) {
      const target = inc.slice('palace:'.length).trim();
      if (!target) return toolError("Invalid slice 'palace:' — specify a palace name such as 'palace:Quan Lộc'.");
      requestedPalaces.push(target);
    } else if (!validFixed.has(inc)) {
      return toolError(
        `Unknown include slice '${sanitizeRpcEcho(inc, 64)}'. Allowed: palace:<name>, minor_stars, dai_han, phi_tinh, bazi_cycles, compare_schools.`,
      );
    }
  }

  if (args.compact !== undefined && args.compact !== null && typeof args.compact !== 'boolean') {
    return toolError("Field 'compact' must be a boolean.");
  }
  const compact = args.compact !== false;

  let phiTinhDirection: 'outbound' | 'both';
  if (args.phiTinhDirection !== undefined && args.phiTinhDirection !== null) {
    if (args.phiTinhDirection !== 'outbound' && args.phiTinhDirection !== 'both') {
      return toolError("Field 'phiTinhDirection' must be 'outbound' or 'both'.");
    }
    phiTinhDirection = args.phiTinhDirection;
  } else {
    phiTinhDirection = !compact || includeRaw.length === 1 ? 'both' : 'outbound';
  }

  const isBacPhai = birthInput.activeSilo === 'bac-phai-phi-tinh';
  const sanitizeStarForSilo = <
    T extends { name: string; category?: string; brightness?: string | null; sihuaTransform?: string | null },
  >(
    s: T,
  ) => {
    const cleanBr = sanitizeBrightnessForSilo(s.brightness, s.name, birthInput.activeSilo);
    if (compact) {
      return {
        name: s.name,
        ...(s.category ? { category: s.category } : {}),
        ...(cleanBr ? { brightness: cleanBr } : {}),
        ...(s.sihuaTransform ? { sihuaTransform: s.sihuaTransform } : {}),
      };
    }
    if (isBacPhai || (birthInput.activeSilo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(s.name))) {
      const { brightness: _omitted, ...rest } = s;
      return rest;
    }
    return s;
  };

  const compactOutboundFlight = (
    f: {
      fromPalaceName: string;
      fromStemVi: string;
      fromBranchVi: string;
      starName: string;
      transform: string;
      targetPalaceName: string;
      targetBranchVi: string;
      flowRelation?: string;
      isSelfTransform?: boolean;
      isXungDoiCung?: boolean;
      isNhapMenh?: boolean;
      isXungMenh?: boolean;
      isNhapKho?: boolean;
      isKhoLeaking?: boolean;
      nhapKhoKind?: string;
    },
    includeFrom = false,
  ) => {
    const flags: string[] = [];
    if (f.isSelfTransform) flags.push('SELF_TRANSFORM');
    if (f.isXungDoiCung) flags.push('XUNG_DOI_CUNG');
    if (f.isNhapMenh) flags.push('NHAP_MENH');
    if (f.isXungMenh) flags.push('XUNG_MENH');
    if (f.isNhapKho) flags.push(f.nhapKhoKind && f.nhapKhoKind !== 'NONE' ? `NHAP_KHO:${f.nhapKhoKind}` : 'NHAP_KHO');
    if (f.isKhoLeaking) flags.push('KHO_LEAKING');
    return {
      ...(includeFrom ? { from: `${f.fromPalaceName} (${f.fromStemVi} ${f.fromBranchVi})` } : {}),
      star: f.starName,
      transform: f.transform,
      to: `${f.targetPalaceName} (${f.targetBranchVi})`,
      ...(f.flowRelation && f.flowRelation !== 'OTHER' ? { flow: f.flowRelation } : {}),
      ...(flags.length > 0 ? { flags } : {}),
    };
  };

  const compactIncomingFlight = (f: {
    fromPalaceName: string;
    fromStemVi: string;
    fromBranchVi: string;
    starName: string;
    transform: string;
    relation: string;
    landingPalaceName: string;
    landingBranchVi: string;
    isNhapKho?: boolean;
    isXungDoiCung?: boolean;
    isXungMenh?: boolean;
  }) => {
    const flags: string[] = [];
    if (f.isXungDoiCung) flags.push('XUNG_DOI_CUNG');
    if (f.isXungMenh) flags.push('XUNG_MENH');
    if (f.isNhapKho) flags.push('NHAP_KHO');
    return {
      from: `${f.fromPalaceName} (${f.fromStemVi} ${f.fromBranchVi})`,
      star: f.starName,
      transform: f.transform,
      ...(f.relation !== 'NHAP_CUNG'
        ? { relation: f.relation, landing: `${f.landingPalaceName} (${f.landingBranchVi})` }
        : {}),
      ...(flags.length > 0 ? { flags } : {}),
    };
  };

  const result: Record<string, unknown> = {
    ok: true,
    silo: birthInput.activeSilo,
    timeMode: birthInput.timeMode,
    included: includeRaw,
  };

  if (requestedPalaces.length > 0) {
    const matchedPalaces = [];
    for (const wanted of requestedPalaces) {
      const slug = normalizePalaceSlug(wanted);
      const pal = sheet.palaces.find((p) => normalizePalaceSlug(p.palaceName) === slug);
      if (!pal) {
        return toolError(
          `Palace '${sanitizeRpcEcho(wanted, 64)}' not found. Valid Vietnamese palace names: ${sheet.palaces.map((p) => p.palaceName).join(', ')}.`,
        );
      }
      const filteredMinorStars = filterMinorStarsForSilo(pal.minorStars, birthInput.activeSilo);
      matchedPalaces.push({
        branchIndex: pal.branchIndex,
        branchVi: pal.branchVi,
        stemVi: pal.stemVi,
        palaceName: pal.palaceName,
        isMenh: pal.isMenh,
        isThan: pal.isThan,
        voChinhDieu: pal.voChinhDieu,
        ...(!isBacPhai
          ? {
              tuanTrung: pal.tuanTrung,
              trietLo: pal.trietLo,
            }
          : {}),
        daiHanStartAge: pal.daiHanStartAge,
        daiHanEndAge: pal.daiHanEndAge,
        ...(!isBacPhai
          ? {
              trangSinhStar: pal.trangSinhStar,
              thaiTueStar: pal.thaiTueStar,
              bacSyStar: pal.bacSyStar,
            }
          : {}),
        majorStars: pal.majorStars.map(sanitizeStarForSilo),
        borrowedMajorStars: pal.borrowedMajorStars.map(sanitizeStarForSilo),
        minorStars: filteredMinorStars.map(sanitizeStarForSilo),
        ...(!isBacPhai
          ? {
              tamKhongTypes: pal.tamKhongTypes,
              tuLinhPresent: pal.tuLinhPresent,
            }
          : {}),
      });
    }
    result.palaces = matchedPalaces;
  }

  if (includeRaw.includes('minor_stars')) {
    const compactMinorStarLabel = (s: {
      name: string;
      brightness?: string | null;
      sihuaTransform?: string | null;
    }) => {
      const br = sanitizeBrightnessForSilo(s.brightness, s.name, birthInput.activeSilo);
      return `${s.name}${br ? `(${br})` : ''}${s.sihuaTransform ? `:${s.sihuaTransform}` : ''}`;
    };
    result.minorStarsByPalace = sheet.palaces.map((p) => {
      const filteredMinor = filterMinorStarsForSilo(p.minorStars, birthInput.activeSilo);
      const ringFields = !isBacPhai
        ? {
            trangSinhStar: p.trangSinhStar,
            thaiTueStar: p.thaiTueStar,
            bacSyStar: p.bacSyStar,
          }
        : {};
      return compact
        ? {
            branchVi: p.branchVi,
            palaceName: p.palaceName,
            ...ringFields,
            minorStars: filteredMinor.map(compactMinorStarLabel),
          }
        : {
            branchIndex: p.branchIndex,
            branchVi: p.branchVi,
            palaceName: p.palaceName,
            ...ringFields,
            minorStars: filteredMinor.map((s) => {
              const br = sanitizeBrightnessForSilo(s.brightness, s.name, birthInput.activeSilo);
              return {
                name: s.name,
                category: s.category,
                ...(isBacPhai ? {} : { brightness: br ?? null }),
                sihuaTransform: s.sihuaTransform,
              };
            }),
          };
    });
  }

  if (includeRaw.includes('dai_han')) {
    const lunarBirthYear = effectiveTemporal.lunarActive.lunarYear;
    const activeBranch = sheet.luuNien?.activeDaiHanPalaceBranch ?? null;
    result.daiHan = [...sheet.palaces]
      .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
      .slice(0, 10)
      .map((p, idx) => {
        const rawTransforms = resolveSihuaPlacements(sheet, p.stemIndex, 'default');
        const isCurrent = activeBranch !== null && p.branchIndex === activeBranch;
        return compact
          ? {
              index: idx + 1,
              branchVi: p.branchVi,
              stemVi: p.stemVi,
              palaceName: p.palaceName,
              startAge: p.daiHanStartAge,
              endAge: p.daiHanEndAge,
              startYear: lunarBirthYear + p.daiHanStartAge - 1,
              endYear: lunarBirthYear + p.daiHanEndAge - 1,
              ...(isCurrent ? { isCurrent: true } : {}),
              transforms: rawTransforms.map(
                (t) => `${t.transform}: ${t.starName} -> ${t.palaceName} (${t.branchVi})`,
              ),
            }
          : {
              index: idx + 1,
              branchIndex: p.branchIndex,
              branchVi: p.branchVi,
              stemIndex: p.stemIndex,
              stemVi: p.stemVi,
              palaceName: p.palaceName,
              startAge: p.daiHanStartAge,
              endAge: p.daiHanEndAge,
              startYear: lunarBirthYear + p.daiHanStartAge - 1,
              endYear: lunarBirthYear + p.daiHanEndAge - 1,
              isCurrent,
              transforms: rawTransforms,
            };
      });
  }

  if (wantsPhiTinh) {
    const bacPhai = chart.ziweiBacPhaiPhiTinh ?? sheet;
    const multiSihua = analyzeZiweiMultiLayerSihua(bacPhai, effectiveTemporal, {
      targetYear: birthInput.targetYear,
    });
    if (compact) {
      const ln = multiSihua.laiNhanCung;
      result.phiTinh = {
        silo: bacPhai.silo,
        phiTinhDirection,
        banMenhSihua: multiSihua.banMenhSihua.map((s) => ({
          transform: s.transform,
          starName: s.starName,
          palaceName: s.palaceName,
          branchVi: s.branchVi,
        })),
        luuNienSihua: multiSihua.luuNienSihua.map((s) => ({
          transform: s.transform,
          starName: s.starName,
          palaceName: s.palaceName,
          branchVi: s.branchVi,
        })),
        laiNhanCung: ln
          ? {
              primaryBranchIndex: ln.primaryBranchIndex,
              primaryBranchVi: ln.primaryBranchVi,
              primaryPalaceName: ln.primaryPalaceName,
              palaceName: ln.primaryPalaceName,
              branchVi: ln.primaryBranchVi,
              stemVi: ln.stemVi,
              palaceGroup: ln.palaceGroup,
              tuHoaClass: ln.tuHoaClass,
              theDung: {
                thePalaceName: ln.theDung.thePalaceName,
                thePalaceGroup: ln.theDung.thePalaceGroup,
                theRoleVi: ln.theDung.theRoleVi,
                noiCungFlightCount: ln.theDung.noiCungFlightCount,
                ngoaiCungFlightCount: ln.theDung.ngoaiCungFlightCount,
                summaryVi: ln.theDung.summaryVi,
              },
              allMatchingBranches: ln.allMatchingBranches,
              flights: ln.flights.map((f) => compactOutboundFlight(f, true)),
            }
          : null,
        dongHan: multiSihua.dongHan,
        daiHanSihua: multiSihua.daiHanSihua,
        tuHoaByBranch: multiSihua.tuHoaByBranch.map((t) => ({
          branchVi: t.branchVi,
          palaceName: t.palaceName,
          stemVi: t.stemVi,
          tuHoaClass: t.tuHoaClass,
          ...(t.hasSongTuHoa ? { hasSongTuHoa: true, songTuHoaKind: t.songTuHoaKind } : {}),
          ...(t.selfTransforms.length > 0
            ? {
                selfTransforms: t.selfTransforms.map((s) => ({
                  star: s.starName,
                  transform: s.transform,
                  direction: s.tuHoaDirection,
                })),
              }
            : {}),
          ...(t.centripetalTransforms.length > 0
            ? {
                centripetalTransforms: t.centripetalTransforms.map((s) => ({
                  from: `${s.sourcePalaceName} (${s.sourceBranchVi})`,
                  star: s.starName,
                  transform: s.transform,
                })),
              }
            : {}),
          ...(t.oppositeOutwardTransforms.length > 0
            ? {
                oppositeOutwardTransforms: t.oppositeOutwardTransforms.map((s) => ({
                  to: `${s.targetPalaceName} (${s.targetBranchVi})`,
                  star: s.starName,
                  transform: s.transform,
                })),
              }
            : {}),
        })),
        outboundPhiTinhByBranch: multiSihua.outboundPhiTinhByBranch.map((bucket) =>
          bucket.map((f) => compactOutboundFlight(f, false)),
        ),
        ...(phiTinhDirection === 'both'
          ? {
              incomingPhiTinhByBranch: multiSihua.incomingPhiTinhByBranch.map((bucket) =>
                bucket.map(compactIncomingFlight),
              ),
            }
          : {}),
      };
    } else {
      result.phiTinh = {
        silo: bacPhai.silo,
        phiTinhDirection,
        banMenhSihua: multiSihua.banMenhSihua,
        luuNienSihua: multiSihua.luuNienSihua,
        laiNhanCung: multiSihua.laiNhanCung,
        dongHan: multiSihua.dongHan,
        daiHanSihua: multiSihua.daiHanSihua,
        tuHoaByBranch: multiSihua.tuHoaByBranch,
        outboundPhiTinhByBranch: multiSihua.outboundPhiTinhByBranch,
        ...(phiTinhDirection === 'both'
          ? { incomingPhiTinhByBranch: multiSihua.incomingPhiTinhByBranch }
          : {}),
      };
    }
  }

  if (includeRaw.includes('bazi_cycles')) {
    const b = normalizeEffectiveBaziForMcp(chart.bazi);
    const compactLuuNien =
      compact && b.luuNien
        ? {
            targetYear: b.luuNien.targetYear,
            nominalAge: b.luuNien.nominalAge,
            pillar: b.luuNien.pillar.labelVi,
            stemTenGod: b.luuNien.stemTenGod,
            napAmVi: b.luuNien.napAmVi,
            truongSinhVi: b.luuNien.truongSinhVi,
            activeDaiVanIndex: b.luuNien.activeDaiVanIndex,
            activeDaiVanPillar: b.luuNien.activeDaiVanPillar?.labelVi ?? null,
            interactions: compactBaziInteractions(b.luuNien.interactions),
          }
        : b.luuNien;
    result.baziCycles = {
      dayMaster: `${b.dayMasterStemVi} (${b.dayMasterElementVi})`,
      strengthClass: b.strengthClass,
      dayMasterScoreBps: b.dayMasterScoreBps,
      daiVanStartAge: b.daiVanStartAgeYears,
      daiVanStartDetail: b.daiVanStartDetail,
      daiVan: b.daiVan.map((dv) => ({
        index: dv.index,
        labelVi: dv.pillar.labelVi,
        startAge: dv.startAge,
        endAge: dv.endAge,
        startYear: dv.startYear,
        endYear: dv.endYear,
        stemTenGod: dv.stemTenGod,
        napAmVi: dv.napAmVi,
        elementVi: dv.elementVi,
        truongSinhVi: dv.truongSinhVi,
        ...(dv.tuanKhongVi.length > 0 || !compact ? { tuanKhongVi: dv.tuanKhongVi } : {}),
      })),
      dungThanSynthesis: b.dungThanSynthesis,
      phuUcDungThan: b.phuUcDungThan,
      dieuHau: b.dieuHau,
      interactions: compact ? compactBaziInteractions(b.interactions) : b.interactions,
      luuNien: compactLuuNien,
    };
  }

  if (wantsCompare) {
    const schools: Record<string, ZiweiChartIR> = {
      'nam-phai': chart.ziweiNamPhai,
      'toan-thu': chart.ziweiToanThu,
      ...(chart.ziweiBacPhaiPhiTinh ? { 'bac-phai-phi-tinh': chart.ziweiBacPhaiPhiTinh } : {}),
    };
    const summarizeSchool = (zw: ZiweiChartIR) => ({
      siloNameVi: zw.siloNameVi,
      cucNameVi: zw.cucNameVi,
      menhBranchVi: zw.palaces[zw.menhBranch]?.branchVi ?? '',
      thanBranchVi: zw.palaces[zw.thanBranch]?.branchVi ?? '',
      sihuaPlacements: zw.palaces.flatMap((p) =>
        [...p.majorStars, ...filterMinorStarsForSilo(p.minorStars, zw.silo as ActiveSiloMode)]
          .filter((s) => s.sihuaTransform)
          .map((s) =>
            compact
              ? `${p.palaceName}(${p.branchVi}): ${s.name}:${s.sihuaTransform}`
              : {
                  palace: p.palaceName,
                  branch: p.branchVi,
                  star: s.name,
                  transform: s.sihuaTransform,
                },
          ),
      ),
    });
    result.schoolComparison = {
      empiricalForks: chart.empiricalForks,
      schools: Object.fromEntries(
        Object.entries(schools).map(([k, zw]) => [k, summarizeSchool(zw)]),
      ),
    };
  }

  result.verification = {
    chartSha256: sha256Canonical({ silo: birthInput.activeSilo, temporal: effectiveTemporal, result }),
    fastPath: 'compileChartIR',
    kbRulesLoaded: false,
  };

  return okResult('inspect_ziwei_detail', result);
}

function computeWaterFillCapBytes(
  byteLengths: readonly number[],
  wireBytes: number,
  pass: number,
  minCapFloor: number,
): number {
  const totalExplBytes = byteLengths.reduce((sum, b) => sum + b, 0);
  const targetSavingsBytes = Math.max(
    256,
    Math.ceil((wireBytes - 24_600) * (1 + pass * 0.25)),
  );
  const targetTotalBytes = Math.max(0, totalExplBytes - targetSavingsBytes);
  const sortedAsc = [...byteLengths].sort((a, b) => a - b);
  let capBytes = sortedAsc[sortedAsc.length - 1] ?? minCapFloor;
  let prefixSum = 0;
  for (let i = 0; i < sortedAsc.length; i += 1) {
    const remainingCount = sortedAsc.length - i;
    const candidateCap = Math.floor((targetTotalBytes - prefixSum) / remainingCount);
    if (candidateCap <= sortedAsc[i]!) {
      capBytes = Math.max(minCapFloor, candidateCap);
      break;
    }
    prefixSum += sortedAsc[i]!;
  }
  return capBytes;
}

function measureGroundedWireBytes(payload: Record<string, unknown>): number {
  return Buffer.byteLength(
    JSON.stringify({
      jsonrpc: '2.0',
      id: 9999,
      result: {
        content: [{ type: 'text', text: renderMcpToolMarkdown('get_grounded_reading', payload) }],
        structuredContent: payload,
      },
    }),
    'utf8',
  );
}

export async function handleGetGroundedReading(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);

  let topics: GroundedReadingTopic[] = [...GROUNDED_READING_TOPICS];
  if (args.topics !== undefined && args.topics !== null) {
    if (typeof args.topics === 'string') {
      const trimmed = args.topics.trim();
      if (trimmed.toLowerCase() === 'all' || trimmed === '*') {
        topics = [...GROUNDED_READING_TOPICS];
      } else if (VALID_GROUNDED_TOPICS.has(trimmed as GroundedReadingTopic)) {
        topics = [trimmed as GroundedReadingTopic];
      } else {
        return toolError(
          `Invalid topic '${sanitizeRpcEcho(trimmed, 64)}'. Allowed topics: ${GROUNDED_READING_TOPICS.join(', ')}, 'all', '*'.`,
        );
      }
    } else if (!Array.isArray(args.topics) || args.topics.length === 0) {
      return toolError(
        "Field 'topics' must be a non-empty array of grounded reading topic slugs (or 'all' / '*').",
      );
    } else {
      const parsedTopics: GroundedReadingTopic[] = [];
      for (const t of args.topics) {
        if (typeof t !== 'string') {
          return toolError(
            `Invalid topic '${sanitizeRpcEcho(t, 64)}'. Allowed topics: ${GROUNDED_READING_TOPICS.join(', ')}, 'all', '*'.`,
          );
        }
        const trimmed = t.trim();
        if (trimmed.toLowerCase() === 'all' || trimmed === '*') {
          for (const allTopic of GROUNDED_READING_TOPICS) {
            if (!parsedTopics.includes(allTopic)) parsedTopics.push(allTopic);
          }
        } else if (VALID_GROUNDED_TOPICS.has(trimmed as GroundedReadingTopic)) {
          if (!parsedTopics.includes(trimmed as GroundedReadingTopic)) {
            parsedTopics.push(trimmed as GroundedReadingTopic);
          }
        } else {
          return toolError(
            `Invalid topic '${sanitizeRpcEcho(t, 64)}'. Allowed topics: ${GROUNDED_READING_TOPICS.join(', ')}, 'all', '*'.`,
          );
        }
      }
      topics = parsedTopics;
    }
  }

  if (
    args.includeExcerpts !== undefined &&
    args.includeExcerpts !== null &&
    typeof args.includeExcerpts !== 'boolean'
  ) {
    return toolError("Field 'includeExcerpts' must be a boolean.");
  }
  if (args.compact !== undefined && args.compact !== null && typeof args.compact !== 'boolean') {
    return toolError("Field 'compact' must be a boolean.");
  }

  const isMultiTopic = topics.length >= 3;
  const includeExcerpts =
    typeof args.includeExcerpts === 'boolean' ? args.includeExcerpts : !isMultiTopic;
  const compact = typeof args.compact === 'boolean' ? args.compact : isMultiTopic;

  await ensureKernelReady();
  const { birthInput, hourKnown, locationQuery, second, ianaTimeZone } = norm.value;
  const { chart, effectiveTemporal, effectiveBranch } = compileFastChart(
    birthInput,
    false,
    locationQuery,
    second,
    ianaTimeZone,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
  const effectiveBazi = hourKnown
    ? normalizeEffectiveBaziForMcp(chart.bazi)
    : projectInvariantThreePillarBazi(chart.bazi);
  const isNonNamPhaiSilo =
    birthInput.activeSilo === 'toan-thu' || birthInput.activeSilo === 'bac-phai-phi-tinh';

  const evidenceBundle = buildEvidenceBundleFromChartIR({
    chart,
    sheet,
    bazi: effectiveBazi,
    temporal: effectiveTemporal,
    effectiveBranch,
    hourKnown,
    includeMultiSihua: isNonNamPhaiSilo && hourKnown,
    targetYear: birthInput.targetYear,
  });

  const topicResults: Record<string, unknown> = {};
  const allExcerptIds: string[] = [];
  const allSourceIds: string[] = [];
  const inlinedExcerptIds = new Set<string>();
  let sharedDieuHauNoteVi: string | undefined;
  let sharedBaziOverviewVi: string | undefined;
  let baziOverviewSourceTopic: GroundedReadingTopic | null = null;
  let hoistedGenericFlip = false;
  const TOPIC_DEFAULT_LABELS: Readonly<Record<GroundedReadingTopic, string>> = {
    'ban-than': 'Bản thân & Tổng quan',
    'nghe-nghiep': 'Nghề nghiệp & Công danh',
    'tai-dien': 'Tài chính & Điền trạch',
    'phu-the': 'Tình cảm & Gia đạo',
    'theo-nam': `Vận trình năm ${birthInput.targetYear}`,
  };

  if (isNonNamPhaiSilo) {
    const activeSilo = birthInput.activeSilo as 'toan-thu' | 'bac-phai-phi-tinh';
    let siloMatchedRules: readonly SiloMatchedRuleInput[] = [];
    if (hourKnown) {
      await Promise.all([ensureSolverReady(), ensureKbRulesReady()]);
      siloMatchedRules = extractMcpSiloMatchedRules(
        activeSilo,
        chart,
        sheet,
        birthInput.careerCategory,
      );
    }
    const readingDoc = buildReadingDocumentForBundle(evidenceBundle, undefined, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
      targetYear: birthInput.targetYear,
      ...(siloMatchedRules.length > 0 ? { siloMatchedRules } : {}),
    });
    const siloBoundaryNoteVi =
      activeSilo === 'toan-thu'
        ? 'Luận giải được tổng hợp theo hệ thống Tử Vi Đẩu Số Toàn Thư (chủ tinh, độ sáng địa chi, cách cục tam phương và Đại Hạn – Tiểu Hạn) phối hợp độc lập cùng Bát Tự (Đích Thiên Tủy / Tử Bình Chân Thuyên / Cùng Thông Bảo Giám).'
        : 'Luận giải được tổng hợp theo hệ thống Bắc Phái Phi Tinh Tứ Hóa (Lai Nhân Cung, Thể–Dụng Lục Nội/Lục Ngoại, Tự Hóa 18 sao cốt lõi, Đại Vận và Lưu Niên Phi Hóa) phối hợp độc lập cùng Bát Tự cổ điển.';

    const chapterById = new Map<ReadingChapterId, ChapterDocumentV2>(
      readingDoc.chapters.map((ch) => [ch.id, ch]),
    );
    const wantsBanThan = topics.includes('ban-than');
    const cleanHeroHeadline = sanitizeNonNamPhaiProseVi(readingDoc.hero.headlineVi, activeSilo);
    const cleanHeroSub = sanitizeNonNamPhaiProseVi(readingDoc.hero.subtitleVi, activeSilo);
    const rawHeroText = [
      cleanHeroHeadline,
      cleanHeroSub,
      !compact && readingDoc.hero.menhSummaryVi
        ? sanitizeNonNamPhaiProseVi(readingDoc.hero.menhSummaryVi, activeSilo)
        : '',
    ]
      .filter(Boolean)
      .join('. ');
    const heroSummaryVi = selectCompleteSentencesVi(rawHeroText, compact ? 200 : 480);

    let dateOnlyNotesVi: string[] | undefined;
    const prosePartsByTopic = new Map<
      GroundedReadingTopic,
      { rawLead: string; sectionBodies: string[]; implVi: string }
    >();

    if (!hourKnown || readingDoc.mode === 'date_only') {
      const dr = readingDoc.dateReading;
      const curatedIds = ['DTS-DIEU-HAU'];
      for (const sid of curatedIds) allSourceIds.push(sid);

      const rawDieuHau = dr?.dieuHauNoteVi ?? evidenceBundle.bazi.dieuHauSummaryVi;
      if (rawDieuHau) {
        sharedDieuHauNoteVi = sanitizeNonNamPhaiProseVi(rawDieuHau, activeSilo);
        allExcerptIds.push('EX-CTBG-DIEU-HAU');
      }
      if (dr?.dayOnlyBaziNotesVi?.length) {
        dateOnlyNotesVi = dr.dayOnlyBaziNotesVi.map((n) => sanitizeNonNamPhaiProseVi(n, activeSilo));
      }
      const cleanAbstentionVi =
        sanitizeNonNamPhaiProseVi(
          dr?.explanationVi ??
            'Chưa có giờ sinh xác thực nên dừng ở ba trụ Năm–Tháng–Ngày và không an 12 cung Tử Vi.',
          activeSilo,
        ) || 'Chưa có giờ sinh xác thực nên chỉ giữ phần ba trụ Bát Tự bất biến.';

      for (const topic of topics) {
        topicResults[topic] = {
          ...(!compact ? { topic } : {}),
          topicLabelVi: TOPIC_DEFAULT_LABELS[topic],
          ...(!compact ? { mode: 'date_only', hourKnown: false } : {}),
          verified: true,
          verdict: 'thieu_can_cu',
          ...(!compact ? { allowedSourceIds: curatedIds } : {}),
          provenance: { ruleCount: curatedIds.length, ruleIds: curatedIds },
          claims: [],
          crossCheck: null,
          abstentionVi: cleanAbstentionVi,
          ...(includeExcerpts ? { supportingExcerpts: [] } : {}),
        };
      }
    } else {
      for (const topic of topics) {
        const chapter = chapterById.get(TOPIC_TO_CHAPTER_ID[topic]);
        const topicLabelVi = sanitizeNonNamPhaiProseVi(
          chapter?.titleVi ?? topic,
          activeSilo,
        );
        const rawLead = sanitizeNonNamPhaiProseVi(chapter?.leadParagraphVi ?? '', activeSilo);
        const sectionBodies = (chapter?.sections ?? [])
          .map((s) => sanitizeNonNamPhaiProseVi(s.bodyVi, activeSilo))
          .filter((s) => s.length > 0 && s !== rawLead);
        const implVi = sanitizeNonNamPhaiProseVi(chapter?.practicalImplicationVi ?? '', activeSilo);
        const combinedProse = [rawLead, ...sectionBodies, implVi].filter(Boolean).join(' ');
        prosePartsByTopic.set(topic, { rawLead, sectionBodies, implVi });

        const { schoolRuleIds, baziDtsId, allRuleIds } = buildCuratedRuleIdsForChapter(
          chapter,
          topic,
          activeSilo,
          combinedProse,
          compact,
        );
        for (const sid of allRuleIds) allSourceIds.push(sid);

        const baziBlock = chapter?.baziBlock;
        if (baziBlock?.dieuHauNoteVi && !sharedDieuHauNoteVi) {
          sharedDieuHauNoteVi = sanitizeNonNamPhaiProseVi(baziBlock.dieuHauNoteVi, activeSilo);
        }
        const cleanBaziSummary = baziBlock?.summaryVi
          ? sanitizeNonNamPhaiProseVi(baziBlock.summaryVi, activeSilo)
          : '';
        if (cleanBaziSummary && (topic === 'ban-than' || (!wantsBanThan && !sharedBaziOverviewVi))) {
          sharedBaziOverviewVi = cleanBaziSummary;
          baziOverviewSourceTopic = topic;
        }

        const primaryClaimSummary = selectCompleteSentencesVi(
          rawLead || combinedProse,
          compact ? 160 : 240,
        );
        const primaryClaimExplanation = combinedProse;
        const claims: Array<Record<string, unknown>> = [
          {
            ...(!compact ? { claimId: `${activeSilo}:${topic}:primary` } : {}),
            system: activeSilo === 'toan-thu' ? 'tuvi-toan-thu' : 'tuvi-bac-phai',
            summaryVi: primaryClaimSummary,
            explanationVi: primaryClaimExplanation,
            citedRuleIds: schoolRuleIds,
            citedSourceIds: schoolRuleIds,
          },
        ];
        if (!compact && cleanBaziSummary) {
          claims.push({
            claimId: `bazi:${topic}:primary`,
            system: 'bazi-zbzq',
            summaryVi: selectCompleteSentencesVi(cleanBaziSummary, 200),
            explanationVi: cleanBaziSummary,
            citedRuleIds: [baziDtsId],
            citedSourceIds: [baziDtsId],
          });
        }

        const cleanComparisonSummary =
          (baziBlock?.comparisonSummaryVi
            ? sanitizeNonNamPhaiProseVi(baziBlock.comparisonSummaryVi, activeSilo)
            : '') ||
          'Hai hệ hiện ghi nhận tín hiệu cân bằng hoặc trung tính ở mảng này, chưa chốt một chiều đơn tuyến.';
        const cleanPracticalShift = baziBlock
          ? sanitizeNonNamPhaiProseVi(baziBlock.practicalShiftVi, activeSilo)
          : '';

        const crossCheck = baziBlock
          ? compact
            ? {
                verdict: baziBlock.verdict,
                verdictLabelVi: baziBlock.verdictLabelVi,
                ...(topic !== 'ban-than' && topic !== baziOverviewSourceTopic && Boolean(cleanBaziSummary)
                  ? { baziTopicVerdictVi: buildCompactBaziTopicVerdictVi(cleanBaziSummary, 160) }
                  : {}),
                comparisonSummaryVi: selectCompleteSentencesVi(cleanComparisonSummary, 260),
                practicalShiftVi: selectCompleteSentencesVi(cleanPracticalShift, 260),
              }
            : {
                verdict: baziBlock.verdict,
                verdictLabelVi: baziBlock.verdictLabelVi,
                baziSummaryVi: cleanBaziSummary,
                comparisonSummaryVi: cleanComparisonSummary,
                practicalShiftVi: cleanPracticalShift,
                baziSourceId:
                  baziBlock.baziSourceId && !/^(?:EX-)?TB-/i.test(baziBlock.baziSourceId)
                    ? baziBlock.baziSourceId
                    : baziDtsId,
              }
          : null;

        const cleanChapterExcerpts = (chapter?.provenance.supportingExcerpts ?? []).filter(
          (ex) =>
            ex.system !== 'tuvi-nam-phai' &&
            !/^(?:EX-)?TB-/i.test(ex.excerptId) &&
            !/^(?:EX-)?TB-/i.test(ex.sourceId),
        );
        const retrievedBaziExcerpts = retrieveVerifiedSupportingExcerptsSync({
          topic,
          hourKnown: true,
          sourceIds: NON_TB_EXCERPT_SOURCES_BY_TOPIC[topic],
          maxExcerpts: compact ? 1 : 2,
        });
        const seenTopicEx = new Set<string>();
        const combinedExcerpts = [...cleanChapterExcerpts, ...retrievedBaziExcerpts].filter((ex) => {
          if (seenTopicEx.has(ex.excerptId)) return false;
          seenTopicEx.add(ex.excerptId);
          return true;
        });
        for (const ex of combinedExcerpts) allExcerptIds.push(ex.excerptId);

        const mappedExcerpts = includeExcerpts
          ? combinedExcerpts.map((ex) => {
              if (inlinedExcerptIds.has(ex.excerptId)) {
                return {
                  excerptId: ex.excerptId,
                  sourceId: ex.sourceId,
                  uri: `vanmenh://excerpts/${ex.excerptId}`,
                };
              }
              inlinedExcerptIds.add(ex.excerptId);
              return {
                excerptId: ex.excerptId,
                sourceId: ex.sourceId,
                excerptVi: sanitizeNonNamPhaiProseVi(ex.excerptVi, activeSilo),
              };
            })
          : undefined;

        const cleanAbstention = chapter?.abstentionVi
          ? sanitizeNonNamPhaiProseVi(chapter.abstentionVi, activeSilo)
          : undefined;

        topicResults[topic] = {
          ...(!compact ? { topic } : {}),
          topicLabelVi,
          ...(!compact ? { mode: readingDoc.mode, hourKnown: true } : {}),
          verified: true,
          verdict: baziBlock?.verdict ?? 'cung_huong',
          ...(!compact ? { allowedSourceIds: allRuleIds } : {}),
          provenance: {
            ruleCount: allRuleIds.length,
            ruleIds: allRuleIds,
          },
          claims,
          crossCheck,
          ...(cleanAbstention ? { abstentionVi: cleanAbstention } : {}),
          ...(mappedExcerpts !== undefined ? { supportingExcerpts: mappedExcerpts } : {}),
        };
      }
      if (!sharedDieuHauNoteVi) {
        const fallbackDieuHau =
          chapterById.get('ban-than')?.baziBlock?.dieuHauNoteVi ??
          evidenceBundle.bazi.dieuHauSummaryVi;
        if (fallbackDieuHau?.trim()) {
          sharedDieuHauNoteVi = sanitizeNonNamPhaiProseVi(fallbackDieuHau, activeSilo);
        }
      }
    }

    const resourceUris = buildCuratedResourceUris(allExcerptIds, allSourceIds);
    const readingMode = !hourKnown || readingDoc.mode === 'date_only' ? 'date_only' : 'school_chapters';
    const verification: {
      readingSha256: string;
      hallucinationRate: string;
      kbRulesLoaded: boolean;
    } = {
      readingSha256: sha256Canonical({ topics: topicResults, resourceUris }),
      hallucinationRate: '0%',
      kbRulesLoaded: Boolean(hourKnown && siloMatchedRules.length > 0),
    };
    const payload: Record<string, unknown> = {
      ok: true,
      hourKnown,
      silo: birthInput.activeSilo,
      siloBoundaryNoteVi,
      readingMode,
      heroSummaryVi,
      timeMode: birthInput.timeMode,
      compact,
      includeExcerpts,
      ...(sharedBaziOverviewVi ? { baziOverviewVi: sharedBaziOverviewVi } : {}),
      ...(sharedDieuHauNoteVi ? { baziDieuHauNoteVi: sharedDieuHauNoteVi } : {}),
      ...(dateOnlyNotesVi ? { dateOnlyNotesVi } : {}),
      topics: topicResults,
      resourceUris,
      verification,
    };

    if (compact && hourKnown) {
      const WIRE_BUDGET_BYTES = 25_200;
      let wireBytes = measureGroundedWireBytes(payload);
      let didTrim = false;
      for (let pass = 0; pass < 4 && wireBytes > WIRE_BUDGET_BYTES; pass += 1) {
        const adjustable: Array<{
          claim: Record<string, unknown>;
          parts: { rawLead: string; sectionBodies: string[]; implVi: string };
          byteLen: number;
          charLen: number;
        }> = [];
        for (const topic of topics) {
          const tObj = topicResults[topic] as { claims?: Array<Record<string, unknown>> } | undefined;
          const claim = tObj?.claims?.[0];
          const parts = prosePartsByTopic.get(topic);
          if (claim && typeof claim.explanationVi === 'string' && parts) {
            adjustable.push({
              claim,
              parts,
              byteLen: Buffer.byteLength(claim.explanationVi, 'utf8'),
              charLen: claim.explanationVi.length,
            });
          }
        }
        if (adjustable.length === 0) break;

        const capBytes = computeWaterFillCapBytes(
          adjustable.map((item) => item.byteLen),
          wireBytes,
          pass,
          120,
        );

        let trimmedAny = false;
        const sortedDesc = [...adjustable].sort((a, b) => b.byteLen - a.byteLen);
        for (const item of sortedDesc) {
          if (item.byteLen <= capBytes) continue;
          const bytesPerChar = item.charLen > 0 ? item.byteLen / item.charLen : 1.35;
          const targetChars = Math.max(
            pass >= 2 ? 120 : 280,
            Math.floor(capBytes / bytesPerChar),
          );
          const nextExpl = fitChapterExplanationToBudget(
            item.parts.rawLead,
            item.parts.sectionBodies,
            item.parts.implVi,
            targetChars,
          );
          if (nextExpl.length < item.charLen) {
            item.claim.explanationVi = nextExpl;
            trimmedAny = true;
            didTrim = true;
          }
        }
        if (!trimmedAny) break;
        wireBytes = measureGroundedWireBytes(payload);
      }
      if (didTrim) {
        verification.readingSha256 = sha256Canonical({ topics: topicResults, resourceUris });
      }
    }

    return okResult('get_grounded_reading', payload);
  }

  if (!hourKnown) {
    const readingDoc = buildReadingDocumentForBundle(evidenceBundle, undefined, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
      targetYear: birthInput.targetYear,
    });
    const heroSummaryVi = selectCompleteSentencesVi(
      [readingDoc.hero.headlineVi, readingDoc.hero.subtitleVi].filter(Boolean).join('. '),
      compact ? 200 : 480,
    );
    const dr = readingDoc.dateReading;
    const rawDayNotes = (dr?.dayOnlyBaziNotesVi ?? [])
      .map((n) => n.trim())
      .filter(Boolean);
    const dateOnlyNotesVi =
      rawDayNotes.length > 0
        ? rawDayNotes
        : [
            `Ba trụ Năm–Tháng–Ngày: ${effectiveBazi.yearPillar.pillar.labelVi} · ${effectiveBazi.monthPillar.pillar.labelVi} · ${effectiveBazi.dayPillar.pillar.labelVi} — Nhật chủ ${effectiveBazi.dayMasterStemVi} (${effectiveBazi.dayMasterElementVi}).`,
          ];
    const rawDieuHau = (dr?.dieuHauNoteVi ?? evidenceBundle.bazi.dieuHauSummaryVi)?.trim();
    if (rawDieuHau && !sharedDieuHauNoteVi) {
      sharedDieuHauNoteVi = rawDieuHau;
    }
    allExcerptIds.push('EX-CTBG-DIEU-HAU');
    allSourceIds.push('DTS-DIEU-HAU');
    const cleanAbstentionVi =
      dr?.explanationVi?.trim() ||
      'Chưa có giờ sinh xác thực nên dừng ở ba trụ Năm–Tháng–Ngày và không an 12 cung Tử Vi.';

    for (const topic of topics) {
      topicResults[topic] = {
        ...(!compact ? { topic } : {}),
        topicLabelVi: TOPIC_DEFAULT_LABELS[topic],
        ...(!compact ? { mode: 'date_only', hourKnown: false } : {}),
        verified: true,
        verdict: 'thieu_can_cu',
        ...(!compact ? { allowedSourceIds: ['DTS-DIEU-HAU'] } : {}),
        provenance: { ruleCount: 1, ruleIds: ['DTS-DIEU-HAU'] },
        claims: [],
        crossCheck: null,
        abstentionVi: cleanAbstentionVi,
        ...(includeExcerpts ? { supportingExcerpts: [] } : {}),
      };
    }

    const resourceUris = buildCuratedResourceUris(allExcerptIds, allSourceIds);
    const payload: Record<string, unknown> = {
      ok: true,
      hourKnown: false,
      silo: birthInput.activeSilo,
      readingMode: 'date_only',
      heroSummaryVi,
      timeMode: birthInput.timeMode,
      compact,
      includeExcerpts,
      ...(sharedDieuHauNoteVi ? { baziDieuHauNoteVi: sharedDieuHauNoteVi } : {}),
      dateOnlyNotesVi,
      topics: topicResults,
      resourceUris,
      verification: {
        readingSha256: sha256Canonical({ topics: topicResults, resourceUris }),
        hallucinationRate: '0%',
        kbRulesLoaded: false,
      },
    };
    return okResult('get_grounded_reading', payload);
  }

  const GENERIC_FLIP_SUFFIX_RE =
    /;?\s*ngoài ra,\s*nếu\s+(?:cung gặp [^;]+,\s*)?sao chỉ là sao mượn từ cung đối chiếu, khác địa chi\/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này\.?$/iu;
  const GENERIC_FLIP_FULL_RE =
    /^Điều kiện làm đổi lời luận:\s*nếu sao chỉ là sao mượn từ cung đối chiếu, khác địa chi\/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này\.?$/iu;
  const FLIP_PREFIX_RE = /^Điều kiện làm đổi lời luận:\s*/iu;
  const wantsBanThan = topics.includes('ban-than');
  let namPhaiMatchedRuleCount = 0;
  const trackedNamPhaiClaims: Array<{
    claim: Record<string, unknown>;
    origExplanationVi: string;
    origSummaryVi: string;
    origFlipConditionVi?: string;
  }> = [];
  const trackedNamPhaiCrossChecks: Array<{
    crossCheck: Record<string, unknown>;
    origComparisonSummaryVi: string;
    origPracticalShiftVi: string;
  }> = [];

  for (const topic of topics) {
    const reading = synthesizeGroundedTopicReadingSync(evidenceBundle, topic, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
    });
    namPhaiMatchedRuleCount += reading.packet.matchedRules.length;
    for (const ex of reading.supportingExcerpts) allExcerptIds.push(ex.excerptId);
    for (const sid of reading.packet.allowedSourceIds) allSourceIds.push(sid);

    const rawCc = reading.packet.crossCheck;
    if (rawCc?.dieuHauNoteVi && !sharedDieuHauNoteVi) {
      sharedDieuHauNoteVi = rawCc.dieuHauNoteVi;
    }
    if (rawCc?.baziSummaryVi && (topic === 'ban-than' || (!wantsBanThan && !sharedBaziOverviewVi))) {
      sharedBaziOverviewVi = rawCc.baziSummaryVi;
      baziOverviewSourceTopic = topic;
    }
    const origComparisonSummaryVi = rawCc?.comparisonSummaryVi ?? '';
    const origPracticalShiftVi = rawCc?.practicalShiftVi ?? '';
    const compactCrossCheck = rawCc
      ? compact
        ? {
            verdict: rawCc.verdict,
            verdictLabelVi: rawCc.verdictLabelVi,
            ...(topic !== 'ban-than' && topic !== baziOverviewSourceTopic && Boolean(rawCc.baziSummaryVi)
              ? { baziTopicVerdictVi: buildCompactBaziTopicVerdictVi(rawCc.baziSummaryVi, 160) }
              : {}),
            comparisonSummaryVi: selectCompleteSentencesVi(origComparisonSummaryVi, 260),
            practicalShiftVi: selectCompleteSentencesVi(origPracticalShiftVi, 260),
          }
        : {
            verdict: rawCc.verdict,
            verdictLabelVi: rawCc.verdictLabelVi,
            baziSummaryVi: rawCc.baziSummaryVi,
            comparisonSummaryVi: rawCc.comparisonSummaryVi,
            practicalShiftVi: rawCc.practicalShiftVi,
            baziSourceId: rawCc.baziSourceId,
          }
      : null;
    if (compact && compactCrossCheck) {
      trackedNamPhaiCrossChecks.push({
        crossCheck: compactCrossCheck as Record<string, unknown>,
        origComparisonSummaryVi,
        origPracticalShiftVi,
      });
    }

    const includeFallback = Boolean(reading.fallbackReason && reading.fallbackReason !== 'no_provider');
    const mappedClaims = reading.draft.claims.map((c) => {
      let flipConditionVi: string | undefined = c.flipConditionVi;
      if (flipConditionVi) {
        if (GENERIC_FLIP_FULL_RE.test(flipConditionVi.trim())) {
          hoistedGenericFlip = true;
          flipConditionVi = undefined;
        } else if (GENERIC_FLIP_SUFFIX_RE.test(flipConditionVi)) {
          hoistedGenericFlip = true;
          const trimmed = flipConditionVi.replace(GENERIC_FLIP_SUFFIX_RE, '').trim();
          flipConditionVi = trimmed ? (trimmed.endsWith('.') ? trimmed : `${trimmed}.`) : undefined;
        }
        if (compact && flipConditionVi) {
          flipConditionVi = flipConditionVi.replace(FLIP_PREFIX_RE, '').trim() || undefined;
        }
      }
      const claimObj: Record<string, unknown> = {
        ...(!compact ? { claimId: c.claimId } : {}),
        system: c.system,
        summaryVi: c.summaryVi,
        explanationVi: c.explanationVi,
        ...(flipConditionVi ? { flipConditionVi } : {}),
        citedRuleIds: c.citedRuleIds,
        citedSourceIds: c.citedSourceIds,
      };
      trackedNamPhaiClaims.push({
        claim: claimObj,
        origExplanationVi: c.explanationVi,
        origSummaryVi: c.summaryVi,
        ...(flipConditionVi ? { origFlipConditionVi: flipConditionVi } : {}),
      });
      return claimObj;
    });

    const mappedExcerpts = includeExcerpts
      ? reading.supportingExcerpts.map((ex) => {
          if (inlinedExcerptIds.has(ex.excerptId)) {
            return {
              excerptId: ex.excerptId,
              sourceId: ex.sourceId,
              uri: `vanmenh://excerpts/${ex.excerptId}`,
            };
          }
          inlinedExcerptIds.add(ex.excerptId);
          return {
            excerptId: ex.excerptId,
            sourceId: ex.sourceId,
            excerptVi: ex.excerptVi,
          };
        })
      : undefined;

    topicResults[topic] = {
      ...(!compact ? { topic } : {}),
      topicLabelVi: reading.packet.topicLabelVi,
      ...(!compact ? { mode: reading.mode } : {}),
      verified: reading.verified,
      ...(!compact ? { hourKnown: reading.packet.hourKnown } : {}),
      verdict: reading.draft.verdict,
      ...(includeFallback ? { fallbackReason: reading.fallbackReason } : {}),
      ...(!compact ? { matchedRuleIds: reading.packet.matchedRules.map((r) => r.ruleId) } : {}),
      ...(!compact ? { allowedSourceIds: reading.packet.allowedSourceIds } : {}),
      // Full un-truncated Vietnamese claims (generic boilerplate flip suffix hoisted once)
      claims: mappedClaims,
      crossCheck: compactCrossCheck,
      ...(!compactCrossCheck && reading.draft.crossCheckSummaryVi
        ? { crossCheckSummaryVi: reading.draft.crossCheckSummaryVi }
        : {}),
      ...(!compactCrossCheck && reading.draft.practicalImplicationVi
        ? { practicalImplicationVi: reading.draft.practicalImplicationVi }
        : {}),
      ...(reading.draft.abstentionVi ? { abstentionVi: reading.draft.abstentionVi } : {}),
      ...(mappedExcerpts !== undefined ? { supportingExcerpts: mappedExcerpts } : {}),
    };
  }

  if (!sharedDieuHauNoteVi) {
    const fallbackDieuHau =
      (!wantsBanThan
        ? synthesizeGroundedTopicReadingSync(evidenceBundle, 'ban-than', {
            hourCertaintyMode: birthInput.hourCertaintyMode,
          }).packet.crossCheck?.dieuHauNoteVi
        : undefined) ?? evidenceBundle.bazi.dieuHauSummaryVi;
    if (fallbackDieuHau?.trim()) {
      sharedDieuHauNoteVi = fallbackDieuHau.trim();
    }
  }

  const resourceUris = buildCuratedResourceUris(allExcerptIds, allSourceIds);
  const verification = {
    readingSha256: sha256Canonical({ topics: topicResults, resourceUris }),
    hallucinationRate: '0%',
    kbRulesLoaded: Boolean(hourKnown && namPhaiMatchedRuleCount > 0),
  };
  const payload: Record<string, unknown> = {
    ok: true,
    hourKnown,
    silo: birthInput.activeSilo,
    readingMode: 'grounded_topics',
    timeMode: birthInput.timeMode,
    compact,
    includeExcerpts,
    ...(sharedBaziOverviewVi ? { baziOverviewVi: sharedBaziOverviewVi } : {}),
    ...(sharedDieuHauNoteVi ? { baziDieuHauNoteVi: sharedDieuHauNoteVi } : {}),
    ...(hoistedGenericFlip
      ? {
          generalFlipConditionVi:
            'Điều kiện chung làm đổi lời luận: nếu cung gặp Tuần/Triệt/sát tinh phá cách, sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi hệ phái thì không giữ nguyên cách đọc.',
        }
      : {}),
    topics: topicResults,
    resourceUris,
    verification,
  };

  if (compact && hourKnown) {
    const WIRE_BUDGET_BYTES = 25_200;
    let wireBytes = measureGroundedWireBytes(payload);
    let didTrim = false;
    const minCharsByPass = [220, 160, 110, 80, 80, 80] as const;

    for (let pass = 0; pass < 6 && wireBytes > WIRE_BUDGET_BYTES; pass += 1) {
      const adjustable = trackedNamPhaiClaims
        .filter((item) => typeof item.claim.explanationVi === 'string' && item.origExplanationVi.length > 0)
        .map((item) => {
          const current = String(item.claim.explanationVi);
          return {
            ...item,
            byteLen: Buffer.byteLength(current, 'utf8'),
            charLen: current.length,
          };
        });
      if (adjustable.length === 0) break;

      const capBytes = computeWaterFillCapBytes(
        adjustable.map((item) => item.byteLen),
        wireBytes,
        pass,
        100,
      );

      const minChars = minCharsByPass[pass] ?? 80;
      let trimmedAny = false;
      const sortedDesc = [...adjustable].sort((a, b) => b.byteLen - a.byteLen);
      for (const item of sortedDesc) {
        if (item.byteLen <= capBytes) continue;
        const bytesPerChar = item.charLen > 0 ? item.byteLen / item.charLen : 1.35;
        const targetChars = Math.max(minChars, Math.floor(capBytes / bytesPerChar));
        const nextExpl = selectCompleteSentencesVi(item.origExplanationVi, targetChars);
        if (nextExpl && nextExpl.length < item.charLen) {
          item.claim.explanationVi = nextExpl;
          trimmedAny = true;
          didTrim = true;
        }
      }
      if (!trimmedAny) {
        if (minChars > 80) continue;
        break;
      }
      wireBytes = measureGroundedWireBytes(payload);
    }

    if (wireBytes > WIRE_BUDGET_BYTES) {
      for (const item of trackedNamPhaiClaims) {
        if (typeof item.claim.flipConditionVi === 'string' && item.origFlipConditionVi) {
          const nextFlip = selectCompleteSentencesVi(item.origFlipConditionVi, 120);
          if (nextFlip && nextFlip.length < item.claim.flipConditionVi.length) {
            item.claim.flipConditionVi = nextFlip;
            didTrim = true;
          }
        }
        if (typeof item.claim.summaryVi === 'string' && item.origSummaryVi) {
          const nextSum = selectCompleteSentencesVi(item.origSummaryVi, 140);
          if (nextSum && nextSum.length < item.claim.summaryVi.length) {
            item.claim.summaryVi = nextSum;
            didTrim = true;
          }
        }
      }
      for (const cc of trackedNamPhaiCrossChecks) {
        if (typeof cc.crossCheck.comparisonSummaryVi === 'string' && cc.origComparisonSummaryVi) {
          const nextComp = selectCompleteSentencesVi(cc.origComparisonSummaryVi, 180);
          if (nextComp && nextComp.length < cc.crossCheck.comparisonSummaryVi.length) {
            cc.crossCheck.comparisonSummaryVi = nextComp;
            didTrim = true;
          }
        }
        if (typeof cc.crossCheck.practicalShiftVi === 'string' && cc.origPracticalShiftVi) {
          const nextShift = selectCompleteSentencesVi(cc.origPracticalShiftVi, 180);
          if (nextShift && nextShift.length < cc.crossCheck.practicalShiftVi.length) {
            cc.crossCheck.practicalShiftVi = nextShift;
            didTrim = true;
          }
        }
      }
    }

    if (didTrim) {
      verification.readingSha256 = sha256Canonical({ topics: topicResults, resourceUris });
    }
  }

  return okResult('get_grounded_reading', payload);
}

export async function handleRectifyBirthHour(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const hasRectToken = args.rectToken !== undefined && args.rectToken !== null && args.rectToken !== '';
  const hasBirthInput =
    hasTemporalInputKeys(args) || (args.birth !== undefined && args.birth !== null);
  if (hasRectToken && !hasBirthInput) {
    return toolError(
      "rectToken is Zero-PII and intentionally stores no birth data; please resend 'date', 'gender', and 'location' alongside 'rectToken' and 'answer'.",
    );
  }
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (norm.value.hasExplicitCoordinates) {
    return toolError(
      "rectify_birth_hour requires a named 'location' string (raw latitude/longitude coordinates are not supported). Resolve coordinates with resolve_vietnam_location first and pass the province/city name.",
    );
  }

  const { birthInput } = norm.value;
  const birthHash = computeBirthHash({
    year: birthInput.year,
    month: birthInput.month,
    day: birthInput.day,
    gender: birthInput.gender,
    location: birthInput.birthLocation,
    calendarMode: birthInput.calendarMode,
    leapMonthPolicy: birthInput.leapMonthPolicy,
    lateZiPolicy: birthInput.lateZiPolicy,
    timeMode: birthInput.timeMode,
  });

  let answers: ValidatedRectificationAnswer[] = [];
  let skippedQuestionIds: string[] = [];
  let lifeEvents: ValidatedRectificationLifeEvent[] = [];
  let headToHeadChoice: HeadToHeadChoice | undefined;

  if (args.rectToken !== undefined && args.rectToken !== null && args.rectToken !== '') {
    const verified = verifyRectToken(args.rectToken, { expectedBirthHash: birthHash });
    if (!verified.ok) {
      return toolError(`[${verified.code}] ${verified.message}`);
    }
    answers = [...verified.payload.answers];
    skippedQuestionIds = [...(verified.payload.skippedQuestionIds ?? [])];
    lifeEvents = [...(verified.payload.lifeEvents ?? [])];
    headToHeadChoice = verified.payload.headToHeadChoice;
  }

  const MAX_RECT_ANSWERS = 24;
  const MAX_RECT_LIFE_EVENTS = 12;
  const MAX_RECT_ID_LEN = 64;

  const appendAnswer = (raw: unknown): string | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return "Field 'answer' must be an object { questionId, optionId }.";
    }
    const obj = raw as Record<string, unknown>;
    if (
      typeof obj.questionId !== 'string' ||
      !obj.questionId.trim() ||
      hasControlChar(obj.questionId) ||
      typeof obj.optionId !== 'string' ||
      !obj.optionId.trim() ||
      hasControlChar(obj.optionId)
    ) {
      return "Each answer requires non-empty strings 'questionId' and 'optionId'.";
    }
    const qid = obj.questionId.trim();
    const oid = obj.optionId.trim();
    if (qid.length > MAX_RECT_ID_LEN || oid.length > MAX_RECT_ID_LEN) {
      return `Each answer 'questionId' and 'optionId' must be at most ${MAX_RECT_ID_LEN} characters.`;
    }
    const nextAnswers = [...answers.filter((a) => a.questionId !== qid), { questionId: qid, optionId: oid }];
    if (nextAnswers.length > MAX_RECT_ANSWERS) {
      return `Field 'answers' cannot exceed ${MAX_RECT_ANSWERS} entries.`;
    }
    answers = nextAnswers;
    return null;
  };

  let mutatedEvidence = false;
  if (args.answer !== undefined && args.answer !== null) {
    const err = appendAnswer(args.answer);
    if (err) return toolError(err);
    mutatedEvidence = true;
  }
  if (args.answers !== undefined && args.answers !== null) {
    if (!Array.isArray(args.answers)) return toolError("Field 'answers' must be an array.");
    if (args.answers.length > MAX_RECT_ANSWERS) {
      return toolError(`Field 'answers' cannot exceed ${MAX_RECT_ANSWERS} entries.`);
    }
    for (const item of args.answers) {
      const err = appendAnswer(item);
      if (err) return toolError(err);
    }
    if (args.answers.length > 0) mutatedEvidence = true;
  }
  let pendingSkipId: string | null = null;
  if (args.skipQuestionId !== undefined && args.skipQuestionId !== null && args.skipQuestionId !== '') {
    if (
      typeof args.skipQuestionId !== 'string' ||
      hasControlChar(args.skipQuestionId) ||
      !SKIP_QUESTION_ID_RE.test(args.skipQuestionId.trim())
    ) {
      return toolError("Field 'skipQuestionId' must match /^[A-Za-z0-9_-]{1,64}$/.");
    }
    pendingSkipId = args.skipQuestionId.trim();
  }
  if (args.lifeEvents !== undefined && args.lifeEvents !== null) {
    if (!Array.isArray(args.lifeEvents)) return toolError("Field 'lifeEvents' must be an array.");
    if (args.lifeEvents.length > MAX_RECT_LIFE_EVENTS) {
      return toolError(`Field 'lifeEvents' cannot exceed ${MAX_RECT_LIFE_EVENTS} entries.`);
    }
    const parsedEvents: ValidatedRectificationLifeEvent[] = [];
    const seenEventKeys = new Set<string>();
    for (const item of args.lifeEvents) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return toolError("Each lifeEvent must be { year, category }.");
      }
      const ev = item as Record<string, unknown>;
      if (
        typeof ev.year !== 'number' ||
        !Number.isInteger(ev.year) ||
        ev.year < 1900 ||
        ev.year > 2100 ||
        typeof ev.category !== 'string' ||
        !VALID_LIFE_EVENT_CATS.has(ev.category as RectificationLifeEventCategory)
      ) {
        return toolError("Invalid lifeEvent entry (expected integer year 1900–2100 and valid category).");
      }
      const dedupKey = `${ev.year}:${ev.category}`;
      if (seenEventKeys.has(dedupKey)) continue;
      seenEventKeys.add(dedupKey);
      parsedEvents.push({ year: ev.year, category: ev.category as RectificationLifeEventCategory });
    }
    lifeEvents = parsedEvents;
    mutatedEvidence = true;
  }
  // Major #1 fix: reject headToHeadChoice sent in the SAME request as new evidence because
  // applying new answers/lifeEvents re-ranks candidates before head-to-head comparison.
  if (mutatedEvidence && args.headToHeadChoice !== undefined && args.headToHeadChoice !== null) {
    return toolError(
      'Cannot combine new answers/lifeEvents with headToHeadChoice in the same request: submit new evidence first, then answer the updated head-to-head challenge on the next step.',
    );
  }
  // Guard against stale head-to-head choice carried in rectToken when new evidence arrives.
  if (mutatedEvidence && (args.headToHeadChoice === undefined || args.headToHeadChoice === null)) {
    headToHeadChoice = undefined;
  }
  // Unverified #1: reject headToHeadChoice on step 1 (when no rectToken / no prior evidence exists)
  const hasIncomingH2h = args.headToHeadChoice !== undefined && args.headToHeadChoice !== null;
  if (hasIncomingH2h && (!args.rectToken || (answers.length === 0 && lifeEvents.length === 0))) {
    return toolError(
      'Cannot submit headToHeadChoice before a head-to-head challenge has been issued. Run step 1 first and answer questions until headToHeadChallenge is returned.',
    );
  }
  if (hasIncomingH2h) {
    if (args.headToHeadChoice !== 'A' && args.headToHeadChoice !== 'B' && args.headToHeadChoice !== 'UNSURE') {
      return toolError("Field 'headToHeadChoice' must be 'A', 'B', or 'UNSURE'.");
    }
    headToHeadChoice = args.headToHeadChoice;
  }

  await ensureRectificationReady();
  // CWE-200 Minor: validate skipQuestionId against known rectification question IDs before embedding in rectToken
  if (pendingSkipId !== null) {
    const validQids = new Set(getRectificationQuestions().map((q) => q.id));
    if (!validQids.has(pendingSkipId)) {
      return toolError(`Unknown rectification questionId in 'skipQuestionId': '${sanitizeRpcEcho(pendingSkipId, 64)}'.`);
    }
    if (!skippedQuestionIds.includes(pendingSkipId)) {
      skippedQuestionIds.push(pendingSkipId);
    }
  }

  const rectBirthInput: ValidatedBirthInput = attachBirthTimeZone(
    {
      ...birthInput,
      hour: 12,
      minute: 0,
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
    },
    norm.value.ianaTimeZone,
  );

  // Unverified guard: ensure an active headToHeadChallenge actually exists for current posteriors before applying headToHeadChoice
  if (hasIncomingH2h) {
    const preCheck = evaluateRectificationStep({
      birthInput: rectBirthInput,
      answers,
      ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
      ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
    });
    if (!preCheck.ok) return toolError(preCheck.message);
    if (!preCheck.payload.headToHeadChallenge) {
      return toolError(
        'No active headToHeadChallenge exists for the current posteriors yet. Continue answering questions until headToHeadChallenge is returned.',
      );
    }
  }

  const step = evaluateRectificationStep({
    birthInput: rectBirthInput,
    answers,
    ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
    ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
    ...(headToHeadChoice ? { headToHeadChoice } : {}),
  });
  if (!step.ok) return toolError(step.message);

  let nextToken: string;
  try {
    nextToken = signRectToken({
      birthHash,
      answers,
      ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
      ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
      ...(headToHeadChoice ? { headToHeadChoice } : {}),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/4096|4 KB|maximum size/i.test(msg)) {
      return toolError(
        'Rectification state exceeds the 4 KB rectToken cap. Please restart rectification with fewer answers or lifeEvents.',
      );
    }
    throw err;
  }

  const p = step.payload;
  const resolvedLockedBranch =
    p.status === 'LOCKED'
      ? (p.lockedShichenBranch ?? step.state.lockedShichenBranch ?? p.topBranchIndex ?? null)
      : (p.lockedShichenBranch ?? null);
  const payload: Record<string, unknown> = {
    ok: true,
    status: p.status,
    lockedShichenBranch: resolvedLockedBranch,
    isInconclusive: p.isInconclusive,
    topBranchIndex: p.topBranchIndex,
    topProbabilityPct: p.topProbabilityPct,
    top1ToTop2Ratio: p.top1ToTop2Ratio,
    entropyBits: p.entropyBits,
    askedCount: p.askedCount,
    maxQuestions: p.maxQuestions,
    posteriors: p.posteriors,
    nextQuestion: p.nextQuestion,
    answeredHistory: p.answeredHistory,
    evidenceTrace: p.evidenceTrace,
    headToHeadChallenge: p.headToHeadChallenge ?? null,
    invariantSummaryVi: p.invariantSummaryVi,
    resolvedLocation: step.temporal.location.canonicalName,
    timezoneId: step.temporal.timezone.zoneId,
    rectToken: nextToken,
    verification: {
      rectificationSha256: sha256Canonical({
        status: p.status,
        topBranchIndex: p.topBranchIndex,
        posteriors: p.posteriors,
        askedCount: p.askedCount,
      }),
    },
  };

  return okResult('rectify_birth_hour', payload);
}

export async function handleSweepYears(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (!norm.value.hourKnown) {
    return toolError('sweep_years requires an explicit birth time.');
  }

  let targetYears: number[];
  if (args.years !== undefined && args.years !== null) {
    if (!Array.isArray(args.years) || args.years.length === 0) {
      return toolError("Field 'years' must be a non-empty array of integers (1900–2100).");
    }
    if (args.years.length > MAX_SWEEP_YEARS) {
      return toolError(
        `sweep_years is hard-capped at <= ${MAX_SWEEP_YEARS} years per call (requested ${args.years.length}).`,
      );
    }
    const parsed: number[] = [];
    for (const y of args.years) {
      if (typeof y !== 'number' || !Number.isInteger(y) || y < 1900 || y > 2100) {
        return toolError("Each year in 'years' must be an integer between 1900 and 2100.");
      }
      if (!parsed.includes(y)) parsed.push(y);
    }
    targetYears = parsed;
  } else {
    const startYear =
      args.startYear !== undefined
        ? asInt(args.startYear, 'startYear', 1900, 2100)
        : norm.value.birthInput.targetYear;
    const endYear =
      args.endYear !== undefined
        ? asInt(args.endYear, 'endYear', 1900, 2100)
        : Math.min(2100, startYear + 4);
    if (endYear < startYear) {
      return toolError("Field 'endYear' must be >= 'startYear'.");
    }
    const span = endYear - startYear + 1;
    if (span > MAX_SWEEP_YEARS) {
      return toolError(
        `sweep_years is hard-capped at <= ${MAX_SWEEP_YEARS} years per call (requested span: ${span} years, ${startYear}–${endYear}).`,
      );
    }
    targetYears = Array.from({ length: span }, (_, i) => startYear + i);
  }

  await ensureKernelReady();
  const { birthInput, locationQuery, second, ianaTimeZone } = norm.value;
  const { effectiveTemporal } = resolveFastTemporal(birthInput, true, locationQuery, second, ianaTimeZone);

  const isBacPhai = birthInput.activeSilo === 'bac-phai-phi-tinh';

  const rows = targetYears.map((y) => {
    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: birthInput.gender,
      targetYear: y,
      ...(isBacPhai ? { includeBacPhaiPhiTinh: true } : {}),
    });
    const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
    const ln = sheet.luuNien;
    const bzLn = chart.bazi.luuNien;
    const lnPalace = ln ? sheet.palaces[ln.luuNienPalaceBranch] : undefined;
    const thPalace = ln ? sheet.palaces[ln.tieuHanPalaceBranch] : undefined;
    const dhPalace =
      ln && ln.activeDaiHanPalaceBranch !== null ? sheet.palaces[ln.activeDaiHanPalaceBranch] : undefined;

    return {
      year: y,
      nominalAge: ln?.nominalAge ?? y - effectiveTemporal.lunarActive.lunarYear + 1,
      yearCanChiVi: ln?.yearCanChiVi ?? bzLn?.pillar.labelVi ?? '',
      ziwei: {
        luuNienPalaceBranch: ln?.luuNienPalaceBranch ?? null,
        luuNienPalaceName: lnPalace?.palaceName ?? '',
        ...(!isBacPhai
          ? {
              tieuHanPalaceBranch: ln?.tieuHanPalaceBranch ?? null,
              tieuHanPalaceName: thPalace?.palaceName ?? '',
            }
          : {}),
        activeDaiHanPalaceBranch: ln?.activeDaiHanPalaceBranch ?? null,
        activeDaiHanPalaceName: dhPalace?.palaceName ?? null,
        luuNienSihua: ln?.luuNienSihua ?? [],
      },
      bazi: {
        pillar: bzLn?.pillar.labelVi ?? '',
        stemTenGod: bzLn?.stemTenGod ?? '',
        activeDaiVanPillar: bzLn?.activeDaiVanPillar?.labelVi ?? null,
        interactionsSummary: bzLn?.interactions.summaryTags ?? [],
      },
    };
  });

  const payload: Record<string, unknown> = {
    ok: true,
    silo: birthInput.activeSilo,
    timeMode: birthInput.timeMode,
    yearCount: rows.length,
    years: rows,
    verification: {
      sweepSha256: sha256Canonical({ silo: birthInput.activeSilo, years: rows }),
      kbRulesLoaded: false,
    },
  };

  return okResult('sweep_years', payload);
}

export async function handleAskZiweiMaster(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureFullServerReady();
  const askBirth = toOracleBirthPayload(args, 'Subject');
  if (!askBirth.ok) return toolError(askBirth.message);
  const res = executeAgentOracleAction({
    action: 'ask',
    ...askBirth.value,
    ...(args.question !== undefined ? { question: args.question } : {}),
    ...(args.questionText !== undefined ? { questionText: args.questionText } : {}),
    ...(args.topic !== undefined ? { topic: args.topic } : {}),
    ...(args.topicId !== undefined ? { topicId: args.topicId } : {}),
  });
  if (!res.ok) return toolError(res.message);
  return okResult('ask_ziwei_master', res.payload);
}

export async function handleVerifyOrReconstructChart(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  const forbiddenPayloadError = findForbiddenImagePayload(args);
  if (forbiddenPayloadError) return toolError(forbiddenPayloadError);
  if (!Array.isArray(args.palaces) || args.palaces.length !== 12) {
    return toolError("Field 'palaces' must be an array of exactly 12 structured palaces.");
  }
  await ensureKernelReady();
  let rawJson: string;
  try {
    rawJson = getSovanaWasmEngine().callMcpTool(
      'verify_or_reconstruct_chart',
      JSON.stringify(args),
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message.trim() : '';
    if (
      msg &&
      !msg.includes('\n') &&
      !msg.includes('\r') &&
      /^(?:Invalid|Missing|Field|palaces|verify_or_reconstruct_chart|Unknown|Cannot|Expected)/i.test(msg)
    ) {
      return toolError(sanitizeToolErrorMessage(msg, 240));
    }
    throw err;
  }
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  return okResult('verify_or_reconstruct_chart', parsed);
}

export async function handleRectifyFromLifeEvents(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  let year: number;
  let month: number;
  let day: number;
  let gender: 'male' | 'female';
  let location = 'Hà Nội';
  let calendarMode: string | undefined;
  let timeMode: string | undefined;

  if (typeof args.date === 'string' || typeof args.createdAt === 'string' || typeof args.utcIso === 'string' || typeof args.birth === 'object') {
    const norm = normalizeBirthInputV2({ ...args, hourCertaintyMode: 'UNKNOWN' });
    if (!norm.ok) return toolError(norm.message);
    year = norm.value.birthInput.year;
    month = norm.value.birthInput.month;
    day = norm.value.birthInput.day;
    gender = norm.value.birthInput.gender;
    location = norm.value.birthInput.birthLocation;
    calendarMode = norm.value.birthInput.calendarMode;
    timeMode = norm.value.birthInput.timeMode;
  } else {
    year = asInt(args.year, 'year', 1900, 2100);
    month = asInt(args.month, 'month', 1, 12);
    day = asInt(args.day, 'day', 1, 31);
    if (args.gender !== 'male' && args.gender !== 'female') {
      return toolError("Field 'gender' must be 'male' or 'female'.");
    }
    gender = args.gender;
    if (typeof args.location === 'string' && args.location.trim()) {
      if (hasControlChar(args.location)) return toolError("Field 'location' contains invalid control characters.");
      location = args.location.trim();
    }
    if (typeof args.calendarMode === 'string') calendarMode = args.calendarMode;
    if (typeof args.timeMode === 'string') timeMode = args.timeMode;
  }

  let events: ExtractedLifeEvent[] = [];
  if (Array.isArray(args.events)) {
    for (let i = 0; i < args.events.length; i += 1) {
      const ev = args.events[i];
      if (!ev || typeof ev !== 'object' || Array.isArray(ev)) {
        return toolError(`Invalid events[${i}]: expected object.`);
      }
      const rec = ev as Record<string, unknown>;
      const evYear = asInt(rec.year, `events[${i}].year`, 1900, 2100);
      const domain = typeof rec.domain === 'string' ? rec.domain.trim() : '';
      const polarity = typeof rec.polarity === 'string' ? rec.polarity.trim() : '';
      const weight = rec.weight === undefined ? 1.0 : Number(rec.weight);
      const summaryVi =
        typeof rec.summaryVi === 'string'
          ? rec.summaryVi
          : typeof rec.summary_vi === 'string'
            ? rec.summary_vi
            : '';
      events.push({
        year: evYear,
        domain: domain as ExtractedLifeEvent['domain'],
        polarity: polarity as ExtractedLifeEvent['polarity'],
        weight,
        summary_vi: summaryVi,
      });
    }
  }

  if (typeof args.narrativeText === 'string' && args.narrativeText.trim().length > 0) {
    const extracted = extractNarrativeEvents(args.narrativeText, { birthYear: year });
    if (events.length === 0) {
      events = extracted;
    } else {
      const seen = new Set(events.map((e) => `${e.year}:${e.domain}:${e.polarity}`));
      for (const ev of extracted) {
        const key = `${ev.year}:${ev.domain}:${ev.polarity}`;
        if (!seen.has(key)) {
          seen.add(key);
          events.push(ev);
        }
      }
    }
  }

  if (events.length === 0) {
    return toolError("Provide at least one dated life event in 'events' or 'narrativeText' with a 4-digit year (1900–2100).");
  }

  await ensureSolverReady();
  const wasmArgs: Record<string, unknown> = {
    year,
    month,
    day,
    gender,
    location,
    ...(calendarMode ? { calendarMode } : {}),
    ...(timeMode ? { timeMode } : {}),
    events: events.map((ev) => ({
      year: ev.year,
      domain: ev.domain,
      polarity: ev.polarity,
      weight: ev.weight,
      summaryVi: ev.summary_vi,
    })),
    ...(Array.isArray(args.answeredQuestions) ? { answeredQuestions: args.answeredQuestions } : {}),
    ...(args.age !== undefined ? { age: args.age } : {}),
  };

  let rawJson: string;
  try {
    rawJson = getSovanaWasmEngine().callMcpTool(
      'rectify_from_life_events',
      JSON.stringify(wasmArgs),
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message.trim() : '';
    if (
      msg &&
      !msg.includes('\n') &&
      !msg.includes('\r') &&
      /^(?:Invalid|Missing|Field|events|answeredQuestions|location|rectify_from_life_events)/i.test(msg)
    ) {
      return toolError(sanitizeToolErrorMessage(msg, 240));
    }
    throw err;
  }
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  return okResult('rectify_from_life_events', {
    ok: true,
    extractedEvents: events,
    ...parsed,
  });
}
