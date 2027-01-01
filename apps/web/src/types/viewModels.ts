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

export interface WebBaziPillarViewModel {
  roleVi: string; // Năm, Tháng, Ngày, Giờ
  stemVi: string;
  branchVi: string;
  stemElement: FiveElementVi | '—';
  branchElement: FiveElementVi | '—';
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
  dungThanSynthesis?: {
    priorityMode: 'CONVERGENT' | 'DIEU_HAU_PRIMARY' | 'PHU_UC_PRIMARY' | 'TONG_CACH';
    dungThanElementVi: string;
    hyThanElementVi: string;
    nhanThanElementVi: string;
    kyThanElementsVi: string[];
    dieuHauPrimaryStemsVi: string[];
    thongQuanElementVi: string | null;
    specialPattern: string;
    benhDuocSummaryVi: string;
  };
  strengthBreakdown?: {
    dacLenh: boolean;
    monthPhaseVi: string;
    dacDia: boolean;
    rootedPositions: string[];
    dacTro: boolean;
    effectiveDayMasterScoreBps: number;
    effectiveStrengthClass: string;
    specialPattern: string;
    specialPatternLabelVi: string;
  };
  interactions?: {
    stemInteractions: Array<{
      kind: string;
      positions: string[];
      stemsVi: [string, string];
      classicalNameVi: string;
      resultElementVi: string | null;
      hoaStatus: string | null;
    }>;
    branchInteractions: Array<{
      kind: string;
      positions: string[];
      branchesVi: string[];
      resultElementVi: string | null;
      hoaStatus: string | null;
      subtype: string | null;
      overriddenByLucHop: boolean;
    }>;
    summaryTags: string[];
  };
  luuNien?: {
    targetYear: number;
    pillar: PillarPairViewModel;
    stemElementVi: string;
    branchElementVi: string;
    stemTenGod: string;
    napAmVi: string;
    truongSinhVi: string;
    nominalAge: number;
    activeDaiVanIndex: number | null;
    activeDaiVanPillar?: PillarPairViewModel | null;
    interactions?: {
      branchInteractions?: Array<{
        kind: string;
        positions: string[];
        branchesVi: string[];
        resultElementVi: string | null;
        hoaStatus: string | null;
        subtype: string | null;
        overriddenByLucHop: boolean;
      }>;
      stemInteractions?: Array<{
        kind: string;
        positions: string[];
        stemsVi: [string, string];
        classicalNameVi: string;
        resultElementVi: string | null;
        hoaStatus: string | null;
      }>;
      summaryTags: string[];
    };
  } | null;
  luuNguyet?: Array<{
    index: number;
    solarTermStartVi: string;
    pillar: PillarPairViewModel;
    stemElementVi: string;
    branchElementVi: string;
    stemTenGod: string;
    truongSinhVi: string;
  }>;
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
    index?: number;
    isCurrent?: boolean;
    startAge: number;
    endAge: number;
    startYear?: number;
    endYear?: number;
    labelVi: string;
    tenGodVi: string;
    napAmVi?: string;
    elementVi?: string;
    truongSinhVi?: string;
    tuanKhongVi?: string;
  }[];
  boundaryGuard?: {
    isSolarTermDayAmbiguity: boolean;
    termGapMin: number | null;
    isLapXuanDivergent: boolean;
    lunarYearPillarVi?: string;
    baziYearPillarVi?: string;
    termNameVi?: string;
    nextTermNameVi?: string;
  };
}

export type LiuyaoFocusRelative =
  | 'Thê Tài'
  | 'Quan Quỷ'
  | 'Phụ Mẫu'
  | 'Tử Tôn'
  | 'Huynh Đệ'
  | 'Thế'
  | 'Ứng';

export interface WebLiuyaoPhucThanDetails {
  missingRelativeVi: string;
  stemVi: string;
  branchVi: string;
  elementVi: string;
  status: 'HUU_DUNG' | 'VO_DUNG';
  phiSinhPhuc: boolean;
  phiKhacPhuc: boolean;
  phucKhacPhi: boolean;
  phiBlocksPhuc: boolean;
  reasonsVi: string[];
  phiThanBranchVi: string;
  phiThanRelativeVi: string;
}

