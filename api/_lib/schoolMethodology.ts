/**
 * Deterministic 3-School Methodology Engine & Sharp Signals Extractor.
 *
 * Strictly isolates the three Zi Wei Dou Shu traditions:
 *  - `nam-phai` (Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang + Vòng Thái Tuế Thiên Lương)
 *  - `toan-thu` (Tử Vi Đẩu Số Toàn Thư — Trần Đoàn / La Hồng Tiên)
 *  - `bac-phai-phi-tinh` (Bắc Phái Phi Tinh Tứ Hóa — 18 tinh diệu thuần khiết)
 *
 * Zero-PII, zero `/100` scores, zero cross-school contamination.
 */
import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import type {
  ChartIR,
  GengSihuaVariant,
  ZiweiChartIR,
  ZiweiMultiLayerSihuaIR,
  ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import type { SolverReportIR } from 'sovana-solver';
import type { BaziStrengthAssessment } from './expertScoring.js';

export type ZiweiSchoolId = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';

export type SharpSignalChapterId =
  | 'ban-than'
  | 'nghe'
  | 'tai-dien'
  | 'tinh-cam'
  | 'tat-ach'
  | 'theo-nam';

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

export interface WebNamPhaiThaiTueGroup {
  groupNameVi: string;
  menhRoleVi: string;
  plainMeaningVi: string;
  keyPointsVi: string[];
}

export interface WebBacPhaiSinhNienItem {
  code: 'A' | 'B' | 'C' | 'D';
  transform: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  starName: string;
  palaceNameVi: string;
  meaningVi: string;
}

export interface WebBacPhaiFlightItem {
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

export interface WebBacPhaiSelfTransformItem {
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
  namPhaiThaiTueGroup?: WebNamPhaiThaiTueGroup;
  bacPhaiSinhNien?: WebBacPhaiSinhNienItem[];
  bacPhaiFlights?: WebBacPhaiFlightItem[];
  bacPhaiSelfTransforms?: WebBacPhaiSelfTransformItem[];
  tamTaiNoteVi?: string;
}

export interface WebSharpSignal {
  id: string;
  titleVi: string;
  evidenceVi: string;
  plainHookVi: string;
  keyPointsVi?: string[];
  anchorTagVi: string;
  recommendedChapterId: SharpSignalChapterId;
  tone: 'positive' | 'caution' | 'neutral';
}

export interface SchoolProfileMeta {
  school: ZiweiSchoolId;
  labelVi: string;
  shortLabelVi: string;
  lineageVi: string;
  corePrincipleVi: string;
  focusTagsVi: readonly string[];
  excludedConceptsVi: readonly string[];
}

export const SCHOOL_PROFILES: Readonly<Record<ZiweiSchoolId, SchoolProfileMeta>> = {
  'nam-phai': {
    school: 'nam-phai',
    labelVi: 'Tử Vi Nam Phái (Tân Biên)',
    shortLabelVi: 'Nam Phái',
    lineageVi: 'Vân Đằng Thái Thứ Lang (Tân Biên 1956) · Phối chiếu Vòng Thái Tuế cụ Thiên Lương',
    corePrincipleVi:
      'Luận tinh hệ tổng hợp theo Mệnh–Thân, Cục–Mệnh, 4 thế cục Vòng Thái Tuế, ngũ bậc Miếu–Vượng–Đắc–Bình–Hãm, Tuần–Triệt và Tam Phương Tứ Chính.',
    focusTagsVi: [
      'Mệnh–Thân & Cục–Mệnh',
      '4 thế cục Vòng Thái Tuế',
      'Tuần Trung & Triệt Lộ',
      'Miếu / Vượng / Đắc / Bình / Hãm',
      'Tam Phương Tứ Chính & Giáp Cung',
    ],
    excludedConceptsVi: [
      'Sinh Niên A/B/C/D',
      'Cung Can Phi Hóa',
      'Tự Hóa Ly Tâm / Hướng Tâm',
      'Lai Nhân Cung',
    ],
  },
  'toan-thu': {
    school: 'toan-thu',
    labelVi: 'Tử Vi Đẩu Số Toàn Thư (Cổ Điển)',
    shortLabelVi: 'Toàn Thư',
    lineageVi: 'Trần Đoàn · La Hồng Tiên biên tập (Minh bản Gia Tĩnh 1550)',
    corePrincipleVi:
      'Tiên minh cách cục, thứ khán chúng tinh — định Cổ Cách Cục và điều kiện thành/phá cách, đối chiếu Phú cổ xác thực, độ sáng chính tinh và Sinh Niên Tứ Hóa.',
    focusTagsVi: [
      'Cổ Cách Cục (Thành / Phá cách)',
      'Phú cổ Hán tự · Hán-Việt',
      'Đối cung thể–dụng & Tam hợp',
      'Cục–Mệnh & Chính tinh Miếu/Hãm',
      'Sinh Niên Tứ Hóa cổ bản',
    ],
    excludedConceptsVi: [
      '4 nhóm Vòng Thái Tuế kiểu Nam Phái',
      'Cung Can Phi Hóa',
      'Tự Hóa Ly Tâm / Hướng Tâm',
      'Ký hiệu A/B/C/D',
    ],
  },
  'bac-phai-phi-tinh': {
    school: 'bac-phai-phi-tinh',
    labelVi: 'Bắc Phái Phi Tinh Tứ Hóa',
    shortLabelVi: 'Bắc Phái',
    lineageVi: 'Khâm Thiên Môn · Lương Nhược Du · Hà Lạc Phi Tinh',
    corePrincipleVi:
      'Thuần 18 tinh diệu cốt lõi (14 Chính tinh + Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc), lấy Cung vị làm Thể, Tứ Hóa A/B/C/D làm Dụng, lần mạch Cung Can Phi Hóa, Tự Hóa Ly/Hướng Tâm và Tam Tài ứng kỳ.',
    focusTagsVi: [
      'Thuần 18 tinh diệu',
      'Sinh Niên Tứ Hóa A/B/C/D',
      'Cung Can Phi Hóa (Ngã / Tha Cung)',
      'Tự Hóa Ly Tâm (→) & Hướng Tâm (←)',
      'Thể – Dụng Tam Tài',
    ],
    excludedConceptsVi: [
      'Độ sáng Miếu/Vượng/Đắc/Hãm',
      'Tuần Trung & Triệt Lộ',
      'Vòng Thái Tuế / Tràng Sinh / Bác Sỹ',
      'Tạp tinh & Lục Sát ngoài 18 sao',
    ],
  },
};

const BRANCHES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

const STEMS_VI = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
] as const;

const BAC_PHAI_18_CORE_STARS: ReadonlySet<string> = new Set([
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

const BAC_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  Giáp: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  Ất: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  Bính: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  Đinh: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  Mậu: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  Kỷ: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  Canh: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  Tân: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  Nhâm: ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  Quý: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

const BAC_PHAI_CANH_VARIANTS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  'duong-vu-am-dong': ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  'duong-vu-dong-am': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
  'duong-vu-phu-dong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Đồng'],
  'duong-vu-phu-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Tướng'],
  'duong-vu-dong-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thiên Tướng'],
};

const NGA_CUNG_SET: ReadonlySet<string> = new Set([
  'Mệnh',
  'Tài Bạch',
  'Quan Lộc',
  'Điền Trạch',
  'Tật Ách',
  'Phúc Đức',
]);

const TU_MO_BRANCHES: ReadonlySet<number> = new Set([1, 4, 7, 10]);

const SIHUA_META: ReadonlyArray<{
  code: 'A' | 'B' | 'C' | 'D';
  transform: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  fullVi: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
  natalMeaningVi: string;
}> = [
  {
    code: 'A',
    transform: 'Lộc',
    fullVi: 'Hóa Lộc',
    natalMeaningVi: 'Nhân duyên khởi phát, nguồn lực cởi mở và cơ hội dễ lưu thông.',
  },
  {
    code: 'B',
    transform: 'Quyền',
    fullVi: 'Hóa Quyền',
    natalMeaningVi: 'Lực thực thi chủ động, bản lĩnh gánh vác và sức bật kiểm soát.',
  },
  {
    code: 'C',
    transform: 'Khoa',
    fullVi: 'Hóa Khoa',
    natalMeaningVi: 'Danh tiếng, quý nhân điều hòa, tư duy mạch lạc và năng lực hóa giải.',
  },
  {
    code: 'D',
    transform: 'Kỵ',
    fullVi: 'Hóa Kỵ',
    natalMeaningVi: 'Điểm chốt nhân quả, nơi dồn tâm sức trách nhiệm hoặc dễ vướng bận nhất.',
  },
];

const PRIORITY_FLIGHT_PALACES = [
  'Mệnh',
  'Quan Lộc',
  'Tài Bạch',
  'Phu Thê',
  'Phúc Đức',
] as const;

const DISPUTED_TOAN_THU_PATTERN_IDS: ReadonlySet<string> = new Set([
  'VM-TT-014',
  'VM-TT-028',
  'VM-TT-031',
  'VM-TT-032',
  'VM-TT-035',
]);

/**
 * Verbatim classical Phú excerpts verified against `docs/research/toan-thu-classical-methodology.md`
 * (sourced directly from `zh_ziwei_doushu_quanshu.md`).
 */
