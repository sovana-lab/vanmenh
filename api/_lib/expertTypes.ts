import type { WebSchoolLensViewModel, WebSharpSignal } from './schoolMethodology.js';

export type ExpertScoreTierVi = 'Đại Cát' | 'Thuận Lợi' | 'Trung Hòa' | 'Cần Lưu Tâm' | 'Báo Động';

export type ClassicalStrengthLevel = 'RAT_VUNG' | 'VUNG' | 'TRUNG_BINH' | 'MONG';
export type ClassicalPressureLevel = 'RAT_EM' | 'IT_CAN_TRO' | 'CO_THU_THACH' | 'AP_LUC_MANH';
export type ClassicalAnnualPulseVi =
  | 'Vượng khí'
  | 'Thuận nhịp'
  | 'Bình hòa'
  | 'Chậm lại'
  | 'Áp lực cao';

export interface ExpertClassicalPalaceProfile {
  rubricVersion: 'classical-2axis-v1';
  strengthLevel: ClassicalStrengthLevel;
  strengthVi: 'Rất vững' | 'Vững' | 'Trung bình' | 'Mỏng / VCD';
  strengthStarsVi: string[];
  pressureLevel: ClassicalPressureLevel;
  pressureVi: 'Rất êm' | 'Ít cản trở' | 'Có cản trở' | 'Áp lực mạnh';
  pressureStarsVi: string[];
  annualPulseVi: ClassicalAnnualPulseVi;
  stageNoteVi?: string | null;
}

export type ExpertQaTopicId =
  | 'cong-danh'
  | 'tien-bac'
  | 'tinh-duyen'
  | 'nha-dat'
  | 'suc-khoe'
  | 'con-cai'
  | 'nam-hien-tai';

export interface ExpertCitation {
  kind: 'kb_rule' | 'dinh_tap' | 'pattern' | 'classical_axiom';
  sourceVi: string;
  quoteVi: string;
  hanziOriginal?: string;
  rarityPct?: number;
}

export interface ExpertFocusPalaceProof {
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  relationVi: string;
  keyStars: string[];
  tuanTriet: string[];
  sihuaTags: string[];
}

export interface ExpertPalaceScore {
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  score: number;
  tierVi: ExpertScoreTierVi;
  annualYear?: number | null;
  annualDelta?: number;
  annualScore?: number;
  isVoChinhDieu: boolean;
  effectiveMajorStars: string[];
  catStars: string[];
  satStars: string[];
  externalSupports: string[];
  externalPressures: string[];
  tuanTrietFlags: string[];
  summaryVi: string;
  catTrungTangSatVi?: string | null;
  classicalProfile?: ExpertClassicalPalaceProfile;
}

export interface ExpertTuHuyetAlert {
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  score: number;
  riskPercent: number;
  headlineVi: string;
  plainReasonVi: string;
  remedyVi: string;
  sourceVi: string;
}

export interface ExpertPastYearCheck {
  natalScore?: number;
  annualDelta?: number;
  annualScore?: number;
  year: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceName: string;
  luuNienBranchVi: string;
  tieuHanPalaceName: string;
  activeDaiHanPalaceName: string;
  transitTags: string[];
  headlineVi: string;
  summaryVi: string;
  checkPromptVi: string;
  tone: 'CAT' | 'TRUNG' | 'THU_THACH';
}

export interface ExpertMonthlyWaveEntry {
  lunarMonth: number;
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  score: number;
  pulseLabelVi?: ClassicalAnnualPulseVi;
  tag: 'DINH_LOC' | 'THUAN' | 'BINH' | 'DAY_HAN';
  sihuaTags: string[];
  headlineVi: string;
  nenLamVi: string[];
  canTranhVi: string[];
}

export interface ExpertHeadline {
  archetypeTitleVi: string;
  oneMinuteVerdictVi: string;
  cucMenhPlainVi: string;
  activeDaiHanSummaryVi: string;
  tuHuyetAlert: ExpertTuHuyetAlert;
}

export interface ExpertAspectCard {
  id: string;
  titleVi: string;
  subtitleVi: string;
  plainProseVi: string;
  keyTakeawayVi: string;
  palacesUsed: string[];
  starsUsed: string[];
  citations: ExpertCitation[];
}

export interface ExpertChapter {
  id: 'ban-menh' | 'su-nghiep' | 'tai-san' | 'tinh-duyen' | 'suc-khoe' | 'van-han';
  number: number;
  shortTitleVi: string;
  titleVi: string;
  hanSeal: string;
  palacesLabelVi: string;
  layer1Practical: {
    bottomLineVi: string;
    paragraphsVi: string[];
    highlightsVi: string[];
    doListVi: string[];
    dontListVi: string[];
  };
  layer2Evidence: {
    focusPalaces: ExpertFocusPalaceProof[];
    matchedPatterns: Array<{
      nameVi: string;
      hanziOriginal: string;
      statusVi: string;
      classicalSource: string;
    }>;
    classicalCitations: ExpertCitation[];
  };
}

export interface ExpertDaiHanItem {
  index: number;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  score: number;
  verdictVi: string;
  tone: 'BUT_PHA' | 'TICH_LUY' | 'THU_THACH';
  isCurrent: boolean;
  summaryVi: string;
}

export interface ExpertQaTopicMeta {
  id: ExpertQaTopicId;
  labelVi: string;
  hanSeal: string;
  focusPalaceName: string;
  focusBranchVi: string;
  hintVi: string;
  defaultQuestionVi: string;
}

export interface ExpertSuggestedQuestion {
  topicId: ExpertQaTopicId;
  labelVi: string;
  questionVi: string;
}

export interface ExpertQaPresets {
  topics: ExpertQaTopicMeta[];
  suggestedQuestions: ExpertSuggestedQuestion[];
}

export interface ExpertQaAnswer {
  code: string;
  mode: 'FULL' | 'INVARIANT_ONLY';
  topicId: ExpertQaTopicId;
  topicLabelVi: string;
  hanSeal: string;
  questionEchoVi: string;
  focusYear: number;
  stepsTraceVi: string[];
  verdictVi: string;
  starAnalysisVi: string;
  timingAnalysisVi: string;
  cautionAndAdviceVi: string;
  evidence: {
    focusPalaces: ExpertFocusPalaceProof[];
    classicalCitations: ExpertCitation[];
  };
  disclaimerVi: string;
  specialNoticeVi?: {
    hanSeal: string;
    titleVi: string;
    bodyVi: string;
  };
}

export interface ExpertInvariantFallback {
  headlineVi: string;
  explanationVi: string;
  baziHighlightsVi: string[];
  ctaLabelVi: string;
}

export interface ExpertReportViewModel {
  schemaVersion: string;
  mode: 'FULL' | 'INVARIANT_ONLY';
  targetYear: number;
  nominalAge: number;
  headline: ExpertHeadline;
  sixAspects: ExpertAspectCard[];
  pastYears: ExpertPastYearCheck[];
  palaceScores: ExpertPalaceScore[];
  monthlyWave: ExpertMonthlyWaveEntry[];
  chapters: ExpertChapter[];
  daiHanRoadmap: ExpertDaiHanItem[];
  qaPresets: ExpertQaPresets;
  invariantFallback?: ExpertInvariantFallback;
  schoolLens?: WebSchoolLensViewModel;
  sharpSignals?: WebSharpSignal[];
}
