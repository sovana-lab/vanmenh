import {
  isValidCivilDate,
  normalizeBirthTemporal,
  resolveLocation,
  type CalendarMode,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { ensureServerDataReady } from './_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { computeServerThienThoi, type ServerThienThoiPayload } from './_lib/thienThoi.js';
import { callQimenWasmFromTemporal } from './_lib/westEngine.js';

export type QimenIntent = 'tong-quat' | 'xuat-hanh' | 'cau-tai' | 'cong-danh' | 'dam-phan';
export type QimenPolarity = 'cat' | 'trung' | 'hung';
export type QimenGateRelationCode = 'hoa' | 'nghia' | 'tiet' | 'mon-buc' | 'che';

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

export interface QimenStructuralPatterns {
  isPhucNgam: boolean;
  isPhanNgam: boolean;
  phucNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
  phanNgamKind: 'none' | 'tinh' | 'mon' | 'toan-ban';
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
  hasTamKy: boolean;
  tamKyStems: string[];
  isTuanKhong: boolean;
  isMaTinh: boolean;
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
  isTuanKhong: boolean;
  isLucNghiKichHinh: boolean;
  summaryVi: string;
}

export interface QimenClassicalAnalysis {
  intent: QimenIntent;
  intentLabelVi: string;
  palaces: QimenPalaceAnalysis[];
  bestDirections: QimenDirectionRecommendation[];
  avoidDirections: QimenDirectionRecommendation[];
  khacUngHighlights: QimenKhacUngHighlight[];
  lucNghiKichHinh: QimenKichHinhItem[];
  structuralPatterns: QimenStructuralPatterns;
  directionalAdviceVi: string;
}

export interface ThienThoiWithQimenResponse extends ServerThienThoiPayload {
  intent: QimenIntent;
  qimen: QimenWasmChart;
  qimenAnalysis: QimenClassicalAnalysis;
}

interface KhacUngSpec {
  nameVi: string;
  polarity: QimenPolarity;
  scoreDelta: number;
  meaningVi: string;
}

const VALID_INTENTS: ReadonlySet<QimenIntent> = new Set([
  'tong-quat',
  'xuat-hanh',
  'cau-tai',
  'cong-danh',
  'dam-phan',
]);

const VALID_CALENDAR_MODES: ReadonlySet<CalendarMode> = new Set([
  'VN_HISTORICAL',
  'VN_UTC7',
  'CN_UTC8',
]);

const INTENT_LABELS_VI: Readonly<Record<QimenIntent, string>> = {
  'tong-quat': 'Tổng quát',
  'xuat-hanh': 'Xuất hành · Di chuyển',
  'cau-tai': 'Cầu tài · Giao dịch',
  'cong-danh': 'Công danh · Thi cử · Yết kiến',
  'dam-phan': 'Đàm phán · Ký kết',
};

const MIN_TIMESTAMP_MS = Date.UTC(1900, 0, 1, 0, 0, 0, 0);
const MAX_TIMESTAMP_MS = Date.UTC(2100, 11, 31, 23, 59, 59, 999);
const MAX_LOCATION_CHARS = 120;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const DATE_YYYY_MM_DD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const TAM_KY_STEMS = new Set(['Ất', 'Bính', 'Đinh']);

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

const KHAC_UNG_TABLE: Readonly<Record<string, KhacUngSpec>> = {
  // Auspicious classical patterns
  'Mậu+Bính': {
    nameVi: 'Thanh Long Phản Thủ',
    polarity: 'cat',
    scoreDelta: 12,
    meaningVi: 'Đại cát: quý nhân tương trợ, mưu sự hanh thông, tiến thoái đều có đường sáng.',
  },
  'Bính+Mậu': {
    nameVi: 'Phi Điểu Điệt Huyệt',
    polarity: 'cat',
    scoreDelta: 12,
    meaningVi: 'Đại cát: chim bay về tổ, công việc thuận thành tự nhiên, lợi cầu tài và cầu danh.',
  },
  'Ất+Bính': {
    nameVi: 'Kỳ Nghi Thuận Toại',
    polarity: 'cat',
    scoreDelta: 11,
    meaningVi: 'Cát cách: Nhật Kỳ hội Nguyệt Kỳ, lợi thăng tiến công danh và giao dịch thuận hòa.',
  },
  'Ất+Đinh': {
    nameVi: 'Kỳ Nghi Tương Tá',
    polarity: 'cat',
    scoreDelta: 10,
    meaningVi: 'Cát cách: văn thư học hành và cộng tác đôi bên đều suôn sẻ, quý nhân nâng đỡ.',
  },
  'Bính+Ất': {
    nameVi: 'Nhật Nguyệt Tịnh Hành',
    polarity: 'cat',
    scoreDelta: 11,
    meaningVi: 'Cát cách: công tư lưỡng lợi, quang minh chính đại, hợp ký kết và mở rộng việc chung.',
  },
  'Đinh+Ất': {
    nameVi: 'Ngọc Nữ Kỳ / Nhân Độn',
    polarity: 'cat',
    scoreDelta: 10,
    meaningVi: 'Cát cách: Tinh Kỳ đắc Nhật Kỳ phụ trợ, lợi mưu lược khéo léo, nhân duyên và cầu tài.',
  },
  'Mậu+Ất': {
    nameVi: 'Thanh Long Hòa Hội',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi: 'Cát cách: Mộc Thổ giao hòa, môn hộ bình an, xuất hành cầu lộc êm ả.',
  },
  'Mậu+Đinh': {
    nameVi: 'Thanh Long Diệu Minh',
    polarity: 'cat',
    scoreDelta: 9,
    meaningVi: 'Cát cách: Hỏa chiếu Giáp Tý, lợi yết kiến quý nhân, văn thư và thăng tiến.',
  },
  'Đinh+Mậu': {
    nameVi: 'Thanh Long Chuyển Quang',
    polarity: 'cat',
    scoreDelta: 9,
    meaningVi: 'Cát cách: chuyển biến theo hướng sáng sủa, đổi mới thuận lợi và có người nâng bước.',
  },
  'Ất+Kỷ': {
    nameVi: 'Nhật Kỳ Nhập Vụ',
    polarity: 'cat',
    scoreDelta: 5,
    meaningVi: 'Cát cách ẩn tàng: Nhật Kỳ gặp Kỷ Thổ dễ có lớp sương mờ, hợp việc kín đáo và cẩn trọng chi tiết.',
  },
  'Quý+Mậu': {
    nameVi: 'Thiên Ất Hội Hợp',
    polarity: 'cat',
    scoreDelta: 7,
    meaningVi: 'Tiểu cát: Mậu Quý hóa hợp, hợp liên kết tài chính và thương lượng ôn hòa.',
  },
  'Đinh+Bính': {
    nameVi: 'Tinh Tùy Nguyệt Chuyển',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi: 'Cát cách: quý nhân văn thư thuận chiều, hợp trình bày ý tưởng và thi cử.',
  },
  'Bính+Đinh': {
    nameVi: 'Tinh Kỳ Chu Tước',
    polarity: 'cat',
    scoreDelta: 8,
    meaningVi: 'Cát cách: quang minh rạng rỡ, lợi giấy tờ, truyền thông và danh tiếng.',
  },

  // Caution / Inauspicious classical patterns
  'Canh+Mậu': {
    nameVi: 'Thiên Ất Phục Cung',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi: 'Hung cách: Canh Kim khắc Giáp Tý Mậu, chủ bách sự khó thành, dễ phải đổi hướng.',
  },
  'Mậu+Canh': {
    nameVi: 'Trực Phù Phi Cung',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi: 'Hung cách: chủ khách bất hòa, dễ hao tài hoặc thay đổi đột ngột về chỗ ở, công việc.',
  },
  'Canh+Bính': {
    nameVi: 'Thái Bạch Nhập Huỳnh',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: dễ phát sinh tranh chấp, áp lực từ bên ngoài hoặc hao tổn bất ngờ.',
  },
  'Bính+Canh': {
    nameVi: 'Huỳnh Nhập Thái Bạch',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi: 'Hung cách: tuy trắc trở có phần rút lui nhưng vẫn hao tổn, tránh va chạm thị phi.',
  },
  'Canh+Kỷ': {
    nameVi: 'Hình Cách',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: dễ vướng tranh tụng, điều khoản hợp đồng bất lợi hoặc thủ tục pháp lý.',
  },
  'Canh+Canh': {
    nameVi: 'Chiến Cách',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: hai Kim tương chiến, dễ xung đột quan điểm và đối đầu trực diện.',
  },
  'Canh+Tân': {
    nameVi: 'Bạch Hổ Can Cách',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi: 'Hung cách: xuất hành dễ gặp trở ngại bất ngờ hoặc rủi ro va chạm xe cộ.',
  },
  'Canh+Nhâm': {
    nameVi: 'Tiểu Cách',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi: 'Hung cách: tin tức chậm trễ, đường xa nhiều trở ngại, mưu sự khó liền mạch.',
  },
  'Canh+Quý': {
    nameVi: 'Đại Cách',
    polarity: 'hung',
    scoreDelta: -14,
    meaningVi: 'Đại hung cách: hành nhân khó tới, kế hoạch dễ đứt gánh hoặc bị ngăn trở lớn.',
  },
  'Tân+Ất': {
    nameVi: 'Bạch Hổ Xương Cuồng',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi: 'Hung cách: nội bộ hoặc gia đạo dễ bất an, nóng nảy dẫn tới hao tán tài vật.',
  },
  'Quý+Đinh': {
    nameVi: 'Đằng Xà Yêu Kiều',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi: 'Hung cách: văn thư rối rắm, dễ gặp thị phi khẩu thiệt và bất an trong lòng.',
  },
  'Đinh+Quý': {
    nameVi: 'Chu Tước Đầu Giang',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: giấy tờ, tin tức dễ thất lạc, đề phòng khẩu thiệt và kiện tụng.',
  },
  'Mậu+Tân': {
    nameVi: 'Thanh Long Chiết Túc',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi: 'Hung cách: dễ gãy gánh giữa đường, hao tài tổn lực nếu hấp tấp cầu lợi.',
  },
  'Quý+Canh': {
    nameVi: 'Thái Bạch Nhập Võng',
    polarity: 'hung',
    scoreDelta: -12,
    meaningVi: 'Hung cách: lao lực bế tắc, dễ vướng rắc rối tự chuốc khó gỡ.',
  },
  'Nhâm+Kỷ': {
    nameVi: 'Phản Ngâm Xà Hình',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: sự việc dễ đảo lộn, nội tâm nghi hoặc, khó giữ ổn định.',
  },
  'Kỷ+Nhâm': {
    nameVi: 'Địa Võng Cao Trương',
    polarity: 'hung',
    scoreDelta: -13,
    meaningVi: 'Hung cách: thế cục tù túng như vướng lưới, dễ gặp tiểu nhân cản trở.',
  },
  'Đinh+Tân': {
    nameVi: 'Chu Tước Nhập Ngục',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi: 'Hung cách: giấy tờ hoặc lời nói dễ bị kìm kẹp, cần kiểm tra kỹ điều khoản.',
  },
  'Tân+Kỷ': {
    nameVi: 'Nhập Ngục Tự Hình',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi: 'Hung cách: tự gây áp lực hoặc vướng bẫy sai sót chủ quan.',
  },
  'Bính+Quý': {
    nameVi: 'Hoa Cái Bột',
    polarity: 'hung',
    scoreDelta: -10,
    meaningVi: 'Hung cách: âm dương xung khắc, dễ gặp thị phi và rối rắm bất ngờ.',
  },
  'Tân+Mậu': {
    nameVi: 'Khốn Long Bị Thương',
    polarity: 'hung',
    scoreDelta: -11,
    meaningVi: 'Hung cách: dễ tổn tài hoặc vướng kiện cáo vì nóng vội đầu tư.',
  },
};

const KICH_HINH_RULES: Readonly<
  Record<string, { palace: number; xunVi: string; warningVi: string }>
> = {
  Mậu: {
    palace: 3,
    xunVi: 'Giáp Tý Mậu',
    warningVi: 'Lục Nghi Kích Hình tại cung Chấn (Đông): Tý–Mão tương hình, dễ hao tài và trắc trở khởi sự.',
  },
  Kỷ: {
    palace: 2,
    xunVi: 'Giáp Tuất Kỷ',
    warningVi: 'Lục Nghi Kích Hình tại cung Khôn (Tây Nam): Tuất–Mùi tương hình, dễ nảy sinh cố chấp và thị phi.',
  },
  Canh: {
    palace: 8,
    xunVi: 'Giáp Thân Canh',
    warningVi: 'Lục Nghi Kích Hình tại cung Cấn (Đông Bắc): Dần–Thân tương xung hình, trở ngại nặng khi tiến hành.',
  },
  Tân: {
    palace: 9,
    xunVi: 'Giáp Ngọ Tân',
    warningVi: 'Lục Nghi Kích Hình tại cung Ly (Nam): Ngọ–Ngọ tự hình, dễ tự làm khó mình hoặc vướng sai sót.',
  },
  Nhâm: {
    palace: 4,
    xunVi: 'Giáp Thìn Nhâm',
    warningVi: 'Lục Nghi Kích Hình tại cung Tốn (Đông Nam): Thìn–Thìn tự hình, công việc dễ trì trệ vướng mắc.',
  },
  Quý: {
    palace: 4,
    xunVi: 'Giáp Dần Quý',
    warningVi: 'Lục Nghi Kích Hình tại cung Tốn (Đông Nam): Dần–Tỵ tương hình, dễ gặp áp lực và bất hòa.',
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
): QimenKhacUngMatch | null {
  if (!heavenStem || !earthStem) return null;
  const pair = `${heavenStem}+${earthStem}`;
  const spec = KHAC_UNG_TABLE[pair];
  if (!spec) return null;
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

function detectStructuralPatterns(
  chart: Partial<QimenWasmChart>,
  outerPalaces: readonly QimenWasmPalace[],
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
      const opp = byPalace.get(OPPOSITE_PALACE[p.palace] ?? -1);
      return Boolean(p.heavenStemVi && opp?.earthStemVi && p.heavenStemVi === opp.earthStemVi);
    });

  const allOuterGatesOpposite =
    hasAllOuter &&
    outerPalaces.every((p) => {
      const oppPalace = OPPOSITE_PALACE[p.palace];
      return Boolean(p.gateId && oppPalace && p.gateId === HOME_GATE_BY_PALACE[oppPalace]);
    });

  const trucPhuOrigin = chart.trucPhu?.originPalace;
  const trucPhuTarget = chart.trucPhu?.targetPalace;
  const trucSuOrigin = chart.trucSu?.originPalace;
  const trucSuTarget = chart.trucSu?.targetPalace;

  const isTinhPhucNgam =
    (trucPhuOrigin !== undefined && trucPhuOrigin === trucPhuTarget) || allOuterStemsMatch;
  const isMonPhucNgam =
    (trucSuOrigin !== undefined && trucSuOrigin === trucSuTarget) || allOuterGatesAtHome;
  const isPhucNgam = isTinhPhucNgam || isMonPhucNgam;

  const isTinhPhanNgam =
    (trucPhuOrigin !== undefined &&
      trucPhuTarget !== undefined &&
      OPPOSITE_PALACE[trucPhuOrigin] === trucPhuTarget) ||
    allOuterStemsOpposite;
  const isMonPhanNgam =
    (trucSuOrigin !== undefined &&
      trucSuTarget !== undefined &&
      OPPOSITE_PALACE[trucSuOrigin] === trucSuTarget) ||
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

  const labelsVi: string[] = [];
  const summaryParts: string[] = [];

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

  return {
    isPhucNgam,
    isPhanNgam,
    phucNgamKind,
    phanNgamKind,
    labelsVi,
    summaryVi:
      summaryParts.length > 0
        ? summaryParts.join(' ')
        : 'Cục thế vận chuyển thông suốt, không phạm Phục Ngâm hay Phản Ngâm.',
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
): QimenPalaceAnalysis {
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
      reasonsVi.push(`${palace.gateVi} cát môn hợp việc ${INTENT_LABELS_VI[intent].toLowerCase()}`);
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

  // 3. Thập Can Khắc Ứng (primary + carried)
  const khacUng = matchKhacUng(palace.heavenStemVi, palace.earthStemVi, 'heaven');
  const carriedKhacUng = matchKhacUng(
    palace.carriedHeavenStemVi,
    palace.earthStemVi,
    'carried',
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
    score += intent === 'cong-danh' ? 8 : 6;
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
  if (intent === 'cong-danh' && deityId === 'truc-phu') deityDelta += 6;
  if (intent === 'dam-phan') {
    if (deityId === 'luc-hop') deityDelta += 8;
    else if (deityId === 'thai-am') deityDelta += 6;
    else if (deityId === 'dang-xa') deityDelta -= 5;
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
  if (intent === 'cong-danh' && (starId === 'thien-phu' || starId === 'thien-tam')) {
    starDelta += 5;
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
  if (intent === 'xuat-hanh' && palace.isMaTinh) {
    const isAuspiciousGate = gateId === 'khai-mon' || gateId === 'huu-mon' || gateId === 'sinh-mon';
    score += isAuspiciousGate ? 4 : -2;
    reasonsVi.push(isAuspiciousGate ? 'Dịch Mã kích hoạt cát môn, lợi xuất hành' : 'Dịch Mã lâm cung, hành trình biến động');
  }

  // 8. Lục Nghi Kích Hình
  const lucNghiKichHinh = detectPalaceKichHinh(palace);
  if (lucNghiKichHinh.length > 0) {
    score -= 14 * lucNghiKichHinh.length;
    for (const kh of lucNghiKichHinh) {
      reasonsVi.push(`Phạm Lục Nghi Kích Hình (${kh.stemVi})`);
    }
  }

  // 9. Tuần Không
  if (palace.isTuanKhong) {
    score -= 10;
    reasonsVi.push('Cung lâm Tuần Không (khí lực suy giảm)');
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const { polarity, tierVi } = classifyScore(clampedScore);

  return {
    palace: palace.palace,
    directionVi: palace.directionVi,
    trigramVi: palace.trigramVi,
    elementVi: palace.elementVi,
    heavenStemVi: palace.heavenStemVi,
    earthStemVi: palace.earthStemVi,
    carriedHeavenStemVi: palace.carriedHeavenStemVi,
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
    hasTamKy: tamKyStems.length > 0,
    tamKyStems,
    isTuanKhong: palace.isTuanKhong,
    isMaTinh: palace.isMaTinh,
    isTrucPhu: palace.isTrucPhu,
    isTrucSu: palace.isTrucSu,
    score: clampedScore,
    polarity,
    tierVi,
    reasonsVi,
  };
}

function toRecommendation(
  p: QimenPalaceAnalysis,
  kind: 'best' | 'avoid',
): QimenDirectionRecommendation {
  const khacUngNamesVi = p.khacUngEntries.map((m) => m.nameVi);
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
    isTuanKhong: p.isTuanKhong,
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
      const tag = matchingKhacUng
        ? matchingKhacUng.nameVi
        : kind === 'best'
          ? p.hasTamKy
            ? `Tam Kỳ ${p.tamKyStems.join('/')}`
            : p.deityVi
          : p.isLucNghiKichHinh
            ? 'Kích Hình'
            : p.isTuanKhong
              ? 'Tuần Không'
              : null;
      return `${p.directionVi} (${p.gateVi ?? p.trigramVi}${tag ? `, ${tag}` : ''} · ${p.score}đ)`;
    })
    .join('; ');
}

export function buildQimenClassicalAnalysis(
  qimen: QimenWasmChart | Record<string, unknown>,
  intent: QimenIntent = 'tong-quat',
): QimenClassicalAnalysis {
  const resolvedIntent: QimenIntent = VALID_INTENTS.has(intent) ? intent : 'tong-quat';
  const chart = qimen as Partial<QimenWasmChart>;
  const rawPalaces = Array.isArray(chart.palaces) ? chart.palaces : [];
  const outerPalaces = rawPalaces
    .filter((p) => p && typeof p.palace === 'number' && p.palace !== 5)
    .sort((a, b) => a.palace - b.palace);

  const palaces = outerPalaces.map((p) => scoreOuterPalace(p, resolvedIntent));

  const khacUngHighlights: QimenKhacUngHighlight[] = [];
  const lucNghiKichHinh: QimenKichHinhItem[] = [];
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
  }

  khacUngHighlights.sort((a, b) => {
    const absDiff = Math.abs(b.scoreDelta) - Math.abs(a.scoreDelta);
    if (absDiff !== 0) return absDiff;
    return a.palace - b.palace;
  });

  const structuralPatterns = detectStructuralPatterns(chart, outerPalaces);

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
  adviceSegments.push(
    `Xét bàn ${coreHeader} cho mục đích ${INTENT_LABELS_VI[resolvedIntent]}:`,
  );
  if (bestDirections.length > 0) {
    adviceSegments.push(`Phương cát nên ưu tiên: ${formatDirectionList(bestSource, 'best')}.`);
  }
  if (avoidDirections.length > 0) {
    adviceSegments.push(`Phương bất lợi nên tránh: ${formatDirectionList(avoidSource, 'avoid')}.`);
  }
  if (structuralPatterns.isPhucNgam || structuralPatterns.isPhanNgam) {
    adviceSegments.push(structuralPatterns.summaryVi);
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

  return {
    intent: resolvedIntent,
    intentLabelVi: INTENT_LABELS_VI[resolvedIntent],
    palaces,
    bestDirections,
    avoidDirections,
    khacUngHighlights,
    lucNghiKichHinh,
    structuralPatterns,
    directionalAdviceVi: adviceSegments.join(' '),
  };
}

interface ParsedQimenRequestParams {
  intent: QimenIntent;
  timestampMs: number | undefined;
  dateParts: { year: number; month: number; day: number } | undefined;
  timeParts: { hour: number; minute: number } | undefined;
  location: string;
  calendarMode: CalendarMode;
}

function validateAndParseRequestParams(raw: {
  intent?: unknown;
  timestampMs?: unknown;
  date?: unknown;
  time?: unknown;
  location?: unknown;
  calendarMode?: unknown;
  timestampFromQuery: boolean;
}): { ok: true; data: ParsedQimenRequestParams } | { ok: false; response: Response } {
  // 1. intent
  let intent: QimenIntent = 'tong-quat';
  if (raw.intent !== undefined) {
    if (typeof raw.intent !== 'string') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'intent' phải là chuỗi hợp lệ (tong-quat, xuat-hanh, cau-tai, cong-danh, dam-phan).",
        ),
      };
    }
    const trimmedIntent = raw.intent.trim();
    if (!VALID_INTENTS.has(trimmedIntent as QimenIntent)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Giá trị 'intent' không hợp lệ. Chỉ chấp nhận: tong-quat, xuat-hanh, cau-tai, cong-danh, dam-phan.",
        ),
      };
    }
    intent = trimmedIntent as QimenIntent;
  }

  // 2. timestampMs
  let timestampMs: number | undefined;
  if (raw.timestampMs !== undefined) {
    let parsedTs: number;
    if (raw.timestampMs === null) {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'timestampMs' phải là số nguyên hợp lệ."),
      };
    }
    if (raw.timestampMs !== '' && raw.timestampFromQuery && typeof raw.timestampMs === 'string') {
      const trimmedTs = raw.timestampMs.trim();
      if (!/^-?\d+$/.test(trimmedTs)) {
        return {
          ok: false,
          response: errorResponse(400, 'VALIDATION_ERROR', "Tham số 'timestampMs' phải là số nguyên UTC hợp lệ."),
        };
      }
      parsedTs = Number(trimmedTs);
    } else if (typeof raw.timestampMs === 'number') {
      parsedTs = raw.timestampMs;
    } else {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'timestampMs' phải là số nguyên hợp lệ."),
      };
    }

    if (
      !Number.isFinite(parsedTs) ||
      !Number.isInteger(parsedTs) ||
      !Number.isSafeInteger(parsedTs) ||
      parsedTs < MIN_TIMESTAMP_MS ||
      parsedTs > MAX_TIMESTAMP_MS
    ) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          'Mốc timestampMs phải nằm trong khoảng năm 1900–2100 UTC.',
        ),
      };
    }
    timestampMs = parsedTs;
  }

  // 3. date
  let dateParts: { year: number; month: number; day: number } | undefined;
  if (raw.date !== undefined) {
    if (typeof raw.date !== 'string') {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'date' phải là chuỗi định dạng YYYY-MM-DD."),
      };
    }
    const trimmedDate = raw.date.trim();
    const match = DATE_YYYY_MM_DD_RE.exec(trimmedDate);
    if (!match) {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'date' phải đúng định dạng YYYY-MM-DD."),
      };
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1900 || year > 2100 || !isValidCivilDate(year, month, day)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          'Ngày Dương lịch không hợp lệ hoặc nằm ngoài phạm vi 1900–2100.',
        ),
      };
    }
    dateParts = { year, month, day };
  }

  // 4. time
  let timeParts: { hour: number; minute: number } | undefined;
  if (raw.time !== undefined) {
    if (typeof raw.time !== 'string') {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'time' phải là chuỗi định dạng HH:MM."),
      };
    }
    const trimmedTime = raw.time.trim();
    const match = TIME_HH_MM_RE.exec(trimmedTime);
    if (!match) {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'time' phải đúng định dạng HH:MM (00:00–23:59)."),
      };
    }
    timeParts = { hour: Number(match[1]), minute: Number(match[2]) };
  }

  // 5. location
  let location = 'Hà Nội';
  if (raw.location !== undefined) {
    if (typeof raw.location !== 'string' || CONTROL_CHAR_RE.test(raw.location)) {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'location' chứa ký tự không hợp lệ."),
      };
    }
    const trimmedLoc = raw.location.trim();
    if (!trimmedLoc || trimmedLoc.length > MAX_LOCATION_CHARS) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          `Địa danh phải có độ dài từ 1 đến ${MAX_LOCATION_CHARS} ký tự.`,
        ),
      };
    }
    location = trimmedLoc;
  }

  // 6. calendarMode
  let calendarMode: CalendarMode = 'VN_HISTORICAL';
  if (raw.calendarMode !== undefined) {
    if (typeof raw.calendarMode !== 'string') {
      return {
        ok: false,
        response: errorResponse(400, 'VALIDATION_ERROR', "Trường 'calendarMode' phải là chuỗi hợp lệ."),
      };
    }
    const trimmedMode = raw.calendarMode.trim();
    if (!VALID_CALENDAR_MODES.has(trimmedMode as CalendarMode)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'calendarMode' chỉ chấp nhận: VN_HISTORICAL, VN_UTC7, CN_UTC8.",
        ),
      };
    }
    calendarMode = trimmedMode as CalendarMode;
  }

  return {
    ok: true,
    data: {
      intent,
      timestampMs,
      dateParts,
      timeParts,
      location,
      calendarMode,
    },
  };
}

