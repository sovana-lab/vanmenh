/**
 * Tier 2 Rule Module — Tử Vi Đẩu Số Toàn Thư (Quyển 1, Định Tạp Cục & Phú Cổ)
 * Pure Deterministic Pattern Detector, Classical AST Evaluator & Quality Ranker.
 *
 * Scope:
 * - ALL 31 verified Quyển 1 natal patterns (Định Phú 4, Định Quý 22, Định Bần Tiện 5).
 * - ALL 4 verified non-medical Định Tạp Cục Đại Hạn patterns (TT-DT-01, 02, 03, 08).
 * - ALL 14 verified Phú Cổ Key Verses (TT-V-01..14), strictly sanitized of fatalistic/medical clauses.
 *
 * Strict DAG Invariant:
 * - Imports ONLY Tier 1 (`../helpers/palaceHelpers.js`).
 * - ZERO cross-rule imports, ZERO `node:fs`, ZERO `.json` imports, ZERO external deps, ZERO PII.
 */
import {
  BRANCHES_VI,
  findPalaceByBranch,
  formatBrightnessVi,
  getTamPhuongIndices,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';

// ---------------------------------------------------------------------------
// Public Counts & Types
// ---------------------------------------------------------------------------

export const TOAN_THU_VERIFIED_NATAL_COUNT = 31 as const;
export const TOAN_THU_VERIFIED_DINH_TAP_COUNT = 4 as const;
export const TOAN_THU_TOTAL_VERIFIED_COUNT = 35 as const;

export type ToanThuChapterKey =
  | 'ban-than'
  | 'nghe'
  | 'tai-dien'
  | 'tinh-cam'
  | 'theo-nam';

export type ToanThuPatternGrade = 'chinh_cach' | 'ban_pha' | 'pha_cach';

export type ToanThuPatternGroup =
  | 'dinh_phu'
  | 'dinh_quy'
  | 'dinh_ban_tien'
  | 'dinh_tap';

export type ToanThuVerseGroup = 'thai_vi_phu' | 'cot_tuy_phu';

export type ToanThuPolarity = 'CAT' | 'HUNG' | 'TRUNG';

export type ToanThuRelativeRelation = 'prev' | 'next' | 'opposite' | 'nhi_hop';

export type ToanThuPredicateAst =
  | { readonly op: 'and'; readonly args: readonly ToanThuPredicateAst[] }
  | { readonly op: 'or'; readonly args: readonly ToanThuPredicateAst[] }
  | { readonly op: 'not'; readonly arg: ToanThuPredicateAst }
  | { readonly op: 'star_in_palace'; readonly star: string; readonly palace: string }
  | {
      readonly op: 'star_in_relative_palace';
      readonly star: string;
      readonly palace: string;
      readonly relation: ToanThuRelativeRelation;
    }
  | { readonly op: 'star_co_located'; readonly stars: readonly string[]; readonly palace?: string | undefined }
  | { readonly op: 'palace_branch_in'; readonly palace: string; readonly branches: readonly number[] }
  | {
      readonly op: 'palace_major_count';
      readonly palace: string;
      readonly exact?: number | undefined;
      readonly min?: number | undefined;
      readonly max?: number | undefined;
    }
  | {
      readonly op: 'palace_has_flag';
      readonly palace: string;
      readonly flag: 'tuanTrung' | 'trietLo';
    }
  | {
      readonly op: 'palace_star_count_in';
      readonly palace: string;
      readonly stars: readonly string[];
      readonly min: number;
      readonly max?: number | undefined;
    }
  | { readonly op: 'sihua_in_palace'; readonly transform: string; readonly palace: string }
  | { readonly op: 'star_in_tam_phuong'; readonly star: string; readonly palace: string }
  | {
      readonly op: 'star_brightness_in';
      readonly star: string;
      readonly palace?: string | undefined;
      readonly levels: readonly string[];
    }
  | { readonly op: 'year_stem_in'; readonly stems: readonly number[] };

export interface ToanThuPatternDefinition {
  readonly id: string;
  readonly no: number;
  readonly group: Exclude<ToanThuPatternGroup, 'dinh_tap'>;
  readonly unit: 'chart';
  readonly nameVi: string;
  readonly nameHanViet: string;
  readonly polarity: ToanThuPolarity;
  readonly rarityPct: number;
  readonly chapters: readonly ToanThuChapterKey[];
  readonly anchorPalaces: readonly string[];
  readonly classicalSourceVi: string;
  readonly hanViet: string;
  readonly literalMeaningVi: string;
  readonly modernInterpretationVi: string;
  readonly actionableAdviceVi: string;
  readonly predicate: ToanThuPredicateAst;
}

export interface ToanThuDinhTapPatternDefinition {
  readonly id: 'TT-DT-01' | 'TT-DT-02' | 'TT-DT-03' | 'TT-DT-08';
  readonly no: number;
  readonly group: 'dinh_tap';
  readonly unit: 'dai_han';
  readonly nameVi: string;
  readonly nameHanViet: string;
  readonly polarity: ToanThuPolarity;
  readonly chapters: readonly ToanThuChapterKey[];
  readonly classicalSourceVi: string;
  readonly hanViet: string;
  readonly literalMeaningVi: string;
  readonly modernInterpretationVi: string;
  readonly actionableAdviceVi: string;
}

export interface ToanThuKeyVerseDefinition {
  readonly id: string;
  readonly group: ToanThuVerseGroup;
  readonly unit: 'chart';
  readonly nameVi: string;
  readonly nameHanViet: string;
  readonly polarity: ToanThuPolarity;
  readonly rarityPct: number;
  readonly chapters: readonly ToanThuChapterKey[];
  readonly anchorPalaces: readonly string[];
  readonly classicalSourceVi: string;
  readonly hanViet: string;
  readonly literalMeaningVi: string;
  readonly modernInterpretationVi: string;
  readonly actionableAdviceVi: string;
  readonly predicate: ToanThuPredicateAst;
}

export interface ToanThuMatchedPattern {
  readonly id: string;
  readonly kind: 'natal_pattern' | 'dinh_tap' | 'key_verse';
  readonly group: ToanThuPatternGroup | ToanThuVerseGroup;
  readonly unit: 'chart' | 'dai_han';
  readonly nameVi: string;
  readonly nameHanViet: string;
  readonly polarity: ToanThuPolarity;
  readonly grade: ToanThuPatternGrade;
  readonly gradeLabelVi: string;
  readonly score: number;
  readonly groupPriority: number;
  readonly gradeScore: number;
  readonly rankScore: number;
  readonly chapters: readonly ToanThuChapterKey[];
  readonly matchedPalaces: readonly string[];
  readonly matchedStars: readonly string[];
  readonly supporters: readonly string[];
  readonly disruptors: readonly string[];
  readonly classicalSourceVi: string;
  readonly hanViet: string;
  readonly literalMeaningVi: string;
  readonly modernInterpretationVi: string;
  readonly actionableAdviceVi: string;
  readonly proseSentenceVi: string;
}

export interface ToanThuDetectorReport {
  readonly totalVerifiedPatterns: typeof TOAN_THU_TOTAL_VERIFIED_COUNT;
  readonly verifiedNatalCount: typeof TOAN_THU_VERIFIED_NATAL_COUNT;
  readonly verifiedDinhTapCount: typeof TOAN_THU_VERIFIED_DINH_TAP_COUNT;
  readonly activeDaiHanBranch: number | null;
  readonly resolvedYearStemIndex: number | null;
  readonly matchedPatterns: readonly ToanThuMatchedPattern[];
  readonly matchedNatalPatterns: readonly ToanThuMatchedPattern[];
  readonly matchedDinhTapPatterns: readonly ToanThuMatchedPattern[];
  readonly matchedKeyVerses: readonly ToanThuMatchedPattern[];
  readonly allMatched: readonly ToanThuMatchedPattern[];
  readonly byChapter: Readonly<Record<ToanThuChapterKey, readonly ToanThuMatchedPattern[]>>;
}

// ---------------------------------------------------------------------------
// Star & Brightness Constants (Toàn Thư Purity Rules)
// ---------------------------------------------------------------------------

const STAR_ALIASES: Readonly<Record<string, string>> = {
  'Tả Phù': 'Tả Phụ',
  'Tả Phụ': 'Tả Phụ',
  'Thiên Hỉ': 'Thiên Hỷ',
  'Thiên Hỷ': 'Thiên Hỷ',
};

const PALACE_ALIASES: Readonly<Record<string, string>> = {
  'Giao Hữu': 'Nô Bộc',
  'Nô Bộc': 'Nô Bộc',
};

const TOAN_THU_NO_BRIGHTNESS_STARS: ReadonlySet<string> = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Lộc Tồn',
]);

const BRIGHT_LEVELS: ReadonlySet<string> = new Set(['Miếu', 'Vượng', 'Đắc']);

const LUC_SAT_STARS: readonly string[] = [
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
];

const HEAVY_DIRECT_SAT_STARS: readonly string[] = [
  'Địa Không',
  'Địa Kiếp',
  'Kình Dương',
  'Đà La',
];

const LUC_CAT_STARS: readonly string[] = [
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
];

const SUPPORTER_STARS: readonly string[] = [
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
];

const TAM_HOA_TRANSFORMS: readonly string[] = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'];
const SIHUA_NAMES: ReadonlySet<string> = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

const STEMS_VI: readonly string[] = [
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
];

// Toàn Thư 10-stem Lộc Tồn branch indices (0=Tý .. 11=Hợi)
const LOC_TON_BY_STEM: readonly number[] = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];

// Toàn Thư 10-stem [Thiên Khôi, Thiên Việt] branch indices
const KHOI_VIET_BY_STEM: readonly (readonly [number, number])[] = [
  [1, 7],
  [0, 8],
  [11, 9],
  [9, 11],
  [7, 1],
  [0, 8],
  [7, 1],
  [6, 2],
  [5, 3],
  [3, 5],
];

// Toàn Thư canonical 10-stem Tứ Hóa tuples [Lộc, Quyền, Khoa, Kỵ]
const TOAN_THU_SIHUA_BY_STEM: readonly (readonly [string, string, string, string])[] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
];

const CAT_TINH_FOR_MENH_LIST: readonly string[] = [
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
];

// ---------------------------------------------------------------------------
// 31 Verified Natal Patterns (Tử Vi Đẩu Số Toàn Thư · Quyển 1)
// ---------------------------------------------------------------------------

