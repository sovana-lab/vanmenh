import {
  sha256Canonical,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castBaziChart,
  castZiweiChart,
  compileChartIR,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type Gender,
  type ZiweiChartIR,
  type ZiweiPalaceIR,
  type ZiweiSilo,
} from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { getKbRuleMap, getKbRules } from './data.js';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
  STRONG_SAT_STARS,
} from './expertScoring.js';
import {
  buildCombinatorialSynthesisBrief,
  buildDaiHanRoadmap,
  buildFocusPalaceProof,
  collectClassicalCitations,
  describeCrossPalaceCausality,
  describeLaiNhanCungVi,
  describePhiTinhLuuNguyetTriggers,
  describePhiTinhPalaceCausality,
  describeTimingAnchor,
  formatPalaceLabelVi,
  getCareerContextLens,
  getPalaceMajorProfile,
  STAR_PLAIN_PROFILE,
  type CombinatorialSynthesisBrief,
} from './expertSynthesis.js';
import type {
  ExpertCitation,
  ExpertDaiHanItem,
  ExpertPalaceScore,
  ExpertQaAnswer,
  ExpertQaTopicId,
} from './expertTypes.js';
import {
  canonicalizeBirthInputForInvariant,
  projectInvariantThreePillarBazi,
  shouldEnforceInvariantOnly,
} from './invariantSanitizer.js';
import {
  adjustTemporalToTargetShichen,
  applyServerRectificationAnswers,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  makeBaseNormalizeInput,
  normalizeTemporalSafeServer,
  resolveRequestedShichenBranch,
} from './rectification.js';
import type { ValidatedExpertAskRequest } from './validation.js';

export type ExpertQaSubIntent =
  | 'TIMING_MARRIAGE'
  | 'SPOUSE_PROFILE'
  | 'CAREER_PIVOT'
  | 'CAREER_GENERAL'
  | 'WEALTH_RISK'
  | 'PROPERTY_TIMING'
  | 'HEALTH_CARE'
  | 'CHILDREN_CARE'
  | 'ANNUAL_OUTLOOK';

export interface ExpertQaIntent {
  topicId: ExpertQaTopicId;
  subIntent: ExpertQaSubIntent;
  focusYear: number;
  hasExplicitYear: boolean;
}

function stripVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function classifyQuestionIntent(
  questionText: string,
  explicitTopic?: ExpertQaTopicId,
  defaultYear = new Date().getFullYear(),
): ExpertQaIntent {
  const norm = stripVietnamese(questionText);

  // Extract explicit year 1950..2100 if user mentioned one, clamped to DE440s [1900, 2100]
  const yearMatch = norm.match(/\b(19[5-9]\d|20\d\d|2100)\b/);
  let focusYear = Math.min(2100, Math.max(1900, defaultYear));
  let hasExplicitYear = false;
  if (yearMatch) {
    focusYear = Math.min(2100, Math.max(1900, Number(yearMatch[1])));
    hasExplicitYear = true;
  } else if (norm.includes('sang nam') || norm.includes('nam sau') || norm.includes('nam toi')) {
    focusYear = Math.min(2100, Math.max(1900, defaultYear + 1));
    hasExplicitYear = true;
  }

  let detectedTopic: ExpertQaTopicId | null = null;
  if (/(\bvo\b|\bchong\b|phu the|cuoi|ket hon|vo chong|tinh duyen|tinh cam|tinh yeu|nguoi yeu|ban gai|ban trai|hon nhan|ban doi|nua kia|duyen|chia tay|ly hon|yeu duong|lap gia dinh)/.test(norm)) {
    detectedTopic = 'tinh-duyen';
  } else if (/(nha dat|mua nha|ban nha|mua dat|bat dong san|dat dai|dien trach|can ho|chung cu|chuyen nha|xay nha)/.test(norm)) {
    detectedTopic = 'nha-dat';
  } else if (/(con cai|sinh con|tu tuc|bau bi|nuoi con|em be|hiem muon)/.test(norm)) {
    detectedTopic = 'con-cai';
  } else if (/(suc khoe|\bbenh\b|tat ach|dau om|phau thuat|giac ngu|mat ngu|stress)/.test(norm)) {
    detectedTopic = 'suc-khoe';
  } else if (/(tien bac|tai chinh|tai bach|\bgiau\b|dau tu|hao tien|no nan|kinh te|thu nhap|kiem tien|tich san|\bluong\b|tai loc|kinh doanh)/.test(norm)) {
    detectedTopic = 'tien-bac';
  } else if (/(cong danh|su nghiep|cong viec|nghe nghiep|nhay viec|doi viec|chuyen viec|thang chuc|thang tien|quan loc|khoi nghiep|mo cong ty|lam chu|lam thue|thi cu|hoc hanh)/.test(norm)) {
    detectedTopic = 'cong-danh';
  } else if ((hasExplicitYear && !explicitTopic) || /(nam nay|van han|luu nien|thang nao)/.test(norm)) {
    detectedTopic = 'nam-hien-tai';
  }

  // Prefer detected strong domain keyword if user typed a specific domain question, else fall back to explicit chip
  const topicId: ExpertQaTopicId = detectedTopic ?? explicitTopic ?? 'cong-danh';

  let subIntent: ExpertQaSubIntent = 'CAREER_GENERAL';
  if (topicId === 'tinh-duyen') {
    const hasExplicitTimingWords =
      /(bao nhieu tuoi|may tuoi|tuoi nao|nam nao|khi nao|bao gio|luc nao|thoi diem|\bwhen\b|what age|which year)/.test(
        norm,
      );
    const hasSpouseTraitCue =
      /(nguoi nhu nao|nhu nao|nhu the nao|ra sao|the nao|tinh cach|tinh net|tinh tinh|con nguoi|ngoai hinh|nhan sac|voc dang|dac diem|hinh mau|mau nguoi|hop khong|co hop|tuong hop|cung nao|lam nghe gi|nghe nghiep|gia canh|tuoi gi|menh gi|chan dung|personality|trait|traits|character|appearance|look like|compatible|compatibility|what is .* like|kind of person)/.test(
        norm,
      );
    const hasMarriageTimingCue =
      /(bao nhieu tuoi|may tuoi|tuoi nao|nam nao|khi nao|bao gio|luc nao|thoi diem|nen duyen|cuoi|ket hon|lap gia dinh|som hay muon|muon hay som|\bwhen\b|what age|which year|get married|wedding|marriage timing)/.test(
        norm,
      );
    subIntent =
      hasExplicitTimingWords || (hasMarriageTimingCue && !hasSpouseTraitCue)
        ? 'TIMING_MARRIAGE'
        : 'SPOUSE_PROFILE';
  } else if (topicId === 'cong-danh') {
    subIntent = /(nhay viec|doi viec|khoi nghiep|mo cong ty|lam chu|lam rieng|chuyen nganh)/.test(norm)
      ? 'CAREER_PIVOT'
      : 'CAREER_GENERAL';
  } else if (topicId === 'tien-bac') {
    subIntent = 'WEALTH_RISK';
  } else if (topicId === 'nha-dat') {
    subIntent = 'PROPERTY_TIMING';
  } else if (topicId === 'suc-khoe') {
    subIntent = 'HEALTH_CARE';
  } else if (topicId === 'con-cai') {
    subIntent = 'CHILDREN_CARE';
  } else {
    subIntent = 'ANNUAL_OUTLOOK';
  }

  return { topicId, subIntent, focusYear, hasExplicitYear };
}