function normalizeInstantForLocation(
  instantMs: number,
  location: string,
  calendarMode: CalendarMode,
): NormalizedBirthTemporal {
  const initialOffsetMs = calendarMode === 'CN_UTC8' ? 28_800_000 : 25_200_000;
  const wallFromMs = (ms: number) => {
    const d = new Date(ms);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour: d.getUTCHours(),
      minute: d.getUTCMinutes(),
      second: d.getUTCSeconds(),
    };
  };

  const first = normalizeBirthTemporal({
    ...wallFromMs(instantMs + initialOffsetMs),
    location,
    calendarMode,
  });

  const resolvedOffsetMs = first.timezone.utcOffsetSeconds * 1000;
  if (resolvedOffsetMs === initialOffsetMs) {
    return first;
  }
  return normalizeBirthTemporal({
    ...wallFromMs(instantMs + resolvedOffsetMs),
    location,
    calendarMode,
  });
}

function resolveThienThoiAndTemporal(params: ParsedQimenRequestParams): {
  thienThoi: ServerThienThoiPayload;
  temporal: NormalizedBirthTemporal;
} {
  // Verify location cleanly via sovana-geo-time before computing
  resolveLocation(params.location);

  if (params.dateParts) {
    const hour = params.timeParts?.hour ?? 12;
    const minute = params.timeParts?.minute ?? 0;
    const temporal = normalizeBirthTemporal({
      year: params.dateParts.year,
      month: params.dateParts.month,
      day: params.dateParts.day,
      hour,
      minute,
      location: params.location,
      calendarMode: params.calendarMode,
    });
    const thienThoi = computeServerThienThoi(temporal.trueSolarTime.instantUnixMs);
    return { thienThoi, temporal };
  }

  if (params.timestampMs === undefined && params.timeParts) {
    const nowThienThoi = computeServerThienThoi(Date.now());
    const dateMatch = DATE_YYYY_MM_DD_RE.exec(nowThienThoi.solarDate);
    if (dateMatch) {
      const temporal = normalizeBirthTemporal({
        year: Number(dateMatch[1]),
        month: Number(dateMatch[2]),
        day: Number(dateMatch[3]),
        hour: params.timeParts.hour,
        minute: params.timeParts.minute,
        location: params.location,
        calendarMode: params.calendarMode,
      });
      const thienThoi = computeServerThienThoi(temporal.trueSolarTime.instantUnixMs);
      return { thienThoi, temporal };
    }
  }

  const targetMs = params.timestampMs ?? Date.now();
  const thienThoi = computeServerThienThoi(targetMs);
  const temporal =
    params.location === 'Hà Nội' &&
    params.calendarMode === 'VN_HISTORICAL' &&
    thienThoi.temporal !== null
      ? thienThoi.temporal
      : normalizeInstantForLocation(targetMs, params.location, params.calendarMode);

  return { thienThoi, temporal };
}

