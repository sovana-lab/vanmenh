export type QimenIntent =
  | 'tong-quat'
  | 'tong-quan'
  | 'xuat-hanh'
  | 'cau-tai'
  | 'cong-danh'
  | 'dam-phan'
  | 'ky-ket'
  | 'thi-cu'
  | 'tinh-cam'
  | 'tim-do'
  | 'suc-khoe';

export type QimenFiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export type QimenChuKhachRelationCode =
  | 'thoi-sinh-nhat'
  | 'ty-hoa'
  | 'nhat-sinh-thoi'
  | 'nhat-khac-thoi'
  | 'thoi-khac-nhat';

export interface QimenChuKhachVerdict {
  dayStemVi: string;
  dayStemEffectiveVi: string;
  dayStemPalace: number;
  dayStemDirectionVi: string;
  dayStemTrigramVi: string;
  dayStemElementVi: string;
  hourStemVi: string;
  hourStemEffectiveVi: string;
  hourStemPalace: number;
  hourStemDirectionVi: string;
  hourStemTrigramVi: string;
  hourStemElementVi: string;
  relationCode: QimenChuKhachRelationCode;
  relationLabelVi: string;
  postureVi: string;
  summaryVi: string;
}

export interface QimenNatalContext {
  natalYearStemIndex?: number | undefined;
  natalDayStemIndex?: number | undefined;
  baziDungThanElement?: QimenFiveElementVi | undefined;
}

export interface QimenNatalLinkage {
  yearStemVi: string;
  yearStemEffectiveVi: string;
  yearStemPalace: number;
  yearStemDirectionVi: string;
  yearStemTrigramVi: string;
  yearStemElementVi: string;
  yearStemTierVi: string;
  yearStemScore: number;
  dayStemVi: string | null;
  dayStemPalace: number | null;
  relationToEventCode: QimenChuKhachRelationCode | null;
  relationToEventVi: string;
  relationToTopDirectionVi: string;
  baziDungThanElement: QimenFiveElementVi | null;
  dungThanAlignmentVi: string;
  summaryVi: string;
}

export interface QimenDayScheduleSlot {
  branchIndex: number;
  branchVi: string;
  timeRangeVi: string;
  sampleTime: string;
  juLabelVi: string;
  topDirectionVi: string;
  topPalace: number;
  topGateVi: string;
  topScore: number;
  tierVi: string;
  hasNguBatNgoThoi: boolean;
  isSelectedHour: boolean;
}

export type QimenPolarity = 'cat' | 'trung' | 'hung';
export type QimenGateRelationCode = 'hoa' | 'nghia' | 'tiet' | 'mon-buc' | 'che';
export type QimenTuanKhongEffect =
  | 'none'
  | 'cat-khong-bat-cat'
  | 'hung-khong-tac-cat'
  | 'trung-khong'
  | 'ma-xung-khong';

export type QimenCuuDonId =
  | 'thien-don'
  | 'dia-don'
  | 'nhan-don'
  | 'than-don'
  | 'quy-don'
  | 'phong-don'
  | 'van-don'
  | 'long-don'
  | 'ho-don';

export interface QimenWasmPalace {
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

export interface QimenWasmPillar {
  stemIndex: number;
  branchIndex: number;
  stemVi: string;
  branchVi: string;
  labelVi: string;
}

export interface QimenWasmChart {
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
  yuanIndex?: number | undefined;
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
    year: QimenWasmPillar;
    month: QimenWasmPillar;
    day: QimenWasmPillar;
    hour: QimenWasmPillar;
  };
  palaces: QimenWasmPalace[];
}

export interface QimenKhacUngMatch {
  source: 'heaven' | 'carried';
  pair: string;
  heavenStem: string;
  earthStem: string;
  nameVi: string;
  polarity: QimenPolarity;
  scoreDelta: number;
  meaningVi: string;
}

export interface QimenKhacUngHighlight extends QimenKhacUngMatch {
  palace: number;
  directionVi: string;
  trigramVi: string;
}

export interface QimenGateRelation {
  code: QimenGateRelationCode;
  labelVi: string;
  polarity: QimenPolarity;
  gateElementVi: string;
  palaceElementVi: string;
  descriptionVi: string;
}

export interface QimenKichHinhItem {
  palace: number;
  directionVi: string;
  trigramVi: string;
  stemVi: string;
  source: 'heaven' | 'carried';
  xunVi: string;
  warningVi: string;
}

export interface QimenCuuDonItem {
  id: QimenCuuDonId;
  nameVi: string;
  palace: number;
  directionVi: string;
  trigramVi: string;
  source: 'heaven' | 'carried';
  basisVi: string;
  meaningVi: string;
  scoreDelta: number;
}

export interface QimenNhapMoItem {
  kind: 'tam-ky-nhap-mo' | 'thoi-can-nhap-mo';
  palace: number;
  directionVi: string;
  trigramVi: string;
  stemVi: string;
  source: 'heaven' | 'carried';
  tombBranchVi: string;
  warningVi: string;
}

export interface QimenNguBatNgoThoi {
  active: boolean;
  dayStemVi: string | null;
  hourStemVi: string | null;
  labelVi: string | null;
  warningVi: string | null;
}

export interface QimenTamKyDacSuItem {
  palace: number;
  directionVi: string;
  trigramVi: string;
  stemVi: string;
  earthStemVi: string | null;
  source: 'heaven' | 'carried';
  isChinhCach: boolean;
  descriptionVi: string;
}

export interface QimenCenterPalaceInfo {
  palace: 5;
  earthStemVi: string | null;
  attachedPalace: 2;
  carrierPalace: number | null;
  carrierDirectionVi: string | null;
  carrierTrigramVi: string | null;
  conventionVi: 'Ký Khôn 2';
  noteVi: string;
}

export interface QimenStructuralPatterns {
  isPhucNgam: boolean;
  isPhanNgam: boolean;
  phucNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
  phanNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
  isNguBatNgoThoi: boolean;
  nguBatNgoThoi: QimenNguBatNgoThoi;
  cuuDon: QimenCuuDonItem[];
  ngocNuThuMonPalace: number | null;
  tamKyDacSu: QimenTamKyDacSuItem[];
  isThoiCanNhapMo: boolean;
  thoiCanNhapMoPalace: number | null;
  nhapMoItems: QimenNhapMoItem[];
  labelsVi: string[];
  summaryVi: string;
}

export interface QimenPalaceAnalysis {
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
  gateRelation: QimenGateRelation | null;
  khacUng: QimenKhacUngMatch | null;
  carriedKhacUng: QimenKhacUngMatch | null;
  khacUngEntries: QimenKhacUngMatch[];
  lucNghiKichHinh: QimenKichHinhItem[];
  isLucNghiKichHinh: boolean;
  cuuDon: QimenCuuDonItem[];
  isNgocNuThuMon: boolean;
  isTamKyDacSu: boolean;
  nhapMo: QimenNhapMoItem[];
  isTamKyNhapMo: boolean;
  isThoiCanNhapMo: boolean;
  hasTamKy: boolean;
  tamKyStems: string[];
  isTuanKhong: boolean;
  isMaTinh: boolean;
  isMaXungKhong: boolean;
  tuanKhongEffect: QimenTuanKhongEffect;
  isTrucPhu: boolean;
  isTrucSu: boolean;
  score: number;
  polarity: QimenPolarity;
  tierVi: string;
  reasonsVi: string[];
}

export interface QimenDirectionRecommendation {
  palace: number;
  directionVi: string;
  trigramVi: string;
  score: number;
  polarity: QimenPolarity;
  tierVi: string;
  gateVi: string | null;
  starVi: string | null;
  deityVi: string | null;
  heavenStemVi: string | null;
  earthStemVi: string | null;
  carriedHeavenStemVi: string | null;
  gateRelation: QimenGateRelation | null;
  khacUngNamesVi: string[];
  cuuDonNamesVi: string[];
  isTuanKhong: boolean;
  isMaXungKhong: boolean;
  isLucNghiKichHinh: boolean;
  summaryVi: string;
}

export interface QimenClassicalAnalysis {
  intent: QimenIntent;
  intentLabelVi: string;
  centerPalaceConventionVi: 'Ký Khôn 2';
  centerPalace: QimenCenterPalaceInfo;
  palaces: QimenPalaceAnalysis[];
  bestDirections: QimenDirectionRecommendation[];
  avoidDirections: QimenDirectionRecommendation[];
  khacUngHighlights: QimenKhacUngHighlight[];
  lucNghiKichHinh: QimenKichHinhItem[];
  cuuDonHighlights: QimenCuuDonItem[];
  nhapMoHighlights: QimenNhapMoItem[];
  structuralPatterns: QimenStructuralPatterns;
  chuKhachVerdict: QimenChuKhachVerdict | null;
  natalLinkage: QimenNatalLinkage | null;
  directionalAdviceVi: string;
}

export interface KhacUngSpec {
  nameVi: string;
  polarity: QimenPolarity;
  scoreDelta: number;
  meaningVi: string;
}

export const QIMEN_ACTIVE_STEMS = [
  'Ất',
  'Bính',
  'Đinh',
  'Mậu',
  'Kỷ',
  'Canh',
  'Tân',
  'Nhâm',
  'Quý',
] as const;

export const QIMEN_HEAVENLY_STEMS_VI = [
  'Giáp',
  'Ất',
  'Bính',
  'Đinh',
  'Mậu',
  'Kỷ',
  'Canh',
  'Tân',
  'Nhâm',
  'Quý',
] as const;

export const VALID_QIMEN_ELEMENTS: ReadonlySet<QimenFiveElementVi> = new Set([
  'Kim',
  'Mộc',
  'Thủy',
  'Hỏa',
  'Thổ',
]);

export const VALID_QIMEN_INTENTS: ReadonlySet<QimenIntent> = new Set([
  'tong-quat',
  'tong-quan',
  'xuat-hanh',
  'cau-tai',
  'cong-danh',
  'dam-phan',
  'ky-ket',
  'thi-cu',
  'tinh-cam',
  'tim-do',
  'suc-khoe',
]);

export const QIMEN_INTENT_LABELS_VI: Readonly<Record<QimenIntent, string>> = {
  'tong-quat': 'Tổng quát',
  'tong-quan': 'Tổng quan',
  'xuat-hanh': 'Xuất hành · Di chuyển',
  'cau-tai': 'Cầu tài · Giao dịch',
  'cong-danh': 'Công danh · Thi cử · Yết kiến',
  'dam-phan': 'Đàm phán · Thương lượng',
  'ky-ket': 'Ký kết · Hợp đồng',
  'thi-cu': 'Thi cử · Học hành · Công danh',
  'tinh-cam': 'Tình cảm · Giao tế',
  'tim-do': 'Tìm đồ · Mất mát',
  'suc-khoe': 'Nhịp sinh hoạt · Chăm sóc',
};

const TAM_KY_STEMS = new Set(['Ất', 'Bính', 'Đinh']);
const AUSPICIOUS_GATE_IDS = new Set(['khai-mon', 'huu-mon', 'sinh-mon']);
const INAUSPICIOUS_GATE_IDS = new Set(['tu-mon', 'kinh-mon', 'thuong-mon']);

const ELEMENT_GENERATES: Readonly<Record<string, string>> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_CONTROLS: Readonly<Record<string, string>> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

const OPPOSITE_PALACE: Readonly<Record<number, number>> = {
  1: 9,
  9: 1,
  2: 8,
  8: 2,
  3: 7,
  7: 3,
  4: 6,
  6: 4,
};

const HOME_GATE_BY_PALACE: Readonly<Record<number, string>> = {
  1: 'huu-mon',
  2: 'tu-mon',
  3: 'thuong-mon',
  4: 'do-mon',
  6: 'khai-mon',
  7: 'kinh-mon',
  8: 'sinh-mon',
  9: 'canh-mon',
};

/**
 * Ngũ Bất Ngộ Thời (五不遇時): Thời Can khắc Nhật Can cùng âm dương (Thất Sát Thời).
 * Day stem -> overcoming Hour stem of same polarity.
 */
export const NGU_BAT_NGO_THOI_MAP: Readonly<Record<string, string>> = {
  Giáp: 'Canh',
  Ất: 'Tân',
  Bính: 'Nhâm',
  Đinh: 'Quý',
  Mậu: 'Giáp',
  Kỷ: 'Ất',
  Canh: 'Bính',
  Tân: 'Đinh',
  Nhâm: 'Mậu',
  Quý: 'Kỷ',
};

/**
 * Classical stem tomb (Mộ khố) mapping per Kỳ Môn Độn Giáp Thông Thư / Thống Tông.
 * Ất: Càn 6 (Tuất) & Khôn 2 (Mùi khố); Bính/Mậu: Càn 6 (Tuất);
 * Đinh/Kỷ/Canh: Cấn 8 (Sửu); Tân/Nhâm: Tốn 4 (Thìn); Quý: Khôn 2 (Mùi).
 */
export const STEM_TOMB_PALACES: Readonly<
  Record<string, ReadonlyArray<{ palace: number; branchVi: string }>>
> = {
  Ất: [
    { palace: 6, branchVi: 'Tuất (Càn 6)' },
    { palace: 2, branchVi: 'Mùi (Khôn 2)' },
  ],
  Bính: [{ palace: 6, branchVi: 'Tuất (Càn 6)' }],
  Mậu: [{ palace: 6, branchVi: 'Tuất (Càn 6)' }],
  Đinh: [{ palace: 8, branchVi: 'Sửu (Cấn 8)' }],
  Kỷ: [{ palace: 8, branchVi: 'Sửu (Cấn 8)' }],
  Canh: [{ palace: 8, branchVi: 'Sửu (Cấn 8)' }],
  Tân: [{ palace: 4, branchVi: 'Thìn (Tốn 4)' }],
  Nhâm: [{ palace: 4, branchVi: 'Thìn (Tốn 4)' }],
  Quý: [{ palace: 2, branchVi: 'Mùi (Khôn 2)' }],
};

/**
 * Classical Tam Kỳ Đắc Sử Chính Cách earth-stem Lục Giáp pairing:
 * Ất -> Giáp Tuất Kỷ / Giáp Ngọ Tân; Bính -> Giáp Tý Mậu / Giáp Thân Canh;
 * Đinh -> Giáp Thìn Nhâm / Giáp Dần Quý.
 */
