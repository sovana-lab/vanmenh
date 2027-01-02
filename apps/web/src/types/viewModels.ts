import type {
  ChapterAiEnhancementResponse,
  GroundedReadingsBundleMap,
  GroundedReadingTopic,
  HydratedReadingEnhancementV2,
  ReadingDocumentV2,
  ReadingDraftV2Polarity,
  ReadingEvidencePacket,
} from '../../../../shared/contracts/index.js';
import type { ActiveSiloMode } from '../lib/urlState';

import type { WebBaziViewModel, WebLiuyaoViewModel } from './baziLiuyao';
import type {
  WebExpertReportViewModel,
  WebSchoolLensViewModel,
  WebSharpSignal,
  WebZiweiSheetViewModel,
} from './ziwei';

export * from './ziwei';
export * from './baziLiuyao';

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export type CalendarMode = 'VN_UTC7' | 'CN_UTC8' | 'VN_HISTORICAL';
export type LeapMonthPolicy = 'keep' | 'split-15' | 'next-month' | 'prev-month';
export type LateZiPolicy = 'next-day' | 'current-day';
export type BirthTimeMode = 'civil' | 'true-solar';
export type BirthTimeCertaintyMode = 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN';
export type BirthTimeWindow = 'SANG' | 'TRUA' | 'CHIEU' | 'TOI' | 'DEM';
export type LiuyaoLineValue = 6 | 7 | 8 | 9;
export type SihuaTransform = 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';

export interface PillarPairViewModel {
  stemIndex: number;
  branchIndex: number;
  stemVi: string;
  branchVi: string;
  labelVi: string;
}

export interface LunarDateViewModel {
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  isLeapMonth: boolean;
  effectiveLunarMonth?: number;
  monthLengthDays?: number;
  calendarMode: CalendarMode;
  effectiveLunarCalendar?: 'VN_UTC7' | 'CN_UTC8';
  offsetSeconds?: number;
  leapMonthPolicy?: LeapMonthPolicy;
}

export interface LunarMonthMeta {
  lunarMonth: number;
  isLeapMonth: boolean;
  lengthDays: number;
  startIsoDate: string;
  endIsoDate: string;
}

export interface LunarYearLeapInfo {
  lunarYear: number;
  calendarMode: CalendarMode;
  offsetSeconds: number;
  leapMonth: number | null;
  months: LunarMonthMeta[];
}

export interface MigrationAzimuthViewModel {
  distanceMeters: number;
  forwardAzimuthMilliDeg: number;
  forwardAzimuthDeg: number;
  palaceBranch: number;
  palaceBranchVi: string;
  isSignificantMigration: boolean;
  isSectorBoundaryAmbiguous: boolean;
  minSectorBoundaryMilliDeg: number;
}

export interface ResolvedLocationViewModel {
  matchedBy: string;
  query: string;
  canonicalName: string;
  province63Code: string | null;
  province63Name: string | null;
  post2025Id: string | null;
  post2025Name: string | null;
  districtCode: string | null;
  districtName: string | null;
  latMicroDeg: number;
  lonMicroDeg: number;
  lat: number;
  lon: number;
  tzZone: string | null;
  koppenZone: string | null;
  wideLongitudeWarning: boolean;
  lonSpanDeg: number;
}