function isKnownValidationError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message;
  return (
    msg.startsWith('Unable to resolve Vietnam location') ||
    msg.startsWith('Invalid location') ||
    msg.startsWith('Invalid calendarMode') ||
    msg.startsWith('Invalid civil') ||
    msg.startsWith('Location coordinates') ||
    msg.startsWith('Timestamp ')
  );
}

async function handleQimenRequest(params: ParsedQimenRequestParams): Promise<Response> {
  try {
    await ensureServerDataReady();
    const { thienThoi, temporal } = resolveThienThoiAndTemporal(params);
    const qimen = callQimenWasmFromTemporal(temporal) as unknown as QimenWasmChart;
    const qimenAnalysis = buildQimenClassicalAnalysis(qimen, params.intent);
    const payload: ThienThoiWithQimenResponse = {
      ...thienThoi,
      temporal,
      intent: params.intent,
      qimen,
      qimenAnalysis,
    };
    return jsonResponse(payload);
  } catch (err) {
    if (isKnownValidationError(err)) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Không thể phân giải địa danh hoặc mốc thời gian đầu vào.',
      );
    }
    return errorResponse(
      500,
      'INTERNAL_ERROR',
      'Không thể tính toán Thiên Thời và Kỳ Môn từ dữ liệu đầu vào.',
    );
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') {
      return methodNotAllowed(['GET', 'POST']);
    }

    if (request.method === 'POST') {
      const originErr = enforceSameOriginForWebUi(request);
      if (originErr) return originErr;
      const limited = await checkRateLimitAsync(request, 'thien-thoi');
      if (limited) return limited;

      const bodyCheck = await readJsonBody(request, 16 * 1024);
      if (!bodyCheck.ok) return bodyCheck.response;

      const parsed = validateAndParseRequestParams({
        intent: bodyCheck.data.intent,
        timestampMs: bodyCheck.data.timestampMs,
        date: bodyCheck.data.date,
        time: bodyCheck.data.time,
        location: bodyCheck.data.location,
        calendarMode: bodyCheck.data.calendarMode,
        timestampFromQuery: false,
      });
      if (!parsed.ok) return parsed.response;

      return handleQimenRequest(parsed.data);
    }

    // GET
    const limited = await checkRateLimitAsync(request, 'thien-thoi');
    if (limited) return limited;

    let url: URL;
    try {
      url = new URL(request.url, 'http://localhost');
    } catch {
      return errorResponse(400, 'INVALID_URL', 'URL truy vấn không hợp lệ.');
    }

    const includeQimenParam = url.searchParams.get('includeQimen');
    if (includeQimenParam !== '1' && includeQimenParam !== 'true') {
      try {
        await ensureServerDataReady();
        return jsonResponse(computeServerThienThoi(Date.now()));
      } catch {
        return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tính toán Thiên Thời hiện tại.');
      }
    }

    const parsed = validateAndParseRequestParams({
      intent: url.searchParams.has('intent') ? url.searchParams.get('intent') : undefined,
      timestampMs: url.searchParams.has('timestampMs')
        ? url.searchParams.get('timestampMs')
        : undefined,
      date: url.searchParams.has('date') ? url.searchParams.get('date') : undefined,
      time: url.searchParams.has('time') ? url.searchParams.get('time') : undefined,
      location: url.searchParams.has('location') ? url.searchParams.get('location') : undefined,
      calendarMode: url.searchParams.has('calendarMode')
        ? url.searchParams.get('calendarMode')
        : undefined,
      timestampFromQuery: true,
    });
    if (!parsed.ok) return parsed.response;

    return handleQimenRequest(parsed.data);
  },
};