const TAM_KY_DAC_SU_EARTH_MATCH: Readonly<Record<string, ReadonlySet<string>>> = {
  Ất: new Set(['Kỷ', 'Tân']),
  Bính: new Set(['Mậu', 'Canh']),
  Đinh: new Set(['Nhâm', 'Quý']),
};

/**
 * Complete 81/81 Thập Can Khắc Ứng table (9 Heaven stems × 9 Earth stems)
 * grounded in Kỳ Môn Độn Giáp Thống Tông / Thông Thư.
 */
export const KHAC_UNG_TABLE: Readonly<Record<string, KhacUngSpec>> = {
  // 1. Ất (Thiên Bàn) × 9 Địa Bàn
  'Ất+Ất': {
    nameVi: 'Nhật Kỳ Phục Ngâm',
    polarity: 'trung',
    scoreDelta: -3,
    meaningVi:
      'Tĩnh trệ: Nhật Kỳ phục vị, việc tiến chậm và dễ vướng tiểu tiết — chỉ hợp an phận thủ thường, tránh vội vã yết kiến hay khởi công lớn.',
  },
  'Ất+Bính': {
    nameVi: 'Kỳ Nghi Thuận Toại',
    polarity: 'cat',
    scoreDelta: 11,
    meaningVi:
      'Cát cách: Nhật Kỳ hội Nguyệt Kỳ, lợi thăng tiến công danh và giao dịch thuận hòa (riêng việc tình cảm cần giữ chừng mực).',
  },
  'Ất+Đinh': {
    nameVi: 'Kỳ Nghi Tương Tá',
    polarity: 'cat',
    scoreDelta: 10,
    meaningVi:
      'Cát cách: văn thư học hành và cộng tác đôi bên đều suôn sẻ, quý nhân nâng đỡ, bách sự khả vi.',
  },
  'Ất+Mậu': {
    nameVi: 'Lợi Âm Hại Dương',
    polarity: 'trung',
    scoreDelta: -2,
    meaningVi:
      'Bình hòa thiên bất lợi: lợi cho việc kín đáo, nội bộ hoặc hậu cần; gặp hung môn dễ hao tài nếu phô trương.',
  },
  'Ất+Kỷ': {
    nameVi: 'Nhật Kỳ Nhập Vụ',
    polarity: 'trung',
    scoreDelta: -4,
    meaningVi:
      'Bị thổ ám muội: Nhật Kỳ gặp Kỷ Thổ như đi trong sương mù, dễ thiếu minh bạch hoặc chậm thấy kết quả; chỉ chuyển cát khi hội Khai Môn (Địa Độn).',
  },
  'Ất+Canh': {
    nameVi: 'Nhật Kỳ Bị Hình',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: Ất Canh tương hợp mà bị hình khắc, dễ tranh chấp tài sản, bất hòa gia đạo hoặc vướng điều khoản bất lợi.',
  },
  'Ất+Tân': {
    nameVi: 'Thanh Long Đào Tẩu',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi:
      'Hung cách: Tân Kim xung khắc Ất Mộc, dễ thất thoát tài vật, đối tác rút lui hoặc gia đạo bất an.',
  },
  'Ất+Nhâm': {
    nameVi: 'Nhật Kỳ Nhập Địa',
    polarity: 'hung',
    scoreDelta: -7,
    meaningVi:
      'Bất lợi: tôn ti đảo lộn, dễ phát sinh thị phi quan tư hoặc thông tin nhiễu làm lệch kế hoạch.',
  },
  'Ất+Quý': {
    nameVi: 'Hoa Cái Phùng Tinh',
    polarity: 'trung',
    scoreDelta: 0,
    meaningVi:
      'Bình hòa: hợp ẩn tàng, nghiên cứu và thu liễm tránh phô trương; việc kín đáo dễ vượt qua trở ngại.',
  },

  // 2. Bính (Thiên Bàn) × 9 Địa Bàn
  'Bính+Ất': {
    nameVi: 'Nhật Nguyệt Tịnh Hành',
    polarity: 'cat',
    scoreDelta: 11,
    meaningVi:
      'Cát cách: công tư lưỡng lợi, quang minh chính đại, hợp ký kết, hợp tác và mở rộng việc chung.',
  },
  'Bính+Bính': {
    nameVi: 'Nguyệt Kỳ Bột Sư',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: hai Hỏa xung bội, văn thư dễ sai sót hoặc gặp cản phá bất ngờ do nóng vội.',
  },
  'Bính+Đinh': {
    nameVi: 'Tinh Kỳ Chu Tước',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi:
      'Cát cách: quang minh rạng rỡ, quý nhân văn thư cát lợi, hợp truyền thông, giấy tờ và danh tiếng.',
  },
  'Bính+Mậu': {
    nameVi: 'Phi Điểu Điệt Huyệt',
    polarity: 'cat',
    scoreDelta: 12,
    meaningVi:
      'Đại cát: chim bay về tổ, công việc thuận thành tự nhiên không tốn sức, lợi cầu tài và cầu danh.',
  },
  'Bính+Kỷ': {
    nameVi: 'Hỏa Bột Nhập Hình',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: tù nhân hình trượng, văn thư dễ vướng rắc rối pháp lý hoặc thị phi; cần cát môn hóa giải.',
  },
  'Bính+Canh': {
    nameVi: 'Huỳnh Nhập Thái Bạch',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: môn hộ phá bại, tuy kẻ quấy nhiễu dễ rút lui nhưng vẫn hao tổn, nên tránh va chạm thị phi.',
  },
  'Bính+Tân': {
    nameVi: 'Mưu Sự Tựu Thành',
    polarity: 'cat',
    scoreDelta: 6,
    meaningVi:
      'Tiểu cát: Bính Tân hóa hợp, mưu sự dần thành, bệnh gặp thầy thuốc, hợp kiên trì từng bước.',
  },
  'Bính+Nhâm': {
    nameVi: 'Hỏa Nhập Thiên La',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: thủy hỏa tương khắc, làm khách bất lợi, dễ vướng thị phi liên miên và cản trở.',
  },
  'Bính+Quý': {
    nameVi: 'Hoa Cái Bột',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: âm dương xung khắc, dễ gặp thị phi và rối rắm bất ngờ từ phía tiểu nhân hoặc yếu tố ngầm.',
  },

  // 3. Đinh (Thiên Bàn) × 9 Địa Bàn
  'Đinh+Ất': {
    nameVi: 'Ngọc Nữ Kỳ Sinh',
    polarity: 'cat',
    scoreDelta: 10,
    meaningVi:
      'Cát cách: Tinh Kỳ đắc Nhật Kỳ phụ trợ (Ngọc Nữ Kỳ Sinh), lợi cầu danh, nhân duyên, mưu lược khéo léo và cầu tài.',
  },
  'Đinh+Bính': {
    nameVi: 'Tinh Tùy Nguyệt Chuyển',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi:
      'Cát cách: quý nhân văn thư thuận chiều, hợp trình bày ý tưởng, thăng tiến và thi cử.',
  },
  'Đinh+Đinh': {
    nameVi: 'Kỳ Nhập Thái Âm',
    polarity: 'cat',
    scoreDelta: 7,
    meaningVi:
      'Cát cách: văn thư tức khắc ứng nghiệm, hỷ sự và giấy tờ đều hanh thông toại nguyện.',
  },
  'Đinh+Mậu': {
    nameVi: 'Thanh Long Chuyển Quang',
    polarity: 'cat',
    scoreDelta: 9,
    meaningVi:
      'Cát cách: chuyển biến theo hướng sáng sủa, quan nhân thăng tiến, thường nhân khởi sắc công danh.',
  },
  'Đinh+Kỷ': {
    nameVi: 'Hỏa Nhập Câu Trần',
    polarity: 'hung',
    scoreDelta: -8,
    meaningVi:
      'Hung cách: dễ vướng rắc rối tình cảm, thị phi hoặc tranh cãi kéo dài vì chuyện tư tình.',
  },
  'Đinh+Canh': {
    nameVi: 'Niên Nguyệt Nhật Thời Cách',
    polarity: 'trung',
    scoreDelta: -3,
    meaningVi:
      'Bình hòa thiên trở ngại: văn thư bị ngăn trở tạm thời, nhưng người đi xa có tin tức quay về.',
  },
  'Đinh+Tân': {
    nameVi: 'Chu Tước Nhập Ngục',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: giấy tờ hoặc lời nói dễ bị kìm kẹp, quan chức dễ mất vị — cần kiểm tra kỹ điều khoản.',
  },
  'Đinh+Nhâm': {
    nameVi: 'Ngũ Thần Hỗ Hợp',
    polarity: 'cat',
    scoreDelta: 6,
    meaningVi:
      'Tiểu cát: Đinh Nhâm hóa hợp, quý nhân ban ân trạch, tranh chấp và kiện tụng dễ được hòa giải.',
  },
  'Đinh+Quý': {
    nameVi: 'Chu Tước Đầu Giang',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: giấy tờ, tin tức dễ thất lạc hoặc chìm nghỉm, đề phòng khẩu thiệt và kiện tụng.',
  },

  // 4. Mậu (Thiên Bàn) × 9 Địa Bàn
  'Mậu+Ất': {
    nameVi: 'Thanh Long Hòa Hội',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi:
      'Cát cách: Mộc Thổ giao hòa, môn hộ bình an, xuất hành cầu lộc và giao tiếp đều êm ả.',
  },
  'Mậu+Bính': {
    nameVi: 'Thanh Long Phản Thủ',
    polarity: 'cat',
    scoreDelta: 12,
    meaningVi:
      'Đại cát: quý nhân tương trợ, mưu sự hanh thông, tiến thoái đều có đường sáng (trừ khi gặp Kích Hình hoặc Nhập Mộ).',
  },
  'Mậu+Đinh': {
    nameVi: 'Thanh Long Diệu Minh',
    polarity: 'cat',
    scoreDelta: 9,
    meaningVi:
      'Cát cách: Hỏa chiếu Giáp Tý, lợi yết kiến quý nhân, văn thư, công danh và thăng tiến.',
  },
  'Mậu+Mậu': {
    nameVi: 'Thanh Long Phục Ngâm',
    polarity: 'trung',
    scoreDelta: -4,
    meaningVi:
      'Tĩnh trệ: bách sự bất động, tài chính hoặc kế hoạch bị đóng khung — nên giữ hiện trạng chờ thời.',
  },
  'Mậu+Kỷ': {
    nameVi: 'Quý Nhân Nhập Ngục',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: công tư đều bất lợi, vốn liếng bị kìm hãm hoặc vướng thủ tục khó tháo gỡ.',
  },
  'Mậu+Canh': {
    nameVi: 'Trực Phù Phi Cung',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi:
      'Hung cách: chủ khách bất hòa, việc tốt hóa xấu, dễ hao tài hoặc thay đổi đột ngột chỗ ở và công việc.',
  },
  'Mậu+Tân': {
    nameVi: 'Thanh Long Chiết Túc',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: dễ gãy gánh giữa đường, hao tài tổn lực hoặc thương tổn chân tay nếu hấp tấp cầu lợi.',
  },
  'Mậu+Nhâm': {
    nameVi: 'Thanh Long Nhập Thiên Lao',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: phàm âm dương việc gì cũng khó thuận, dễ bị ràng buộc hoặc đình trệ dài ngày.',
  },
  'Mậu+Quý': {
    nameVi: 'Thanh Long Hoa Cái',
    polarity: 'trung',
    scoreDelta: 3,
    meaningVi:
      'Bình hòa thiên cát: Mậu Quý hóa hợp, gặp cát môn thì chiêu phúc tăng tài, gặp hung môn thì đa sự.',
  },

  // 5. Kỷ (Thiên Bàn) × 9 Địa Bàn
  'Kỷ+Ất': {
    nameVi: 'Mộ Thần Bất Minh',
    polarity: 'hung',
    scoreDelta: -7,
    meaningVi:
      'Bất lợi: địa hộ phùng tinh, phương hướng thiếu rõ ràng — nên ẩn độn tĩnh thủ, tránh ra mặt mạo hiểm.',
  },
  'Kỷ+Bính': {
    nameVi: 'Hỏa Bột Địa Hộ',
    polarity: 'hung',
    scoreDelta: -8,
    meaningVi:
      'Hung cách: dương nhân dễ vướng oan khiên thị phi, âm nhân dễ gặp tranh chấp tình cảm.',
  },
  'Kỷ+Đinh': {
    nameVi: 'Chu Tước Nhập Mộ',
    polarity: 'trung',
    scoreDelta: 2,
    meaningVi:
      'Bình hòa: văn thư từ tụng trước khúc sau thẳng, tuy ban đầu vướng mắc nhưng kiên nhẫn sẽ sáng tỏ.',
  },
  'Kỷ+Mậu': {
    nameVi: 'Khuyển Ngộ Thanh Long',
    polarity: 'cat',
    scoreDelta: 5,
    meaningVi:
      'Tiểu cát: gặp cát môn mưu vọng toại tâm, hợp việc thực tế; gặp hung môn lao tâm vô ích.',
  },
  'Kỷ+Kỷ': {
    nameVi: 'Địa Hộ Phùng Quỷ',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: bệnh tật khó lành, kế hoạch đình trệ mù mờ, mưu sự bất toại không nên tiến hành.',
  },
  'Kỷ+Canh': {
    nameVi: 'Hình Cách Phản Danh',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi:
      'Hung cách: kiện tụng dễ phá tán, tiến trước bất lợi — nên thận trọng chứng từ và lời hứa.',
  },
  'Kỷ+Tân': {
    nameVi: 'Du Hồn Nhập Mộ',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: tinh thần bất an, dễ gặp nhầm lẫn, chuyện quái dị hoặc rắc rối ngầm khó đoán.',
  },
  'Kỷ+Nhâm': {
    nameVi: 'Địa Võng Cao Trương',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: thế cục tù túng như vướng lưới, dễ gặp tiểu nhân cản trở hoặc tranh tụng bất lợi.',
  },
  'Kỷ+Quý': {
    nameVi: 'Địa Hình Huyền Vũ',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: bệnh tật dễ kéo dài, đề phòng bị lừa dối, thất thoát hoặc kiện tụng giằng co.',
  },

  // 6. Canh (Thiên Bàn) × 9 Địa Bàn
  'Canh+Ất': {
    nameVi: 'Thái Bạch Bồng Tinh',
    polarity: 'trung',
    scoreDelta: -2,
    meaningVi:
      'Bình hòa thiên bất lợi: Canh Ất tương hợp nhưng Kim khắc Mộc, thoái cát tiến hung, nên giữ thế thủ.',
  },
  'Canh+Bính': {
    nameVi: 'Thái Bạch Nhập Huỳnh',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: chiêm giặc tất tới, dễ phát sinh tranh chấp, áp lực từ bên ngoài hoặc hao tổn bất ngờ.',
  },
  'Canh+Đinh': {
    nameVi: 'Đình Đình Chi Cách',
    polarity: 'hung',
    scoreDelta: -8,
    meaningVi:
      'Hung cách: dễ phát sinh kiện tụng hoặc bất hòa vì chuyện tư tình; gặp cát môn mới tự cứu.',
  },
  'Canh+Mậu': {
    nameVi: 'Thiên Ất Phục Cung',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi:
      'Hung cách: Canh Kim khắc Giáp Tý Mậu, chủ bách sự khó thành, dễ phải thay đổi phương hướng.',
  },
  'Canh+Kỷ': {
    nameVi: 'Hình Cách',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: dễ vướng tranh tụng, điều khoản hợp đồng bất lợi hoặc thủ tục pháp lý căng thẳng.',
  },
  'Canh+Canh': {
    nameVi: 'Chiến Cách',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: Thái Bạch đồng cung (hai Kim tương chiến), dễ xung đột quan điểm và đối đầu trực diện.',
  },
  'Canh+Tân': {
    nameVi: 'Bạch Hổ Can Cách',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi:
      'Hung cách: xuất hành dễ gặp trở ngại bất ngờ, rủi ro xe cộ gãy trục hoặc va chạm.',
  },
  'Canh+Nhâm': {
    nameVi: 'Tiểu Cách',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi:
      'Hung cách: đi xa lạc đường, tin tức chậm trễ, đường xa nhiều trở ngại, mưu sự khó liền mạch.',
  },
  'Canh+Quý': {
    nameVi: 'Đại Cách',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi:
      'Đại hung cách: hành nhân khó tới, quan tư đình trệ, kế hoạch dễ đứt gánh hoặc bị ngăn trở lớn.',
  },

  // 7. Tân (Thiên Bàn) × 9 Địa Bàn
  'Tân+Ất': {
    nameVi: 'Bạch Hổ Xương Cuồng',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: nội bộ hoặc gia đạo dễ bất an, đi xa đa tai, nóng nảy dẫn tới hao tán tài vật.',
  },
  'Tân+Bính': {
    nameVi: 'Can Hợp Bột Sư',
    polarity: 'trung',
    scoreDelta: -3,
    meaningVi:
      'Bình hòa thiên trở ngại: Bính Tân hóa hợp nhưng dễ vì tài chính, tiền bạc mà nảy sinh tranh chấp.',
  },
  'Tân+Đinh': {
    nameVi: 'Ngục Thần Đắc Kỳ',
    polarity: 'cat',
    scoreDelta: 6,
    meaningVi:
      'Tiểu cát: kinh thương bội lợi, việc bế tắc được tháo gỡ, lợi giải quyết tồn đọng.',
  },
  'Tân+Mậu': {
    nameVi: 'Khốn Long Bị Thương',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi:
      'Hung cách: dễ tổn tài hoặc vướng kiện cáo vì nóng vội đầu tư, nên an phận thủ thường.',
  },
  'Tân+Kỷ': {
    nameVi: 'Nhập Ngục Tự Hình',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: tự gây áp lực hoặc vướng bẫy sai sót chủ quan, cấp dưới khó bảo.',
  },
  'Tân+Canh': {
    nameVi: 'Bạch Hổ Xuất Lực',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi:
      'Hung cách: đao thương tương tiếp, chủ khách tương tàn — thoái nhượng mới giữ được bình an.',
  },
  'Tân+Tân': {
    nameVi: 'Phục Ngâm Thiên Đình',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: công việc tự phế, cố chấp tiến hành dễ tự chuốc sai lầm và bất lợi.',
  },
  'Tân+Nhâm': {
    nameVi: 'Hung Xà Nhập Ngục',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: tranh chấp kéo dài bất phân thắng bại; trước động sau tĩnh mới giảm tổn hại.',
  },
  'Tân+Quý': {
    nameVi: 'Thiên Lao Hoa Cái',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: nhật nguyệt thất minh, dễ bị che mắt nhầm lẫn, trăm việc khó thông suốt.',
  },

  // 8. Nhâm (Thiên Bàn) × 9 Địa Bàn
  'Nhâm+Ất': {
    nameVi: 'Tiểu Xà Đắc Thế',
    polarity: 'cat',
    scoreDelta: 6,
    meaningVi:
      'Tiểu cát: nữ nhân nhu thuận, nam tử thông đạt, mưu sự linh hoạt có người nâng đỡ êm đẹp.',
  },
  'Nhâm+Bính': {
    nameVi: 'Thủy Xà Nhập Hỏa',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: thủy hỏa tương xung, dễ gặp rắc rối pháp lý, tai họa hoặc tranh cãi kéo dài.',
  },
  'Nhâm+Đinh': {
    nameVi: 'Can Hợp Xà Hình',
    polarity: 'trung',
    scoreDelta: -2,
    meaningVi:
      'Bình hòa: văn thư có chỗ vướng mắc nhưng Đinh Nhâm tương hợp, giữ chừng mực sẽ dần ổn.',
  },
  'Nhâm+Mậu': {
    nameVi: 'Tiểu Xà Hóa Long',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi:
      'Cát cách: nam nhân phát đạt, chuyển mình bứt phá mạnh mẽ, lợi đổi mới và thăng tiến.',
  },
  'Nhâm+Kỷ': {
    nameVi: 'Phản Ngâm Xà Hình',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi:
      'Hung cách: sự việc dễ đảo lộn, nội tâm nghi hoặc, khó giữ ổn định — tránh khinh suất.',
  },
  'Nhâm+Canh': {
    nameVi: 'Thái Bạch Cầm Xà',
    polarity: 'trung',
    scoreDelta: -4,
    meaningVi:
      'Bình hòa thiên bất lợi: phân rõ phải trái nhưng tiến trình căng thẳng, áp lực đè nặng.',
  },
  'Nhâm+Tân': {
    nameVi: 'Đằng Xà Tương Triền',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: dù gặp cát môn cũng bất an, dễ vướng mưu kế vòng vo, rối rắm kéo dài.',
  },
  'Nhâm+Nhâm': {
    nameVi: 'Xà Nhập Địa La',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: ngoại nhân triền nhiễu, nội sự bất an, kế hoạch vướng mắc khó thoát.',
  },
  'Nhâm+Quý': {
    nameVi: 'Ấu Nữ Gian Dâm',
    polarity: 'hung',
    scoreDelta: -8,
    meaningVi:
      'Hung cách: gia đạo dễ bất hòa, gặp hung môn sinh tai tiếng hoặc tổn hại uy tín.',
  },

  // 9. Quý (Thiên Bàn) × 9 Địa Bàn
  'Quý+Ất': {
    nameVi: 'Hoa Cái Phùng Tinh',
    polarity: 'cat',
    scoreDelta: 5,
    meaningVi:
      'Tiểu cát: quý nhân lộc vị, thường nhân bình an, hợp học thuật, nghiên cứu và hoạch định.',
  },
  'Quý+Bính': {
    nameVi: 'Hoa Cái Bột Sư',
    polarity: 'hung',
    scoreDelta: -8,
    meaningVi:
      'Hung cách: quý tiện bất lợi, dễ phát sinh bất mãn nội bộ — chỉ cát môn mới hóa giải.',
  },
  'Quý+Đinh': {
    nameVi: 'Đằng Xà Yêu Kiều',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: văn thư rối rắm, dễ gặp thị phi khẩu thiệt và bất an trong lòng.',
  },
  'Quý+Mậu': {
    nameVi: 'Thiên Ất Hội Hợp',
    polarity: 'cat',
    scoreDelta: 7,
    meaningVi:
      'Tiểu cát: Mậu Quý hóa hợp, tài hỷ hôn nhân thuận hòa, hợp liên kết tài chính và thương lượng ôn hòa.',
  },
  'Quý+Kỷ': {
    nameVi: 'Hoa Cái Địa Hộ',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: nam nữ chiêm đều bị ngăn trở, phương hướng bế tắc — chỉ nên ẩn tránh tĩnh dưỡng.',
  },
  'Quý+Canh': {
    nameVi: 'Thái Bạch Nhập Võng',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: lao lực bế tắc, bạo lực tranh đấu, dễ vướng rắc rối tự chuốc khó gỡ.',
  },
  'Quý+Tân': {
    nameVi: 'Võng Cái Thiên Lao',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi:
      'Hung cách: chiêm bệnh hoặc kiện tụng đều bất lợi, tình thế bị bao vây khó xoay trở.',
  },
  'Quý+Nhâm': {
    nameVi: 'Phục Kiến Đằng Xà',
    polarity: 'hung',
    scoreDelta: -9,
    meaningVi:
      'Hung cách: hợp tác hoặc hôn nhân dễ lặp lại rắc rối cũ, kéo dài thiếu dứt khoát.',
  },
  'Quý+Quý': {
    nameVi: 'Thiên Võng Tứ Trương',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi:
      'Hung cách: hành nhân thất bạn, bốn bề vướng lưới — nên án binh bất động, tránh xuất hành.',
  },
};