const VERIFIED_TOAN_THU_QUOTES = {
  cotTuyFirst: {
    titleVi: 'Định cách trước, xét sao sau',
    sourceVi: 'Đẩu Số Cốt Tủy Phú (Toàn Thư Q.1, L606)',
    hanzi: '先明格局，次看眾星。',
    hanViet: 'Tiên minh cách cục, thứ khán chúng tinh.',
    meaningVi: 'Phải nắm bức tranh cấu trúc lớn trước khi đi vào từng chi tiết sao lẻ.',
  },
  cotTuyPhucDi: {
    titleVi: 'Phúc–Di và trục Thể–Dụng',
    sourceVi: 'Đẩu Số Cốt Tủy Phú (Toàn Thư Q.1, L609)',
    hanzi: '第一先看福德，再三細考遷移，分對宮之體用，定三合之源流。',
    hanViet: 'Đệ nhất tiên khán Phúc Đức, tái tam tế khảo Thiên Di, phân đối cung chi thể dụng, định tam hợp chi nguyên lưu.',
    meaningVi: 'Khi luận sâu, luôn đọc kèm đời sống tinh thần (Phúc), môi trường bên ngoài (Di), trục xung chiếu (thể–dụng) và tam hợp.',
  },
  thaiViMieuVuong: {
    titleVi: 'Sao sáng vẫn xét sinh khắc chế hóa',
    sourceVi: 'Thái Vi Phú (Toàn Thư Q.1, L136)',
    hanzi: '星臨廟旺，再觀生剋之機。命坐強宮，細察制化之理。',
    hanViet: 'Tinh lâm miếu vượng, tái quan sinh khắc chi cơ. Mệnh tọa cường cung, tế sát chế hóa chi lý.',
    meaningVi: 'Sao sáng hay cung mạnh chưa đủ để kết luận tốt; vẫn phải xem ngũ hành và cách sao hóa giải lẫn nhau.',
  },
  thaiViLocXung: {
    titleVi: 'Cát xứ tàng hung khi Lộc phùng xung phá',
    sourceVi: 'Thái Vi Phú (Toàn Thư Q.1, L134)',
    hanzi: '祿逢沖破，吉處藏凶。馬遇空亡，終身奔走。',
    hanViet: 'Lộc phùng xung phá, cát xứ tàng hung. Mã ngộ không vong, chung thân bôn tẩu.',
    meaningVi: 'Cơ hội tài lộc đến kèm điểm hao hụt thì đừng vội chủ quan; di chuyển nhiều mà thiếu chốt kết quả thì vất vả dàn trải.',
  },
  hinhTinhKhongVong: {
    titleVi: 'Hai chiều tác động của Không Vong',
    sourceVi: 'Hình Tính Phú (Toàn Thư Q.1, L188–189)',
    hanzi: '星論廟旺最怕空亡，殺落空亡竟無威力。',
    hanViet: 'Tinh luận miếu vượng tối phạ không vong, sát lạc không vong cánh vô uy lực.',
    meaningVi: 'Không Vong làm giảm tính ổn định của cát tinh mạnh, nhưng đồng thời cũng kìm bớt độ gắt của sát tinh — luôn đọc hai chiều.',
  },
} as const satisfies Record<string, WebSchoolLensQuote>;

export function normalizeBacPhaiStarName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed === 'Tả Phù' ? 'Tả Phụ' : trimmed;
}

export function normalizeBacPhaiPalaceName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed === 'Giao Hữu' ? 'Nô Bộc' : trimmed;
}

interface NormalizedPalaceLike {
  branchIndex: number;
  branchVi: string;
  stemIndex?: number;
  stemVi: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  tuanTrung: boolean;
  trietLo: boolean;
  thaiTueLabel: string;
  trangSinhLabel: string;
  voChinhDieu: boolean;
  daiHanStartAge?: number;
  daiHanEndAge?: number;
  majorStars: Array<{ name: string; brightness: string | null; sihuaTransform: string | null }>;
  minorStars: Array<{ name: string; brightness: string | null; sihuaTransform: string | null }>;
  borrowedMajorStars: Array<{ name: string; brightness: string | null; sihuaTransform: string | null }>;
}

interface StarLike {
  name: string;
  brightness?: string | null;
  sihuaTransform?: string | null;
}

interface PalaceLike {
  branchIndex: number;
  branchVi: string;
  stemIndex?: number;
  stemVi: string;
  palaceName: string;
  isMenh?: boolean;
  isThan?: boolean;
  tuanTrung?: boolean;
  trietLo?: boolean;
  thaiTueStar?: string | null;
  thaiTueLabel?: string | null;
  trangSinhStar?: string | null;
  trangSinhLabel?: string | null;
  voChinhDieu?: boolean;
  daiHanStartAge?: number;
  daiHanEndAge?: number;
  majorStars: ReadonlyArray<StarLike>;
  minorStars: ReadonlyArray<StarLike>;
  borrowedMajorStars?: ReadonlyArray<StarLike>;
}

export interface SheetLikeForMethodology {
  silo?: string;
  menhBranch: number;
  thanBranch: number;
  cucNumber: number;
  cucNameVi: string;
  banMenhNapAmVi?: string;
  napAmVi?: string;
  menhCucRelationVi?: string;
  gengSihuaVariant?: string;
  palaces?: ReadonlyArray<PalaceLike>;
  palacesByBranch?: ReadonlyArray<PalaceLike>;
  luuNien?: ZiweiChartIR['luuNien'] | null;
  luuNienSummary?: {
    targetYear?: number;
    yearCanChiVi?: string;
    nominalAge?: number;
    luuNienPalaceBranch?: number;
    activeDaiHanPalaceBranch?: number | null;
  };
  laiNhanCung?: {
    primaryBranchIndex?: number;
    primaryPalaceName?: string;
    stemVi?: string;
    palaceGroup?: string;
    isTuHoaOnLaiNhan?: boolean;
  };
}

export interface BuildSchoolLensParams {
  school: ZiweiSchoolId;
  activeSheet: SheetLikeForMethodology;
  temporal?: NormalizedBirthTemporal;
  birthYearStemVi?: string;
  menhCucRelationVi?: string;
  patterns?: readonly ZiweiStructuredPatternIR[];
  multiSihua?: ZiweiMultiLayerSihuaIR;
  gengVariant?: GengSihuaVariant | string;
  targetYear?: number;
}

function extractNormalizedPalaces(sheet: SheetLikeForMethodology): NormalizedPalaceLike[] {
  const raw: ReadonlyArray<PalaceLike> =
    Array.isArray(sheet.palacesByBranch) && sheet.palacesByBranch.length > 0
      ? sheet.palacesByBranch
      : Array.isArray(sheet.palaces)
        ? sheet.palaces
        : [];
  return [...raw]
    .sort((a, b) => a.branchIndex - b.branchIndex)
    .map((p) => ({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi || BRANCHES_VI[p.branchIndex] || '',
      ...(typeof p.stemIndex === 'number' ? { stemIndex: p.stemIndex } : {}),
      stemVi:
        (typeof p.stemVi === 'string' && p.stemVi.trim()) ||
        (typeof p.stemIndex === 'number' ? (STEMS_VI[p.stemIndex] ?? '') : ''),
      palaceName: p.palaceName,
      isMenh: Boolean(p.isMenh || p.branchIndex === sheet.menhBranch),
      isThan: Boolean(p.isThan || p.branchIndex === sheet.thanBranch),
      tuanTrung: Boolean(p.tuanTrung),
      trietLo: Boolean(p.trietLo),
      thaiTueLabel: (p.thaiTueLabel ?? p.thaiTueStar ?? '').trim(),
      trangSinhLabel: (p.trangSinhLabel ?? p.trangSinhStar ?? '').trim(),
      voChinhDieu: Boolean(p.voChinhDieu || p.majorStars.length === 0),
      ...(typeof p.daiHanStartAge === 'number' ? { daiHanStartAge: p.daiHanStartAge } : {}),
      ...(typeof p.daiHanEndAge === 'number' ? { daiHanEndAge: p.daiHanEndAge } : {}),
      majorStars: p.majorStars.map((s: StarLike) => ({
        name: s.name.trim(),
        brightness: s.brightness ?? null,
        sihuaTransform: s.sihuaTransform ?? null,
      })),
      minorStars: p.minorStars.map((s: StarLike) => ({
        name: s.name.trim(),
        brightness: s.brightness ?? null,
        sihuaTransform: s.sihuaTransform ?? null,
      })),
      borrowedMajorStars: (p.borrowedMajorStars ?? []).map((s: StarLike) => ({
        name: s.name.trim(),
        brightness: s.brightness ?? null,
        sihuaTransform: s.sihuaTransform ?? null,
      })),
    }));
}

function getBacPhaiTuple(
  stemVi: string,
  gengVariant?: string,
): readonly [string, string, string, string] | undefined {
  const trimmed = stemVi.trim();
  if (trimmed === 'Canh' && gengVariant && gengVariant !== 'default') {
    const v = BAC_PHAI_CANH_VARIANTS[gengVariant.trim()];
    if (v) return v;
  }
  return BAC_PHAI_SIHUA_BY_STEM[trimmed];
}

function resolveNamPhaiThaiTueGroup(
  menhPalace: NormalizedPalaceLike | undefined,
  birthYearBranchIndex?: number,
): WebNamPhaiThaiTueGroup {
  const label = menhPalace?.thaiTueLabel ?? '';
  let groupKey: 'tue-ho-phu' | 'tang-tue-dieu' | 'dao-khong-sat' | 'am-long-truc';

  if (label === 'Thái Tuế' || label === 'Quan Phù' || label === 'Bạch Hổ') {
    groupKey = 'tue-ho-phu';
  } else if (label === 'Tang Môn' || label === 'Tuế Phá' || label === 'Điếu Khách') {
    groupKey = 'tang-tue-dieu';
  } else if (label === 'Thiếu Dương' || label === 'Tử Phù' || label === 'Phúc Đức') {
    groupKey = 'dao-khong-sat';
  } else if (label === 'Thiếu Âm' || label === 'Long Đức' || label === 'Trực Phù') {
    groupKey = 'am-long-truc';
  } else if (typeof birthYearBranchIndex === 'number' && menhPalace) {
    const offset = ((menhPalace.branchIndex - birthYearBranchIndex) % 12 + 12) % 12;
    const mod = offset % 4;
    groupKey =
      mod === 0
        ? 'tue-ho-phu'
        : mod === 1
          ? 'dao-khong-sat'
          : mod === 2
            ? 'tang-tue-dieu'
            : 'am-long-truc';
  } else {
    groupKey = 'tue-ho-phu';
  }

  const roleStar = label || 'chính vị tam hợp';
  switch (groupKey) {
    case 'tue-ho-phu':
      return {
        groupNameVi: 'Tuế – Hổ – Phù',
        menhRoleVi: `Mệnh tọa ${roleStar} (tam hợp Thái Tuế – Quan Phù – Bạch Hổ)`,
        plainMeaningVi:
          'Tâm thế chính danh, trọng nguyên tắc và dám đứng vai gánh vác chuẩn mực; mặt cần tiết chế là tránh cứng nhắc hoặc đẩy cái tôi lên quá cao khi tranh luận.',
        keyPointsVi: [
          'Chính danh, trọng nguyên tắc (Thái Tuế – Quan Phù – Bạch Hổ).',
          'Hợp điều phối, giữ chuẩn mực và tạo uy tín bền.',
          'Tránh cứng nhắc cái tôi; mở kênh lắng nghe phản biện.',
        ],
      };
    case 'tang-tue-dieu':
      return {
        groupNameVi: 'Tang – Tuế – Điếu',
        menhRoleVi: `Mệnh tọa ${roleStar} (tam hợp Tang Môn – Tuế Phá – Điếu Khách)`,
        plainMeaningVi:
          'Tâm thế phản biện, ít chịu yên với khuôn cũ và giỏi xoay sở cải tiến trong hoàn cảnh khó; mặt cần giữ là tránh lo xa quá mức hoặc hao sức vì bất mãn.',
        keyPointsVi: [
          'Phản biện sắc bén, chuộng cải tiến (Tang Môn – Tuế Phá – Điếu Khách).',
          'Giỏi xoay sở, sớm thấy lỗ hổng hệ thống.',
          'Tránh lo xa, bất mãn; tập trung phần việc kiểm soát được.',
        ],
      };
    case 'dao-khong-sat':
      return {
        groupNameVi: 'Đào – Không – Sát',
        menhRoleVi: `Mệnh tọa ${roleStar} (tam hợp Thiếu Dương – Tử Phù – Phúc Đức)`,
        plainMeaningVi:
          'Tâm thế nhạy bén, mưu lược và nắm cơ hội nhanh; mặt cần canh giữ là kiểm chứng kỹ trước khi mở rộng để tránh tự mãn hoặc thành bại chớp nhoáng.',
        keyPointsVi: [
          'Nhạy bén thời cuộc, mưu lược linh hoạt (Thiếu Dương – Tử Phù – Phúc Đức).',
          'Thích nghi nhanh, khéo kết nối khi đúng môi trường.',
          'Tránh chủ quan, dàn trải; kiểm chứng kỹ và tích lũy kỷ luật.',
        ],
      };
    case 'am-long-truc':
      return {
        groupNameVi: 'Âm – Long – Trực',
        menhRoleVi: `Mệnh tọa ${roleStar} (tam hợp Thiếu Âm – Long Đức – Trực Phù)`,
        plainMeaningVi:
          'Tâm thế thiện chí, nhẫn nại và giữ hòa khí bền bỉ; mặt cần luyện là biết đặt ranh giới rõ ràng để không âm thầm chịu thiệt.',
        keyPointsVi: [
          'Thiện chí, nhẫn nại, giữ hòa khí (Thiếu Âm – Long Đức – Trực Phù).',
          'Tạo niềm tin bền, giỏi điều hòa tập thể.',
          'Tránh cả nể chịu thiệt; đặt ranh giới quyền lợi rõ từ đầu.',
        ],
      };
  }
}

