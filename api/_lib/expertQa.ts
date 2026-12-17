import { resolveReadingHour } from './readingHour.js';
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
  type ZiweiDinhTapHitIR,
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
  projectInvariantThreePillarBazi,
} from './invariantSanitizer.js';
import type { ValidatedExpertAskRequest } from './validation.js';
import { vanmenhWasm } from './wasmDispatch.js';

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

const QA_MEDICAL_INTENT_RE =
  /(?:ung\s*thư|ung\s*bướu|tim\s*mạch|chẩn\s*đoán|điều\s*trị|uống\s*thuốc|dùng\s*thuốc|kê\s*đơn|phẫu\s*thuật|tiểu\s*phẫu|mổ\s*xẻ|đột\s*quỵ|tai\s*biến|tiểu\s*đường|đường\s*huyết|huyết\s*áp|khám\s*bác\s*sĩ|đi\s*khám|bác\s*sĩ|bệnh\s*viện|nhập\s*viện|cấp\s*cứu|triệu\s*chứng|viêm\s*loét|viêm\s*gan|viêm\s*phổi|bệnh\s*phổi|dạ\s*dày|gan\s*thận|suy\s*thận|bệnh\s*thận|sỏi\s*thận|gan\s*mật|xương\s*khớp|trầm\s*cảm|tâm\s*thần|mất\s*ngủ|suy\s*nhược|khối\s*u|tầm\s*soát|xét\s*nghiệm|\b(?:cancer|tumor|tumour|cardiac|heart\s*attack|stroke|diabetes|hypertension|blood\s*pressure|diagnos(?:e|is|tic)|treatment|therapy|surgery|medication|prescription|doctor|physician|hospital|symptom|disease)\b)/iu;