const KICH_HINH_RULES: Readonly<
  Record<string, { palace: number; xunVi: string; warningVi: string }>
> = {
  Mậu: {
    palace: 3,
    xunVi: 'Giáp Tý Mậu',
    warningVi:
      'Lục Nghi Kích Hình tại cung Chấn (Đông): Tý–Mão tương hình, dễ hao tài và trắc trở khởi sự.',
  },
  Kỷ: {
    palace: 2,
    xunVi: 'Giáp Tuất Kỷ',
    warningVi:
      'Lục Nghi Kích Hình tại cung Khôn (Tây Nam): Tuất–Mùi tương hình, dễ nảy sinh cố chấp và thị phi.',
  },
  Canh: {
    palace: 8,
    xunVi: 'Giáp Thân Canh',
    warningVi:
      'Lục Nghi Kích Hình tại cung Cấn (Đông Bắc): Dần–Thân tương xung hình, trở ngại nặng khi tiến hành.',
  },
  Tân: {
    palace: 9,
    xunVi: 'Giáp Ngọ Tân',
    warningVi:
      'Lục Nghi Kích Hình tại cung Ly (Nam): Ngọ–Ngọ tự hình, dễ tự làm khó mình hoặc vướng sai sót.',
  },
  Nhâm: {
    palace: 4,
    xunVi: 'Giáp Thìn Nhâm',
    warningVi:
      'Lục Nghi Kích Hình tại cung Tốn (Đông Nam): Thìn–Thìn tự hình, công việc dễ trì trệ vướng mắc.',
  },
  Quý: {
    palace: 4,
    xunVi: 'Giáp Dần Quý',
    warningVi:
      'Lục Nghi Kích Hình tại cung Tốn (Đông Nam): Dần–Tỵ tương hình, dễ gặp áp lực và bất hòa.',
  },
};

const BASE_GATE_SCORES: Readonly<Record<string, number>> = {
  'khai-mon': 18,
  'sinh-mon': 17,
  'huu-mon': 16,
  'canh-mon': 4,
  'do-mon': -2,
  'thuong-mon': -14,
  'kinh-mon': -16,
  'tu-mon': -20,
};

const INTENT_GATE_BONUS: Readonly<Record<QimenIntent, Readonly<Record<string, number>>>> = {
  'tong-quat': {},
  'tong-quan': {},
  'xuat-hanh': {
    'khai-mon': 8,
    'huu-mon': 5,
    'sinh-mon': 4,
    'thuong-mon': -6,
    'kinh-mon': -4,
    'tu-mon': -4,
  },
  'cau-tai': {
    'sinh-mon': 12,
    'khai-mon': 6,
    'huu-mon': 4,
    'thuong-mon': -4,
    'tu-mon': -6,
  },
  'cong-danh': {
    'khai-mon': 10,
    'canh-mon': 10,
    'huu-mon': 5,
    'do-mon': -4,
    'kinh-mon': -4,
  },
  'dam-phan': {
    'huu-mon': 10,
    'khai-mon': 7,
    'sinh-mon': 5,
    'canh-mon': 3,
    'kinh-mon': -8,
    'thuong-mon': -6,
  },
  'ky-ket': {
    'khai-mon': 9,
    'huu-mon': 8,
    'sinh-mon': 6,
    'canh-mon': 5,
    'kinh-mon': -9,
    'thuong-mon': -6,
    'tu-mon': -6,
  },
  'thi-cu': {
    'canh-mon': 12,
    'khai-mon': 9,
    'huu-mon': 5,
    'do-mon': -5,
    'kinh-mon': -5,
    'tu-mon': -5,
  },
  'tinh-cam': {
    'huu-mon': 12,
    'sinh-mon': 7,
    'khai-mon': 5,
    'canh-mon': 3,
    'do-mon': -5,
    'thuong-mon': -9,
    'kinh-mon': -8,
    'tu-mon': -10,
  },
  'tim-do': {
    'khai-mon': 10,
    'canh-mon': 8,
    'sinh-mon': 7,
    'huu-mon': 5,
    'do-mon': -8,
    'tu-mon': -7,
    'kinh-mon': -4,
  },
  'suc-khoe': {
    'sinh-mon': 12,
    'huu-mon': 11,
    'khai-mon': 5,
    'do-mon': -4,
    'thuong-mon': -8,
    'kinh-mon': -7,
    'tu-mon': -10,
  },
};

const DEITY_BASE_SCORES: Readonly<Record<string, number>> = {
  'truc-phu': 10,
  'thai-am': 6,
  'luc-hop': 6,
  'cuu-dia': 4,
  'cuu-thien': 4,
  'dang-xa': -5,
  'huyen-vu': -6,
  'bach-ho': -7,
};

const STAR_BASE_SCORES: Readonly<Record<string, number>> = {
  'thien-tam': 6,
  'thien-nham': 5,
  'thien-phu': 5,
  'thien-cam': 5,
  'thien-xung': 2,
  'thien-anh': -1,
  'thien-tru': -5,
  'thien-bong': -6,
  'thien-nhue': -6,
};

