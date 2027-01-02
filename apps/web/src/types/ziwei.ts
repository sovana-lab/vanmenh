import type { ActiveSiloMode } from '../lib/urlState';
import type { FiveElementVi, SihuaTransform } from './viewModels';

export type ZiweiSchoolId = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';

export interface WebSchoolLensHighlight {
  labelVi: string;
  valueVi: string;
  detailVi: string;
  keyPointsVi?: string[];
  tone?: 'neutral' | 'positive' | 'caution';
}

export interface WebSchoolLensQuote {
  titleVi: string;
  sourceVi: string;
  hanzi?: string;
  hanViet?: string;
  meaningVi: string;
}

export interface WebSchoolLensThaiTueGroup {
  groupNameVi: string;
  menhRoleVi: string;
  plainMeaningVi: string;
  keyPointsVi?: string[];
}

export interface WebSchoolLensBacPhaiSinhNien {
  code: 'A' | 'B' | 'C' | 'D';
  transform: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  starName: string;
  palaceNameVi: string;
  meaningVi: string;
}

export interface WebSchoolLensBacPhaiFlight {
  fromPalaceVi: string;
  fromBranch: number;
  fromStemVi: string;
  transform: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  code: 'A' | 'B' | 'C' | 'D';
  starName: string;
  toPalaceVi: string;
  toBranch: number;
  targetKind: 'nga-cung' | 'tha-cung';
  relationVi: string;
}

export interface WebSchoolLensBacPhaiSelfTransform {
  palaceNameVi: string;
  branchIndex: number;
  direction: 'ly-tam' | 'huong-tam';
  arrow: '→' | '←';
  transform: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  code: 'A' | 'B' | 'C' | 'D';
  starName: string;
  meaningVi: string;
}

export interface WebSchoolLensViewModel {
  school: ZiweiSchoolId;
  labelVi: string;
  shortLabelVi: string;
  lineageVi: string;
  corePrincipleVi: string;
  focusTagsVi: string[];
  excludedConceptsVi: string[];
  tuHoaNoteVi: string;
  highlights: WebSchoolLensHighlight[];
  quotes?: WebSchoolLensQuote[];
  namPhaiThaiTueGroup?: WebSchoolLensThaiTueGroup;
  bacPhaiSinhNien?: WebSchoolLensBacPhaiSinhNien[];
  bacPhaiFlights?: WebSchoolLensBacPhaiFlight[];
  bacPhaiSelfTransforms?: WebSchoolLensBacPhaiSelfTransform[];
  tamTaiNoteVi?: string;
}

export interface WebSharpSignal {
  id: string;
  titleVi: string;
  evidenceVi: string;
  plainHookVi: string;
  keyPointsVi?: string[];
  anchorTagVi: string;
  recommendedChapterId: 'ban-than' | 'nghe' | 'tai-dien' | 'tinh-cam' | 'tat-ach' | 'theo-nam';
  tone?: 'positive' | 'caution' | 'neutral';
}


export interface ZiweiLuuNienSihuaIR {
  transform: SihuaTransform;
  starName: string;
  branchIndex: number;
  palaceName: string;
}

export interface ZiweiNguyetHanEntryIR {
  lunarMonth: number;
  branchIndex: number;
  branchVi: string;
  palaceName: string;
}

export interface ZiweiThaiTueTuLinhIR {
  menhHasThaiTue: boolean;
  menhTriadTuLinh: string[];
  hasFullTuLinhTriad: boolean;
}

export interface WebStarViewModel {
  name: string;
  isMajor: boolean;
  elementVi: FiveElementVi;
  brightness: string | null;
  sihuaTransform: SihuaTransform | null;
  altSiloBrightness?: string | null;
  altSiloSihua?: string | null;
  isForked?: boolean;
}

export interface WebSihuaPlacementViewModel {
  transform: SihuaTransform;
  starName: string;
  branchIndex: number;
  branchVi: string;
  palaceName: string;
}

export interface WebTuHoaEntryViewModel {
  transform: SihuaTransform;
  starName: string;
  kind: 'TU_HOA_BAN_CUNG' | 'HOA_XUAT_DOI_CUNG';
  targetBranchIndex: number;
  targetBranchVi: string;
  targetPalaceName: string;
}