export const TOAN_THU_Q1_PATTERNS: readonly ToanThuPatternDefinition[] = [
  // ---- ĐỊNH PHÚ CỤC (4) ----
  {
    id: 'TT-DF-02',
    no: 2,
    group: 'dinh_phu',
    unit: 'chart',
    nameVi: 'Nhật Nguyệt Giáp Tài',
    nameHanViet: 'Nhật Nguyệt Giáp Tài',
    polarity: 'CAT',
    rarityPct: 2.768,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh', 'Tài Bạch'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Phú Cục',
    hanViet: 'Vũ thủ Mệnh, Nhật Nguyệt lai giáp thị dã, Tài Bạch cung diệc nhiên.',
    literalMeaningVi: 'Vũ Khúc thủ cung Mệnh hoặc Tài Bạch, Thái Dương và Thái Âm giáp hai cung liền kề.',
    modernInterpretationVi: 'Tài tinh Vũ Khúc được Nhật Nguyệt trợ lực hai bên: tư duy quản trị tài chính thực tế kết hợp tầm nhìn minh bạch và tích lũy bền bỉ.',
    actionableAdviceVi: 'Phát huy kỷ luật tài chính rõ ràng, kết hợp minh bạch sổ sách với dự phòng dài hạn.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Mệnh' },
            { op: 'star_in_relative_palace', star: 'Thái Âm', palace: 'Mệnh', relation: 'prev' },
            { op: 'star_in_relative_palace', star: 'Thái Dương', palace: 'Mệnh', relation: 'next' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Tài Bạch' },
            { op: 'star_in_relative_palace', star: 'Thái Âm', palace: 'Tài Bạch', relation: 'prev' },
            { op: 'star_in_relative_palace', star: 'Thái Dương', palace: 'Tài Bạch', relation: 'next' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DF-03',
    no: 3,
    group: 'dinh_phu',
    unit: 'chart',
    nameVi: 'Tài Lộc Giáp Mã',
    nameHanViet: 'Tài Lộc Giáp Mã',
    polarity: 'CAT',
    rarityPct: 0.142,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Phú Cục',
    hanViet: 'Mã thủ Mệnh, Vũ Lộc lai giáp thị dã, phùng sinh vượng vưu diệu.',
    literalMeaningVi: 'Thiên Mã thủ cung Mệnh, có Vũ Khúc và Lộc Tồn giáp hai bên cung Mệnh.',
    modernInterpretationVi: 'Năng động dịch chuyển gắn với Thiên Mã được bảo trợ bởi nguồn vốn và kỷ luật tài chính từ Vũ Khúc và Lộc Tồn, rất hiếm và thuận cho giao thương mở rộng.',
    actionableAdviceVi: 'Mạnh dạn mở rộng mạng lưới liên vùng hoặc giao thương đa thị trường nhưng giữ nguyên tắc kiểm soát dòng tiền.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Thiên Mã', palace: 'Mệnh' },
        { op: 'star_in_relative_palace', star: 'Vũ Khúc', palace: 'Mệnh', relation: 'prev' },
        { op: 'star_in_relative_palace', star: 'Lộc Tồn', palace: 'Mệnh', relation: 'next' },
      ],
    },
  },
  {
    id: 'TT-DF-05',
    no: 5,
    group: 'dinh_phu',
    unit: 'chart',
    nameVi: 'Nhật Nguyệt Chiếu Bích',
    nameHanViet: 'Nhật Nguyệt Chiếu Bích',
    polarity: 'CAT',
    rarityPct: 1.418,
    chapters: ['tai-dien'],
    anchorPalaces: ['Điền Trạch'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Phú Cục',
    hanViet: 'Nhật Nguyệt lâm Điền Trạch cung thị dã, hỉ cư mộ khố.',
    literalMeaningVi: 'Thái Dương và Thái Âm cùng đóng tại cung Điền Trạch, tự nhiên rơi vào cung Sửu hoặc Mùi.',
    modernInterpretationVi: 'Điền Trạch có đủ âm dương điều hòa, biểu hiện nền tảng an cư vững chãi và khả năng tích lũy tài sản cố định bền lâu.',
    actionableAdviceVi: 'Ưu tiên tích sản dài hạn và xây dựng không gian sống hài hòa ánh sáng – yên tĩnh.',
    predicate: {
      op: 'star_co_located',
      stars: ['Thái Dương', 'Thái Âm'],
      palace: 'Điền Trạch',
    },
  },
  {
    id: 'TT-DF-06',
    no: 6,
    group: 'dinh_phu',
    unit: 'chart',
    nameVi: 'Kim Xán Quang Huy',
    nameHanViet: 'Kim Xán Quang Huy',
    polarity: 'CAT',
    rarityPct: 0.539,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Phú Cục',
    hanViet: 'Thái Dương đơn thủ, Mệnh tại Ngọ cung thị dã.',
    literalMeaningVi: 'Thái Dương độc thủ cung Mệnh tại Ngọ, không có chính tinh khác đồng cung.',
    modernInterpretationVi: 'Thái Dương cực vượng tại Ngọ theo thế Nhật Lệ Trung Thiên: khí chất quang minh, chính trực, tầm nhìn rộng và có sức lan tỏa lớn.',
    actionableAdviceVi: 'Phát huy tinh thần phụng sự minh bạch và rèn sự lắng nghe để ánh sáng dẫn dắt không trở thành áp đặt.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [6] },
        { op: 'star_in_palace', star: 'Thái Dương', palace: 'Mệnh' },
        { op: 'palace_major_count', palace: 'Mệnh', exact: 1 },
      ],
    },
  },

  // ---- ĐỊNH QUÝ CỤC (22) ----
  {
    id: 'TT-DQ-01',
    no: 1,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Nhật Nguyệt Giáp Mệnh',
    nameHanViet: 'Nhật Nguyệt Giáp Mệnh',
    polarity: 'CAT',
    rarityPct: 0.742,
    chapters: ['ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Bất tọa Không Vong, ngộ phùng bản cung hữu cát tinh thị dã.',
    literalMeaningVi: 'Thái Dương và Thái Âm giáp hai bên cung Mệnh, Mệnh không lâm Không Vong và bản cung có ít nhất một cát tinh.',
    modernInterpretationVi: 'Được âm dương song chiếu từ hai bên cung Mệnh cùng nội lực cát tinh tại bản cung, tạo nền tảng hậu thuẫn cân bằng cả lý trí lẫn trực giác.',
    actionableAdviceVi: 'Tận dụng thế cân bằng giữa tầm nhìn công khai và hậu thuẫn gia đình để theo đuổi mục tiêu dài hạn.',
    predicate: {
      op: 'and',
      args: [
        {
          op: 'not',
          arg: {
            op: 'or',
            args: [
              { op: 'palace_has_flag', palace: 'Mệnh', flag: 'tuanTrung' },
              { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
            ],
          },
        },
        {
          op: 'or',
          args: [
            { op: 'palace_star_count_in', palace: 'Mệnh', stars: CAT_TINH_FOR_MENH_LIST, min: 1 },
            { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Mệnh' },
          ],
        },
        {
          op: 'or',
          args: [
            {
              op: 'and',
              args: [
                { op: 'star_in_relative_palace', star: 'Thái Dương', palace: 'Mệnh', relation: 'prev' },
                { op: 'star_in_relative_palace', star: 'Thái Âm', palace: 'Mệnh', relation: 'next' },
              ],
            },
            {
              op: 'and',
              args: [
                { op: 'star_in_relative_palace', star: 'Thái Âm', palace: 'Mệnh', relation: 'prev' },
                { op: 'star_in_relative_palace', star: 'Thái Dương', palace: 'Mệnh', relation: 'next' },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-02',
    no: 2,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Nhật Xuất Phù Tang',
    nameHanViet: 'Nhật Xuất Phù Tang',
    polarity: 'CAT',
    rarityPct: 1.735,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh', 'Quan Lộc'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Nhật tại Mão thủ Mệnh thị dã, thủ Quan Lộc cung diệc nhiên.',
    literalMeaningVi: 'Thái Dương đóng ở cung Mão thủ Mệnh hoặc thủ cung Quan Lộc.',
    modernInterpretationVi: 'Sinh khí vươn lên mạnh mẽ như mặt trời buổi sớm: sáng tạo, nhiệt huyết, dễ tạo uy tín trong sự nghiệp công hoặc học thuật.',
    actionableAdviceVi: 'Chủ động nhận nhiệm vụ tiên phong vào giai đoạn khởi dựng và duy trì tính minh bạch trong chuyên môn.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [3] },
            { op: 'star_in_palace', star: 'Thái Dương', palace: 'Mệnh' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Quan Lộc', branches: [3] },
            { op: 'star_in_palace', star: 'Thái Dương', palace: 'Quan Lộc' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-03',
    no: 3,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Nguyệt Lạc Hợi Cung (Nguyệt Lãng Thiên Môn)',
    nameHanViet: 'Nguyệt Lạc Hợi Cung',
    polarity: 'CAT',
    rarityPct: 0.86,
    chapters: ['ban-than', 'tai-dien'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Nguyệt tại Hợi thủ Mệnh thị dã, hựu danh Nguyệt Lãng Thiên Môn.',
    literalMeaningVi: 'Thái Âm đóng tại cung Hợi thủ Mệnh, còn gọi là Nguyệt Lãng Thiên Môn.',
    modernInterpretationVi: 'Thái Âm miếu địa tại Hợi: trí tuệ tĩnh tại, sâu sắc, giàu cảm nhận nghệ thuật hoặc nghiên cứu, tích lũy tài sản bền bỉ.',
    actionableAdviceVi: 'Phát huy chiều sâu tư duy và khả năng quản trị hậu cần, tài chính dài hạn trong sự điềm tĩnh.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [11] },
        { op: 'star_in_palace', star: 'Thái Âm', palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-04',
    no: 4,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Nguyệt Sinh Thương Hải',
    nameHanViet: 'Nguyệt Sinh Thương Hải',
    polarity: 'CAT',
    rarityPct: 0.903,
    chapters: ['tai-dien'],
    anchorPalaces: ['Điền Trạch'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Nguyệt tại Tý cung thủ Điền Trạch thị dã.',
    literalMeaningVi: 'Thái Âm đóng tại cung Tý thủ cung Điền Trạch.',
    modernInterpretationVi: 'Phúc khí an cư và nền tảng tích lũy gia sản dồi dào, hậu vận gia đạo yên ấm.',
    actionableAdviceVi: 'Xây dựng chiến lược tích lũy tài sản cố định từ sớm và giữ nếp sống gia đình hài hòa.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Điền Trạch', branches: [0] },
        { op: 'star_in_palace', star: 'Thái Âm', palace: 'Điền Trạch' },
      ],
    },
  },
  {
    id: 'TT-DQ-05',
    no: 5,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Phụ Bật Củng Chủ',
    nameHanViet: 'Phụ Bật Củng Chủ',
    polarity: 'CAT',
    rarityPct: 2.073,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Tử Vi thủ Mệnh, nhị tinh lai củng thị dã, giáp chi diệc nhiên.',
    literalMeaningVi: 'Tử Vi thủ Mệnh; Tả Phụ và Hữu Bật cùng hội Tam Phương Tứ Chính, hoặc giáp hai bên, hoặc đồng cung.',
    modernInterpretationVi: 'Đế tinh Tử Vi có Tả Hữu phò tá: năng lực điều phối tổ chức, thu hút cộng sự đắc lực và nhận được sự tin cậy của tập thể.',
    actionableAdviceVi: 'Chú trọng xây dựng đội ngũ kế cận và chia sẻ công trạng để phát huy trọn vẹn sức mạnh phò tá.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            {
              op: 'and',
              args: [
                { op: 'star_in_tam_phuong', star: 'Tả Phụ', palace: 'Mệnh' },
                { op: 'star_in_tam_phuong', star: 'Hữu Bật', palace: 'Mệnh' },
              ],
            },
            {
              op: 'and',
              args: [
                { op: 'star_in_relative_palace', star: 'Tả Phụ', palace: 'Mệnh', relation: 'prev' },
                { op: 'star_in_relative_palace', star: 'Hữu Bật', palace: 'Mệnh', relation: 'next' },
              ],
            },
            {
              op: 'and',
              args: [
                { op: 'star_in_relative_palace', star: 'Hữu Bật', palace: 'Mệnh', relation: 'prev' },
                { op: 'star_in_relative_palace', star: 'Tả Phụ', palace: 'Mệnh', relation: 'next' },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-06',
    no: 6,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Quân Thần Khánh Hội',
    nameHanViet: 'Quân Thần Khánh Hội',
    polarity: 'CAT',
    rarityPct: 0.121,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Tử Vi Tả Hữu đồng thủ Mệnh thị dã, cánh hội Tướng Vũ Âm diệu thượng.',
    literalMeaningVi: 'Tử Vi, Tả Phụ và Hữu Bật đồng cung tại Mệnh.',
    modernInterpretationVi: 'Vua tôi tương đắc ngay tại bản cung: khí chất lãnh đạo điềm đạm đi kèm mạng lưới cộng sự trung thành, rất thuận quản trị cấp cao.',
    actionableAdviceVi: 'Giữ phong thái khoan hòa, trọng dụng hiền tài và tránh độc đoán khi nắm quyền quyết định.',
    predicate: {
      op: 'star_co_located',
      stars: ['Tử Vi', 'Tả Phụ', 'Hữu Bật'],
      palace: 'Mệnh',
    },
  },
  {
    id: 'TT-DQ-08',
    no: 8,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Lộc Mã Bội Ấn',
    nameHanViet: 'Lộc Mã Bội Ấn',
    polarity: 'CAT',
    rarityPct: 0.314,
    chapters: ['nghe', 'tai-dien'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Mã tiền hữu Lộc, Ấn tinh đồng cung thị dã.',
    literalMeaningVi: 'Thiên Mã và Thiên Tướng đồng thủ Mệnh, Lộc Tồn hoặc Hóa Lộc đồng cung hoặc ở cung kế tiếp.',
    modernInterpretationVi: 'Sự xông xáo thực thi của Thiên Mã kết hợp uy tín giữ chữ tín từ Thiên Tướng và tài nguyên lộc khí, rất hợp vai trò đại diện, thương mại hoặc điều hành dự án lưu động.',
    actionableAdviceVi: 'Gắn tính cơ động với chuẩn mực pháp lý và chữ tín để phát triển bền vững.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_co_located', stars: ['Thiên Mã', 'Thiên Tướng'], palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            {
              op: 'or',
              args: [
                { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Mệnh' },
                { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
              ],
            },
            { op: 'star_in_relative_palace', star: 'Lộc Tồn', palace: 'Mệnh', relation: 'next' },
            { op: 'star_in_relative_palace', star: 'Hóa Lộc', palace: 'Mệnh', relation: 'next' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-09',
    no: 9,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Tọa Quý Hướng Quý',
    nameHanViet: 'Tọa Quý Hướng Quý',
    polarity: 'CAT',
    rarityPct: 4.606,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Vị Khôi Việt tại Mệnh điệt tương tọa củng thị dã.',
    literalMeaningVi: 'Thiên Khôi ở Mệnh và Thiên Việt ở đối cung Thiên Di hoặc ngược lại.',
    modernInterpretationVi: 'Trong có cốt cách quý nhân tự trọng, ngoài xã hội dễ gặp người nâng đỡ đồng thanh tương ứng.',
    actionableAdviceVi: 'Giữ thái độ tử tế, tôn trọng tri thức và chủ động kết nối cố vấn hoặc cộng đồng chuyên môn.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Thiên Khôi', palace: 'Mệnh' },
            { op: 'star_in_relative_palace', star: 'Thiên Việt', palace: 'Mệnh', relation: 'opposite' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Thiên Việt', palace: 'Mệnh' },
            { op: 'star_in_relative_palace', star: 'Thiên Khôi', palace: 'Mệnh', relation: 'opposite' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-11',
    no: 11,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Thất Sát Triều Đẩu',
    nameHanViet: 'Thất Sát Triều Đẩu',
    polarity: 'CAT',
    rarityPct: 2.883,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Thất Sát triều đẩu, tước lộc vinh xương.',
    literalMeaningVi: 'Thất Sát thủ Mệnh tại bốn cung Tý, Dần, Ngọ, Thân.',
    modernInterpretationVi: 'Bản lĩnh quyết đoán, dám gánh vác việc lớn, có khả năng đột phá trong quản trị khủng hoảng hoặc lĩnh vực cạnh tranh cao.',
    actionableAdviceVi: 'Rèn sự điềm tĩnh và lắng nghe tập thể để uy lực quyết đoán không biến thành đơn độc.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Thất Sát', palace: 'Mệnh' },
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 2, 6, 8] },
      ],
    },
  },
  {
    id: 'TT-DQ-13',
    no: 13,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Minh Châu Xuất Hải',
    nameHanViet: 'Minh Châu Xuất Hải',
    polarity: 'CAT',
    rarityPct: 0.881,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh', 'Thiên Di'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Mệnh tại Mùi cung Vô Chính Diệu, đối cung Sửu Nhật Nguyệt đồng độ củng chiếu.',
    literalMeaningVi: 'Mệnh tại Mùi Vô Chính Diệu, đối cung Sửu có Thái Dương và Thái Âm đồng cung chiếu về.',
    modernInterpretationVi: 'Tuy bản cung Mệnh Vô Chính Diệu nhưng thế đứng tiếp nhận ánh sáng hội tụ từ đối cung và Tam Hợp, học sâu hiểu rộng và tỏa sáng khi trưởng thành.',
    actionableAdviceVi: 'Tìm môi trường năng động bên ngoài để phát huy trọn vẹn ánh sáng hội tụ về Mệnh.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [7] },
        { op: 'palace_major_count', palace: 'Mệnh', exact: 0 },
        { op: 'star_in_relative_palace', star: 'Thái Dương', palace: 'Mệnh', relation: 'opposite' },
        { op: 'star_in_relative_palace', star: 'Thái Âm', palace: 'Mệnh', relation: 'opposite' },
      ],
    },
  },
  {
    id: 'TT-DQ-14',
    no: 14,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Nhật Nguyệt Đồng Lâm',
    nameHanViet: 'Nhật Nguyệt Đồng Lâm',
    polarity: 'TRUNG',
    rarityPct: 1.415,
    chapters: ['ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Nhật Nguyệt đồng lâm, quan cư hầu bá.',
    literalMeaningVi: 'Thái Dương và Thái Âm đồng cung thủ Mệnh tại Sửu hoặc Mùi.',
    modernInterpretationVi: 'Nội tâm dung hợp hai cực đối lập: lúc nhiệt tình cởi mở, lúc trầm tư thận trọng; khi điều hòa được nhịp nóng–lạnh sẽ tạo năng lực cân bằng hiếm có.',
    actionableAdviceVi: 'Giữ nhất quán trong cam kết với người khác để tránh thay đổi tâm trạng đột ngột.',
    predicate: {
      op: 'star_co_located',
      stars: ['Thái Dương', 'Thái Âm'],
      palace: 'Mệnh',
    },
  },
  {
    id: 'TT-DQ-15',
    no: 15,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Hình Tù Giáp Ấn',
    nameHanViet: 'Hình Tù Giáp Ấn',
    polarity: 'TRUNG',
    rarityPct: 1.39,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh', 'Thân'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Thiên Hình Liêm Trinh đồng lâm Thân Mệnh, chủ vũ dũng chi nhân.',
    literalMeaningVi: 'Thiên Hình và Liêm Trinh đồng cung tại Mệnh hoặc tại Thân.',
    modernInterpretationVi: 'Tính kỷ luật nghiêm minh, cương trực và bản lĩnh hành động dứt khoát; hợp các ngành pháp chế, kiểm toán, an ninh, kỹ thuật chính xác hoặc điều hành kỷ luật.',
    actionableAdviceVi: 'Chuyển hóa tính nguyên tắc nghiêm khắc thành kỷ luật nghề nghiệp chuẩn mực thay vì áp đặt trong đời sống tình cảm.',
    predicate: {
      op: 'or',
      args: [
        { op: 'star_co_located', stars: ['Thiên Hình', 'Liêm Trinh'], palace: 'Mệnh' },
        { op: 'star_co_located', stars: ['Thiên Hình', 'Liêm Trinh'], palace: 'Thân' },
      ],
    },
  },
  {
    id: 'TT-DQ-16',
    no: 16,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội)',
    nameHanViet: 'Khoa Quyền Lộc Củng',
    polarity: 'CAT',
    rarityPct: 4.781,
    chapters: ['ban-than', 'nghe', 'tai-dien'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Khoa Quyền Lộc củng, danh dự chiêu chương.',
    literalMeaningVi: 'Hóa Lộc, Hóa Quyền và Hóa Khoa cùng hội tụ trong Tam Phương Tứ Chính cung Mệnh.',
    modernInterpretationVi: 'Hội tụ đủ ba đòn bẩy: cơ hội tài lộc, năng lực thực thi và uy tín tri thức, thuận lợi đạt thành tựu được xã hội công nhận.',
    actionableAdviceVi: 'Biết đủ và giữ khiêm cung khi thuận lợi; chủ động chia sẻ giá trị để danh tiếng bền vững.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Mệnh' },
        { op: 'star_in_tam_phuong', star: 'Hóa Quyền', palace: 'Mệnh' },
        { op: 'star_in_tam_phuong', star: 'Hóa Khoa', palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-17',
    no: 17,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Tham Hỏa Tương Phùng',
    nameHanViet: 'Tham Hỏa Tương Phùng',
    polarity: 'CAT',
    rarityPct: 0.089,
    chapters: ['tai-dien', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Vị nhị tinh thủ Mệnh đồng cư miếu vượng thị dã.',
    literalMeaningVi: 'Tham Lang và Hỏa Tinh đồng cung thủ Mệnh và cả hai đều ở vị trí Miếu hoặc Vượng.',
    modernInterpretationVi: 'Cách cục bùng nổ mạnh mẽ hiếm gặp: khát vọng lớn gặp chất xúc tác quyết liệt tạo bước ngoặt bất ngờ về tài năng hoặc sự nghiệp.',
    actionableAdviceVi: 'Tích lũy kỹ năng bài bản trước thời điểm bứt phá để giữ thành quả lâu dài sau giai đoạn tăng tốc nhanh.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_co_located', stars: ['Tham Lang', 'Hỏa Tinh'], palace: 'Mệnh' },
        { op: 'star_brightness_in', star: 'Tham Lang', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
        { op: 'star_brightness_in', star: 'Hỏa Tinh', palace: 'Mệnh', levels: ['Miếu', 'Vượng'] },
      ],
    },
  },
  {
    id: 'TT-DQ-18',
    no: 18,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Vũ Khúc Thủ Viên',
    nameHanViet: 'Vũ Khúc Thủ Viên',
    polarity: 'CAT',
    rarityPct: 0.713,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Vũ thủ Mệnh Mão cung thị dã, dư bất thị.',
    literalMeaningVi: 'Vũ Khúc thủ Mệnh tại cung Mão.',
    modernInterpretationVi: 'Khí chất cương trực, quyết đoán tài chính tại cung Mão: nói đi đôi với làm, hợp khai phá dự án mới.',
    actionableAdviceVi: 'Chú trọng sự mềm dẻo trong giao tiếp để đối tác cảm nhận được thiện chí đằng sau sự thẳng thắn.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [3] },
        { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-19',
    no: 19,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Phủ Tướng Triều Viên',
    nameHanViet: 'Phủ Tướng Triều Viên',
    polarity: 'CAT',
    rarityPct: 1.393,
    chapters: ['nghe', 'tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh', 'Tài Bạch', 'Quan Lộc'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Phủ Tướng đồng lai hội Mệnh cung, toàn gia thực lộc.',
    literalMeaningVi: 'Mệnh tại Dần hoặc Thân, Thiên Phủ và Thiên Tướng phân thủ hai cung Tài Bạch và Quan Lộc triều về Mệnh.',
    modernInterpretationVi: 'Tài Bạch và Quan Lộc giữ trọn bộ đôi Thiên Phủ – Thiên Tướng vững vàng, tạo hậu phương nguồn lực và uy tín nghề nghiệp ổn định.',
    actionableAdviceVi: 'Phát huy phong cách làm việc chuẩn mực, đáng tin cậy trong quản trị tài sản và điều hành tổ chức.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [2, 8] },
        {
          op: 'or',
          args: [
            {
              op: 'and',
              args: [
                { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Tài Bạch' },
                { op: 'star_in_palace', star: 'Thiên Tướng', palace: 'Quan Lộc' },
              ],
            },
            {
              op: 'and',
              args: [
                { op: 'star_in_palace', star: 'Thiên Tướng', palace: 'Tài Bạch' },
                { op: 'star_in_palace', star: 'Thiên Phủ', palace: 'Quan Lộc' },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-20',
    no: 20,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Tử Phủ Triều Viên (Tử Phủ Đồng Cung Dần Thân)',
    nameHanViet: 'Tử Phủ Triều Viên',
    polarity: 'CAT',
    rarityPct: 1.5,
    chapters: ['ban-than', 'tai-dien'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Tử Phủ đồng cung, chung thân phúc hậu.',
    literalMeaningVi: 'Mệnh tọa tại Dần hoặc Thân có Tử Vi và Thiên Phủ đồng cung thủ Mệnh.',
    modernInterpretationVi: 'Song đế tinh Tử Vi – Thiên Phủ đồng tọa bản cung: khí độ điềm tĩnh, khả năng bao quát chiến lược lẫn giữ nguồn lực thực tế.',
    actionableAdviceVi: 'Tránh an phận thủ thường quá sớm; đặt mục tiêu đóng góp dài hạn xứng tầm năng lực bao quát.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [2, 8] },
        { op: 'star_co_located', stars: ['Tử Vi', 'Thiên Phủ'], palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-21',
    no: 21,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Văn Tinh Ám Củng (Xương Khúc Giáp Mệnh)',
    nameHanViet: 'Văn Tinh Ám Củng',
    polarity: 'CAT',
    rarityPct: 2.737,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Văn tinh ám củng, Xương Khúc giáp Mệnh tối vi kỳ.',
    literalMeaningVi: 'Văn Xương và Văn Khúc giáp hai bên cung Mệnh.',
    modernInterpretationVi: 'Hai văn tinh Văn Xương và Văn Khúc kẹp hai bên cung Mệnh: tư chất học thuật xuất sắc, văn phong thanh nhã và khả năng diễn đạt thuyết phục.',
    actionableAdviceVi: 'Phát huy thế mạnh viết lách, nghiên cứu, sư phạm hoặc truyền thông tri thức bài bản.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'star_in_relative_palace', star: 'Văn Xương', palace: 'Mệnh', relation: 'prev' },
            { op: 'star_in_relative_palace', star: 'Văn Khúc', palace: 'Mệnh', relation: 'next' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'star_in_relative_palace', star: 'Văn Khúc', palace: 'Mệnh', relation: 'prev' },
            { op: 'star_in_relative_palace', star: 'Văn Xương', palace: 'Mệnh', relation: 'next' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-22',
    no: 22,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Quyền Lộc Sinh Phùng',
    nameHanViet: 'Quyền Lộc Sinh Phùng',
    polarity: 'CAT',
    rarityPct: 0.48,
    chapters: ['nghe', 'tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Nhị tinh thủ Mệnh miếu vượng thị dã, hãm bất thị.',
    literalMeaningVi: 'Hóa Quyền và Hóa Lộc đồng thủ cung Mệnh.',
    modernInterpretationVi: 'Khả năng tự chủ quyền lực đi liền với sinh khí tài lộc ngay tại bản mệnh, thuận cho tự kinh doanh hoặc giữ vai trò điều hành chủ chốt.',
    actionableAdviceVi: 'Giữ sự cân bằng giữa tham vọng mở rộng và trách nhiệm với đội ngũ.',
    predicate: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Mệnh' },
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-23',
    no: 23,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Dương Nhận Nhập Miếu (Kình Dương Tứ Mộ)',
    nameHanViet: 'Dương Nhận Nhập Miếu',
    polarity: 'CAT',
    rarityPct: 1.683,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Thìn Tuất Sửu Mùi thủ Mệnh ngộ cát thị dã.',
    literalMeaningVi: 'Mệnh tại Tứ Mộ Sửu, Thìn, Mùi hoặc Tuất, có Kình Dương thủ Mệnh và bản cung có ít nhất một cát tinh.',
    modernInterpretationVi: 'Kình Dương đắc địa ở Tứ Mộ gặp cát tinh hóa giải: biến sự gai góc, quyết liệt thành nghị lực vượt khó và uy quyền thực thi sắc bén.',
    actionableAdviceVi: 'Hướng sự quyết liệt vào mục tiêu xây dựng và kỷ luật chuyên môn thay vì tranh chấp nhỏ nhặt.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [1, 4, 7, 10] },
        { op: 'star_in_palace', star: 'Kình Dương', palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            { op: 'palace_star_count_in', palace: 'Mệnh', stars: CAT_TINH_FOR_MENH_LIST, min: 1 },
            { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DQ-24',
    no: 24,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Cự Cơ Cư Mão',
    nameHanViet: 'Cự Cơ Cư Mão',
    polarity: 'CAT',
    rarityPct: 0.946,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Cự Cơ đồng cung, công khanh chi vị.',
    literalMeaningVi: 'Cự Môn và Thiên Cơ đồng cung thủ Mệnh tại cung Mão.',
    modernInterpretationVi: 'Tư duy phân tích hệ thống của Thiên Cơ kết hợp năng lực ngôn ngữ, phản biện sắc bén của Cự Môn tại đất Mộc vượng Mão: hợp tham mưu, luật pháp, giáo dục hoặc công nghệ.',
    actionableAdviceVi: 'Giữ lời nói chân thành và có chứng cứ rõ ràng để tài hùng biện trở thành cầu nối xây dựng.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [3] },
        { op: 'star_co_located', stars: ['Cự Môn', 'Thiên Cơ'], palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DQ-25',
    no: 25,
    group: 'dinh_quy',
    unit: 'chart',
    nameVi: 'Minh Lộc Ám Lộc (bản Toàn Thư)',
    nameHanViet: 'Minh Lộc Ám Lộc',
    polarity: 'CAT',
    rarityPct: 0.702,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh', 'Thiên Di'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục',
    hanViet: 'Minh Lộc Ám Lộc, cẩm thượng thiêm hoa.',
    literalMeaningVi: 'Lộc Tồn thủ Mệnh và đối cung Thiên Di có Hóa Lộc xung chiếu.',
    modernInterpretationVi: 'Nội tại có nền tảng tích lũy vững từ Lộc Tồn bản cung, đồng thời môi trường bên ngoài mang lại cơ hội tài lộc từ Hóa Lộc đối cung xung chiếu.',
    actionableAdviceVi: 'Phát huy cả nội lực tiết kiệm lẫn giao lưu hợp tác bên ngoài để gia tăng hiệu suất tài chính.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Mệnh' },
        { op: 'star_in_relative_palace', star: 'Hóa Lộc', palace: 'Mệnh', relation: 'opposite' },
      ],
    },
  },

  // ---- ĐỊNH BẦN TIỆN CỤC (5) ----
  {
    id: 'TT-DB-01',
    no: 1,
    group: 'dinh_ban_tien',
    unit: 'chart',
    nameVi: 'Sinh Bất Phùng Thời',
    nameHanViet: 'Sinh Bất Phùng Thời',
    polarity: 'HUNG',
    rarityPct: 2.4,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục',
    hanViet: 'Mệnh tọa Không Vong phùng Liêm Trinh thị dã.',
    literalMeaningVi: 'Cung Mệnh lâm Tuần Trung hoặc Triệt Lộ và có Liêm Trinh tọa thủ.',
    modernInterpretationVi: 'Hoài bão và lý tưởng cao gắn với Liêm Trinh dễ trải qua giai đoạn đầu chưa gặp thời hoặc đổi hướng nghề nghiệp so với dự tính ban đầu do tác động của Không Vong.',
    actionableAdviceVi: 'Kiên nhẫn rèn nội lực trong giai đoạn đầu, tránh nóng vội đốt cháy giai đoạn; sang trung vận khi qua lực cản Tuần Triệt sẽ vững vàng hơn.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            { op: 'palace_has_flag', palace: 'Mệnh', flag: 'tuanTrung' },
            { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DB-02',
    no: 2,
    group: 'dinh_ban_tien',
    unit: 'chart',
    nameVi: 'Lộc Phùng Lưỡng Sát',
    nameHanViet: 'Lộc Phùng Lưỡng Sát',
    polarity: 'HUNG',
    rarityPct: 0.124,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục',
    hanViet: 'Lộc tọa Không Vong hựu phùng Không Kiếp sát tinh thị dã.',
    literalMeaningVi: 'Lộc Tồn hoặc Hóa Lộc tọa Mệnh lâm Không Vong, đồng thời gặp cả Địa Không và Địa Kiếp đồng cung Mệnh.',
    modernInterpretationVi: 'Tài nguyên dễ biến động mạnh theo chu kỳ lên xuống bất ngờ khi Không Kiếp đồng cung tại Mệnh, đòi hỏi kỷ luật quản trị rủi ro cực chặt.',
    actionableAdviceVi: 'Phân tách quỹ dự phòng an toàn khỏi dòng vốn mạo hiểm, không dồn toàn lực vào một kênh đầu cơ.',
    predicate: {
      op: 'and',
      args: [
        {
          op: 'or',
          args: [
            { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
          ],
        },
        {
          op: 'or',
          args: [
            { op: 'palace_has_flag', palace: 'Mệnh', flag: 'tuanTrung' },
            { op: 'palace_has_flag', palace: 'Mệnh', flag: 'trietLo' },
          ],
        },
        { op: 'star_co_located', stars: ['Địa Không', 'Địa Kiếp'], palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-DB-05',
    no: 5,
    group: 'dinh_ban_tien',
    unit: 'chart',
    nameVi: 'Tài Dữ Tù Cừu',
    nameHanViet: 'Tài Dữ Tù Cừu',
    polarity: 'HUNG',
    rarityPct: 2.816,
    chapters: ['ban-than', 'tai-dien'],
    anchorPalaces: ['Mệnh', 'Thân'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục',
    hanViet: 'Vũ Trinh đồng thủ Thân Mệnh thị dã.',
    literalMeaningVi: 'Vũ Khúc và Liêm Trinh phân thủ hai cung Mệnh và Thân.',
    modernInterpretationVi: 'Sự giằng co giữa thực dụng tài chính của Vũ Khúc và lý tưởng nguyên tắc nghiêm ngặt của Liêm Trinh, dễ tự tạo áp lực nội tâm trong các quyết định tiền bạc – danh dự.',
    actionableAdviceVi: 'Tách bạch rạch ròi giữa nguyên tắc công việc và mục tiêu tài chính, tìm cân bằng giữa lý tưởng và thực tiễn.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Mệnh' },
            { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Thân' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Mệnh' },
            { op: 'star_in_palace', star: 'Vũ Khúc', palace: 'Thân' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-DB-06',
    no: 6,
    group: 'dinh_ban_tien',
    unit: 'chart',
    nameVi: 'Phá Quân Cư Hãm (cách Nhất Sinh Cô Bần)',
    nameHanViet: 'Phá Quân Cư Hãm',
    polarity: 'HUNG',
    rarityPct: 1.4,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục',
    hanViet: 'Vị Phá thủ Mệnh tinh hãm địa thị dã.',
    literalMeaningVi: 'Phá Quân thủ Mệnh tại vị trí Hãm địa Mão hoặc Dậu.',
    modernInterpretationVi: 'Phá Quân tại Mão hoặc Dậu mang tính bứt phá, ít chịu đi theo lối mòn nên thời trẻ hay thay đổi, tự lập vất vả; rất hợp nghề kỹ nghệ chuyên sâu, cải cách hoặc tự doanh tinh gọn.',
    actionableAdviceVi: 'Xây dựng một tay nghề chuyên môn thật sắc bén và kỷ luật tài chính cá nhân để biến tính cách phá cách thành năng lực đổi mới.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Phá Quân', palace: 'Mệnh' },
        { op: 'star_brightness_in', star: 'Phá Quân', palace: 'Mệnh', levels: ['Hãm'] },
      ],
    },
  },
  {
    id: 'TT-DB-08',
    no: 8,
    group: 'dinh_ban_tien',
    unit: 'chart',
    nameVi: 'Lưỡng Trùng Hoa Cái',
    nameHanViet: 'Lưỡng Trùng Hoa Cái',
    polarity: 'TRUNG',
    rarityPct: 0.093,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục',
    hanViet: 'Vị Lộc Tồn Hóa Lộc tọa Mệnh ngộ Không Kiếp thị dã.',
    literalMeaningVi: 'Song Lộc gồm Lộc Tồn và Hóa Lộc đồng tọa Mệnh nhưng gặp Địa Không hoặc Địa Kiếp đồng cung.',
    modernInterpretationVi: 'Cơ hội tài lộc lớn đi kèm sự thanh cao hoặc biến động đột ngột từ Không và Kiếp; tiền bạc dễ vào rồi ra nếu thiếu cơ chế giữ tài sản.',
    actionableAdviceVi: 'Chuyển hóa lợi nhuận thành tài sản cố định hoặc giá trị tri thức, tránh giữ tiền mặt quá nhiều trong kênh biến động.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Mệnh' },
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            { op: 'star_in_palace', star: 'Địa Không', palace: 'Mệnh' },
            { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
] as const;

// ---------------------------------------------------------------------------
// 4 Verified Non-Medical Định Tạp Cục Patterns (Đại Hạn)
// ---------------------------------------------------------------------------

export const TOAN_THU_DINH_TAP_PATTERNS: readonly ToanThuDinhTapPatternDefinition[] = [
  {
    id: 'TT-DT-01',
    no: 1,
    group: 'dinh_tap',
    unit: 'dai_han',
    nameVi: 'Phong Vân Tế Hội',
    nameHanViet: 'Phong Vân Tế Hội',
    polarity: 'CAT',
    chapters: ['theo-nam'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục',
    hanViet: 'Thân Mệnh tuy nhược, nhị hạn phùng Lộc Mã thị dã.',
    literalMeaningVi: 'Gốc Mệnh và Thân đều yếu, nhưng bước vào Đại Hạn có Tam Phương hội Lộc Tồn hoặc Hóa Lộc cùng Thiên Mã.',
    modernInterpretationVi: 'Dù xuất phát điểm bản mệnh khiêm tốn, nhưng gặp đúng chu kỳ Đại Hạn thuận gió hội Lộc Mã giao trì sẽ tạo bước nhảy vọt đáng kể.',
    actionableAdviceVi: 'Kiên trì tích lũy kỹ năng chờ đúng Đại Hạn thuận lợi để chủ động dịch chuyển và nắm bắt cơ hội.',
  },
  {
    id: 'TT-DT-02',
    no: 2,
    group: 'dinh_tap',
    unit: 'dai_han',
    nameVi: 'Cẩm Thượng Thiêm Hoa',
    nameHanViet: 'Cẩm Thượng Thiêm Hoa',
    polarity: 'CAT',
    chapters: ['theo-nam'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục',
    hanViet: 'Vị hạn phá ác tinh nhi hành cát địa thị dã.',
    literalMeaningVi: 'Cung Đại Hạn có sát tinh tọa thủ nhưng bản cung chính tinh sáng và Tam Phương hội Lục Cát hoặc Tam Hóa tạo thế Hạn Hảo.',
    modernInterpretationVi: 'Tuy giai đoạn Đại Hạn có thử thách từ sát tinh tại bản cung, nhưng nền tảng xung quanh vững vàng giúp chuyển áp lực thành thành tựu.',
    actionableAdviceVi: 'Tự tin tiến bước trong chu kỳ này, coi thử thách nhỏ như động lực hoàn thiện thêm năng lực.',
  },
  {
    id: 'TT-DT-03',
    no: 3,
    group: 'dinh_tap',
    unit: 'dai_han',
    nameVi: 'Lộc Suy Mã Khốn',
    nameHanViet: 'Lộc Suy Mã Khốn',
    polarity: 'HUNG',
    chapters: ['theo-nam'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục',
    hanViet: 'Hạn phùng Thất Sát Lộc Mã Không Vong thị dã.',
    literalMeaningVi: 'Lộc Tồn lâm Không Vong và Thiên Mã lâm Không Vong, đồng thời Đại Hạn có Tam Phương hội Thất Sát.',
    modernInterpretationVi: 'Giai đoạn Đại Hạn đòi hỏi thận trọng: nguồn lực và khả năng xoay trở tạm bị bó hẹp trong khi áp lực công việc tăng lên.',
    actionableAdviceVi: 'Ưu tiên phòng thủ tài chính, không mở rộng vay nợ mạo hiểm và tập trung giải quyết dứt điểm từng việc nhỏ.',
  },
  {
    id: 'TT-DT-08',
    no: 8,
    group: 'dinh_tap',
    unit: 'dai_han',
    nameVi: 'Khô Mộc Phùng Xuân',
    nameHanViet: 'Khô Mộc Phùng Xuân',
    polarity: 'CAT',
    chapters: ['theo-nam'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục',
    hanViet: 'Vị Mệnh suy hạn hảo thị dã.',
    literalMeaningVi: 'Bản cung Mệnh yếu nhưng bước vào Đại Hạn sáng sủa hội cát tinh, sạch Không Kiếp và Kình Đà tại bản cung hạn.',
    modernInterpretationVi: 'Như cây khô gặp mưa xuân: dù nền tảng gốc ban đầu còn mỏng hay nhiều trở ngại, bước vào giai đoạn Đại Hạn tốt vẫn hồi sinh và gặt hái thành tựu rực rỡ.',
    actionableAdviceVi: 'Mạnh dạn nắm bắt vận hội mới khi Đại Hạn chuyển sang cung mạnh, không để mặc cảm xuất phát điểm cản trở bước tiến.',
  },
] as const;

// ---------------------------------------------------------------------------
// 14 Classical Key Verses (Thái Vi Phú & Cốt Tủy Phú — Sanitized)
// ---------------------------------------------------------------------------

export const TOAN_THU_KEY_VERSES: readonly ToanThuKeyVerseDefinition[] = [
  {
    id: 'TT-V-01',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Lộc Phùng Xung Phá & Mã Ngộ Không Vong',
    nameHanViet: 'Lộc Phùng Xung Phá・Mã Ngộ Không Vong',
    polarity: 'HUNG',
    rarityPct: 3.585,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Lộc phùng xung phá, cát xứ tàng hung. Mã ngộ Không Vong, chung thân bôn tẩu.',
    literalMeaningVi: 'Lộc gặp Không Kiếp hoặc Hóa Kỵ xung phá thì trong cái tốt ẩn chứa rủi ro; Thiên Mã gặp Không Vong dễ vất vả bôn ba.',
    modernInterpretationVi: 'Khi cơ hội tài lộc đi kèm yếu tố gây hao tổn hoặc bất ngờ từ Không Kiếp hay Hóa Kỵ, thành quả dễ đi kèm chi phí ẩn hoặc biến động hợp đồng.',
    actionableAdviceVi: 'Kiểm soát kỹ điều khoản tài chính, tránh chủ quan trước các cơ hội sinh lời quá nhanh.',
    predicate: {
      op: 'and',
      args: [
        {
          op: 'or',
          args: [
            { op: 'star_in_palace', star: 'Lộc Tồn', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh' },
          ],
        },
        {
          op: 'or',
          args: [
            { op: 'star_in_palace', star: 'Địa Không', palace: 'Mệnh' },
            { op: 'star_in_palace', star: 'Địa Kiếp', palace: 'Mệnh' },
            { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-V-02',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Lộc Mã Giao Trì',
    nameHanViet: 'Lộc Mã Giao Trì',
    polarity: 'CAT',
    rarityPct: 18.5,
    chapters: ['tai-dien', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Nhật Nguyệt tối hiềm phản bối, Lộc Mã tối hỉ giao trì.',
    literalMeaningVi: 'Nhật Nguyệt kỵ nhất phản bối thất huy; Lộc và Mã ưa nhất cùng hội họp tương trì trong Tam Phương.',
    modernInterpretationVi: 'Tài lộc phát sinh từ sự năng động, giao thương, dịch chuyển và kết nối thị trường rộng lớn.',
    actionableAdviceVi: 'Ưu tiên công việc cần di chuyển, thương mại liên vùng hoặc mở rộng hợp tác đối ngoại.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_tam_phuong', star: 'Thiên Mã', palace: 'Mệnh' },
        {
          op: 'or',
          args: [
            { op: 'star_in_tam_phuong', star: 'Lộc Tồn', palace: 'Mệnh' },
            { op: 'star_in_tam_phuong', star: 'Hóa Lộc', palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-V-03',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Nhật Lệ Trung Thiên & Thủy Trừng Quế Ngạc',
    nameHanViet: 'Nhật Lệ Trung Thiên・Thủy Trừng Quế Ngạc',
    polarity: 'CAT',
    rarityPct: 1.455,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Thái Dương cư Ngọ vị chi Nhật Lệ Trung Thiên; Thái Âm cư Tý hiệu viết Thủy Trừng Quế Ngạc.',
    literalMeaningVi: 'Thái Dương tại Ngọ rực rỡ giữa trời; Thái Âm tại Tý đồng cung Thiên Đồng thanh khiết liêm chính.',
    modernInterpretationVi: 'Một bên là khí phách lãnh đạo quang minh khi Nhật cư Ngọ, một bên là trí tuệ thanh liêm, thâm trầm và tài tham mưu trung thực khi Nguyệt cư Tý.',
    actionableAdviceVi: 'Giữ vững đạo đức nghề nghiệp và sự minh bạch; đây là thế cách càng làm lâu năm càng có uy tín cao.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [6] },
            { op: 'star_in_palace', star: 'Thái Dương', palace: 'Mệnh' },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [0] },
            { op: 'star_co_located', stars: ['Thái Âm', 'Thiên Đồng'], palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-V-04',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Phiếm Thủy Đào Hoa & Phong Lưu Thái Trượng',
    nameHanViet: 'Phiếm Thủy Đào Hoa・Phong Lưu Thái Trượng',
    polarity: 'HUNG',
    rarityPct: 2.156,
    chapters: ['tinh-cam', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Tham cư Hợi Tý danh vi Phiếm Thủy Đào Hoa; Hình ngộ Tham Lang hiệu viết Phong Lưu Thái Trượng.',
    literalMeaningVi: 'Tham Lang tại Hợi hoặc Tý gọi là Phiếm Thủy Đào Hoa; Thiên Hình gặp Tham Lang gọi là Phong Lưu Thái Trượng.',
    modernInterpretationVi: 'Sức hút giao tiếp, nghệ thuật và cảm xúc rất mạnh nhưng dễ vướng rắc rối tình cảm nếu thiếu kỷ luật ranh giới.',
    actionableAdviceVi: 'Chuyển hóa sức hấp dẫn thành tài năng nghệ thuật, ngoại giao và giữ ranh giới rõ ràng trong quan hệ.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 11] },
            { op: 'star_in_palace', star: 'Tham Lang', palace: 'Mệnh' },
          ],
        },
        { op: 'star_co_located', stars: ['Thiên Hình', 'Tham Lang'], palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-V-05',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Sát Liêm Đồng Vị & Phá Quân Ám Diệu',
    nameHanViet: 'Sát Liêm Đồng Vị・Phá Quân Ám Diệu',
    polarity: 'HUNG',
    rarityPct: 2.984,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh', 'Thiên Di'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Thất Sát Liêm Trinh đồng vị, hành lộ cẩn phòng; Phá Quân ám diệu đồng hương, thủy trình nghi thận trọng.',
    literalMeaningVi: 'Thất Sát và Liêm Trinh đồng cung tại Mệnh hoặc Thiên Di, hay Phá Quân gặp Văn Khúc tại Tý hoặc Hợi, nhắc giữ điềm tĩnh và cẩn trọng khi đi xa hoặc di chuyển đường thủy.',
    modernInterpretationVi: 'Cảnh báo cổ thư về tính xung động khi di chuyển xa hoặc chủ quan trong an toàn đi lại đường bộ và đường thủy khi Sát–Liêm hoặc Phá–Khúc hội tụ.',
    actionableAdviceVi: 'Tuyệt đối tuân thủ quy tắc an toàn đi lại, quản trị căng thẳng tinh thần và kiểm tra kỹ phương án bảo hộ lao động.',
    predicate: {
      op: 'or',
      args: [
        { op: 'star_co_located', stars: ['Thất Sát', 'Liêm Trinh'], palace: 'Mệnh' },
        { op: 'star_co_located', stars: ['Thất Sát', 'Liêm Trinh'], palace: 'Thiên Di' },
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 11] },
            { op: 'star_co_located', stars: ['Phá Quân', 'Văn Khúc'], palace: 'Mệnh' },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-V-06',
    group: 'thai_vi_phu',
    unit: 'chart',
    nameVi: 'Nhật Hội Xương Tại Quan & Nguyệt Hội Khúc Tại Thê',
    nameHanViet: 'Thái Dương Hội Văn Xương Ư Quan・Thái Âm Hội Văn Khúc Ư Thê',
    polarity: 'CAT',
    rarityPct: 1.268,
    chapters: ['nghe', 'tinh-cam'],
    anchorPalaces: ['Quan Lộc', 'Phu Thê'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Thái Vi Phú',
    hanViet: 'Thái Dương hội Văn Xương ư Quan Lộc, hoàng điện triều ban; Thái Âm hội Văn Khúc ư Thê cung, thiềm cung chiết quế.',
    literalMeaningVi: 'Thái Dương hội Văn Xương tại Quan Lộc chủ hiển đạt công danh; Thái Âm hội Văn Khúc tại Phu Thê chủ văn tài xuất sắc và phối ngẫu thanh nhã.',
    modernInterpretationVi: 'Sự nghiệp sáng rõ nhờ học thức chính quy khi Nhật–Xương tại Quan hoặc gia đạo êm ấm, bạn đời tinh tế, đồng điệu tri thức nghệ thuật khi Nguyệt–Khúc tại Phu Thê.',
    actionableAdviceVi: 'Đầu tư vào bằng cấp, nghiên cứu chuẩn mực và nuôi dưỡng giao tiếp tinh tế trong hôn nhân.',
    predicate: {
      op: 'or',
      args: [
        { op: 'star_co_located', stars: ['Thái Dương', 'Văn Xương'], palace: 'Quan Lộc' },
        { op: 'star_co_located', stars: ['Thái Âm', 'Văn Khúc'], palace: 'Phu Thê' },
      ],
    },
  },
  {
    id: 'TT-V-07',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Mệnh Vô Chính Diệu',
    nameHanViet: 'Mệnh Vô Chính Diệu',
    polarity: 'TRUNG',
    rarityPct: 16.343,
    chapters: ['ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Mệnh vô chính diệu, linh hoạt ứng biến. Cát hữu hung tinh, mỹ ngọc hà điếm.',
    literalMeaningVi: 'Cung Mệnh không có chính tinh, cần mượn sao đối cung Thiên Di và xét Tuần Triệt; cát tinh lẫn hung tinh như ngọc đẹp có vết.',
    modernInterpretationVi: 'Cung Mệnh Vô Chính Diệu mang tính thích ứng cao như tấm gương phản chiếu chính tinh từ đối cung Thiên Di; không cố định một khuôn mẫu mà linh hoạt theo môi trường và quý nhân.',
    actionableAdviceVi: 'Chọn môi trường, người thầy và cộng sự tốt làm điểm tựa định hướng từ sớm; cân nhắc lập nghiệp xa quê hoặc cộng tác đa ngành.',
    predicate: {
      op: 'palace_major_count',
      palace: 'Mệnh',
      exact: 0,
    },
  },
  {
    id: 'TT-V-08',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Thất Sát Triều Đẩu & Tử Phủ Đồng Cung',
    nameHanViet: 'Thất Sát Triều Đẩu・Tử Phủ Đồng Cung',
    polarity: 'CAT',
    rarityPct: 4.383,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Thất Sát triều đẩu tước lộc vinh xương, Tử Phủ đồng cung chung thân phúc hậu.',
    literalMeaningVi: 'Thất Sát thủ Mệnh ở Tý Ngọ Dần Thân thì vinh xương; Tử Vi Thiên Phủ đồng cung tại Dần Thân suốt đời phúc dày.',
    modernInterpretationVi: 'Câu phú nền tảng khẳng định hai trục quý cách: uy dũng tiên phong của Thất Sát Triều Đẩu và đức độ bao quát bền vững của Tử Phủ Đồng Cung.',
    actionableAdviceVi: 'Phát huy tinh thần trách nhiệm với cộng đồng và giữ tầm nhìn dài hạn.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'star_in_palace', star: 'Thất Sát', palace: 'Mệnh' },
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 2, 6, 8] },
          ],
        },
        { op: 'star_co_located', stars: ['Tử Vi', 'Thiên Phủ'], palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-V-09',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Cơ Nguyệt Đồng Lương (và Sát Phá Xuất Ngoại)',
    nameHanViet: 'Cơ Nguyệt Đồng Lương Tác Lại Nhân',
    polarity: 'CAT',
    rarityPct: 12.436,
    chapters: ['nghe', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Thất Sát Phá Quân nghi xuất ngoại, Cơ Nguyệt Đồng Lương tác lại nhân.',
    literalMeaningVi: 'Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương hội Tam Phương hợp làm công chức, tham mưu, chuyên viên hệ thống.',
    modernInterpretationVi: 'Tổ hợp Cơ Nguyệt Đồng Lương đại diện cho trí tuệ lập kế hoạch, quản trị vận hành, nghiên cứu, giáo dục và làm việc trong tổ chức quy chuẩn.',
    actionableAdviceVi: 'Phát huy thế mạnh phân tích quy trình, cố vấn chuyên môn và xây dựng sự nghiệp ổn định trong tổ chức lớn.',
    predicate: {
      op: 'and',
      args: [
        { op: 'star_in_tam_phuong', star: 'Thiên Cơ', palace: 'Mệnh' },
        { op: 'star_in_tam_phuong', star: 'Thái Âm', palace: 'Mệnh' },
        { op: 'star_in_tam_phuong', star: 'Thiên Đồng', palace: 'Mệnh' },
        { op: 'star_in_tam_phuong', star: 'Thiên Lương', palace: 'Mệnh' },
      ],
    },
  },
  {
    id: 'TT-V-10',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Thạch Trung Ẩn Ngọc (Cự Môn Tý Ngọ)',
    nameHanViet: 'Tý Ngọ Cự Môn Thạch Trung Ẩn Ngọc',
    polarity: 'TRUNG',
    rarityPct: 1.392,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Tý Ngọ Cự Môn thạch trung ẩn ngọc, Minh Lộc Ám Lộc cẩm thượng thiêm hoa.',
    literalMeaningVi: 'Cự Môn thủ Mệnh tại Tý hoặc Ngọ ví như ngọc ẩn trong đá, cần mài giũa mới phát sáng.',
    modernInterpretationVi: 'Tài năng thâm sâu nhưng thời trẻ ít phô trương hoặc cần qua thử thách kỷ luật mới tỏa sáng rực rỡ ở tuổi trung niên.',
    actionableAdviceVi: 'Kiên trì trau dồi chuyên môn thực chất, hạn chế tranh luận hơn thua nhất thời.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [0, 6] },
        { op: 'star_in_palace', star: 'Cự Môn', palace: 'Mệnh' },
        { op: 'palace_major_count', palace: 'Mệnh', exact: 1 },
      ],
    },
  },
  {
    id: 'TT-V-11',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Phản Bối Hóa Cát (Tuổi Đinh / Tuổi Tân)',
    nameHanViet: 'Thiên Đồng Tuất Cung・Cự Môn Thìn Tuất Phản Vi Kỳ',
    polarity: 'CAT',
    rarityPct: 0.275,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Thiên Đồng Tuất cung vi phản bối, Đinh nhân hóa cát chủ đại quý. Cự Môn Thìn Tuất vi hãm địa, Tân nhân hóa cát lộc tranh vanh.',
    literalMeaningVi: 'Thiên Đồng ở Tuất với người tuổi Đinh hóa cát hoặc Cự Môn ở Thìn Tuất với người tuổi Tân hóa Lộc lại chuyển hung thành phát mạnh.',
    modernInterpretationVi: 'Minh chứng kinh điển của phép Phản vi kỳ cách: sao lạc Hãm địa nhưng đắc Tứ Hóa bản mệnh chuyển hóa áp lực thành động lực bứt phá lớn.',
    actionableAdviceVi: 'Không bi quan trước vị trí hãm địa; hãy tận dụng đòn bẩy Tứ Hóa của năm sinh để tạo khác biệt.',
    predicate: {
      op: 'or',
      args: [
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [10] },
            { op: 'star_in_palace', star: 'Thiên Đồng', palace: 'Mệnh' },
            { op: 'year_stem_in', stems: [3] },
          ],
        },
        {
          op: 'and',
          args: [
            { op: 'palace_branch_in', palace: 'Mệnh', branches: [4, 10] },
            { op: 'star_in_palace', star: 'Cự Môn', palace: 'Mệnh' },
            { op: 'year_stem_in', stems: [7] },
          ],
        },
      ],
    },
  },
  {
    id: 'TT-V-12',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Tử Vi Cư Ngọ (Cực Hướng Ly Minh)',
    nameHanViet: 'Tử Vi Cư Ngọ',
    polarity: 'CAT',
    rarityPct: 0.911,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Tử Vi cư Ngọ vô sát thấu, vị chí tam công.',
    literalMeaningVi: 'Tử Vi độc thủ Mệnh tại Ngọ, không bị sát tinh nặng xung phá thì phẩm vị rất cao.',
    modernInterpretationVi: 'Đế tinh tọa vị chính Nam quang minh: phong thái đĩnh đạc, năng lực dẫn dắt tầm vĩ mô và giữ trọng trách đứng đầu.',
    actionableAdviceVi: 'Rèn sự khiêm tốn và minh bạch trong dùng người để giữ vững uy tín lâu dài.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [6] },
        { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
        { op: 'palace_major_count', palace: 'Mệnh', exact: 1 },
      ],
    },
  },
  {
    id: 'TT-V-13',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Cự Nhật Đồng Cung (Dần Thân)',
    nameHanViet: 'Cự Nhật Đồng Cung',
    polarity: 'CAT',
    rarityPct: 1.325,
    chapters: ['nghe', 'ban-than'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Cự Nhật đồng cung, quan phong tam đại.',
    literalMeaningVi: 'Cự Môn và Thái Dương đồng cung thủ Mệnh tại Dần hoặc Thân.',
    modernInterpretationVi: 'Ánh sáng Thái Dương xua tan ám khí của Cự Môn: tài diễn thuyết, giảng dạy, ngoại giao và truyền đạt tri thức sâu sắc.',
    actionableAdviceVi: 'Tận dụng thế mạnh ngôn ngữ và truyền thông minh bạch trong giảng dạy, tư vấn hoặc đối ngoại.',
    predicate: {
      op: 'star_co_located',
      stars: ['Cự Môn', 'Thái Dương'],
      palace: 'Mệnh',
    },
  },
  {
    id: 'TT-V-14',
    group: 'cot_tuy_phu',
    unit: 'chart',
    nameVi: 'Lương Cư Ngọ Vị (Thọ Tinh Nhập Miếu)',
    nameHanViet: 'Lương Cư Ngọ Vị',
    polarity: 'CAT',
    rarityPct: 0.818,
    chapters: ['ban-than', 'nghe'],
    anchorPalaces: ['Mệnh'],
    classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Phú cổ · Đẩu Số Cốt Tủy Phú',
    hanViet: 'Lương cư Ngọ vị, quan tư thanh hiển.',
    literalMeaningVi: 'Thiên Lương độc thủ Mệnh tại cung Ngọ đạt Miếu địa thì danh vọng thanh cao, chính trực.',
    modernInterpretationVi: 'Thiên Lương miếu địa tại Ngọ biểu trưng cho phẩm hạnh ngay thẳng, tinh thần bảo trợ, hợp giáo dục, giám sát chuẩn mực, nghiên cứu hoặc tư vấn đạo đức nghề nghiệp.',
    actionableAdviceVi: 'Giữ nguyên tắc công tâm nhưng cần mềm dẻo trong góp ý để không tạo cảm giác giáo điều.',
    predicate: {
      op: 'and',
      args: [
        { op: 'palace_branch_in', palace: 'Mệnh', branches: [6] },
        { op: 'star_in_palace', star: 'Thiên Lương', palace: 'Mệnh' },
        { op: 'palace_major_count', palace: 'Mệnh', exact: 1 },
      ],
    },
  },
] as const;

// ---------------------------------------------------------------------------
// Normalization & Lookup Helpers
// ---------------------------------------------------------------------------

function normalizeStarName(name: string): string {
  const trimmed = name.trim();
  return STAR_ALIASES[trimmed] ?? trimmed;
}

function normalizePalaceName(name: string): string {
  const trimmed = name.trim();
  return PALACE_ALIASES[trimmed] ?? trimmed;
}

function resolvePalace(
  palacesByBranch: readonly TopicPalaceInput[],
  palaceKey: string,
): TopicPalaceInput | undefined {
  const trimmed = palaceKey.trim();
  if (trimmed === 'Thân') {
    return (
      palacesByBranch.find((p) => p.isThan === true) ??
      palacesByBranch.find((p) => p.palaceName === 'Thân')
    );
  }
  if (trimmed === 'Mệnh') {
    return (
      palacesByBranch.find((p) => p.palaceName === 'Mệnh' || p.isMenh === true)
    );
  }
  const canonical = normalizePalaceName(trimmed);
  return palacesByBranch.find((p) => normalizePalaceName(p.palaceName) === canonical);
}

function getRelativeBranchIndex(branchIndex: number, relation: ToanThuRelativeRelation): number {
  const norm = ((branchIndex % 12) + 12) % 12;
  switch (relation) {
    case 'prev':
      return (norm + 11) % 12;
    case 'next':
      return (norm + 1) % 12;
    case 'opposite':
      return (norm + 6) % 12;
    case 'nhi_hop':
      return (1 - norm + 12) % 12;
  }
}

function allDirectStars(palace: TopicPalaceInput): readonly TopicStarInput[] {
  return [...palace.majorStars, ...palace.minorStars];
}

function hasStarInPalace(palace: TopicPalaceInput, starName: string): boolean {
  const target = normalizeStarName(starName);
  if (
    (palace.trangSinhLabel && normalizeStarName(palace.trangSinhLabel) === target) ||
    (palace.thaiTueLabel && normalizeStarName(palace.thaiTueLabel) === target) ||
    (palace.bacSyLabel && normalizeStarName(palace.bacSyLabel) === target)
  ) {
    return true;
  }
  return allDirectStars(palace).some(
    (s) =>
      normalizeStarName(s.name) === target ||
      (s.sihuaTransform ? normalizeStarName(s.sihuaTransform) === target : false),
  );
}

function hasSihuaInPalace(palace: TopicPalaceInput, transform: string): boolean {
  const target = normalizeStarName(transform);
  return allDirectStars(palace).some(
    (s) =>
      (s.sihuaTransform && normalizeStarName(s.sihuaTransform) === target) ||
      normalizeStarName(s.name) === target,
  );
}

function starMatchesBrightnessInPalace(
  palace: TopicPalaceInput,
  starOrTransform: string,
  allowedLevels: ReadonlySet<string>,
): boolean {
  const target = normalizeStarName(starOrTransform);
  const isTransformQuery = SIHUA_NAMES.has(target);
  return allDirectStars(palace).some((s) => {
    const nameMatch = isTransformQuery
      ? (s.sihuaTransform ? normalizeStarName(s.sihuaTransform) === target : false) ||
        normalizeStarName(s.name) === target
      : normalizeStarName(s.name) === target;
    if (!nameMatch) return false;
    const br = formatBrightnessVi(s.brightness);
    return Boolean(br && allowedLevels.has(br));
  });
}

function formatToanThuStarLabel(star: TopicStarInput): string {
  const br = TOAN_THU_NO_BRIGHTNESS_STARS.has(normalizeStarName(star.name))
    ? undefined
    : formatBrightnessVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

function parseYearStemIndex(
  palacesByBranch: readonly TopicPalaceInput[],
  options?: {
    readonly lunarYearStemVi?: string | null | undefined;
    readonly yearStemIndex?: number | null | undefined;
  },
): number | null {
  if (
    typeof options?.yearStemIndex === 'number' &&
    Number.isInteger(options.yearStemIndex) &&
    options.yearStemIndex >= 0 &&
    options.yearStemIndex < 10
  ) {
    return options.yearStemIndex;
  }
  if (typeof options?.lunarYearStemVi === 'string' && options.lunarYearStemVi.trim()) {
    const raw = options.lunarYearStemVi.trim().toLowerCase();
    const idx = STEMS_VI.findIndex((s) => s.toLowerCase() === raw);
    if (idx >= 0) return idx;
  }

  let locTonBranch: number | null = null;
  let khoiBranch: number | null = null;
  let vietBranch: number | null = null;
  const natalSihua: Array<{ idx: 0 | 1 | 2 | 3; starName: string }> = [];

  for (const p of palacesByBranch) {
    const normBranch = ((p.branchIndex % 12) + 12) % 12;
    if (hasStarInPalace(p, 'Lộc Tồn')) locTonBranch = normBranch;
    if (hasStarInPalace(p, 'Thiên Khôi')) khoiBranch = normBranch;
    if (hasStarInPalace(p, 'Thiên Việt')) vietBranch = normBranch;
    for (const s of allDirectStars(p)) {
      if (!s.sihuaTransform) continue;
      const tIdx =
        s.sihuaTransform === 'Hóa Lộc'
          ? 0
          : s.sihuaTransform === 'Hóa Quyền'
            ? 1
            : s.sihuaTransform === 'Hóa Khoa'
              ? 2
              : s.sihuaTransform === 'Hóa Kỵ'
                ? 3
                : -1;
      if (tIdx >= 0) {
        natalSihua.push({
          idx: tIdx as 0 | 1 | 2 | 3,
          starName: normalizeStarName(s.name),
        });
      }
    }
  }

  if (locTonBranch === null && khoiBranch === null && vietBranch === null && natalSihua.length === 0) {
    return null;
  }

  const candidates: Array<{ stem: number; score: number }> = [];
  for (let s = 0; s < 10; s++) {
    let score = 0;
    let disqualified = false;
    if (locTonBranch !== null) {
      if (LOC_TON_BY_STEM[s] !== locTonBranch) disqualified = true;
      else score += 3;
    }
    const kv = KHOI_VIET_BY_STEM[s]!;
    if (khoiBranch !== null) {
      if (kv[0] !== khoiBranch) disqualified = true;
      else score += 2;
    }
    if (vietBranch !== null) {
      if (kv[1] !== vietBranch) disqualified = true;
      else score += 2;
    }
    if (natalSihua.length > 0) {
      const tuple = TOAN_THU_SIHUA_BY_STEM[s]!;
      let matchedAnySihua = 0;
      for (const hit of natalSihua) {
        if (normalizeStarName(tuple[hit.idx]!) === hit.starName) {
          matchedAnySihua += 1;
          score += 3;
        }
      }
      if (matchedAnySihua === 0) disqualified = true;
    }
    if (!disqualified && score >= 3) {
      candidates.push({ stem: s, score });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score || a.stem - b.stem);
  const top = candidates[0]!;
  if (candidates.length > 1 && candidates[1]!.score === top.score) {
    return null;
  }
  return top.stem;
}

// ---------------------------------------------------------------------------
// AST Evaluator with Trace Collection (for accurate grading & no self-penalty)
// ---------------------------------------------------------------------------

interface RequiredStarRef {
  readonly palaceKey: string;
  readonly starName: string;
}

interface RequiredFlagRef {
  readonly palaceKey: string;
  readonly flag: 'tuanTrung' | 'trietLo';
}

interface AstEvalTrace {
  readonly matched: boolean;
  readonly requiredStars: readonly RequiredStarRef[];
  readonly requiredFlags: readonly RequiredFlagRef[];
  readonly matchedPalaces: readonly string[];
  readonly matchedStars: readonly string[];
}

const FAIL_TRACE: AstEvalTrace = {
  matched: false,
  requiredStars: [],
  requiredFlags: [],
  matchedPalaces: [],
  matchedStars: [],
};

function mergeTraces(traces: readonly AstEvalTrace[]): AstEvalTrace {
  const reqStars: RequiredStarRef[] = [];
  const reqFlags: RequiredFlagRef[] = [];
  const palaces: string[] = [];
  const stars: string[] = [];
  const seenPalaces = new Set<string>();
  const seenStars = new Set<string>();

  for (const t of traces) {
    reqStars.push(...t.requiredStars);
    reqFlags.push(...t.requiredFlags);
    for (const p of t.matchedPalaces) {
      if (!seenPalaces.has(p)) {
        seenPalaces.add(p);
        palaces.push(p);
      }
    }
    for (const s of t.matchedStars) {
      if (!seenStars.has(s)) {
        seenStars.add(s);
        stars.push(s);
      }
    }
  }

  return {
    matched: true,
    requiredStars: reqStars,
    requiredFlags: reqFlags,
    matchedPalaces: palaces,
    matchedStars: stars,
  };
}

function formatFoundStarInPalace(palace: TopicPalaceInput, starOrTransform: string): string {
  const target = normalizeStarName(starOrTransform);
  const found = allDirectStars(palace).find(
    (s) =>
      normalizeStarName(s.name) === target ||
      (s.sihuaTransform ? normalizeStarName(s.sihuaTransform) === target : false),
  );
  if (!found) return starOrTransform;
  return formatToanThuStarLabel(found);
}

export function evaluateToanThuPredicate(
  ast: ToanThuPredicateAst,
  palacesByBranch: readonly TopicPalaceInput[],
  yearStemIndex: number | null = null,
): boolean {
  return evaluateAstWithTrace(ast, palacesByBranch, yearStemIndex).matched;
}

function evaluateAstWithTrace(
  ast: ToanThuPredicateAst,
  palacesByBranch: readonly TopicPalaceInput[],
  yearStemIndex: number | null,
): AstEvalTrace {
  switch (ast.op) {
    case 'and': {
      const passed: AstEvalTrace[] = [];
      for (const child of ast.args) {
        const res = evaluateAstWithTrace(child, palacesByBranch, yearStemIndex);
        if (!res.matched) return FAIL_TRACE;
        passed.push(res);
      }
      return mergeTraces(passed);
    }

    case 'or': {
      const passed: AstEvalTrace[] = [];
      for (const child of ast.args) {
        const res = evaluateAstWithTrace(child, palacesByBranch, yearStemIndex);
        if (res.matched) passed.push(res);
      }
      return passed.length > 0 ? mergeTraces(passed) : FAIL_TRACE;
    }

    case 'not': {
      const inner = evaluateAstWithTrace(ast.arg, palacesByBranch, yearStemIndex);
      return inner.matched
        ? FAIL_TRACE
        : {
            matched: true,
            requiredStars: [],
            requiredFlags: [],
            matchedPalaces: [],
            matchedStars: [],
          };
    }

    case 'star_in_palace': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p || !hasStarInPalace(p, ast.star)) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [{ palaceKey: p.palaceName, starName: normalizeStarName(ast.star) }],
        requiredFlags: [],
        matchedPalaces: [p.palaceName],
        matchedStars: [formatFoundStarInPalace(p, ast.star)],
      };
    }

    case 'star_in_relative_palace': {
      const anchor = resolvePalace(palacesByBranch, ast.palace);
      if (!anchor) return FAIL_TRACE;
      const targetIdx = getRelativeBranchIndex(anchor.branchIndex, ast.relation);
      const target = findPalaceByBranch(palacesByBranch, targetIdx);
      if (!target || !hasStarInPalace(target, ast.star)) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [{ palaceKey: target.palaceName, starName: normalizeStarName(ast.star) }],
        requiredFlags: [],
        matchedPalaces: [anchor.palaceName, target.palaceName],
        matchedStars: [formatFoundStarInPalace(target, ast.star)],
      };
    }

    case 'star_co_located': {
      const candidates = ast.palace
        ? [resolvePalace(palacesByBranch, ast.palace)].filter(
            (x): x is TopicPalaceInput => Boolean(x),
          )
        : palacesByBranch;
      for (const p of candidates) {
        if (ast.stars.every((st) => hasStarInPalace(p, st))) {
          return {
            matched: true,
            requiredStars: ast.stars.map((st) => ({
              palaceKey: p.palaceName,
              starName: normalizeStarName(st),
            })),
            requiredFlags: [],
            matchedPalaces: [p.palaceName],
            matchedStars: ast.stars.map((st) => formatFoundStarInPalace(p, st)),
          };
        }
      }
      return FAIL_TRACE;
    }

    case 'palace_branch_in': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p) return FAIL_TRACE;
      const norm = ((p.branchIndex % 12) + 12) % 12;
      if (!ast.branches.includes(norm)) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [],
        requiredFlags: [],
        matchedPalaces: [p.palaceName],
        matchedStars: [],
      };
    }

    case 'palace_major_count': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p) return FAIL_TRACE;
      const cnt = p.majorStars.length;
      if (ast.exact !== undefined && cnt !== ast.exact) return FAIL_TRACE;
      if (ast.min !== undefined && cnt < ast.min) return FAIL_TRACE;
      if (ast.max !== undefined && cnt > ast.max) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [],
        requiredFlags: [],
        matchedPalaces: [p.palaceName],
        matchedStars: [],
      };
    }

    case 'palace_has_flag': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p) return FAIL_TRACE;
      const active = ast.flag === 'tuanTrung' ? Boolean(p.tuanTrung) : Boolean(p.trietLo);
      if (!active) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [],
        requiredFlags: [{ palaceKey: p.palaceName, flag: ast.flag }],
        matchedPalaces: [p.palaceName],
        matchedStars: [],
      };
    }

    case 'palace_star_count_in': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p) return FAIL_TRACE;
      const foundStars = ast.stars.filter((st) => hasStarInPalace(p, st));
      const cnt = foundStars.length;
      if (cnt < ast.min) return FAIL_TRACE;
      if (ast.max !== undefined && cnt > ast.max) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: foundStars.map((st) => ({
          palaceKey: p.palaceName,
          starName: normalizeStarName(st),
        })),
        requiredFlags: [],
        matchedPalaces: [p.palaceName],
        matchedStars: foundStars.map((st) => formatFoundStarInPalace(p, st)),
      };
    }

    case 'sihua_in_palace': {
      const p = resolvePalace(palacesByBranch, ast.palace);
      if (!p || !hasSihuaInPalace(p, ast.transform)) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [{ palaceKey: p.palaceName, starName: normalizeStarName(ast.transform) }],
        requiredFlags: [],
        matchedPalaces: [p.palaceName],
        matchedStars: [formatFoundStarInPalace(p, ast.transform)],
      };
    }

    case 'star_in_tam_phuong': {
      const anchor = resolvePalace(palacesByBranch, ast.palace);
      if (!anchor) return FAIL_TRACE;
      const indices = getTamPhuongIndices(anchor.branchIndex);
      for (const idx of indices) {
        const tp = findPalaceByBranch(palacesByBranch, idx);
        if (tp && hasStarInPalace(tp, ast.star)) {
          return {
            matched: true,
            requiredStars: [{ palaceKey: tp.palaceName, starName: normalizeStarName(ast.star) }],
            requiredFlags: [],
            matchedPalaces: [anchor.palaceName, tp.palaceName],
            matchedStars: [formatFoundStarInPalace(tp, ast.star)],
          };
        }
      }
      return FAIL_TRACE;
    }

    case 'star_brightness_in': {
      const normalizedLevels = new Set(
        ast.levels.map((lvl) => formatBrightnessVi(lvl) ?? lvl),
      );
      const candidates = ast.palace
        ? [resolvePalace(palacesByBranch, ast.palace)].filter(
            (x): x is TopicPalaceInput => Boolean(x),
          )
        : palacesByBranch;
      for (const p of candidates) {
        if (starMatchesBrightnessInPalace(p, ast.star, normalizedLevels)) {
          return {
            matched: true,
            requiredStars: [{ palaceKey: p.palaceName, starName: normalizeStarName(ast.star) }],
            requiredFlags: [],
            matchedPalaces: [p.palaceName],
            matchedStars: [formatFoundStarInPalace(p, ast.star)],
          };
        }
      }
      return FAIL_TRACE;
    }

    case 'year_stem_in': {
      if (yearStemIndex === null || !ast.stems.includes(yearStemIndex)) return FAIL_TRACE;
      return {
        matched: true,
        requiredStars: [],
        requiredFlags: [],
        matchedPalaces: [],
        matchedStars: [],
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Định Tạp Cục Helpers & Evaluators (TT-DT-01, 02, 03, 08)
// ---------------------------------------------------------------------------

function isPalaceWeak(palace: TopicPalaceInput): boolean {
  if (palace.voChinhDieu || palace.majorStars.length === 0) return true;
  if (palace.tuanTrung || palace.trietLo) return true;
  if (palace.majorStars.some((s) => formatBrightnessVi(s.brightness) === 'Hãm')) return true;
  return LUC_SAT_STARS.some((sat) => hasStarInPalace(palace, sat));
}

function hasBrightMajorStar(palace: TopicPalaceInput): boolean {
  if (palace.voChinhDieu || palace.majorStars.length === 0) return false;
  return palace.majorStars.some((s) => {
    const br = formatBrightnessVi(s.brightness);
    return Boolean(br && BRIGHT_LEVELS.has(br));
  });
}

function getTamPhuongPalaces(
  anchor: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
): readonly TopicPalaceInput[] {
  const indices = getTamPhuongIndices(anchor.branchIndex);
  const out: TopicPalaceInput[] = [];
  for (const idx of indices) {
    const p = findPalaceByBranch(palacesByBranch, idx);
    if (p) out.push(p);
  }
  return out;
}

function hasCatOrTamHoaOnTamPhuong(
  anchor: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
): boolean {
  const tpPalaces = getTamPhuongPalaces(anchor, palacesByBranch);
  for (const tp of tpPalaces) {
    if (LUC_CAT_STARS.some((c) => hasStarInPalace(tp, c))) return true;
    if (TAM_HOA_TRANSFORMS.some((h) => hasSihuaInPalace(tp, h))) return true;
  }
  return false;
}

function hasTuanTrietKhongKiep(palace: TopicPalaceInput): boolean {
  return (
    Boolean(palace.tuanTrung) ||
    Boolean(palace.trietLo) ||
    hasStarInPalace(palace, 'Địa Không') ||
    hasStarInPalace(palace, 'Địa Kiếp')
  );
}

interface DinhTapEvalResult {
  readonly def: ToanThuDinhTapPatternDefinition;
  readonly trace: AstEvalTrace;
  readonly anchorPalaces: readonly TopicPalaceInput[];
}

function evaluateDinhTapPatterns(
  palacesByBranch: readonly TopicPalaceInput[],
  activeDaiHanBranch: number | null,
): readonly DinhTapEvalResult[] {
  if (activeDaiHanBranch === null) return [];
  const daiHanPalace = findPalaceByBranch(palacesByBranch, activeDaiHanBranch);
  if (!daiHanPalace) return [];

  const menhPalace = resolvePalace(palacesByBranch, 'Mệnh');
  const thanPalace = resolvePalace(palacesByBranch, 'Thân');
  const daiHanTamPhuong = getTamPhuongPalaces(daiHanPalace, palacesByBranch);
  const results: DinhTapEvalResult[] = [];

  for (const def of TOAN_THU_DINH_TAP_PATTERNS) {
    if (def.id === 'TT-DT-01') {
      if (!menhPalace || !thanPalace) continue;
      if (!isPalaceWeak(menhPalace) || !isPalaceWeak(thanPalace)) continue;
      const locPalace = daiHanTamPhuong.find(
        (tp) => hasStarInPalace(tp, 'Lộc Tồn') || hasSihuaInPalace(tp, 'Hóa Lộc'),
      );
      const maPalace = daiHanTamPhuong.find((tp) => hasStarInPalace(tp, 'Thiên Mã'));
      if (!locPalace || !maPalace) continue;

      const stars: string[] = [];
      if (hasStarInPalace(locPalace, 'Lộc Tồn')) stars.push(formatFoundStarInPalace(locPalace, 'Lộc Tồn'));
      if (hasSihuaInPalace(locPalace, 'Hóa Lộc')) stars.push(formatFoundStarInPalace(locPalace, 'Hóa Lộc'));
      stars.push(formatFoundStarInPalace(maPalace, 'Thiên Mã'));

      results.push({
        def,
        anchorPalaces: [daiHanPalace],
        trace: {
          matched: true,
          requiredStars: [
            { palaceKey: locPalace.palaceName, starName: 'Lộc Tồn' },
            { palaceKey: locPalace.palaceName, starName: 'Hóa Lộc' },
            { palaceKey: maPalace.palaceName, starName: 'Thiên Mã' },
          ],
          requiredFlags: [],
          matchedPalaces: [daiHanPalace.palaceName, menhPalace.palaceName, thanPalace.palaceName],
          matchedStars: [...new Set(stars)],
        },
      });
    } else if (def.id === 'TT-DT-02') {
      const directSats = LUC_SAT_STARS.filter((sat) => hasStarInPalace(daiHanPalace, sat));
      if (directSats.length === 0) continue;
      if (!hasBrightMajorStar(daiHanPalace)) continue;
      if (!hasCatOrTamHoaOnTamPhuong(daiHanPalace, palacesByBranch)) continue;

      // One direct Sát tinh is explicitly required by "hạn phá ác tinh", so exclude the first matched Sát.
      const requiredSat = directSats[0]!;
      results.push({
        def,
        anchorPalaces: [daiHanPalace],
        trace: {
          matched: true,
          requiredStars: [{ palaceKey: daiHanPalace.palaceName, starName: requiredSat }],
          requiredFlags: [],
          matchedPalaces: [daiHanPalace.palaceName],
          matchedStars: [
            ...daiHanPalace.majorStars.map(formatToanThuStarLabel),
            formatFoundStarInPalace(daiHanPalace, requiredSat),
          ],
        },
      });
    } else if (def.id === 'TT-DT-03') {
      const locTonPalace = palacesByBranch.find((p) => hasStarInPalace(p, 'Lộc Tồn'));
      const thienMaPalace = palacesByBranch.find((p) => hasStarInPalace(p, 'Thiên Mã'));
      if (!locTonPalace || !thienMaPalace) continue;
      if (!hasTuanTrietKhongKiep(locTonPalace) || !hasTuanTrietKhongKiep(thienMaPalace)) continue;
      const satPalace = daiHanTamPhuong.find((tp) => hasStarInPalace(tp, 'Thất Sát'));
      if (!satPalace) continue;

      results.push({
        def,
        anchorPalaces: [daiHanPalace],
        trace: {
          matched: true,
          requiredStars: [
            { palaceKey: locTonPalace.palaceName, starName: 'Lộc Tồn' },
            { palaceKey: locTonPalace.palaceName, starName: 'Địa Không' },
            { palaceKey: locTonPalace.palaceName, starName: 'Địa Kiếp' },
            { palaceKey: thienMaPalace.palaceName, starName: 'Thiên Mã' },
            { palaceKey: thienMaPalace.palaceName, starName: 'Địa Không' },
            { palaceKey: thienMaPalace.palaceName, starName: 'Địa Kiếp' },
            { palaceKey: satPalace.palaceName, starName: 'Thất Sát' },
          ],
          requiredFlags: [
            { palaceKey: locTonPalace.palaceName, flag: 'tuanTrung' },
            { palaceKey: locTonPalace.palaceName, flag: 'trietLo' },
            { palaceKey: thienMaPalace.palaceName, flag: 'tuanTrung' },
            { palaceKey: thienMaPalace.palaceName, flag: 'trietLo' },
          ],
          matchedPalaces: [daiHanPalace.palaceName, satPalace.palaceName],
          matchedStars: [
            formatFoundStarInPalace(satPalace, 'Thất Sát'),
            'Lộc Tồn',
            formatFoundStarInPalace(thienMaPalace, 'Thiên Mã'),
          ],
        },
      });
    } else if (def.id === 'TT-DT-08') {
      if (!menhPalace || !isPalaceWeak(menhPalace)) continue;
      if (!hasBrightMajorStar(daiHanPalace)) continue;
      if (!hasCatOrTamHoaOnTamPhuong(daiHanPalace, palacesByBranch)) continue;
      if (HEAVY_DIRECT_SAT_STARS.some((sat) => hasStarInPalace(daiHanPalace, sat))) continue;

      results.push({
        def,
        anchorPalaces: [daiHanPalace],
        trace: {
          matched: true,
          requiredStars: [],
          requiredFlags: [],
          matchedPalaces: [daiHanPalace.palaceName, menhPalace.palaceName],
          matchedStars: daiHanPalace.majorStars.map(formatToanThuStarLabel),
        },
      });
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Grading (Chính cách vs Phá cách), Ranking & Prose Construction
// ---------------------------------------------------------------------------

const GROUP_PRIORITY: Readonly<Record<ToanThuPatternGroup | ToanThuVerseGroup, number>> = {
  dinh_quy: 400,
  dinh_phu: 350,
  dinh_tap: 300,
  dinh_ban_tien: 250,
  cot_tuy_phu: 200,
  thai_vi_phu: 200,
};

const GRADE_SCORE: Readonly<Record<ToanThuPatternGrade, number>> = {
  chinh_cach: 100,
  ban_pha: 50,
  pha_cach: 0,
};

const GRADE_LABEL_VI: Readonly<Record<ToanThuPatternGrade, string>> = {
  chinh_cach: 'Chính cách',
  ban_pha: 'Bán phá cách',
  pha_cach: 'Phá cách',
};

function brightnessPoints(rawBrightness: string | null | undefined): number {
  const br = formatBrightnessVi(rawBrightness);
  if (!br) return 0;
  if (br === 'Miếu' || br === 'Vượng') return 2;
  if (br === 'Đắc') return 1;
  if (br === 'Bất đắc địa') return -1;
  if (br === 'Hãm') return -2;
  return 0;
}

function gradeAndScorePattern(params: {
  readonly group: ToanThuPatternGroup | ToanThuVerseGroup;
  readonly rarityPct: number;
  readonly anchorPalaces: readonly TopicPalaceInput[];
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly trace: AstEvalTrace;
  readonly checkOppositeVcdBrightness?: boolean | undefined;
}): {
  readonly grade: ToanThuPatternGrade;
  readonly gradeLabelVi: string;
  readonly groupPriority: number;
  readonly gradeScore: number;
  readonly rankScore: number;
  readonly score: number;
  readonly supporters: readonly string[];
  readonly disruptors: readonly string[];
} {
  const { group, rarityPct, anchorPalaces, palacesByBranch, trace, checkOppositeVcdBrightness } = params;

  const isStarRequiredInPalace = (palaceName: string, starOrTransform: string): boolean => {
    const normStar = normalizeStarName(starOrTransform);
    return trace.requiredStars.some(
      (req) =>
        normalizePalaceName(req.palaceKey) === normalizePalaceName(palaceName) &&
        normalizeStarName(req.starName) === normStar,
    );
  };

  const isFlagRequiredInPalace = (palaceName: string, flag: 'tuanTrung' | 'trietLo'): boolean =>
    trace.requiredFlags.some(
      (req) =>
        normalizePalaceName(req.palaceKey) === normalizePalaceName(palaceName) &&
        req.flag === flag,
    );

  // If a star's sihuaTransform is required by the rule (e.g. Hóa Lộc), also exempt its host name?
  // No — only exempt Hóa Kỵ if Hóa Kỵ itself was required (never penalize a star for carrying Hóa Lộc!).
  const anchorSet = new Set(anchorPalaces.map((p) => p.branchIndex));
  const tpSeenBranches = new Set<number>();
  const tamPhuongPeers: TopicPalaceInput[] = [];
  for (const anchor of anchorPalaces) {
    for (const idx of getTamPhuongIndices(anchor.branchIndex)) {
      if (anchorSet.has(idx) || tpSeenBranches.has(idx)) continue;
      tpSeenBranches.add(idx);
      const p = findPalaceByBranch(palacesByBranch, idx);
      if (p) tamPhuongPeers.push(p);
    }
  }

  let brightSum = 0;
  let hasHamMajor = false;
  for (const anchor of anchorPalaces) {
    const majorsToCheck =
      anchor.majorStars.length > 0
        ? anchor.majorStars
        : checkOppositeVcdBrightness
          ? anchor.borrowedMajorStars
          : [];
    for (const mj of majorsToCheck) {
      const pts = brightnessPoints(mj.brightness);
      brightSum += pts;
      if (formatBrightnessVi(mj.brightness) === 'Hãm') hasHamMajor = true;
    }
  }

  const supporters: string[] = [];
  const seenSupporters = new Set<string>();
  let supporterScore = 0;

  const collectSupporters = (palace: TopicPalaceInput, weight: number) => {
    for (const st of allDirectStars(palace)) {
      const normName = normalizeStarName(st.name);
      if (SUPPORTER_STARS.includes(normName) && st.sihuaTransform !== 'Hóa Kỵ') {
        supporterScore += weight;
        const label = formatToanThuStarLabel(st);
        if (!seenSupporters.has(label)) {
          seenSupporters.add(label);
          supporters.push(label);
        }
      }
      if (st.sihuaTransform && TAM_HOA_TRANSFORMS.includes(st.sihuaTransform)) {
        supporterScore += weight;
        const label = `${st.name} (${st.sihuaTransform})`;
        if (!seenSupporters.has(label)) {
          seenSupporters.add(label);
          supporters.push(label);
        }
      }
    }
  };

  for (const anchor of anchorPalaces) collectSupporters(anchor, 2);
  for (const peer of tamPhuongPeers) collectSupporters(peer, 1);

  const disruptors: string[] = [];
  const seenDisruptors = new Set<string>();
  let directDisruptorCount = 0;
  let tamPhuongDisruptorCount = 0;
  let totalDisruptorWeight = 0;

  const pushDisruptor = (label: string, weight: number, isDirect: boolean) => {
    totalDisruptorWeight += weight;
    if (isDirect) directDisruptorCount += 1;
    else tamPhuongDisruptorCount += 1;
    if (!seenDisruptors.has(label)) {
      seenDisruptors.add(label);
      disruptors.push(label);
    }
  };

  for (const anchor of anchorPalaces) {
    if (anchor.tuanTrung && !isFlagRequiredInPalace(anchor.palaceName, 'tuanTrung')) {
      pushDisruptor(`Tuần Trung tại ${anchor.palaceName}`, 2, true);
    }
    if (anchor.trietLo && !isFlagRequiredInPalace(anchor.palaceName, 'trietLo')) {
      pushDisruptor(`Triệt Lộ tại ${anchor.palaceName}`, 2, true);
    }
    for (const sat of LUC_SAT_STARS) {
      if (hasStarInPalace(anchor, sat) && !isStarRequiredInPalace(anchor.palaceName, sat)) {
        pushDisruptor(`${sat} tại ${anchor.palaceName}`, 2, true);
      }
    }
    if (hasSihuaInPalace(anchor, 'Hóa Kỵ') && !isStarRequiredInPalace(anchor.palaceName, 'Hóa Kỵ')) {
      pushDisruptor(`Hóa Kỵ tại ${anchor.palaceName}`, 2, true);
    }
  }

  for (const peer of tamPhuongPeers) {
    for (const sat of LUC_SAT_STARS) {
      if (hasStarInPalace(peer, sat) && !isStarRequiredInPalace(peer.palaceName, sat)) {
        pushDisruptor(`${sat} chiếu từ ${peer.palaceName}`, 1, false);
      }
    }
    if (hasSihuaInPalace(peer, 'Hóa Kỵ') && !isStarRequiredInPalace(peer.palaceName, 'Hóa Kỵ')) {
      pushDisruptor(`Hóa Kỵ chiếu từ ${peer.palaceName}`, 1, false);
    }
  }

  let grade: ToanThuPatternGrade;
  if (
    directDisruptorCount >= 2 ||
    (totalDisruptorWeight >= 4 && supporterScore < totalDisruptorWeight) ||
    (hasHamMajor && totalDisruptorWeight >= 2)
  ) {
    grade = 'pha_cach';
  } else if (
    directDisruptorCount === 1 ||
    (tamPhuongDisruptorCount >= 2 && supporterScore < tamPhuongDisruptorCount + 2) ||
    hasHamMajor
  ) {
    grade = 'ban_pha';
  } else {
    grade = 'chinh_cach';
  }

  const groupPriority = GROUP_PRIORITY[group];
  const gradeScore = GRADE_SCORE[grade];
  const rarityBonus =
    rarityPct <= 0.3
      ? 20
      : rarityPct <= 1.0
        ? 15
        : rarityPct <= 2.5
          ? 10
          : rarityPct <= 5.0
            ? 5
            : 0;
  const qualityBalance = Math.max(
    0,
    Math.min(25, brightSum + supporterScore - totalDisruptorWeight + 10),
  );
  const rankScore = Math.min(45, rarityBonus + qualityBalance);
  const score = groupPriority + gradeScore + rankScore;

  return {
    grade,
    gradeLabelVi: GRADE_LABEL_VI[grade],
    groupPriority,
    gradeScore,
    rankScore,
    score,
    supporters,
    disruptors,
  };
}

// ---------------------------------------------------------------------------
// Prose Safeguards & Sentence Formatting
// ---------------------------------------------------------------------------

function sanitizeToanThuProse(raw: string): string {
  let out = raw
    .replace(/\bTân\s+Biên\b/gi, 'cổ thư')
    .replace(/\bVân\s+Đằng\s+Thái\s+Thứ\s+Lang\b/gi, '')
    .replace(/\bThái\s+Thứ\s+Lang\b/gi, '')
    .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa)\s*\)/giu, '$1')
    .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Lợi địa),\s*([^)]+)\)/giu, '$1 ($2)')
    .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*\(([^,)]+),\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Lợi địa)\s*\)/giu, '$1 ($2)')
    .replace(/\(\s*Lợi địa\s*\)/gu, '(Bình)')
    .replace(/\(\s*Lợi địa\s*,/gu, '(Bình,')
    .replace(/,\s*Lợi địa\s*\)/gu, ', Bình)')
    .replace(/\bLợi địa\b/gu, 'Bình');

  // Flatten any nested parentheses if accidentally formed
  for (let pass = 0; pass < 4; pass++) {
    let depth = 0;
    let changed = false;
    let next = '';
    for (let i = 0; i < out.length; i++) {
      const ch = out[i]!;
      if (ch === '(') {
        depth += 1;
        if (depth >= 2) {
          let innerDepth = 1;
          let j = i + 1;
          while (j < out.length && innerDepth > 0) {
            if (out[j] === '(') innerDepth += 1;
            else if (out[j] === ')') innerDepth -= 1;
            j += 1;
          }
          if (innerDepth === 0) {
            const inner = out.slice(i + 1, j - 1).trim();
            next = inner ? `${next.trimEnd()} – ${inner}` : next.trimEnd();
            depth -= 1;
            i = j - 1;
            changed = true;
            continue;
          }
        }
        next += ch;
      } else if (ch === ')') {
        depth = Math.max(0, depth - 1);
        next += ch;
      } else {
        next += ch;
      }
    }
    out = next;
    if (!changed) break;
  }

  return out
    .replace(/\)\s*\(/g, '; ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/([.,;:])\1+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildProseSentenceVi(params: {
  readonly kind: 'natal_pattern' | 'dinh_tap' | 'key_verse';
  readonly nameVi: string;
  readonly gradeLabelVi: string;
  readonly matchedPalaces: readonly string[];
  readonly modernInterpretationVi: string;
  readonly disruptors: readonly string[];
  readonly classicalSourceVi: string;
  readonly hanViet?: string | undefined;
}): string {
  const {
    kind,
    nameVi,
    gradeLabelVi,
    matchedPalaces,
    modernInterpretationVi,
    disruptors,
    classicalSourceVi,
    hanViet,
  } = params;
  const citationPrefix =
    kind === 'key_verse'
      ? classicalSourceVi.includes('Thái Vi Phú')
        ? 'Thái Vi Phú ghi nhận'
        : 'Cốt Tủy Phú ghi nhận'
      : /Nhật Nguyệt|Tử Phủ|Phủ Tướng|Cơ Nguyệt/i.test(nameVi)
        ? 'Thái Vi Phú luận'
        : 'Chư Tinh Vấn Đáp Luận ghi nhận';
  const palaceScope =
    matchedPalaces.length > 0 ? ` tại ${matchedPalaces.slice(0, 2).join(' – ')}` : '';
  const body = modernInterpretationVi.replace(/[.!?]+$/, '').trim();
  const bodyLower = body.charAt(0).toLocaleLowerCase('vi-VN') + body.slice(1);
  const shortVerse = hanViet?.trim().replace(/[.!?]+$/, '');
  const verseTag =
    shortVerse && shortVerse.split(/\s+/).length <= 14
      ? ` (phú viết: “${shortVerse}”)`
      : '';
  const disruptorTail =
    disruptors.length > 0 ? `; cần lưu ý lực cản từ ${disruptors.slice(0, 2).join(', ')}` : '';
  const sentence = `${citationPrefix} cách cục ${nameVi}${palaceScope} đạt thế ${gradeLabelVi}${verseTag} — ${bodyLower}${disruptorTail}.`;
  return sanitizeToanThuProse(sentence);
}

// ---------------------------------------------------------------------------
// Dynamic Chapter Routing & Anchor Resolution
// ---------------------------------------------------------------------------

function resolvePatternAnchorPalaces(
  palacesByBranch: readonly TopicPalaceInput[],
  anchorNames: readonly string[],
  trace: AstEvalTrace,
): readonly TopicPalaceInput[] {
  const found: TopicPalaceInput[] = [];
  const seen = new Set<number>();

  // Prefer palaces from winning trace if they overlap anchorNames
  for (const name of trace.matchedPalaces) {
    if (anchorNames.some((a) => normalizePalaceName(a) === normalizePalaceName(name) || (a === 'Thân' && resolvePalace(palacesByBranch, 'Thân')?.palaceName === name))) {
      const p = resolvePalace(palacesByBranch, name);
      if (p && !seen.has(p.branchIndex)) {
        seen.add(p.branchIndex);
        found.push(p);
      }
    }
  }
  if (found.length > 0) return found;

  for (const name of anchorNames) {
    const p = resolvePalace(palacesByBranch, name);
    if (p && !seen.has(p.branchIndex)) {
      seen.add(p.branchIndex);
      found.push(p);
    }
  }
  return found;
}

function resolveDynamicChapters(
  id: string,
  defaultChapters: readonly ToanThuChapterKey[],
  trace: AstEvalTrace,
  palacesByBranch: readonly TopicPalaceInput[],
): readonly ToanThuChapterKey[] {
  if (id === 'TT-DF-02') {
    const hasMenh = trace.requiredStars.some((r) => r.palaceKey === 'Mệnh');
    return hasMenh ? ['tai-dien', 'ban-than'] : ['tai-dien'];
  }
  if (id === 'TT-DQ-02') {
    const hasMenh = trace.requiredStars.some((r) => r.palaceKey === 'Mệnh');
    return hasMenh ? ['ban-than', 'nghe'] : ['nghe'];
  }
  if (id === 'TT-V-06') {
    const out: ToanThuChapterKey[] = [];
    if (trace.requiredStars.some((r) => r.palaceKey === 'Quan Lộc')) out.push('nghe');
    if (trace.requiredStars.some((r) => r.palaceKey === 'Phu Thê')) out.push('tinh-cam');
    return out.length > 0 ? out : defaultChapters;
  }
  if (id === 'TT-DQ-15') {
    const menhMatch = trace.requiredStars.some((r) => r.palaceKey === 'Mệnh');
    const thanPalace = resolvePalace(palacesByBranch, 'Thân');
    if (!menhMatch && thanPalace) {
      if (thanPalace.palaceName === 'Tài Bạch') return ['tai-dien', 'ban-than'];
      if (thanPalace.palaceName === 'Phu Thê') return ['tinh-cam', 'ban-than'];
      if (thanPalace.palaceName === 'Quan Lộc') return ['nghe', 'ban-than'];
      // Never route into tat-ach even if Thân cư Tật Ách
      return ['ban-than', 'nghe'];
    }
  }
  return defaultChapters;
}

function compareMatchedPatterns(a: ToanThuMatchedPattern, b: ToanThuMatchedPattern): number {
  if (b.score !== a.score) return b.score - a.score;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// ---------------------------------------------------------------------------
// Public Evaluators & Chapter Selector
// ---------------------------------------------------------------------------

export function evaluateToanThuQ1Patterns(
  palacesByBranch: readonly TopicPalaceInput[],
  options?: {
    readonly activeDaiHanBranch?: number | null | undefined;
    readonly lunarYearStemVi?: string | null | undefined;
    readonly yearStemIndex?: number | null | undefined;
  },
): ToanThuDetectorReport {
  const activeDaiHanBranch =
    typeof options?.activeDaiHanBranch === 'number' &&
    Number.isInteger(options.activeDaiHanBranch) &&
    options.activeDaiHanBranch >= 0 &&
    options.activeDaiHanBranch < 12
      ? options.activeDaiHanBranch
      : null;

  const resolvedYearStemIndex = parseYearStemIndex(palacesByBranch, options);

  const matchedNatal: ToanThuMatchedPattern[] = [];
  for (const def of TOAN_THU_Q1_PATTERNS) {
    const trace = evaluateAstWithTrace(def.predicate, palacesByBranch, resolvedYearStemIndex);
    if (!trace.matched) continue;
    const anchorPalaces = resolvePatternAnchorPalaces(palacesByBranch, def.anchorPalaces, trace);
    const ranked = gradeAndScorePattern({
      group: def.group,
      rarityPct: def.rarityPct,
      anchorPalaces,
      palacesByBranch,
      trace,
      checkOppositeVcdBrightness: def.id === 'TT-DQ-13',
    });
    const chapters = resolveDynamicChapters(def.id, def.chapters, trace, palacesByBranch);
    const matchedPalaces =
      trace.matchedPalaces.length > 0
        ? trace.matchedPalaces
        : anchorPalaces.map((p) => p.palaceName);
    matchedNatal.push({
      id: def.id,
      kind: 'natal_pattern',
      group: def.group,
      unit: def.unit,
      nameVi: def.nameVi,
      nameHanViet: def.nameHanViet,
      polarity: def.polarity,
      grade: ranked.grade,
      gradeLabelVi: ranked.gradeLabelVi,
      score: ranked.score,
      groupPriority: ranked.groupPriority,
      gradeScore: ranked.gradeScore,
      rankScore: ranked.rankScore,
      chapters,
      matchedPalaces,
      matchedStars: trace.matchedStars,
      supporters: ranked.supporters,
      disruptors: ranked.disruptors,
      classicalSourceVi: def.classicalSourceVi,
      hanViet: def.hanViet,
      literalMeaningVi: def.literalMeaningVi,
      modernInterpretationVi: def.modernInterpretationVi,
      actionableAdviceVi: def.actionableAdviceVi,
      proseSentenceVi: buildProseSentenceVi({
        kind: 'natal_pattern',
        nameVi: def.nameVi,
        gradeLabelVi: ranked.gradeLabelVi,
        matchedPalaces,
        modernInterpretationVi: def.modernInterpretationVi,
        disruptors: ranked.disruptors,
        classicalSourceVi: def.classicalSourceVi,
        hanViet: def.hanViet,
      }),
    });
  }

  const dinhTapResults = evaluateDinhTapPatterns(palacesByBranch, activeDaiHanBranch);
  const matchedDinhTap: ToanThuMatchedPattern[] = [];
  for (const dt of dinhTapResults) {
    const ranked = gradeAndScorePattern({
      group: dt.def.group,
      rarityPct: 1.5,
      anchorPalaces: dt.anchorPalaces,
      palacesByBranch,
      trace: dt.trace,
    });
    const daiHanPalace = dt.anchorPalaces[0];
    const branchTag = daiHanPalace
      ? `${daiHanPalace.palaceName} chi ${daiHanPalace.branchVi || BRANCHES_VI[((daiHanPalace.branchIndex % 12) + 12) % 12]}`
      : 'Đại Hạn';
    const matchedPalaces =
      dt.trace.matchedPalaces.length > 0 ? dt.trace.matchedPalaces : [branchTag];
    matchedDinhTap.push({
      id: dt.def.id,
      kind: 'dinh_tap',
      group: dt.def.group,
      unit: dt.def.unit,
      nameVi: dt.def.nameVi,
      nameHanViet: dt.def.nameHanViet,
      polarity: dt.def.polarity,
      grade: ranked.grade,
      gradeLabelVi: ranked.gradeLabelVi,
      score: ranked.score,
      groupPriority: ranked.groupPriority,
      gradeScore: ranked.gradeScore,
      rankScore: ranked.rankScore,
      chapters: dt.def.chapters,
      matchedPalaces,
      matchedStars: dt.trace.matchedStars,
      supporters: ranked.supporters,
      disruptors: ranked.disruptors,
      classicalSourceVi: dt.def.classicalSourceVi,
      hanViet: dt.def.hanViet,
      literalMeaningVi: dt.def.literalMeaningVi,
      modernInterpretationVi: dt.def.modernInterpretationVi,
      actionableAdviceVi: dt.def.actionableAdviceVi,
      proseSentenceVi: buildProseSentenceVi({
        kind: 'dinh_tap',
        nameVi: dt.def.nameVi,
        gradeLabelVi: ranked.gradeLabelVi,
        matchedPalaces: [`Đại Hạn ${branchTag}`],
        modernInterpretationVi: dt.def.modernInterpretationVi,
        disruptors: ranked.disruptors,
        classicalSourceVi: dt.def.classicalSourceVi,
        hanViet: dt.def.hanViet,
      }),
    });
  }

  const matchedKeyVerses: ToanThuMatchedPattern[] = [];
  for (const verse of TOAN_THU_KEY_VERSES) {
    const trace = evaluateAstWithTrace(verse.predicate, palacesByBranch, resolvedYearStemIndex);
    if (!trace.matched) continue;
    const anchorPalaces = resolvePatternAnchorPalaces(palacesByBranch, verse.anchorPalaces, trace);
    const ranked = gradeAndScorePattern({
      group: verse.group,
      rarityPct: verse.rarityPct,
      anchorPalaces,
      palacesByBranch,
      trace,
      checkOppositeVcdBrightness: verse.id === 'TT-V-07',
    });
    const chapters = resolveDynamicChapters(verse.id, verse.chapters, trace, palacesByBranch);
    const matchedPalaces =
      trace.matchedPalaces.length > 0
        ? trace.matchedPalaces
        : anchorPalaces.map((p) => p.palaceName);
    matchedKeyVerses.push({
      id: verse.id,
      kind: 'key_verse',
      group: verse.group,
      unit: verse.unit,
      nameVi: verse.nameVi,
      nameHanViet: verse.nameHanViet,
      polarity: verse.polarity,
      grade: ranked.grade,
      gradeLabelVi: ranked.gradeLabelVi,
      score: ranked.score,
      groupPriority: ranked.groupPriority,
      gradeScore: ranked.gradeScore,
      rankScore: ranked.rankScore,
      chapters,
      matchedPalaces,
      matchedStars: trace.matchedStars,
      supporters: ranked.supporters,
      disruptors: ranked.disruptors,
      classicalSourceVi: verse.classicalSourceVi,
      hanViet: verse.hanViet,
      literalMeaningVi: verse.literalMeaningVi,
      modernInterpretationVi: verse.modernInterpretationVi,
      actionableAdviceVi: verse.actionableAdviceVi,
      proseSentenceVi: buildProseSentenceVi({
        kind: 'key_verse',
        nameVi: verse.nameVi,
        gradeLabelVi: ranked.gradeLabelVi,
        matchedPalaces,
        modernInterpretationVi: verse.modernInterpretationVi,
        disruptors: ranked.disruptors,
        classicalSourceVi: verse.classicalSourceVi,
        hanViet: verse.hanViet,
      }),
    });
  }

  matchedNatal.sort(compareMatchedPatterns);
  matchedDinhTap.sort(compareMatchedPatterns);
  matchedKeyVerses.sort(compareMatchedPatterns);

  const matchedPatterns = [...matchedNatal, ...matchedDinhTap].sort(compareMatchedPatterns);
  const allMatched = [...matchedPatterns, ...matchedKeyVerses].sort(compareMatchedPatterns);

  const byChapter: Record<ToanThuChapterKey, ToanThuMatchedPattern[]> = {
    'ban-than': [],
    nghe: [],
    'tai-dien': [],
    'tinh-cam': [],
    'theo-nam': [],
  };

  for (const item of allMatched) {
    for (const ch of item.chapters) {
      byChapter[ch].push(item);
    }
  }

  return {
    totalVerifiedPatterns: TOAN_THU_TOTAL_VERIFIED_COUNT,
    verifiedNatalCount: TOAN_THU_VERIFIED_NATAL_COUNT,
    verifiedDinhTapCount: TOAN_THU_VERIFIED_DINH_TAP_COUNT,
    activeDaiHanBranch,
    resolvedYearStemIndex,
    matchedPatterns,
    matchedNatalPatterns: matchedNatal,
    matchedDinhTapPatterns: matchedDinhTap,
    matchedKeyVerses,
    allMatched,
    byChapter,
  };
}

const CHAPTER_ALIASES: Readonly<Record<string, ToanThuChapterKey>> = {
  'ban-than': 'ban-than',
  menh: 'ban-than',
  nghe: 'nghe',
  'nghe-nghiep': 'nghe',
  quan: 'nghe',
  'tai-dien': 'tai-dien',
  tai: 'tai-dien',
  dien: 'tai-dien',
  'tinh-cam': 'tinh-cam',
  'phu-the': 'tinh-cam',
  'theo-nam': 'theo-nam',
  van: 'theo-nam',
};

export function selectToanThuPatternsForChapter(
  chapterId: string,
  report: ToanThuDetectorReport,
): readonly ToanThuMatchedPattern[] {
  const normalized = chapterId.trim().toLowerCase();
  if (!normalized || normalized === 'tat-ach' || normalized === 'tat_ach' || normalized === 'tật ách') {
    return [];
  }
  const key = CHAPTER_ALIASES[normalized];
  if (!key) return [];
  return report.byChapter[key];
}