/**
 * Trung Cung 5 ký Khôn 2 (Ký Khôn 2 convention in Chai Bu).
 * Normalizes palace 5 to 2 so opposite-palace / structural lookups never dereference undefined.
 */
export function normalizeEffectivePalace(palace: number | undefined): number | undefined {
  if (palace === undefined || !Number.isInteger(palace)) return undefined;
  return palace === 5 ? 2 : palace;
}

export function getOppositePalaceSafe(palace: number | undefined): number | undefined {
  const effective = normalizeEffectivePalace(palace);
  if (effective === undefined) return undefined;
  return OPPOSITE_PALACE[effective];
}

export function parseQimenIntent(raw: unknown): QimenIntent | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return VALID_QIMEN_INTENTS.has(trimmed as QimenIntent) ? (trimmed as QimenIntent) : null;
}

export function parseQimenFiveElement(raw: unknown): QimenFiveElementVi | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return VALID_QIMEN_ELEMENTS.has(trimmed as QimenFiveElementVi)
    ? (trimmed as QimenFiveElementVi)
    : null;
}

export function detectNguBatNgoThoi(
  dayStemVi: string | null | undefined,
  hourStemVi: string | null | undefined,
): QimenNguBatNgoThoi {
  const day = typeof dayStemVi === 'string' ? dayStemVi.trim() : '';
  const hour = typeof hourStemVi === 'string' ? hourStemVi.trim() : '';
  if (!day || !hour) {
    return {
      active: false,
      dayStemVi: day || null,
      hourStemVi: hour || null,
      labelVi: null,
      warningVi: null,
    };
  }
  const active = NGU_BAT_NGO_THOI_MAP[day] === hour;
  if (!active) {
    return {
      active: false,
      dayStemVi: day,
      hourStemVi: hour,
      labelVi: null,
      warningVi: null,
    };
  }
  const labelVi = `Ngũ Bất Ngộ Thời (giờ ${hour} khắc ngày ${day})`;
  return {
    active: true,
    dayStemVi: day,
    hourStemVi: hour,
    labelVi,
    warningVi: `Cảnh báo cao — ${labelVi}: Thời Can khắc Nhật Can cùng âm dương, bách sự đa trở, không nên khởi sự trọng đại hay mạo hiểm xuất hành dù có cát tinh cát môn.`,
  };
}

export function computeGateRelation(
  gateElementVi: string | null | undefined,
  palaceElementVi: string | null | undefined,
): QimenGateRelation | null {
  if (!gateElementVi || !palaceElementVi) return null;
  if (!(gateElementVi in ELEMENT_GENERATES) || !(palaceElementVi in ELEMENT_GENERATES)) return null;

  if (gateElementVi === palaceElementVi) {
    return {
      code: 'hoa',
      labelVi: 'Hòa',
      polarity: 'cat',
      gateElementVi,
      palaceElementVi,
      descriptionVi: `Cung Môn tỷ hòa (${palaceElementVi}–${gateElementVi}): đồng khí tương trợ, bình ổn thuận lợi.`,
    };
  }
  if (ELEMENT_GENERATES[palaceElementVi] === gateElementVi) {
    return {
      code: 'nghia',
      labelVi: 'Nghĩa',
      polarity: 'cat',
      gateElementVi,
      palaceElementVi,
      descriptionVi: `Cung sinh Môn (${palaceElementVi} sinh ${gateElementVi} · Nghĩa): đắc địa tương sinh, môn khí đại cát.`,
    };
  }
  if (ELEMENT_GENERATES[gateElementVi] === palaceElementVi) {
    return {
      code: 'tiet',
      labelVi: 'Tiết',
      polarity: 'trung',
      gateElementVi,
      palaceElementVi,
      descriptionVi: `Môn sinh Cung (${gateElementVi} sinh ${palaceElementVi} · Tiết): bình hòa, nhưng môn khí hao tiết nhẹ.`,
    };
  }
  if (ELEMENT_CONTROLS[gateElementVi] === palaceElementVi) {
    return {
      code: 'mon-buc',
      labelVi: 'Môn Bức',
      polarity: 'hung',
      gateElementVi,
      palaceElementVi,
      descriptionVi: `Môn khắc Cung (${gateElementVi} khắc ${palaceElementVi} · Môn Bức): khí thế bức bách, chủ xung đột bất lợi.`,
    };
  }
  return {
    code: 'che',
    labelVi: 'Chế',
    polarity: 'hung',
    gateElementVi,
    palaceElementVi,
    descriptionVi: `Cung khắc Môn (${palaceElementVi} khắc ${gateElementVi} · Chế): môn khí bị chế ước, suy giảm lực dụng.`,
  };
}

function matchKhacUng(
  heavenStem: string | null | undefined,
  earthStem: string | null | undefined,
  source: 'heaven' | 'carried',
  gateId: string | null | undefined,
): QimenKhacUngMatch | null {
  if (!heavenStem || !earthStem) return null;
  const pair = `${heavenStem}+${earthStem}`;
  const spec = KHAC_UNG_TABLE[pair];
  if (!spec) return null;

  // Classical conditional rule for Ất+Kỷ (Nhật Kỳ Nhập Vụ):
  // Default 'trung' ("bị thổ ám muội"), upgrades to 'cat' ONLY with Khai Môn (Địa Độn),
  // and turns 'hung' when meeting an inauspicious gate.
  if (pair === 'Ất+Kỷ') {
    if (gateId === 'khai-mon') {
      return {
        source,
        pair,
        heavenStem,
        earthStem,
        nameVi: 'Nhật Kỳ Nhập Vụ (Hội Khai Môn · Địa Độn)',
        polarity: 'cat',
        scoreDelta: source === 'heaven' ? 8 : 4,
        meaningVi:
          'Hội Khai Môn thành Địa Độn: phá tan lớp sương mờ Kỷ Thổ, chuyển bị thổ ám muội thành cát lợi.',
      };
    }
    if (gateId && INAUSPICIOUS_GATE_IDS.has(gateId)) {
      return {
        source,
        pair,
        heavenStem,
        earthStem,
        nameVi: spec.nameVi,
        polarity: 'hung',
        scoreDelta: source === 'heaven' ? -7 : -4,
        meaningVi:
          'Bị thổ ám muội gặp hung môn: Nhật Kỳ Nhập Vụ tăng trở ngại mờ ám, không lợi tiến hành.',
      };
    }
  }

  return {
    source,
    pair,
    heavenStem,
    earthStem,
    nameVi: spec.nameVi,
    polarity: spec.polarity,
    scoreDelta: source === 'heaven' ? spec.scoreDelta : Math.round(spec.scoreDelta / 2),
    meaningVi: spec.meaningVi,
  };
}

function detectPalaceKichHinh(palace: QimenWasmPalace): QimenKichHinhItem[] {
  const hits: QimenKichHinhItem[] = [];
  const candidates: Array<{ stem: string | null; source: 'heaven' | 'carried' }> = [
    { stem: palace.heavenStemVi, source: 'heaven' },
    { stem: palace.carriedHeavenStemVi, source: 'carried' },
  ];
  for (const { stem, source } of candidates) {
    if (!stem) continue;
    const rule = KICH_HINH_RULES[stem];
    if (rule && rule.palace === palace.palace) {
      hits.push({
        palace: palace.palace,
        directionVi: palace.directionVi,
        trigramVi: palace.trigramVi,
        stemVi: stem,
        source,
        xunVi: rule.xunVi,
        warningVi: rule.warningVi,
      });
    }
  }
  return hits;
}

function detectPalaceCuuDon(palace: QimenWasmPalace): QimenCuuDonItem[] {
  const hits: QimenCuuDonItem[] = [];
  const seen = new Set<QimenCuuDonId>();
  const gateId = palace.gateId ?? '';
  const deityId = palace.deityId ?? '';
  const earth = palace.earthStemVi ?? '';
  const isThreeAuspiciousGates = AUSPICIOUS_GATE_IDS.has(gateId);

  const candidates: Array<{ stem: string | null; source: 'heaven' | 'carried' }> = [
    { stem: palace.heavenStemVi, source: 'heaven' },
    { stem: palace.carriedHeavenStemVi, source: 'carried' },
  ];

  const pushHit = (
    id: QimenCuuDonId,
    nameVi: string,
    source: 'heaven' | 'carried',
    basisVi: string,
    meaningVi: string,
    baseDelta: number,
  ) => {
    if (seen.has(id)) return;
    seen.add(id);
    hits.push({
      id,
      nameVi,
      palace: palace.palace,
      directionVi: palace.directionVi,
      trigramVi: palace.trigramVi,
      source,
      basisVi,
      meaningVi,
      scoreDelta: source === 'heaven' ? baseDelta : Math.round(baseDelta / 2),
    });
  };

  for (const { stem, source } of candidates) {
    if (!stem) continue;

    // 1. Thiên Độn: Thiên Bính + Địa Đinh/Mậu + Sinh Môn
    if (stem === 'Bính' && (earth === 'Đinh' || earth === 'Mậu') && gateId === 'sinh-mon') {
      pushHit(
        'thien-don',
        'Thiên Độn',
        source,
        `Thiên Bính + Địa ${earth} + Sinh Môn`,
        'Đại cát cách trong Cửu Độn: đắc thiên thời, lợi xuất hành, yết kiến quý nhân, cầu tài và mở rộng sự nghiệp.',
        9,
      );
    }

    // 2. Địa Độn: Thiên Ất + Địa Kỷ + Khai Môn
    if (stem === 'Ất' && earth === 'Kỷ' && gateId === 'khai-mon') {
      pushHit(
        'dia-don',
        'Địa Độn',
        source,
        'Thiên Ất + Địa Kỷ + Khai Môn',
        'Cát cách trong Cửu Độn: đắc địa lợi, lợi xây dựng, ký kết, che chở và ổn định nền tảng.',
        8,
      );
    }

    // 3. Nhân Độn: Thiên Đinh + Hưu Môn + Thái Âm
    if (stem === 'Đinh' && gateId === 'huu-mon' && deityId === 'thai-am') {
      pushHit(
        'nhan-don',
        'Nhân Độn',
        source,
        'Thiên Đinh + Hưu Môn + Thái Âm',
        'Cát cách trong Cửu Độn: đắc nhân hòa, lợi thương lượng, kết giao quý nhân và mưu lược tinh tế.',
        9,
      );
    }

    // 4. Thần Độn: Thiên Bính + Sinh Môn + Cửu Thiên
    if (stem === 'Bính' && gateId === 'sinh-mon' && deityId === 'cuu-thien') {
      pushHit(
        'than-don',
        'Thần Độn',
        source,
        'Thiên Bính + Sinh Môn + Cửu Thiên',
        'Cát cách trong Cửu Độn: uy thế bừng sáng, lợi xuất trận, tiên phong mở đường và tạo bước ngoặt.',
        8,
      );
    }

    // 5. Quỷ Độn: Thiên Đinh/Ất + Đỗ/Khai Môn + Cửu Địa
    if (
      (stem === 'Đinh' || stem === 'Ất') &&
      (gateId === 'do-mon' || gateId === 'khai-mon') &&
      deityId === 'cuu-dia'
    ) {
      pushHit(
        'quy-don',
        'Quỷ Độn',
        source,
        `Thiên ${stem} + ${palace.gateVi ?? gateId} + Cửu Địa`,
        'Cát cách trong Cửu Độn: lợi trinh sát, hành động kín đáo, thăm dò tình hình và phòng thủ chắc chắn.',
        7,
      );
    }

    // 6. Phong Độn: Thiên Ất + Tam Cát Môn lâm cung Tốn 4
    if (stem === 'Ất' && isThreeAuspiciousGates && palace.palace === 4) {
      pushHit(
        'phong-don',
        'Phong Độn',
        source,
        `Thiên Ất + ${palace.gateVi ?? gateId} tại Tốn 4`,
        'Cát cách trong Cửu Độn: thuận gió đẩy thuyền, lợi truyền thông, di chuyển nhanh và tạo thế thuận lợi.',
        6,
      );
    }

    // 7. Vân Độn: Thiên Ất + Địa Tân + Tam Cát Môn
    if (stem === 'Ất' && earth === 'Tân' && isThreeAuspiciousGates) {
      pushHit(
        'van-don',
        'Vân Độn',
        source,
        `Thiên Ất + Địa Tân + ${palace.gateVi ?? gateId}`,
        'Cát cách trong Cửu Độn: mây che hóa giải áp lực, lợi cầu viện, ẩn thân và chuyển nguy thành an.',
        6,
      );
    }

    // 8. Long Độn: Thiên Ất + Tam Cát Môn tại Khảm 1 hoặc Địa Quý
    if (stem === 'Ất' && isThreeAuspiciousGates && (palace.palace === 1 || earth === 'Quý')) {
      pushHit(
        'long-don',
        'Long Độn',
        source,
        `Thiên Ất + ${palace.gateVi ?? gateId} (${palace.palace === 1 ? 'Khảm 1' : 'Địa Quý'})`,
        'Cát cách trong Cửu Độn: rồng gặp nước lớn, lợi giao thương đường thủy, tài lộc và mưu lược dài hạn.',
        6,
      );
    }

    // 9. Hổ Độn: Thiên Ất + Địa Tân + Hưu/Sinh Môn tại Cấn 8, hoặc Thiên Tân + Địa Ất + Sinh Môn, hoặc Thiên Ất + Sinh Môn tại Cấn 8
    if (
      (stem === 'Ất' &&
        earth === 'Tân' &&
        (gateId === 'huu-mon' || gateId === 'sinh-mon') &&
        palace.palace === 8) ||
      (stem === 'Tân' && earth === 'Ất' && gateId === 'sinh-mon') ||
      (stem === 'Ất' && gateId === 'sinh-mon' && palace.palace === 8)
    ) {
      pushHit(
        'ho-don',
        'Hổ Độn',
        source,
        `Thiên ${stem}${earth ? ` + Địa ${earth}` : ''} + ${palace.gateVi ?? gateId} (${palace.trigramVi} ${palace.palace})`,
        'Cát cách trong Cửu Độn: uy mãnh trấn áp trở lực, lợi đàm phán kiên quyết và giữ vững vị thế.',
        6,
      );
    }
  }

  return hits;
}