export interface WebIncomingPhiTinhViewModel {
  fromBranchIndex: number;
  fromBranchVi: string;
  fromStemIndex: number;
  fromStemVi: string;
  fromPalaceName: string;
  transform: SihuaTransform;
  starName: string;
  relation: 'NHAP_CUNG' | 'XUNG_CHIEU';
}

export interface WebDongHanEntryViewModel {
  nominalAge: number;
  year: number;
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  stemIndex: number;
  stemVi: string;
}

export interface WebDongHanViewModel {
  hasDongHan: boolean;
  startAge: number;
  endAge: number;
  entries: WebDongHanEntryViewModel[];
  isTargetYearInDongHan: boolean;
  activeEntry: WebDongHanEntryViewModel | null;
}

export interface WebDaiHanSihuaViewModel {
  sourceKind: 'DAI_HAN' | 'DONG_HAN';
  palaceBranchIndex: number;
  palaceBranchVi: string;
  palaceName: string;
  stemIndex: number;
  stemVi: string;
  startAge: number;
  endAge: number;
  transforms: WebSihuaPlacementViewModel[];
}

export interface WebDaiHanCycleViewModel {
  index: number;
  branchIndex: number;
  branchVi: string;
  stemIndex: number;
  stemVi: string;
  palaceName: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
  transforms: WebSihuaPlacementViewModel[];
}

export interface WebLuuNguyetSihuaViewModel {
  lunarMonth: number;
  stemIndex: number;
  stemVi: string;
  nguyetHanBranchIndex: number;
  nguyetHanBranchVi: string;
  nguyetHanPalaceName: string;
  transforms: WebSihuaPlacementViewModel[];
}

export type WebPatternLevel =
  | 'THUONG_CACH'
  | 'CAT_CACH'
  | 'TRUNG_CACH'
  | 'PHA_CACH'
  | 'CANH_BAO';

export interface WebStructuredPatternViewModel {
  id: string;
  nameVi: string;
  hanziOriginal: string;
  baseLevel: Exclude<WebPatternLevel, 'PHA_CACH'>;
  effectiveLevel: WebPatternLevel;
  isBroken: boolean;
  palaces: string[];
  classicalSource: string;
  conditions: {
    required: string[];
    bonus: string[];
    breaking: string[];
  };
  descriptionVi: string;
  adviceVi: string;
}

export interface WebDinhTapHitViewModel {
  id: string;
  no: number;
  nameVi: string;
  hanziOriginal: string;
  classicalNote: string;
  status: 'verified' | 'disputed';
  unit: 'DAI_HAN' | 'LUU_NIEN';
  polarity: 'CAT' | 'HUNG' | 'TRUNG';
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  palaceBranch: number;
  palaceBranchVi: string;
  palaceName: string;
  detailVi: string;
  adviceVi: string;
}

export interface WebDinhTapReportViewModel {
  targetYear: number | null;
  targetAge: number | null;
  allHits: WebDinhTapHitViewModel[];
  activeHits: WebDinhTapHitViewModel[];
}

export interface WebPalaceViewModel {
  branchIndex: number; // 0 = Tý .. 11 = Hợi
  branchVi: string;
  stemIndex: number;
  stemVi: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  tuanTrung: boolean;
  trietLo: boolean;
  daiHanStartAge: number;
  daiHanEndAge: number;
  trangSinhLabel: string;
  thaiTueLabel: string;
  bacSyLabel?: string;
  majorStars: WebStarViewModel[];
  minorStars: WebStarViewModel[];
  voChinhDieu: boolean;
  borrowedMajorStars: WebStarViewModel[];
  tamKhongTypes: string[];
  tuLinhPresent: string[];
  luuDongTinh: string[];
  tieuHanBranchIndex?: number;
  tieuHanBranchVi?: string;
  selfTransforms?: WebTuHoaEntryViewModel[];
  oppositeOutwardTransforms?: WebTuHoaEntryViewModel[];
  centripetalTransforms?: Array<{
    transform: SihuaTransform;
    starName: string;
    sourceBranchIndex: number;
    sourceBranchVi: string;
    sourcePalaceName: string;
  }>;
  tuHoaClass?: 'NONE' | 'LY_TAM' | 'HUONG_TAM' | 'SONG_TU_HOA';
  hasSongTuHoa?: boolean;
  songTuHoaKind?: string;
  incomingPhiTinh?: WebIncomingPhiTinhViewModel[];
}

