import type { FiveElementVi, PillarPairViewModel } from './viewModels';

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