function classifyBrightnessBucket(
  raw: string | null | undefined,
): 'bright' | 'neutral' | 'dim' | 'none' {
  if (!raw) return 'none';
  const b = raw.trim().toLowerCase();
  if (b.startsWith('miếu') || b.startsWith('vượng') || b.startsWith('đắc') || b === 'm' || b === 'v' || b === 'd') {
    return 'bright';
  }
  if (b.startsWith('hãm') || b.startsWith('bất') || b === 'h') {
    return 'dim';
  }
  if (b.startsWith('bình') || b.startsWith('lợi') || b === 'b') {
    return 'neutral';
  }
  return 'none';
}

function buildNamPhaiLens(params: BuildSchoolLensParams): WebSchoolLensViewModel {
  const profile = SCHOOL_PROFILES['nam-phai'];
  const palaces = extractNormalizedPalaces(params.activeSheet);
  const menh = palaces.find((p) => p.branchIndex === params.activeSheet.menhBranch) ?? palaces[0];
  const than = palaces.find((p) => p.branchIndex === params.activeSheet.thanBranch);
  const birthYearStem =
    params.birthYearStemVi ?? params.temporal?.pillars?.lunarYearPillar?.stemVi ?? '';
  const birthYearBranch = params.temporal?.pillars?.lunarYearPillar?.branchIndex;

  const thaiTueGroup = resolveNamPhaiThaiTueGroup(menh, birthYearBranch);

  const tuanPalaces = palaces.filter((p) => p.tuanTrung);
  const trietPalaces = palaces.filter((p) => p.trietLo);
  const tuanText =
    tuanPalaces.length > 0
      ? tuanPalaces.map((p) => `${p.palaceName} (${p.branchVi})`).join(' – ')
      : 'Chưa ghi nhận';
  const trietText =
    trietPalaces.length > 0
      ? trietPalaces.map((p) => `${p.palaceName} (${p.branchVi})`).join(' – ')
      : 'Chưa ghi nhận';

  const menhHasTuanTriet = Boolean(menh && (menh.tuanTrung || menh.trietLo));
  const menhDimCount = (menh?.majorStars ?? []).filter(
    (s) => classifyBrightnessBucket(s.brightness) === 'dim',
  ).length;
  const menhBrightCount = (menh?.majorStars ?? []).filter(
    (s) => classifyBrightnessBucket(s.brightness) === 'bright',
  ).length;

  let tuanTrietDetailVi: string;
  let tuanTrietTone: 'neutral' | 'positive' | 'caution' = 'neutral';
  if (menh?.voChinhDieu && menhHasTuanTriet) {
    tuanTrietDetailVi = `Tuần tại ${tuanText}; Triệt tại ${trietText}. Mệnh Vô Chính Diệu gặp Tuần/Triệt án ngữ giúp tụ khí, đi chậm chắc sẽ ổn định dần.`;
    tuanTrietTone = 'positive';
  } else if (menhHasTuanTriet && menhDimCount > 0) {
    tuanTrietDetailVi = `Tuần tại ${tuanText}; Triệt tại ${trietText}. Tuần/Triệt đóng tại Mệnh có chính tinh Hãm đóng vai trò bộ phanh cứu giải, giảm bốc đồng.`;
    tuanTrietTone = 'positive';
  } else if (menhHasTuanTriet && menhBrightCount > 0) {
    tuanTrietDetailVi = `Tuần tại ${tuanText}; Triệt tại ${trietText}. Chính tinh sáng gặp Tuần/Triệt thường mở khóa chậm hơn ở chặng đầu, cần kiên nhẫn tích nền.`;
    tuanTrietTone = 'caution';
  } else {
    tuanTrietDetailVi = `Tuần tại ${tuanText}; Triệt tại ${trietText}. Truyền thống Nam Phái đọc Triệt rõ hơn ở tiền vận, còn Tuần kéo dài êm hơn suốt hành trình.`;
  }

  // Miếu / Vượng / Đắc / Bình / Hãm balance on Mệnh–Tài–Quan–Di
  const menhBranch = params.activeSheet.menhBranch;
  const tamPhuongBranches = new Set([
    menhBranch,
    (menhBranch + 4) % 12,
    (menhBranch + 8) % 12,
    (menhBranch + 6) % 12,
  ]);
  let brightCount = 0;
  let neutralCount = 0;
  let dimCount = 0;
  for (const p of palaces) {
    if (!tamPhuongBranches.has(p.branchIndex)) continue;
    for (const s of p.majorStars) {
      const bucket = classifyBrightnessBucket(s.brightness);
      if (bucket === 'bright') brightCount += 1;
      else if (bucket === 'dim') dimCount += 1;
      else if (bucket === 'neutral') neutralCount += 1;
    }
  }
  const brightnessBalanceValue = `${brightCount} Miếu/Vượng/Đắc · ${neutralCount} Bình · ${dimCount} Hãm`;
  const brightnessTone: 'neutral' | 'positive' | 'caution' =
    brightCount > dimCount ? 'positive' : dimCount > brightCount ? 'caution' : 'neutral';

  const isCanhOrNham = birthYearStem === 'Canh' || birthYearStem === 'Nhâm';
  const tuHoaNoteVi =
    birthYearStem === 'Canh'
      ? 'Canh năm sinh có sai khác giữa các sách Nam Phái: cấu hình engine hiện an Thiên Đồng Hóa Khoa – Thái Âm Hóa Kỵ (theo cụ Thiên Lương), trong khi bản Tân Biên 1956 ghi Thái Âm Hóa Khoa – Thiên Đồng Hóa Kỵ. Mọi luận giải giữ nguyên đúng vị trí đang hiển thị trên lá số.'
      : birthYearStem === 'Nhâm'
        ? 'Nhâm năm sinh có sai khác giữa các bản sách: cấu hình engine hiện an Thiên Phủ Hóa Khoa (đồng bộ quy ước nội bộ), trong khi bản Tân Biên 1956 ghi Tả Phụ Hóa Khoa. Mọi luận giải bám đúng vị trí sao đang hiển thị trên lá số.'
        : 'Nam Phái dùng Tứ Hóa an theo Thiên Can năm sinh kết hợp Tam Phương Tứ Chính, Giáp Cung và Đại Hạn; không sử dụng ký hiệu A/B/C/D hay Phi Hóa cung can.';

  const cucMenhRelation =
    params.menhCucRelationVi ?? params.activeSheet.menhCucRelationVi ?? '';
  const napAm = params.activeSheet.banMenhNapAmVi ?? params.activeSheet.napAmVi ?? '';

  const tuanTrietKeyPoints = menh?.voChinhDieu && menhHasTuanTriet
    ? [
        'Tuần/Triệt tại Mệnh VCD giúp tụ khí, ổn định nền.',
        'Giảm dao động tuổi trẻ khi chọn môi trường chuẩn.',
        'Tránh đổi hướng sớm; bám chuyên môn lõi 3–5 năm.',
      ]
    : menhHasTuanTriet && menhDimCount > 0
      ? [
          'Tuần/Triệt gặp chính tinh Hãm giúp tiết chế bốc đồng.',
          'Cân nhắc rủi ro tốt, biến áp lực thành bản lĩnh chắc.',
          'Tránh chần chừ quá lâu; kiểm chứng theo mốc nhỏ.',
        ]
      : menhHasTuanTriet && menhBrightCount > 0
        ? [
            'Tuần/Triệt khiến chính tinh sáng mở chậm đầu đời.',
            'Rèn chiều sâu thực lực giúp thành quả về sau bền.',
            'Tránh nóng vội so sánh; kiên trì tích nền chắc.',
          ]
        : [
            `Mệnh sạch Tuần/Triệt; lực chắn nằm ở Tuần (${tuanText}), Triệt (${trietText}).`,
            'Khí chất Mệnh vận hành trực tiếp, tự chủ từ sớm.',
            'Dự phòng kỹ ở các cung ngoại vi có Tuần/Triệt.',
          ];

  const brightnessKeyPoints =
    brightCount > dimCount
      ? [
          'Trục Mệnh–Tài–Quan–Di nhiều Miếu/Vượng/Đắc, nội lực sáng.',
          'Dễ phát huy trực diện và tạo uy tín khi chủ động.',
          'Tránh chủ quan khi gặp Sát tinh; giữ kỷ luật kiểm chứng.',
        ]
      : dimCount > brightCount
        ? [
            'Trục Mệnh–Tài–Quan–Di nhiều Hãm/Bình, nương Cát tinh & kỷ luật.',
            'Bền bỉ từ thử thách, giỏi xoay sở thay vì đối đầu.',
            'Tránh dàn trải; dồn lực vào cung có Cát/Khoa/Lộc.',
          ]
        : [
            'Độ sáng Tam Phương cân bằng, trọng phối hợp Cát–Sát.',
            'Linh hoạt tiến ở mảng sáng và thủ ở mảng trầm.',
            'Đọc trọn Tam Phương Tứ Chính trước quyết định lớn.',
          ];

  // SchoolLens owns Tuần & Triệt + Độ sáng Tam Phương; namPhaiThaiTueGroup owns Vòng Thái Tuế (zero duplicate card).
  const highlights: WebSchoolLensHighlight[] = [
    {
      labelVi: 'Tuần & Triệt',
      valueVi: menhHasTuanTriet ? 'Án ngữ trục Mệnh' : 'Phân bổ ngoại cung',
      detailVi: tuanTrietDetailVi,
      keyPointsVi: tuanTrietKeyPoints,
      tone: tuanTrietTone,
    },
    {
      labelVi: 'Độ sáng Tam Phương',
      valueVi: brightnessBalanceValue,
      detailVi:
        brightCount >= dimCount
          ? 'Trục Mệnh–Tài–Quan–Di có nền chính tinh sáng chiếm ưu thế.'
          : 'Trục Mệnh–Tài–Quan–Di có nhiều vùng Hãm/Bình, cần Cát tinh và kỷ luật.',
      keyPointsVi: brightnessKeyPoints,
      tone: brightnessTone,
    },
  ];

  return {
    school: 'nam-phai',
    labelVi: profile.labelVi,
    shortLabelVi: profile.shortLabelVi,
    lineageVi: profile.lineageVi,
    corePrincipleVi: profile.corePrincipleVi,
    focusTagsVi: [...profile.focusTagsVi],
    excludedConceptsVi: [...profile.excludedConceptsVi],
    tuHoaNoteVi,
    highlights,
    namPhaiThaiTueGroup: thaiTueGroup,
  };
}