export interface LuuNienLayerPrefs {
  showStars: boolean;
  showTieuHanNguyet: boolean;
  showSihua: boolean;
}

export interface WebZiweiLuuNienSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceBranch: number;
  tieuHanPalaceBranch: number;
  activeDaiHanPalaceBranch: number | null;
}

export interface WebZiweiSheetViewModel {
  silo: ActiveSiloMode;
  siloLabelVi: string;
  gengSihuaVariant?: string;
  isInvariantMasked?: boolean;
  yinYangLabelVi?: string;
  amDuongLyVi?: string;
  menhCucRelationVi?: string;
  cucNumber: number;
  cucNameVi: string;
  napAmVi: string;
  menhBranch: number;
  thanBranch: number;
  menhChu: string;
  thanChu: string;
  tuanBranches: [number, number];
  trietBranches: [number, number];
  palacesByBranch: WebPalaceViewModel[]; // length 12 indexed 0..11
  thaiTueTamHopTuLinh?: ZiweiThaiTueTuLinhIR;
  luuNienSihua: ZiweiLuuNienSihuaIR[];
  nguyetHan: ZiweiNguyetHanEntryIR[];
  luuNienSummary?: WebZiweiLuuNienSummary;
  laiNhanCung?: {
    stemIndex: number;
    stemVi: string;
    primaryBranchIndex: number;
    primaryBranchVi: string;
    primaryPalaceName: string;
    allMatchingBranches: number[];
    palaceGroup?: string;
    flights?: unknown[];
    hasLyTamOnLaiNhan?: boolean;
    hasHuongTamOnLaiNhan?: boolean;
    isTuHoaOnLaiNhan?: boolean;
    tuHoaClass?: string;
    theDung?: {
      thePalaceName: string;
      thePalaceGroup: string;
      theRoleVi: string;
      summaryVi: string;
    };
  };
  phiCungMatrix?: unknown[][][];
  dongHan?: WebDongHanViewModel;
  daiHanSihua?: WebDaiHanSihuaViewModel | null;
  daiHanCycles?: WebDaiHanCycleViewModel[];
  luuNguyetSihua?: WebLuuNguyetSihuaViewModel[];
  structuredPatterns?: WebStructuredPatternViewModel[];
  dinhTapReport?: WebDinhTapReportViewModel;
}


export type WebExpertScoreTierVi = 'Đại Cát' | 'Thuận Lợi' | 'Trung Hòa' | 'Cần Lưu Tâm' | 'Báo Động';

export type WebExpertQaTopicId =
  | 'cong-danh'
  | 'tien-bac'
  | 'tinh-duyen'
  | 'nha-dat'
  | 'suc-khoe'
  | 'con-cai'
  | 'nam-hien-tai';

export interface WebExpertCitation {
  kind: 'kb_rule' | 'dinh_tap' | 'pattern' | 'classical_axiom';
  sourceVi: string;
  quoteVi: string;
  hanziOriginal?: string;
  rarityPct?: number;
}

export interface WebExpertFocusPalaceProof {
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  relationVi: string;
  keyStars: string[];
  tuanTriet: string[];
  sihuaTags: string[];
}

export interface WebExpertPalaceScoreBreakdown {
  majorBase: number;
  catBonus: number;
  satPenalty: number;
  tuanTrietAdj: number;
  tamPhuongGiapAdj: number;
  factorsVi: string[];
}

export interface WebExpertPalaceAnnualBreakdown {
  lnSihua: number;
  dhSihua: number;
  luuDongTinh: number;
  hanPalaceHit: number;
  labelVi: string;
  triggersVi: string[];
}

export interface WebExpertClassicalPalaceProfile {
  tierLabelVi?: string;
  strengthVi: string;
  pressureVi: string;
  strengthStarsVi: string[];
  pressureStarsVi: string[];
  annualPulseVi?: string;
  stageNoteVi?: string | null;
}

export interface WebExpertPalaceScore {
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  score: number;
  tierVi: WebExpertScoreTierVi;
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
  breakdown?: WebExpertPalaceScoreBreakdown | undefined;
  annualBreakdown?: WebExpertPalaceAnnualBreakdown | undefined;
  classicalProfile?: WebExpertClassicalPalaceProfile | undefined;
}