export interface WebTemporalViewModel {
  schemaVersion: string;
  inputEcho: {
    isoWallClock: string;
    calendarMode: CalendarMode;
    leapMonthPolicy: LeapMonthPolicy;
    lateZiPolicy: LateZiPolicy;
    timeMode?: BirthTimeMode;
  };
  timeMode?: BirthTimeMode;
  civilTime?: {
    formattedTime: string;
    shichenBranch: number;
    shichenBranchVi: string;
    isDivergentFromSolar: boolean;
  };
  location: ResolvedLocationViewModel;
  timezone: {
    source: string;
    zoneId: string;
    regimeId: string;
    utcOffsetSeconds: number;
    utcOffsetLabel: string;
    isContestedZone: boolean;
    candidateOffsetsSeconds: number[];
    decision121CpLunar: boolean;
    isDstGapOrFold: boolean;
    historicalNote: string;
  };
  trueSolarTime: {
    instantUnixMs: number;
    localEpochDay: number;
    trueSolarEpochDay: number;
    dayOffset: number;
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    formattedTime: string;
    lonMicroDeg: number;
    longitudeCorrectionMs: number;
    eotCentiseconds: number;
    eotMs: number;
    totalCorrectionMs: number;
    shichenBranch: number;
    shichenBranchVi: string;
    isLateZi: boolean;
    secondsToShichenBoundary: number;
    secondsToMidnightBoundary: number;
  };
  solarTerm: {
    index: number;
    termIndex: number;
    termNameVi: string;
    isMajorTerm: boolean;
    startMs: number;
    nextMs: number;
    nextTermIndex: number;
    nextTermNameVi: string;
    secondsToPrevTerm: number;
    secondsToNextTerm: number;
    minSecondsToTermBoundary: number;
  };
  lunarVn: LunarDateViewModel;
  lunarCn: LunarDateViewModel;
  lunarActive: LunarDateViewModel;
  pillars: {
    lunarYearPillar: PillarPairViewModel;
    baziYearPillar: PillarPairViewModel;
    baziMonthPillar: PillarPairViewModel;
    dayPillar: PillarPairViewModel;
    hourPillar: PillarPairViewModel;
    lateZiPolicy: LateZiPolicy;
  };
  uncertainty: {
    isShichenBoundaryAmbiguous: boolean;
    secondsToShichenBoundary: number;
    isSolarTermBoundaryAmbiguous: boolean;
    isSolarTermDayAmbiguity?: boolean;
    minSecondsToTermBoundary: number;
    isContestedTimezone: boolean;
    isDstGapOrFold: boolean;
    wideLongitudeWarning: boolean;
    isBoundaryAmbiguous: boolean;
    candidateShichenBranches: number[];
  };
  migration: MigrationAzimuthViewModel | null;
}

export type LocationSuggestionKind =
  | 'post2025'
  | 'legacy63'
  | 'district'
  | 'historical_alias'
  | 'special_zone';

export interface LocationCandidate {
  id: string;
  queryValue: string;
  displayName: string;
  subtitle: string;
  badgeLabel: string;
  kind: LocationSuggestionKind;
  canonicalName?: string;
  post2025Name?: string;
  lat: number;
  lon: number;
  wideLongitudeWarning?: boolean;
}


export interface WebProvenanceChip {
  nodeId: string;
  domain?: string;
  badgeText: string;
  silo: string;
  stratum: number;
  polarity: 'CAT' | 'HUNG' | 'TRUNG';
  claimVi: string;
  actionableAdviceVi?: string;
  classicalSource: string;
  premisesSummaryVi: string;
  isConflictMember?: boolean;
  hanziOriginal?: string;
  hanViet?: string;
  literalMeaningVi?: string;
  rarityPct?: number;
  frequencyBps?: number;
  classicalStatus?: 'verified' | 'unreachable' | 'disputed' | 'editorial_synthesis';
}

export interface WebParaconsistentConflict {
  conflictId: string;
  domain: string;
  kind: 'CROSS_SILO' | 'INTRA_SILO_PARACONSISTENT';
  positiveNodeIds: string[];
  negativeNodeIds: string[];
  resolutionHintVi: string;
}

export interface WebDomainSection {
  id: string;
  titleVi: string;
  eyebrowVi: string;
  leadSummaryVi: string;
  items: WebProvenanceChip[];
  conflicts: WebParaconsistentConflict[];
}

export interface WebRectificationQuestionOption {
  id: string;
  labelVi: string;
}

export interface WebRectificationQuestion {
  id: string;
  category: string;
  categoryLabelVi: string;
  promptVi: string;
  options: WebRectificationQuestionOption[];
}

export interface WebCandidatePosterior {
  branchIndex: number;
  branchVi: string;
  timeRangeLabel: string;
  probPct: number;
  probMicro: number;
  isTop: boolean;
  isBirthInput: boolean;
}

export type RectificationLifeEventCategory =
  | 'RELOCATION'
  | 'CAREER_EXAM'
  | 'FINANCE_LOSS'
  | 'RELATIONSHIP'
  | 'HEALTH_ACCIDENT';

export interface RectificationLifeEventAnchor {
  year: number;
  category: RectificationLifeEventCategory;
}

export type RectificationHeadToHeadChoice = 'A' | 'B' | 'UNSURE';

export interface WebRectificationHeadToHeadOption {
  label: 'A' | 'B';
  strengthsVi: string[];
  shadowWeaknessesVi: string[];
  lifeContextVi: string;
}

export interface WebRectificationHeadToHeadChallenge {
  id: string;
  optionA: WebRectificationHeadToHeadOption;
  optionB: WebRectificationHeadToHeadOption;
  promptVi: string;
}

export interface WebCandidateChartSummary {
  branchIndex: number;
  branchVi: string;
  timeRangeLabel: string;
  probPct: number;
  cucNameVi: string;
  menhMajorsVi: string;
  thanPalaceNameVi: string;
  quanLocMajorsVi: string;
  taiBachMajorsVi: string;
  phuTheMajorsVi: string;
  hourPillarVi: string;
  hourTenGodVi: string;
}