function buildToanThuLens(params: BuildSchoolLensParams): WebSchoolLensViewModel {
  const profile = SCHOOL_PROFILES['toan-thu'];
  const palaces = extractNormalizedPalaces(params.activeSheet);
  const menh = palaces.find((p) => p.branchIndex === params.activeSheet.menhBranch) ?? palaces[0];
  const birthYearStem =
    params.birthYearStemVi ?? params.temporal?.pillars?.lunarYearPillar?.stemVi ?? '';

  const allPatterns = params.patterns ?? [];
  const verifiedPatterns = allPatterns.filter(
    (p) => !DISPUTED_TOAN_THU_PATTERN_IDS.has(p.id),
  );
  const intactPatterns = verifiedPatterns.filter((p) => !p.isBroken);
  const brokenPatterns = verifiedPatterns.filter((p) => p.isBroken);

  const patternValue =
    verifiedPatterns.length > 0
      ? verifiedPatterns
          .slice(0, 3)
          .map((p) => `${p.nameVi}${p.hanziOriginal ? ` (${p.hanziOriginal})` : ''}${p.isBroken ? ' [có điểm phá cách]' : ''}`)
          .join(' · ')
      : 'Chưa thành cách cục lớn độc lập — luận theo Chính tinh & Đối cung';

  const patternDetail =
    intactPatterns.length > 0
      ? `Phát hiện ${intactPatterns.length} Cổ Cách Cục thuần thế${brokenPatterns.length > 0 ? ` và ${brokenPatterns.length} cách có yếu tố cần chế hóa` : ''}. Nguyên tắc Toàn Thư luôn kiểm tra điều kiện phá cách trước khi luận cát.`
      : brokenPatterns.length > 0
        ? `Ghi nhận ${brokenPatterns.length} cấu trúc gặp yếu tố phá cách (${brokenPatterns[0]?.nameVi}); cần xét cứu giải từ Cát tinh, Sinh Niên Tứ Hóa và Đại Hạn.`
        : 'Khi không nhập cách cục kinh điển rõ nét, Toàn Thư chuyển trọng tâm sang thế đứng Miếu/Vượng/Địa/Hãm của Chính tinh tại Mệnh, Phúc Đức và Thiên Di.';

  const quotes: WebSchoolLensQuote[] = [
    VERIFIED_TOAN_THU_QUOTES.cotTuyFirst,
    VERIFIED_TOAN_THU_QUOTES.cotTuyPhucDi,
  ];
  const hasKhongVongOnMenh = Boolean(menh && (menh.tuanTrung || menh.trietLo));
  const hasLocKyOnMenh = Boolean(
    menh &&
      [...menh.majorStars, ...menh.minorStars].some(
        (s) => s.sihuaTransform === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Kỵ',
      ),
  );
  if (hasKhongVongOnMenh) {
    quotes.push(VERIFIED_TOAN_THU_QUOTES.hinhTinhKhongVong);
  } else if (hasLocKyOnMenh) {
    quotes.push(VERIFIED_TOAN_THU_QUOTES.thaiViLocXung);
  } else {
    quotes.push(VERIFIED_TOAN_THU_QUOTES.thaiViMieuVuong);
  }

  const cucMenhRelation =
    params.menhCucRelationVi ?? params.activeSheet.menhCucRelationVi ?? '';
  const napAm = params.activeSheet.banMenhNapAmVi ?? params.activeSheet.napAmVi ?? '';

  const tuHoaNoteVi =
    birthYearStem === 'Nhâm'
      ? 'Toàn Thư bản cổ (An Tứ Hóa Quyết, Q.2) ghi Nhâm can "壬梁紫府武" — Thiên Phủ Hóa Khoa (khác với Nam Phái Tân Biên dùng Tả Phụ Hóa Khoa). Engine đối chiếu minh bạch theo đúng cấu hình bảng Tứ Hóa hiện hành.'
      : birthYearStem === 'Canh'
        ? 'Toàn Thư bản cổ ghi Canh can "庚日武陰同" (Thái Âm Hóa Khoa, Thiên Đồng Hóa Kỵ); một số ấn bản Trung Châu/Đài Loan dùng "庚陽武府同" (Thiên Phủ Hóa Khoa). Hệ thống giữ minh bạch dị bản cổ thư.'
        : 'Toàn Thư chỉ dùng Sinh Niên Tứ Hóa cổ pháp (lưu ý đặc trưng cổ bản Nhâm can "壬梁紫府武" Thiên Phủ Hóa Khoa khác Nam Phái Tả Phụ), không áp dụng Cung Can Phi Hóa hay A/B/C/D.';

  const menhMajorNames = menh?.voChinhDieu
    ? `Vô Chính Diệu (chiếu từ đối cung ${palaces.find((p) => p.branchIndex === (params.activeSheet.menhBranch + 6) % 12)?.palaceName ?? 'Thiên Di'})`
    : (menh?.majorStars ?? [])
        .map((s) => (s.brightness ? `${s.name} (${s.brightness})` : s.name))
        .join(', ');

  const highlights: WebSchoolLensHighlight[] = [
    {
      labelVi: 'Cổ Cách Cục Toàn Thư',
      valueVi: patternValue,
      detailVi: patternDetail,
      keyPointsVi: [
        intactPatterns.length > 0
          ? 'Tâm thế cốt lõi: Lá số nhập Cổ Cách Cục thuần thế, khung năng lực chính đi thẳng vào trục cách cục.'
          : 'Tâm thế cốt lõi: Ưu tiên "Tiên minh cách cục, thứ khán chúng tinh", rà soát điểm phá cách trước khi luận cát.',
        'Điểm mạnh thực chiến: Dùng chính trục tam hợp – đối cung của cách cục làm sân chơi chủ lực dài hạn.',
        'Bẫy cần tránh & Hóa giải: Tránh chỉ nhìn tên cách đẹp mà bỏ qua Sát–Kỵ xung phá; hóa giải bằng kiểm tra cứu ứng từ Cát tinh và Đại Hạn.',
      ],
      tone: intactPatterns.length > 0 ? 'positive' : brokenPatterns.length > 0 ? 'caution' : 'neutral',
    },
    {
      labelVi: 'Chính tinh Mệnh & Độ sáng cổ pháp',
      valueVi: menhMajorNames || 'Đang đối chiếu Chính tinh',
      detailVi:
        'Toàn Thư lấy độ sáng Miếu/Vượng/Địa/Hãm kết hợp trục đối cung (Thiên Di) và cung Phúc Đức để định nền bền của lá số.',
      keyPointsVi: [
        'Tâm thế cốt lõi: Lấy Mệnh làm gốc, Phúc Đức và Thiên Di làm trục thể–dụng đối chiếu song song.',
        'Điểm mạnh thực chiến: Xác định rõ chính tinh sáng để dồn lực, đồng thời giữ tinh thần ổn định qua cung Phúc.',
        'Bẫy cần tránh & Hóa giải: Không tách rời chính tinh khỏi ngũ hành sinh khắc chế hóa; hóa giải bằng phối hợp đối cung cân bằng.',
      ],
      tone: 'neutral',
    },
    {
      labelVi: 'Khung Cục – Mệnh cổ điển',
      valueVi: `${params.activeSheet.cucNameVi}${napAm ? ` · ${napAm}` : ''}`,
      detailVi: cucMenhRelation
        ? `${cucMenhRelation}. Cổ pháp biện sinh khắc chế hóa để định nhịp phát triển sớm hay muộn.`
        : 'Cổ pháp biện sinh khắc chế hóa giữa Ngũ hành Bản Mệnh và Cục để định nhịp phát triển.',
      keyPointsVi: [
        'Tâm thế cốt lõi: Biện chứng sinh khắc giữa Ngũ hành Bản Mệnh (Nạp Âm) và Cục số hoàn cảnh.',
        'Điểm mạnh thực chiến: Đọc đúng độ thuận–nghịch của môi trường để điều chỉnh tốc độ mở rộng hợp thời.',
        'Bẫy cần tránh & Hóa giải: Tránh ép nhịp khi Cục–Mệnh đang ở thế rèn luyện; hóa giải bằng tích lũy nền trước khi bứt phá.',
      ],
      tone: 'neutral',
    },
  ];

  return {
    school: 'toan-thu',
    labelVi: profile.labelVi,
    shortLabelVi: profile.shortLabelVi,
    lineageVi: profile.lineageVi,
    corePrincipleVi: profile.corePrincipleVi,
    focusTagsVi: [...profile.focusTagsVi],
    excludedConceptsVi: [...profile.excludedConceptsVi],
    tuHoaNoteVi,
    highlights,
    quotes,
  };
}