export function classifyQuestionIntent(
  questionText: string,
  explicitTopic?: ExpertQaTopicId,
  defaultYear = new Date().getFullYear(),
): ExpertQaIntent {
  const intent = vanmenhWasm<ExpertQaIntent>('qa.classifyIntent', {
    questionText,
    ...(explicitTopic ? { explicitTopic } : {}),
    defaultYear,
  });
  if (intent.topicId !== 'suc-khoe' && QA_MEDICAL_INTENT_RE.test(questionText)) {
    return {
      ...intent,
      topicId: 'suc-khoe',
      subIntent: 'HEALTH_CARE',
    };
  }
  return intent;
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
  return vanmenhWasm<ScannedYearHighlight[]>('qa.scanForwardYears', params);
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

const QA_ORGAN_DISEASE_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị|đường huyết|dạ dày|thận thủy|gan thận|gan mật|phòng bệnh sớm|phổi/i;

const QA_II11_CITATION_RE = /(?:II\.11|\b11\.[12](?:\.\d+)?\b)/i;

const BAC_PHAI_CORE_MINOR_STARS = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

const BAC_PHAI_BRIGHTNESS_PAREN_RE =
  /\s*\((?:Miếu(?:\s*địa)?|Vượng(?:\s*địa)?|Đắc(?:\s*địa)?|Bình(?:\s*hòa)?|Hãm(?:\s*địa)?|Lợi(?:\s*địa)?|Bất(?:\s*đắc\s*địa)?)\)/giu;

export function sanitizeBacPhaiExpertTextVi(text: string): string {
  return text
    .replace(BAC_PHAI_BRIGHTNESS_PAREN_RE, '')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

const BAC_PHAI_FORBIDDEN_REASON_RE =
  /Tiểu Hạn|Lưu Thái Tuế|Lưu Lộc Tồn|Lưu Thiên Mã|Lưu Kình Dương|Lưu Đà La|Lưu Tang Môn|Lưu Bạch Hổ/i;
const BAC_PHAI_FORBIDDEN_CITATION_RE =
  /紫微斗數全書|Toàn Thư|Tân Biên|廟旺|陷地|得地|平地|利地/i;

function filterPhiTinhForwardYears<T extends { readonly reasons: readonly string[] }>(
  hits: readonly T[],
  isPhiTinh: boolean,
): T[] {
  if (!isPhiTinh) return [...hits];
  const out: T[] = [];
  for (const hit of hits) {
    const cleanReasons = hit.reasons
      .filter((r) => !BAC_PHAI_FORBIDDEN_REASON_RE.test(r))
      .map(sanitizeBacPhaiExpertTextVi)
      .filter(Boolean);
    if (cleanReasons.length > 0) {
      out.push({ ...hit, reasons: cleanReasons });
    }
  }
  return out;
}

function normalizeCleanPunctuationVi(text: string): string {
  return text.replace(/\.{2,}/g, '.').replace(/\s{2,}/g, ' ').trim();
}

function isFilteredQaDinhTapHit(hit: ZiweiDinhTapHitIR): boolean {
  const fields = [
    hit.nameVi,
    hit.classicalNote,
    hit.detailVi,
    hit.adviceVi,
    hit.palaceName,
    hit.hanziOriginal,
  ];
  return fields.some(
    (field) =>
      typeof field === 'string' &&
      (QA_ORGAN_DISEASE_CLAIM_RE.test(field) || QA_II11_CITATION_RE.test(field)),
  );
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
  const resolved = resolveReadingHour(req);
  if (!resolved.ok) return resolved;
  const { isInvariant, effectiveBranch, effectiveTemporal: temporal } = resolved;
  const intent = classifyQuestionIntent(req.questionText, req.topicId, input.targetYear);
  const meta = TOPIC_META[intent.topicId];
  const topicLabelVi = intent.topicId === 'nam-hien-tai' ? `Năm ${intent.focusYear}` : meta.labelVi;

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
    const bazi = projectInvariantThreePillarBazi(
      castBaziChart(temporal, input.gender, intent.focusYear),
    );
    const yearPillarVi = `${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi}`;
    const monthPillarVi = `${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi}`;
    const dayPillarVi = `${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi}`;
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
        'Khóa chế độ bất biến — không suy đoán 12 cung Tử Vi khi chưa rõ giờ sinh',
        `Ghi nhận phạm vi 3 trụ theo ngày sinh (Năm – Tháng – Ngày: ${yearPillarVi} · ${monthPillarVi} · ${dayPillarVi}), giữ nguyên trạng thái chờ trụ Giờ`,
      ],
      verdictVi: `Vì bạn chưa xác nhận giờ sinh chính xác, hệ thống không đoán bừa cung Tử Vi cho câu hỏi về ${topicLabelVi.toLowerCase()}. Ở phạm vi 3 trụ theo ngày sinh (Năm – Tháng – Ngày), chỉ xác định được can chi ba trụ và trục Nhật Chủ ${bazi.dayMasterStemVi} (hành ${bazi.dayMasterElementVi}); chưa đủ 4 trụ để kết luận độ mạnh yếu hay hành điều tiết toàn cục khi thiếu trụ Giờ.`,
      starAnalysisVi: `Ba trụ bất biến của ngày sinh gồm ${yearPillarVi} (Năm), ${monthPillarVi} (Tháng) và ${dayPillarVi} (Ngày), lấy Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) làm trục gốc. Do trụ Giờ chiếm 2 trong 8 chữ của Tứ Trụ và có thể bổ sung căn khí, làm thấu tàng can hoặc đổi thế hình xung hợp địa chi, hệ thống chỉ mô tả khung can chi 3 trụ và không suy diễn kết luận 4 trụ khi chưa khóa giờ sinh.`,
      timingAnalysisVi: `Để xác định chính xác từng năm thuận lợi hay thử thách quanh mốc ${intent.focusYear}, bạn cần hoàn tất bước Khảo Giờ Sinh (chỉ mất khoảng 2 phút với bộ câu hỏi trắc nghiệm đời thực) để hệ thống định đúng 12 cung Tử Vi và đủ 4 trụ Bát Tự.`,
      cautionAndAdviceVi: `Trong lúc chưa khóa giờ sinh, chỉ nên tham khảo khung can chi 3 trụ Năm – Tháng – Ngày và tránh chốt các quyết định lớn dựa trên suy đoán thiếu trụ Giờ. Chọn mục "Khảo Giờ Sinh" để xác thực giờ sinh và mở toàn bộ luận giải 12 cung.`,
      evidence: {
        focusPalaces: [],
        classicalCitations: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Bình Chân Thuyên · Nguyên tắc Tứ Trụ Bát Tự',
            quoteVi:
              'Đắc thời chưa chắc mạnh, thất thời chưa chắc yếu; khi thiếu trụ Giờ (2 trong 8 chữ của Tứ Trụ), chưa đủ căn cứ xét thông căn và hình xung toàn cục để chốt độ mạnh yếu hay hành điều tiết của mệnh cục.',
          },
        ],
      },
      disclaimerVi: baseDisclaimer,
    };
    return { ok: true, answer, chart: null, bazi, activeSheet: null, combinatorialBrief: null };
  }

  const chart = compileChartIR({
    temporal,
    gender: input.gender,
    targetYear: intent.focusYear,
    ...(input.activeSilo === 'bac-phai-phi-tinh' ? { includeBacPhaiPhiTinh: true } : {}),
  });

  // FULL deterministic mode
  const rawSheet =
    input.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
      ? chart.ziweiBacPhaiPhiTinh
      : input.activeSilo === 'toan-thu'
        ? chart.ziweiToanThu
        : chart.ziweiNamPhai;
  const isPhiTinh = rawSheet.silo === 'bac-phai-phi-tinh';
  const pureSheet: ZiweiChartIR = isPhiTinh
    ? {
        ...rawSheet,
        palaces: rawSheet.palaces.map((p) => ({
          ...p,
          tuanTrung: false,
          trietLo: false,
          thaiTueStar: '',
          trangSinhStar: '',
          bacSyStar: '',
          tamKhongTypes: [],
          tuLinhPresent: [],
          majorStars: p.majorStars.map((s) => ({ ...s, brightness: null })),
          borrowedMajorStars: p.borrowedMajorStars.map((s) => ({ ...s, brightness: null })),
          minorStars: p.minorStars
            .filter((s) => BAC_PHAI_CORE_MINOR_STARS.has(s.name))
            .map((s) => ({ ...s, brightness: null })),
        })),
      }
    : rawSheet;
  const birthYear = temporal.lunarActive.lunarYear || input.year;
  const nominalAge = pureSheet.luuNien?.nominalAge ?? Math.max(1, intent.focusYear - birthYear + 1);
  const palaceScores = computeExpertPalaceScores(pureSheet);
  const scoreMap = new Map<number, ExpertPalaceScore>(palaceScores.map((s) => [s.branchIndex, s]));
  const daiHanRoadmap = buildDaiHanRoadmap(pureSheet, palaceScores, birthYear, nominalAge);
  const multiSihua = analyzeZiweiMultiLayerSihua(pureSheet, temporal, {
    targetYear: intent.focusYear,
    gengVariant: input.gengSihuaVariant ?? 'default',
  });
  const careerLens = getCareerContextLens(input.careerCategory);
  const patterns = isPhiTinh ? [] : detectStructuredPatterns(pureSheet);
  const dinhTap = isPhiTinh ? { activeHits: [], allHits: [] } : detectDinhTapCuc(pureSheet, birthYear);
  const rules = getKbRules();
  const kbRuleMap = getKbRuleMap();
  const solverReport = evaluateRulesDAG(chart, rules, { careerCategory: input.careerCategory });

  const menh = pureSheet.palaces[pureSheet.menhBranch]!;
  const than = pureSheet.palaces[pureSheet.thanBranch]!;
  const focusPalace =
    intent.topicId === 'nam-hien-tai' && pureSheet.luuNien
      ? pureSheet.palaces[pureSheet.luuNien.luuNienPalaceBranch]!
      : findPalace(pureSheet, meta.palaceName);
  const oppPalace = pureSheet.palaces[(focusPalace.branchIndex + 6) % 12]!;
  const adjLeft = pureSheet.palaces[(focusPalace.branchIndex + 11) % 12]!;
  const adjRight = pureSheet.palaces[(focusPalace.branchIndex + 1) % 12]!;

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
    : describeCrossPalaceCausality(pureSheet, scoreMap, focusPalace);
  const focusTimingAnchorVi = describeTimingAnchor({
    palaceScore: focusScore,
    activeDh,
    nominalAge,
    targetYear: intent.focusYear,
    cucNumber: pureSheet.cucNumber,
    multiSihua,
  });

  // =========================================================================
  // TOPIC-SPECIFIC DEEP MASTER SYNTHESIS
  // =========================================================================
  if (intent.topicId === 'tinh-duyen') {
    const bonusBranches = isPhiTinh
      ? []
      : [
          findStarPalace(pureSheet, 'Hồng Loan')?.branchIndex,
          findStarPalace(pureSheet, 'Thiên Hỷ')?.branchIndex,
          findStarPalace(pureSheet, 'Đào Hoa')?.branchIndex,
        ].filter((b): b is number => typeof b === 'number');

    const marriageYears = filterPhiTinhForwardYears(
      scanForwardYears({
        temporal,
        gender: input.gender,
        silo: pureSheet.silo,
        startYear: Math.max(intent.focusYear, birthYear + 21),
        spanYears: 12,
        targetPalaceName: 'Phu Thê',
        targetBranchIndex: focusPalace.branchIndex,
        oppBranchIndex: oppPalace.branchIndex,
        tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
        tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
        bonusBranches,
        daiHanRoadmap,
      }),
      isPhiTinh,
    );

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

    const formatClassicalStatusVi = (ps: ExpertPalaceScore): string => {
      const cp = ps.classicalProfile;
      return cp
        ? `ở mức ${ps.tierVi} (Nội lực ${cp.strengthVi}, Áp lực ${cp.pressureVi})`
        : `ở mức ${ps.tierVi}`;
    };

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

      verdictVi = `Cung Phu Thê (${focusPalace.branchVi}) ${formatClassicalStatusVi(focusScore)}, có ${focusInfo.starPhraseVi}. ${partnerNounCap} thường mang khí chất ${temperamentPhrase}; ${outerBehaviorPhrase}. Về tương tác hôn nhân: ${loveDynamicPhrase}. ${relationshipDynamic}`;
    } else if (nominalAge < minRecommendAge) {
      verdictVi = `Với lá số này, ${addr} chưa nên vội lập gia đình ở tuổi ${nominalAge}. Thuận hơn cả là nên duyên từ khoảng ${minRecommendAge} tuổi trở đi${
        bestMarriageDh ? `, trong đại hạn ${bestMarriageDh.startAge}–${bestMarriageDh.endAge} tuổi (cung ${bestMarriageDh.palaceName})` : ''
      }${hasDelay ? ', và lấy muộn một nhịp thì nét đẹp của cung Phu Thê mới phát huy trọn vẹn.' : ' khi nền tảng công việc và tâm lý đã vững.'}`;
    } else {
      verdictVi = `Ở tuổi ${nominalAge}, cung Phu Thê ${formatClassicalStatusVi(focusScore)}. ${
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
    const spouseStarPal = findStarPalace(pureSheet, spouseStarName);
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
        ? `Sao đại diện ${input.gender === 'male' ? 'người vợ' : 'người chồng'} là ${spouseStarName}${!isPhiTinh && spouseStarObj.brightness ? ` (${spouseStarObj.brightness})` : ''} đóng tại cung ${spouseStarPal.palaceName} (${spouseStarPal.branchVi}), nhắc hai người chủ động vun đắp và chia sẻ trách nhiệm tài chính rõ ràng.`
        : 'Hai người cần thống nhất rõ quan điểm tài chính và chia sẻ trách nhiệm gia đình ngay từ đầu.'
    }`;
  } else if (intent.topicId === 'cong-danh') {
    const careerYears = filterPhiTinhForwardYears(
      scanForwardYears({
        temporal,
        gender: input.gender,
        silo: pureSheet.silo,
        startYear: intent.focusYear,
        spanYears: 8,
        targetPalaceName: 'Quan Lộc',
        targetBranchIndex: focusPalace.branchIndex,
        oppBranchIndex: oppPalace.branchIndex,
        tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
        tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
        bonusBranches: [menh.branchIndex],
        daiHanRoadmap,
      }),
      isPhiTinh,
    );

    const roleGuide =
      nominalAge < 18
        ? 'hãy thử các hoạt động học tập khác nhau trước khi chọn nghề'
        : nominalAge > 55
        ? `ở tuổi ${nominalAge}, vai trò hiệu quả nhất với ${careerLens.labelVi} là cố vấn, kiểm soát chất lượng hoặc dẫn dắt đội ngũ kế cận`
        : `với ${careerLens.labelVi}, ${addr} hợp vị thế ${careerLens.roleByMode[focusInfo.profile.careerMode]}`;

    const quanStatusVi = focusScore.classicalProfile
      ? `ở mức ${focusScore.tierVi} (Nội lực ${focusScore.classicalProfile.strengthVi}, Áp lực ${focusScore.classicalProfile.pressureVi})`
      : `ở mức ${focusScore.tierVi}`;
    verdictVi = `Quan Lộc (${focusPalace.branchVi}) ${quanStatusVi}; ${roleGuide}. ${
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
    const moneyYears = filterPhiTinhForwardYears(
      scanForwardYears({
        temporal,
        gender: input.gender,
        silo: pureSheet.silo,
        startYear: intent.focusYear,
        spanYears: 8,
        targetPalaceName: focusPalace.palaceName,
        targetBranchIndex: focusPalace.branchIndex,
        oppBranchIndex: oppPalace.branchIndex,
        tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
        tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
        bonusBranches: [findPalace(pureSheet, isProperty ? 'Tài Bạch' : 'Điền Trạch').branchIndex],
        daiHanRoadmap,
      }),
      isPhiTinh,
    );

    const moneyStatusVi = focusScore.classicalProfile
      ? `ở mức ${focusScore.tierVi} (Nội lực ${focusScore.classicalProfile.strengthVi}, Áp lực ${focusScore.classicalProfile.pressureVi})`
      : `ở mức ${focusScore.tierVi}`;
    verdictVi = isProperty
      ? `Cung Điền Trạch (${focusPalace.branchVi}) ${moneyStatusVi}. ${
          focusScore.score >= 68
            ? 'Lá số có nền tảng nhà đất khá vững; càng về trung vận càng dễ an cư và tích lũy tài sản cố định bền vững.'
            : 'Chuyện mua nhà đất nên đi theo hướng tích lũy chậm chắc, ưu tiên pháp lý minh bạch và không vay trả góp vượt quá 1/3 thu nhập hằng tháng.'
        }`
      : `Cung Tài Bạch (${focusPalace.branchVi}) ${moneyStatusVi}. ${addrCap} ${
          focusScore.score >= 70
            ? `có khả năng tạo dòng thu ổn định trong bối cảnh ${careerLens.labelVi} nếu duy trì kỷ luật chuyển tiền lời sang tài sản an toàn.`
            : `kiếm được nhưng dễ hao tán vào các khoản phát sinh bất ngờ; ưu tiên bịt điểm rò rỉ và phòng thủ vốn quan trọng hơn tìm kênh lãi nóng.`
        }`;

    const drainList = focusScore.satStars.filter((s) =>
      s === 'Đại Hao' || s === 'Tiểu Hao' || s === 'Địa Không' || s === 'Địa Kiếp' || s === 'Hóa Kỵ' || STRONG_SAT_STARS.has(s),
    );
    starAnalysisVi = `Tại cung ${focusPalace.palaceName} (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}: ${focusInfo.profile.moneyHabit}. ${focusCausalityVi}${
      drainList.length > 0 ? ` Điểm dễ hao hụt nằm ở ${drainList.slice(0, 3).join(', ')}.` : ''
    } Với ${careerLens.labelVi}: ${careerLens.cashflowNoteVi}.${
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
    verdictVi = `Cung Tật Ách (${focusPalace.branchVi}) gợi bạn nhìn lại nhịp sinh hoạt khi chịu áp lực. Lá số không xác định bệnh hay nguy cơ mắc bệnh.`;
    starAnalysisVi = `Tật Ách có ${focusInfo.starPhraseVi}. Đối chiếu riêng theo Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi}, Dụng Thần ${dungThan}, Hỷ Thần ${hyThan}. Đây là cách gọi trong hệ thống truyền thống.`;
    timingAnalysisVi = `Trong năm ${intent.focusYear}, khi lịch làm việc thay đổi, thói quen nào của bạn bị gián đoạn trước tiên?`;
    cautionAndAdviceVi = 'Hãy dựa vào triệu chứng thực tế và ý kiến chuyên môn khi quyết định đi khám.';
    specialNoticeVi = {
      hanSeal: '疾',
      titleVi: 'Lưu ý về sức khỏe',
      bodyVi: 'Tử Vi và Bát Tự không thay thế chẩn đoán hay phác đồ điều trị của bác sĩ chuyên khoa.',
    };
  } else if (intent.topicId === 'con-cai') {
    const childYears = filterPhiTinhForwardYears(
      scanForwardYears({
        temporal,
        gender: input.gender,
        silo: pureSheet.silo,
        startYear: intent.focusYear,
        spanYears: 8,
        targetPalaceName: 'Tử Tức',
        targetBranchIndex: focusPalace.branchIndex,
        oppBranchIndex: oppPalace.branchIndex,
        tri1BranchIndex: (focusPalace.branchIndex + 4) % 12,
        tri2BranchIndex: (focusPalace.branchIndex + 8) % 12,
        bonusBranches: [findPalace(pureSheet, 'Điền Trạch').branchIndex],
        daiHanRoadmap,
      }),
      isPhiTinh,
    );

    const childStatusVi = focusScore.classicalProfile
      ? `ở mức ${focusScore.tierVi} (Nội lực ${focusScore.classicalProfile.strengthVi}, Áp lực ${focusScore.classicalProfile.pressureVi})`
      : `ở mức ${focusScore.tierVi}`;
    verdictVi = `Cung Tử Tức (${focusPalace.branchVi}) ${childStatusVi}. ${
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

    cautionAndAdviceVi = `Cách đồng hành tốt nhất là tạo không gian khuyến khích tính tự lập, tôn trọng cá tính riêng của con thay vì áp đặt kỳ vọng cứng nhắc; nếu có kế hoạch đón thêm thành viên mới, nên chuẩn bị tốt thời gian, tài chính và nền nếp sinh hoạt của gia đình.`;
  } else {
    // nam-hien-tai / specific year outlook
    const ln = pureSheet.luuNien;
    const wave = computeMonthlyFortuneWave(pureSheet, temporal, palaceScores, intent.focusYear);
    const bestMonths = wave.filter((m) => m.tag === 'DINH_LOC');
    const worstMonths = wave.filter((m) => m.tag === 'DAY_HAN');
    const hoaLoc = ln?.luuNienSihua.find((s) => s.transform === 'Hóa Lộc');
    const hoaKy = ln?.luuNienSihua.find((s) => s.transform === 'Hóa Kỵ');
    const tieuHan = ln ? pureSheet.palaces[ln.tieuHanPalaceBranch]! : menh;
    const lnShift = focusScore.annualDelta ?? 0;
    const lnPulseVi =
      focusScore.classicalProfile?.annualPulseVi ??
      (lnShift >= 2 ? 'Thuận nhịp' : lnShift <= -2 ? 'Chậm lại' : 'Bình hòa');
    const lnShiftLabel = `nền ${focusScore.tierVi.toLowerCase()}, nhịp năm ${lnPulseVi.toLowerCase()}`;

    verdictVi = isPhiTinh
      ? `Năm ${intent.focusYear} (${ln?.yearCanChiVi ?? intent.focusYear}, tuổi âm ${nominalAge}) có Lưu Niên nhập cung ${focusPalace.palaceName} (${focusPalace.branchVi}, ${lnShiftLabel}). Trọng tâm năm nay xoay quanh ${formatPalaceLabelVi(focusPalace.palaceName)} qua mạch Phi Tứ Hóa Đại Vận và Lưu Niên.`
      : `Năm ${intent.focusYear} (${ln?.yearCanChiVi ?? intent.focusYear}, tuổi âm ${nominalAge}) có Lưu Niên nhập cung ${focusPalace.palaceName} (${focusPalace.branchVi}, ${lnShiftLabel}) và Tiểu Hạn tại ${tieuHan.palaceName}. Trọng tâm năm nay xoay quanh ${formatPalaceLabelVi(focusPalace.palaceName)}${tieuHan.palaceName !== focusPalace.palaceName ? `, đồng thời gắn với ${formatPalaceLabelVi(tieuHan.palaceName)}` : ''}.`;

    starAnalysisVi = `Tại cung Lưu Niên ${focusPalace.palaceName} (${focusPalace.branchVi}) có ${focusInfo.starPhraseVi}. ${
      isPhiTinh ? `${describeLaiNhanCungVi(multiSihua)} ` : ''
    }${focusCausalityVi} Trong năm ${intent.focusYear}, ${
      hoaLoc ? `Lưu Hóa Lộc (${hoaLoc.starName}) mở cơ hội ở cung ${hoaLoc.palaceName}` : 'dòng tài lộc ở mức bình ổn'
    }${hoaKy ? `, trong khi Lưu Hóa Kỵ (${hoaKy.starName}) đặt điểm cần thận trọng tại cung ${hoaKy.palaceName}` : ''}.`;

    const lnTrigger = isPhiTinh
      ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [menh.branchIndex, findPalace(pureSheet, 'Tài Bạch').branchIndex, findPalace(pureSheet, 'Quan Lộc').branchIndex, ...(activeDh ? [activeDh.branchIndex] : [])], intent.focusYear)}`
      : '';
    timingAnalysisVi = `${focusTimingAnchorVi} Nhịp 12 tháng âm lịch năm ${intent.focusYear}: thời điểm Đỉnh Lộc sáng nhất để chốt việc quan trọng rơi vào ${bestMonths
      .map((m) => `tháng ${m.lunarMonth} ÂL (${m.palaceName}, ${m.pulseLabelVi ?? 'Thuận nhịp'})`)
      .join(' và ')}; các tháng Đáy Hạn nên đi chậm là ${worstMonths
      .map((m) => `tháng ${m.lunarMonth} ÂL (${m.palaceName}, ${m.pulseLabelVi ?? 'Chậm lại'})`)
      .join(' và ')}.${lnTrigger}`;

    cautionAndAdviceVi = `Điều nên làm ngay trong năm ${intent.focusYear}: tập trung khai thác đúng cung có Lưu Hóa Lộc${hoaLoc ? ` (${hoaLoc.palaceName})` : ''} vào các tháng sáng, đồng thời chủ động phòng ngừa giấy tờ – cảm xúc – tài chính tại cung có Lưu Hóa Kỵ${hoaKy ? ` (${hoaKy.palaceName})` : ''}.`;
  }

  const isHealthTopic = intent.topicId === 'suc-khoe';
  const fallbackAxioms: ExpertCitation[] = isHealthTopic
    ? [
        {
          kind: 'classical_axiom',
          sourceVi: 'Cùng Thông Bảo Giám · Nguyên tắc Điều Hầu Bát Tự',
          quoteVi:
            chart.bazi.dieuHau.summaryVi ||
            `Nhật Chủ ${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi}) cân bằng khí hậu và nhịp sinh hoạt theo ngũ hành Bát Tự.`,
        },
      ]
    : [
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

  const dinhTapActive =
    isHealthTopic || isPhiTinh
      ? []
      : dinhTap.activeHits
          .filter((h) => !isFilteredQaDinhTapHit(h))
          .slice(0, 1)
          .map<ExpertCitation>((h) => ({
            kind: 'dinh_tap',
            sourceVi: `Định Tập · ${h.classicalNote}`,
            quoteVi: `${h.nameVi} (${h.palaceName}, tuổi ${h.startAge}–${h.endAge}): ${h.detailVi}`,
            ...(h.hanziOriginal ? { hanziOriginal: h.hanziOriginal } : {}),
          }));

  const rawClassicalCitations = collectClassicalCitations({
    domains: meta.kbDomains,
    solverReport,
    kbRuleMap,
    patterns: isHealthTopic || isPhiTinh ? [] : patterns,
    palaceNames: isHealthTopic ? [] : [focusPalace.palaceName, oppPalace.palaceName],
    activeSilo: input.activeSilo,
    bazi: chart.bazi,
    fallbackAxioms: [...dinhTapActive, ...fallbackAxioms],
    maxCount: 3,
  });

  const filteredPhiTinhCitations = isPhiTinh
    ? rawClassicalCitations
        .filter(
          (c) =>
            !BAC_PHAI_FORBIDDEN_CITATION_RE.test(
              `${c.sourceVi} ${c.quoteVi} ${c.hanziOriginal ?? ''}`,
            ),
        )
        .map((c) => ({
          ...c,
          sourceVi: sanitizeBacPhaiExpertTextVi(c.sourceVi),
          quoteVi: sanitizeBacPhaiExpertTextVi(c.quoteVi),
        }))
    : rawClassicalCitations;

  const classicalCitations =
    isPhiTinh && filteredPhiTinhCitations.length === 0
      ? fallbackAxioms
      : filteredPhiTinhCitations;

  const combinatorialBrief = buildCombinatorialSynthesisBrief({
    chart,
    activeSheet: pureSheet,
    solverReport,
    kbRuleMap,
    domains: meta.kbDomains,
    focusPalace,
    multiSihua,
    activeSilo: input.activeSilo,
    maxCitations: 6,
  });

  const suppressEverydayCue = isHealthTopic || focusPalace.palaceName === 'Tật Ách';
  if (!suppressEverydayCue) {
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
  }

  const sanitizedSpecialNotice =
    isPhiTinh && specialNoticeVi
      ? {
          ...specialNoticeVi,
          titleVi: sanitizeBacPhaiExpertTextVi(specialNoticeVi.titleVi),
          bodyVi: sanitizeBacPhaiExpertTextVi(specialNoticeVi.bodyVi),
        }
      : specialNoticeVi;

  const answer: ExpertQaAnswer = {
    code,
    mode: 'FULL',
    topicId: intent.topicId,
    topicLabelVi,
    hanSeal: meta.hanSeal,
    questionEchoVi: req.questionText,
    focusYear: intent.focusYear,
    stepsTraceVi: isPhiTinh ? stepsTraceVi.map(sanitizeBacPhaiExpertTextVi) : stepsTraceVi,
    verdictVi: normalizeCleanPunctuationVi(isPhiTinh ? sanitizeBacPhaiExpertTextVi(verdictVi) : verdictVi),
    starAnalysisVi: normalizeCleanPunctuationVi(
      isPhiTinh ? sanitizeBacPhaiExpertTextVi(starAnalysisVi) : starAnalysisVi,
    ),
    timingAnalysisVi: normalizeCleanPunctuationVi(
      isPhiTinh ? sanitizeBacPhaiExpertTextVi(timingAnalysisVi) : timingAnalysisVi,
    ),
    cautionAndAdviceVi: normalizeCleanPunctuationVi(
      isPhiTinh ? sanitizeBacPhaiExpertTextVi(cautionAndAdviceVi) : cautionAndAdviceVi,
    ),
    evidence: {
      focusPalaces: [
        buildFocusPalaceProof(focusPalace, `Chính cung (${focusPalace.palaceName})`),
        buildFocusPalaceProof(oppPalace, `Đối cung (${oppPalace.palaceName})`),
      ],
      classicalCitations,
    },
    disclaimerVi: baseDisclaimer,
    ...(sanitizedSpecialNotice ? { specialNoticeVi: sanitizedSpecialNotice } : {}),
  };

  return { ok: true, answer, chart, bazi: chart.bazi, activeSheet: pureSheet, combinatorialBrief };
}