export interface WebRectificationViewModel {
  status: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED';
  hourCertaintyMode?: BirthTimeCertaintyMode;
  entropyBits: number;
  initialEntropyBits: number;
  askedCount: number;
  maxQuestions: number;
  topBranchIndex: number;
  topProbabilityPct: number;
  top1ToTop2Ratio: number;
  posteriors: WebCandidatePosterior[];
  nextQuestion: WebRectificationQuestion | null;
  answeredHistory: {
    questionId: string;
    promptVi: string;
    answerId: string;
    answerLabelVi: string;
  }[];
  invariantSummaryVi: string | null;
  lifeEvents?: RectificationLifeEventAnchor[];
  headToHeadChoice?: RectificationHeadToHeadChoice | null;
  headToHeadChallenge?: WebRectificationHeadToHeadChallenge | null;
  candidateSummaries?: WebCandidateChartSummary[];
}

export interface WebNumerologyPinnacle {
  index: 1 | 2 | 3 | 4;
  number: number;
  startAge: number;
  endAge: number | null;
  isActive: boolean;
  themeVi: string;
}

export interface WebNumerologyChallenge {
  index: 1 | 2 | 3 | 4;
  number: number;
  themeVi: string;
}

export interface WebNumerologyViewModel {
  normalizedName: string;
  lifePath: number;
  lifePathBase: number;
  expression: number | null;
  soulUrge: number | null;
  personality: number | null;
  birthday: number;
  personalYear: number;
  personalYearMaster?: number | null;
  chaldeanExpression: number | null;
  chaldeanCompound: number | null;
  solarSignVi: string;
  solarElementVi: 'Lửa' | 'Đất' | 'Khí' | 'Nước';
  pinnacles: WebNumerologyPinnacle[];
  challenges: WebNumerologyChallenge[];
  karmicDebts: string[];
  lifePathThemeVi: string;
  personalYearThemeVi: string;
}

export interface WebConvergenceViewModel {
  alignmentScore: number;
  headlineVi: string;
  pillars: {
    tuViVi: string;
    batTuVi: string;
    thanSoHocVi: string;
  };
  sharedThemesVi: string[];
  timingPulseVi: string;
  actionableFocusVi: string;
  disclaimerVi: string;
  isProvisional?: boolean;
  provisionalNoteVi?: string;
}

export interface WebFullBundle {
  temporal: WebTemporalViewModel;
  effectiveShichenBranch: number | null;
  activeSheet: WebZiweiSheetViewModel;
  namPhaiSheet?: WebZiweiSheetViewModel;
  toanThuSheet?: WebZiweiSheetViewModel;
  bacPhaiSheet?: WebZiweiSheetViewModel;
  consensusMode: boolean;
  hasSihuaFork: boolean;
  forkedStars: string[];
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  domainSections: WebDomainSection[];
  allProvenanceChips: WebProvenanceChip[];
  conflicts: WebParaconsistentConflict[];
  chartSha256: string;
  solverSha256: string;
  rawCanonicalChartJson?: string;
  totalKbRulesLoaded: number;
  totalQuestionsLoaded: number;
  expertReport?: WebExpertReportViewModel;
  numerology?: WebNumerologyViewModel;
  convergence?: WebConvergenceViewModel;
  groundedReadings?: GroundedReadingsBundleMap;
  readingDocument?: ReadingDocumentV2;
  schoolLens?: WebSchoolLensViewModel;
  sharpSignals?: readonly WebSharpSignal[];
  enhanceToken?: string;
  aiEnhancementAvailable?: boolean;
}

export type ChapterAiEnhancementPolarity = ReadingDraftV2Polarity;
export type HydratedReadingEnhancementViewModel = HydratedReadingEnhancementV2;
export type ChapterAiEnhancementApiResponse = ChapterAiEnhancementResponse;

export interface ChapterAiEnhancementRequestPayload {
  readonly topic: GroundedReadingTopic;
  readonly enhanceToken: string;
  readonly packet: ReadingEvidencePacket;
}



export interface WebHopBanCrossPhiHoaFlight {
  direction: 'A_TO_B' | 'B_TO_A';
  fromPersonLabel: string;
  toPersonLabel: string;
  stemIndex: number;
  stemVi: string;
  transform: SihuaTransform;
  starName: string;
  targetBranchIndex: number;
  targetBranchVi: string;
  targetPalaceName: string;
  impact: 'CAT' | 'TRUNG' | 'CANH_BAO';
  noteVi: string;
}