function buildBacPhaiLens(params: BuildSchoolLensParams): WebSchoolLensViewModel {
  const profile = SCHOOL_PROFILES['bac-phai-phi-tinh'];
  const palaces = extractNormalizedPalaces(params.activeSheet);
  const byBranch = new Map<number, NormalizedPalaceLike>();
  for (const p of palaces) byBranch.set(p.branchIndex, p);

  const gengVariant =
    (typeof params.gengVariant === 'string' && params.gengVariant) ||
    params.activeSheet.gengSihuaVariant ||
    'default';

  // Pure 18-star index: starName (normalized Tả Phụ) -> palace
  const starPalaceMap = new Map<string, NormalizedPalaceLike>();
  for (const p of palaces) {
    for (const s of [...p.majorStars, ...p.minorStars]) {
      const canonical = normalizeBacPhaiStarName(s.name);
      if (BAC_PHAI_18_CORE_STARS.has(canonical) && !starPalaceMap.has(canonical)) {
        starPalaceMap.set(canonical, p);
      }
    }
  }

  // 1. Sinh Niên Tứ Hóa A/B/C/D
  const birthYearStem =
    params.birthYearStemVi ??
    params.temporal?.pillars?.lunarYearPillar?.stemVi ??
    params.multiSihua?.laiNhanCung?.stemVi ??
    params.activeSheet.laiNhanCung?.stemVi ??
    '';

  const natalTuple = birthYearStem ? getBacPhaiTuple(birthYearStem, gengVariant) : undefined;
  const bacPhaiSinhNien: WebBacPhaiSinhNienItem[] = [];

  if (natalTuple) {
    SIHUA_META.forEach((meta, idx) => {
      const starName = normalizeBacPhaiStarName(natalTuple[idx]!);
      const host = starPalaceMap.get(starName);
      const palaceNameVi = host?.palaceName ?? 'Chưa định cung';
      const targetKindVi = host
        ? NGA_CUNG_SET.has(normalizeBacPhaiPalaceName(host.palaceName))
          ? 'Ngã Cung (nội lực tự chủ)'
          : 'Tha Cung (nhân duyên bên ngoài)'
        : '';
      bacPhaiSinhNien.push({
        code: meta.code,
        transform: meta.transform,
        starName,
        palaceNameVi,
        meaningVi: targetKindVi
          ? `${meta.natalMeaningVi} Tọa ${palaceNameVi} thuộc ${targetKindVi}.`
          : meta.natalMeaningVi,
      });
    });
  } else {
    // Fallback: read directly from resident 18-core stars' sihuaTransform
    for (const meta of SIHUA_META) {
      let found: { starName: string; palaceNameVi: string } | undefined;
      for (const p of palaces) {
        for (const s of [...p.majorStars, ...p.minorStars]) {
          const canonical = normalizeBacPhaiStarName(s.name);
          if (BAC_PHAI_18_CORE_STARS.has(canonical) && s.sihuaTransform === meta.fullVi) {
            found = { starName: canonical, palaceNameVi: p.palaceName };
            break;
          }
        }
        if (found) break;
      }
      if (found) {
        bacPhaiSinhNien.push({
          code: meta.code,
          transform: meta.transform,
          starName: found.starName,
          palaceNameVi: found.palaceNameVi,
          meaningVi: `${meta.natalMeaningVi} Tọa ${found.palaceNameVi}.`,
        });
      }
    }
  }

  // 2. Deterministic Cung Can Phi Hóa & Tự Hóa Ly Tâm (→) / Hướng Tâm (←)
  const bacPhaiSelfTransforms: WebBacPhaiSelfTransformItem[] = [];
  const allFlightsByFrom = new Map<string, WebBacPhaiFlightItem[]>();
  const menhBranch = params.activeSheet.menhBranch;

  for (const p of palaces) {
    const stemVi = p.stemVi;
    const tuple = stemVi ? getBacPhaiTuple(stemVi, gengVariant) : undefined;
    if (!tuple) continue;

    const oppBranch = (p.branchIndex + 6) % 12;
    const oppPalace = byBranch.get(oppBranch);
    const palaceFlights: WebBacPhaiFlightItem[] = [];

    SIHUA_META.forEach((meta, idx) => {
      const starName = normalizeBacPhaiStarName(tuple[idx]!);
      const targetPalace = starPalaceMap.get(starName);
      if (!targetPalace) return;

      const toBranch = targetPalace.branchIndex;
      const targetNormName = normalizeBacPhaiPalaceName(targetPalace.palaceName);
      const targetKind: 'nga-cung' | 'tha-cung' = NGA_CUNG_SET.has(targetNormName)
        ? 'nga-cung'
        : 'tha-cung';

      // Self-transforms:
      // - Ly Tâm (→): star sits in the SAME palace
      // - Hướng Tâm (←): star sits in the OPPOSITE palace (branch + 6) % 12
      if (toBranch === p.branchIndex) {
        bacPhaiSelfTransforms.push({
          palaceNameVi: p.palaceName,
          branchIndex: p.branchIndex,
          direction: 'ly-tam',
          arrow: '→',
          transform: meta.transform,
          code: meta.code,
          starName,
          meaningVi: `Tự Hóa ${meta.transform} (${meta.code}) trên ${starName} tại ${p.palaceName} (Ly Tâm →: khí tán phát, dễ biến động).`,
        });
      } else if (toBranch === oppBranch) {
        const oppName = oppPalace?.palaceName ?? targetPalace.palaceName;
        bacPhaiSelfTransforms.push({
          palaceNameVi: p.palaceName,
          branchIndex: p.branchIndex,
          direction: 'huong-tam',
          arrow: '←',
          transform: meta.transform,
          code: meta.code,
          starName,
          meaningVi: `Can ${stemVi} ${p.palaceName} phi ${meta.transform} (${meta.code}) sang ${starName} tại đối cung ${oppName} (Hướng Tâm ←).`,
        });
      }

      const xungBranch = (toBranch + 6) % 12;
      const xungPalace = byBranch.get(xungBranch);
      const isXungMenh = meta.code === 'D' && xungBranch === menhBranch;
      const isNhapKho =
        meta.code === 'D' && (TU_MO_BRANCHES.has(toBranch) || targetNormName === 'Điền Trạch');

      let relationVi: string;
      if (toBranch === p.branchIndex) {
        relationVi = `Tự Hóa ${meta.transform} (${meta.code}) tại bản cung (→).`;
      } else if (meta.code === 'D' && isXungMenh) {
        relationVi = `Phi Kỵ (${meta.code}) nhập ${targetPalace.palaceName}, xung bản Mệnh.`;
      } else if (meta.code === 'D' && isNhapKho) {
        relationVi = `Phi Kỵ (${meta.code}) nhập ${targetPalace.palaceName} (Nhập Khố).`;
      } else if (meta.code === 'D') {
        relationVi = `Phi Kỵ (${meta.code}) nhập ${targetPalace.palaceName}${xungPalace ? `, xung ${xungPalace.palaceName}` : ''}.`;
      } else {
        relationVi = `Phi ${meta.transform} (${meta.code}) nhập ${targetPalace.palaceName} (${targetKind === 'nga-cung' ? 'Ngã Cung' : 'Tha Cung'}).`;
      }

      palaceFlights.push({
        fromPalaceVi: p.palaceName,
        fromBranch: p.branchIndex,
        fromStemVi: stemVi,
        transform: meta.transform,
        code: meta.code,
        starName,
        toPalaceVi: targetPalace.palaceName,
        toBranch,
        targetKind,
        relationVi,
      });
    });

    allFlightsByFrom.set(normalizeBacPhaiPalaceName(p.palaceName), palaceFlights);
  }

  // Pick top meaningful flights from Mệnh, Quan Lộc, Tài Bạch, Phu Thê, Phúc Đức (cap 4 sharpest to stay wire-lean)
  const bacPhaiFlights: WebBacPhaiFlightItem[] = [];
  for (const pName of PRIORITY_FLIGHT_PALACES) {
    if (bacPhaiFlights.length >= 4) break;
    const flights = allFlightsByFrom.get(pName) ?? [];
    const loc = flights.find((f) => f.code === 'A');
    const ky = flights.find((f) => f.code === 'D');
    if (loc && bacPhaiFlights.length < 4) bacPhaiFlights.push(loc);
    if (ky && bacPhaiFlights.length < 4) bacPhaiFlights.push(ky);
  }

  // 3. Lai Nhân Cung & Tam Tài (Thể – Dụng – Ứng Kỳ)
  const laiNhan =
    params.multiSihua?.laiNhanCung ?? params.activeSheet.laiNhanCung;
  const laiNhanPalace =
    laiNhan?.primaryPalaceName ??
    (birthYearStem ? palaces.find((p) => p.stemVi === birthYearStem)?.palaceName : undefined);
  const laiNhanGroup = laiNhanPalace
    ? NGA_CUNG_SET.has(normalizeBacPhaiPalaceName(laiNhanPalace))
      ? 'Ngã Cung (tự lập nội lực)'
      : 'Tha Cung (nhân duyên ngoại cảnh)'
    : 'Chưa xác định';

  const activeDhBranch =
    params.activeSheet.luuNien?.activeDaiHanPalaceBranch ??
    params.activeSheet.luuNienSummary?.activeDaiHanPalaceBranch ??
    null;
  const activeDhPalace =
    typeof activeDhBranch === 'number' ? byBranch.get(activeDhBranch) : undefined;
  const targetYear =
    params.targetYear ??
    params.activeSheet.luuNien?.targetYear ??
    params.activeSheet.luuNienSummary?.targetYear;
  const yearCanChiVi =
    params.activeSheet.luuNien?.yearCanChiVi ??
    params.activeSheet.luuNienSummary?.yearCanChiVi;
  const lnBranch =
    params.activeSheet.luuNien?.luuNienPalaceBranch ??
    params.activeSheet.luuNienSummary?.luuNienPalaceBranch;
  const lnPalace = typeof lnBranch === 'number' ? byBranch.get(lnBranch) : undefined;

  const tamTaiNoteVi = [
    `Thể (Tiên Thiên): Lai Nhân Cung tại ${laiNhanPalace ?? 'Bản Mệnh'} (${laiNhanGroup}) phối Sinh Niên Tứ Hóa A/B/C/D.`,
    activeDhPalace
      ? `Dụng (Hậu Thiên): Đại Vận tại ${activeDhPalace.palaceName} (Can ${activeDhPalace.stemVi}) mở bối cảnh 10 năm.`
      : 'Dụng (Hậu Thiên): Xét Đại Vận 10 năm làm khung nhân duyên.',
    targetYear
      ? `Ứng Kỳ (Kích hoạt): Lưu Niên ${targetYear}${yearCanChiVi ? ` (${yearCanChiVi})` : ''}${lnPalace ? ` tại cung ${lnPalace.palaceName}` : ''} kích hoạt trùng điệp.`
      : 'Ứng Kỳ (Kích hoạt): Lưu Niên đánh dấu mốc thời điểm phát động khi trùng điệp A/B/C/D.',
  ].join(' ');

  const tuHoaNoteVi =
    birthYearStem === 'Canh'
      ? `Bắc Phái dùng bảng 10 Thiên Can chuẩn (Canh hiện chạy cấu hình ${gengVariant === 'default' ? 'Dương–Vũ–Âm–Đồng' : gengVariant}) và chuẩn hóa Tả Phụ (18 tinh diệu thuần khiết).`
      : birthYearStem === 'Nhâm'
        ? 'Bắc Phái dùng Nhâm can chuẩn Lương–Tử–Tả Phụ–Vũ (chuẩn hóa Tả Phụ trong hệ 18 tinh diệu thuần khiết).'
        : 'Bắc Phái vận hành 100% trên 18 tinh diệu cốt lõi với Sinh Niên A/B/C/D, Cung Can Phi Hóa và Tự Hóa Ly/Hướng Tâm.';

  const lyTamCount = bacPhaiSelfTransforms.filter((x) => x.direction === 'ly-tam').length;
  const huongTamCount = bacPhaiSelfTransforms.filter((x) => x.direction === 'huong-tam').length;
  const ngaFlightCount = bacPhaiFlights.filter((f) => f.targetKind === 'nga-cung').length;
  const thaFlightCount = bacPhaiFlights.length - ngaFlightCount;

  const highlights: WebSchoolLensHighlight[] = [
    {
      labelVi: 'Lai Nhân Cung & Tiên Thiên A/B/C/D',
      valueVi: laiNhanPalace ? `${laiNhanPalace} · ${laiNhanGroup}` : 'Bản Mệnh Tiên Thiên',
      detailVi:
        bacPhaiSinhNien.length > 0
          ? bacPhaiSinhNien
              .map((s) => `${s.code}-${s.transform}: ${s.starName} (${s.palaceNameVi})`)
              .join(' · ')
          : 'Định vị Sinh Niên Lộc–Quyền–Khoa–Kỵ làm trục Thể trọn đời.',
      keyPointsVi: [
        'Tâm thế cốt lõi: Lai Nhân Cung là điểm khởi phát Thể Tiên Thiên cho toàn bộ 4 tượng A (Lộc), B (Quyền), C (Khoa), D (Kỵ).',
        'Điểm mạnh thực chiến: Nhìn thẳng vào cung chứa A/B/C để khai mở nhân duyên, uy tín và nguồn lực tự nhiên.',
        'Bẫy cần tránh & Hóa giải: Đừng chống lại điểm D (Hóa Kỵ) bằng quán tính nóng vội; hóa giải bằng giữ trách nhiệm bền bỉ tại cung tọa Kỵ.',
      ],
      tone: 'neutral',
    },
    {
      labelVi: 'Mạch Cung Can Phi Hóa',
      valueVi: `${bacPhaiFlights.length} đường bay trọng tâm (${ngaFlightCount} Ngã Cung · ${thaFlightCount} Tha Cung)`,
      detailVi:
        'Lộc truy nhân, Kỵ định quả: ưu tiên đọc mạch Lộc–Kỵ từ Mệnh, Quan Lộc, Tài Bạch, Phu Thê và Phúc Đức.',
      keyPointsVi: [
        'Tâm thế cốt lõi: Phân biệt rạch ròi Ngã Cung (tự chủ nội lực) và Tha Cung (nhân duyên xã hội) qua từng đường bay cung can.',
        'Điểm mạnh thực chiến: Nương theo đường Lộc nhập Ngã Cung để gom thành quả thực chất về tay mình.',
        'Bẫy cần tránh & Hóa giải: Cảnh giác đường Phi Kỵ xung bản Mệnh hoặc Tha Cung; hóa giải bằng đọc mạch Khoa để chuyển hóa áp lực.',
      ],
      tone: ngaFlightCount >= thaFlightCount ? 'positive' : 'neutral',
    },
    {
      labelVi: 'Tự Hóa Ly Tâm (→) & Hướng Tâm (←)',
      valueVi: `${lyTamCount} Ly Tâm (→) · ${huongTamCount} Hướng Tâm (←)`,
      detailVi:
        bacPhaiSelfTransforms.length > 0
          ? `Ghi nhận ${bacPhaiSelfTransforms.length} điểm Tự Hóa trên 12 cung: Ly Tâm tán khí ra ngoài, Hướng Tâm kéo lực hội tụ từ đối cung.`
          : 'Không có điểm Tự Hóa đột biến trên 12 cung; khí Tứ Hóa giữ nhịp tương đối ổn định.',
      keyPointsVi: [
        'Tâm thế cốt lõi: Tự Hóa Ly Tâm (→) chủ biến động tán phát ra ngoài; Tự Hóa Hướng Tâm (←) chủ kéo lực từ đối cung quy tụ.',
        'Điểm mạnh thực chiến: Tận dụng Hướng Tâm (←) để gom hỗ trợ đối tác đúng lúc, và dùng Ly Tâm (→) để xả tải thay đổi đúng kỳ.',
        'Bẫy cần tránh & Hóa giải: Tránh để Ly Tâm Lộc/Kỵ làm rò rỉ nguồn lực ở cung tiền bạc; hóa giải bằng cơ chế chốt giữ rõ ràng.',
      ],
      tone: lyTamCount >= 3 ? 'caution' : 'neutral',
    },
  ];

  return {
    school: 'bac-phai-phi-tinh',
    labelVi: profile.labelVi,
    shortLabelVi: profile.shortLabelVi,
    lineageVi: profile.lineageVi,
    corePrincipleVi: profile.corePrincipleVi,
    focusTagsVi: [...profile.focusTagsVi],
    excludedConceptsVi: [...profile.excludedConceptsVi],
    tuHoaNoteVi,
    highlights,
    bacPhaiSinhNien,
    bacPhaiFlights,
    bacPhaiSelfTransforms: bacPhaiSelfTransforms.slice(0, 4),
    tamTaiNoteVi,
  };
}

