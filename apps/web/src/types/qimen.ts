import type { CalendarMode } from './viewModels';

export type WebQimenIntent =
  | 'tong-quat'
  | 'tong-quan'
  | 'xuat-hanh'
  | 'cau-tai'
  | 'cong-danh'
  | 'dam-phan'
  | 'ky-ket'
  | 'thi-cu';

export type WebQimenPolarity = 'cat' | 'trung' | 'hung';
export type WebQimenGateRelationCode = 'hoa' | 'nghia' | 'tiet' | 'mon-buc' | 'che';
export type WebQimenTuanKhongEffect =
  | 'none'
  | 'cat-khong-bat-cat'
  | 'hung-khong-tac-cat'
  | 'trung-khong'
  | 'ma-xung-khong';

export interface WebQimenWasmPalace {
  palace: number;
  directionVi: string;
  trigramVi: string;
  elementVi: string;
  heavenStemIndex: number | null;
  heavenStemVi: string | null;
  earthStemIndex: number | null;
  earthStemVi: string | null;
  carriedHeavenStemIndex: number | null;
  carriedHeavenStemVi: string | null;
  carriedStarId: string | null;
  carriedStarVi: string | null;
  starId: string | null;
  starVi: string | null;
  starElementVi: string | null;
  gateId: string | null;
  gateVi: string | null;
  gateElementVi: string | null;
  deityId: string | null;
  deityVi: string | null;
  isTrucPhu: boolean;
  isTrucSu: boolean;
  isMaTinh: boolean;
  isTuanKhong: boolean;
}

export interface WebQimenWasmPillar {
  stemIndex: number;
  branchIndex: number;
  stemVi: string;
  branchVi: string;
  labelVi: string;
}

export interface WebQimenWasmChart {
  schemaVersion: string;
  digest: string;
  method: string;
  dunType: string;
  dunTypeVi: string;
  isYangDun: boolean;
  isoWallClock: string;
  juLabelVi: string;
  juNumber: number;
  solarTermIndex: number;
  solarTermVi: string;
  yuan: string;
  yuanIndex?: number;
  yuanVi: string;
  xunHead: {
    hiddenStemIndex: number;
    hiddenStemVi: string;
    palace: number;
    xunIndex: number;
    xunNameVi: string;
  };
  trucPhu: {
    originPalace: number;
    starId: string;
    starVi: string;
    targetPalace: number;
  };
  trucSu: {
    originPalace: number;
    gateId: string;
    gateVi: string;
    targetPalace: number;
  };
  maTinh: {
    branch: number;
    branchVi: string;
    palace: number;
  };
  tuanKhong: {
    branches: number[];
    branchesVi: string[];
    palaces: number[];
  };
  pillars: {
    year: WebQimenWasmPillar;
    month: WebQimenWasmPillar;
    day: WebQimenWasmPillar;
    hour: WebQimenWasmPillar;
  };
  palaces: WebQimenWasmPalace[];
}

export interface WebQimenKhacUngMatch {
  source: 'heaven' | 'carried';
  pair: string;
  heavenStem: string;
  earthStem: string;
  nameVi: string;
  polarity: WebQimenPolarity;
  scoreDelta: number;
  meaningVi: string;
}

export interface WebQimenKhacUngHighlight extends WebQimenKhacUngMatch {
  palace: number;
  directionVi: string;
  trigramVi: string;
}

export interface WebQimenGateRelation {
  code: WebQimenGateRelationCode;
  labelVi: string;
  polarity: WebQimenPolarity;
  gateElementVi: string;
  palaceElementVi: string;
  descriptionVi: string;
}

export interface WebQimenKichHinhItem {
  palace: number;
  directionVi: string;
  trigramVi: string;
  stemVi: string;
  source: 'heaven' | 'carried';
  xunVi: string;
  warningVi: string;
}

export interface WebQimenCuuDonItem {
  id: string;
  nameVi: string;
  palace: number;
  directionVi: string;
  trigramVi: string;
  source: 'heaven' | 'carried';
  basisVi: string;
  meaningVi: string;
  scoreDelta: number;
}

export interface WebQimenNhapMoItem {
  kind: 'tam-ky-nhap-mo' | 'thoi-can-nhap-mo';
  palace: number;
  directionVi: string;
  trigramVi: string;
  stemVi: string;
  source: 'heaven' | 'carried';
  tombBranchVi: string;
  warningVi: string;
}

export interface WebQimenNguBatNgoThoi {
  active: boolean;
  dayStemVi: string | null;
  hourStemVi: string | null;
  labelVi: string | null;
  warningVi: string | null;
}