function detectPalaceTamKyDacSu(palace: QimenWasmPalace): QimenTamKyDacSuItem[] {
  if (!palace.isTrucSu) return [];
  const hits: QimenTamKyDacSuItem[] = [];
  const candidates: Array<{ stem: string | null; source: 'heaven' | 'carried' }> = [
    { stem: palace.heavenStemVi, source: 'heaven' },
    { stem: palace.carriedHeavenStemVi, source: 'carried' },
  ];
  for (const { stem, source } of candidates) {
    if (!stem || !TAM_KY_STEMS.has(stem)) continue;
    const isChinhCach = Boolean(
      palace.earthStemVi && TAM_KY_DAC_SU_EARTH_MATCH[stem]?.has(palace.earthStemVi),
    );
    hits.push({
      palace: palace.palace,
      directionVi: palace.directionVi,
      trigramVi: palace.trigramVi,
      stemVi: stem,
      earthStemVi: palace.earthStemVi,
      source,
      isChinhCach,
      descriptionVi: isChinhCach
        ? `Tam Kỳ Đắc Sử chính cách (Thiên ${stem} + Địa ${palace.earthStemVi} hội Trực Sử ${palace.gateVi ?? ''}): kỳ tinh đắc lệnh, rất lợi cầu mưu và giải khó.`
        : `Tam Kỳ Đắc Sử (Thiên ${stem} đồng cung Trực Sử ${palace.gateVi ?? ''}): cát khí Tam Kỳ được Trực Sử nâng đỡ.`,
    });
  }
  return hits;
}

function detectPalaceNhapMo(
  palace: QimenWasmPalace,
  effectiveHourStem: string | null,
): QimenNhapMoItem[] {
  const hits: QimenNhapMoItem[] = [];
  const candidates: Array<{ stem: string | null; source: 'heaven' | 'carried' }> = [
    { stem: palace.heavenStemVi, source: 'heaven' },
    { stem: palace.carriedHeavenStemVi, source: 'carried' },
  ];
  for (const { stem, source } of candidates) {
    if (!stem) continue;
    const tombs = STEM_TOMB_PALACES[stem];
    if (!tombs) continue;
    const tombHit = tombs.find((t) => t.palace === palace.palace);
    if (!tombHit) continue;

    if (TAM_KY_STEMS.has(stem)) {
      hits.push({
        kind: 'tam-ky-nhap-mo',
        palace: palace.palace,
        directionVi: palace.directionVi,
        trigramVi: palace.trigramVi,
        stemVi: stem,
        source,
        tombBranchVi: tombHit.branchVi,
        warningVi: `Tam Kỳ Nhập Mộ: Thiên ${stem} nhập mộ tại ${tombHit.branchVi}, cát lực Tam Kỳ bị che lấp suy yếu.`,
      });
    }
    if (effectiveHourStem && stem === effectiveHourStem) {
      hits.push({
        kind: 'thoi-can-nhap-mo',
        palace: palace.palace,
        directionVi: palace.directionVi,
        trigramVi: palace.trigramVi,
        stemVi: stem,
        source,
        tombBranchVi: tombHit.branchVi,
        warningVi: `Thời Can Nhập Mộ: Thời Can ${stem} nhập mộ tại ${tombHit.branchVi}, sự việc dễ bị che khuất, chậm tiến hoặc khó phát huy hết lực.`,
      });
    }
  }
  return hits;
}

function resolveEffectiveHourStem(chart: Partial<QimenWasmChart>): string | null {
  const rawHourStem = chart.pillars?.hour?.stemVi?.trim();
  if (!rawHourStem) return null;
  if (rawHourStem === 'Giáp') {
    return chart.xunHead?.hiddenStemVi?.trim() || null;
  }
  return rawHourStem;
}

function buildCenterPalaceInfo(
  rawPalaces: readonly QimenWasmPalace[],
  outerPalaces: readonly QimenWasmPalace[],
): QimenCenterPalaceInfo {
  const center = rawPalaces.find((p) => p && p.palace === 5);
  const carrier =
    outerPalaces.find((p) => p.carriedStarId === 'thien-cam' || p.carriedHeavenStemVi !== null) ??
    null;
  const earthStemVi = center?.earthStemVi ?? null;
  return {
    palace: 5,
    earthStemVi,
    attachedPalace: 2,
    carrierPalace: carrier?.palace ?? null,
    carrierDirectionVi: carrier?.directionVi ?? null,
    carrierTrigramVi: carrier?.trigramVi ?? null,
    conventionVi: 'Ký Khôn 2',
    noteVi: carrier
      ? `Trung Cung 5 theo phái Ký Khôn 2: Thiên Cầm & can ${earthStemVi ?? carrier.carriedHeavenStemVi ?? 'Trung Cung'} phụ theo Thiên Nhuế lâm cung ${carrier.trigramVi} ${carrier.palace} (${carrier.directionVi}).`
      : 'Trung Cung 5 theo phái Ký Khôn 2 (Thiên Cầm phụ cung Khôn 2).',
  };
}

function detectStructuralPatterns(
  chart: Partial<QimenWasmChart>,
  outerPalaces: readonly QimenWasmPalace[],
  palaceAnalyses: readonly QimenPalaceAnalysis[],
  allTamKyDacSu: readonly QimenTamKyDacSuItem[],
): QimenStructuralPatterns {
  const byPalace = new Map(outerPalaces.map((p) => [p.palace, p]));
  const hasAllOuter = outerPalaces.length === 8;

  const allOuterStemsMatch =
    hasAllOuter &&
    outerPalaces.every(
      (p) => Boolean(p.heavenStemVi && p.earthStemVi && p.heavenStemVi === p.earthStemVi),
    );

  const allOuterGatesAtHome =
    hasAllOuter &&
    outerPalaces.every((p) => Boolean(p.gateId && p.gateId === HOME_GATE_BY_PALACE[p.palace]));

  const allOuterStemsOpposite =
    hasAllOuter &&
    outerPalaces.every((p) => {
      const oppPalace = getOppositePalaceSafe(p.palace);
      const opp = oppPalace !== undefined ? byPalace.get(oppPalace) : undefined;
      return Boolean(p.heavenStemVi && opp?.earthStemVi && p.heavenStemVi === opp.earthStemVi);
    });

  const allOuterGatesOpposite =
    hasAllOuter &&
    outerPalaces.every((p) => {
      const oppPalace = getOppositePalaceSafe(p.palace);
      return Boolean(p.gateId && oppPalace !== undefined && p.gateId === HOME_GATE_BY_PALACE[oppPalace]);
    });

  // Safe Trung Cung 5 -> Ký Khôn 2 normalization so OPPOSITE_PALACE[5] never dereferences undefined
  const effTrucPhuOrigin = normalizeEffectivePalace(chart.trucPhu?.originPalace);
  const effTrucPhuTarget = normalizeEffectivePalace(chart.trucPhu?.targetPalace);
  const effTrucSuOrigin = normalizeEffectivePalace(chart.trucSu?.originPalace);
  const effTrucSuTarget = normalizeEffectivePalace(chart.trucSu?.targetPalace);

  const isTinhPhucNgam =
    (effTrucPhuOrigin !== undefined && effTrucPhuOrigin === effTrucPhuTarget) || allOuterStemsMatch;
  const isMonPhucNgam =
    (effTrucSuOrigin !== undefined && effTrucSuOrigin === effTrucSuTarget) || allOuterGatesAtHome;
  const isPhucNgam = isTinhPhucNgam || isMonPhucNgam;

  const trucPhuOpposite = getOppositePalaceSafe(effTrucPhuOrigin);
  const trucSuOpposite = getOppositePalaceSafe(effTrucSuOrigin);

  const isTinhPhanNgam =
    (trucPhuOpposite !== undefined &&
      effTrucPhuTarget !== undefined &&
      trucPhuOpposite === effTrucPhuTarget) ||
    allOuterStemsOpposite;
  const isMonPhanNgam =
    (trucSuOpposite !== undefined &&
      effTrucSuTarget !== undefined &&
      trucSuOpposite === effTrucSuTarget) ||
    allOuterGatesOpposite;
  const isPhanNgam = isTinhPhanNgam || isMonPhanNgam;

  const phucNgamKind: QimenStructuralPatterns['phucNgamKind'] =
    isTinhPhucNgam && isMonPhucNgam
      ? 'toan-ban'
      : isTinhPhucNgam
        ? 'tinh'
        : isMonPhucNgam
          ? 'mon'
          : 'none';

  const phanNgamKind: QimenStructuralPatterns['phanNgamKind'] =
    isTinhPhanNgam && isMonPhanNgam
      ? 'toan-ban'
      : isTinhPhanNgam
        ? 'tinh'
        : isMonPhanNgam
          ? 'mon'
          : 'none';

  const nguBatNgoThoi = detectNguBatNgoThoi(
    chart.pillars?.day?.stemVi,
    chart.pillars?.hour?.stemVi,
  );
  const cuuDon: QimenCuuDonItem[] = [];
  const nhapMoItems: QimenNhapMoItem[] = [];
  let ngocNuThuMonPalace: number | null = null;
  let thoiCanNhapMoPalace: number | null = null;

  for (const p of palaceAnalyses) {
    cuuDon.push(...p.cuuDon);
    nhapMoItems.push(...p.nhapMo);
    if (p.isNgocNuThuMon && ngocNuThuMonPalace === null) {
      ngocNuThuMonPalace = p.palace;
    }
    if (p.isThoiCanNhapMo && thoiCanNhapMoPalace === null) {
      thoiCanNhapMoPalace = p.palace;
    }
  }

  const labelsVi: string[] = [];
  const summaryParts: string[] = [];

  if (nguBatNgoThoi.active && nguBatNgoThoi.labelVi && nguBatNgoThoi.warningVi) {
    labelsVi.push(nguBatNgoThoi.labelVi);
    summaryParts.push(nguBatNgoThoi.warningVi);
  }

  if (isPhucNgam) {
    const label =
      phucNgamKind === 'toan-ban'
        ? 'Phục Ngâm (Toàn bàn Tinh Môn)'
        : phucNgamKind === 'tinh'
          ? 'Phục Ngâm (Tinh Phục Ngâm)'
          : 'Phục Ngâm (Môn Phục Ngâm)';
    labelsVi.push(label);
    summaryParts.push(
      `${label}: khí cục tĩnh trệ, chủ việc tiến chậm hoặc lặp lại nếp cũ — lợi giữ nguyên hiện trạng, tĩnh thủ chờ thời hơn là mạo hiểm mở mới.`,
    );
  }

  if (isPhanNgam) {
    const label =
      phanNgamKind === 'toan-ban'
        ? 'Phản Ngâm (Toàn bàn Tinh Môn)'
        : phanNgamKind === 'tinh'
          ? 'Phản Ngâm (Tinh Phản Ngâm)'
          : 'Phản Ngâm (Môn Phản Ngâm)';
    labelsVi.push(label);
    summaryParts.push(
      `${label}: khí cục xung đảo đối vị, sự việc dễ biến động ngược chiều hoặc đổi thay nhanh — nên thận trọng điều khoản và giữ phương án dự phòng.`,
    );
  }

  if (thoiCanNhapMoPalace !== null) {
    const item = nhapMoItems.find((n) => n.kind === 'thoi-can-nhap-mo');
    const label = item
      ? `Thời Can Nhập Mộ (${item.stemVi} tại ${item.trigramVi} ${item.palace})`
      : 'Thời Can Nhập Mộ';
    labelsVi.push(label);
    if (item) summaryParts.push(item.warningVi);
  }

  for (const don of cuuDon) {
    labelsVi.push(`${don.nameVi} (${don.directionVi})`);
  }
  if (cuuDon.length > 0 && !nguBatNgoThoi.active) {
    const names = cuuDon.map((d) => `${d.nameVi} ở hướng ${d.directionVi}`).join(', ');
    summaryParts.push(`Đắc Cửu Độn cát cách: ${names}.`);
  }

  if (ngocNuThuMonPalace !== null) {
    const target = palaceAnalyses.find((p) => p.palace === ngocNuThuMonPalace);
    const label = target
      ? `Ngọc Nữ Thủ Môn (${target.trigramVi} ${target.palace} · ${target.directionVi})`
      : 'Ngọc Nữ Thủ Môn';
    labelsVi.push(label);
    if (!nguBatNgoThoi.active) {
      summaryParts.push(`${label}: Trực Sử lâm Địa Đinh, lợi yến tiệc, thương lượng và cầu duyên.`);
    }
  }

  if (allTamKyDacSu.length > 0) {
    const primary = allTamKyDacSu[0]!;
    labelsVi.push(`Tam Kỳ Đắc Sử (${primary.stemVi} · ${primary.directionVi})`);
  }

  const hasCautionPattern =
    nguBatNgoThoi.active || isPhucNgam || isPhanNgam || thoiCanNhapMoPalace !== null;

  let summaryVi: string;
  if (summaryParts.length > 0) {
    summaryVi = summaryParts.join(' ');
  } else if (hasCautionPattern) {
    summaryVi = 'Cục thế có dấu hiệu trắc trở, nên cẩn trọng kiểm chứng trước khi khởi sự.';
  } else {
    summaryVi = 'Cục thế vận chuyển thông suốt, không phạm Ngũ Bất Ngộ Thời, Phục Ngâm hay Phản Ngâm.';
  }

  return {
    isPhucNgam,
    isPhanNgam,
    phucNgamKind,
    phanNgamKind,
    isNguBatNgoThoi: nguBatNgoThoi.active,
    nguBatNgoThoi,
    cuuDon,
    ngocNuThuMonPalace,
    tamKyDacSu: [...allTamKyDacSu],
    isThoiCanNhapMo: thoiCanNhapMoPalace !== null,
    thoiCanNhapMoPalace,
    nhapMoItems,
    labelsVi,
    summaryVi,
  };
}

function classifyScore(score: number): { polarity: QimenPolarity; tierVi: string } {
  if (score >= 68) {
    return { polarity: 'cat', tierVi: score >= 80 ? 'Đại Cát' : 'Cát' };
  }
  if (score >= 45) {
    return { polarity: 'trung', tierVi: 'Bình Hòa' };
  }
  return { polarity: 'hung', tierVi: score < 30 ? 'Đại Hung' : 'Bất Lợi' };
}

