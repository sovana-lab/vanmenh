import type { ActiveSiloMode } from '../lib/urlState';

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export type CalendarMode = 'VN_UTC7' | 'CN_UTC8' | 'VN_HISTORICAL';
export type LeapMonthPolicy = 'keep' | 'split-15' | 'next-month' | 'prev-month';
export type LateZiPolicy = 'next-day' | 'current-day';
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
  majorStars: WebStarViewModel[];
  minorStars: WebStarViewModel[];
  voChinhDieu: boolean;
  borrowedMajorStars: WebStarViewModel[];
  tamKhongTypes: string[];
  tuLinhPresent: string[];
  luuDongTinh: string[];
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
}

export interface WebBaziPillarViewModel {
  roleVi: string; // Năm, Tháng, Ngày, Giờ
  stemVi: string;
  branchVi: string;
  stemElement: FiveElementVi;
  branchElement: FiveElementVi;
  tenGodStemVi: string;
  napAmVi: string;
  trangSinhVi?: string;
  tuanKhongVi: string;
  hiddenStems: {
    stemVi: string;
    elementVi: FiveElementVi;
    tenGodVi: string;
    weightPct: number;
  }[];
}

export interface WebBaziViewModel {
  dayMasterStemVi: string;
  dayMasterElement: FiveElementVi;
  dayMasterScoreBps: number; // 0..10000
  strengthClass: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG';
  strengthLabelVi: string;
  pillars: [
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
  ];
  dieuHauSummaryVi: string;
  dieuHauGodsVi: string[];
  climateAuditNoteVi: string;
  daiVanStartAge: number;
  daiVanStartDetail?: {
    years: number;
    months: number;
    days: number;
    hours: number;
    startSolarIso: string;
    startSolarYear: number;
    nominalStartAge: number;
  };
  phuUcDungThan?: {
    method: 'THONG_QUAN' | 'PHU_UC' | 'CAN_BANG_DIEU_TIET';
    dungThanElementVi: string;
    hyThanElementVi: string;
    kyThanElementsVi: string[];
    thieuHanhElementsVi: string[];
    summaryVi: string;
  };
  taiYuan?: PillarPairViewModel;
  mingGong?: PillarPairViewModel;
  thanSat?: {
    nameVi: string;
    pillarPositions: Array<'year' | 'month' | 'day' | 'hour'>;
    branchesVi: string[];
    category: 'cat' | 'hung' | 'trung';
    meaningVi: string;
  }[];
  daiVanList: {
    startAge: number;
    endAge: number;
    startYear?: number;
    endYear?: number;
    labelVi: string;
    tenGodVi: string;
    napAmVi?: string;
    tuanKhongVi?: string;
  }[];
}

export interface WebLiuyaoLineViewModel {
  lineNumber: number; // 1..6 bottom to top
  rawVal: 6 | 7 | 8 | 9;
  isYang: boolean;
  isMoving: boolean;
  isThe: boolean;
  isUng: boolean;
  branchVi: string;
  stemVi: string;
  elementVi: FiveElementVi;
  relativeVi: string;
  sixBeastVi: string;
  transformedRelativeVi?: string;
  transformedBranchVi?: string;
  phucThanVi?: string | null;
}

export interface WebLiuyaoViewModel {
  primaryNameVi: string;
  primaryHouseVi: string;
  transformedNameVi: string | null;
  tuanKhongVi: string;
  nguyetPhaBranchVi: string;
  nhatThanBranchVi: string;
  movingLines: number[];
  inquiryTimeLabelVi: string;
  castMethod: 'mai-hoa' | 'manual-lines';
  linesBottomToTop: WebLiuyaoLineViewModel[];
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
  classicalStatus?: 'verified' | 'unreachable' | 'disputed';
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
  category: 'RETRODICTIVE_TIMELINE' | 'SOMATIC_MEDICAL' | 'KINSHIP_TOPOLOGY';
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
}

export interface WebFullBundle {
  temporal: WebTemporalViewModel;
  effectiveShichenBranch: number;
  activeSheet: WebZiweiSheetViewModel;
  namPhaiSheet: WebZiweiSheetViewModel;
  toanThuSheet: WebZiweiSheetViewModel;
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
}