export interface WebQimenCenterPalaceInfo {
  palace: 5;
  earthStemVi: string | null;
  attachedPalace: 2;
  carrierPalace: number | null;
  carrierDirectionVi: string | null;
  carrierTrigramVi: string | null;
  conventionVi: 'Ký Khôn 2';
  noteVi: string;
}

export interface WebQimenStructuralPatterns {
  isPhucNgam: boolean;
  isPhanNgam: boolean;
  phucNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
  phanNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
  isNguBatNgoThoi: boolean;
  nguBatNgoThoi: WebQimenNguBatNgoThoi;
  cuuDon: WebQimenCuuDonItem[];
  ngocNuThuMonPalace: number | null;
  isThoiCanNhapMo: boolean;
  thoiCanNhapMoPalace: number | null;
  nhapMoItems: WebQimenNhapMoItem[];
  labelsVi: string[];
  summaryVi: string;
}

export interface WebQimenPalaceAnalysis {
  palace: number;
  directionVi: string;
  trigramVi: string;
  elementVi: string;
  heavenStemVi: string | null;
  earthStemVi: string | null;
  carriedHeavenStemVi: string | null;
  carriedStarVi: string | null;
  isCenterCarrier: boolean;
  starVi: string | null;
  gateVi: string | null;
  gateElementVi: string | null;
  deityVi: string | null;
  gateRelation: WebQimenGateRelation | null;
  khacUng: WebQimenKhacUngMatch | null;
  carriedKhacUng: WebQimenKhacUngMatch | null;
  khacUngEntries: WebQimenKhacUngMatch[];
  lucNghiKichHinh: WebQimenKichHinhItem[];
  isLucNghiKichHinh: boolean;
  cuuDon: WebQimenCuuDonItem[];
  isNgocNuThuMon: boolean;
  isTamKyDacSu: boolean;
  nhapMo: WebQimenNhapMoItem[];
  isTamKyNhapMo: boolean;
  isThoiCanNhapMo: boolean;
  hasTamKy: boolean;
  tamKyStems: string[];
  isTuanKhong: boolean;
  isMaTinh: boolean;
  isMaXungKhong: boolean;
  tuanKhongEffect: WebQimenTuanKhongEffect;
  isTrucPhu: boolean;
  isTrucSu: boolean;
  score: number;
  polarity: WebQimenPolarity;
  tierVi: string;
  reasonsVi: string[];
}

export interface WebQimenDirectionRecommendation {
  palace: number;
  directionVi: string;
  trigramVi: string;
  score: number;
  polarity: WebQimenPolarity;
  tierVi: string;
  gateVi: string | null;
  starVi: string | null;
  deityVi: string | null;
  heavenStemVi: string | null;
  earthStemVi: string | null;
  carriedHeavenStemVi: string | null;
  gateRelation: WebQimenGateRelation | null;
  khacUngNamesVi: string[];
  cuuDonNamesVi: string[];
  isTuanKhong: boolean;
  isMaXungKhong: boolean;
  isLucNghiKichHinh: boolean;
  summaryVi: string;
}

export interface WebQimenClassicalAnalysis {
  intent: WebQimenIntent;
  intentLabelVi: string;
  centerPalaceConventionVi: 'Ký Khôn 2';
  centerPalace: WebQimenCenterPalaceInfo;
  palaces: WebQimenPalaceAnalysis[];
  bestDirections: WebQimenDirectionRecommendation[];
  avoidDirections: WebQimenDirectionRecommendation[];
  khacUngHighlights: WebQimenKhacUngHighlight[];
  lucNghiKichHinh: WebQimenKichHinhItem[];
  cuuDonHighlights: WebQimenCuuDonItem[];
  nhapMoHighlights: WebQimenNhapMoItem[];
  structuralPatterns: WebQimenStructuralPatterns;
  directionalAdviceVi: string;
}

export interface WebThienThoiWithQimenResponse {
  solarDate: string;
  lunarDate: string;
  canChiYear: string;
  canChiMonth: string;
  canChiDay: string;
  canChiHour: string;
  solarTerm: string;
  shichenLabel: string;
  yearCanChiVi: string;
  monthCanChiVi: string;
  dayCanChiVi: string;
  hourCanChiVi: string;
  solarTermVi: string;
  shichenBranch: number;
  shichenNameVi: string;
  intent: WebQimenIntent;
  qimen: WebQimenWasmChart;
  qimenAnalysis: WebQimenClassicalAnalysis;
}

export interface WebQimenChartRequest {
  date?: string;
  time?: string;
  location?: string;
  calendarMode?: CalendarMode;
  intent?: WebQimenIntent;
  timestampMs?: number;
}
