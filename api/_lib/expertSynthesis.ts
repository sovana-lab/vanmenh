import { palaceContext } from '../../shared/palaceContext.js';
import { relationshipReading } from '../../shared/relationship.js';
import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
  type ZiweiPalaceIR,
} from 'sovana-kernel';
import type { SolverReportIR } from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
  computePastThreeYears,
  detectTuHuyetAlert,
  getEffectiveMajorStars,
  rankStructuralHierarchy,
  type StructuralHierarchySummary,
} from './expertScoring.js';
import type {
  ExpertAspectCard,
  ExpertChapter,
  ExpertCitation,
  ExpertPalaceScore,
  ExpertQaTopicMeta,
  ExpertReportViewModel,
  ExpertSuggestedQuestion,
} from './expertTypes.js';
import type { ValidatedBirthInput } from './validation.js';
import {
  buildBaziThreePillarBoundaryNoteVi,
  buildCombinatorialSynthesisBrief,
  capCitationText,
  cleanClassicalSource,
  collectClassicalCitations,
  collectTechnicalSynthesisNotes,
  II11_CITATION_RE,
  isFilteredZiweiTatAchNode,
  isPhiTinhForbiddenCross,
  isSiloAllowedForNode,
  isVerifiedClassicalRule,
  ORGAN_DISEASE_CLAIM_RE,
  resolveEffectiveBaziAssessment,
  type EffectiveBaziAssessment,
  type TechnicalSynthesisNote,
  type VerifiedClassicalCitation,
} from './ziwei-reading/classicalCitations.js';
import {
  buildDaiHanRoadmap,
  buildQaPresets,
  describeAnnualShiftPlain,
  describeCrossPalaceCausality,
  describeLaiNhanCungVi,
  describePhiTinhLuuNguyetTriggers,
  describePhiTinhPalaceCausality,
  describeTimingAnchor,
  findPalaceByName,
  formatPalaceContextExplanation,
  formatPalaceLabelVi,
  getAdjacentPalaces,
  getCareerContextLens,
  translateCucMenhPlain,
} from './ziwei-reading/palaceCausality.js';
import {
  buildFocusPalaceProof,
  describeDualStarBlendVi,
  describeTaiDrainGuidanceVi,
  formatStarsWithBrightness,
  getPalaceMajorProfile,
  isBrightStar,
  STAR_PLAIN_PROFILE,
  type StarPlainProfile,
} from './ziwei-reading/starPlainProfiles.js';

export {
  STAR_PLAIN_PROFILE,
  isBrightStar,
  formatStarsWithBrightness,
  getPalaceMajorProfile,
  buildFocusPalaceProof,
  type StarPlainProfile,
} from './ziwei-reading/starPlainProfiles.js';
export {
  cleanClassicalSource,
  isVerifiedClassicalRule,
  isEditorialSynthesisRule,
  resolveEffectiveBaziAssessment,
  buildBaziThreePillarBoundaryNoteVi,
  isPhiTinhForbiddenCross,
  collectTechnicalSynthesisNotes,
  collectClassicalCitations,
  buildCombinatorialSynthesisBrief,
  type TechnicalSynthesisNote,
  type VerifiedClassicalCitation,
  type EffectiveBaziAssessment,
  type CombinatorialSynthesisBrief,
} from './ziwei-reading/classicalCitations.js';
export {
  formatPalaceLabelVi,
  getCareerContextLens,
  describeCrossPalaceCausality,
  describeLaiNhanCungVi,
  describePhiTinhPalaceCausality,
  describePhiTinhLuuNguyetTriggers,
  describeAnnualShiftPlain,
  describeTimingAnchor,
  buildDaiHanRoadmap,
  type CareerContextLens,
} from './ziwei-reading/palaceCausality.js';

export interface BuildExpertReportParams {
  patterns?: ReturnType<typeof detectStructuredPatterns>;
  dinhTap?: ReturnType<typeof detectDinhTapCuc>;
  input: ValidatedBirthInput;
  temporal: NormalizedBirthTemporal;
  chart: ChartIR;
  activeSheetIr: ZiweiChartIR;
  menhCucRelationVi: string;
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
}

const NEUTRAL_TAT_ACH_REMEDY_VI =
  'Chủ động điều tiết nhịp làm việc – nghỉ ngơi, giữ giờ ngủ ổn định và phân bổ lịch sinh hoạt điều độ theo thực tế đời sống.';
const NEUTRAL_TAT_ACH_HEADLINE_VI =
  'Cung Tật Ách cần ưu tiên giữ nhịp sinh hoạt điều độ và cân bằng nghỉ ngơi.';
const NEUTRAL_TAT_ACH_REASON_VI =
  'Trục cung Tật Ách có nhiều yếu tố cần lưu tâm về nhịp độ sinh hoạt; chỉ mang ý nghĩa tham chiếu văn hóa về cân bằng làm việc và nghỉ ngơi.';
const NEUTRAL_TAT_ACH_SOURCE_VI =
  'Tổng hợp kỹ thuật Vận Mệnh · Tham chiếu văn hóa nhịp sinh hoạt';

function sanitizeTuHuyetAlert(
  alert: ReturnType<typeof detectTuHuyetAlert>,
): ReturnType<typeof detectTuHuyetAlert> {
  const isTatAch = alert.palaceName === 'Tật Ách';
  const hasClinicalOrII11 = (text: string | undefined): boolean =>
    typeof text === 'string' &&
    (ORGAN_DISEASE_CLAIM_RE.test(text) || II11_CITATION_RE.test(text));

  if (
    !isTatAch &&
    !hasClinicalOrII11(alert.remedyVi) &&
    !hasClinicalOrII11(alert.headlineVi) &&
    !hasClinicalOrII11(alert.plainReasonVi) &&
    !hasClinicalOrII11(alert.sourceVi)
  ) {
    return alert;
  }

  return {
    ...alert,
    headlineVi: hasClinicalOrII11(alert.headlineVi)
      ? NEUTRAL_TAT_ACH_HEADLINE_VI
      : alert.headlineVi,
    plainReasonVi: hasClinicalOrII11(alert.plainReasonVi)
      ? NEUTRAL_TAT_ACH_REASON_VI
      : alert.plainReasonVi,
    remedyVi:
      isTatAch || hasClinicalOrII11(alert.remedyVi)
        ? NEUTRAL_TAT_ACH_REMEDY_VI
        : alert.remedyVi,
    sourceVi: hasClinicalOrII11(alert.sourceVi)
      ? NEUTRAL_TAT_ACH_SOURCE_VI
      : alert.sourceVi,
  };
}