function scoreOuterPalace(
  palace: QimenWasmPalace,
  intent: QimenIntent,
  effectiveHourStem: string | null,
): { analysis: QimenPalaceAnalysis; tamKyDacSu: QimenTamKyDacSuItem[] } {
  let score = 50;
  const reasonsVi: string[] = [];

  // 1. Bát Môn + intent affinity
  const gateId = palace.gateId ?? '';
  const baseGate = BASE_GATE_SCORES[gateId] ?? 0;
  const intentGate = INTENT_GATE_BONUS[intent][gateId] ?? 0;
  score += baseGate + intentGate;
  if (palace.gateVi) {
    const totalGate = baseGate + intentGate;
    if (totalGate >= 15) {
      reasonsVi.push(`${palace.gateVi} cát môn hợp việc ${QIMEN_INTENT_LABELS_VI[intent].toLowerCase()}`);
    } else if (totalGate <= -12) {
      reasonsVi.push(`${palace.gateVi} hung môn bất lợi`);
    }
  }

  // 2. Bát Môn relation (Nghĩa / Hòa / Tiết / Chế / Môn Bức)
  const gateRelation = computeGateRelation(palace.gateElementVi, palace.elementVi);
  if (gateRelation) {
    if (gateRelation.code === 'nghia') {
      score += 10;
      reasonsVi.push('Cung sinh Môn (Nghĩa)');
    } else if (gateRelation.code === 'hoa') {
      score += 6;
      reasonsVi.push('Cung Môn tỷ hòa (Hòa)');
    } else if (gateRelation.code === 'tiet') {
      score -= 2;
    } else if (gateRelation.code === 'che') {
      score -= 8;
      reasonsVi.push('Cung khắc Môn (Chế)');
    } else if (gateRelation.code === 'mon-buc') {
      score -= 14;
      reasonsVi.push('Môn khắc Cung (Môn Bức)');
    }
  }

  // 3. Thập Can Khắc Ứng (primary + carried Trung Cung 5 stem)
  const khacUng = matchKhacUng(palace.heavenStemVi, palace.earthStemVi, 'heaven', palace.gateId);
  const carriedKhacUng = matchKhacUng(
    palace.carriedHeavenStemVi,
    palace.earthStemVi,
    'carried',
    palace.gateId,
  );
  const khacUngEntries: QimenKhacUngMatch[] = [];
  if (khacUng) khacUngEntries.push(khacUng);
  if (carriedKhacUng) khacUngEntries.push(carriedKhacUng);

  for (const match of khacUngEntries) {
    score += match.scoreDelta;
    reasonsVi.push(`${match.nameVi} (${match.pair})`);
  }

  // 4. Tam Kỳ (Ất, Bính, Đinh)
  const tamKyStems: string[] = [];
  if (palace.heavenStemVi && TAM_KY_STEMS.has(palace.heavenStemVi)) {
    tamKyStems.push(palace.heavenStemVi);
    score += intent === 'cong-danh' || intent === 'thi-cu' ? 8 : 6;
  }
  if (
    palace.carriedHeavenStemVi &&
    TAM_KY_STEMS.has(palace.carriedHeavenStemVi) &&
    !tamKyStems.includes(palace.carriedHeavenStemVi)
  ) {
    tamKyStems.push(palace.carriedHeavenStemVi);
    score += 3;
  }
  if (tamKyStems.length > 0) {
    reasonsVi.push(`Đắc Tam Kỳ (${tamKyStems.join(', ')})`);
  }

  // 5. Cát Thần / Hung Thần + intent affinity
  const deityId = palace.deityId ?? '';
  let deityDelta = DEITY_BASE_SCORES[deityId] ?? 0;
  if (intent === 'xuat-hanh' && deityId === 'cuu-thien') deityDelta += 5;
  if (intent === 'cau-tai' && deityId === 'luc-hop') deityDelta += 4;
  if ((intent === 'cong-danh' || intent === 'thi-cu') && deityId === 'truc-phu') deityDelta += 6;
  if (intent === 'dam-phan' || intent === 'ky-ket') {
    if (deityId === 'luc-hop') deityDelta += 8;
    else if (deityId === 'thai-am') deityDelta += 6;
    else if (deityId === 'dang-xa' || deityId === 'huyen-vu') deityDelta -= 5;
  }
  if (intent === 'tinh-cam') {
    if (deityId === 'luc-hop') deityDelta += 10;
    else if (deityId === 'thai-am') deityDelta += 5;
    else if (deityId === 'truc-phu') deityDelta += 3;
    else if (deityId === 'bach-ho') deityDelta -= 6;
    else if (deityId === 'huyen-vu') deityDelta -= 5;
  }
  if (intent === 'tim-do') {
    if (deityId === 'truc-phu') deityDelta += 5;
    else if (deityId === 'cuu-dia') deityDelta += 4;
    else if (deityId === 'huyen-vu') deityDelta -= 7;
  }
  if (intent === 'suc-khoe') {
    if (deityId === 'truc-phu') deityDelta += 6;
    else if (deityId === 'thai-am') deityDelta += 5;
    else if (deityId === 'cuu-dia') deityDelta += 4;
    else if (deityId === 'bach-ho') deityDelta -= 6;
  }
  score += deityDelta;
  if (palace.deityVi) {
    if (deityDelta >= 6) reasonsVi.push(`Có cát thần ${palace.deityVi}`);
    else if (deityDelta <= -5) reasonsVi.push(`Gặp hung thần ${palace.deityVi}`);
  }

  // 6. Cửu Tinh + intent affinity
  const starId = palace.starId ?? '';
  let starDelta = STAR_BASE_SCORES[starId] ?? 0;
  if (intent === 'xuat-hanh' && (starId === 'thien-xung' || starId === 'thien-nham')) {
    starDelta += 3;
  }
  if (intent === 'cau-tai' && starId === 'thien-nham') starDelta += 4;
  if ((intent === 'cong-danh' || intent === 'thi-cu') && (starId === 'thien-phu' || starId === 'thien-tam')) {
    starDelta += 5;
  }
  if (intent === 'tinh-cam') {
    if (starId === 'thien-phu') starDelta += 4;
    else if (starId === 'thien-tam') starDelta += 3;
    else if (starId === 'thien-xung') starDelta -= 2;
  }
  if (intent === 'tim-do') {
    if (starId === 'thien-tam') starDelta += 5;
    else if (starId === 'thien-phu') starDelta += 4;
    else if (starId === 'thien-bong') starDelta -= 4;
  }
  if (intent === 'suc-khoe') {
    if (starId === 'thien-tam') starDelta += 8;
    else if (starId === 'thien-phu') starDelta += 4;
    else if (starId === 'thien-nhue') starDelta -= 6;
  }
  if (palace.carriedStarId && palace.carriedStarId in STAR_BASE_SCORES) {
    starDelta += Math.round((STAR_BASE_SCORES[palace.carriedStarId] ?? 0) / 2);
  }
  score += starDelta;

  // 7. Intent-specific stem / Dịch Mã nuances
  if (
    intent === 'cau-tai' &&
    (palace.heavenStemVi === 'Mậu' || palace.carriedHeavenStemVi === 'Mậu')
  ) {
    score += 4;
  }
  if (
    (intent === 'thi-cu' || intent === 'ky-ket') &&
    (palace.heavenStemVi === 'Đinh' || palace.carriedHeavenStemVi === 'Đinh')
  ) {
    score += 4;
  }
  if (
    intent === 'tinh-cam' &&
    (palace.heavenStemVi === 'Ất' ||
      palace.carriedHeavenStemVi === 'Ất' ||
      palace.heavenStemVi === 'Đinh' ||
      palace.carriedHeavenStemVi === 'Đinh')
  ) {
    score += 3;
    reasonsVi.push('Tam Kỳ tương hợp, thuận giao tế và gắn kết');
  }
  if (
    intent === 'tim-do' &&
    effectiveHourStem &&
    (palace.heavenStemVi === effectiveHourStem || palace.carriedHeavenStemVi === effectiveHourStem)
  ) {
    score += 4;
    reasonsVi.push('Thời Can lâm cung — phương vị có manh mối vật thất lạc');
  }
  if (
    intent === 'suc-khoe' &&
    (palace.heavenStemVi === 'Ất' || palace.carriedHeavenStemVi === 'Ất')
  ) {
    score += 4;
    reasonsVi.push('Ất Kỳ nhu hòa, thuận dưỡng sức và cân bằng nhịp sinh hoạt');
  }
  if (intent === 'xuat-hanh' && palace.isMaTinh && !palace.isTuanKhong) {
    const isAuspiciousGate = AUSPICIOUS_GATE_IDS.has(gateId);
    score += isAuspiciousGate ? 4 : -2;
    reasonsVi.push(
      isAuspiciousGate
        ? 'Dịch Mã kích hoạt cát môn, lợi xuất hành'
        : 'Dịch Mã lâm cung, hành trình biến động',
    );
  }

  // 8. Cửu Độn (Nine Escapes)
  const cuuDon = detectPalaceCuuDon(palace);
  for (const don of cuuDon) {
    score += don.scoreDelta;
    reasonsVi.push(`Đắc ${don.nameVi} (${don.basisVi})`);
  }

  // 9. Ngọc Nữ Thủ Môn (Trực Sử lâm Địa Đinh)
  const isNgocNuThuMon = Boolean(palace.isTrucSu && palace.earthStemVi === 'Đinh');
  if (isNgocNuThuMon) {
    score += 7;
    reasonsVi.push('Ngọc Nữ Thủ Môn (Trực Sử lâm Địa Đinh)');
  }

  // 10. Tam Kỳ Đắc Sử
  const tamKyDacSu = detectPalaceTamKyDacSu(palace);
  if (tamKyDacSu.length > 0) {
    const isHungGate = INAUSPICIOUS_GATE_IDS.has(gateId);
    score += isHungGate ? 2 : 6;
    reasonsVi.push(
      tamKyDacSu[0]!.isChinhCach
        ? `Tam Kỳ Đắc Sử chính cách (${tamKyDacSu[0]!.stemVi})`
        : `Tam Kỳ Đắc Sử (${tamKyDacSu[0]!.stemVi})`,
    );
  }

  // 11. Lục Nghi Kích Hình
  const lucNghiKichHinh = detectPalaceKichHinh(palace);
  if (lucNghiKichHinh.length > 0) {
    score -= 14 * lucNghiKichHinh.length;
    for (const kh of lucNghiKichHinh) {
      reasonsVi.push(`Phạm Lục Nghi Kích Hình (${kh.stemVi})`);
    }
  }

  // 12. Tam Kỳ Nhập Mộ & Thời Can Nhập Mộ
  const nhapMo = detectPalaceNhapMo(palace, effectiveHourStem);
  const isTamKyNhapMo = nhapMo.some((n) => n.kind === 'tam-ky-nhap-mo');
  const isThoiCanNhapMo = nhapMo.some((n) => n.kind === 'thoi-can-nhap-mo');
  for (const nm of nhapMo) {
    const delta = nm.kind === 'thoi-can-nhap-mo' ? -7 : nm.source === 'heaven' ? -6 : -3;
    score += delta;
    reasonsVi.push(
      nm.kind === 'thoi-can-nhap-mo'
        ? `Thời Can Nhập Mộ (${nm.stemVi} tại ${nm.tombBranchVi})`
        : `Tam Kỳ Nhập Mộ (${nm.stemVi} tại ${nm.tombBranchVi})`,
    );
  }

  // 13. Contextualized Tuần Không & Mã Xung Không Tắc Thực
  const isAuspiciousGate = AUSPICIOUS_GATE_IDS.has(gateId);
  const isHungGate = INAUSPICIOUS_GATE_IDS.has(gateId);
  const hasHungKhacUng = khacUngEntries.some((m) => m.polarity === 'hung');
  const hasCatKhacUng = khacUngEntries.some((m) => m.polarity === 'cat');

  const isMaXungKhong = Boolean(palace.isTuanKhong && palace.isMaTinh);
  let tuanKhongEffect: QimenTuanKhongEffect = 'none';

  if (isMaXungKhong) {
    // Mã Xung Không Tắc Thực: Void is struck by Traveling Horse and becomes real/active!
    tuanKhongEffect = 'ma-xung-khong';
    score += isAuspiciousGate || score >= 52 ? 2 : isHungGate ? -2 : 0;
    reasonsVi.push('Mã Xung Không Tắc Thực (Dịch Mã xung Tuần Không chuyển thực — khí cung được kích hoạt)');
  } else if (palace.isTuanKhong) {
    if (isAuspiciousGate || (!isHungGate && (score >= 58 || (hasCatKhacUng && !hasHungKhacUng)))) {
      // Cát Không Bất Cát: Void empties an auspicious gate/formation
      tuanKhongEffect = 'cat-khong-bat-cat';
      score -= 10;
      reasonsVi.push('Tuần Không lâm cát cung (Cát không bất cát — cát khí suy giảm)');
    } else if (isHungGate || score < 45 || (hasHungKhacUng && !isAuspiciousGate)) {
      // Hung Không Tắc Cát: Void empties / attenuates a Hung gate or Hung Khắc Ứng
      tuanKhongEffect = 'hung-khong-tac-cat';
      score += 6;
      reasonsVi.push('Tuần Không lâm hung cung (Hung không tắc cát — hung sát được hóa giải giảm nhẹ)');
    } else {
      tuanKhongEffect = 'trung-khong';
      score -= 4;
      reasonsVi.push('Cung lâm Tuần Không (khí lực hư ảo, chờ ngày giờ xung thực)');
    }
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const { polarity, tierVi } = classifyScore(clampedScore);

  return {
    tamKyDacSu,
    analysis: {
      palace: palace.palace,
      directionVi: palace.directionVi,
      trigramVi: palace.trigramVi,
      elementVi: palace.elementVi,
      heavenStemVi: palace.heavenStemVi,
      earthStemVi: palace.earthStemVi,
      carriedHeavenStemVi: palace.carriedHeavenStemVi,
      carriedStarVi: palace.carriedStarVi,
      isCenterCarrier: Boolean(palace.carriedStarId === 'thien-cam' || palace.carriedHeavenStemVi),
      starVi: palace.starVi,
      gateVi: palace.gateVi,
      gateElementVi: palace.gateElementVi,
      deityVi: palace.deityVi,
      gateRelation,
      khacUng,
      carriedKhacUng,
      khacUngEntries,
      lucNghiKichHinh,
      isLucNghiKichHinh: lucNghiKichHinh.length > 0,
      cuuDon,
      isNgocNuThuMon,
      isTamKyDacSu: tamKyDacSu.length > 0,
      nhapMo,
      isTamKyNhapMo,
      isThoiCanNhapMo,
      hasTamKy: tamKyStems.length > 0,
      tamKyStems,
      isTuanKhong: palace.isTuanKhong,
      isMaTinh: palace.isMaTinh,
      isMaXungKhong,
      tuanKhongEffect,
      isTrucPhu: palace.isTrucPhu,
      isTrucSu: palace.isTrucSu,
      score: clampedScore,
      polarity,
      tierVi,
      reasonsVi,
    },
  };
}

function toRecommendation(
  p: QimenPalaceAnalysis,
  kind: 'best' | 'avoid',
): QimenDirectionRecommendation {
  const khacUngNamesVi = p.khacUngEntries.map((m) => m.nameVi);
  const cuuDonNamesVi = p.cuuDon.map((d) => d.nameVi);
  const details = p.reasonsVi.slice(0, 3).join('; ');
  const summaryVi =
    kind === 'best'
      ? `Hướng ${p.directionVi} (Cung ${p.trigramVi}, ${p.tierVi} · ${p.score} điểm): ${details || `${p.gateVi ?? ''} đồng hành ${p.deityVi ?? ''}`}.`
      : `Hướng ${p.directionVi} (Cung ${p.trigramVi}, ${p.tierVi} · ${p.score} điểm): ${details || `${p.gateVi ?? ''} bất lợi`}.`;

  return {
    palace: p.palace,
    directionVi: p.directionVi,
    trigramVi: p.trigramVi,
    score: p.score,
    polarity: p.polarity,
    tierVi: p.tierVi,
    gateVi: p.gateVi,
    starVi: p.starVi,
    deityVi: p.deityVi,
    heavenStemVi: p.heavenStemVi,
    earthStemVi: p.earthStemVi,
    carriedHeavenStemVi: p.carriedHeavenStemVi,
    gateRelation: p.gateRelation,
    khacUngNamesVi,
    cuuDonNamesVi,
    isTuanKhong: p.isTuanKhong,
    isMaXungKhong: p.isMaXungKhong,
    isLucNghiKichHinh: p.isLucNghiKichHinh,
    summaryVi,
  };
}

function formatDirectionList(
  items: readonly QimenPalaceAnalysis[],
  kind: 'best' | 'avoid',
): string {
  return items
    .map((p) => {
      const targetPolarity = kind === 'best' ? 'cat' : 'hung';
      const matchingKhacUng = p.khacUngEntries.find((m) => m.polarity === targetPolarity);
      const tag =
        kind === 'best' && p.cuuDon.length > 0
          ? p.cuuDon[0]!.nameVi
          : matchingKhacUng
            ? matchingKhacUng.nameVi
            : kind === 'best'
              ? p.hasTamKy
                ? `Tam Kỳ ${p.tamKyStems.join('/')}`
                : p.deityVi
              : p.isLucNghiKichHinh
                ? 'Kích Hình'
                : p.isMaXungKhong
                  ? 'Mã Xung Không'
                  : p.isTuanKhong
                    ? 'Tuần Không'
                    : null;
      return `${p.directionVi} (${p.gateVi ?? p.trigramVi}${tag ? `, ${tag}` : ''} · ${p.score}đ)`;
    })
    .join('; ');
}

function resolveEffectiveStemOnHeavenPlate(
  rawStemVi: string | null | undefined,
  chart: Partial<QimenWasmChart>,
): string | null {
  const stem = typeof rawStemVi === 'string' ? rawStemVi.trim() : '';
  if (!stem) return null;
  if (stem === 'Giáp') {
    return chart.xunHead?.hiddenStemVi?.trim() || 'Mậu';
  }
  return stem;
}

function findHeavenStemPalace(
  palaces: readonly QimenPalaceAnalysis[],
  effectiveStemVi: string | null,
): QimenPalaceAnalysis | null {
  if (!effectiveStemVi) return null;
  return (
    palaces.find((p) => p.heavenStemVi === effectiveStemVi) ??
    palaces.find((p) => p.carriedHeavenStemVi === effectiveStemVi) ??
    null
  );
}

function evaluatePalaceElementRelation(
  subjectElem: string,
  objectElem: string,
): QimenChuKhachRelationCode {
  if (ELEMENT_GENERATES[objectElem] === subjectElem) return 'thoi-sinh-nhat';
  if (subjectElem === objectElem) return 'ty-hoa';
  if (ELEMENT_GENERATES[subjectElem] === objectElem) return 'nhat-sinh-thoi';
  if (ELEMENT_CONTROLS[subjectElem] === objectElem) return 'nhat-khac-thoi';
  return 'thoi-khac-nhat';
}

function computeChuKhachVerdict(
  chart: Partial<QimenWasmChart>,
  palaces: readonly QimenPalaceAnalysis[],
  isNguBatNgoThoi: boolean,
): QimenChuKhachVerdict | null {
  const dayStemVi = chart.pillars?.day?.stemVi?.trim();
  const hourStemVi = chart.pillars?.hour?.stemVi?.trim();
  if (!dayStemVi || !hourStemVi) return null;

  const dayStemEffectiveVi = resolveEffectiveStemOnHeavenPlate(dayStemVi, chart);
  const hourStemEffectiveVi = resolveEffectiveStemOnHeavenPlate(hourStemVi, chart);
  const dayPalace = findHeavenStemPalace(palaces, dayStemEffectiveVi);
  const hourPalace = findHeavenStemPalace(palaces, hourStemEffectiveVi);
  if (!dayPalace || !hourPalace || !dayStemEffectiveVi || !hourStemEffectiveVi) return null;

  const relationCode = evaluatePalaceElementRelation(dayPalace.elementVi, hourPalace.elementVi);
  const samePalace = dayPalace.palace === hourPalace.palace;

  const dayLabel =
    dayStemVi === 'Giáp' ? `Giáp (ẩn Tuần Thủ ${dayStemEffectiveVi})` : dayStemVi;
  const hourLabel =
    hourStemVi === 'Giáp' ? `Giáp (ẩn Tuần Thủ ${hourStemEffectiveVi})` : hourStemVi;

  let relationLabelVi: string;
  let postureVi: string;
  let baseSummaryVi: string;

  if (relationCode === 'thoi-sinh-nhat') {
    relationLabelVi = 'Thời sinh Nhật';
    postureVi = isNguBatNgoThoi
      ? 'Việc có lực nâng nhưng giờ phạm Ngũ Bất Ngộ — chuẩn bị kỹ, không chốt vội'
      : 'Thuận thế · Việc tự đến thuận lợi, dễ mở khóa';
    baseSummaryVi = `Thời Can ${hourLabel} tại cung ${hourPalace.trigramVi} ${hourPalace.palace} (hành ${hourPalace.elementVi}) tương sinh Nhật Can ${dayLabel} tại cung ${dayPalace.trigramVi} ${dayPalace.palace} (hành ${dayPalace.elementVi}) — sự việc có xu hướng tự tiến tới thuận lợi, ít phải gồng sức.`;
  } else if (relationCode === 'ty-hoa') {
    relationLabelVi = 'Tỷ Hòa';
    postureVi = isNguBatNgoThoi
      ? 'Thế đồng khí nhưng giờ phạm Ngũ Bất Ngộ — giữ nhịp ổn định, tránh ký gấp'
      : 'Đồng thuận · Hai phía dễ tìm tiếng nói chung';
    baseSummaryVi = samePalace
      ? `Nhật Can ${dayLabel} và Thời Can ${hourLabel} đồng cung ${dayPalace.trigramVi} ${dayPalace.palace} (hành ${dayPalace.elementVi}) — sự việc gắn sát bản thân, đôi bên đồng thuận và rõ ràng.`
      : `Nhật Can ${dayLabel} (${dayPalace.trigramVi} ${dayPalace.palace}) và Thời Can ${hourLabel} (${hourPalace.trigramVi} ${hourPalace.palace}) cùng hành ${dayPalace.elementVi} (Tỷ Hòa) — thế cân bằng, thuận phối hợp và giữ tiến độ ổn định.`;
  } else if (relationCode === 'nhat-sinh-thoi') {
    relationLabelVi = 'Nhật sinh Thời';
    postureVi = 'Chủ động bỏ công · Mở lời trước và bám sát tiến độ';
    baseSummaryVi = `Nhật Can ${dayLabel} tại cung ${dayPalace.trigramVi} ${dayPalace.palace} (hành ${dayPalace.elementVi}) sinh Thời Can ${hourLabel} tại cung ${hourPalace.trigramVi} ${hourPalace.palace} (hành ${hourPalace.elementVi}) — bạn cần chủ động bỏ tâm sức, đề xuất trước để thúc đẩy việc thành.`;
  } else if (relationCode === 'nhat-khac-thoi') {
    relationLabelVi = 'Nhật khắc Thời';
    postureVi = 'Nắm thế chủ động · Quyết đoán nhưng tránh ép gấp';
    baseSummaryVi = `Nhật Can ${dayLabel} tại cung ${dayPalace.trigramVi} ${dayPalace.palace} (hành ${dayPalace.elementVi}) khắc Thời Can ${hourLabel} tại cung ${hourPalace.trigramVi} ${hourPalace.palace} (hành ${hourPalace.elementVi}) — người hỏi nắm thế chủ động và kiểm soát được hướng đi, song cần kiên nhẫn gỡ ma sát nhỏ.`;
  } else {
    relationLabelVi = 'Thời khắc Nhật';
    postureVi = 'Thủ thế · Chỉnh nhịp và rà kỹ rủi ro trước khi hành động';
    baseSummaryVi = `Thời Can ${hourLabel} tại cung ${hourPalace.trigramVi} ${hourPalace.palace} (hành ${hourPalace.elementVi}) khắc Nhật Can ${dayLabel} tại cung ${dayPalace.trigramVi} ${dayPalace.palace} (hành ${dayPalace.elementVi}) — sự việc hoặc bối cảnh khách quan tạo áp lực ngược, nhiều trở ngại; nên thủ thế và điều chỉnh nhịp triển khai.`;
  }

  const extras: string[] = [];
  if (dayPalace.isTuanKhong && !dayPalace.isMaXungKhong) {
    extras.push(`Cung Nhật Can (${dayPalace.trigramVi} ${dayPalace.palace}) gặp Tuần Không, nên kiểm chứng kỹ năng lực hiện tại trước khi cam kết.`);
  }
  if (hourPalace.isTuanKhong && !hourPalace.isMaXungKhong) {
    extras.push(`Cung Thời Can (${hourPalace.trigramVi} ${hourPalace.palace}) gặp Tuần Không, tiến độ sự việc dễ chậm hoặc đổi hẹn.`);
  }
  if (isNguBatNgoThoi) {
    extras.push('Giờ đang phạm Ngũ Bất Ngộ Thời nên vẫn cần ưu tiên phòng thủ hơn là mạo hiểm chốt đại sự.');
  }

  return {
    dayStemVi,
    dayStemEffectiveVi,
    dayStemPalace: dayPalace.palace,
    dayStemDirectionVi: dayPalace.directionVi,
    dayStemTrigramVi: dayPalace.trigramVi,
    dayStemElementVi: dayPalace.elementVi,
    hourStemVi,
    hourStemEffectiveVi,
    hourStemPalace: hourPalace.palace,
    hourStemDirectionVi: hourPalace.directionVi,
    hourStemTrigramVi: hourPalace.trigramVi,
    hourStemElementVi: hourPalace.elementVi,
    relationCode,
    relationLabelVi,
    postureVi,
    summaryVi: extras.length > 0 ? `${baseSummaryVi} ${extras.join(' ')}` : baseSummaryVi,
  };
}

function computeNatalLinkage(
  chart: Partial<QimenWasmChart>,
  palaces: readonly QimenPalaceAnalysis[],
  bestDirections: readonly QimenDirectionRecommendation[],
  chuKhachVerdict: QimenChuKhachVerdict | null,
  natalContext?: QimenNatalContext,
): QimenNatalLinkage | null {
  if (!natalContext || natalContext.natalYearStemIndex === undefined) return null;
  const idx = natalContext.natalYearStemIndex;
  if (!Number.isInteger(idx) || idx < 0 || idx > 9) return null;

  const yearStemVi = QIMEN_HEAVENLY_STEMS_VI[idx]!;
  const yearStemEffectiveVi = resolveEffectiveStemOnHeavenPlate(yearStemVi, chart);
  const yearPalace = findHeavenStemPalace(palaces, yearStemEffectiveVi);
  if (!yearPalace || !yearStemEffectiveVi) return null;

  let natalDayStemVi: string | null = null;
  let natalDayStemPalace: number | null = null;
  if (
    natalContext.natalDayStemIndex !== undefined &&
    Number.isInteger(natalContext.natalDayStemIndex) &&
    natalContext.natalDayStemIndex >= 0 &&
    natalContext.natalDayStemIndex <= 9
  ) {
    natalDayStemVi = QIMEN_HEAVENLY_STEMS_VI[natalContext.natalDayStemIndex]!;
    const effNatalDay = resolveEffectiveStemOnHeavenPlate(natalDayStemVi, chart);
    natalDayStemPalace = findHeavenStemPalace(palaces, effNatalDay)?.palace ?? null;
  }

  const hourPalace = chuKhachVerdict
    ? palaces.find((p) => p.palace === chuKhachVerdict.hourStemPalace) ?? null
    : null;

  let relationToEventCode: QimenChuKhachRelationCode | null = null;
  let relationToEventVi = 'Chưa đủ trụ giờ để đối chiếu Niên Mệnh – Thời Can.';
  if (hourPalace) {
    relationToEventCode = evaluatePalaceElementRelation(yearPalace.elementVi, hourPalace.elementVi);
    if (relationToEventCode === 'thoi-sinh-nhat') {
      relationToEventVi = `Thời Can (${hourPalace.trigramVi} · ${hourPalace.elementVi}) tương sinh Niên Mệnh (${yearPalace.trigramVi} · ${yearPalace.elementVi}) — sự việc nâng đỡ bản mệnh, dễ gặp quý nhân.`;
    } else if (relationToEventCode === 'ty-hoa') {
      relationToEventVi = `Niên Mệnh và Thời Can tỷ hòa hành ${yearPalace.elementVi} — nhịp việc hợp bản mệnh, tiến triển êm thuận.`;
    } else if (relationToEventCode === 'nhat-sinh-thoi') {
      relationToEventVi = `Niên Mệnh (${yearPalace.elementVi}) sinh Thời Can (${hourPalace.elementVi}) — bạn cần chủ động dốc sức trước để kéo việc vào quỹ đạo.`;
    } else if (relationToEventCode === 'nhat-khac-thoi') {
      relationToEventVi = `Niên Mệnh (${yearPalace.elementVi}) khắc Thời Can (${hourPalace.elementVi}) — bản mệnh làm chủ được cuộc chơi nhưng nên đi từng bước chắc chắn.`;
    } else {
      relationToEventVi = `Thời Can (${hourPalace.elementVi}) khắc Niên Mệnh (${yearPalace.elementVi}) — việc dễ gây áp lực lên bản mệnh, nên thủ thế và chọn hướng hỗ trợ.`;
    }
  }

  const topDir = bestDirections[0];
  const topPalace = topDir ? palaces.find((p) => p.palace === topDir.palace) ?? null : null;
  let relationToTopDirectionVi = 'Chưa xác định phương cát ưu tiên để đối chiếu Niên Mệnh.';
  if (topPalace && topDir) {
    if (topPalace.palace === yearPalace.palace) {
      relationToTopDirectionVi = `Niên Mệnh trùng ngay phương ưu tiên #1 (hướng ${topDir.directionVi} · Cung ${topDir.trigramVi} ${topDir.palace}) — thiên thời và bản mệnh hội tụ.`;
    } else {
      const topRel = evaluatePalaceElementRelation(yearPalace.elementVi, topPalace.elementVi);
      if (topRel === 'thoi-sinh-nhat') {
        relationToTopDirectionVi = `Phương ưu tiên #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) tương sinh Niên Mệnh (${yearPalace.elementVi}) — rất lợi xuất hành hoặc tọa hướng này.`;
      } else if (topRel === 'ty-hoa') {
        relationToTopDirectionVi = `Phương ưu tiên #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) tỷ hòa Niên Mệnh — dễ tiếp nhận cát khí.`;
      } else if (topRel === 'nhat-sinh-thoi') {
        relationToTopDirectionVi = `Niên Mệnh (${yearPalace.elementVi}) sinh phương ưu tiên #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) — dùng tốt nếu giữ nhịp vừa sức.`;
      } else if (topRel === 'nhat-khac-thoi') {
        relationToTopDirectionVi = `Niên Mệnh (${yearPalace.elementVi}) khắc phương ưu tiên #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) — chủ động xoay chuyển được nhưng cần quyết đoán.`;
      } else {
        const altDir = bestDirections.slice(1).find((d) => {
          const p = palaces.find((x) => x.palace === d.palace);
          if (!p) return false;
          const r = evaluatePalaceElementRelation(yearPalace.elementVi, p.elementVi);
          return r === 'thoi-sinh-nhat' || r === 'ty-hoa';
        });
        relationToTopDirectionVi = altDir
          ? `Phương #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) khắc Niên Mệnh (${yearPalace.elementVi}); có thể ưu tiên hướng ${altDir.directionVi} (${altDir.trigramVi} · ${altDir.score}đ) hợp mệnh hơn.`
          : `Phương #1 (${topDir.directionVi}, hành ${topPalace.elementVi}) khắc Niên Mệnh (${yearPalace.elementVi}) — nên kết hợp giờ thuận hơn hoặc tiến hành nhẹ nhàng.`;
      }
    }
  }

  const dungThan = natalContext.baziDungThanElement ?? null;
  let dungThanAlignmentVi: string;
  if (dungThan) {
    const supportingBest = bestDirections.find((d) => {
      const p = palaces.find((x) => x.palace === d.palace);
      return p && (p.elementVi === dungThan || ELEMENT_GENERATES[p.elementVi] === dungThan);
    });
    if (topPalace && topDir && topPalace.elementVi === dungThan) {
      dungThanAlignmentVi = `Hợp Dụng Thần Bát Tự (${dungThan}): phương ưu tiên #1 ${topDir.directionVi} (${topDir.trigramVi}, hành ${topPalace.elementVi}) đồng hành trực tiếp với Dụng Thần.`;
    } else if (topPalace && topDir && ELEMENT_GENERATES[topPalace.elementVi] === dungThan) {
      dungThanAlignmentVi = `Sinh vượng Dụng Thần Bát Tự (${dungThan}): phương ưu tiên #1 ${topDir.directionVi} (hành ${topPalace.elementVi}) tương sinh trợ lực cho Dụng Thần.`;
    } else if (supportingBest) {
      const sp = palaces.find((x) => x.palace === supportingBest.palace);
      dungThanAlignmentVi = `Dụng Thần Bát Tự là ${dungThan}: trong nhóm hướng cát, ưu tiên hướng ${supportingBest.directionVi} (${supportingBest.trigramVi}, hành ${sp?.elementVi ?? dungThan} · ${supportingBest.score}đ) để cộng hưởng bản mệnh.`;
    } else if (yearPalace.elementVi === dungThan || ELEMENT_GENERATES[yearPalace.elementVi] === dungThan) {
      dungThanAlignmentVi = `Dụng Thần Bát Tự (${dungThan}) được cung Niên Mệnh (${yearPalace.trigramVi} ${yearPalace.palace}, hành ${yearPalace.elementVi}) trợ khí trực tiếp.`;
    } else {
      const bestMatchingAny = [...palaces]
        .filter((p) => p.elementVi === dungThan || ELEMENT_GENERATES[p.elementVi] === dungThan)
        .sort((a, b) => b.score - a.score)[0];
      dungThanAlignmentVi = bestMatchingAny
        ? `Dụng Thần Bát Tự là ${dungThan}: hướng bổ trợ ngũ hành gần nhất trên bàn là ${bestMatchingAny.directionVi} (${bestMatchingAny.trigramVi} ${bestMatchingAny.palace}, ${bestMatchingAny.score}đ).`
        : `Dụng Thần Bát Tự là ${dungThan} — nên ưu tiên giữ nhịp hài hòa theo các phương cát trên bàn.`;
    }
  } else {
    dungThanAlignmentVi =
      'Chưa gắn Dụng Thần Bát Tự (nhập đầy đủ giờ sinh ở hồ sơ để đối chiếu cộng hưởng ngũ hành Dụng Thần).';
  }

  const stemLabel =
    yearStemVi === 'Giáp' ? `Giáp (ẩn Tuần Thủ ${yearStemEffectiveVi})` : yearStemVi;
  const summaryVi = `Niên Mệnh Can ${stemLabel} lạc cung ${yearPalace.trigramVi} ${yearPalace.palace} (hướng ${yearPalace.directionVi}, ${yearPalace.gateVi ?? 'chưa rõ môn'}, ${yearPalace.tierVi} · ${yearPalace.score}đ). ${relationToEventVi}`;

  return {
    yearStemVi,
    yearStemEffectiveVi,
    yearStemPalace: yearPalace.palace,
    yearStemDirectionVi: yearPalace.directionVi,
    yearStemTrigramVi: yearPalace.trigramVi,
    yearStemElementVi: yearPalace.elementVi,
    yearStemTierVi: yearPalace.tierVi,
    yearStemScore: yearPalace.score,
    dayStemVi: natalDayStemVi,
    dayStemPalace: natalDayStemPalace,
    relationToEventCode,
    relationToEventVi,
    relationToTopDirectionVi,
    baziDungThanElement: dungThan,
    dungThanAlignmentVi,
    summaryVi,
  };
}

export function buildQimenClassicalAnalysis(
  qimen: QimenWasmChart | Record<string, unknown>,
  intent: QimenIntent = 'tong-quat',
  natalContext?: QimenNatalContext,
): QimenClassicalAnalysis {
  const resolvedIntent: QimenIntent = VALID_QIMEN_INTENTS.has(intent) ? intent : 'tong-quat';
  const chart = qimen as Partial<QimenWasmChart>;
  const rawPalaces = Array.isArray(chart.palaces) ? chart.palaces : [];
  const outerPalaces = rawPalaces
    .filter((p) => p && typeof p.palace === 'number' && p.palace !== 5)
    .sort((a, b) => a.palace - b.palace);

  const effectiveHourStem = resolveEffectiveHourStem(chart);
  const centerPalace = buildCenterPalaceInfo(rawPalaces, outerPalaces);

  const scored = outerPalaces.map((p) => scoreOuterPalace(p, resolvedIntent, effectiveHourStem));
  const palaces = scored.map((s) => s.analysis);
  const allTamKyDacSu = scored.flatMap((s) => s.tamKyDacSu);

  const khacUngHighlights: QimenKhacUngHighlight[] = [];
  const lucNghiKichHinh: QimenKichHinhItem[] = [];
  const cuuDonHighlights: QimenCuuDonItem[] = [];
  const nhapMoHighlights: QimenNhapMoItem[] = [];

  for (const p of palaces) {
    for (const match of p.khacUngEntries) {
      khacUngHighlights.push({
        ...match,
        palace: p.palace,
        directionVi: p.directionVi,
        trigramVi: p.trigramVi,
      });
    }
    lucNghiKichHinh.push(...p.lucNghiKichHinh);
    cuuDonHighlights.push(...p.cuuDon);
    nhapMoHighlights.push(...p.nhapMo);
  }

  khacUngHighlights.sort((a, b) => {
    const absDiff = Math.abs(b.scoreDelta) - Math.abs(a.scoreDelta);
    if (absDiff !== 0) return absDiff;
    return a.palace - b.palace;
  });

  const structuralPatterns = detectStructuralPatterns(
    chart,
    outerPalaces,
    palaces,
    allTamKyDacSu,
  );

  const sortedDesc = [...palaces].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.palace - b.palace;
  });

  const favorableDesc = sortedDesc.filter((p) => p.score >= 45);
  let bestCount = 2;
  if (favorableDesc.length >= 3 && favorableDesc[2]!.score >= 58) {
    bestCount = 3;
  }
  const bestSource =
    favorableDesc.length >= 2 ? favorableDesc.slice(0, bestCount) : sortedDesc.slice(0, 2);
  const bestSet = new Set(bestSource.map((p) => p.palace));
  const bestDirections = bestSource.map((p) => toRecommendation(p, 'best'));

  const remainingAsc = [...palaces]
    .filter((p) => !bestSet.has(p.palace))
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      return a.palace - b.palace;
    });
  const negativeAsc = remainingAsc.filter((p) => p.score < 45);
  const avoidSource =
    negativeAsc.length >= 2 ? negativeAsc.slice(0, 4) : remainingAsc.slice(0, 2);
  const avoidDirections = avoidSource.map((p) => toRecommendation(p, 'avoid'));

  const juLabel = typeof chart.juLabelVi === 'string' ? chart.juLabelVi : 'Kỳ Môn Độn Giáp';
  const trucPhuVi = chart.trucPhu?.starVi ? `Trực Phù ${chart.trucPhu.starVi}` : '';
  const trucSuVi = chart.trucSu?.gateVi ? `Trực Sử ${chart.trucSu.gateVi}` : '';
  const coreHeader = [juLabel, trucPhuVi, trucSuVi].filter(Boolean).join(' · ');

  const adviceSegments: string[] = [];
  if (structuralPatterns.isNguBatNgoThoi && structuralPatterns.nguBatNgoThoi.warningVi) {
    adviceSegments.push(structuralPatterns.nguBatNgoThoi.warningVi);
  }
  adviceSegments.push(
    `Xét bàn ${coreHeader} (Ký Khôn 2) cho mục đích ${QIMEN_INTENT_LABELS_VI[resolvedIntent]}:`,
  );
  if (bestDirections.length > 0) {
    adviceSegments.push(
      structuralPatterns.isNguBatNgoThoi
        ? `Phương tương đối khá hơn (chỉ nên dùng nếu bất khả kháng): ${formatDirectionList(bestSource, 'best')}.`
        : `Phương cát nên ưu tiên: ${formatDirectionList(bestSource, 'best')}.`,
    );
  }
  if (avoidDirections.length > 0) {
    adviceSegments.push(`Phương bất lợi nên tránh: ${formatDirectionList(avoidSource, 'avoid')}.`);
  }
  if (structuralPatterns.isPhucNgam || structuralPatterns.isPhanNgam) {
    adviceSegments.push(structuralPatterns.summaryVi);
  }
  if (cuuDonHighlights.length > 0) {
    const donList = cuuDonHighlights.map((d) => `${d.nameVi} (${d.directionVi})`).join(', ');
    adviceSegments.push(`Cửu Độn cát cách: ${donList}.`);
  }
  if (lucNghiKichHinh.length > 0) {
    const kichHinhList = lucNghiKichHinh
      .map((k) => `${k.stemVi} tại hướng ${k.directionVi}`)
      .join(', ');
    adviceSegments.push(`Lưu ý Lục Nghi Kích Hình (${kichHinhList}) — hạn chế khởi sự hướng này.`);
  }
  if (khacUngHighlights.length > 0) {
    const topKhacUng = khacUngHighlights
      .slice(0, 3)
      .map((k) => `${k.nameVi} (${k.pair}) ở hướng ${k.directionVi}`)
      .join(', ');
    adviceSegments.push(`Cách cục nổi bật: ${topKhacUng}.`);
  }

  const chuKhachVerdict = computeChuKhachVerdict(
    chart,
    palaces,
    structuralPatterns.isNguBatNgoThoi,
  );
  const natalLinkage = computeNatalLinkage(
    chart,
    palaces,
    bestDirections,
    chuKhachVerdict,
    natalContext,
  );

  return {
    intent: resolvedIntent,
    intentLabelVi: QIMEN_INTENT_LABELS_VI[resolvedIntent],
    centerPalaceConventionVi: 'Ký Khôn 2',
    centerPalace,
    palaces,
    bestDirections,
    avoidDirections,
    khacUngHighlights,
    lucNghiKichHinh,
    cuuDonHighlights,
    nhapMoHighlights,
    structuralPatterns,
    chuKhachVerdict,
    natalLinkage,
    directionalAdviceVi: adviceSegments.join(' '),
  };
}