export interface WebLiuyaoTamHopMember {
  lineNumber: number;
  branchVi: string;
  role: 'MOVING' | 'AM_DONG' | 'TRANSFORMED' | 'STATIC';
}

export interface WebLiuyaoTamHopBureauMatch {
  code: 'THUY_CUC' | 'MOC_CUC' | 'HOA_CUC' | 'KIM_CUC';
  trioLabelVi: string;
  bureauNameVi: string;
  elementVi: string;
  status: 'COMPLETE' | 'SEMI' | 'PENDING_HU_NHAT';
  formationType:
    | 'FULL_THREE_MOVING'
    | 'INNER_OUTER_TRANSFORMED'
    | 'TWO_MOVING_PLUS_TRANSFORMED'
    | 'TWO_MOVING_PLUS_AM_DONG'
    | 'TWO_MOVING_ONE_STATIC'
    | 'HU_NHAT_DAI_DUNG';
  labelVi: string;
  members: WebLiuyaoTamHopMember[];
  missingBranchVi: string | null;
  staticTriggerBranchVi: string | null;
  summaryVi: string;
}

export interface WebLiuyaoTamHopCuc {
  hasTamHop: boolean;
  primary: WebLiuyaoTamHopBureauMatch | null;
  bureaus: WebLiuyaoTamHopBureauMatch[];
}

export interface WebLiuyaoRoleLineSlot {
  lineNumber: number;
  branchVi: string;
  elementVi?: string;
  relativeVi?: string;
  seasonStrength: string;
  stateVi: 'Động' | 'Ám Động' | 'Tĩnh' | 'Phục Thần';
  isMoving: boolean;
  isAmDong: boolean;
  isHidden?: boolean;
  transformedBranchVi?: string | null;
  hoaTienThoai?: 'HOA_TIEN' | 'HOA_THOAI' | null;
  hoiDau?: 'HOI_DAU_SINH' | 'HOI_DAU_KHAC' | null;
  tuanKhongKind?: string;
  nguyetPhaStatus?: string;
}

export interface WebLiuyaoRoleDynamics {
  role: 'DUNG_THAN' | 'NGUYEN_THAN' | 'KY_THAN' | 'CUU_THAN';
  roleLabelVi: string;
  relativeVi: string;
  elementVi: string;
  source: 'HEXAGRAM_LINE' | 'PHUC_THAN' | 'NHAT_NGUYET' | 'ABSENT';
  lines: WebLiuyaoRoleLineSlot[];
  summaryVi: string;
}

export interface WebLiuyaoClassicalInteraction {
  code: string;
  labelVi: string;
  polarity: 'CAT' | 'HUNG' | 'TRUNG';
  detailVi: string;
}

export interface WebLiuyaoDungThanDynamics {
  dungThan: WebLiuyaoRoleDynamics;
  nguyenThan: WebLiuyaoRoleDynamics;
  kyThan: WebLiuyaoRoleDynamics;
  cuuThan: WebLiuyaoRoleDynamics;
  interactions: WebLiuyaoClassicalInteraction[];
  hoaTienLines: Array<{
    lineNumber: number;
    fromBranchVi: string;
    toBranchVi: string;
    relativeVi: string;
  }>;
  hoaThoaiLines: Array<{
    lineNumber: number;
    fromBranchVi: string;
    toBranchVi: string;
    relativeVi: string;
  }>;
  phucThanSummary: {
    total: number;
    huuDungCount: number;
    voDungCount: number;
    dungThanPhucStatus: 'HUU_DUNG' | 'VO_DUNG' | null;
    relationVi: string | null;
  };
  summaryVi: string;
}