export function buildExpertReport(params: BuildExpertReportParams): ExpertReportViewModel {
  const { input, temporal, chart, activeSheetIr: sheet, menhCucRelationVi, solverReport, kbRuleMap } = params;
  const targetYear = input.targetYear;
  const birthYear = temporal.lunarActive.lunarYear || input.year;
  const nominalAge = sheet.luuNien?.nominalAge ?? Math.max(1, targetYear - birthYear + 1);
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';

  const multiSihua = analyzeZiweiMultiLayerSihua(sheet, temporal, {
    targetYear,
    gengVariant: input.gengSihuaVariant ?? 'default',
  });
  const palaceScores = computeExpertPalaceScores(sheet, {
    multiSihua,
    targetYear,
    nominalAge,
  });
  const scoreByBranch = new Map(palaceScores.map((s) => [s.branchIndex, s]));
  const tuHuyetAlert = sanitizeTuHuyetAlert(detectTuHuyetAlert(sheet, palaceScores, birthYear));
  const pastYears = computePastThreeYears(temporal, input.gender, birthYear, targetYear, sheet.silo);
  const monthlyWave = computeMonthlyFortuneWave(sheet, temporal, palaceScores, targetYear);
  const patterns = params.patterns ?? detectStructuredPatterns(sheet);
  const dinhTap = params.dinhTap ?? detectDinhTapCuc(sheet, birthYear);
  const daiHanRoadmap = buildDaiHanRoadmap(sheet, palaceScores, birthYear, nominalAge);
  const careerLens = getCareerContextLens(input.careerCategory);

  const menh = sheet.palaces[sheet.menhBranch]!;
  const oppMenh = sheet.palaces[(sheet.menhBranch + 6) % 12]!;
  const than = sheet.palaces[sheet.thanBranch]!;
  const phuc = findPalaceByName(sheet, 'Phúc Đức');
  const quan = findPalaceByName(sheet, 'Quan Lộc');
  const tai = findPalaceByName(sheet, 'Tài Bạch');
  const dien = findPalaceByName(sheet, 'Điền Trạch');
  const phuThe = findPalaceByName(sheet, 'Phu Thê');
  const tuTuc = findPalaceByName(sheet, 'Tử Tức');
  const tat = findPalaceByName(sheet, 'Tật Ách');
  const thienDi = findPalaceByName(sheet, 'Thiên Di');

  const menhInfo = getPalaceMajorProfile(menh, isPhiTinh);
  const thanInfo = getPalaceMajorProfile(than, isPhiTinh);
  const quanInfo = getPalaceMajorProfile(quan, isPhiTinh);
  const taiInfo = getPalaceMajorProfile(tai, isPhiTinh);
  const dienInfo = getPalaceMajorProfile(dien, isPhiTinh);
  const phuTheInfo = getPalaceMajorProfile(phuThe, isPhiTinh);
  const tuTucInfo = getPalaceMajorProfile(tuTuc, isPhiTinh);
  const tatInfo = getPalaceMajorProfile(tat, isPhiTinh);

  const menhScore = scoreByBranch.get(menh.branchIndex)!;
  const quanScore = scoreByBranch.get(quan.branchIndex)!;
  const taiScore = scoreByBranch.get(tai.branchIndex)!;
  const dienScore = scoreByBranch.get(dien.branchIndex)!;
  const phuTheScore = scoreByBranch.get(phuThe.branchIndex)!;
  const tatScore = scoreByBranch.get(tat.branchIndex)!;

  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const bestDh = [...daiHanRoadmap].filter((d) => d.startAge >= 20 && d.startAge <= 65).sort((a, b) => b.score - a.score)[0];

  const topGoodPattern = patterns.find((p) => p.effectiveLevel === 'THUONG_CACH' || p.effectiveLevel === 'CAT_CACH');
  const archetypeTitleVi = topGoodPattern
    ? `${topGoodPattern.nameVi} · Mẫu người ${menhInfo.profile.archetypeShort}`
    : `Mẫu người ${menhInfo.primaryStar?.name ?? 'Vô Chính Diệu'}: ${menhInfo.profile.archetypeShort}`;

  const cucMenhPlainVi = translateCucMenhPlain(menhCucRelationVi, sheet.cucNameVi, sheet.banMenhNapAmVi);

  const activeDaiHanSummaryVi = activeDh
    ? `Bạn đang ở đại hạn ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) tại cung ${activeDh.palaceName} (${activeDh.branchVi}) — ${activeDh.verdictVi.toLowerCase()}.`
    : nominalAge > 70
      ? `Ở tuổi âm ${nominalAge} (giai đoạn hậu vận an nhàn), trọng tâm là dưỡng sinh, giữ tinh thần thư thái và vun đắp phúc đức gia đình.`
      : `Lá số đang trong giai đoạn đồng hạn đầu đời (dưới ${sheet.cucNumber} tuổi âm), trọng tâm là nuôi dưỡng thể chất và nền tảng học hỏi.`;

  const oneMinuteVerdictVi = `Cung Mệnh (${menh.branchVi}) có ${menhInfo.starPhraseVi}, khuynh hướng nền là người ${menhInfo.profile.archetypeShort}; trọng tâm trải nghiệm gắn với Thân cư ${than.palaceName} (${than.branchVi}).${
    isPhiTinh
      ? ` ${describeLaiNhanCungVi(multiSihua)}`
      : ` ${activeDaiHanSummaryVi}`
  }`;

  const sourcePrefix = isPhiTinh
    ? 'Bắc Phái Phi Tinh Tứ Hóa'
    : sheet.silo === 'toan-thu'
      ? 'Tử Vi Đẩu Số Toàn Thư'
      : 'Tử Vi Đẩu Số Tân Biên';

  // 6 Aspects — Bắt Mạch Đời Người (gọn, giàu nhân quả liên cung)
  const menhCitations = collectClassicalCitations({
    domains: ['menh', 'phuc'],
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: ['Mệnh', 'Phúc Đức'],
    activeSilo: input.activeSilo,
    bazi: chart.bazi,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: `${sourcePrefix} · Luận Mệnh Thân`,
        quoteVi: `Luận Mệnh xem chính tinh tại ${menh.branchVi}, đối chiếu tam phương tứ chính và cung Thân (${than.palaceName}) để định hậu vận.`,
      },
    ],
    maxCount: 1,
  });

  const taiCitations = collectClassicalCitations({
    domains: ['tai', 'dien'],
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: ['Tài Bạch', 'Điền Trạch'],
    activeSilo: input.activeSilo,
    bazi: chart.bazi,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: `${sourcePrefix} · Luận Cung Tài Bạch`,
        quoteVi: `Cung Tài Bạch (${tai.branchVi}) cho thấy cách tạo và giữ tài lộc; gặp Lộc thì tụ tài, gặp Hao/Kiếp hay Kỵ xung cần thói quen giữ tiền và để dành đều đặn.`,
      },
    ],
    maxCount: 1,
  });

  const bestPalace = [...palaceScores].sort((a, b) => b.score - a.score)[0]!;
  const menhSihuaNames = [...menh.majorStars, ...menh.minorStars]
    .filter((s) => s.sihuaTransform)
    .map((s) => `${s.name} ${s.sihuaTransform}`);
  const taiDrainStars = taiScore.satStars.filter((s) =>
    s === 'Đại Hao' || s === 'Tiểu Hao' || s === 'Địa Không' || s === 'Địa Kiếp' || s === 'Hóa Kỵ',
  );
  const phucInfo = getPalaceMajorProfile(phuc);

  const sixAspects: ExpertAspectCard[] = [
    {
      id: 'outer-self',
      titleVi: 'Tính cách bên ngoài',
      subtitleVi: `Mệnh (${menh.branchVi}) · ${menhInfo.starPhraseVi}`,
      plainProseVi: `Ấn tượng bên ngoài nổi rõ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}${describeDualStarBlendVi(menhInfo, 'personality')}.${
        menh.voChinhDieu
          ? ` Do Mệnh Vô Chính Diệu mượn lực đối cung ${oppMenh.palaceName} (${oppMenh.branchVi}), bạn thích nghi nhanh nhưng cần giữ chuẩn mực gốc.`
          : ''
      }${!isPhiTinh && (menh.tuanTrung || menh.trietLo) ? ' Có Tuần hoặc Triệt, cần đối chiếu thêm các sao hội hợp.' : ''}`,
      keyTakeawayVi: `Điểm nhận diện: ${menhInfo.profile.archetypeShort}.`,
      palacesUsed: ['Mệnh', ...(menh.voChinhDieu ? [oppMenh.palaceName] : [])],
      starsUsed: getEffectiveMajorStars(menh).map((s) => s.name),
      citations: menhCitations,
    },
    {
      id: 'inner-world',
      titleVi: 'Nội tâm & cách suy nghĩ',
      subtitleVi: `Phúc Đức (${phuc.branchVi}) & Mệnh`,
      plainProseVi: `Bên trong là tâm thế ${menhInfo.profile.innerWorld}. Đời sống tinh thần của bạn chịu tác động rõ từ ${
        !isPhiTinh && (menhScore.satStars.includes('Cô Thần') || menhScore.satStars.includes('Quả Tú'))
          ? 'nhu cầu giữ khoảng riêng tư và tự chủ suy nghĩ'
          : 'sự yên ổn gia đạo và cảm giác công việc đi đúng hướng'
      } — khi tinh thần nhẹ nhõm thì chuyện tiền bạc, quyết định lớn cũng sáng hơn.`,
      keyTakeawayVi: 'Giữ nhịp nghỉ ngơi tinh thần giúp các quyết định lớn luôn sáng.',
      palacesUsed: ['Mệnh', 'Phúc Đức'],
      starsUsed: [...menhScore.catStars.slice(0, 2), ...menhScore.satStars.slice(0, 2)],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: `${sourcePrefix} · Luận Cung Phúc Đức`,
          quoteVi: `Phúc Đức (${phuc.branchVi}) chủ tinh thần, xung chiếu Tài Bạch.`,
        },
      ],
    },
    {
      id: 'post-30-than',
      titleVi: 'Cách bạn hành động (Cung Thân)',
      subtitleVi: `Thân cư ${than.palaceName} (${than.branchVi})`,
      plainProseVi: `Cung Thân gợi ý bạn quan sát cách mình lựa chọn và hành động trong chuyện ${formatPalaceLabelVi(than.palaceName)}. Bạn có thấy điều này phản ánh những quyết định gần đây của mình không?`,
      keyTakeawayVi: `Thân cư ${than.palaceName} (${than.branchVi}).`,
      palacesUsed: [than.palaceName],
      starsUsed: getEffectiveMajorStars(than).map((s) => s.name),
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi:
            sheet.silo === 'bac-phai-phi-tinh'
              ? 'Bắc Phái Phi Tinh Tứ Hóa · Luận Cung Thân'
              : sheet.silo === 'toan-thu'
                ? 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Thân'
                : 'Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang) · phần II, tr. 32, 52–55',
          quoteVi: `Đối chiếu tính cách Mệnh và hành động tại ${than.palaceName}.`,
        },
      ],
    },
    {
      id: 'core-strength',
      titleVi: 'Điểm mạnh nổi bật nhất',
      subtitleVi: `Sáng nhất: ${bestPalace.palaceName} (${bestPalace.classicalProfile?.strengthVi ?? bestPalace.tierVi})`,
      plainProseVi: `Phương diện nổi trội nhất của bạn nằm ở ${formatPalaceLabelVi(bestPalace.palaceName)} (${bestPalace.tierVi.toLowerCase()}).${
        menhSihuaNames.length > 0 ? ' Bản thân có nội lực tự tạo điểm sáng rõ ràng nên càng chủ động càng dễ bật lên.' : ''
      } ${
        isPhiTinh
          ? describePhiTinhPalaceCausality(multiSihua, sheet.palaces[bestPalace.branchIndex]!)
          : topGoodPattern
            ? `Cấu trúc "${topGoodPattern.nameVi}" giúp thế mạnh ở ${formatPalaceLabelVi(bestPalace.palaceName)} phát huy bền bỉ khi gặp việc lớn.`
            : `Nên tận dụng thế mạnh ở ${formatPalaceLabelVi(bestPalace.palaceName)} làm điểm tựa cho các mục tiêu khác.`
      }`,
      keyTakeawayVi: `Điểm tựa sáng: cung ${bestPalace.palaceName} (${bestPalace.tierVi}).`,
      palacesUsed: [bestPalace.palaceName, 'Mệnh'],
      starsUsed: bestPalace.catStars.slice(0, 3),
      citations: menhCitations,
    },
    {
      id: 'blind-spot',
      titleVi: 'Điểm mù cần tránh',
      subtitleVi: `Lưu tâm: ${tuHuyetAlert.palaceName} (${scoreByBranch.get(tuHuyetAlert.branchIndex)?.classicalProfile?.pressureVi ?? 'Cần lưu tâm'})`,
      plainProseVi: `${tuHuyetAlert.plainReasonVi} ${tuHuyetAlert.remedyVi}`,
      keyTakeawayVi: `Giữ kỷ luật phòng ngừa ở ${formatPalaceLabelVi(tuHuyetAlert.palaceName)}.`,
      palacesUsed: [tuHuyetAlert.palaceName],
      starsUsed: scoreByBranch.get(tuHuyetAlert.branchIndex)?.satStars.slice(0, 3) ?? [],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: tuHuyetAlert.sourceVi,
          quoteVi: capCitationText(tuHuyetAlert.plainReasonVi, 66),
        },
      ],
    },
    {
      id: 'money-habit',
      titleVi: 'Thói quen & dòng chảy tiền bạc',
      subtitleVi: `Tài Bạch (${tai.branchVi}) · ${taiScore.classicalProfile?.strengthVi ?? taiScore.tierVi}`,
      plainProseVi: `Xu hướng tài chính chính: ${taiInfo.profile.moneyHabit}${describeDualStarBlendVi(taiInfo, 'money')}. ${
        isPhiTinh
          ? describePhiTinhPalaceCausality(multiSihua, tai)
          : taiDrainStars.length > 0
            ? describeTaiDrainGuidanceVi(tai, taiScore, taiDrainStars)
            : taiScore.catStars.includes('Lộc Tồn')
              ? 'Nền giữ tiền khá chắc, càng về sau tích lũy càng đều đặn.'
              : describeCrossPalaceCausality(sheet, scoreByBranch, tai)
      }`,
      keyTakeawayVi: `Tài Bạch (${taiScore.tierVi}) · ${describeAnnualShiftPlain(taiScore, targetYear)}.`,
      palacesUsed: ['Tài Bạch', 'Điền Trạch'],
      starsUsed: [...getEffectiveMajorStars(tai).map((s) => s.name), ...taiScore.catStars.slice(0, 2)],
      citations: taiCitations,
    },
  ];

  // =========================================================================
  // 6 CHAPTERS — 2-LAYER EXPERT HANDBOOK
  // =========================================================================
  const patternSummaryFor = (palaceNames: string[]) =>
    patterns
      .filter((p) => p.palaces.some((pn) => palaceNames.includes(pn)))
      .slice(0, 1)
      .map((p) => ({
        nameVi: p.nameVi,
        hanziOriginal: p.hanziOriginal,
        statusVi: p.isBroken ? 'Chiết giảm / Phá cách' : p.effectiveLevel === 'THUONG_CACH' ? 'Thượng cách' : 'Đắc cách',
        classicalSource: capCitationText(cleanClassicalSource(p.classicalSource) || p.classicalSource, 32),
      }));

  const mig = chart.temporal.migration;
  const migrationClause =
    mig && mig.isSignificantMigration
      ? ` Việc lập nghiệp xa nơi sinh (~${Math.round(mig.distanceMeters / 1000)} km) cũng kích hoạt rõ nét hơn cung ${sheet.palaces[mig.palaceBranch]?.palaceName ?? 'Thiên Di'}.`
      : '';

  // Chapter 1: Bản Mệnh & Hậu Vận
  const menhTimingVi = describeTimingAnchor({
    palaceScore: menhScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch1: ExpertChapter = {
    id: 'ban-menh',
    number: 1,
    shortTitleVi: 'Bản Mệnh',
    titleVi: 'Chương 1 · Hiểu về bản thân',
    hanSeal: '命',
    palacesLabelVi: `Mệnh (${menh.branchVi}) · Thân (${than.palaceName}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Bạn có xu hướng ${menhInfo.profile.archetypeShort}.`,
      paragraphsVi: [
        `${isPhiTinh ? describeLaiNhanCungVi(multiSihua) + " " : ""}Khi giao tiếp, bạn có thể bộc lộ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}${describeDualStarBlendVi(menhInfo, 'personality')}. ${isPhiTinh ? describePhiTinhPalaceCausality(multiSihua, menh) : describeCrossPalaceCausality(sheet, scoreByBranch, menh)}`,
        `Bên trong, bạn thường ${menhInfo.profile.innerWorld}. Khi chịu áp lực, bạn có thể hiện điều ấy ra ngoài không?`,
        `Mệnh mô tả nét tính cách. Thân gợi ý nơi bạn thể hiện chúng qua hành động. Hãy thử nhìn lại một quyết định liên quan đến ${formatPalaceLabelVi(than.palaceName)}. Khi đó bạn đã phát huy thế mạnh nào?`,
        `Một môi trường đáng thử là nơi bạn có thể ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`,
        `${menhTimingVi} ${migrationClause}`,
        'Ngay cả người sinh đôi cùng giờ vẫn khác trải nghiệm; hãy đối chiếu với hoàn cảnh thực tế.',
      ],
      highlightsVi: [
        `Bản mệnh: ${sheet.banMenhNapAmVi} · ${sheet.cucNameVi}`,
        `Thân cư ${than.palaceName} (${than.branchVi})`,
        isPhiTinh ? `Lai Nhân: ${multiSihua.laiNhanCung.primaryPalaceName}` : `Mệnh: ${menhScore.tierVi} (${menhScore.classicalProfile?.strengthVi ?? menhScore.tierVi})`,
      ],
      doListVi: [
        `Nhìn lại các quyết định liên quan đến ${formatPalaceLabelVi(than.palaceName)} (trục Thân cư ${than.palaceName}) và bối cảnh ${careerLens.labelVi}.`,
        isPhiTinh
          ? `Theo dõi trục Thể – Dụng từ Lai Nhân Cung (${multiSihua.laiNhanCung.primaryPalaceName}) khi chọn bước đi lớn.`
          : `Mượn lực từ tam hợp sáng nhất quanh Mệnh (${menhScore.catStars[0] ?? than.palaceName}) thay vì đi đơn độc.`,
      ],
      dontListVi: [
        menhScore.satStars.length > 0
          ? `Tránh phản ứng bốc đồng dưới sức ép từ ${menhScore.satStars.slice(0, 2).join(', ')}.`
          : 'Không ôm nhiều hướng phân tán cùng lúc làm mỏng nội lực.',
        'Không xem lá số như định mệnh cố định mà bỏ qua rèn luyện thực tế.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(menh, 'Bản cung', isPhiTinh),
        buildFocusPalaceProof(than, 'Cung Thân', isPhiTinh),
        buildFocusPalaceProof(phuc, 'Phúc Đức', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Mệnh', 'Phúc Đức', 'Thiên Di']),
      classicalCitations: (() => {
        const base = collectClassicalCitations({
          domains: ['menh', 'phuc', 'thien_di'],
          solverReport,
          kbRuleMap,
          patterns: [],
          palaceNames: ['Mệnh', 'Phúc Đức', 'Thiên Di'],
          activeSilo: input.activeSilo,
          bazi: chart.bazi,
          maxCount: 1,
          fallbackAxioms: [
            {
              kind: 'classical_axiom',
              sourceVi: `${sourcePrefix} · Luận Mệnh Thân`,
              quoteVi: 'Xem Mệnh hợp Cục, Thân và Tam Phương; Mệnh vững chịu sóng gió, Phúc dày hóa cát.',
            },
          ],
        });
        if (
          input.activeSilo === 'nam-phai' &&
          !base.some((c) => c.kind === 'kb_rule' || c.sourceVi.includes('Trung Châu'))
        ) {
          const zzCite = collectClassicalCitations({
            domains: ['menh'],
            solverReport: {
              ...solverReport,
              nodes: solverReport.nodes.filter((n) => n.nodeId.startsWith('VM-ZZ60-')),
            },
            kbRuleMap,
            patterns: [],
            palaceNames: ['Mệnh'],
            activeSilo: 'nam-phai',
            bazi: chart.bazi,
            maxCount: 1,
            fallbackAxioms: [],
          });
          if (zzCite.length > 0) {
            return [zzCite[0]!];
          }
        }
        return base;
      })(),
    },
  };

  // Chapter 2: Công Danh & Sự Nghiệp
  const roleFitByAge =
    nominalAge < 18
      ? 'Hãy thử một hoạt động ở trường hoặc một dự án nhỏ để tìm ra cách học và làm việc phù hợp.'
      : nominalAge > 55
      ? `Ở tuổi ${nominalAge}, vai trò hiệu quả nhất trong mảng ${careerLens.labelVi} là cố vấn, kiểm soát chất lượng, dẫn dắt lớp kế cận hoặc quản trị đối tác thay vì dồn sức vào việc sự vụ.`
      : nominalAge < 27
        ? `Ở tuổi ${nominalAge}, nên tập trung sâu vào vị trí ${careerLens.roleByMode[quanInfo.profile.careerMode]} để tích lũy thực chiến trước khi nhận vai trò tự chủ hoàn toàn.`
        : `${careerLens.key === 'general' ? 'Dựa trên cách làm việc của bạn' : 'Với ngành bạn chọn (' + careerLens.labelVi + ')'}, bạn có thể cân nhắc ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`;

  const quanTimingVi = describeTimingAnchor({
    palaceScore: quanScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch2: ExpertChapter = {
    id: 'su-nghiep',
    number: 2,
    shortTitleVi: 'Sự Nghiệp',
    titleVi: 'Chương 2 · Công Danh, Nghề Nghiệp & Lộ Trình Bứt Phá',
    hanSeal: '官',
    palacesLabelVi: `Quan Lộc (${quan.branchVi}) · Mệnh (${menh.branchVi}) · Thiên Di (${thienDi.branchVi})`,
    layer1Practical: {
      bottomLineVi: `${roleFitByAge}`,
      paragraphsVi: [
        `Trong công việc, bạn có thể thử nhóm việc: ${quanInfo.profile.careerFit}.${!isPhiTinh && (quan.tuanTrung || quan.trietLo) ? ' Cần xét thêm ảnh hưởng của Tuần hoặc Triệt trước khi nhận xét về độ ổn định.' : ''} ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, quan)
            : describeCrossPalaceCausality(sheet, scoreByBranch, quan)
        }`,
        `${careerLens.key === 'general' ? 'Trong công việc' : 'Trong ngành ' + careerLens.labelVi}, thế mạnh đáng thử là ${
          quanInfo.profile.careerMode === 'QUAN_LY'
            ? 'khả năng điều phối con người và giữ chuẩn hệ thống'
            : quanInfo.profile.careerMode === 'TU_CHU'
              ? 'tính tự chủ, quyết đoán khi trực tiếp chịu trách nhiệm đầu ra'
              : 'chiều sâu chuyên môn và tư duy giải bài toán khó'
        }. Nguyên tắc giữ uy tín dài hạn: ${careerLens.guardrailVi}.`,
        `${quanTimingVi}${
          bestDh ? ` Đại hạn sáng nhất để mở rộng rơi vào ${bestDh.startAge}–${bestDh.endAge} tuổi (${bestDh.startYear}–${bestDh.endYear}, cung ${bestDh.palaceName}).` : ''
        }`,
      ],
      highlightsVi: [
        `Lĩnh vực: ${careerLens.labelVi} · ${quanInfo.profile.careerMode === 'QUAN_LY' ? 'Quản lý / Điều phối' : quanInfo.profile.careerMode === 'TU_CHU' ? 'Thực chiến / Tự chủ' : 'Chuyên gia lõi'}`,
        `Quan Lộc: ${quanScore.tierVi} (${quanScore.classicalProfile?.strengthVi ?? quanScore.tierVi})`,
        `Nhịp ${targetYear}: ${describeAnnualShiftPlain(quanScore, targetYear)}`,
      ],
      doListVi: [
        nominalAge > 55
          ? `Ưu tiên vai trò cố vấn, kiểm soát chất lượng và chuyển giao kinh nghiệm trong mảng ${careerLens.labelVi}.`
          : `Chọn vai trò sát nhất với ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`,
        'Chuẩn hóa đầu việc và thỏa thuận quyền lợi rõ ràng.',
      ],
      dontListVi: [
        `Trong ${careerLens.labelVi}: ${careerLens.guardrailVi}.`,
        quanScore.satStars.length > 0
          ? `Không quyết định chuyển chỗ vội khi bị ${quanScore.satStars.slice(0, 2).join(', ')} tạo áp lực ngắn hạn.`
          : 'Không phân tán sức vào các dự án phụ chưa chứng minh đầu ra.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(quan, 'Công Danh', isPhiTinh),
        buildFocusPalaceProof(menh, 'Tam hợp', isPhiTinh),
        buildFocusPalaceProof(tai, 'Tam hợp', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Quan Lộc', 'Mệnh']),
      classicalCitations: collectClassicalCitations({
        domains: ['quan', 'menh'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Quan Lộc'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Cung Quan Lộc`,
            quoteVi: `Quan Lộc (${quan.branchVi}) chủ công danh, hợp xét cùng Mệnh, Tài và Phu Thê.`,
          },
        ],
      }),
    },
  };

  // Chapter 3: Tài Lộc & Điền Sản
  const taiTimingVi = describeTimingAnchor({
    palaceScore: taiScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch3: ExpertChapter = {
    id: 'tai-san',
    number: 3,
    shortTitleVi: 'Tài Sản',
    titleVi: 'Chương 3 · Tài Lộc, Dòng Tiền & Nhà Đất (Điền Trạch)',
    hanSeal: '財',
    palacesLabelVi: `Tài Bạch (${tai.branchVi}) · Điền Trạch (${dien.branchVi}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Tài Bạch ở mức ${taiScore.tierVi} (${taiScore.classicalProfile?.strengthVi ?? taiScore.tierVi}) và Điền Trạch ở mức ${dienScore.tierVi} (${dienScore.classicalProfile?.strengthVi ?? dienScore.tierVi}) — ưu tiên ${taiScore.score >= 70 ? 'mở rộng nguồn thu chính và đều đặn cất phần dư sang tài sản giữ lâu dài' : 'giảm các khoản chi ngoài kế hoạch và luôn giữ sẵn tiền phòng thân'}.`,
      paragraphsVi: [
        `Thói quen tiền bạc nổi bật: ${taiInfo.profile.moneyHabit}${describeDualStarBlendVi(taiInfo, 'money')}. ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, tai)
            : describeCrossPalaceCausality(sheet, scoreByBranch, tai)
        }`,
        `Về nhà cửa và tài sản tích lũy lâu dài: ${
          !isPhiTinh && (dien.tuanTrung || dien.trietLo)
            ? 'cần phân biệt tài sản gia đình để lại với phần bạn có thể tự duy trì.'
            : dienScore.score >= 70
              ? 'nền tích sản sáng, thuận chuyển hóa dần thu nhập nghề nghiệp sang nhà đất hoặc tài sản bền vững.'
              : 'khi giao dịch nhà đất hay vay mua tài sản cần kiểm tra kỹ giấy tờ pháp lý và tính nhẹ tiền trả góp.'
        } Ở góc độ ${careerLens.labelVi}: ${careerLens.cashflowNoteVi}.`,
        `${taiTimingVi} ${
          taiDrainStars.length > 0
            ? describeTaiDrainGuidanceVi(tai, taiScore, taiDrainStars)
            : 'Nên giữ quỹ dự phòng 6 tháng sinh hoạt và trả góp dưới 1/3 thu nhập.'
        }`,
      ],
      highlightsVi: [
        `Tài Bạch: ${taiScore.tierVi} · ${describeAnnualShiftPlain(taiScore, targetYear)}`,
        `Điền Trạch: ${dienScore.tierVi} (${dienScore.classicalProfile?.strengthVi ?? dienScore.tierVi})`,
        `Cấu trúc tiền: ${careerLens.labelVi}`,
      ],
      doListVi: [
        'Tách riêng chi tiêu hằng ngày, vốn công việc và khoản dự phòng.',
        'Kiểm tra kỹ pháp lý và giữ trả góp dưới 1/3 thu nhập.',
      ],
      dontListVi: [
        taiDrainStars.length > 0
          ? `Tránh đầu cơ ngắn hạn hoặc cho vay lớn khi Tài Bạch vướng ${taiDrainStars.join(', ')}.`
          : 'Không đứng tên vay hộ, bảo lãnh hay hùn vốn thiếu hợp đồng.',
        'Không dồn hết tiền mặt vào một món tài sản khó bán gấp khi cần xoay xở.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tai, 'Tài Lộc', isPhiTinh),
        buildFocusPalaceProof(dien, 'Điền Trạch', isPhiTinh),
        buildFocusPalaceProof(phuc, 'Xung chiếu', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Tài Bạch', 'Điền Trạch']),
      classicalCitations: collectClassicalCitations({
        domains: ['tai', 'dien'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Tài Bạch', 'Điền Trạch'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Tài Bạch & Điền Trạch`,
            quoteVi: 'Tài Bạch là dòng tiền lưu thông, Điền Trạch là kho tích giữ; xem giàu bền phải xét cả hai cung cùng Phúc Đức.',
          },
        ],
      }),
    },
  };

  // Chapter 4: Tình Duyên, Hôn Nhân & Con Cái
  // Tân Biên-grounded relationship/couple/children notes apply only on Nam Phái silo.
  const isNamPhai = sheet.silo === 'nam-phai';
  const relationship = isNamPhai ? relationshipReading(phuThe) : undefined;
  const couple = isNamPhai ? palaceContext(phuThe, sheet.palaces) : undefined;
  const children = isNamPhai ? palaceContext(tuTuc, sheet.palaces) : undefined;
  const hasLateMarriageSignal =
    !isPhiTinh &&
    (!!relationship ||
      phuThe.trietLo ||
      phuThe.tuanTrung ||
      phuTheScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú' || s === 'Kình Dương' || s === 'Đà La' || s === 'Địa Không' || s === 'Địa Kiếp') ||
      menhScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú'));

  const [adjLeft, adjRight] = getAdjacentPalaces(sheet, phuThe.branchIndex);
  const adjSat = [...adjLeft.minorStars, ...adjRight.minorStars]
    .filter((s) => s.name === 'Kình Dương' || s.name === 'Đà La' || s.name === 'Hỏa Tinh' || s.name === 'Linh Tinh' || s.name === 'Địa Không' || s.name === 'Địa Kiếp')
    .map((s) => s.name);
  const uniqueAdjSat = Array.from(new Set(adjSat));
  const phuTheTimingVi = describeTimingAnchor({
    palaceScore: phuTheScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch4: ExpertChapter = {
    id: 'tinh-duyen',
    number: 4,
    shortTitleVi: 'Tình Duyên',
    titleVi: 'Chương 4 · Tình Duyên, Hôn Nhân & Đường Con Cái',
    hanSeal: '夫',
    palacesLabelVi: `Phu Thê (${phuThe.branchVi}) · Tử Tức (${tuTuc.branchVi}) · Quan Lộc (${quan.branchVi})`,
    layer1Practical: {
      bottomLineVi: couple?.overview ?? relationship?.overview ?? (hasLateMarriageSignal
        ? 'Khi chưa đồng thuận về việc chung, hãy dành thời gian làm rõ mong đợi của mỗi người.'
        : 'Hãy xem hai người thống nhất ra sao về tiền bạc, thời gian và cách chia sẻ việc nhà.'),
      paragraphsVi: [
        relationship ? [relationship.source,couple?.explanation].filter(Boolean).join(' ') : `Trong chuyện tình cảm và hôn nhân: ${phuTheInfo.profile.loveStyle}. ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, phuThe)
            : describeCrossPalaceCausality(sheet, scoreByBranch, phuThe)
        }`,
        `${
          relationship ? relationship.caution : couple?.caution ? couple.caution : !isPhiTinh && (phuThe.trietLo || phuThe.tuanTrung)
            ? 'Nhịp gắn bó tình cảm thường chín chậm hơn chút hoặc cần đi qua vài thử thách để hiểu sâu tính nết của nhau rồi mới bền.'
            : 'Tiến trình tình cảm tương đối liền mạch nếu hai người giữ được sự chia sẻ thẳng thắn.'
        }${
          !isPhiTinh && uniqueAdjSat.length >= 2
            ? ' Môi trường bên ngoài và áp lực công việc dễ lấn sang đời sống riêng, nhắc bạn tách rạch ròi việc chung khỏi không khí gia đình.'
            : ''
        } ${phuTheTimingVi}`,
        children?.overview ?? `Về đường con cái: nếu đang chăm sóc trẻ, bạn thường lắng nghe mong muốn của trẻ hay đặt ra mục tiêu trước?`,
      ],
      highlightsVi: [
        `Phu Thê (${phuThe.branchVi}): ${phuTheScore.tierVi} · ${describeAnnualShiftPlain(phuTheScore, targetYear)}`,
        `Nhịp gắn kết: ${hasLateMarriageSignal ? 'Hợp chín muồi & tôn trọng không gian riêng' : 'Hài hòa khi đồng thuận mục tiêu'}`,
        `Tử Tức (${tuTuc.branchVi}): ${tuTucInfo.starPhraseVi}`,
      ],
      doListVi: [
        'Thống nhất rõ chi tiêu, việc nhà và thời gian cho gia đình.',
        'Khuyến khích tính tự lập thay vì áp đặt kỳ vọng một chiều.',
      ],
      dontListVi: [
        nominalAge > 35
          ? 'Không để áp lực công việc hay hiểu lầm nhỏ kéo dài thành khoảng lặng.'
          : 'Không vội quyết định hôn nhân khi chưa đủ hiểu nhau hay chịu thúc giục.',
        'Tránh im lặng dồn nén hay nhắc chuyện cũ lúc đang căng thẳng.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(phuThe, 'Hôn Nhân', isPhiTinh),
        buildFocusPalaceProof(quan, 'Xung chiếu', isPhiTinh),
        buildFocusPalaceProof(tuTuc, 'Con Cái', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Phu Thê', 'Tử Tức']),
      classicalCitations: collectClassicalCitations({
        domains: ['phu_the', 'tu_tuc'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Phu Thê', 'Tử Tức'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Cung Phu Thê & Tử Tức`,
            quoteVi: isPhiTinh
              ? 'Xem duyên phận theo Bắc Phái xét trục Phu Thê và đường bay Tứ Hóa (Lộc/Quyền/Khoa/Kỵ) phối chiếu cùng Quan Lộc và Mệnh.'
              : 'Xem duyên phận phải hợp xét Phu Thê, Quan Lộc xung chiếu và giáp cung; Tuần/Triệt hay Cô Quả thường hợp kết hôn chín muồi.',
          },
        ],
      }),
    },
  };

  // Chapter 5: Sức Khỏe & Cân Bằng Ngũ Hành (Tật Ách + Bát Tự)
  const bazi = chart.bazi;
  const baziEval = resolveEffectiveBaziAssessment(bazi);
  const dungThanVi = baziEval.dungThanElementVi;
  const hyThanVi = baziEval.hyThanElementVi;
  const baziStrengthClause = baziEval.strengthLabelVi;
  const borderlineSuffix = baziEval.isBorderline ? ` (${baziEval.borderlineNoteVi})` : '';
  const kyThanClause =
    baziEval.kyThanElementsVi.length > 0 ? `; Kỵ Thần: ${baziEval.kyThanElementsVi.join(', ')}` : '';
  const baziPatternTag = baziEval.isTrueTongCach
    ? ` · ${baziEval.specialPatternLabelVi}`
    : baziEval.wasDowngradedFromFalseTong
      ? ' · lấy Phù Ức làm chuẩn'
      : '';

  const baziCh5LineVi =
    baziEval.isTrueTongCach || baziEval.wasDowngradedFromFalseTong
      ? `Bát Tự (${baziStrengthClause}${borderlineSuffix}${baziPatternTag}): Dụng Thần ${dungThanVi}, Hỷ Thần ${hyThanVi}${kyThanClause}.`
      : baziEval.wasHyThanReconciled
        ? `Bát Tự (${baziStrengthClause}${borderlineSuffix}): Dụng Thần ${dungThanVi}, Hỷ Thần ${hyThanVi}.`
        : `Đối chiếu riêng theo Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}, ${baziStrengthClause}${borderlineSuffix}).`;

  const ch5: ExpertChapter = {
    id: 'suc-khoe',
    number: 5,
    shortTitleVi: 'Sức Khỏe',
    titleVi: 'Chương 5 · Sức khỏe và nhịp sinh hoạt',
    hanSeal: '疾',
    palacesLabelVi: `Tật Ách (${tat.branchVi}) · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi})`,
    layer1Practical: {
      bottomLineVi: 'Khi lịch sinh hoạt thay đổi, thói quen nghỉ ngơi nào của bạn dễ bị gián đoạn nhất?',
      paragraphsVi: [
        `Khi xét cung Tật Ách, cần nhìn cả đối cung Phụ Mẫu và tam hợp với Điền Trạch, Huynh Đệ. ${activeDh ? `Trong giai đoạn ${activeDh.startAge}–${activeDh.endAge} tuổi, hãy` : "Hãy"} đối chiếu nhịp sống năm ${targetYear} để nhận ra lúc nào mình dễ bỏ bữa, ngủ muộn hay thiếu giờ nghỉ.`,
        'Cung Tật Ách là một góc nhìn truyền thống. Lá số không xác định bệnh, thời điểm khám hay cách điều trị.',
        baziCh5LineVi,
      ],
      highlightsVi: [`Tật Ách (${tat.branchVi}) · ${tatInfo.starPhraseVi}`],
      doListVi: ['Ghi lại những lúc bạn thấy quá tải để nhận ra hoàn cảnh thường lặp lại.', 'Chọn một khoảng nghỉ thực tế trong lịch hằng ngày.'],
      dontListVi: ['Tránh suy diễn triệu chứng hoặc tự điều trị dựa vào lá số.', 'Không dùng điểm vận hạn để trì hoãn việc khám bệnh.'],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tat, 'Tật Ách', isPhiTinh),
        buildFocusPalaceProof(menh, 'Bản mệnh', isPhiTinh),
      ],
      matchedPatterns: [],
      classicalCitations: collectClassicalCitations({
        domains: ['tat_ach'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: [],
        activeSilo: input.activeSilo,
        bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Cùng Thông Bảo Giám · Nguyên tắc Điều Hầu Bát Tự',
            quoteVi: bazi.dieuHau.summaryVi || `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) lấy ${dungThanVi} làm Dụng Thần điều hòa khí hậu.`,
          },
        ],
      }),
    },
  };

  // Chapter 6: Bản Đồ 10 Đại Vận & Chiến Lược 10 Năm Tới
  const nextDh = activeDh
    ? daiHanRoadmap.find((d) => d.index === activeDh.index + 1)
    : nominalAge > 70
      ? undefined
      : daiHanRoadmap[0];
  const dinhTapCitations: ExpertCitation[] = dinhTap.allHits
    .filter((h) => {
      const fields = [
        h.nameVi,
        h.classicalNote,
        h.detailVi,
        h.adviceVi,
        h.palaceName,
        h.hanziOriginal,
      ];
      return !fields.some(
        (text) =>
          typeof text === 'string' &&
          (ORGAN_DISEASE_CLAIM_RE.test(text) || II11_CITATION_RE.test(text)),
      );
    })
    .slice(0, 1)
    .map((h) => ({
      kind: 'dinh_tap' as const,
      sourceVi: `Định Tập · ${h.classicalNote}`,
      quoteVi: capCitationText(`${h.nameVi} (tuổi ${h.startAge}–${h.endAge}, cung ${h.palaceName}): ${h.detailVi}`, 58),
      ...(h.hanziOriginal ? { hanziOriginal: h.hanziOriginal } : {}),
    }));

  const peakMonths = monthlyWave.filter((m) => m.tag === 'DINH_LOC').map((m) => `T${m.lunarMonth}`);
  const troughMonths = monthlyWave.filter((m) => m.tag === 'DAY_HAN').map((m) => `T${m.lunarMonth}`);
  const lnPalace = sheet.luuNien ? sheet.palaces[sheet.luuNien.luuNienPalaceBranch]! : menh;
  const lnScore = scoreByBranch.get(lnPalace.branchIndex)!;
  const lnShift = lnScore.annualDelta ?? 0;
  const lnShiftLabel =
    lnShift >= 2
      ? 'khá thuận đà và có thêm lực đẩy'
      : lnShift <= -2
        ? 'cần đi chậm và giữ nhịp chắc chắn hơn'
        : 'giữ nhịp tương đối ổn định';
  const lnLoc = sheet.luuNien?.luuNienSihua.find((s) => s.transform === 'Hóa Lộc');
  const lnKy = sheet.luuNien?.luuNienSihua.find((s) => s.transform === 'Hóa Kỵ');
  const dhLoc = multiSihua.daiHanSihua?.transforms.find((s) => s.transform === 'Hóa Lộc');
  const dhKy = multiSihua.daiHanSihua?.transforms.find((s) => s.transform === 'Hóa Kỵ');
  const activeDhPalace = activeDh ? sheet.palaces[activeDh.branchIndex]! : null;

  const ch6: ExpertChapter = {
    id: 'van-han',
    number: 6,
    shortTitleVi: 'Đại Vận',
    titleVi: 'Chương 6 · Bản Đồ 10 Đại Vận & Chiến Lược Thời Vận',
    hanSeal: '運',
    palacesLabelVi: `Đại Hạn hiện tại · Lưu Niên ${targetYear} · 12 Tháng`,
    layer1Practical: {
      bottomLineVi: `${activeDaiHanSummaryVi}${nextDh ? ` Đại hạn kế tiếp (${nextDh.startAge}–${nextDh.endAge} tuổi, cung ${nextDh.palaceName}) thiên về "${nextDh.verdictVi.toLowerCase()}".` : ''}`,
      paragraphsVi: [
        activeDh && activeDhPalace
          ? `Ở tuổi âm ${nominalAge}, bạn đang đi trong chặng ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}), trọng tâm xoay quanh ${formatPalaceLabelVi(activeDh.palaceName)}. ${
              isPhiTinh
                ? `${describePhiTinhPalaceCausality(multiSihua, activeDhPalace)} `
                : `${describeCrossPalaceCausality(sheet, scoreByBranch, activeDhPalace)} `
            }${dhLoc ? `Chặng này mở ra cơ hội thuận ở ${formatPalaceLabelVi(dhLoc.palaceName)}` : ''}${dhKy ? `${dhLoc ? ', đồng thời ' : ''}cần giữ kỷ luật chặt hơn ở ${formatPalaceLabelVi(dhKy.palaceName)}` : ''}.`
          : `Đại Hạn định nhịp 10 năm, Lưu Niên định điểm rơi từng năm. ${
              nominalAge > 70
                ? `Ở tuổi âm ${nominalAge} (hậu vận), mọi quyết định ưu tiên sự an yên và dưỡng sinh hơn mở rộng rủi ro.`
                : `Ở tuổi âm ${nominalAge} (đồng hạn dưới ${sheet.cucNumber} tuổi), trọng tâm là chăm sóc sức khỏe và nền tảng giáo dục.`
            }`,
        `${bestDh ? `Chặng 10 năm sáng lực nổi bật rơi vào ${bestDh.startAge}–${bestDh.endAge} tuổi (${bestDh.startYear}–${bestDh.endYear}), xoay quanh ${formatPalaceLabelVi(bestDh.palaceName)}.` : ''}${nextDh ? `${bestDh ? ' ' : ''}Chuẩn bị bước sang chặng ${nextDh.startAge}–${nextDh.endAge} tuổi (${nextDh.startYear}–${nextDh.endYear}), nên rèn chuyên môn và nền tài chính trước 2–3 năm.` : ''}`,
        `Trong năm ${targetYear}, vận năm nhấn mạnh vào ${formatPalaceLabelVi(lnPalace.palaceName)} (${lnShiftLabel})${
          lnLoc ? `, điểm thuận lợi sáng nhất nằm ở ${formatPalaceLabelVi(lnLoc.palaceName)}` : ''
        }${lnKy ? `, điểm cần thận trọng nằm ở ${formatPalaceLabelVi(lnKy.palaceName)}` : ''}. Tháng sáng nên chốt việc là ${peakMonths.join(', ')}; tháng cần giữ nhịp thủ là ${troughMonths.join(', ')}.${
          isPhiTinh
            ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [menh.branchIndex, tai.branchIndex, quan.branchIndex, ...(activeDh ? [activeDh.branchIndex] : [])], targetYear)}`
            : ''
        }`,
      ],
      highlightsVi: [
        activeDh ? `Đại hạn: ${activeDh.startAge}–${activeDh.endAge}t · ${activeDh.palaceName} (${activeDh.verdictVi})` : `Tuổi xem hạn: ${nominalAge} tuổi âm`,
        `Tháng sáng ${targetYear}: ${peakMonths.join(', ')} ÂL`,
        `Tháng cần thủ ${targetYear}: ${troughMonths.join(', ')} ÂL`,
      ],
      doListVi: [
        `Tập trung ký kết, ra mắt hoặc đàm phán vào tháng sáng (${peakMonths.join(', ')} ÂL)${lnLoc ? ` gắn với cung ${lnLoc.palaceName}` : ''}.`,
        activeDh && activeDh.tone === 'THU_THACH'
          ? 'Ưu tiên củng cố chuyên môn, thu gọn nợ và chuẩn bị nội lực cho đại hạn kế.'
          : 'Lập lộ trình 3–5 năm theo trục Đại Hạn thay vì chạy theo tin ngắn hạn.',
      ],
      dontListVi: [
        `Tránh xuống tiền lớn hay tranh chấp vào tháng đáy hạn (${troughMonths.join(', ')} ÂL)${lnKy ? ` hoặc ở mảng ${formatPalaceLabelVi(lnKy.palaceName)}` : ''}.`,
        'Không buông kỷ luật khi đang thuận vận vì chủ quan dễ sinh sai sót.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        ...(activeDh ? [buildFocusPalaceProof(sheet.palaces[activeDh.branchIndex]!, `Đại Hạn ${activeDh.startAge}–${activeDh.endAge}t`, isPhiTinh)] : []),
        ...(sheet.luuNien ? [buildFocusPalaceProof(sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!, `Lưu Niên ${targetYear}`, isPhiTinh)] : []),
      ],
      matchedPatterns: patternSummaryFor(activeDh ? [activeDh.palaceName, 'Mệnh'] : ['Mệnh']),
      classicalCitations:
        dinhTapCitations.length > 0
          ? dinhTapCitations
          : [
              {
                kind: 'classical_axiom',
                sourceVi: `${sourcePrefix} · Luận Đại Hạn & Lưu Niên`,
                quoteVi: 'Đại Hạn chủ 10 năm, Lưu Niên chủ từng năm; vận thuận tiến bước, vận khó giữ thủ.',
              },
            ],
    },
  };

  if (!menhInfo.primaryStar) {
    ch1.layer1Practical.bottomLineVi = 'Chưa đủ dữ liệu chính tinh để mô tả tính cách.';
    ch1.layer1Practical.paragraphsVi = ['Cần kiểm tra lại cung Mệnh, đối cung và các sao hội hợp.'];
  }
  const chapters: ExpertChapter[] = [ch1, ch2, ch3, ch4, ch5, ch6];
  const qaPresets = buildQaPresets(sheet, nominalAge, targetYear, daiHanRoadmap);

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi,
      oneMinuteVerdictVi,
      cucMenhPlainVi,
      activeDaiHanSummaryVi,
      tuHuyetAlert,
    },
    sixAspects,
    pastYears,
    palaceScores,
    monthlyWave,
    chapters,
    daiHanRoadmap,
    qaPresets,
  };
}

export function buildInvariantExpertReport(params: {
  targetYear: number;
  birthYear: number;
  bazi: BaziChartIR;
  isSolarTermDayAmbiguity?: boolean;
  solarTermNameVi?: string;
}): ExpertReportViewModel {
  const { targetYear, birthYear, bazi, isSolarTermDayAmbiguity, solarTermNameVi } = params;
  const nominalAge = Math.max(1, targetYear - birthYear + 1);
  const baziEval = resolveEffectiveBaziAssessment(bazi);
  const dungThan = baziEval.dungThanElementVi;
  const hyThan = baziEval.hyThanElementVi;
  const termTag = solarTermNameVi ? `${solarTermNameVi} / Lập Xuân` : 'Tiết Khí / Lập Xuân';

  const baziHighlightsVi = [
    `Nhật Chủ (trụ Ngày): ${bazi.dayMasterStemVi} thuộc hành ${bazi.dayMasterElementVi} — trạng thái ${baziEval.strengthLabelVi}${baziEval.isBorderline ? ` (${baziEval.borderlineNoteVi})` : ''}.`,
    `Dụng Thần ưu tiên bổ trợ: hành ${dungThan} (Hỷ Thần: ${hyThan}).`,
    bazi.dieuHau.summaryVi || 'Cân bằng nếp sinh hoạt theo mùa giúp duy trì sức bền ổn định.',
    buildBaziThreePillarBoundaryNoteVi({
      yearPillarLabel: `${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi}`,
      monthPillarLabel: `${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi}`,
      dayPillarLabel: `${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi}`,
      ...(isSolarTermDayAmbiguity !== undefined ? { isSolarTermDayAmbiguity } : {}),
      ...(solarTermNameVi ? { solarTermNameVi } : {}),
    }),
  ];

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Chưa xác định giờ sinh nên hệ thống chỉ luận theo Nhật Chủ & Bát Tự 3 trụ tạm tính (không đoán bừa 12 cung).',
      defaultQuestionVi: 'Với Nhật Chủ và Dụng Thần Bát Tự của tôi, môi trường làm việc nào phù hợp?',
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Hệ thống phân tích nguyên tắc tài chính theo Bát Tự 3 trụ ngày sinh (cần khóa giờ sinh để xác định đầy đủ Dụng Thần – Hỷ Thần).',
      defaultQuestionVi: 'Chiến lược tích lũy tài chính nào hợp với ngũ hành Bát Tự của tôi?',
    },
    {
      id: 'tinh-duyen',
      labelVi: 'Tình duyên',
      hanSeal: '夫',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh (Khảo giờ sinh 2 phút) để xem chính xác cung Phu Thê và mốc năm cưới.',
      defaultQuestionVi: 'Làm sao để xem chính xác tình duyên khi tôi chưa rõ giờ sinh?',
    },
    {
      id: 'nha-dat',
      labelVi: 'Nhà đất',
      hanSeal: '田',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh để định cung Điền Trạch chính xác.',
      defaultQuestionVi: 'Ngũ hành Bát Tự của tôi hợp hướng và cách tích sản nào?',
    },
    {
      id: 'suc-khoe',
      labelVi: 'Sức khỏe',
      hanSeal: '疾',
      focusPalaceName: 'Bát Tự Điều Hầu',
      focusBranchVi: isSolarTermDayAmbiguity ? 'Cận mốc Tiết Khí' : 'Tạm tính theo ngày sinh',
      hintVi: 'Luận sức khỏe theo Điều Hầu & cân bằng Ngũ Hành Bát Tự (không cần giờ sinh vẫn xem được nền tảng).',
      defaultQuestionVi: 'Theo ngũ hành Bát Tự, tôi cần giữ sức khỏe và điều chỉnh thói quen gì?',
    },
    {
      id: 'con-cai',
      labelVi: 'Con cái',
      hanSeal: '子',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh để định cung Tử Tức chính xác.',
      defaultQuestionVi: 'Tôi cần làm gì để mở luận giải chi tiết đường con cái?',
    },
    {
      id: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}`,
      hanSeal: '年',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Chưa khóa giờ sinh nên tạm ẩn Lưu Niên 12 cung để bảo đảm không sai lệch.',
      defaultQuestionVi: `Năm ${targetYear} tôi nên ưu tiên điều gì theo ngũ hành Dụng Thần?`,
    },
  ];

  const boundaryVerdictCaveat = isSolarTermDayAmbiguity
    ? ` Lưu ý ngày sinh chạm hoặc cận mốc giao tiết ${termTag} và ranh giới 23:00 Giờ Tý nên Trụ Năm/Tháng/Ngày phụ thuộc giờ sinh thực tế.`
    : ' Lưu ý khung 23:00–23:59 (Giờ Tý muộn) vẫn dịch chuyển Trụ Ngày.';

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'INVARIANT_ONLY',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi: `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) · Chế độ bảo toàn chưa khóa giờ sinh`,
      oneMinuteVerdictVi:
        `Vì bạn chưa xác nhận giờ sinh chính xác, hệ thống tạm ẩn 12 cung Tử Vi để tuyệt đối không đoán sai mệnh. Dưới đây là phần luận Bát Tự 3 trụ tạm tính theo ngày sinh (12:00);${boundaryVerdictCaveat} Hãy thực hiện Khảo Giờ Sinh (khoảng 2 phút) để mở khóa đầy đủ 6 chương chuyên gia.`,
      cucMenhPlainVi: `Dụng Thần Bát Tự ưu tiên hành ${dungThan}, Hỷ Thần là ${hyThan}.`,
      activeDaiHanSummaryVi: 'Đang chờ xác nhận giờ sinh để định khung vận hạn chính xác.',
      tuHuyetAlert: {
        palaceName: 'Chưa khóa giờ sinh',
        branchVi: '—',
        branchIndex: -1,
        score: 0,
        riskPercent: 0,
        headlineVi: 'Cần xác nhận giờ sinh để mở phân tích 12 cung',
        plainReasonVi: 'Sai lệch 1 khung giờ (2 tiếng) sẽ dịch chuyển toàn bộ 12 cung Tử Vi.',
        remedyVi: 'Vào mục Khảo Giờ Sinh (Định Bàn 96 câu) hoặc nhập giờ sinh từ giấy khai sinh để mở đủ 6 chương chuyên gia.',
        sourceVi: 'Nguyên tắc Định Bàn Tử Vi Đẩu Số',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [],
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics,
      suggestedQuestions: [
        {
          topicId: 'suc-khoe',
          labelVi: 'Cân bằng sức khỏe theo Ngũ Hành Bát Tự',
          questionVi: 'Theo Nhật Chủ và Điều Hầu Bát Tự, tôi cần giữ sức khỏe thế nào?',
        },
        {
          topicId: 'cong-danh',
          labelVi: 'Môi trường phù hợp với Dụng Thần',
          questionVi: 'Môi trường và phong cách làm việc nào hợp với Dụng Thần Bát Tự của tôi?',
        },
      ],
    },
    invariantFallback: {
      headlineVi: isSolarTermDayAmbiguity
        ? 'Đang ở chế độ Bảo toàn 3 trụ · Cận mốc giao Tiết Khí (chưa rõ giờ sinh)'
        : 'Đang ở chế độ Bảo toàn 3 trụ theo ngày sinh (chưa rõ giờ sinh)',
      explanationVi:
        'Để giữ cam kết 0% suy đoán bừa, các phần phụ thuộc giờ sinh (12 cung Tử Vi, 6 chương chuyên gia, sóng 12 tháng) được tạm ẩn cho đến khi bạn khóa giờ sinh.',
      baziHighlightsVi,
      ctaLabelVi: 'Khảo giờ sinh ngay (2 phút) để mở đủ Luận Giải Chuyên Gia',
    },
  };
}