interface ScannedYearHighlight {
  year: number;
  yearCanChiVi: string;
  nominalAge: number;
  score: number;
  reasons: string[];
}

function scanForwardYears(params: {
  temporal: NormalizedBirthTemporal;
  gender: Gender;
  silo: ZiweiSilo;
  startYear: number;
  spanYears: number;
  targetPalaceName: string;
  targetBranchIndex: number;
  oppBranchIndex: number;
  tri1BranchIndex: number;
  tri2BranchIndex: number;
  bonusBranches: number[];
  daiHanRoadmap: readonly ExpertDaiHanItem[];
}): ScannedYearHighlight[] {
  const {
    temporal,
    gender,
    silo,
    startYear,
    spanYears,
    targetPalaceName,
    targetBranchIndex,
    oppBranchIndex,
    tri1BranchIndex,
    tri2BranchIndex,
    bonusBranches,
    daiHanRoadmap,
  } = params;

  const bonusSet = new Set(bonusBranches);
  const hits: ScannedYearHighlight[] = [];

  for (let offset = 0; offset < spanYears; offset++) {
    const y = startYear + offset;
    if (y > 2100) break;
    const ys = castZiweiChart(temporal, gender, silo, y);
    const ln = ys.luuNien;
    if (!ln) continue;

    let score = 0;
    const reasons: string[] = [];

    const dh = daiHanRoadmap.find((d) => ln.nominalAge >= d.startAge && ln.nominalAge <= d.endAge);
    if (dh) {
      if (dh.score >= 70) score += 3;
      else if (dh.score <= 52) score -= 2;
    }

    if (ln.luuNienPalaceBranch === targetBranchIndex) {
      score += 5;
      reasons.push(`Lưu Thái Tuế nhập trực tiếp cung ${targetPalaceName}`);
    } else if (ln.luuNienPalaceBranch === oppBranchIndex) {
      score += 3;
      reasons.push(`Lưu Thái Tuế xung chiếu cung ${targetPalaceName}`);
    } else if (ln.luuNienPalaceBranch === tri1BranchIndex || ln.luuNienPalaceBranch === tri2BranchIndex) {
      score += 2;
      reasons.push(`Lưu Thái Tuế hội tam hợp cung ${targetPalaceName}`);
    }

    if (ln.tieuHanPalaceBranch === targetBranchIndex) {
      score += 4;
      reasons.push(`Tiểu Hạn đi vào cung ${targetPalaceName}`);
    } else if (bonusSet.has(ln.tieuHanPalaceBranch)) {
      score += 3;
      reasons.push(`Tiểu Hạn kích hoạt cung chứa cát tinh liên quan (${ys.palaces[ln.tieuHanPalaceBranch]!.palaceName})`);
    }

    if (bonusSet.has(ln.luuNienPalaceBranch) && ln.luuNienPalaceBranch !== targetBranchIndex) {
      score += 3;
      reasons.push(`Lưu Thái Tuế kích hoạt cung ${ys.palaces[ln.luuNienPalaceBranch]!.palaceName}`);
    }

    const lnStarsTarget = ln.luuDongTinhByBranch[targetBranchIndex] ?? [];
    if (lnStarsTarget.includes('Lưu Lộc Tồn')) {
      score += 3;
      reasons.push(`Lưu Lộc Tồn nhập cung ${targetPalaceName}`);
    }
    if (lnStarsTarget.includes('Lưu Thiên Mã')) {
      score += 2;
      reasons.push(`Lưu Thiên Mã kích động cung ${targetPalaceName}`);
    }

    for (const sh of ln.luuNienSihua) {
      if (sh.branchIndex === targetBranchIndex || sh.branchIndex === oppBranchIndex) {
        if (sh.transform === 'Hóa Lộc') {
          score += 4;
          reasons.push(`Lưu Hóa Lộc (${sh.starName}) chiếu cung ${targetPalaceName}`);
        } else if (sh.transform === 'Hóa Khoa') {
          score += 3;
          reasons.push(`Lưu Hóa Khoa (${sh.starName}) trợ lực cung ${targetPalaceName}`);
        } else if (sh.transform === 'Hóa Quyền') {
          score += 2;
          reasons.push(`Lưu Hóa Quyền (${sh.starName}) thúc đẩy cung ${targetPalaceName}`);
        } else if (sh.transform === 'Hóa Kỵ') {
          score -= 3;
        }
      }
    }

    if (reasons.length > 0 && score >= 4) {
      hits.push({
        year: y,
        yearCanChiVi: ln.yearCanChiVi,
        nominalAge: ln.nominalAge,
        score,
        reasons: Array.from(new Set(reasons)).slice(0, 2),
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score || a.year - b.year).slice(0, 3);
}

const TOPIC_META: Record<ExpertQaTopicId, { labelVi: string; hanSeal: string; palaceName: string; kbDomains: string[] }> = {
  'cong-danh': { labelVi: 'Công danh', hanSeal: '官', palaceName: 'Quan Lộc', kbDomains: ['quan', 'menh'] },
  'tien-bac': { labelVi: 'Tiền bạc', hanSeal: '財', palaceName: 'Tài Bạch', kbDomains: ['tai', 'dien'] },
  'tinh-duyen': { labelVi: 'Tình duyên', hanSeal: '夫', palaceName: 'Phu Thê', kbDomains: ['phu_the'] },
  'nha-dat': { labelVi: 'Nhà đất', hanSeal: '田', palaceName: 'Điền Trạch', kbDomains: ['dien', 'tai'] },
  'suc-khoe': { labelVi: 'Sức khỏe', hanSeal: '疾', palaceName: 'Tật Ách', kbDomains: ['tat_ach'] },
  'con-cai': { labelVi: 'Con cái', hanSeal: '子', palaceName: 'Tử Tức', kbDomains: ['tu_tuc', 'phu_the', 'phuc'] },
  'nam-hien-tai': { labelVi: 'Vận năm', hanSeal: '年', palaceName: 'Mệnh', kbDomains: ['menh', 'quan', 'tai'] },
};

function findPalace(sheet: ZiweiChartIR, name: string): ZiweiPalaceIR {
  return sheet.palaces.find((p) => p.palaceName === name) ?? sheet.palaces[sheet.menhBranch]!;
}

function findStarPalace(sheet: ZiweiChartIR, starName: string): ZiweiPalaceIR | null {
  return (
    sheet.palaces.find(
      (p) =>
        p.majorStars.some((s) => s.name === starName) ||
        p.minorStars.some((s) => s.name === starName),
    ) ?? null
  );
}

function makeArticleCode(seedObj: unknown): string {
  const hash = sha256Canonical(seedObj).slice(0, 8).toUpperCase();
  return `VM-${hash}`;
}

export interface ExpertAskContextResult {
  ok: true;
  answer: ExpertQaAnswer;
  chart: ChartIR | null;
  bazi: BaziChartIR;
  activeSheet: ZiweiChartIR | null;
  combinatorialBrief: CombinatorialSynthesisBrief | null;
}

export function computeServerExpertAsk(
  req: ValidatedExpertAskRequest,
): { ok: true; answer: ExpertQaAnswer } | { ok: false; message: string } {
  const res = computeServerExpertAskWithContext(req);
  if (!res.ok) return res;
  return { ok: true, answer: res.answer };
}

export function computeServerExpertAskWithContext(
  req: ValidatedExpertAskRequest,
): ExpertAskContextResult | { ok: false; message: string } {
  const input = req.birthInput;
  const canonicalInput = canonicalizeBirthInputForInvariant(
    input,
    req.rectStatus === 'INVARIANT_INTERSECTION',
  );
  const baseInput = makeBaseNormalizeInput(canonicalInput);
  const baseTemporal = normalizeTemporalSafeServer(canonicalInput);

  let rectStatusResolved: string | null = null;
  let lockedBranch: number | null = input.lockedShichenBranch;

  if (
    lockedBranch === null &&
    !(input.hourCertaintyMode === 'EXACT_TIME' && input.hospitalVerifiedHour) &&
    req.rectAnswers.length > 0
  ) {
    const candidateCharts = compile12CandidateChartsServer(canonicalInput);
    const { session } = initServerRectificationSession(
      canonicalInput,
      candidateCharts,
      baseTemporal,
    );
    const applied = applyServerRectificationAnswers(session, req.rectAnswers);
    if ('message' in applied) {
      return { ok: false, message: applied.message };
    }
    rectStatusResolved = applied.state.status;
    if (applied.state.status === 'LOCKED' && applied.state.lockedShichenBranch !== null) {
      lockedBranch = applied.state.lockedShichenBranch;
    }
  }

  const intent = classifyQuestionIntent(req.questionText, req.topicId, input.targetYear);
  const meta = TOPIC_META[intent.topicId];
  const topicLabelVi = intent.topicId === 'nam-hien-tai' ? `Năm ${intent.focusYear}` : meta.labelVi;

  const isInvariant = shouldEnforceInvariantOnly({
    input,
    reqRectStatus: req.rectStatus,
    resolvedRectStatus: rectStatusResolved,
    lockedBranch,
  });
  const effectiveBranch = lockedBranch ?? resolveRequestedShichenBranch(input, baseTemporal);

  const code = makeArticleCode({
    y: input.year,
    m: input.month,
    d: input.day,
    h: isInvariant ? 'INV' : effectiveBranch,
    g: input.gender,
    t: intent.topicId,
    fy: intent.focusYear,
    q: req.questionText,
  });

  const baseDisclaimer =
    'Lời luận phản ánh khuynh hướng cấu trúc và nhịp thời vận tính tất định từ lá số (cùng lá số nhưng gia cảnh, ngành nghề và lựa chọn cá nhân vẫn tạo lối đi khác nhau), mang tính tham khảo, không thay thế tư vấn y tế, pháp lý hay tài chính.';

  // Strict zero-hour-leak INVARIANT_ONLY branch (strictly 3-pillar BaZi on canonical 12:00)
  if (isInvariant) {
    const invariantTemporal = normalizeTemporalSafeServer(
      canonicalizeBirthInputForInvariant(input, true),
    );
    const bazi = projectInvariantThreePillarBazi(
      castBaziChart(invariantTemporal, input.gender, intent.focusYear),
    );
    const baziEval = assessBaziStrengthConsistency(bazi);
    const dungThan = baziEval.dungThanElementVi;
    const hyThan = baziEval.hyThanElementVi;
    const answer: ExpertQaAnswer = {
      code,
      mode: 'INVARIANT_ONLY',
      topicId: intent.topicId,
      topicLabelVi,
      hanSeal: meta.hanSeal,
      questionEchoVi: req.questionText,
      focusYear: intent.focusYear,
      stepsTraceVi: [
        'Đọc câu hỏi và kiểm tra trạng thái xác thực giờ sinh',
        'Khóa chế độ bất biến — không suy đoán bừa 12 cung khi chưa rõ giờ sinh',
        `Đối chiếu Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) & Dụng Thần hành ${dungThan}`,
      ],
      verdictVi: `Vì bạn chưa xác nhận giờ sinh chính xác, hệ thống không đoán bừa cung Tử Vi cho câu hỏi về ${topicLabelVi.toLowerCase()}. Xét theo 3 trụ Bát Tự bất biến (Năm – Tháng – Ngày), Nhật Chủ ${bazi.dayMasterStemVi} thuộc hành ${bazi.dayMasterElementVi} (${baziEval.strengthLabelVi}${baziEval.isBorderline ? ', sát ngưỡng cân bằng' : ''}), nên ưu tiên yếu tố hành ${dungThan} và ${hyThan}.`,
      starAnalysisVi: `Ba trụ bất biến của ngày sinh là ${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi} (Năm), ${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi} (Tháng) và ${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi} (Ngày). ${baziEval.benhDuocSummaryVi || bazi.dieuHau.summaryVi}`,
      timingAnalysisVi: `Để xác định chính xác từng năm thuận lợi hay thử thách quanh mốc ${intent.focusYear}, bạn cần hoàn tất bước Khảo Giờ Sinh (chỉ mất khoảng 2 phút với bộ câu hỏi trắc nghiệm đời thực) để hệ thống định đúng 12 cung.`,
      cautionAndAdviceVi: `Trong lúc chưa khóa giờ sinh, hãy bám vào nguyên tắc cân bằng của Dụng Thần hành ${dungThan} và tránh đưa ra quyết định lớn vội vàng. Vào mục "Mở Rộng → Khảo Giờ Sinh" để mở toàn bộ luận giải 12 cung.`,
      evidence: {
        focusPalaces: [],
        classicalCitations: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Cùng Thông Bảo Giám · Tứ Trụ Bát Tự',
            quoteVi:
              baziEval.benhDuocSummaryVi ||
              `Nhật Chủ ${bazi.dayMasterStemVi} lấy hành ${dungThan} làm Dụng Thần điều tiết.`,
          },
        ],
      },
      disclaimerVi: baseDisclaimer,
    };
    return { ok: true, answer, chart: null, bazi, activeSheet: null, combinatorialBrief: null };
  }

  const temporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, effectiveBranch);
  const chart = compileChartIR({
    temporal,
    gender: input.gender,
    targetYear: intent.focusYear,
    ...(input.activeSilo === 'bac-phai-phi-tinh' ? { includeBacPhaiPhiTinh: true } : {}),
  });

  // FULL deterministic mode
  const sheet =
    input.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
      ? chart.ziweiBacPhaiPhiTinh
      : input.activeSilo === 'toan-thu'
        ? chart.ziweiToanThu
        : chart.ziweiNamPhai;
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const birthYear = temporal.lunarActive.lunarYear || input.year;
  const nominalAge = sheet.luuNien?.nominalAge ?? Math.max(1, intent.focusYear - birthYear + 1);
  const palaceScores = computeExpertPalaceScores(sheet);
  const scoreMap = new Map<number, ExpertPalaceScore>(palaceScores.map((s) => [s.branchIndex, s]));
  const daiHanRoadmap = buildDaiHanRoadmap(sheet, palaceScores, birthYear, nominalAge);
  const multiSihua = analyzeZiweiMultiLayerSihua(sheet, temporal, {
    targetYear: intent.focusYear,
    gengVariant: input.gengSihuaVariant ?? 'default',
  });
  const careerLens = getCareerContextLens(input.careerCategory);
  const patterns = detectStructuredPatterns(sheet);
  const dinhTap = detectDinhTapCuc(sheet, birthYear);
  const rules = getKbRules();
  const kbRuleMap = getKbRuleMap();
  const solverReport = evaluateRulesDAG(chart, rules, { careerCategory: input.careerCategory });

  const menh = sheet.palaces[sheet.menhBranch]!;
  const than = sheet.palaces[sheet.thanBranch]!;
  const focusPalace =
    intent.topicId === 'nam-hien-tai' && sheet.luuNien
      ? sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!
      : findPalace(sheet, meta.palaceName);
  const oppPalace = sheet.palaces[(focusPalace.branchIndex + 6) % 12]!;
  const adjLeft = sheet.palaces[(focusPalace.branchIndex + 11) % 12]!;
  const adjRight = sheet.palaces[(focusPalace.branchIndex + 1) % 12]!;

  const focusScore = scoreMap.get(focusPalace.branchIndex)!;
  const focusInfo = getPalaceMajorProfile(focusPalace);
  const menhScore = scoreMap.get(menh.branchIndex)!;
  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const nextDh = activeDh ? daiHanRoadmap.find((d) => d.index === activeDh.index + 1) : daiHanRoadmap[1];

  const addr = input.gender === 'male' ? 'anh' : 'chị';
  const addrCap = addr === 'anh' ? 'Anh' : 'Chị';

  const stepsTraceVi = [
    `Đọc câu hỏi và đối chiếu tuổi âm ${nominalAge} (năm ${intent.focusYear})`,
    `Xét cung ${focusPalace.palaceName} (${focusPalace.branchVi}): ${focusInfo.starPhraseVi}`,
    isPhiTinh
      ? `Kiểm tra Lai Nhân Cung (${multiSihua.laiNhanCung.primaryPalaceName}), Phi Tứ Hóa Lộc–Kỵ và Lưu Nguyệt Bắc Phái`
      : `Đối chiếu đối cung ${oppPalace.palaceName} (${oppPalace.branchVi}), tam hợp và đại hạn hiện tại`,
    'Quét lưu niên và trích xuất căn cứ cổ thư tương ứng',
  ];

  let verdictVi = '';
  let starAnalysisVi = '';
  let timingAnalysisVi = '';
  let cautionAndAdviceVi = '';
  let specialNoticeVi: ExpertQaAnswer['specialNoticeVi'];

  const adjStrongSat = Array.from(
    new Set(
      [...adjLeft.minorStars, ...adjRight.minorStars]
        .filter((s) => STRONG_SAT_STARS.has(s.name))
        .map((s) => s.name),
    ),
  );

  const focusCausalityVi = isPhiTinh
    ? describePhiTinhPalaceCausality(multiSihua, focusPalace)
    : describeCrossPalaceCausality(sheet, scoreMap, focusPalace);
  const focusTimingAnchorVi = describeTimingAnchor({
    palaceScore: focusScore,
    activeDh,
    nominalAge,
    targetYear: intent.focusYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  // =========================================================================
  // TOPIC-SPECIFIC DEEP MASTER SYNTHESIS
  // =========================================================================
  if (intent.topicId === 'tinh-duyen') {
    const hongLoanPal = findStarPalace(sheet, 'Hồng Loan');
    const thienHyPal = findStarPalace(sheet, 'Thiên Hỷ');
    const daoHoaPal = findStarPalace(sheet, 'Đào Hoa');
    const bonusBranches = [hongLoanPal?.branchIndex, thienHyPal?.branchIndex, daoHoaPal?.branchIndex].filter(
      (b): b is number => typeof b === 'number',
    );

    const marriageYears = scanForwardYears({
      temporal,
      gender: input.gender,
      silo: sheet.silo,
      startYear: Math.max(intent.focusYear, birthYear + 21),
      spanYears: 12,
      targetPalaceName: 'Phu Thê',
      targetBranchIndex: focusPalace.branchIndex,
      oppBranchIndex: oppPalace.branchIndex,
      tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
      tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
      bonusBranches,
      daiHanRoadmap,
    });

    const hasDelay =
      focusPalace.trietLo ||
      focusPalace.tuanTrung ||
      menhScore.satStars.includes('Cô Thần') ||
      menhScore.satStars.includes('Quả Tú') ||
      focusScore.satStars.includes('Cô Thần') ||
      focusScore.satStars.includes('Quả Tú');

    const bestMarriageDh =
      daiHanRoadmap.find((d) => d.startAge >= 23 && d.startAge <= 36 && d.score >= 64) ??
      nextDh ??
      activeDh;

    const minRecommendAge = hasDelay ? Math.max(26, bestMarriageDh?.startAge ?? 26) : Math.max(24, bestMarriageDh?.startAge ?? 24);

    if (intent.subIntent === 'SPOUSE_PROFILE') {
      const partnerNounCap = input.gender === 'male' ? 'Người vợ' : 'Người chồng';
      const secondaryProfile = focusInfo.secondaryStar
        ? STAR_PLAIN_PROFILE[focusInfo.secondaryStar.name]
        : undefined;
      const temperamentPhrase = focusInfo.primaryStar
        ? `${focusInfo.profile.archetypeShort}${
            secondaryProfile ? `, kết hợp nét ${secondaryProfile.archetypeShort}` : ''
          }`
        : 'linh hoạt, dễ thích nghi theo hoàn cảnh';
      const outerBehaviorPhrase = focusInfo.primaryStar
        ? focusInfo.isBright
          ? focusInfo.profile.outerBright
          : focusInfo.profile.outerDim
        : 'cách ứng xử uyển chuyển tùy vào tương tác giữa hai bên';
      const loveDynamicPhrase = focusInfo.primaryStar
        ? focusInfo.profile.loveStyle
        : 'ưu tiên sự đồng điệu, chia sẻ thẳng thắn và bổ trợ lẫn nhau trong đời sống hằng ngày';
      const relationshipDynamic = hasDelay
        ? 'Do cung Phu Thê có dấu hiệu kỹ tính/chín muộn, hai người gắn bó bền nhất khi giữ sự tôn trọng không gian riêng và đối thoại thẳng thắn.'
        : focusScore.score >= 70
          ? 'Nền tảng Phu Thê hài hòa, hai bên dễ tìm thấy tiếng nói chung và hỗ trợ nhau ổn định gia đạo.'
          : 'Đời sống vợ chồng cần chủ động lắng nghe và nhường nhịn nhau trong cách xử lý việc chung để giữ nhịp êm ấm.';

      verdictVi = `Cung Phu Thê (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}), có ${focusInfo.starPhraseVi}. ${partnerNounCap} thường mang khí chất ${temperamentPhrase}; ${outerBehaviorPhrase}. Về tương tác hôn nhân: ${loveDynamicPhrase}. ${relationshipDynamic}`;
    } else if (nominalAge < minRecommendAge) {
      verdictVi = `Với lá số này, ${addr} chưa nên vội lập gia đình ở tuổi ${nominalAge}. Thuận hơn cả là nên duyên từ khoảng ${minRecommendAge} tuổi trở đi${
        bestMarriageDh ? `, trong đại hạn ${bestMarriageDh.startAge}–${bestMarriageDh.endAge} tuổi (cung ${bestMarriageDh.palaceName})` : ''
      }${hasDelay ? ', và lấy muộn một nhịp thì nét đẹp của cung Phu Thê mới phát huy trọn vẹn.' : ' khi nền tảng công việc và tâm lý đã vững.'}`;
    } else {
      verdictVi = `Ở tuổi ${nominalAge}, cung Phu Thê đạt ${focusScore.score}/100 (${focusScore.tierVi}). ${
        hasDelay
          ? 'Do cung Phu Thê có dấu hiệu chậm muộn/kỹ tính, hạnh phúc bền nhất khi hai bên giữ khoảng trời riêng vừa đủ và đối thoại thẳng thắn.'
          : 'Nền tảng Phu Thê tương đối thuận, chỉ cần chọn đúng nhịp năm cát và đồng thuận kế hoạch chung.'
      }`;
    }

    starAnalysisVi = `Phu Thê (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}${
      focusScore.catStars.length > 0 ? `, đồng cung ${focusScore.catStars.slice(0, 4).join(', ')}` : ''
    }: ${focusInfo.profile.loveStyle}. ${focusCausalityVi}${
      focusPalace.trietLo || focusPalace.tuanTrung
        ? ` Cung có ${[focusPalace.tuanTrung ? 'Tuần' : '', focusPalace.trietLo ? 'Triệt' : ''].filter(Boolean).join('/')} án ngữ nên chuyện vợ chồng thường chín muộn hơn một nhịp hoặc qua thử thách rồi mới bền.`
        : ''
    }${
      menhScore.satStars.includes('Quả Tú') || menhScore.satStars.includes('Cô Thần')
        ? ` Mệnh lại có ${menhScore.satStars.filter((s) => s === 'Quả Tú' || s === 'Cô Thần').join(', ')}, thích tự do cá nhân nên tránh quyết định vội.`
        : ''
    }`;

    const yearsLine =
      marriageYears.length > 0
        ? ` Quét lưu niên 12 năm tới, các mốc nổi bật nhất là ${marriageYears
            .map((h) => `năm ${h.year} (tuổi âm ${h.nominalAge}, ${h.yearCanChiVi}: ${h.reasons.join('; ')})`)
            .join('; ')}.`
        : ` Thuận nhất là ưu tiên giai đoạn đại hạn có điểm vận khí cao (${bestMarriageDh ? `${bestMarriageDh.startAge}–${bestMarriageDh.endAge} tuổi` : 'khi nền tảng ổn định'}).`;
    const spouseTimingHint =
      intent.subIntent === 'SPOUSE_PROFILE' && nominalAge < minRecommendAge
        ? ` Xét thêm về thời điểm nên duyên: ở tuổi âm ${nominalAge}, thuận hơn cả là lập gia đình từ khoảng ${minRecommendAge} tuổi trở đi${
            bestMarriageDh ? ` (đại hạn ${bestMarriageDh.startAge}–${bestMarriageDh.endAge} tuổi tại cung ${bestMarriageDh.palaceName})` : ''
          }.`
        : '';
    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [focusPalace.branchIndex, oppPalace.branchIndex], intent.focusYear)}`
      : '';

    timingAnalysisVi = `${focusTimingAnchorVi}${spouseTimingHint}${yearsLine}${lnTrigger}`;

    const spouseStarName = input.gender === 'male' ? 'Thái Âm' : 'Thái Dương';
    const spouseStarPal = findStarPalace(sheet, spouseStarName);
    const spouseStarObj = spouseStarPal?.majorStars.find((s) => s.name === spouseStarName);
    const rieuAtMenh = menhScore.satStars.includes('Thiên Riêu');

    cautionAndAdviceVi = `Điều nên phòng: ${
      rieuAtMenh
        ? 'Thiên Riêu ở Mệnh dễ thu hút người khác giới, nên giữ ranh giới rõ để duyên không thành rắc rối. '
        : ''
    }${
      adjStrongSat.length >= 2
        ? `Phu Thê bị ${adjStrongSat.slice(0, 3).join(', ')} giáp hai bên (${adjLeft.branchVi} – ${adjRight.branchVi}), nên tìm hiểu kỹ trước khi cam kết lâu dài và không mang áp lực bên ngoài về nhà. `
        : ''
    }${
      spouseStarPal && spouseStarObj
        ? `Sao đại diện ${input.gender === 'male' ? 'người vợ' : 'người chồng'} là ${spouseStarName}${spouseStarObj.brightness ? ` (${spouseStarObj.brightness})` : ''} đóng tại cung ${spouseStarPal.palaceName} (${spouseStarPal.branchVi}), nhắc hai người chủ động vun đắp và chia sẻ trách nhiệm tài chính rõ ràng.`
        : 'Hai người cần thống nhất rõ quan điểm tài chính và chia sẻ trách nhiệm gia đình ngay từ đầu.'
    }`;
  } else if (intent.topicId === 'cong-danh') {
    const careerYears = scanForwardYears({
      temporal,
      gender: input.gender,
      silo: sheet.silo,
      startYear: intent.focusYear,
      spanYears: 8,
      targetPalaceName: 'Quan Lộc',
      targetBranchIndex: focusPalace.branchIndex,
      oppBranchIndex: oppPalace.branchIndex,
      tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
      tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
      bonusBranches: [menh.branchIndex],
      daiHanRoadmap,
    });

    const roleGuide =
      nominalAge > 55
        ? `ở tuổi ${nominalAge}, vai trò hiệu quả nhất trong ngành ${careerLens.labelVi} là cố vấn, kiểm soát chất lượng hoặc dẫn dắt đội ngũ kế cận`
        : `trong ngành ${careerLens.labelVi}, ${addr} hợp vị thế ${careerLens.roleByMode[focusInfo.profile.careerMode]}`;

    verdictVi = `Quan Lộc (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}); ${roleGuide}. ${
      intent.subIntent === 'CAREER_PIVOT'
        ? focusScore.score >= 65
          ? 'Nếu muốn đổi môi trường hoặc tách làm riêng, lá số có lực chuyển bước nhưng chỉ nên làm khi đã có quỹ dự phòng tối thiểu 6 tháng và đầu ra khách hàng rõ ràng.'
          : 'Không nên nhảy việc hay tách ra làm chủ quá vội khi chưa tích đủ nền; ưu tiên nâng tay nghề và chờ đúng năm sáng lực.'
        : `Nhóm việc tương hợp cao nhất theo sao bản cung: ${focusInfo.profile.careerFit}.`
    }`;

    starAnalysisVi = `Quan Lộc (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}. ${
      isPhiTinh ? `${describeLaiNhanCungVi(multiSihua)} ` : ''
    }${focusCausalityVi}${
      focusPalace.trietLo || focusPalace.tuanTrung
        ? ' Do gặp Tuần/Triệt, chặng đầu thường thử vài vai trò trước khi vị thế đứng vững chắc.'
        : ''
    }`;

    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [focusPalace.branchIndex, menh.branchIndex], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} ${
      careerYears.length > 0
        ? `Các mốc năm sáng nhất giai đoạn ${intent.focusYear}–${intent.focusYear + 7} để thăng tiến, ứng tuyển hoặc mở dự án mới là: ${careerYears
            .map((h) => `năm ${h.year} (tuổi âm ${h.nominalAge}: ${h.reasons.join('; ')})`)
            .join('; ')}.`
        : 'Trong vài năm tới nên đi theo chiến lược tích lũy đều, mỗi năm nâng một năng lực cốt lõi.'
    }${lnTrigger}`;

    cautionAndAdviceVi = `Cần tránh lớn nhất trong ${careerLens.labelVi}: ${careerLens.guardrailVi}${
      focusScore.satStars.length > 0
        ? `; đồng thời không để sức ép từ ${focusScore.satStars.slice(0, 2).join(', ')} đẩy ${addr} vào tranh chấp nóng nảy hoặc đổi việc thiếu bến đỗ`
        : ''
    }. Mọi thỏa thuận quyền lợi, cổ phần hay KPI đều nên có văn bản rõ ràng ngay từ đầu.`;
  } else if (intent.topicId === 'tien-bac' || intent.topicId === 'nha-dat') {
    const isProperty = intent.topicId === 'nha-dat';
    const moneyYears = scanForwardYears({
      temporal,
      gender: input.gender,
      silo: sheet.silo,
      startYear: intent.focusYear,
      spanYears: 8,
      targetPalaceName: focusPalace.palaceName,
      targetBranchIndex: focusPalace.branchIndex,
      oppBranchIndex: oppPalace.branchIndex,
      tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
      tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
      bonusBranches: [findPalace(sheet, isProperty ? 'Tài Bạch' : 'Điền Trạch').branchIndex],
      daiHanRoadmap,
    });

    verdictVi = isProperty
      ? `Cung Điền Trạch (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}). ${
          focusScore.score >= 68
            ? 'Lá số có nền tảng nhà đất khá vững; càng về trung vận càng dễ an cư và tích lũy tài sản cố định bền vững.'
            : 'Chuyện mua nhà đất nên đi theo hướng tích lũy chậm chắc, ưu tiên pháp lý minh bạch và không vay trả góp vượt quá 1/3 thu nhập hằng tháng.'
        }`
      : `Cung Tài Bạch (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}). ${addrCap} ${
          focusScore.score >= 70
            ? `có khả năng tạo dòng thu ổn định trong bối cảnh ${careerLens.labelVi} nếu duy trì kỷ luật chuyển tiền lời sang tài sản an toàn.`
            : `kiếm được nhưng dễ hao tán vào các khoản phát sinh bất ngờ; ưu tiên bịt điểm rò rỉ và phòng thủ vốn quan trọng hơn tìm kênh lãi nóng.`
        }`;

    const drainList = focusScore.satStars.filter((s) =>
      s === 'Đại Hao' || s === 'Tiểu Hao' || s === 'Địa Không' || s === 'Địa Kiếp' || s === 'Hóa Kỵ' || STRONG_SAT_STARS.has(s),
    );
    starAnalysisVi = `Tại cung ${focusPalace.palaceName} (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}: ${focusInfo.profile.moneyHabit}. ${focusCausalityVi}${
      drainList.length > 0 ? ` Điểm dễ hao hụt nằm ở ${drainList.slice(0, 3).join(', ')}.` : ''
    } Gắn với đặc thù ngành ${careerLens.labelVi}: ${careerLens.cashflowNoteVi}.${
      focusPalace.trietLo || focusPalace.tuanTrung ? ' Do gặp Tuần/Triệt nên tài sản tích lũy rõ rệt nhất từ trung vận trở đi.' : ''
    }`;

    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [focusPalace.branchIndex, oppPalace.branchIndex], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} ${
      moneyYears.length > 0
        ? `Các mốc năm thuận lợi nhất để tích sản / chốt giao dịch lớn quanh giai đoạn ${intent.focusYear}–${intent.focusYear + 7} gồm: ${moneyYears
            .map((h) => `năm ${h.year} (tuổi âm ${h.nominalAge}: ${h.reasons.join('; ')})`)
            .join('; ')}.`
        : 'Nên tích lũy từng bước đều đặn thay vì dồn toàn bộ vốn vào một thời điểm duy nhất.'
    }${lnTrigger}`;

    cautionAndAdviceVi = `Quy tắc bảo vệ tài sản cho lá số này: tuyệt đối tránh cho vay mượn số tiền vượt khả năng mất, không đứng tên bảo lãnh nợ và luôn kiểm tra kỹ sổ sách – pháp lý trước khi xuống tiền${
      adjStrongSat.length >= 2 ? ` (cung đang bị ${adjStrongSat.slice(0, 2).join(', ')} giáp biên)` : ''
    }.`;

    specialNoticeVi = {
      hanSeal: '財',
      titleVi: 'Lưu ý về tài chính',
      bodyVi: 'Lời luận để tham khảo, không phải lời khuyên đầu tư hay tư vấn tài chính. Với các khoản tiền lớn hoặc giao dịch bất động sản, anh/chị nên hỏi thêm chuyên gia tài chính – pháp lý.',
    };
  } else if (intent.topicId === 'suc-khoe') {
    const bazi = chart.bazi;
    const baziEval = assessBaziStrengthConsistency(bazi);
    const dungThan = baziEval.dungThanElementVi;
    const hyThan = baziEval.hyThanElementVi;
    verdictVi = `Cung Tật Ách (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}), lưu tâm nhất về ${focusInfo.profile.healthNote}; kết hợp Bát Tự Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}, ${baziEval.strengthLabelVi}) bổ trợ hành ${dungThan} (Hỷ Thần ${hyThan}).`;

    starAnalysisVi = `Tật Ách có ${focusInfo.starPhraseVi}. ${focusCausalityVi} Đối chiếu sang Bát Tự: Nhật Chủ ${bazi.dayMasterStemVi} (${baziEval.strengthLabelVi}${baziEval.isBorderline ? `, ${baziEval.borderlineNoteVi}` : ''}) cần điều tiết hành ${dungThan} — cơ thể thường báo hiệu mệt mỏi trước tiên qua giấc ngủ và tiêu hóa khi ${addr} chịu áp lực kéo dài.`;

    const wave = computeMonthlyFortuneWave(sheet, temporal, palaceScores, intent.focusYear);
    const lowMonths = wave.filter((m) => m.tag === 'DAY_HAN').map((m) => `tháng ${m.lunarMonth} ÂL`);
    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [focusPalace.branchIndex, menh.branchIndex], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} Trong năm ${intent.focusYear}, các thời điểm cần ưu tiên nghỉ ngơi, tránh thức đêm quá sức rơi vào ${lowMonths.join(', ')}.${lnTrigger}`;

    cautionAndAdviceVi = `Lời khuyên thực tế: duy trì giờ ngủ cố định trước 23h, vận động nhẹ tối thiểu 30 phút/ngày và kiểm tra y tế sớm ngay khi có triệu chứng lặp lại — không đợi mệt nặng mới đi khám.`;
    specialNoticeVi = {
      hanSeal: '疾',
      titleVi: 'Lưu ý về sức khỏe',
      bodyVi: 'Tử Vi và Bát Tự chỉ phản ánh xu hướng cơ địa mang tính tham khảo, hoàn toàn không thay thế chẩn đoán hay phác đồ điều trị của bác sĩ chuyên khoa.',
    };
  } else if (intent.topicId === 'con-cai') {
    const childYears = scanForwardYears({
      temporal,
      gender: input.gender,
      silo: sheet.silo,
      startYear: intent.focusYear,
      spanYears: 8,
      targetPalaceName: 'Tử Tức',
      targetBranchIndex: focusPalace.branchIndex,
      oppBranchIndex: oppPalace.branchIndex,
      tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
      tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
      bonusBranches: [findPalace(sheet, 'Điền Trạch').branchIndex],
      daiHanRoadmap,
    });

    verdictVi = `Cung Tử Tức (${focusPalace.branchVi}) đạt ${focusScore.score}/100 (${focusScore.tierVi}). ${
      focusScore.score >= 68
        ? 'Đường con cái tương đối thuận, con có nét lanh lợi và dễ gắn kết với gia đình khi được lắng nghe.'
        : 'Đường con cái hoặc cách tương tác thế hệ cần sự kiên nhẫn, mềm mỏng và chuẩn bị tốt sức khỏe – kinh tế trước khi đón thành viên mới.'
    }`;

    starAnalysisVi = `Tử Tức có ${focusInfo.starPhraseVi}: con cái thường mang nét ${focusInfo.profile.archetypeShort}. ${focusCausalityVi} Đối cung Điền Trạch (${oppPalace.branchVi}) cho thấy bầu không khí ấm áp trong nhà tác động trực tiếp đến sự phát triển của con.`;

    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [focusPalace.branchIndex, oppPalace.branchIndex], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} ${
      childYears.length > 0
        ? `Xét lưu niên giai đoạn ${intent.focusYear}–${intent.focusYear + 7}, các mốc năm sáng khí cho chuyện con cái hoặc tin vui gia đình là: ${childYears
            .map((h) => `năm ${h.year} (tuổi âm ${h.nominalAge}: ${h.reasons.join('; ')})`)
            .join('; ')}.`
        : 'Chuyện con cái thuận nhất khi sức khỏe hai vợ chồng ổn định và tâm lý gia đình thoải mái.'
    }${lnTrigger}`;

    cautionAndAdviceVi = `Cách đồng hành tốt nhất là tạo không gian khuyến khích tính tự lập, tôn trọng cá tính riêng của con thay vì áp đặt kỳ vọng cứng nhắc; nếu có kế hoạch sinh con nên khám sức khỏe tiền sản đầy đủ.`;
  } else {
    // nam-hien-tai / specific year outlook
    const ln = sheet.luuNien;
    const wave = computeMonthlyFortuneWave(sheet, temporal, palaceScores, intent.focusYear);
    const bestMonths = wave.filter((m) => m.tag === 'DINH_LOC');
    const worstMonths = wave.filter((m) => m.tag === 'DAY_HAN');
    const hoaLoc = ln?.luuNienSihua.find((s) => s.transform === 'Hóa Lộc');
    const hoaKy = ln?.luuNienSihua.find((s) => s.transform === 'Hóa Kỵ');
    const tieuHan = ln ? sheet.palaces[ln.tieuHanPalaceBranch]! : menh;
    const lnAnnScore = focusScore.annualScore ?? focusScore.score;
    const lnShift = focusScore.annualDelta ?? 0;
    const lnShiftLabel =
      lnShift >= 2
        ? `+${lnShift} điểm lên ${lnAnnScore}/100`
        : lnShift <= -2
          ? `${lnShift} điểm còn ${lnAnnScore}/100`
          : `${lnAnnScore}/100, giữ nhịp ổn định`;

    verdictVi = `Năm ${intent.focusYear} (${ln?.yearCanChiVi ?? intent.focusYear}, tuổi âm ${nominalAge}) có Lưu Niên nhập cung ${focusPalace.palaceName} (${focusPalace.branchVi}, ${lnShiftLabel}) và Tiểu Hạn tại ${tieuHan.palaceName}. Trọng tâm năm nay xoay quanh ${formatPalaceLabelVi(focusPalace.palaceName)}${tieuHan.palaceName !== focusPalace.palaceName ? `, đồng thời gắn với ${formatPalaceLabelVi(tieuHan.palaceName)}` : ''}.`;

    starAnalysisVi = `Tại cung Lưu Niên ${focusPalace.palaceName} (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}. ${
      isPhiTinh ? `${describeLaiNhanCungVi(multiSihua)} ` : ''
    }${focusCausalityVi} Trong năm ${intent.focusYear}, ${
      hoaLoc ? `Lưu Hóa Lộc (${hoaLoc.starName}) mở cơ hội ở cung ${hoaLoc.palaceName}` : 'dòng tài lộc ở mức bình ổn'
    }${hoaKy ? `, trong khi Lưu Hóa Kỵ (${hoaKy.starName}) đặt điểm cần thận trọng tại cung ${hoaKy.palaceName}` : ''}.`;

    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [menh.branchIndex, findPalace(sheet, 'Tài Bạch').branchIndex, findPalace(sheet, 'Quan Lộc').branchIndex, ...(activeDh ? [activeDh.branchIndex] : [])], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} Nhịp 12 tháng âm lịch năm ${intent.focusYear}: thời điểm Đỉnh Lộc sáng nhất để chốt việc quan trọng rơi vào ${bestMonths
      .map((m) => `tháng ${m.lunarMonth} ÂL (${m.palaceName}, ${m.score}/100)`)
      .join(' và ')}; các tháng Đáy Hạn nên đi chậm là ${worstMonths
      .map((m) => `tháng ${m.lunarMonth} ÂL (${m.palaceName}, ${m.score}/100)`)
      .join(' và ')}.${lnTrigger}`;

    cautionAndAdviceVi = `Điều nên làm ngay trong năm ${intent.focusYear}: tập trung khai thác đúng cung có Lưu Hóa Lộc${hoaLoc ? ` (${hoaLoc.palaceName})` : ''} vào các tháng sáng, đồng thời chủ động phòng ngừa giấy tờ – cảm xúc – tài chính tại cung có Lưu Hóa Kỵ${hoaKy ? ` (${hoaKy.palaceName})` : ''}.`;
  }

  const fallbackAxioms: ExpertCitation[] = [
    {
      kind: 'classical_axiom',
      sourceVi: isPhiTinh
        ? `Bắc Phái Phi Tinh Tứ Hóa · Luận Cung ${focusPalace.palaceName}`
        : `Tử Vi Đẩu Số Toàn Thư · Luận Cung ${focusPalace.palaceName}`,
      quoteVi: isPhiTinh
        ? `Luận cung ${focusPalace.palaceName} (${focusPalace.branchVi}) xét Phi Tứ Hóa Lộc–Kỵ, Tự Hóa Ly Tâm/Hướng Tâm và trục Thể–Dụng từ Lai Nhân Cung.`
        : `Xét cung ${focusPalace.palaceName} (${focusPalace.branchVi}) hợp xem đối cung ${oppPalace.palaceName} (${oppPalace.branchVi}), giáp cung và đại tiểu hạn từng năm để định thời điểm cát hung.`,
    },
  ];

  const dinhTapActive = dinhTap.activeHits.slice(0, 1).map<ExpertCitation>((h) => ({
    kind: 'dinh_tap',
    sourceVi: `Định Tập · ${h.classicalNote}`,
    quoteVi: `${h.nameVi} (${h.palaceName}, tuổi ${h.startAge}–${h.endAge}): ${h.detailVi}`,
    ...(h.hanziOriginal ? { hanziOriginal: h.hanziOriginal } : {}),
  }));

  const classicalCitations = collectClassicalCitations({
    domains: meta.kbDomains,
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: [focusPalace.palaceName, oppPalace.palaceName],
    activeSilo: input.activeSilo,
    bazi: chart.bazi,
    fallbackAxioms: [...dinhTapActive, ...fallbackAxioms],
    maxCount: 3,
  });

  const combinatorialBrief = buildCombinatorialSynthesisBrief({
    chart,
    activeSheet: sheet,
    solverReport,
    kbRuleMap,
    domains: meta.kbDomains,
    focusPalace,
    multiSihua,
    activeSilo: input.activeSilo,
    maxCitations: 6,
  });

  const everydayCueParts: string[] = [];
  const focusAllStars = [
    ...(focusPalace.majorStars.length > 0 ? focusPalace.majorStars : focusPalace.borrowedMajorStars),
    ...focusPalace.minorStars,
  ];
  const qaSymbolMap: Readonly<Record<string, string>> = {
    'Mộc Dục': 'Mộc Dục (chăm chút hình thức, dễ nấn ná tiểu tiết)',
    'Đà La': 'Đà La (trì hoãn, làm kỹ nhưng dễ kéo dài thời gian)',
    'Kình Dương': 'Kình Dương (hành động nóng vội, dễ va chạm trực diện)',
    'Cự Môn': 'Cự Môn (nhạy lời ăn tiếng nói, hay phản biện)',
    'Tang Môn': 'Tang Môn (dễ lo âu, tâm trạng trầm)',
    'Bạch Hổ': 'Bạch Hổ (áp lực trực diện, không khí căng)',
    'Thiên Mã': 'Thiên Mã (di chuyển nhiều, đi lại mới mở việc)',
    'Lộc Tồn': 'Lộc Tồn (giữ tiền chặt, tích lũy chắc tay)',
    'Hỏa Tinh': 'Hỏa Tinh (bộc phát nhanh, dễ sốt ruột)',
    'Linh Tinh': 'Linh Tinh (âm ỉ trong lòng, bền bỉ kín đáo)',
    'Địa Không': 'Địa Không (ý tưởng khác số đông, dễ đổi kế hoạch)',
    'Địa Kiếp': 'Địa Kiếp (biến động bất ngờ, cần dự phòng)',
  };
  for (const st of focusAllStars) {
    const label = qaSymbolMap[st.name];
    if (label && !everydayCueParts.includes(label)) {
      everydayCueParts.push(
        st.sihuaTransform ? `${label} kèm ${st.sihuaTransform}` : label,
      );
      if (everydayCueParts.length >= 2) break;
    }
  }
  if (everydayCueParts.length > 0) {
    starAnalysisVi = `${starAnalysisVi} Ứng tượng đời thường dễ nhận ra tại cung ${focusPalace.palaceName}: ${everydayCueParts.join(' và ')}.`;
  }

  const answer: ExpertQaAnswer = {
    code,
    mode: 'FULL',
    topicId: intent.topicId,
    topicLabelVi,
    hanSeal: meta.hanSeal,
    questionEchoVi: req.questionText,
    focusYear: intent.focusYear,
    stepsTraceVi,
    verdictVi,
    starAnalysisVi,
    timingAnalysisVi,
    cautionAndAdviceVi,
    evidence: {
      focusPalaces: [
        buildFocusPalaceProof(focusPalace, `Chính cung (${focusPalace.palaceName})`),
        buildFocusPalaceProof(oppPalace, `Đối cung (${oppPalace.palaceName})`),
      ],
      classicalCitations,
    },
    disclaimerVi: baseDisclaimer,
    ...(specialNoticeVi ? { specialNoticeVi } : {}),
  };

  return { ok: true, answer, chart, bazi: chart.bazi, activeSheet: sheet, combinatorialBrief };
}