export interface WebExpertTuHuyetAlert {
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

export interface WebExpertPastYearCheck {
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

export interface WebExpertMonthlyWaveEntry {
  lunarMonth: number;
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  score: number;
  tag: 'DINH_LOC' | 'THUAN' | 'BINH' | 'DAY_HAN';
  pulseLabelVi?: string | undefined;
  sihuaTags: string[];
  headlineVi: string;
  plainSummaryVi?: string;
  expertDetailVi?: string;
  nenLamVi: string[];
  canTranhVi: string[];
}

export interface WebExpertAnnualSihuaPlacement {
  transform: SihuaTransform;
  starName: string;
  palaceName: string;
  branchIndex: number;
  branchVi: string;
}

export interface WebExpertAnnualMonthHighlight {
  lunarMonth: number;
  palaceName: string;
  branchVi: string;
  score: number;
  reasonVi: string;
}

export interface WebExpertAnnualTransitSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceName: string;
  luuNienBranchIndex: number;
  luuNienBranchVi: string;
  tieuHanPalaceName: string;
  tieuHanBranchIndex: number;
  tieuHanBranchVi: string;
  luuNienSihua: WebExpertAnnualSihuaPlacement[];
  brightestMonths: WebExpertAnnualMonthHighlight[];
  defensiveMonths: WebExpertAnnualMonthHighlight[];
  plainSummaryVi: string;
  expertSummaryVi: string;
}

export interface WebExpertHeadline {
  archetypeTitleVi: string;
  oneMinuteVerdictVi: string;
  cucMenhPlainVi: string;
  activeDaiHanSummaryVi: string;
  tuHuyetAlert: WebExpertTuHuyetAlert;
}

export interface WebExpertAspectCard {
  id: string;
  titleVi: string;
  subtitleVi: string;
  plainProseVi: string;
  keyTakeawayVi: string;
  palacesUsed: string[];
  starsUsed: string[];
  citations: WebExpertCitation[];
}

export interface WebExpertChapter {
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
    focusPalaces: WebExpertFocusPalaceProof[];
    matchedPatterns: Array<{
      nameVi: string;
      hanziOriginal: string;
      statusVi: string;
      classicalSource: string;
    }>;
    classicalCitations: WebExpertCitation[];
  };
}

export interface WebExpertDaiHanItem {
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

export interface WebExpertQaTopicMeta {
  id: WebExpertQaTopicId;
  labelVi: string;
  hanSeal: string;
  focusPalaceName: string;
  focusBranchVi: string;
  hintVi: string;
  defaultQuestionVi: string;
}

export interface WebExpertSuggestedQuestion {
  topicId: WebExpertQaTopicId;
  labelVi: string;
  questionVi: string;
}

export interface WebExpertQaPresets {
  topics: WebExpertQaTopicMeta[];
  suggestedQuestions: WebExpertSuggestedQuestion[];
}

export interface WebExpertQaAnswer {
  code: string;
  mode: 'FULL' | 'INVARIANT_ONLY';
  topicId: WebExpertQaTopicId;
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
    focusPalaces: WebExpertFocusPalaceProof[];
    classicalCitations: WebExpertCitation[];
  };
  disclaimerVi: string;
  specialNoticeVi?: {
    hanSeal: string;
    titleVi: string;
    bodyVi: string;
  };
}

export interface WebExpertInvariantFallback {
  headlineVi: string;
  explanationVi: string;
  baziHighlightsVi: string[];
  ctaLabelVi: string;
}

export interface WebExpertReportViewModel {
  schemaVersion: string;
  mode: 'FULL' | 'INVARIANT_ONLY';
  targetYear: number;
  nominalAge: number;
  headline: WebExpertHeadline;
  sixAspects: WebExpertAspectCard[];
  pastYears: WebExpertPastYearCheck[];
  palaceScores: WebExpertPalaceScore[];
  monthlyWave: WebExpertMonthlyWaveEntry[];
  annualTransitSummary?: WebExpertAnnualTransitSummary;
  chapters: WebExpertChapter[];
  daiHanRoadmap: WebExpertDaiHanItem[];
  qaPresets: WebExpertQaPresets;
  invariantFallback?: WebExpertInvariantFallback;
  schoolLens?: WebSchoolLensViewModel;
  sharpSignals?: readonly WebSharpSignal[];
}