export function buildSchoolLensSummary(params: BuildSchoolLensParams): WebSchoolLensViewModel {
  if (params.school === 'toan-thu') {
    return buildToanThuLens(params);
  }
  if (params.school === 'bac-phai-phi-tinh') {
    return buildBacPhaiLens(params);
  }
  return buildNamPhaiLens(params);
}

// ---------------------------------------------------------------------------
// Deterministic Sharp Signals ("Tiên Sinh Bắt Mạch Sắc Nét")
// ---------------------------------------------------------------------------

export interface ExtractSharpSignalsParams {
  chart?: ChartIR;
  activeSheet: SheetLikeForMethodology;
  temporal?: NormalizedBirthTemporal;
  solverReport?: SolverReportIR;
  baziAssessment?: {
    strengthLabelVi?: string | null;
    dungThanElementVi?: string | null;
    hyThanElementVi?: string | null;
  } | null;
  schoolLens: WebSchoolLensViewModel;
  patterns?: readonly ZiweiStructuredPatternIR[];
}

const CUC_ELEMENT_BY_NUMBER: Readonly<Record<number, string>> = {
  2: 'Thủy',
  3: 'Mộc',
  4: 'Kim',
  5: 'Thổ',
  6: 'Hỏa',
};

function mapPalaceToChapterId(palaceName: string): SharpSignalChapterId {
  const norm = normalizeBacPhaiPalaceName(palaceName);
  if (norm === 'Quan Lộc') return 'nghe';
  if (norm === 'Tài Bạch' || norm === 'Điền Trạch') return 'tai-dien';
  if (norm === 'Phu Thê' || norm === 'Tử Tức') return 'tinh-cam';
  if (norm === 'Tật Ách') return 'tat-ach';
  return 'ban-than';
}

const THAN_CU_KEY_POINTS: Readonly<Record<string, readonly [string, string, string]>> = {
  Mệnh: [
    'Thân Mệnh đồng cung: nội tâm và hành động thống nhất.',
    'Nhất quán mục tiêu, tự quyết cao, ít lệch hướng.',
    'Tránh bảo thủ hoặc tự gánh đơn độc; nghe phản biện.',
  ],
  'Phúc Đức': [
    'Thân cư Phúc: trọng tinh thần và bình yên nội tâm.',
    'Quyết định chín chắn khi gia đạo yên ổn.',
    'Tránh chùng nhịp vì suy tư; giữ ranh giới cảm xúc.',
  ],
  'Quan Lộc': [
    'Thân cư Quan: sự nghiệp là trục xoay trung–hậu vận.',
    'Bền bỉ xây uy tín chuyên môn và vai trò.',
    'Tránh mang áp lực việc về nhà; tách giờ nghỉ.',
  ],
  'Thiên Di': [
    'Thân cư Di: trưởng thành qua dịch chuyển, giao tế.',
    'Nhạy cơ hội đi xa, hợp tác môi trường mở.',
    'Tránh bôn ba dàn trải; giữ neo tài chính vững.',
  ],
  'Tài Bạch': [
    'Thân cư Tài: trọng hiệu quả và tự chủ dòng tiền.',
    'Thực tế, biết chuyển nỗ lực thành tài sản bền.',
    'Tránh xoay vốn mạo hiểm; giữ quỹ dự phòng chặt.',
  ],
  'Phu Thê': [
    'Thân cư Phu Thê: gia đình là điểm tựa hậu vận.',
    'Đồng thuận bạn đời giúp tăng sức bền tích lũy.',
    'Tránh để cảm xúc chi phối quyết định lớn.',
  ],
};