export interface WebLiuyaoUngKyCue {
  mechanism: string;
  conditionLabelVi: string;
  triggerBranchesVi: string[];
  explanationVi: string;
  lineNumber: number | null;
}

export interface WebLiuyaoUngKy {
  cues: WebLiuyaoUngKyCue[];
  keyBranchesVi: string[];
  methodologyNoteVi: string;
}

export interface WebLiuyaoDungThanAnalysis {
  focusRelative: LiuyaoFocusRelative | null;
  effectiveTargetVi: LiuyaoFocusRelative;
  dungThanSource: 'HEXAGRAM_LINE' | 'PHUC_THAN' | 'NHAT_NGUYET' | string;
  primaryDungThanLine: number | null;
  dungThanLineNumbers: number[];
  isLuongHien: boolean;
  dungThanElementVi: string;
  nguyenThanElementVi: string;
  kyThanElementVi: string;
  cuuThanElementVi: string;
  dungThanRelativeVi: string;
  nguyenThanRelativeVi: string;
  kyThanRelativeVi: string;
  cuuThanRelativeVi: string;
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
  seasonStrength?: string;
  monthStage4Vi?: string | null;
  dayStage4Vi?: string | null;
  tuanKhongKind?: string;
  nguyetPhaStatus?: string;
  isNhatXung?: boolean;
  isAmDong?: boolean;
  isNhatPha?: boolean;
  isDongTan?: boolean;
  transformationTags?: string[];
  transformedRelativeVi?: string;
  transformedBranchVi?: string;
  phucThanVi?: string | null;
  phucThanDetails?: WebLiuyaoPhucThanDetails | null;
}

export interface WebZhouyiLineClassic {
  lineNumber: number;
  lineTitleVi: string;
  haoTuZh: string;
  haoTuVi: string;
  tieuTuongZh?: string;
  polarity: 'CAT' | 'TRUNG' | 'HUNG';
  modernAdviceVi: string;
}

export interface WebZhouyiHexagramSummary {
  kingWenNumber: number;
  nameZh: string;
  nameVi: string;
  hanViet: string;
  polarity: 'CAT' | 'TRUNG' | 'HUNG';
  coreThemeVi: string;
  quaiTuZh: string;
  quaiTuVi: string;
  daiTuongZh: string;
  daiTuongVi: string;
  phanBoiChauRef?: string;
  phanBoiChauExcerptVi?: string;
  modernInterpretationVi: string;
  everydaySymbolsVi: string[];
  actionableAdviceVi: string;
}

export interface WebZhouyiClassicReading {
  primary: WebZhouyiHexagramSummary;
  transformed: WebZhouyiHexagramSummary | null;
  movingLineTexts: WebZhouyiLineClassic[];
  allLines: WebZhouyiLineClassic[];
  extraLine?: {
    lineTitleVi: string;
    haoTuZh: string;
    haoTuVi: string;
    modernAdviceVi: string;
  } | null;
  classicalSource: string;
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
  dungThan?: {
    relativeVi: string;
    elementVi: string;
    effectiveTargetVi: string;
    source: string;
    primaryLine: number | null;
    lineNumbers: number[];
    isLuongHien: boolean;
  };
  nguyenThan?: {
    relativeVi: string;
    elementVi: string;
  };
  kyThan?: {
    relativeVi: string;
    elementVi: string;
  };
  cuuThan?: {
    relativeVi: string;
    elementVi: string;
  };
  dungThanAnalysis?: WebLiuyaoDungThanAnalysis;
  hexagramDiagnostics?: {
    primaryStructuralMode: string;
    transformedStructuralMode: string | null;
    isPhanNgam: boolean;
    isPhucNgam: boolean;
    isDuHon: boolean;
    isQuyHon: boolean;
    summaryTags: string[];
  };
  tamHopCuc?: WebLiuyaoTamHopCuc;
  dungThanDynamics?: WebLiuyaoDungThanDynamics;
  ungKy?: WebLiuyaoUngKy;
  zhouyiClassic?: WebZhouyiClassicReading | null;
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