export interface WebHopBanPillarScore {
  id: string;
  titleVi: string;
  score: number;
  maxScore: number;
  verdictVi: string;
  highlightsVi: string[];
  cautionsVi: string[];
}

export type WebHopBanMode = 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI';

export interface WebHopBanModeEvaluation {
  mode: WebHopBanMode;
  modeLabelVi: string;
  totalScore: number;
  starRating: 1 | 2 | 3 | 4 | 5;
  ratingLabelVi: string;
  bondType: string;
  bondTypeLabelVi: string;
  headlineVi: string;
  pillars: WebHopBanPillarScore[];
  strengthsVi: string[];
  frictionPointsVi: string[];
  actionableAdviceVi: string[];
  bestTimingHintVi: string;
}

export interface WebHopBanPersonSummary {
  label: string;
  gender: 'male' | 'female';
  lunarYearCanChiVi: string;
  cucNameVi: string;
  napAmVi: string;
  archetypeId: string;
  archetypeLabelVi: string;
  menhBranchVi: string;
  menhMajorStars: string[];
  phuTheMajorStars: string[];
  phucDucMajorStars: string[];
  quanLocMajorStars: string[];
  taiBachMajorStars: string[];
  phuMauMajorStars?: string[];
  tuTucMajorStars?: string[];
  dayMasterVi: string;
  dayMasterElementVi: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  activeDaiHanRange: string;
  activeDaiHanPalaceName: string;
}

export interface WebHopBanReport {
  schemaVersion: string;
  silo: ActiveSiloMode;
  targetYear: number;
  mode?: WebHopBanMode;
  personA: WebHopBanPersonSummary;
  personB: WebHopBanPersonSummary;
  crossPhiHoaFlights: WebHopBanCrossPhiHoaFlight[];
  honNhan: WebHopBanModeEvaluation;
  hopTac: WebHopBanModeEvaluation;
  chaMeConCai: WebHopBanModeEvaluation;
}

export type WebTrachNhatActivity =
  | 'tong-quat'
  | 'khai-truong'
  | 'ky-hop-dong'
  | 'cuoi-hoi'
  | 'dong-tho'
  | 'nhap-trach'
  | 'xuat-hanh'
  | 'giao-dich';

export type WebTrachNhatRating = 'CAT' | 'TRUNG' | 'HUNG';

export type WebTrachNhatTierVi =
  | 'Đại Cát'
  | 'Thuận Lợi'
  | 'Trung Hòa'
  | 'Cần Lưu Tâm'
  | 'Đại Kỵ';

export interface WebTrachNhatHourSlot {
  branchIndex: number;
  branchVi: string;
  canChiVi: string;
  timeRange: string;
  godVi: string;
  isPersonalClash: boolean;
}

export interface WebTrachNhatDayResult {
  date: string;
  epochDay: number;
  jdn: number;
  lunarDate: {
    year: number;
    month: number;
    day: number;
    isLeapMonth: boolean;
    labelVi: string;
  };
  solarTermVi: string;
  canChiYear: string;
  canChiMonth: string;
  canChiDay: string;
  dayStemIndex: number;
  dayBranchIndex: number;
  baziMonthBranchIndex: number;
  truc12: {
    index: number;
    id: string;
    nameVi: string;
    hanZi: string;
    rating: WebTrachNhatRating;
    isNguyetPha: boolean;
    summaryVi: string;
  };
  tu28: {
    index: number;
    nameVi: string;
    hanZi: string;
    fullNameVi: string;
    elementVi: string;
    quadrantVi: string;
    rating: WebTrachNhatRating;
    summaryVi: string;
  };
  hoangDaoDay: boolean;
  hoangDaoGodIndex: number;
  hoangDaoGodVi: string;
  hoangDaoHours: WebTrachNhatHourSlot[];
  taboos: string[];
  score: number;
  tierVi: WebTrachNhatTierVi;
  clashReasons: string[];
  auspiciousReasons: string[];
}

export interface WebTrachNhatPersonalSummary {
  natalYearCanChi: string;
  natalDayCanChi: string;
  dayMasterVi: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  kyThanElementsVi: string[];
  menhBranchVi: string;
}

export interface WebTrachNhatReport {
  sha256: string;
  basis: 'SOLAR_TERM_MONTH';
  calendarMode: CalendarMode;
  location: string;
  startDate: string;
  endDate: string;
  activity: WebTrachNhatActivity;
  personalized: boolean;
  totalDaysEvaluated: number;
  days: WebTrachNhatDayResult[];
  topDays: WebTrachNhatDayResult[];
  personalProfile?: WebTrachNhatPersonalSummary;
}