function getThanCuKeyPoints(palaceName: string, modifierParts: readonly string[]): string[] {
  const norm = normalizeBacPhaiPalaceName(palaceName);
  const base = THAN_CU_KEY_POINTS[norm] ?? [
    `Tâm thế cốt lõi: Trục Thân cư ${palaceName} dẫn dắt hành động và lựa chọn trưởng thành ở giai đoạn trung – hậu vận.`,
    `Điểm mạnh thực chiến: Tập trung nguồn lực vào mảng ${palaceName.toLowerCase()} giúp tạo dấu ấn bền vững.`,
    `Bẫy cần tránh & Hóa giải: Tránh chạy lệch khỏi trục ${palaceName.toLowerCase()}; hóa giải bằng giữ kỷ luật mục tiêu dài hạn.`,
  ];
  if (modifierParts.length === 0) return [...base];
  return [
    base[0]!,
    base[1]!,
    `${base[2]!} Lưu ý thêm tác động từ ${modifierParts.join(' & ')} tại bản cung.`,
  ];
}

export function extractSharpSignals(params: ExtractSharpSignalsParams): WebSharpSignal[] {
  const { activeSheet, schoolLens, chart, baziAssessment } = params;
  const school = schoolLens.school;
  const palaces = extractNormalizedPalaces(activeSheet);
  const byBranch = new Map<number, NormalizedPalaceLike>();
  for (const p of palaces) byBranch.set(p.branchIndex, p);

  const menh = byBranch.get(activeSheet.menhBranch) ?? palaces[0];
  const oppMenh = byBranch.get((activeSheet.menhBranch + 6) % 12);
  const than = byBranch.get(activeSheet.thanBranch);

  const signals: WebSharpSignal[] = [];
  const usedIds = new Set<string>();
  const pushSignal = (sig: WebSharpSignal) => {
    if (usedIds.has(sig.id) || signals.length >= 4) return;
    usedIds.add(sig.id);
    signals.push(sig);
  };

  // Signal 1: Mệnh Vô Chính Diệu OR School-Specific Core Structural Signal
  // (Single canonical owner: Nam Phái Vòng Thái Tuế belongs to schoolLens.namPhaiThaiTueGroup,
  //  so sharpSignals emits the Mệnh–Cục & Chính tinh structural signal instead of duplicating Vòng Thái Tuế.)
  if (menh?.voChinhDieu) {
    const borrowedNames = menh.borrowedMajorStars
      .map((s) => (school === 'bac-phai-phi-tinh' ? normalizeBacPhaiStarName(s.name) : s.name))
      .slice(0, 2);
    const oppStarStr =
      borrowedNames.length > 0 ? borrowedNames.join(' – ') : 'chính tinh đối cung';
    pushSignal({
      id: 'menh-vcd',
      titleVi: 'Mệnh Vô Chính Diệu: linh hoạt theo môi trường',
      evidenceVi: `Cung Mệnh (${menh.branchVi}) không có chính tinh tọa thủ, mượn lực ${oppStarStr} từ đối cung ${oppMenh?.palaceName ?? 'Thiên Di'}${school !== 'bac-phai-phi-tinh' && (menh.tuanTrung || menh.trietLo) ? ' và có Tuần/Triệt giữ nền' : ''}.`,
      plainHookVi:
        'Bạn thích nghi nhanh và đọc vị bối cảnh rất nhạy, nhưng dễ đổi hướng nếu không tự đặt bộ nguyên tắc cốt lõi từ sớm.',
      keyPointsVi: [
        `Tâm thế cốt lõi: Không đóng khung một nét cố định tại Mệnh (${menh.branchVi}), hấp thụ mạnh lực ${oppStarStr} từ đối cung.`,
        'Điểm mạnh thực chiến: Xoay chuyển linh hoạt, đọc vị môi trường nhanh và hợp vai trò cầu nối, thích ứng cao.',
        'Bẫy cần tránh & Hóa giải: Dễ dao động theo người xung quanh; hóa giải bằng chọn môi trường chuẩn mực và giữ bộ nguyên tắc gốc.',
      ],
      anchorTagVi: `Mệnh ${menh.branchVi} · Vô Chính Diệu`,
      recommendedChapterId: 'ban-than',
      tone: 'neutral',
    });
  } else if (school === 'bac-phai-phi-tinh') {
    const selfs = schoolLens.bacPhaiSelfTransforms ?? [];
    const kyFlights = (schoolLens.bacPhaiFlights ?? []).filter((f) => f.code === 'D');
    const kyCountByTo = new Map<number, number>();
    for (const f of kyFlights) {
      kyCountByTo.set(f.toBranch, (kyCountByTo.get(f.toBranch) ?? 0) + 1);
    }
    const songKyBranch = [...kyCountByTo.entries()].find(([, count]) => count >= 2)?.[0];
    if (songKyBranch !== undefined) {
      const targetPalace = byBranch.get(songKyBranch);
      const targetName = targetPalace?.palaceName ?? 'trục trọng yếu';
      pushSignal({
        id: 'bp-song-ky',
        titleVi: `Song Kỵ hội tụ tại ${targetName}`,
        evidenceVi: `Có từ 2 đường Hóa Kỵ (D) cùng quy tụ về cung ${targetName} (${targetPalace?.branchVi ?? ''}), tạo điểm nén nhân quả nổi bật.`,
        plainHookVi:
          'Đây là khu vực bạn dồn nhiều tâm sức nhất nhưng cũng dễ vướng áp lực lặp lại nếu giải quyết theo quán tính cũ.',
        keyPointsVi: [
          `Tâm thế cốt lõi: Hai mũi Hóa Kỵ (D) cùng tụ về cung ${targetName}, dồn trọng lượng tâm sức vào một trục.`,
          'Điểm mạnh thực chiến: Khi đi đúng kỷ luật, chính điểm tụ Kỵ lại tạo chiều sâu trách nhiệm và độ chắc hiếm có.',
          'Bẫy cần tránh & Hóa giải: Tránh lặp lại phản xạ phòng thủ cũ; hóa giải bằng soi đường Hóa Khoa (C) để tháo nút thắt.',
        ],
        anchorTagVi: `Song Kỵ · ${targetName}`,
        recommendedChapterId: mapPalaceToChapterId(targetName),
        tone: 'caution',
      });
    } else if (selfs.length > 0) {
      const firstSelf = selfs[0]!;
      pushSignal({
        id: `bp-tu-hoa-${firstSelf.branchIndex}-${firstSelf.direction}`,
        titleVi:
          firstSelf.direction === 'ly-tam'
            ? `Tự Hóa Ly Tâm (${firstSelf.arrow}) tại ${firstSelf.palaceNameVi}`
            : `Tự Hóa Hướng Tâm (${firstSelf.arrow}) trục ${firstSelf.palaceNameVi}`,
        evidenceVi: `${firstSelf.starName} ${firstSelf.direction === 'ly-tam' ? 'Tự Hóa' : 'Hướng Tâm'} ${firstSelf.transform} (${firstSelf.code}) tại cung ${firstSelf.palaceNameVi}.`,
        plainHookVi:
          firstSelf.direction === 'ly-tam'
            ? 'Năng lượng ở mảng này phát ra nhanh nhưng khó giữ cố định; cần chốt quy trình giữ thành quả rõ ràng.'
            : 'Đối cung tạo lực kéo rõ rệt vào mảng này, càng chủ động kết nối đúng người đúng việc càng dễ gom lực.',
        keyPointsVi: [
          firstSelf.direction === 'ly-tam'
            ? `Tâm thế cốt lõi: Tự Hóa Ly Tâm (${firstSelf.arrow}) khiến khí ${firstSelf.transform} (${firstSelf.code}) ở ${firstSelf.palaceNameVi} phát ra nhanh.`
            : `Tâm thế cốt lõi: Tự Hóa Hướng Tâm (${firstSelf.arrow}) kéo lực ${firstSelf.transform} (${firstSelf.code}) từ đối cung về ${firstSelf.palaceNameVi}.`,
          firstSelf.direction === 'ly-tam'
            ? 'Linh hoạt chuyển pha, không giữ nếp cũ.'
            : 'Dễ hút cơ hội và nguồn lực từ đối cung.',
          firstSelf.direction === 'ly-tam'
            ? 'Dễ tán khí; khóa quy trình, tách quỹ tích lũy.'
            : 'Tránh lệ thuộc đối cung; giữ tự chủ bản cung.',
        ],
        anchorTagVi: `${firstSelf.palaceNameVi} · ${firstSelf.arrow} ${firstSelf.code}`,
        recommendedChapterId: mapPalaceToChapterId(firstSelf.palaceNameVi),
        tone: firstSelf.code === 'D' ? 'caution' : 'positive',
      });
    }
  } else if (school === 'toan-thu') {
    const verifiedPatterns = (params.patterns ?? []).filter(
      (p) => !DISPUTED_TOAN_THU_PATTERN_IDS.has(p.id),
    );
    const topPattern = verifiedPatterns[0];
    if (topPattern) {
      pushSignal({
        id: `tt-pattern-${topPattern.id}`,
        titleVi: `Cổ Cách Cục: ${topPattern.nameVi}`,
        evidenceVi: `${topPattern.nameVi}${topPattern.hanziOriginal ? ` (${topPattern.hanziOriginal})` : ''} tại ${topPattern.palaces.join(' – ')}${topPattern.isBroken ? ' (có yếu tố phá cách cần chế hóa)' : ' (thuần thế)'}.`,
        plainHookVi: topPattern.isBroken
          ? 'Nền cách cục có tố chất rõ nhưng đi kèm điểm ma sát; giữ kỷ luật thực thi sẽ giúp hóa giải phần khuyết.'
          : 'Cấu trúc cổ điển hội tụ rõ trục năng lực, thuận phát triển đường dài khi chọn đúng sân chơi.',
        keyPointsVi: [
          `Cấu trúc ${topPattern.nameVi} định khung năng lực theo Toàn Thư.`,
          'Phát huy mạnh khi đúng môi trường nhóm sao thành cách.',
          topPattern.isBroken
            ? 'Có điểm phá cách; giữ kỷ luật, mượn lực Cát/Khoa.'
            : 'Tránh tự mãn cách thuần; duy trì tích lũy bền bỉ.',
        ],
        anchorTagVi: `Toàn Thư · ${topPattern.nameVi}`,
        recommendedChapterId: topPattern.palaces.includes('Quan Lộc')
          ? 'nghe'
          : topPattern.palaces.includes('Tài Bạch')
            ? 'tai-dien'
            : 'ban-than',
        tone: topPattern.isBroken ? 'caution' : 'positive',
      });
    }
  } else if (school === 'nam-phai' && menh) {
    const menhStarList = menh.majorStars.map((s) => s.name).slice(0, 2).join(' – ') || 'Chính tinh Mệnh';
    const cucRelation = params.activeSheet.menhCucRelationVi ?? '';
    pushSignal({
      id: 'np-menh-cuc-anchor',
      titleVi: `Trục Mệnh ${menhStarList} (${menh.branchVi}) · ${activeSheet.cucNameVi}`,
      evidenceVi: `Cung Mệnh đóng tại ${menh.branchVi} với ${menhStarList}, phối hợp ${activeSheet.cucNameVi}${cucRelation ? ` (${cucRelation})` : ''}.`,
      plainHookVi:
        'Tổ hợp chính tinh tại Mệnh và tương quan Cục–Mệnh quyết định phong cách xử lý việc lớn và nhịp tích lũy nền tảng.',
      keyPointsVi: [
        `Trục ${menhStarList} (${menh.branchVi}) trong ${activeSheet.cucNameVi}.`,
        'Nương sở trường chính tinh và nhịp Cục–Mệnh.',
        'Tránh dàn trải; xây nền vững từng chặng.',
      ],
      anchorTagVi: `Mệnh ${menh.branchVi} · ${menhStarList}`,
      recommendedChapterId: 'ban-than',
      tone: 'neutral',
    });
  }

  // Signal 2: Thân cư X (all 6 positions) + Hóa Kỵ or (for Nam Phái / Toàn Thư) Tuần–Triệt
  if (than) {
    const thanHasKy = [...than.majorStars, ...than.minorStars].some(
      (s) => s.sihuaTransform === 'Hóa Kỵ',
    );
    const thanHasTuanTriet =
      school !== 'bac-phai-phi-tinh' && (than.tuanTrung || than.trietLo);
    const modifierParts: string[] = [];
    if (thanHasKy) modifierParts.push('Hóa Kỵ');
    if (thanHasTuanTriet) modifierParts.push(than.tuanTrung && than.trietLo ? 'Tuần–Triệt' : than.tuanTrung ? 'Tuần' : 'Triệt');

    pushSignal({
      id: `than-cu-${than.branchIndex}`,
      titleVi: `Thân cư ${than.palaceName}${modifierParts.length > 0 ? ` gặp ${modifierParts.join(' & ')}` : ''}`,
      evidenceVi: `Cung Thân đóng tại ${than.palaceName} (${than.branchVi})${modifierParts.length > 0 ? `, có ${modifierParts.join(', ')} tác động trực tiếp` : ''}.`,
      plainHookVi:
        modifierParts.length > 0
          ? `Càng về trung vận, trọng tâm hành động càng xoay quanh mảng ${than.palaceName.toLowerCase()} với nhiều bài học về kỷ luật và điểm dừng.`
          : `Càng trưởng thành, quyết định và lối sống của bạn càng gắn chặt với trục ${than.palaceName.toLowerCase()}.`,
      keyPointsVi: getThanCuKeyPoints(than.palaceName, modifierParts),
      anchorTagVi: `Thân cư ${than.palaceName}`,
      recommendedChapterId: mapPalaceToChapterId(than.palaceName),
      tone: modifierParts.length > 0 ? 'caution' : 'positive',
    });
  }

  // Signal 3: Tử Vi vs Bát Tự Cross-System Resonance / Divergence
  const baziDayMaster = chart?.bazi?.dayMasterStemVi;
  const baziElement = chart?.bazi?.dayMasterElementVi;
  const dungThan = baziAssessment?.dungThanElementVi;
  const cucElement = CUC_ELEMENT_BY_NUMBER[activeSheet.cucNumber];
  if (baziDayMaster && baziElement && dungThan) {
    const isAligned = cucElement === dungThan || cucElement === baziAssessment?.hyThanElementVi;
    pushSignal({
      id: 'ziwei-bazi-crosscheck',
      titleVi: isAligned
        ? 'Tử Vi & Bát Tự đồng pha ngũ hành'
        : 'Tử Vi & Bát Tự bổ trợ khác nhịp',
      evidenceVi: `Tử Vi vận hành ${activeSheet.cucNameVi} (${cucElement ?? '—'}); Bát Tự Nhật Chủ ${baziDayMaster} (${baziElement}, ${baziAssessment?.strengthLabelVi ?? 'trung hòa'}) lấy hành ${dungThan} làm Dụng Thần.`,
      plainHookVi: isAligned
        ? 'Xu hướng tính cách trên lá số Tử Vi và nhịp điều hòa Bát Tự cùng kéo về một hướng, giúp bạn dễ giữ đà ổn định.'
        : 'Một bên thiên về mở lối, bên kia nhắc giữ cân bằng — biết phân vai giữa mục tiêu lớn và nhịp sinh hoạt sẽ tránh tự mâu thuẫn.',
      keyPointsVi: [
        isAligned
          ? `Cục (${cucElement ?? '—'}) đồng pha Dụng Thần Bát Tự (${dungThan}).`
          : `Cục (${cucElement ?? '—'}) và Dụng Thần (${dungThan}) bổ trợ khác nhịp.`,
        'Tử Vi định hướng mục tiêu; Bát Tự giữ nhịp sinh hoạt.',
        'Không gộp lẫn thuật ngữ hai môn; ưu tiên Điều Hậu.',
      ],
      anchorTagVi: `Bát Tự · Dụng Thần ${dungThan}`,
      recommendedChapterId: 'nghe',
      tone: isAligned ? 'positive' : 'neutral',
    });
  }

  // Signal 4: Active Đại Vận / Lưu Niên Transition
  const activeDhBranch =
    activeSheet.luuNien?.activeDaiHanPalaceBranch ??
    activeSheet.luuNienSummary?.activeDaiHanPalaceBranch ??
    null;
  const activeDh = typeof activeDhBranch === 'number' ? byBranch.get(activeDhBranch) : undefined;
  const targetYear =
    activeSheet.luuNien?.targetYear ?? activeSheet.luuNienSummary?.targetYear;
  const yearCanChiVi =
    activeSheet.luuNien?.yearCanChiVi ?? activeSheet.luuNienSummary?.yearCanChiVi;
  if (activeDh || targetYear) {
    const termLabel = school === 'toan-thu' ? 'Đại Hạn' : 'Đại Vận';
    const dhSpan =
      activeDh && activeDh.daiHanStartAge !== undefined && activeDh.daiHanEndAge !== undefined
        ? `${activeDh.daiHanStartAge}–${activeDh.daiHanEndAge} tuổi`
        : 'hiện hành';
    pushSignal({
      id: 'timing-transition',
      titleVi: activeDh
        ? `${termLabel} tại ${activeDh.palaceName}${targetYear ? ` · Nhịp năm ${targetYear}` : ''}`
        : `Trọng tâm lưu niên ${targetYear}`,
      evidenceVi: activeDh
        ? `${termLabel} (${dhSpan}) đóng tại ${activeDh.palaceName} (${activeDh.branchVi})${targetYear ? `, đối chiếu Lưu Niên ${targetYear}${yearCanChiVi ? ` (${yearCanChiVi})` : ''}` : ''}.`
        : `Lưu Niên ${targetYear}${yearCanChiVi ? ` (${yearCanChiVi})` : ''} kích hoạt chu kỳ vận hạn hiện tại.`,
      plainHookVi:
        'Tách rõ khung 10 năm (nền lớn) với nhịp từng năm (điểm kích hoạt) giúp bạn chọn đúng việc nên đẩy nhanh và việc nên giữ sức.',
      keyPointsVi: [
        activeDh
          ? `${termLabel} (${dhSpan}) đặt nền 10 năm; Lưu Niên ${targetYear ?? ''} kích hoạt.`
          : `Lưu Niên ${targetYear ?? ''} ${yearCanChiVi ? `(${yearCanChiVi})` : ''} định điểm rơi năm.`,
        'Dồn quyết định lớn vào tháng thuận, tránh dàn trải.',
        'Không lẫn nhịp năm với nền 10 năm; rà tháng đáy hạn.',
      ],
      anchorTagVi: targetYear ? `Vận năm ${targetYear}` : `${termLabel} ${activeDh?.palaceName ?? ''}`.trim(),
      recommendedChapterId: 'theo-nam',
      tone: 'neutral',
    });
  }

  // Ensure at least 3 signals even on sparse fixtures
  if (signals.length < 3 && menh) {
    const menhStarList = menh.majorStars
      .map((s) => (school === 'bac-phai-phi-tinh' ? normalizeBacPhaiStarName(s.name) : s.name))
      .slice(0, 2)
      .join(' – ');
    pushSignal({
      id: 'menh-core-anchor',
      titleVi: `Trục Mệnh tại ${menh.branchVi}: ${menhStarList || 'Cấu trúc gốc'}`,
      evidenceVi: `Cung Mệnh tọa ${menh.branchVi} (${activeSheet.cucNameVi}), làm điểm neo cho toàn bộ 12 cung.`,
      plainHookVi:
        'Hiểu đúng nhịp vận hành tự nhiên của cung Mệnh giúp bạn chọn môi trường ít tốn sức mà vẫn tạo dấu ấn bền.',
      keyPointsVi: [
        `Mệnh ${menh.branchVi} (${menhStarList || 'chính tinh gốc'}) làm trụ toàn bàn.`,
        'Phát huy đúng sở trường giúp tiết kiệm sức lực.',
        'Tránh đi ngược khí chất gốc theo trào lưu ngắn.',
      ],
      anchorTagVi: `Mệnh ${menh.branchVi}`,
      recommendedChapterId: 'ban-than',
      tone: 'neutral',
    });
  }

  if (signals.length < 3) {
    const tai = palaces.find((p) => normalizeBacPhaiPalaceName(p.palaceName) === 'Tài Bạch');
    if (tai) {
      pushSignal({
        id: 'tai-bach-anchor',
        titleVi: `Nhịp dòng tiền tại cung Tài Bạch (${tai.branchVi})`,
        evidenceVi: `Cung Tài Bạch tọa ${tai.branchVi}, liên thông trực tiếp với trục Mệnh – Quan Lộc – Phúc Đức.`,
        plainHookVi:
          'Quan sát cách bạn kiếm và giữ tiền theo đúng tính chất cung Tài sẽ giúp hạn chế thất thoát theo cảm hứng.',
        keyPointsVi: [
          `Tài Bạch (${tai.branchVi}) định cách tạo và giữ tiền.`,
          'Gắn dòng tiền với chuyên môn giúp thu nhập bền.',
          'Tránh chi theo cảm hứng; tách riêng quỹ dự phòng.',
        ],
        anchorTagVi: `Tài Bạch ${tai.branchVi}`,
        recommendedChapterId: 'tai-dien',
        tone: 'neutral',
      });
    }
  }

  return signals.slice(0, 4);
}
