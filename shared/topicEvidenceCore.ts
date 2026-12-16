/**
 * Pure deterministic topic evidence extractor (Zero-PII, zero Node/DOM deps).
 * Mirrors the exact verified Tân Biên Nam Phái rules (incl. Track B's 35
 * deterministic II.8.45 / II.8 / II.14 rules) and Tử Bình Chân Thuyên Bát Tự
 * cross-check rules from plain-reading with 1-to-1 parity.
 */
import {
  collectBaziAnnualContactLabels,
  evaluateBaziAnnual,
  evaluateBaziSelf,
  evaluateBaziWealth,
  evaluateCungThongDieuHau,
  resolveBaziAnnualCanChi,
  type ZbzqLuuNienInput,
} from './baziZbzqEvaluators.js';
import {
  MISSING_CLASSICAL_SOURCE_IDS,
  type EvidenceBlockedRule,
  type EvidenceCrossCheck,
  type EvidenceFact,
  type EvidenceMatchedRule,
  type GroundedPalaceScopeName,
  type GroundedReadingTopic,
  type HourCertaintyMode,
  type IndependentDirection,
  type ReadingEvidencePacket,
} from './groundedReadingTypes.js';
import { matchDirectPairReading } from './pairReadings.js';
import {
  extractExpandedPhuTheRules,
  extractExpandedQuanLocRules,
} from './tanBienExpandedRules.js';
import { extractWave3QuanLocRules } from './tanBienWave3Rules.js';
import {
  extractBanThanEvidence,
  extractTaiDienEvidence,
  extractTheoNamEvidence,
  type ExpandedTopicHelperKit,
  type PalaceFactsBundle,
} from './topicEvidenceExpandedTopics.js';

export interface TopicStarInput {
  readonly name: string;
  readonly brightness?: string | null | undefined;
  readonly sihuaTransform?: string | null | undefined;
}

export interface TopicPalaceInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly isMenh?: boolean | undefined;
  readonly isThan?: boolean | undefined;
  readonly voChinhDieu: boolean;
  readonly tuanTrung: boolean;
  readonly trietLo: boolean;
  readonly majorStars: readonly TopicStarInput[];
  readonly minorStars: readonly TopicStarInput[];
  readonly borrowedMajorStars: readonly TopicStarInput[];
  readonly trangSinhLabel?: string | null | undefined;
  readonly thaiTueLabel?: string | null | undefined;
  readonly tamKhongTypes?: readonly string[] | undefined;
  readonly luuDongTinh?: readonly string[] | undefined;
}

export interface TopicAnnualInput {
  readonly targetYear: number;
  readonly yearCanChiVi?: string | undefined;
  readonly luuNienPalaceBranch?: number | null | undefined;
  readonly tieuHanPalaceBranch?: number | null | undefined;
  readonly activeDaiHanPalaceBranch?: number | null | undefined;
}

export interface TopicBaziHiddenStemInput {
  readonly stemVi: string;
  readonly elementVi?: string | undefined;
  readonly tenGodVi: string;
  readonly weightPct?: number | undefined;
}

export interface TopicBaziPillarInput {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemElement?: string | undefined;
  readonly branchElement?: string | undefined;
  readonly tenGodStemVi: string;
  readonly hiddenStems: readonly TopicBaziHiddenStemInput[];
}

export interface TopicBaziInput {
  readonly dayMasterStemVi?: string | undefined;
  readonly dayMasterElement?: string | undefined;
  readonly strengthClass?: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG' | string | undefined;
  readonly strengthLabelVi?: string | undefined;
  readonly pillars: readonly TopicBaziPillarInput[];
  readonly luuNien?: ZbzqLuuNienInput | null | undefined;
  readonly dieuHauGodsVi?: readonly string[] | undefined;
  readonly dieuHauSummaryVi?: string | undefined;
}

export interface TopicChartInput {
  readonly silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly menhBranch?: number | undefined;
  readonly thanBranch?: number | undefined;
  readonly lunarYearStemVi?: string | undefined;
  readonly lunarSeasonVi?: 'Xuân' | 'Hạ' | 'Thu' | 'Đông' | undefined;
  readonly shichenBranchVi?: string | undefined;
  readonly napAmElementVi?: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ' | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly bazi?: TopicBaziInput | undefined;
}

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const LUC_HOP = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const HAI_PAIRS = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
const PHA_PAIRS = new Set(['0-9', '3-6', '2-11', '5-8', '1-4', '7-10']);
const SELF_HINH = new Set([4, 6, 9, 11]);
const STEM_HOP = new Set([
  'Giáp-Kỷ', 'Kỷ-Giáp', 'Ất-Canh', 'Canh-Ất', 'Bính-Tân',
  'Tân-Bính', 'Đinh-Nhâm', 'Nhâm-Đinh', 'Mậu-Quý', 'Quý-Mậu',
]);
const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const DAC_BRANCH_INDICES = new Set([1, 5, 7, 11]);
const DAC_LABELS = new Set(['D', 'Đắc', 'Đắc địa']);
const MIEU_LABELS = new Set(['M', 'Miếu', 'Miếu địa']);
const BRIGHT_LEVELS = new Set(['Miếu', 'Vượng', 'Đắc']);

const BRIGHTNESS_VI: Readonly<Record<string, string>> = {
  M: 'Miếu',
  V: 'Vượng',
  D: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
  'Miếu': 'Miếu',
  'Vượng': 'Vượng',
  'Đắc': 'Đắc',
  'Bình': 'Bình',
  'Hãm': 'Hãm',
  'Miếu địa': 'Miếu',
  'Vượng địa': 'Vượng',
  'Đắc địa': 'Đắc',
  'Bình hòa': 'Bình',
  'Hãm địa': 'Hãm',
};

interface SingleMajorRuleSpec {
  readonly palace: 'Quan Lộc' | 'Phu Thê';
  readonly star: string;
  readonly section: string;
  readonly brightnessRef: string;
  readonly branches: readonly string[];
  readonly brightnesses: readonly string[];
  readonly direction: IndependentDirection;
  readonly flipDetail: string;
  readonly practicalCue: (branchVi: string) => string;
  readonly meaning: string;
}

const SINGLE_MAJOR_EXPANSION_RULES: readonly SingleMajorRuleSpec[] = [
  // ── Quan Lộc (II.8) — 21 verified single-star branches (directions match baziCrossCheck.ts 1-to-1) ──
  {
    palace: 'Quan Lộc',
    star: 'Tử Vi',
    section: '8.1',
    brightnessRef: '3.1',
    branches: ['Ngọ'],
    brightnesses: ['Miếu'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi Tử Vi đơn thủ tại Ngọ (Miếu); ở Tý (Bình) sắc thái trung hòa hơn, và đổi hướng khi đồng cung Thiên Phủ, Thiên Tướng, Tham Lang, Thất Sát hoặc Phá Quân',
    practicalCue: (b) => `Với Tử Vi (Miếu) tại Quan Lộc ${b}, có thể xây dựng uy tín qua năng lực dẫn dắt hệ thống và giữ chuẩn mực nhất quán thay vì chạy theo kết quả ngắn hạn.`,
    meaning: 'Nguồn ghi nhận dấu hiệu thuận để xây dựng vị thế và uy tín vững trong công việc. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm chức vụ hay tài lộc.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Tử Vi',
    section: '8.1',
    brightnessRef: '3.1',
    branches: ['Tý'],
    brightnesses: ['Bình'],
    direction: 'steady',
    flipDetail: 'Tử Vi đơn thủ tại Tý (Bình) mang sắc thái trung hòa hơn hẳn Ngọ (Miếu), và đổi hướng khi có chính tinh khác đồng cung',
    practicalCue: (b) => `Với Tử Vi (Bình) tại Quan Lộc ${b}, ưu tiên giữ nhịp tiến đều và bồi đắp nền tảng chuyên môn vững vàng hơn là kỳ vọng bứt phá đột ngột.`,
    meaning: 'Nguồn xếp ở mức bình thường, thiên về giữ nhịp ổn định hơn là bứt phá nổi bật so với vị trí Ngọ (Miếu). Đây là cách đọc tham khảo, không giới hạn thành quả nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Vũ Khúc',
    section: '8.4',
    brightnessRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); đổi hướng khi đồng cung Thiên Phủ, Thiên Tướng, Tham Lang, Thất Sát hoặc Phá Quân',
    practicalCue: (b) => `Với Vũ Khúc (Miếu) tại Quan Lộc ${b}, có thể đối chiếu với các vai trò đòi hỏi kỷ luật thực thi, điều hành thực chiến hoặc quản trị tài chính – thương mại.`,
    meaning: 'Nguồn gợi hướng phù hợp với công việc cần kỷ luật cao, điều hành thực chiến hoặc thương mại và tài chính. Đây là góc nhìn tham khảo, không bảo đảm mức thu nhập.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Dương',
    section: '8.5',
    brightnessRef: '3.5',
    branches: ['Thìn'],
    brightnesses: ['Vượng'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương đơn thủ tại Thìn (Vượng); khác với Tuất/Hợi (Hãm) và đổi hướng khi đồng cung Cự Môn, Thái Âm hoặc Thiên Lương',
    practicalCue: (b) => `Với Thái Dương (Vượng) tại Quan Lộc ${b}, khi năng lực bộc lộ sớm, việc chọn môi trường minh bạch tiêu chí đánh giá giúp giảm ma sát cạnh tranh và cảm giác gò bó.`,
    meaning: 'Nguồn nêu năng lực dễ sớm bộc lộ đa diện nhưng hay gặp cạnh tranh đố kỵ hoặc cảm giác bó buộc vào đầu việc chưa đúng sở nguyện. Đây là điểm tham khảo, không ấn định hoàn cảnh làm việc.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Dương',
    section: '8.5',
    brightnessRef: '3.5',
    branches: ['Tuất', 'Hợi'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương đơn thủ tại Tuất/Hợi (Hãm); khác với Thìn (Vượng), đồng thời mục 3.5 lưu ý Tuần/Triệt có thể làm đổi chiều cách đọc khi Thái Dương ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Dương (Hãm) tại Quan Lộc ${b}, có thể kiên trì tích lũy uy tín chuyên môn hoặc sản phẩm chữ nghĩa – tri thức thay vì vội đo kết quả ở giai đoạn khởi đầu.`,
    meaning: 'Nguồn lưu ý giai đoạn đầu dễ nhiều trở ngại và chậm gặp thời điểm phát huy, bù lại có điểm sáng về uy tín chuyên môn và văn chương về lâu dài. Đây không phải dự báo bế tắc cố định.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Cơ',
    section: '8.6',
    brightnessRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: 'steady',
    flipDetail: 'Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi (Vượng/Đắc) khác nhịp với Hợi/Tý/Sửu, và đổi hướng khi đồng cung Thái Âm, Cự Môn hoặc Thiên Lương',
    practicalCue: (b) => `Với Thiên Cơ tại Quan Lộc ${b}, có thể ưu tiên các hướng kỹ thuật, công nghệ hoặc vận hành hệ thống nơi giá trị đo bằng độ bền chuyên môn hơn là danh vị bề nổi.`,
    meaning: 'Nguồn nhấn vào nền tảng ổn định hơn hào quang bề nổi, gợi hướng phù hợp với kỹ thuật, công nghệ hoặc vận hành máy móc. Đây là gợi mở đối chiếu, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Cơ',
    section: '8.6',
    brightnessRef: '3.6',
    branches: ['Hợi', 'Tý', 'Sửu'],
    brightnesses: ['Hãm', 'Đắc'],
    direction: 'undetermined',
    flipDetail: 'Thiên Cơ đơn thủ tại Hợi/Tý/Sửu khác với Tỵ/Ngọ/Mùi (Vượng/Đắc), và đổi hướng khi đồng cung Thái Âm, Cự Môn hoặc Thiên Lương',
    practicalCue: (b) => `Với Thiên Cơ tại Quan Lộc ${b}, chuẩn bị lộ trình tích lũy dài hơi ở mảng kỹ thuật hoặc thương mại thực tế giúp giảm áp lực khi bước đầu tiến chậm.`,
    meaning: 'Nguồn lưu ý nhịp tiến thân giai đoạn đầu dễ chậm và vất vả hơn, gợi hướng thực tế về thương mại hoặc kỹ thuật. Đây là điểm tham khảo theo điều kiện, không giới hạn thành tựu.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Phủ',
    section: '8.7',
    brightnessRef: '3.7',
    branches: ['Tỵ', 'Hợi'],
    brightnesses: ['Đắc'],
    direction: 'steady',
    flipDetail: 'Thiên Phủ đơn thủ tại Tỵ/Hợi (Đắc) khác với nhóm Sửu/Mùi/Mão/Dậu, và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Thiên Phủ (Đắc) tại Quan Lộc ${b}, có thể lấy độ bền vận hành và tích lũy dài hạn làm thước đo chính thay vì chạy theo sự nổi bật ồn ào.`,
    meaning: 'Nguồn nêu công việc thiên về độ bền và tính ổn định hơn mức độ nổi bật bề ngoài. Đây là góc nhìn tham khảo, không ấn định giới hạn phát triển.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Phủ',
    section: '8.7',
    brightnessRef: '3.7',
    branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    direction: 'steady',
    flipDetail: 'Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu (Đắc/Bình) khác sắc thái với Tỵ/Hợi (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Thiên Phủ tại Quan Lộc ${b}, có thể cân nhắc các vai trò gắn với kinh doanh, vận hành thương mại hoặc quản trị thực tế bên cạnh đường hành chính thuần túy.`,
    meaning: 'Nguồn gợi hướng nghiêng về kinh doanh và thương mại thực tế hơn là theo đuổi chức vị hành chính dài hạn. Đây là hướng tham khảo, không bảo đảm kết quả kinh doanh.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Âm',
    section: '8.8',
    brightnessRef: '3.8',
    branches: ['Dậu', 'Hợi'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'Thái Âm đơn thủ tại Dậu/Hợi (Miếu) khác với Tuất (Miếu), Mão (Hãm) hoặc Thìn/Tỵ (Hãm), và đổi hướng khi đồng cung Thái Dương, Thiên Cơ hoặc Thiên Đồng',
    practicalCue: (b) => `Với Thái Âm (Miếu) tại Quan Lộc ${b}, có thể kết hợp năng lực chuyên môn sâu với kỹ năng điều phối linh hoạt ngay từ giai đoạn sớm để tạo nền tảng vững.`,
    meaning: 'Nguồn ghi nhận điều kiện thuận lợi để tạo nền tảng công việc sớm, kết hợp linh hoạt giữa chuyên môn và điều hành. Đây là cách đọc đối chiếu, không bảo đảm chức vụ.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Âm',
    section: '8.8',
    brightnessRef: '3.8',
    branches: ['Tuất'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'Thái Âm đơn thủ tại Tuất (Miếu) khác với Dậu/Hợi (Miếu) và nhóm Mão/Thìn/Tỵ (Hãm), cũng đổi khi có chính tinh khác đồng cung',
    practicalCue: (b) => `Với Thái Âm (Miếu) tại Quan Lộc ${b}, khi sớm được ghi nhận, việc chủ động thương lượng phạm vi công việc khớp định hướng giúp giảm cảm giác bị bó buộc.`,
    meaning: 'Nguồn nêu dễ sớm được ghi nhận năng lực nhưng hay gặp đố kỵ hoặc cảm giác bị bó buộc vào đầu việc chưa khớp chí hướng. Đây là điểm lưu ý tham khảo, không phải định sẵn.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Âm',
    section: '8.8',
    brightnessRef: '3.8',
    branches: ['Mão'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Thái Âm đơn thủ tại Mão (Hãm) khác với Dậu/Tuất/Hợi (Miếu) và Thìn/Tỵ (Hãm), cũng đổi khi đồng cung chính tinh khác',
    practicalCue: (b) => `Với Thái Âm (Hãm) tại Quan Lộc ${b}, có thể khai thác thế mạnh viết lách, truyền đạt và trao đổi chuyên môn như điểm tựa dài hạn khi nhịp thăng tiến đi chậm.`,
    meaning: 'Nguồn nêu nhịp công danh thiên về tiến chậm nhưng nổi bật thế mạnh diễn đạt, văn chương và trao đổi. Đây là góc nhìn tham khảo, không giới hạn con đường nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Âm',
    section: '8.8',
    brightnessRef: '3.8',
    branches: ['Thìn', 'Tỵ'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Thái Âm đơn thủ tại Thìn/Tỵ (Hãm) khác với Dậu/Tuất/Hợi (Miếu) và Mão (Hãm); đồng thời mục 3.8 lưu ý Tuần/Triệt làm đổi chiều cách đọc khi Thái Âm ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Âm (Hãm) tại Quan Lộc ${b}, giữ kỷ luật tích lũy uy tín cá nhân và chiều sâu học thuật – văn chương giúp mở rộng giá trị nghề về chặng sau.`,
    meaning: 'Nguồn lưu ý giai đoạn đầu đường nghề dễ vất vả và chậm gặp dịp thi thố, nhưng về sau bền uy tín cá nhân và nổi bật thế mạnh văn chương hoặc học thuật. Đây không phải dự báo bế tắc.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Tham Lang',
    section: '8.9',
    brightnessRef: '3.9',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Vượng'],
    direction: 'undetermined',
    flipDetail: 'Tham Lang đơn thủ tại Thìn/Tuất (Vượng) khác với Dần/Thân (Đắc), không dùng nhánh Tý/Ngọ (chặn an toàn nội dung), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Tham Lang (Vượng) tại Quan Lộc ${b}, có thể thử sức ở môi trường thực chiến, thương mại hoặc nơi cần khả năng xoay xở linh hoạt dưới áp lực cạnh tranh.`,
    meaning: 'Nguồn gợi hướng hợp với môi trường thực chiến, cạnh tranh hoặc kinh doanh thương mại. Đây là góc nhìn tham khảo theo điều kiện sao, không bảo đảm doanh thu hay vị trí.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Tham Lang',
    section: '8.9',
    brightnessRef: '3.9',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail: 'Tham Lang đơn thủ tại Dần/Thân (Đắc) khác với Thìn/Tuất (Vượng), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Tham Lang (Đắc) tại Quan Lộc ${b}, có thể mở rộng hướng giao dịch, thương mại hoặc nghề thực tế song song với lộ trình chức vị hành chính vốn nhiều rào cản hơn.`,
    meaning: 'Nguồn lưu ý đường chức vị hành chính thường chậm và nhiều trở ngại hơn, trong khi hướng kinh doanh hoặc giao dịch thực tế dễ mở lối hơn. Đây không phải kết luận cố định về sự nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Cự Môn',
    section: '8.10',
    brightnessRef: '3.10',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Vượng'],
    direction: 'undetermined',
    flipDetail: 'Cự Môn đơn thủ tại Tý/Ngọ (Vượng) khác với Hợi (Đắc) và Thìn/Tuất (Hãm); mục 3.10 cũng lưu ý Hóa Lộc hoặc Tuần/Triệt làm đổi sắc thái Cự Môn',
    practicalCue: (b) => `Với Cự Môn (Vượng) tại Quan Lộc ${b}, có thể phát huy thế mạnh trình bày, giảng dạy, phân tích chiến lược hoặc tổ chức lập luận rõ ràng.`,
    meaning: 'Nguồn nêu thế mạnh đa năng về trình bày, giảng dạy, tổ chức và tư duy chiến lược. Đây là hướng tham khảo theo điều kiện, không bảo đảm danh vị.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Cự Môn',
    section: '8.10',
    brightnessRef: '3.10',
    branches: ['Hợi'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail: 'Cự Môn đơn thủ tại Hợi (Đắc) khác với Tý/Ngọ (Vượng) và Thìn/Tuất (Hãm), cũng đổi khi đồng cung Thái Dương, Thiên Cơ hoặc Thiên Đồng',
    practicalCue: (b) => `Với Cự Môn (Đắc) tại Quan Lộc ${b}, khi sớm tạo dấu ấn nghề nghiệp, giữ nhịp ổn định và kiểm soát ranh giới trách nhiệm trước khi mở rộng quyền hạn giúp đi bền hơn.`,
    meaning: 'Nguồn ghi nhận cơ hội tạo dấu ấn sớm trong công việc, đồng thời nhắc giữ nhịp bền vững và thận trọng khi mở rộng quyền hạn quá nhanh. Đây là điểm tham khảo, không phải dự báo biến cố.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Cự Môn',
    section: '8.10',
    brightnessRef: '3.10',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Cự Môn đơn thủ tại Thìn/Tuất (Hãm) khác với Tý/Ngọ (Vượng) và Hợi (Đắc); mục 3.10 lưu ý Hóa Khoa có tác dụng chế giảm phần thị phi',
    practicalCue: (b) => `Với Cự Môn (Hãm) tại Quan Lộc ${b}, khi phát huy khả năng lập luận và xét đoán, việc giữ hồ sơ trao đổi minh bạch bằng văn bản giúp giảm hiểu lầm và thị phi công sở.`,
    meaning: 'Nguồn nêu lộ trình thường tiến dần từ nhỏ đến lớn và dễ thay đổi công việc; nổi bật khả năng lập luận, xét đoán nhưng dễ vướng thị phi hoặc gièm pha nơi làm việc. Đây không phải định sẵn kết cục.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Phá Quân',
    section: '8.14',
    brightnessRef: '3.14',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'Phá Quân đơn thủ tại Tý/Ngọ (Miếu) khác với Thìn/Tuất (Đắc) và Dần/Thân (Hãm), cũng đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Miếu) tại Quan Lộc ${b}, tận dụng bản lĩnh xử lý bài toán đổi mới đi kèm kế hoạch dự phòng theo chu kỳ giúp giảm tác động khi vị trí lên xuống.`,
    meaning: 'Nguồn nêu bản lĩnh xử lý bài toán khó trong môi trường biến động, nhưng nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc tham khảo, không dự báo biến cố hay thất bại.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Phá Quân',
    section: '8.14',
    brightnessRef: '3.14',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail: 'Phá Quân đơn thủ tại Thìn/Tuất (Đắc) khác với Tý/Ngọ (Miếu) và Dần/Thân (Hãm), cũng đổi khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Đắc) tại Quan Lộc ${b}, khi đảm nhận vai trò điều hành quyết đoán hoặc tự kinh doanh, thống nhất rõ thẩm quyền với cấp trên giúp giảm ma sát không cần thiết.`,
    meaning: 'Nguồn gợi thế mạnh điều hành quyết đoán hoặc kinh doanh thực tế, đồng thời lưu ý xu hướng nắm chủ động mạnh dễ va chạm với cấp trên. Đây là điểm tham khảo để điều chỉnh cách phối hợp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Phá Quân',
    section: '8.14',
    brightnessRef: '3.14',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Phá Quân đơn thủ tại Dần/Thân (Hãm) khác với Tý/Ngọ (Miếu) và Thìn/Tuất (Đắc), cũng đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Hãm) tại Quan Lộc ${b}, ưu tiên xây dựng tay nghề chuyên môn kỹ thuật hoặc mô hình kinh doanh thực tế thay vì đặt trọn kỳ vọng vào chức vị hành chính cố định.`,
    meaning: 'Nguồn lưu ý chức vị hành chính dễ gặp nhiều trắc trở và khó giữ lâu, gợi hướng chuyển sang chuyên môn kỹ thuật hoặc kinh doanh thực tế. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp.',
  },

  // ── Phu Thê (II.14) — 11 verified single-star branches ──
  {
    palace: 'Phu Thê',
    star: 'Tử Vi',
    section: '14.1',
    brightnessRef: '3.1',
    branches: ['Ngọ'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Tử Vi đơn thủ tại Ngọ (Miếu); ở Tý (Bình) sắc thái trung hòa hơn, và đổi hướng khi đồng cung Thiên Phủ, Thiên Tướng, Tham Lang, Thất Sát hoặc Phá Quân',
    practicalCue: (b) => `Với Tử Vi (Miếu) tại Phu Thê ${b}, duy trì sự tôn trọng lẫn nhau và cùng thống nhất định hướng gia đình giúp củng cố nền tảng gắn bó lâu dài.`,
    meaning: 'Nguồn ghi nhận dấu hiệu thuận về độ hòa hợp và nền tảng chung ổn định lâu dài. Đây là góc nhìn đối chiếu theo điều kiện sao, không bảo đảm hôn nhân hay tài sản.',
  },
  {
    palace: 'Phu Thê',
    star: 'Tử Vi',
    section: '14.1',
    brightnessRef: '3.1',
    branches: ['Tý'],
    brightnesses: ['Bình'],
    direction: 'undetermined',
    flipDetail: 'Tử Vi đơn thủ tại Tý (Bình) mang sắc thái trung hòa hơn so với Ngọ (Miếu), và đổi hướng khi có chính tinh khác đồng cung',
    practicalCue: (b) => `Với Tử Vi (Bình) tại Phu Thê ${b}, nuôi dưỡng thói quen trao đổi đều đặn trong sinh hoạt hằng ngày quan trọng hơn kỳ vọng những bước ngoặt lãng mạn nổi bật.`,
    meaning: 'Nguồn xếp ở mức bình thường, nhịp sống gia đình thiên về trung hòa hơn là nổi bật một chiều so với Ngọ (Miếu). Đây là cách đọc tham khảo, không gán nhãn tốt xấu cố định.',
  },
  {
    palace: 'Phu Thê',
    star: 'Vũ Khúc',
    section: '14.4',
    brightnessRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); đổi hướng khi đồng cung Thiên Phủ, Thiên Tướng, Tham Lang, Thất Sát hoặc Phá Quân',
    practicalCue: (b) => `Với Vũ Khúc (Miếu) tại Phu Thê ${b}, cho giai đoạn tìm hiểu thêm độ chín và minh bạch kế hoạch tài chính chung giúp hai bên dễ đồng hành bền vững.`,
    meaning: 'Nguồn gợi ý chậm nhịp tiến tới hôn nhân, dễ hợp với người tương đồng độ tuổi và có khả năng cùng nâng đỡ nền tảng kinh tế chung. Không dùng đoạn này để phân vai giới tính hay bảo đảm giàu sang.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thái Dương',
    section: '14.5',
    brightnessRef: '3.5',
    branches: ['Thìn', 'Tỵ', 'Ngọ'],
    brightnesses: ['Vượng', 'Miếu'],
    direction: 'undetermined',
    flipDetail: 'Thái Dương đơn thủ tại Thìn/Tỵ/Ngọ (Vượng/Miếu) khác hẳn với Tuất/Hợi/Tý (Hãm), và đổi hướng khi đồng cung Cự Môn, Thái Âm hoặc Thiên Lương',
    practicalCue: (b) => `Với Thái Dương sáng tại Phu Thê ${b}, giữ sự thẳng thắn, ấm áp và sẻ chia mục tiêu chung là điểm tựa tốt cho sự đồng hành dài lâu.`,
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự hòa hợp và đồng hành lâu dài. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm kết cục quan hệ.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thái Dương',
    section: '14.5',
    brightnessRef: '3.5',
    branches: ['Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Thái Dương đơn thủ tại Tuất/Hợi/Tý (Hãm) khác với Thìn/Tỵ/Ngọ (Vượng/Miếu); mục 3.5 cũng lưu ý Tuần/Triệt làm đổi chiều khi Thái Dương ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Dương (Hãm) tại Phu Thê ${b}, kéo dài thời gian tìm hiểu thực tế và thống nhất cách xử lý áp lực trước khi cam kết lớn giúp giảm va chạm.`,
    meaning: 'Nguồn lưu ý quá trình tiến tới gắn bó dễ có trục trặc và gợi ý chậm nhịp tìm hiểu để giảm va chạm. Đây không phải dự báo chia ly hay điềm xấu.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Cơ',
    section: '14.6',
    brightnessRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: 'undetermined',
    flipDetail: 'Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi (Vượng/Đắc) khác với Hợi/Tý/Sửu, và đổi hướng khi đồng cung Thái Âm, Cự Môn hoặc Thiên Lương',
    practicalCue: (b) => `Với Thiên Cơ tại Phu Thê ${b}, tôn trọng không gian phát triển năng lực riêng của mỗi người song song với quy ước chung giúp đời sống đôi lứa giữ được nhịp ổn định.`,
    meaning: 'Nguồn mô tả cả hai đều có cá tính vững và năng lực riêng nhưng vẫn có cơ sở duy trì đời sống chung ổn định. Không dùng đoạn này để gán điều kiện thứ bậc gia đình hay lời hứa tài sản.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Cơ',
    section: '14.6',
    brightnessRef: '3.6',
    branches: ['Hợi', 'Tý', 'Sửu'],
    brightnesses: ['Hãm', 'Đắc'],
    direction: 'undetermined',
    flipDetail: 'Thiên Cơ đơn thủ tại Hợi/Tý/Sửu khác với Tỵ/Ngọ/Mùi (Vượng/Đắc), và đổi hướng khi đồng cung Thái Âm, Cự Môn hoặc Thiên Lương',
    practicalCue: (b) => `Với Thiên Cơ tại Phu Thê ${b}, dành thêm thời gian quan sát thói quen và cách phản ứng của nhau trong đời sống thường ngày trước khi cam kết lâu dài.`,
    meaning: 'Nguồn lưu ý hai bên dễ khác tính và gợi ý dành thêm thời gian tìm hiểu trước khi cam kết lâu dài. Đây là điểm tham khảo, không ấn định tuổi kết hôn.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Phủ',
    section: '14.7',
    brightnessRef: '3.7',
    branches: ['Tỵ', 'Hợi'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail: 'Thiên Phủ đơn thủ tại Tỵ/Hợi (Đắc) khác với nhóm Sửu/Mùi/Mão/Dậu, và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Thiên Phủ (Đắc) tại Phu Thê ${b}, duy trì nhịp sinh hoạt ổn định và cùng vun đắp nền tảng tin cậy là lợi thế cho sự gắn bó dài lâu.`,
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự hòa thuận và ổn định lâu dài. Đây là hướng tham khảo theo điều kiện sao, không bảo đảm tài chính hay kết cục hôn nhân.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Phủ',
    section: '14.7',
    brightnessRef: '3.7',
    branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    direction: 'undetermined',
    flipDetail: 'Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu (Đắc/Bình) khác với Tỵ/Hợi (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Thiên Phủ tại Phu Thê ${b}, thống nhất sớm cách phân chia việc nhà và chi tiêu thường nhật giúp hạn chế các tranh cãi vặt tích tụ.`,
    meaning: 'Nguồn nêu nền tảng vật chất có thể ổn nhưng dễ nảy sinh tranh cãi vặt trong sinh hoạt hằng ngày. Đây là điểm lưu ý giao tiếp, không dự báo rạn nứt.',
  },
  {
    palace: 'Phu Thê',
    star: 'Cự Môn',
    section: '14.10',
    brightnessRef: '3.10',
    branches: ['Tý', 'Ngọ', 'Hợi'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Cự Môn đơn thủ tại Tý/Ngọ/Hợi (Vượng/Đắc); không sử dụng nhánh Thìn/Tuất/Tỵ do rào chắn an toàn nội dung, và đổi hướng khi đồng cung Thái Dương, Thiên Cơ hoặc Thiên Đồng',
    practicalCue: (b) => `Với Cự Môn tại Phu Thê ${b}, khi cả hai đều sắc sảo và ngang tầm, đặt quy ước lắng nghe trước khi phản biện giúp giảm bất hòa khi trao đổi quan điểm.`,
    meaning: 'Nguồn mô tả hai bên tương xứng về nền tảng và năng lực nhưng dễ phát sinh bất hòa khi trao đổi quan điểm. Đây là điểm lưu ý cách giao tiếp, không dự báo đổ vỡ.',
  },
  {
    palace: 'Phu Thê',
    star: 'Phá Quân',
    section: '14.14',
    brightnessRef: '3.14',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Phá Quân đơn thủ tại Tý/Ngọ (Miếu); không sử dụng nhánh Dần/Thân/Thìn/Tuất do rào chắn an toàn nội dung, và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Miếu) tại Phu Thê ${b}, giữ nhịp tìm hiểu chín muồi và thống nhất kế hoạch công việc – nơi ở chung giúp giảm cảm giác xa cách về sau.`,
    meaning: 'Nguồn nêu nền tảng đời sống chung có thể ổn nhưng gợi ý chậm nhịp cam kết để giảm nguy cơ xa cách. Đây là góc nhìn tham khảo, không ấn định tuổi kết hôn hay dự báo chia ly.',
  },
];

function slugifyId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatBrightnessVi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return BRIGHTNESS_VI[raw.trim()] ?? raw.trim();
}

function formatStarLabel(star: TopicStarInput): string {
  const br = formatBrightnessVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

function describePalacePlacement(palace: TopicPalaceInput, focusStars: readonly string[]): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const focusSet = new Set(focusStars);
  const resolvedTransformHosts = new Set<string>();

  const matchedStars = focusStars.flatMap((name) => {
    if (name === 'Hóa Kỵ' || name === 'Hóa Quyền' || name === 'Hóa Lộc' || name === 'Hóa Khoa') {
      const host = residents.find((s) => s.sihuaTransform === name) ?? residents.find((s) => s.name === name);
      if (!host) return [];
      if (host.name === name) return [name];
      resolvedTransformHosts.add(host.name);
      const br = formatBrightnessVi(host.brightness);
      return [`${name} (gắn với ${host.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    if (found) return [formatStarLabel(found)];
    if (palace.trangSinhLabel === name || palace.thaiTueLabel === name) return [name];
    return [];
  });

  const otherMajors = palace.majorStars
    .filter(
      (s) =>
        !focusSet.has(s.name) &&
        !resolvedTransformHosts.has(s.name) &&
        !(s.sihuaTransform && focusSet.has(s.sihuaTransform)),
    )
    .map(formatStarLabel);
  const coNote = otherMajors.length > 0
    ? `đồng cung với ${otherMajors.join(', ')}`
    : palace.majorStars.length > 0
      ? 'không có chính tinh khác đồng cung'
      : palace.borrowedMajorStars.length > 0
        ? `cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${palace.borrowedMajorStars.map(formatStarLabel).join(', ')} — chỉ tham khảo chiếu, không tính như sao cư trực tiếp)`
        : 'cung Vô Chính Diệu';

  const marks = [palace.tuanTrung ? 'có Tuần' : '', palace.trietLo ? 'có Triệt' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  const starPart = matchedStars.length > 0 ? matchedStars.join(' và ') : focusStars.join(', ');

  return `Cung ${palace.palaceName} tại chi ${palace.branchVi}: ${starPart} cư trực tiếp (${coNote}${markSuffix}).`;
}

const DEFAULT_FLIP_BLOCKERS = ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'] as const;

function buildFlipCondition(
  specificFlip?: string,
  excludeBlockers?: readonly ('Tuần' | 'Triệt' | 'Kình Dương' | 'Hóa Kỵ')[],
): string {
  const excluded = new Set(excludeBlockers ?? []);
  const active = DEFAULT_FLIP_BLOCKERS.filter((b) => !excluded.has(b));
  const blockerClause = active.length > 0
    ? `nếu cung gặp ${active.length === 1 ? active[0] : `${active.slice(0, -1).join(', ')} hoặc ${active[active.length - 1]}`}, `
    : 'nếu ';
  const tail = `${blockerClause}sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`;
  return specificFlip
    ? `Điều kiện làm đổi lời luận: ${specificFlip}; ngoài ra, ${tail}`
    : `Điều kiện làm đổi lời luận: ${tail}`;
}

function hasDirectKinhOrKy(palace: TopicPalaceInput): boolean {
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
  );
}

function isPalaceClear(palace: TopicPalaceInput): boolean {
  return !palace.tuanTrung && !palace.trietLo && !hasDirectKinhOrKy(palace);
}

function branchIdx(branchVi: string): number {
  return BRANCHES.indexOf(branchVi as (typeof BRANCHES)[number]);
}

function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

interface BranchHitAnalysis {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly hasHaiOrPha: boolean;
  readonly harmLabels: readonly string[];
  readonly hopLabels: readonly string[];
}

function analyzeBranchHits(pillars: readonly TopicBaziPillarInput[], targetIdx: 1 | 2): BranchHitAnalysis {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[targetIdx] ?? '';
  const tIdx = branchIdx(target);
  if (tIdx < 0) {
    return { definiteHarm: false, partialTamHinh: false, hasHop: false, hasHaiOrPha: false, harmLabels: [], hopLabels: [] };
  }
  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  let hasHaiOrPha = false;

  for (let i = 0; i < 4; i++) {
    if (i === targetIdx) continue;
    const other = all[i] ?? '';
    const oIdx = branchIdx(other);
    if (oIdx < 0) continue;
    const pk = pairKey(tIdx, oIdx);
    if (Math.abs(tIdx - oIdx) === 6) {
      harmLabels.push(`lục xung giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if ((target === 'Tý' && other === 'Mão') || (target === 'Mão' && other === 'Tý')) {
      harmLabels.push(`tương hình Tý–Mão giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if (tIdx === oIdx && SELF_HINH.has(tIdx)) {
      harmLabels.push(`tự hình ${target}–${other} giữa chi ${roles[targetIdx]} và chi ${roles[i]}`);
    }
    if (LUC_HOP.has(pk)) hopLabels.push(`lục hợp ${target}–${other}`);
    else if (tIdx !== oIdx && tIdx % 4 === oIdx % 4) hopLabels.push(`bán tam hợp ${target}–${other}`);
    if (HAI_PAIRS.has(pk) || PHA_PAIRS.has(pk)) hasHaiOrPha = true;
  }

  const fullDanTyThan = ['Dần', 'Tỵ', 'Thân'].includes(target) && ['Dần', 'Tỵ', 'Thân'].every((b) => set.has(b));
  const fullSuuTuatMui = ['Sửu', 'Tuất', 'Mùi'].includes(target) && ['Sửu', 'Tuất', 'Mùi'].every((b) => set.has(b));
  if (fullDanTyThan) harmLabels.push('tam hình đủ bộ Dần–Tỵ–Thân');
  if (fullSuuTuatMui) harmLabels.push('tam hình đủ bộ Sửu–Tuất–Mùi');

  const partialTamHinh = !fullDanTyThan && !fullSuuTuatMui && (
    (target === 'Dần' && set.has('Tỵ')) ||
    (target === 'Tỵ' && (set.has('Dần') || set.has('Thân'))) ||
    (target === 'Thân' && set.has('Tỵ')) ||
    (target === 'Sửu' && set.has('Tuất')) ||
    (target === 'Tuất' && (set.has('Sửu') || set.has('Mùi'))) ||
    (target === 'Mùi' && set.has('Tuất'))
  );

  return {
    definiteHarm: harmLabels.length > 0,
    partialTamHinh,
    hasHop: hopLabels.length > 0,
    hasHaiOrPha,
    harmLabels,
    hopLabels,
  };
}

function hasValidFourPillars(bazi: TopicBaziInput | undefined): bazi is TopicBaziInput {
  if (!bazi?.pillars || bazi.pillars.length !== 4) return false;
  return bazi.pillars.every(
    (p) => Boolean(p && p.stemVi && p.branchVi && p.stemVi !== '—' && p.branchVi !== '—' && branchIdx(p.branchVi) >= 0),
  );
}

function collectBaziFacts(
  bazi: TopicBaziInput | undefined,
  hourKnown: boolean,
  targetBranchIndex?: 1 | 2,
  annualTargetYear?: number,
): { facts: EvidenceFact[]; pillarFactIds: string[]; interactionFactIds: string[] } {
  const facts: EvidenceFact[] = [];
  const pillarFactIds: string[] = [];
  const interactionFactIds: string[] = [];
  if (!bazi?.pillars || bazi.pillars.length === 0) {
    return { facts, pillarFactIds, interactionFactIds };
  }

  const maxPillars = hourKnown ? Math.min(4, bazi.pillars.length) : Math.min(3, bazi.pillars.length);
  const roleKeys = ['year', 'month', 'day', 'hour'] as const;

  for (let i = 0; i < maxPillars; i++) {
    const p = bazi.pillars[i];
    if (!p || !p.stemVi || !p.branchVi || p.stemVi === '—' || p.branchVi === '—') continue;
    const roleKey = roleKeys[i]!;
    const pFactId = `bazi:pillar:${roleKey}`;
    pillarFactIds.push(pFactId);
    facts.push({
      factId: pFactId,
      system: 'bazi-zbzq',
      kind: 'bazi_pillar',
      pillarRoleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      tenGodVi: p.tenGodStemVi,
      summaryVi: `Trụ ${p.roleVi}: ${p.stemVi} ${p.branchVi}${p.tenGodStemVi ? ` (${p.tenGodStemVi})` : ''}.`,
    });

    const mainHidden = p.hiddenStems?.[0];
    if (mainHidden?.stemVi && mainHidden.tenGodVi) {
      const hFactId = `bazi:hidden:${roleKey}:main`;
      pillarFactIds.push(hFactId);
      facts.push({
        factId: hFactId,
        system: 'bazi-zbzq',
        kind: 'bazi_hidden_stem',
        pillarRoleVi: p.roleVi,
        branchVi: p.branchVi,
        stemVi: mainHidden.stemVi,
        tenGodVi: mainHidden.tenGodVi,
        summaryVi: `Tàng can chính chi ${p.roleVi.toLowerCase()} ${p.branchVi}: ${mainHidden.stemVi} (${mainHidden.tenGodVi}).`,
      });
    }
  }

  if (hourKnown && bazi.strengthClass) {
    facts.push({
      factId: 'bazi:strength',
      system: 'bazi-zbzq',
      kind: 'bazi_strength',
      summaryVi: `Thân vượng/nhược Bát Tự: ${bazi.strengthLabelVi ?? bazi.strengthClass}.`,
    });
  }

  if (hourKnown && targetBranchIndex !== undefined && hasValidFourPillars(bazi)) {
    const hits = analyzeBranchHits(bazi.pillars, targetBranchIndex);
    hits.harmLabels.forEach((label, idx) => {
      const id = `bazi:interaction:harm:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hình/xung Bát Tự: ${label}.`,
      });
    });
    hits.hopLabels.forEach((label, idx) => {
      const id = `bazi:interaction:hop:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hội hợp Bát Tự: ${label}.`,
      });
    });
  }

  if (hourKnown && annualTargetYear !== undefined && hasValidFourPillars(bazi)) {
    const resolvedAnnual = resolveBaziAnnualCanChi(bazi, annualTargetYear);
    if (resolvedAnnual) {
      const annualPillarId = 'bazi:annual:pillar';
      pillarFactIds.push(annualPillarId);
      facts.push({
        factId: annualPillarId,
        system: 'bazi-zbzq',
        kind: 'bazi_annual',
        pillarRoleVi: 'Lưu Niên',
        stemVi: resolvedAnnual.stemVi,
        branchVi: resolvedAnnual.branchVi,
        ...(resolvedAnnual.stemTenGod ? { tenGodVi: resolvedAnnual.stemTenGod } : {}),
        summaryVi: `Lưu niên Bát Tự năm ${resolvedAnnual.targetYear}: ${resolvedAnnual.stemVi} ${resolvedAnnual.branchVi}${resolvedAnnual.stemTenGod ? ` (${resolvedAnnual.stemTenGod})` : ''}.`,
      });

      const contactLabels = collectBaziAnnualContactLabels(bazi, resolvedAnnual.targetYear);
      contactLabels.forEach((label, idx) => {
        const contactId = `bazi:annual:contact:${idx + 1}`;
        interactionFactIds.push(contactId);
        facts.push({
          factId: contactId,
          system: 'bazi-zbzq',
          kind: 'bazi_annual',
          stemVi: resolvedAnnual.stemVi,
          branchVi: resolvedAnnual.branchVi,
          summaryVi: `Tiếp xúc lưu niên năm ${resolvedAnnual.targetYear}: ${label}.`,
        });
      });
    }
  }

  return { facts, pillarFactIds, interactionFactIds };
}

function collectPalaceFacts(palace: TopicPalaceInput): {
  facts: EvidenceFact[];
  palaceFactId: string;
  factIdByStarName: Map<string, string>;
  hoaKyFactId?: string;
} {
  const palaceSlug = slugifyId(palace.palaceName);
  const facts: EvidenceFact[] = [];
  const factIdByStarName = new Map<string, string>();
  let hoaKyFactId: string | undefined;

  const palaceFactId = `tuvi:palace:${palaceSlug}`;
  facts.push({
    factId: palaceFactId,
    system: 'tuvi-nam-phai',
    kind: 'palace_placement',
    palace: palace.palaceName,
    branchVi: palace.branchVi,
    summaryVi: `Cung ${palace.palaceName} đóng tại chi ${palace.branchVi}${palace.voChinhDieu ? ' (Vô Chính Diệu)' : ''}.`,
  });

  for (const star of palace.majorStars) {
    const fid = `tuvi:major:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    factIdByStarName.set(star.name, fid);
    if (star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Chính tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  for (const star of palace.minorStars) {
    const fid = `tuvi:minor:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    if (!factIdByStarName.has(star.name)) factIdByStarName.set(star.name, fid);
    if (star.name === 'Hóa Kỵ' || star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Phụ tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  if (palace.trangSinhLabel && !factIdByStarName.has(palace.trangSinhLabel)) {
    const fid = `tuvi:ring:${palaceSlug}:${slugifyId(palace.trangSinhLabel)}`;
    factIdByStarName.set(palace.trangSinhLabel, fid);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: palace.trangSinhLabel,
      summaryVi: `Vòng Tràng Sinh tại ${palace.palaceName} (${palace.branchVi}): ${palace.trangSinhLabel}.`,
    });
  }

  if (palace.thaiTueLabel && !factIdByStarName.has(palace.thaiTueLabel)) {
    const fid = `tuvi:tue:${palaceSlug}:${slugifyId(palace.thaiTueLabel)}`;
    factIdByStarName.set(palace.thaiTueLabel, fid);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: palace.thaiTueLabel,
      summaryVi: `Vòng Thái Tuế tại ${palace.palaceName} (${palace.branchVi}): ${palace.thaiTueLabel}.`,
    });
  }

  for (const star of palace.borrowedMajorStars) {
    const fid = `tuvi:borrowed:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'borrowed_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Sao mượn từ cung đối chiếu sang ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)} (chỉ tham khảo chiếu, không tính như sao cư trực tiếp).`,
    });
  }

  if (palace.tuanTrung) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:tuan-trung`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Tuần Trung án ngữ.`,
    });
  }

  if (palace.trietLo) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:triet-lo`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Triệt Lộ án ngữ.`,
    });
  }

  return {
    facts,
    palaceFactId,
    factIdByStarName,
    ...(hoaKyFactId ? { hoaKyFactId } : {}),
  };
}

function buildPalaceBlockers(
  palace: TopicPalaceInput,
  topicLabelForAbstention: string,
): {
  blockers: EvidenceBlockedRule[];
  abstentionReasonVi: string;
} {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const hasKinh = residents.some((s) => s.name === 'Kình Dương');
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const majorList = palace.majorStars.map(formatStarLabel).join(', ');
  const borrowedList = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
  const blockers: EvidenceBlockedRule[] = [];
  const reasons: string[] = [];
  const slug = slugifyId(palace.palaceName);

  if (palace.tuanTrung) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TUAN`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'tuan_trung',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Tuần bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.trietLo) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TRIET`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'triet_lo',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Triệt bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.tuanTrung && palace.trietLo) {
    reasons.push('đang có cả Tuần Trung và Triệt Lộ đồng cung nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần/Triệt bị chặn không áp dụng');
  } else if (palace.tuanTrung) {
    reasons.push('đang có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần bị chặn không áp dụng');
  } else if (palace.trietLo) {
    reasons.push('đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng');
  }

  if (isVcd) {
    const vcdReason = borrowedList
      ? `là cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${borrowedList} chỉ mang tính tham khảo chiếu, không tính như sao cư trực tiếp)`
      : 'là cung Vô Chính Diệu (không có chính tinh cư trực tiếp)';
    reasons.push(vcdReason);
    blockers.push({
      ruleId: `BLOCK-${slug}-VCD`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'vo_chinh_dieu',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} ${vcdReason}.`,
      status: 'blocked',
    });
  }

  if (hasKinh) {
    blockers.push({
      ruleId: `BLOCK-${slug}-KINH`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'kinh_duong',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn.`,
      status: 'blocked',
    });
  }
  if (hasKinh && hasKy) {
    reasons.push('có Kình Dương và Hóa Kỵ đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKinh) {
    reasons.push('có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKy) {
    reasons.push('có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao');
  }

  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabelForAbstention} ở lá số này.`;
  if (reasons.length > 0) {
    const starNote = majorList ? ` (chính tinh cư trực tiếp: ${majorList})` : '';
    return {
      blockers,
      abstentionReasonVi: `${prefix} Cung ${palace.palaceName} tại chi ${palace.branchVi}${starNote} ${reasons.join('; ')}.`,
    };
  }

  const fallbackReason = `Cung ${palace.palaceName} tại chi ${palace.branchVi} có chính tinh cư trực tiếp là ${majorList}, nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho ${palace.palaceName}.`;
  blockers.push({
    ruleId: `ABSTAIN-${slug}-NO-RULE`,
    system: 'tuvi-nam-phai',
    palace: palace.palaceName,
    blockerCode: 'no_verified_rule',
    reasonVi: fallbackReason,
    status: 'abstained',
  });
  return {
    blockers,
    abstentionReasonVi: `${prefix} ${fallbackReason}`,
  };
}

function matchSingleMajorExpansionRule(
  palace: TopicPalaceInput,
  palaceFactId: string,
  factIdByStarName: ReadonlyMap<string, string>,
): { rule: EvidenceMatchedRule; extraSourceId: string } | undefined {
  if (!isPalaceClear(palace) || palace.voChinhDieu || palace.majorStars.length !== 1) {
    return undefined;
  }
  const resident = palace.majorStars[0]!;
  const br = formatBrightnessVi(resident.brightness);
  if (!br) return undefined;
  const spec = SINGLE_MAJOR_EXPANSION_RULES.find(
    (r) =>
      r.palace === palace.palaceName &&
      r.star === resident.name &&
      r.branches.includes(palace.branchVi) &&
      r.brightnesses.includes(br),
  );
  if (!spec) return undefined;

  const starFactId = factIdByStarName.get(spec.star);
  const factIds = starFactId ? [palaceFactId, starFactId] : [palaceFactId];
  return {
    extraSourceId: `TB-II.${spec.brightnessRef}`,
    rule: {
      ruleId: `TB-II.${spec.section}-${slugifyId(spec.star)}-${slugifyId(palace.branchVi)}-${slugifyId(br)}`,
      system: 'tuvi-nam-phai',
      section: `II.${spec.section}`,
      sourceId: `TB-II.${spec.section}`,
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${spec.section}; đối chiếu độ ${br} tại mục ${spec.brightnessRef}`,
      palace: spec.palace,
      term: spec.star,
      conditionVi: `${spec.star} đơn thủ tại ${palace.branchVi}, độ ${br}`,
      placementVi: describePalacePlacement(palace, [spec.star]),
      flipConditionVi: buildFlipCondition(spec.flipDetail),
      practicalCueVi: spec.practicalCue(palace.branchVi),
      meaningVi: spec.meaning,
      direction: spec.direction,
      status: 'matched',
      factIds,
    },
  };
}

function extractPhuTheTuViRules(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  palaceFactId: string,
  factIdByStarName: ReadonlyMap<string, string>,
  hoaKyFactId?: string,
): { rules: EvidenceMatchedRule[]; extraAllowedSourceIds: string[]; extraFacts: EvidenceFact[] } {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenKeys = new Set<string>();
  const clear = isPalaceClear(palace);
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const minors = palace.minorStars;
  const hasMinor = (name: string) => minors.some((s) => s.name === name);

  const factIdsFor = (starNames: readonly string[]): string[] => {
    const out = [palaceFactId];
    for (const s of starNames) {
      if (s === 'Hóa Kỵ' && hoaKyFactId) {
        if (!out.includes(hoaKyFactId)) out.push(hoaKyFactId);
      } else {
        const fid = factIdByStarName.get(s);
        if (fid && !out.includes(fid)) out.push(fid);
      }
    }
    return out;
  };

  const pushRule = (rule: EvidenceMatchedRule) => {
    if (seenKeys.has(rule.ruleId)) return;
    seenKeys.add(rule.ruleId);
    rules.push(rule);
  };

  // 1. Reviewed direct pair rules (matching relationshipAdvice.ts & reviewedTopicContext.ts 1-to-1)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = matchDirectPairReading(palace, 'Phu Thê');
    if (pair) {
      const [, first, second, , section, reading] = pair;
      const isLiemSat = first === 'Liêm Trinh' && second === 'Thất Sát';
      const satStar = isLiemSat ? majors.find((s) => s.name === 'Thất Sát') : undefined;
      const liemSatOk = !isLiemSat || (
        !majors.some((s) => Boolean(s.sihuaTransform)) &&
        DAC_LABELS.has(satStar?.brightness ?? '')
      );
      if (liemSatOk) {
        if (isLiemSat) extraAllowedSourceIds.push('TB-II.3.13');
        const pairKeyStr = `${first}|${second}`;
        const direction: IndependentDirection =
          section === '14.7' || (section === '14.6' && second === 'Thiên Lương')
            ? 'steady'
            : section === '14.5'
              ? 'undetermined'
              : 'friction';
        const flipSpecific = isLiemSat
          ? 'chỉ áp dụng khi cả Liêm Trinh và Thất Sát cùng cư trực tiếp tại Sửu/Mùi (độ Đắc); đổi hướng nếu Thất Sát đơn thủ hoặc ở địa chi khác'
          : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ, đổi chi hoặc đổi tổ hợp thì lời luận thay đổi`;
        const practicalByPair: Readonly<Partial<Record<string, string>>> = {
          'Tử Vi|Phá Quân': `Với Tử Vi – Phá Quân tại Phu Thê ${palace.branchVi}, nên thống nhất rõ phần việc mỗi người được tự quyết để hạn chế va chạm lặp lại.`,
          'Vũ Khúc|Tham Lang': `Với Vũ Khúc – Tham Lang tại Phu Thê ${palace.branchVi}, nên cho các khác biệt quan trọng thêm thời gian đối thoại trước khi chốt cam kết lớn.`,
        };
        const practicalCueVi = practicalByPair[pairKeyStr];
        pushRule({
          ruleId: `TB-II.${section}-${slugifyId(first)}-${slugifyId(second)}`,
          system: 'tuvi-nam-phai',
          section: `II.${section}`,
          sourceId: `TB-II.${section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}`,
          palace: 'Phu Thê',
          term: `${first} – ${second}`,
          conditionVi: `${first} và ${second} đồng cung trực tiếp tại Phu Thê chi ${palace.branchVi}`,
          placementVi: describePalacePlacement(palace, [first, second]),
          flipConditionVi: buildFlipCondition(flipSpecific),
          meaningVi: reading,
          ...(practicalCueVi ? { practicalCueVi } : {}),
          direction,
          status: 'matched',
          factIds: factIdsFor([first, second]),
        });
      }
    }
  }

  // 1b. Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi (reviewedTopicContext.ts)
  if (
    clear &&
    !palace.voChinhDieu &&
    majors.length === 1 &&
    majors[0]?.name === 'Thiên Tướng' &&
    DAC_BRANCH_INDICES.has(palace.branchIndex) &&
    DAC_LABELS.has(majors[0].brightness ?? '') &&
    !majors[0].sihuaTransform
  ) {
    extraAllowedSourceIds.push('TB-II.3.11');
    pushRule({
      ruleId: `TB-II.14.11-thien-tuong-dac-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.11',
      sourceId: 'TB-II.14.11',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Đắc tại mục 3.11',
      palace: 'Phu Thê',
      term: 'Thiên Tướng',
      conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Đắc`,
      placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
      flipConditionVi: buildFlipCondition(
        'Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
      ),
      meaningVi: 'Ở chuyện gắn bó lâu dài, cách đọc này chú ý khả năng hòa hợp khi sống chung và nhịp cam kết. Không dùng nó để ấn định tuổi kết hôn hay tiên đoán xa cách.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(['Thiên Tướng']),
    });
  }

  // 1c. Track B verified single major-star Phu Thê rules (11 branches)
  const expanded = matchSingleMajorExpansionRule(palace, palaceFactId, factIdByStarName);
  if (expanded) {
    extraAllowedSourceIds.push(expanded.extraSourceId);
    pushRule(expanded.rule);
  }

  // 2. Glossary & Focus single major-star Phu Thê rules
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const solo = majors[0]!;
    const br = formatBrightnessVi(solo.brightness);

    if (solo.name === 'Thiên Đồng' && palace.branchVi === 'Mão') {
      pushRule({
        ruleId: 'TB-II.14.3-thien-dong-mao',
        system: 'tuvi-nam-phai',
        section: 'II.14.3',
        sourceId: 'TB-II.14.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.3',
        palace: 'Phu Thê',
        term: 'Thiên Đồng',
        conditionVi: 'Thiên Đồng đơn thủ tại Mão',
        placementVi: describePalacePlacement(palace, ['Thiên Đồng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Mão; khác với Tỵ/Hợi ở Quan Lộc và đổi hướng ở chi khác hoặc khi có chính tinh đồng cung',
        ),
        meaningVi: 'Nguồn gắn vị trí này với việc chậm kết hôn thì dễ thuận hơn. Đây là một cách đọc, không dự báo thời điểm hay kết cục, và không dùng câu phân vai giới tính.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Đồng']),
      });
    }

    if (solo.name === 'Thái Âm' && ['Dậu', 'Tuất', 'Hợi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.8-thai-am-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.8',
        sourceId: 'TB-II.14.8',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.8',
        palace: 'Phu Thê',
        term: 'Thái Âm',
        conditionVi: `Thái Âm đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thái Âm']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thái Âm đơn thủ trực tiếp tại Dậu/Tuất/Hợi; đổi hướng ở các chi khác hoặc khi có chính tinh đồng cung',
        ),
        meaningVi: 'Nguồn gắn vị trí này với sự hòa thuận lâu dài và có câu nhắc lập gia đình sớm. Đây là một cách đọc, không dự báo thời điểm kết hôn hay thuộc tính người phối ngẫu.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Thái Âm']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Dần', 'Thân'].includes(palace.branchVi)) {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-mieu-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát tại Phu Thê ${palace.branchVi}, khi cả hai đều có chính kiến mạnh, việc thống nhất cách trao đổi khi bất đồng quan trọng hơn việc phân thắng thua.`,
        meaningVi: 'Nguồn bàn đến việc kết hôn muộn và tính cương cường của hai người. Đây không phải kết luận về thời điểm hay tính cách của bạn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Thìn', 'Tuất'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Hãm tại mục 3.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng thử thách hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát (Hãm) tại Phu Thê ${palace.branchVi}, nên trao đổi sớm về cách xử lý xung đột và tránh quyết định cảm tính lúc căng thẳng.`,
        meaningVi: 'Nguồn lưu ý đời sống chung dễ trải qua nhiều thử thách và xung đột cần xử lý kiên nhẫn. Không dùng câu sách để dự báo số lần kết hôn hay tai họa.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Tý', 'Ngọ'].includes(palace.branchVi) && br === 'Miếu') {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-ty-ngo-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Miếu tại mục 3.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Miếu`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát tại Tý/Ngọ (Miếu) khác sắc thái với Dần/Thân (Miếu) và Thìn/Tuất (Hãm), cũng khác khi đồng cung Liêm Trinh/Tử Vi/Vũ Khúc',
        ),
        meaningVi: 'Nguồn lưu ý dễ bất hòa nếu cam kết quá sớm và gợi ý dành đủ thời gian tìm hiểu trước khi gắn bó. Đây là cách đọc để đối chiếu, không dự báo chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thiên Tướng' && ['Mão', 'Dậu'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.11');
      pushRule({
        ruleId: `TB-II.14.11-thien-tuong-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Hãm tại mục 3.11',
        palace: 'Phu Thê',
        term: 'Thiên Tướng',
        conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) có nhiều trở ngại hơn so với Tỵ/Hợi/Sửu/Mùi (Đắc), và đổi hướng khi có Tử Vi, Liêm Trinh hoặc Vũ Khúc đồng cung',
        ),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Phu Thê ${palace.branchVi}, nên cho giai đoạn tìm hiểu và thống nhất kỳ vọng thêm thời gian trước khi cam kết lớn.`,
        meaningVi: 'Nguồn lưu ý dễ gặp trở ngại trong giai đoạn tiến tới gắn bó và gợi ý chậm nhịp lập gia đình để giảm va chạm. Đây không phải dự báo chia ly hay định sẵn tuổi kết hôn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thiên Tướng']),
      });
    }
  }

  // 3. Extra 2-star Phu Thê combinations
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    if (majorNames.has('Thiên Tướng') && majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.11-liem-trinh-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11',
        palace: 'Phu Thê',
        term: 'Liêm Trinh – Thiên Tướng',
        conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với Vũ–Tướng hay đơn thủ Sửu/Mùi/Tỵ/Hợi',
        ),
        practicalCueVi: `Với Liêm Trinh – Thiên Tướng tại Phu Thê ${palace.branchVi}, nên chú ý hạ nhiệt sớm khi bất đồng quan điểm để tránh tranh luận kéo dài.`,
        meaningVi: 'Nguồn lưu ý hai người dễ nảy sinh bất hòa nếu thiếu cách dung hòa trong đời sống chung. Đây là điểm cần chú ý, không phải dự báo chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Liêm Trinh', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thiên Tướng') && majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.11-vu-khuc-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11',
        palace: 'Phu Thê',
        term: 'Vũ Khúc – Thiên Tướng',
        conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; bỏ câu phân vai giới tính của sách',
        ),
        practicalCueVi: `Với Vũ Khúc – Thiên Tướng tại Phu Thê ${palace.branchVi}, khi cả hai đều cứng cỏi, việc phân định rõ ranh giới quyết định chung–riêng giúp giảm xích mích về sau.`,
        meaningVi: 'Nguồn mô tả cả hai bên đều có cá tính vững, giai đoạn đầu dễ hòa thuận nhưng về sau dễ phát sinh xích mích khi giữ ý riêng. Không dùng đoạn này để gán vai giới tính hay bảo đảm tài sản.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thất Sát') && majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.13-vu-khuc-that-sat-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Vũ Khúc – Thất Sát',
        conditionVi: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với Tử–Sát (Tỵ/Hợi) hoặc Liêm–Sát (Sửu/Mùi)',
        ),
        practicalCueVi: `Với Vũ Khúc – Thất Sát tại Phu Thê ${palace.branchVi}, cần sớm gỡ những khác biệt nhỏ trước khi tích tụ thành tranh chấp cứng nhắc giữa hai lập trường mạnh.`,
        meaningVi: 'Nguồn lưu ý mức căng thẳng dễ cao khi cả hai giữ lập trường mạnh và cần ranh giới giao tiếp rõ ràng. Không diễn giải câu sách thành dự báo tai họa hay chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thất Sát']),
      });
    }
    if (majorNames.has('Thất Sát') && majorNames.has('Tử Vi') && ['Tỵ', 'Hợi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.13-tu-vi-that-sat-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Tử Vi – Thất Sát',
        conditionVi: `Tử Vi và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Tử Vi', 'Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Tử Vi và Thất Sát cùng cư trực tiếp tại Tỵ/Hợi; đổi hướng nếu đơn thủ hoặc đổi cặp chính tinh',
        ),
        meaningVi: 'Nguồn nêu giai đoạn đầu dễ có trở ngại và gợi ý chậm nhịp cam kết thì dễ ổn định hơn về sau. Đây là cách đọc tham khảo, không định sẵn thời điểm kết hôn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Tử Vi', 'Thất Sát']),
      });
    }
  }

  // 4. Auxiliary Phu Thê rules
  if (clear) {
    if (hasMinor('Văn Xương') && hasMinor('Văn Khúc')) {
      pushRule({
        ruleId: 'TB-II.14.16-xuong-khuc',
        system: 'tuvi-nam-phai',
        section: 'II.14.16',
        sourceId: 'TB-II.14.16',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.16',
        palace: 'Phu Thê',
        term: 'Văn Xương – Văn Khúc',
        conditionVi: `Văn Xương và Văn Khúc cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Văn Xương', 'Văn Khúc']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn đề cập học thức của người bạn đời và sự hòa hợp khi sống chung. Đây không phải bảo đảm về một mối quan hệ.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Văn Xương', 'Văn Khúc']),
      });
    }
    if (hasMinor('Lộc Tồn')) {
      pushRule({
        ruleId: 'TB-II.14.23-loc-ton',
        system: 'tuvi-nam-phai',
        section: 'II.14.23',
        sourceId: 'TB-II.14.23',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.23',
        palace: 'Phu Thê',
        term: 'Lộc Tồn',
        conditionVi: `Lộc Tồn tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Lộc Tồn']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn nhắc cân nhắc thời điểm kết hôn khi xem sự hòa hợp. Điều này không quy định tuổi kết hôn hay bảo đảm quan hệ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Lộc Tồn']),
      });
    }
    if (hasMinor('Thiên Mã')) {
      pushRule({
        ruleId: 'TB-II.14.24-thien-ma',
        system: 'tuvi-nam-phai',
        section: 'II.14.24',
        sourceId: 'TB-II.14.24',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.24',
        palace: 'Phu Thê',
        term: 'Thiên Mã',
        conditionVi: `Thiên Mã tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Phu Thê; khác với Thiên Mã ở Quan Lộc hay Tài Bạch'),
        meaningVi: 'Nguồn liên hệ sự gặp gỡ của vợ chồng với nơi xa. Điều này không xác định nơi hay thời điểm gặp gỡ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Mã']),
      });
    }
    if (hasMinor('Thái Tuế')) {
      pushRule({
        ruleId: 'TB-II.14.25-thai-tue',
        system: 'tuvi-nam-phai',
        section: 'II.14.25',
        sourceId: 'TB-II.14.25',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.25',
        palace: 'Phu Thê',
        term: 'Thái Tuế',
        conditionVi: `Thái Tuế tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thái Tuế']),
        flipConditionVi: buildFlipCondition(
          'chỉ xét khi Thái Tuế cư trực tiếp tại Phu Thê; một phụ tinh đơn lẻ đổi sắc thái mạnh theo chính tinh và các sao đồng cung',
        ),
        meaningVi: 'Nguồn lưu ý Thái Tuế tại Phu Thê có thể đi cùng xích mích trong gia đình. Một sao riêng không quyết định chất lượng hay kết cục quan hệ.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thái Tuế']),
      });
    }
    if (hasMinor('Phục Binh')) {
      pushRule({
        ruleId: 'TB-II.14.26-phuc-binh',
        system: 'tuvi-nam-phai',
        section: 'II.14.26',
        sourceId: 'TB-II.14.26',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.26',
        palace: 'Phu Thê',
        term: 'Phục Binh',
        conditionVi: `Phục Binh tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Phục Binh']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Phục Binh cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn xét việc hai người đã quen biết và qua lại trước khi kết hôn. Đây không phải khẳng định về câu chuyện của bạn.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Phục Binh']),
      });
    }
    if (hasMinor('Ân Quang') && hasMinor('Thiên Quý')) {
      pushRule({
        ruleId: 'TB-II.14.28-an-quang-thien-quy',
        system: 'tuvi-nam-phai',
        section: 'II.14.28',
        sourceId: 'TB-II.14.28',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.28',
        palace: 'Phu Thê',
        term: 'Ân Quang – Thiên Quý',
        conditionVi: `Ân Quang và Thiên Quý cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Ân Quang', 'Thiên Quý']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Ân Quang và Thiên Quý cùng cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn liên hệ tình nghĩa với việc kết đôi. Đây là một cách đọc, không xác định câu chuyện của hai người.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Ân Quang', 'Thiên Quý']),
      });
    }
  }

  // 5. Hóa Kỵ at Phu Thê (II.14.22)
  const residents = [...majors, ...minors];
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  if (hasKy && !palace.tuanTrung && !palace.trietLo) {
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    extraAllowedSourceIds.push('TB-II.3.26');
    pushRule({
      ruleId: `TB-II.14.22-hoa-ky-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.22',
      sourceId: 'TB-II.14.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.22',
      palace: 'Phu Thê',
      term: 'Hóa Kỵ',
      conditionVi: `Hóa Kỵ tại cung ${palace.branchVi}`,
      placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
      flipConditionVi: `Điều kiện làm đổi lời luận: một sao Hóa Kỵ riêng không quyết định kết cục quan hệ; tại chi ${palace.branchVi}${isDac ? ' (mục 3.26 xếp Đắc địa)' : ''}, lời luận còn thay đổi mạnh theo chính tinh đồng cung, Tuần/Triệt và các sao hội hợp; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.`,
      meaningVi: 'Nguồn lưu ý khả năng bất đồng trong quan hệ vợ chồng. Một yếu tố riêng không quyết định chất lượng hay kết cục của mối quan hệ.',
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(['Hóa Kỵ']),
    });
  }

  // 6. Expanded verified Phu Thê rules (+17: 14.3×2, 13 pairs, 14.36, 14.48)
  const ptPf: PalaceFactsBundle = {
    facts: [],
    palaceFactId,
    factIdByStarName: new Map(factIdByStarName),
    ...(hoaKyFactId ? { hoaKyFactId } : {}),
  };
  const expPt = extractExpandedPhuTheRules(palace, palacesByBranch, ptPf, EXPANDED_TOPIC_HELPER_KIT);
  extraFacts.push(...expPt.extraFacts);
  extraAllowedSourceIds.push(...expPt.extraAllowedSourceIds);
  const seenPtSectionTerm = new Set(rules.map((r) => `${r.palace}|${r.section}|${r.term}`));
  for (const r of expPt.rules) {
    const k = `${r.palace}|${r.section}|${r.term}`;
    if (!seenPtSectionTerm.has(k)) {
      seenPtSectionTerm.add(k);
      pushRule(r);
    }
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

function extractQuanLocTuViRules(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  palaceFactId: string,
  factIdByStarName: ReadonlyMap<string, string>,
  hoaKyFactId?: string,
  thanBranch?: number,
): {
  rules: EvidenceMatchedRule[];
  extraAllowedSourceIds: string[];
  extraFacts: EvidenceFact[];
} {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenKeys = new Set<string>();
  const clear = isPalaceClear(palace);
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const minors = palace.minorStars;
  const hasMinor = (name: string) => minors.some((s) => s.name === name);

  const factIdsFor = (starNames: readonly string[]): string[] => {
    const out = [palaceFactId];
    for (const s of starNames) {
      if (s === 'Hóa Kỵ' && hoaKyFactId) {
        if (!out.includes(hoaKyFactId)) out.push(hoaKyFactId);
      } else {
        const fid = factIdByStarName.get(s);
        if (fid && !out.includes(fid)) out.push(fid);
      }
    }
    return out;
  };

  const pushRule = (rule: EvidenceMatchedRule) => {
    if (seenKeys.has(rule.ruleId)) return;
    seenKeys.add(rule.ruleId);
    rules.push(rule);
  };

  // 0. II.8.45 Quan Lộc Vô Chính Diệu deterministic exceptions (plain damped VCD stays strictly abstained)
  if (palace.voChinhDieu && majors.length === 0 && !hasDirectKinhOrKy(palace)) {
    const idx = palace.branchIndex;
    const illuminatingIndices = [(idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
    let sunHit: { palaceName: string; branchVi: string; brightnessVi: string } | undefined;
    let moonHit: { palaceName: string; branchVi: string; brightnessVi: string } | undefined;

    for (const targetIdx of illuminatingIndices) {
      const target = palacesByBranch.find((p) => p.branchIndex === targetIdx);
      if (!target) continue;
      // Check ONLY direct majorStars on illuminating palaces — NEVER borrowedMajorStars.
      for (const star of target.majorStars) {
        const br = formatBrightnessVi(star.brightness);
        if (!br || !BRIGHT_LEVELS.has(br)) continue;
        if (star.name === 'Thái Dương' && !sunHit) {
          sunHit = { palaceName: target.palaceName, branchVi: target.branchVi, brightnessVi: br };
        } else if (star.name === 'Thái Âm' && !moonHit) {
          moonHit = { palaceName: target.palaceName, branchVi: target.branchVi, brightnessVi: br };
        }
      }
    }

    const hasBrightNhatNguyet = Boolean(sunHit && moonHit);
    const hasTuanTriet = Boolean(palace.tuanTrung || palace.trietLo);

    if (hasBrightNhatNguyet || hasTuanTriet) {
      const borrowedPart =
        palace.borrowedMajorStars.length > 0
          ? `sao mượn từ cung đối chiếu: ${palace.borrowedMajorStars.map(formatStarLabel).join(', ')} — chỉ tham khảo chiếu, không tính như sao cư trực tiếp`
          : 'không có chính tinh cư trực tiếp';
      const tuanTrietLabel =
        palace.tuanTrung && palace.trietLo
          ? 'Tuần Trung và Triệt Lộ'
          : palace.tuanTrung
            ? 'Tuần Trung'
            : 'Triệt Lộ';
      const vcdFactIds = [palaceFactId];
      if (palace.tuanTrung) vcdFactIds.push('tuvi:mark:quan-loc:tuan-trung');
      if (palace.trietLo) vcdFactIds.push('tuvi:mark:quan-loc:triet-lo');

      if (sunHit && moonHit) {
        const sunFactId = `tuvi:illuminating:quan-loc:thai-duong-${slugifyId(sunHit.branchVi)}`;
        const moonFactId = `tuvi:illuminating:quan-loc:thai-am-${slugifyId(moonHit.branchVi)}`;
        extraFacts.push(
          {
            factId: sunFactId,
            system: 'tuvi-nam-phai',
            kind: 'direct_star',
            palace: sunHit.palaceName,
            branchVi: sunHit.branchVi,
            starName: 'Thái Dương',
            brightnessVi: sunHit.brightnessVi,
            summaryVi: `Sao xung/hợp chiếu về Quan Lộc: Thái Dương (${sunHit.brightnessVi}) cư trực tiếp tại ${sunHit.palaceName} (${sunHit.branchVi}).`,
          },
          {
            factId: moonFactId,
            system: 'tuvi-nam-phai',
            kind: 'direct_star',
            palace: moonHit.palaceName,
            branchVi: moonHit.branchVi,
            starName: 'Thái Âm',
            brightnessVi: moonHit.brightnessVi,
            summaryVi: `Sao xung/hợp chiếu về Quan Lộc: Thái Âm (${moonHit.brightnessVi}) cư trực tiếp tại ${moonHit.palaceName} (${moonHit.branchVi}).`,
          },
        );
        vcdFactIds.push(sunFactId, moonFactId);
        extraAllowedSourceIds.push('TB-II.3.5', 'TB-II.3.8');
      }

      const nnPart =
        sunHit && moonHit
          ? `Thái Dương (${sunHit.brightnessVi}) tại ${sunHit.palaceName} ${sunHit.branchVi} và Thái Âm (${moonHit.brightnessVi}) tại ${moonHit.palaceName} ${moonHit.branchVi} xung/hợp chiếu`
          : '';

      if (hasBrightNhatNguyet && hasTuanTriet) {
        pushRule({
          ruleId: `TB-II.8.45-vcd-nhat-nguyet-tuan-triet-${slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.8.45',
          sourceId: 'TB-II.8.45',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45; đối chiếu độ sáng Thái Dương mục 3.5 và Thái Âm mục 3.8',
          palace: 'Quan Lộc',
          term: 'Vô Chính Diệu (Nhật – Nguyệt sáng chiếu, Tuần/Triệt án ngữ)',
          conditionVi: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, có Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu cùng ${tuanTrietLabel} án ngữ`,
          placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ và được ${nnPart}.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ thuận nổi bật này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm đều sáng (Miếu/Vượng/Đắc) cư trực tiếp ở cung xung/hợp chiếu cùng Tuần/Triệt án ngữ; bỏ Tuần/Triệt thì chuyển về nhánh chỉ có Nhật–Nguyệt sáng chiếu; nếu Thái Dương hoặc Thái Âm rơi Hãm/không chiếu mà còn Tuần/Triệt thì chuyển sang nhánh biến động; thiếu cả hai điều kiện sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không suy diễn từ sao mượn); cũng đổi khi cung có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} hội đủ Nhật–Nguyệt sáng chiếu và ${tuanTrietLabel}, có thể tận dụng thế mạnh tổ chức, điều phối nguồn lực theo từng giai đoạn rõ mốc thay vì bám một danh xưng cố định.`,
          meaningVi:
            'Nguồn xếp Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu và Tuần/Triệt án ngữ là ngoại lệ thuận nổi bật nhất mục 8.45, gợi hướng phát triển mạnh về tổ chức, điều phối hoặc kinh tế; không bảo đảm chức vụ.',
          direction: 'undetermined',
          status: 'matched',
          factIds: vcdFactIds,
        });
      } else if (hasBrightNhatNguyet) {
        pushRule({
          ruleId: `TB-II.8.45-vcd-nhat-nguyet-${slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.8.45',
          sourceId: 'TB-II.8.45',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45; đối chiếu độ sáng Thái Dương mục 3.5 và Thái Âm mục 3.8',
          palace: 'Quan Lộc',
          term: 'Vô Chính Diệu (Nhật – Nguyệt sáng chiếu)',
          conditionVi: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, được Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu`,
          placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); được ${nnPart}.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Quan Lộc Vô Chính Diệu được đồng thời Thái Dương và Thái Âm đều sáng (Miếu/Vượng/Đắc) cư trực tiếp ở cung xung/hợp chiếu; thêm Tuần/Triệt án ngữ sẽ nâng sang nhánh kết hợp; nếu một trong hai sao rơi Hãm hoặc không chiếu trực tiếp ở tam phương tứ chính sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không tính sao mượn như sao cư trực tiếp); cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} được Nhật–Nguyệt sáng chiếu, có thể ưu tiên các vai trò quản trị, chính sách hoặc kinh tế cần tầm nhìn tổng hợp thay vì thu hẹp trong một lối đi đơn lẻ.`,
          meaningVi:
            'Nguồn xem Quan Lộc Vô Chính Diệu được Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu là ngoại lệ thuận, gợi thế mạnh quản trị, chính sách hoặc kinh tế; không bảo đảm địa vị.',
          direction: 'undetermined',
          status: 'matched',
          factIds: vcdFactIds,
        });
      } else {
        pushRule({
          ruleId: `TB-II.8.45-vcd-tuan-triet-${slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.8.45',
          sourceId: 'TB-II.8.45',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45',
          palace: 'Quan Lộc',
          term: 'Vô Chính Diệu (Tuần/Triệt án ngữ)',
          conditionVi: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, có ${tuanTrietLabel} án ngữ`,
          placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có Tuần hoặc Triệt án ngữ trực tiếp; thêm Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu sẽ chuyển sang nhánh thuận nổi bật hơn; bỏ Tuần/Triệt mà không có Nhật–Nguyệt cùng sáng chiếu sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không tính sao mượn như sao cư trực tiếp); cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} có ${tuanTrietLabel}, khi có nhịp bật lên trong công việc, việc củng cố nền chuyên môn và quỹ dự phòng sớm giúp giảm rủi ro đảo chiều nhanh.`,
          meaningVi:
            'Nguồn xem Quan Lộc Vô Chính Diệu có Tuần/Triệt án ngữ là ngoại lệ đặc biệt: ban đầu nhiều trở ngại, về sau vẫn có cơ hội bật lên nhưng dễ lên xuống nhanh và khó giữ bền nếu thiếu nền tảng; không dự báo biến cố cố định.',
          direction: 'undetermined',
          status: 'matched',
          factIds: vcdFactIds,
        });
      }
    }
  }

  // 1a. Reviewed card: Liêm Trinh – Thất Sát Sửu/Mùi Đắc (II.8.2)
  if (
    clear &&
    !palace.voChinhDieu &&
    majors.length === 2 &&
    (palace.branchIndex === 1 || palace.branchIndex === 7) &&
    !majors.some((s) => Boolean(s.sihuaTransform))
  ) {
    const sat = majors.find((s) => s.name === 'Thất Sát');
    if (sat && DAC_LABELS.has(sat.brightness ?? '') && majorNames.has('Liêm Trinh')) {
      const pair = matchDirectPairReading(palace, 'Quan Lộc');
      if (pair && pair[1] === 'Liêm Trinh' && pair[2] === 'Thất Sát') {
        extraAllowedSourceIds.push('TB-II.3.13');
        pushRule({
          ruleId: `TB-II.8.2-liem-trinh-that-sat-${slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.8.2',
          sourceId: 'TB-II.8.2',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.2',
          palace: 'Quan Lộc',
          term: 'Liêm Trinh – Thất Sát',
          conditionVi: `Liêm Trinh và Thất Sát đồng cung tại ${palace.branchVi}, độ Đắc`,
          placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thất Sát']),
          flipConditionVi: buildFlipCondition(
            'chỉ áp dụng khi cả Liêm Trinh và Thất Sát cùng cư trực tiếp tại Sửu/Mùi (độ Đắc); đổi hướng nếu Thất Sát đơn thủ hoặc ở địa chi khác',
          ),
          meaningVi: pair[5],
          direction: 'friction',
          status: 'matched',
          factIds: factIdsFor(['Liêm Trinh', 'Thất Sát']),
        });
      }
    }
  }

  // 1b. Reviewed card: Thiên Tướng đơn thủ Đắc tại Sửu/Mùi hoặc Tỵ/Hợi (II.8.11)
  if (
    clear &&
    !palace.voChinhDieu &&
    majors.length === 1 &&
    majors[0]?.name === 'Thiên Tướng' &&
    DAC_BRANCH_INDICES.has(palace.branchIndex) &&
    DAC_LABELS.has(majors[0].brightness ?? '') &&
    !majors[0].sihuaTransform
  ) {
    const suuMui = palace.branchIndex === 1 || palace.branchIndex === 7;
    extraAllowedSourceIds.push('TB-II.3.11');
    pushRule({
      ruleId: `TB-II.8.11-thien-tuong-dac-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.8.11',
      sourceId: 'TB-II.8.11',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11; đối chiếu độ Đắc tại mục 3.11',
      palace: 'Quan Lộc',
      term: 'Thiên Tướng',
      conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Đắc`,
      placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
      flipConditionVi: buildFlipCondition(
        'Thiên Tướng đơn thủ tại Sửu/Mùi (Đắc) khác với Tỵ/Hợi (Đắc), đổi hẳn khi rơi sang Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
      ),
      meaningVi: suuMui
        ? 'Cách đọc này nhấn vào khả năng đảm nhiệm nhiều mặt công việc và đường tiến thân có thể bớt trở ngại. Nó không bảo đảm chức vụ hay thăng tiến.'
        : 'Cách đọc này đặt trọng tâm vào công việc cần tay nghề kỹ thuật hoặc mỹ thuật, không xem mức độ nổi bật là thước đo duy nhất. Đó không phải một lời chọn nghề thay bạn.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(['Thiên Tướng']),
    });
  }

  // 1c. Track B verified single major-star Quan Lộc rules (21 branches)
  const expanded = matchSingleMajorExpansionRule(palace, palaceFactId, factIdByStarName);
  if (expanded) {
    extraAllowedSourceIds.push(expanded.extraSourceId);
    pushRule(expanded.rule);
  }

  // 2. Glossary & Focus single major-star Quan Lộc rules
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const solo = majors[0]!;
    const br = formatBrightnessVi(solo.brightness);

    if (solo.name === 'Thiên Đồng' && ['Tỵ', 'Hợi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.8.3-thien-dong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.3',
        sourceId: 'TB-II.8.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.3',
        palace: 'Quan Lộc',
        term: 'Thiên Đồng',
        conditionVi: `Thiên Đồng đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thiên Đồng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Tỵ/Hợi; đổi hướng ở Mão hoặc khi có chính tinh khác đồng cung',
        ),
        practicalCueVi: `Với Thiên Đồng tại Quan Lộc ${palace.branchVi}, có thể cân nhắc các môi trường làm việc linh hoạt hoặc có yếu tố di chuyển thay vì đóng khung một vị trí cố định.`,
        meaningVi: 'Nguồn xét công việc có tính di chuyển. Đây là một góc nhìn, không ấn định nghề hay dự báo công việc của bạn.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Đồng']),
      });
    }

    if (solo.name === 'Thiên Lương' && ['Sửu', 'Mùi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.8.12-thien-luong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.12',
        sourceId: 'TB-II.8.12',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.12',
        palace: 'Quan Lộc',
        term: 'Thiên Lương',
        conditionVi: `Thiên Lương đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thiên Lương']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thiên Lương đơn thủ trực tiếp tại Sửu/Mùi; đổi hướng ở chi khác hoặc khi đồng cung Thái Dương, Thiên Cơ, Thiên Đồng',
        ),
        practicalCueVi: `Với Thiên Lương đơn thủ tại Quan Lộc ${palace.branchVi}, có thể lấy các lĩnh vực nặng về chuyên môn phục vụ, hướng dẫn hoặc trao đổi thực tế làm mốc đối chiếu với nền tảng học tập hiện có.`,
        meaningVi: 'Nguồn xếp vị trí này ở mức bình thường và gợi hướng chuyên về y dược, sư phạm hoặc buôn bán. Đây là hướng tham khảo, không phải dự báo nghề của bạn.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Thiên Lương']),
      });
    }

    if (
      solo.name === 'Thất Sát' &&
      MIEU_LABELS.has(solo.brightness ?? '') &&
      [0, 2, 6, 8].includes(palace.branchIndex) &&
      !solo.sihuaTransform
    ) {
      const danThan = palace.branchIndex === 2 || palace.branchIndex === 8;
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.8.13-that-sat-mieu-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.13',
        sourceId: 'TB-II.8.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 3.13 và 8.13',
        palace: 'Quan Lộc',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Miếu`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), và đổi hẳn khi rơi sang Thìn/Tuất (Hãm) hoặc đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát (Miếu) tại Quan Lộc ${palace.branchVi}, nên chia rõ mục tiêu thử thách thành từng chặng để giảm rủi ro dồn áp lực cùng lúc.`,
        meaningVi: danThan
          ? 'Nguồn đặt trọng tâm vào việc giải quyết công việc khó và vượt trở ngại. Đây không phải bảo đảm thành công.'
          : 'Nguồn cũng xét đường nghề nhưng nhắc đến những trở ngại đi kèm. Đây không phải dự báo chắc chắn.',
        direction: danThan ? 'steady' : 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Thìn', 'Tuất'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.8.13-that-sat-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.13',
        sourceId: 'TB-II.8.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13; đối chiếu độ Hãm tại mục 3.13',
        palace: 'Quan Lộc',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát tại Thìn/Tuất (Hãm) khác hẳn với Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát (Hãm) tại Quan Lộc ${palace.branchVi}, nên đặt ngưỡng kiểm soát rủi ro rõ ràng trước khi nhận vai trò áp lực cao hoặc đổi hướng đột ngột.`,
        meaningVi: 'Nguồn lưu ý công việc thiên về thực thi áp lực nhưng khó giữ bền lâu nếu thiếu điểm tựa, rủi ro dễ đi kèm thành quả. Đây không phải dự báo tai họa hay thất bại.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thiên Tướng' && ['Mão', 'Dậu'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.11');
      pushRule({
        ruleId: `TB-II.8.11-thien-tuong-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.11',
        sourceId: 'TB-II.8.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11; đối chiếu độ Hãm tại mục 3.11',
        palace: 'Quan Lộc',
        term: 'Thiên Tướng',
        conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác hẳn với Sửu/Mùi hoặc Tỵ/Hợi (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
        ),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Quan Lộc ${palace.branchVi}, nên đánh giá đường nghề theo độ bền từng chặng và tích lũy năng lực lõi thay vì kỳ vọng thăng tiến thẳng một mạch.`,
        meaningVi: 'Nguồn lưu ý vị trí khởi đầu thường khiêm tốn và nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp của bạn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thiên Tướng']),
      });
    }
  }

  // 3. Extra 2-star Quan Lộc combinations & direct pairs
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    if (majorNames.has('Thiên Tướng') && majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.8.11-liem-trinh-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.11',
        sourceId: 'TB-II.8.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11',
        palace: 'Quan Lộc',
        term: 'Liêm Trinh – Thiên Tướng',
        conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi cả Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; đổi hướng nếu tách đơn thủ hoặc có Tuần/Triệt/Kình/Kỵ',
        ),
        meaningVi: 'Nguồn nhấn vào khả năng đảm nhiệm đồng thời chuyên môn và tổ chức, dễ xây dựng uy tín trong công việc. Đây là hướng đối chiếu, không bảo đảm địa vị hay thu nhập.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Liêm Trinh', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thiên Tướng') && majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.8.11-vu-khuc-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.11',
        sourceId: 'TB-II.8.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11',
        palace: 'Quan Lộc',
        term: 'Vũ Khúc – Thiên Tướng',
        conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; đổi hướng nếu thiếu một sao hoặc gặp Tuần/Triệt/Kình/Kỵ',
        ),
        meaningVi: 'Nguồn nêu đường công việc tổ chức lẫn hướng kinh doanh thực tế đều có cơ sở thuận lợi. Đây là góc nhìn tham khảo, không bảo đảm kết quả tài chính.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thất Sát') && majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.8.13-vu-khuc-that-sat-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.13',
        sourceId: 'TB-II.8.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13',
        palace: 'Quan Lộc',
        term: 'Vũ Khúc – Thất Sát',
        conditionVi: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; đổi hướng nếu đơn thủ hoặc sang cặp Tử–Sát, Liêm–Sát',
        ),
        meaningVi: 'Nguồn nêu khả năng bứt phá trong việc nặng hoặc môi trường xa, nhưng vị trí công việc dễ lên xuống thất thường. Đây không phải dự báo chắc chắn về thăng trầm.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thất Sát']),
      });
    }

    const pair = matchDirectPairReading(palace, 'Quan Lộc');
    if (pair && !(pair[1] === 'Liêm Trinh' && pair[2] === 'Thất Sát')) {
      const [, first, second, , section, reading] = pair;
      const direction: IndependentDirection =
        section === '8.1'
          ? (second === 'Phá Quân' ? 'friction' : 'steady')
          : section === '8.6'
            ? (second === 'Cự Môn' ? 'undetermined' : 'steady')
            : ['8.4', '8.7'].includes(section)
              ? 'steady'
              : 'undetermined';
      pushRule({
        ruleId: `TB-II.${section}-${slugifyId(first)}-${slugifyId(second)}`,
        system: 'tuvi-nam-phai',
        section: `II.${section}`,
        sourceId: `TB-II.${section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}`,
        palace: 'Quan Lộc',
        term: `${first} – ${second}`,
        conditionVi: `${first} và ${second} đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, [first, second]),
        flipConditionVi: buildFlipCondition(
          `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`,
        ),
        meaningVi: `${reading} Đây là cách đọc theo tổ hợp tại cung Quan Lộc, không dự báo chắc chắn kết quả nghề nghiệp.`,
        direction,
        status: 'matched',
        factIds: factIdsFor([first, second]),
      });
    }
  }

  // 4. Auxiliary Quan Lộc rules
  if (clear) {
    if (hasMinor('Văn Xương') && hasMinor('Văn Khúc')) {
      pushRule({
        ruleId: 'TB-II.8.15-xuong-khuc',
        system: 'tuvi-nam-phai',
        section: 'II.8.15',
        sourceId: 'TB-II.8.15',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.15',
        palace: 'Quan Lộc',
        term: 'Văn Xương – Văn Khúc',
        conditionVi: `Văn Xương và Văn Khúc cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Văn Xương', 'Văn Khúc']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Quan Lộc; thiếu một trong hai sao sẽ không giữ nhánh này'),
        meaningVi: 'Nguồn nhấn mạnh năng lực văn chương trong đường nghề. Đây là một cách đọc, không bảo đảm kết quả công việc.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Văn Xương', 'Văn Khúc']),
      });
    }
    if (hasMinor('Lộc Tồn')) {
      pushRule({
        ruleId: 'TB-II.8.18-loc-ton',
        system: 'tuvi-nam-phai',
        section: 'II.8.18',
        sourceId: 'TB-II.8.18',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.18',
        palace: 'Quan Lộc',
        term: 'Lộc Tồn',
        conditionVi: `Lộc Tồn tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Lộc Tồn']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Quan Lộc; đổi hướng nếu bị Tuần, Triệt, Kình Dương hoặc Hóa Kỵ tác động'),
        meaningVi: 'Nguồn đề cập năng lực tổ chức trong đường nghề. Một yếu tố riêng không bảo đảm chức vụ hay tài chính.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Lộc Tồn']),
      });
    }
    if (hasMinor('Thiên Mã')) {
      pushRule({
        ruleId: 'TB-II.8.22-thien-ma',
        system: 'tuvi-nam-phai',
        section: 'II.8.22',
        sourceId: 'TB-II.8.22',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.22',
        palace: 'Quan Lộc',
        term: 'Thiên Mã',
        conditionVi: `Thiên Mã tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Quan Lộc; nếu ở cung khác (như Phu Thê hay Tài Bạch) thì chủ đề thay đổi'),
        meaningVi: 'Nguồn liên hệ đường nghề với công việc có tính di chuyển. Đây không phải một lựa chọn nghề nghiệp được định sẵn.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Mã']),
      });
    }
    if (hasMinor('Bạch Hổ') && hasMinor('Tấu Thư')) {
      pushRule({
        ruleId: 'TB-II.8.39-bach-ho-tau-thu',
        system: 'tuvi-nam-phai',
        section: 'II.8.39',
        sourceId: 'TB-II.8.39',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.39',
        palace: 'Quan Lộc',
        term: 'Bạch Hổ – Tấu Thư',
        conditionVi: `Bạch Hổ và Tấu Thư cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Bạch Hổ', 'Tấu Thư']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Bạch Hổ và Tấu Thư cùng cư trực tiếp tại Quan Lộc'),
        meaningVi: 'Nguồn nhấn vào khả năng văn chương và việc học ngoại ngữ. Đây là một cách đọc để đối chiếu, không bảo đảm năng lực.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Bạch Hổ', 'Tấu Thư']),
      });
    }
  }

  // 5. Hóa Kỵ at Quan Lộc (II.8.19, guarded by !tuanTrung && !trietLo)
  const residents = [...majors, ...minors];
  const kyStar = residents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  if (kyStar && !palace.tuanTrung && !palace.trietLo) {
    const isNhatNguyetSuuMui =
      ['Sửu', 'Mùi'].includes(palace.branchVi) &&
      majorNames.has('Thái Dương') &&
      majorNames.has('Thái Âm');
    const isLiemThamTyHoi =
      ['Tỵ', 'Hợi'].includes(palace.branchVi) &&
      majorNames.has('Liêm Trinh') &&
      majorNames.has('Tham Lang');
    extraAllowedSourceIds.push('TB-II.3.26');

    if (isNhatNguyetSuuMui) {
      pushRule({
        ruleId: `TB-II.8.19-nhat-nguyet-ky-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.19',
        sourceId: 'TB-II.8.19',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26',
        palace: 'Quan Lộc',
        term: 'Hóa Kỵ',
        conditionVi: `Hóa Kỵ tại ${palace.branchVi}, cùng cung Thái Dương và Thái Âm`,
        placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
        flipConditionVi:
          'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; ở chi khác hoặc thiếu một trong hai sao, mục 8.19 chuyển sang lưu ý phiền lòng và trắc trở; đồng thời nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên nhánh này.',
        meaningVi: 'Nguồn nêu một cách đọc thuận về đường nghề trong tổ hợp này. Đây chỉ là một điều kiện để tham khảo, không bảo đảm kết quả công việc.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Hóa Kỵ', 'Thái Dương', 'Thái Âm']),
      });
    } else if (!isLiemThamTyHoi) {
      const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
      const dacNote = isDac
        ? ` Tại chi ${palace.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn so với các chi khác).`
        : '';
      pushRule({
        ruleId: `TB-II.8.19-hoa-ky-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.19',
        sourceId: 'TB-II.8.19',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26',
        palace: 'Quan Lộc',
        term: 'Hóa Kỵ',
        conditionVi: `Hóa Kỵ cư trực tiếp tại ${palace.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
        placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
        flipConditionVi:
          'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đóng tại Sửu/Mùi cùng Thái Dương và Thái Âm đồng cung thì nguồn đổi hẳn sang cách đọc thuận (mục 8.19 và 3.26); nếu đóng tại Tỵ/Hợi cùng Liêm Trinh – Tham Lang thì nguồn xét tác dụng chế giảm (mục 3.26); ngoài ra, nếu cung gặp Tuần hoặc Triệt, Hóa Kỵ chỉ đến từ cung đối chiếu, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.',
        practicalCueVi: `Với Hóa Kỵ tại Quan Lộc ${palace.branchVi}, khi làm việc nhóm hoặc chốt trách nhiệm nên ghi rõ phạm vi và mốc bàn giao để hạn chế hiểu lầm lặp lại.`,
        meaningVi: `Nguồn lưu ý Hóa Kỵ tại Quan Lộc dễ đi cùng phiền lòng hoặc trắc trở trong đường nghề.${dacNote} Một yếu tố đơn lẻ không quyết định toàn bộ sự nghiệp.`,
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Hóa Kỵ']),
      });
    }
  }

  // 6. Expanded verified Quan Lộc rules (+21: 6 solo, 12 pairs, 8.5 Nhật-Nguyệt flip, 8.23, 8.32)
  const qlPf: PalaceFactsBundle = {
    facts: [],
    palaceFactId,
    factIdByStarName: new Map(factIdByStarName),
    ...(hoaKyFactId ? { hoaKyFactId } : {}),
  };
  const expQl = extractExpandedQuanLocRules(palace, palacesByBranch, qlPf, EXPANDED_TOPIC_HELPER_KIT);
  extraFacts.push(...expQl.extraFacts);
  extraAllowedSourceIds.push(...expQl.extraAllowedSourceIds);
  const seenQlSectionTerm = new Set(rules.map((r) => `${r.palace}|${r.section}|${r.term}`));
  const seenQlFactIds = new Set(extraFacts.map((f) => f.factId));
  for (const r of expQl.rules) {
    const k = `${r.palace}|${r.section}|${r.term}`;
    if (!seenQlSectionTerm.has(k)) {
      seenQlSectionTerm.add(k);
      pushRule(r);
    }
  }

  // 7. Wave 3 clean Quan Lộc & II.20 career rules (+11 sections)
  const wave3Ql = extractWave3QuanLocRules(
    {
      palacesByBranch,
      quanLoc: palace,
      quanLocPf: qlPf,
      menh: palacesByBranch.find((p) => p.isMenh || p.palaceName === 'Mệnh'),
      than: palacesByBranch.find((p) => p.isThan) ??
        (thanBranch !== undefined ? palacesByBranch.find((p) => p.branchIndex === thanBranch) : undefined),
    },
    EXPANDED_TOPIC_HELPER_KIT,
  );
  for (const f of wave3Ql.extraFacts) {
    if (!seenQlFactIds.has(f.factId)) {
      seenQlFactIds.add(f.factId);
      extraFacts.push(f);
    }
  }
  extraAllowedSourceIds.push(...wave3Ql.extraAllowedSourceIds);
  for (const r of wave3Ql.rules) {
    const k = `${r.palace}|${r.section}|${r.term}`;
    if (!seenQlSectionTerm.has(k)) {
      seenQlSectionTerm.add(k);
      pushRule(r);
    }
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

function aggregateTuViDirection(rules: readonly EvidenceMatchedRule[]): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  for (const r of rules) {
    if (r.system !== 'tuvi-nam-phai') continue;
    if (r.direction === 'steady' || r.direction === 'friction') {
      dirs.add(r.direction);
    }
  }
  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

export interface BaziTopicEval {
  readonly direction: IndependentDirection;
  readonly summaryVi: string;
  readonly anchorVi: string;
  readonly sourceId: string;
  readonly sourceVi: string;
  readonly flipVi: string;
  readonly ruleId?: string;
  readonly conditionVi?: string;
  readonly term?: string;
  readonly factIds: readonly string[];
  readonly pendingSourceAudit?: boolean;
}

export interface BaziTopicEvaluatorContext {
  readonly bazi: TopicBaziInput;
  readonly pillarFactIds: readonly string[];
  readonly interactionFactIds: readonly string[];
  readonly annual?: TopicAnnualInput | undefined;
}

export type BaziTopicEvaluator = (ctx: BaziTopicEvaluatorContext) => BaziTopicEval;

export interface TopicEvidenceCoreOptions {
  readonly baziEvaluatorOverrides?: Partial<Record<GroundedReadingTopic, BaziTopicEvaluator>> | undefined;
}

function evaluateBaziCareer(
  bazi: TopicBaziInput,
  pillarFactIds: readonly string[],
  interactionFactIds: readonly string[],
): BaziTopicEval {
  const [yr, mo, , hr] = bazi.pillars as readonly [
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
  ];
  const main = mo.hiddenStems?.[0];
  const baseSource = 'Tử Bình Chân Thuyên, mục Luận dụng thần, Luận dụng thần thành bại cứu ứng và Luận hình xung hội hợp giải pháp.';
  const baseFlip = 'Điều kiện đổi nhận định Bát Tự: nếu chi tháng chuyển sang gặp hình/xung không có hợp giải, hoặc can lộ xuất hiện thập thần khắc phá/cứu ứng, thì trạng thái thành–bại của cách cục sẽ đổi.';
  const monthFacts = pillarFactIds.filter((id) => id.includes(':month') || id.includes(':year') || id.includes(':hour'));

  if (!main?.stemVi || !main.tenGodVi) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự chưa đủ dữ kiện tàng can nguyệt lệnh tại trụ tháng ${mo.stemVi} ${mo.branchVi} để xác lập cách cục.`,
      anchorVi: `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
      sourceId: 'ZBZQ-DUNG-THAN',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: monthFacts,
    };
  }

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const god = main.tenGodVi;
  const baseAnchor = `trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god})`;

  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) {
    const hasHarmAndHop = mh.definiteHarm && mh.hasHop && Boolean(mh.hopLabels[0]);
    const detail = hasHarmAndHop
      ? `có cả yếu tố xung/hình (${mh.harmLabels[0]}) lẫn hội hợp (${mh.hopLabels[0]}) cùng chạm chi tháng ${mo.branchVi}`
      : mh.definiteHarm && mh.harmLabels[0]
        ? `có đồng thời xung/hình (${mh.harmLabels[0]}) và bán hình phức tạp cùng chạm chi tháng ${mo.branchVi}`
        : `có yếu tố bán hình hoặc tương tác phức tạp chạm chi tháng ${mo.branchVi}`;
    const anchorSuffix = hasHarmAndHop
      ? `${mh.harmLabels[0]} xen ${mh.hopLabels[0]}`
      : mh.definiteHarm && mh.harmLabels[0]
        ? `${mh.harmLabels[0]} kèm bán hình`
        : 'bán hình chạm chi tháng';
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự (trụ tháng ${mo.stemVi} ${mo.branchVi}, bản khí ${main.stemVi} · ${god}) ${detail}. Theo phép giải xung/hình trong Tử Bình Chân Thuyên, cần xét sâu thứ tự vị trí và sức cứu giải; dữ kiện hiện tại chưa đủ chốt một hướng nghề độc lập.`,
      anchorVi: `${baseAnchor}, ${anchorSuffix}`,
      sourceId: 'ZBZQ-DUNG-THAN',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: monthFacts,
    };
  }

  if (god === 'Tỷ Kiên' || god === 'Kiếp Tài') {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự rơi vào nhóm nguyệt lệnh ${god} (${mo.branchVi}, bản khí ${main.stemVi}); theo Tử Bình Chân Thuyên (mục Luận dụng thần), cần tìm dụng thần phối ngoài nguyệt lệnh nên chưa chốt một hướng nghề đơn tuyến.`,
      anchorVi: baseAnchor,
      sourceId: 'ZBZQ-DUNG-THAN',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: monthFacts,
    };
  }

  const mainExposed = exposed.some((p) => p.stemVi === main.stemVi);
  const secondaryExposed = mo.hiddenStems.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secondaryExposed) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có tàng can phụ của chi tháng ${mo.branchVi} thấu can trong khi bản khí ${main.stemVi} (${god}) không thấu — thuộc diện dụng thần biến hóa, chưa đủ tiền đề đơn giản để chốt một chiều nghề.`,
      anchorVi: `${baseAnchor}, tàng can phụ thấu can`,
      sourceId: 'ZBZQ-DUNG-THAN',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: monthFacts,
    };
  }

  if (mh.definiteHarm && !mh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${mo.branchVi} (${main.stemVi} · ${god}) làm gốc cách cục, nhưng gặp ${mh.harmLabels[0]} mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, hình/xung trực tiếp vào nguyệt lệnh là yếu tố phá cách gây trắc trở và biến động nhịp công việc.`,
      anchorVi: `${baseAnchor} gặp ${mh.harmLabels[0]}`,
      sourceId: 'ZBZQ-DUNG-THAN',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-NGHE-NGUYET-LENH-HINH-XUNG',
      term: 'Nguyệt lệnh gặp hình xung vô giải',
      conditionVi: `${baseAnchor} gặp ${mh.harmLabels[0]} không có hội hợp giải trừ`,
      factIds: [...monthFacts, ...interactionFactIds].slice(0, 6),
    };
  }

  if (god === 'Chính Quan') {
    const quanStems = exposed.filter((p) => p.tenGodStemVi === 'Chính Quan').map((p) => p.stemVi);
    const quanBound = quanStems.some((s) => exposed.some((p) => STEM_HOP.has(`${s}-${p.stemVi}`)));
    if (hasGod('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) gặp Thương Quan lộ can mà thiếu Ấn cứu ứng; theo Luận dụng thần thành bại cứu ứng, đây là thế dễ va chạm trật tự và tạo trắc trở trong đường nghề.`,
        anchorVi: `${baseAnchor} gặp Thương Quan lộ can thiếu Ấn`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-CHINH-QUAN-PHA-CACH',
        term: 'Chính Quan gặp Thương Quan thiếu Ấn',
        conditionVi: `${baseAnchor} gặp Thương Quan lộ can thiếu Ấn cứu ứng`,
        factIds: monthFacts,
      };
    }
    if (!quanBound && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) {
      const support = exposed
        .filter((p) => ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(p.tenGodStemVi))
        .map((p) => `${p.tenGodStemVi} (${p.stemVi})`)
        .join(', ');
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) có ${support} trợ hộ trên thiên can, không hỗn Thất Sát, không gặp Thương Quan phá và không bị hình/xung chi tháng — đủ điều kiện thành cách thiên về trật tự, vai trò rõ ràng và ổn định.`,
        anchorVi: `${baseAnchor} có ${support} trợ hộ`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-CHINH-QUAN-THANH-CACH',
        term: 'Chính Quan thành cách có Tài/Ấn trợ hộ',
        conditionVi: `${baseAnchor} có ${support} trợ hộ, không hình/xung chi tháng`,
        factIds: monthFacts,
      };
    }
  }

  if (god === 'Chính Ấn' || god === 'Thiên Ấn') {
    if (bazi.strengthClass === 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Tỷ Kiên', 'Kiếp Tài')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) trong thế Thân Nhược lại gặp Tài tinh lộ can mà thiếu Tỷ/Kiếp cứu ứng (Ấn khinh phùng Tài); theo Tử Bình Chân Thuyên, nền nâng đỡ dễ bị phân tán và tạo trắc trở nhịp công việc.`,
        anchorVi: `${baseAnchor} thế Thân Nhược gặp Tài lộ thiếu Tỷ/Kiếp`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-AN-KHINH-PHUNG-TAI',
        term: 'Ấn khinh phùng Tài thiếu Tỷ/Kiếp',
        conditionVi: `${baseAnchor} thế Thân Nhược gặp Tài lộ thiếu Tỷ/Kiếp cứu ứng`,
        factIds: [...monthFacts, 'bazi:strength'],
      };
    }
    if (hasGod('Chính Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) gặp Chính Quan lộ can (Quan–Ấn tương sinh), không bị Tài lộ khắc Ấn, không hỗn Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề có nền tảng và trật tự rõ.`,
        anchorVi: `${baseAnchor} phối Chính Quan lộ can`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-QUAN-AN-TUONG-SINH',
        term: 'Quan–Ấn tương sinh thành cách',
        conditionVi: `${baseAnchor} gặp Chính Quan lộ can, không Tài lộ hay hình/xung chi tháng`,
        factIds: monthFacts,
      };
    }
  }

  if (god === 'Chính Tài' || god === 'Thiên Tài') {
    if (hasGod('Thất Sát') && !hasGod('Thực Thần')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) lộ Thất Sát không có Thực Thần chế phục (Tài thấu Thất Sát); theo Tử Bình Chân Thuyên, cách cục bị phá và công việc dễ chịu áp lực lớn.`,
        anchorVi: `${baseAnchor} lộ Thất Sát thiếu Thực Thần chế`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-TAI-THAU-THAT-SAT',
        term: 'Tài thấu Thất Sát thiếu Thực Thần chế',
        conditionVi: `${baseAnchor} lộ Thất Sát thiếu Thực Thần chế phục`,
        factIds: monthFacts,
      };
    }
    if (
      bazi.strengthClass !== 'THAN_NHUOC' &&
      !hasGod('Thất Sát') &&
      ((hasGod('Chính Quan') && !hasGod('Thương Quan')) || (hasGod('Thực Thần') && !hasGod('Kiếp Tài')))
    ) {
      const mode = hasGod('Chính Quan') ? 'Tài vượng sinh Quan' : 'Tài phùng Thực sinh';
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) đủ thế ${mode}, không bị Thất Sát phá cách hay hình/xung chi tháng — nghiêng về hướng công việc thực tế, có chỗ dựa ổn định.`,
        anchorVi: `${baseAnchor} đủ thế ${mode}`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-TAI-THANH-CACH',
        term: `Nguyệt lệnh Tài đủ thế ${mode}`,
        conditionVi: `${baseAnchor} đủ thế ${mode}, không hình/xung chi tháng`,
        factIds: monthFacts,
      };
    }
  }

  if (god === 'Thực Thần') {
    if (hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) gặp Thiên Ấn lộ can thiếu Tài chế hóa (Thực Thần phùng Kiêu) — nguồn xếp vào thế dễ gặp trở ngại và đứt nhịp công việc.`,
        anchorVi: `${baseAnchor} gặp Thiên Ấn lộ can thiếu Tài`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-THUC-THAN-PHUNG-KIEU',
        term: 'Thực Thần phùng Kiêu thiếu Tài',
        conditionVi: `${baseAnchor} gặp Thiên Ấn lộ can thiếu Tài chế hóa`,
        factIds: monthFacts,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thiên Ấn', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) phối Tài lộ can (Thực Thần sinh Tài), không gặp Kiêu hay Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề bền nhịp dựa trên năng lực chuyên môn.`,
        anchorVi: `${baseAnchor} phối Tài lộ can`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-THUC-THAN-SINH-TAI',
        term: 'Thực Thần sinh Tài thành cách',
        conditionVi: `${baseAnchor} phối Tài lộ can, không gặp Kiêu hay hình/xung chi tháng`,
        factIds: monthFacts,
      };
    }
  }

  if (god === 'Thất Sát') {
    if (hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thực Thần', 'Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Tài tinh lộ can mà không có Thực Thần hay Ấn chế hóa (Thất Sát phùng Tài vô chế) — nghiêng về áp lực và biến động cao trong công việc.`,
        anchorVi: `${baseAnchor} gặp Tài lộ vô chế`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-THAT-SAT-VO-CHE',
        term: 'Thất Sát phùng Tài vô chế',
        conditionVi: `${baseAnchor} gặp Tài lộ can thiếu Thực Thần hay Ấn chế hóa`,
        factIds: monthFacts,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Thực Thần') && !hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Thực Thần chế phục trong thế thân đủ sức, không bị Tài hay Ấn làm loạn cục — nghiêng về năng lực kiểm soát việc khó có kỷ luật.`,
        anchorVi: `${baseAnchor} có Thực Thần chế phục`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: baseSource,
        flipVi: baseFlip,
        ruleId: 'ZBZQ-NGHE-THAT-SAT-CO-CHE',
        term: 'Thất Sát có Thực Thần chế phục',
        conditionVi: `${baseAnchor} gặp Thực Thần chế phục trong thế thân đủ sức`,
        factIds: monthFacts,
      };
    }
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có trụ tháng ${mo.stemVi} ${mo.branchVi} (bản khí ${main.stemVi} · ${god}), nhưng tổ hợp bốn trụ hiện chưa rơi vào nhánh thành cách hay bại cách dứt khoát trong Tử Bình Chân Thuyên.`,
    anchorVi: baseAnchor,
    sourceId: 'ZBZQ-DUNG-THAN',
    sourceVi: baseSource,
    flipVi: baseFlip,
    factIds: monthFacts,
  };
}

function evaluateBaziPhuThe(
  bazi: TopicBaziInput,
  pillarFactIds: readonly string[],
  interactionFactIds: readonly string[],
): BaziTopicEval {
  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
  ];
  const dh = analyzeBranchHits(bazi.pillars, 2);
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const baseSource = 'Tử Bình Chân Thuyên, mục Luận thê tử (xét cung phối ngẫu ở chi ngày phối với nguyệt lệnh và hình/xung) và mục Luận hình xung hội hợp giải pháp.';
  const baseFlip = 'Điều kiện đổi nhận định Bát Tự: nếu chi ngày có hội hợp giải xung/hình, hoặc tương quan giữa chi ngày và dụng thần nguyệt lệnh thay đổi theo giờ sinh, thì hướng nhận định này sẽ đổi.';
  const dayMonthFacts = pillarFactIds.filter((id) => id.includes(':month') || id.includes(':day') || id.includes(':hour'));

  if (dh.definiteHarm && !dh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự ghi nhận ${dh.harmLabels[0]} tác động trực tiếp vào cung phối ngẫu (chi ngày ${dy.branchVi}) mà không có lục hợp/tam hợp giải trừ; theo Luận thê tử, tọa hạ hình xung là tín hiệu dễ nảy sinh va chạm hoặc trắc trở trong đời sống chung (không dự báo chia ly).`,
      anchorVi: `chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]}`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-TOA-HA-HINH-XUNG',
      term: 'Chi ngày tọa hạ hình xung',
      conditionVi: `Chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]} không có hội hợp giải trừ`,
      factIds: [...dayMonthFacts, ...interactionFactIds].slice(0, 6),
    };
  }

  if ((dh.definiteHarm && dh.hasHop) || dh.partialTamHinh || dh.hasHaiOrPha || mh.definiteHarm || mh.partialTamHinh) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} kèm tương tác phức hợp (hội hợp xen xung/hình hoặc hại/phá); theo Tử Bình Chân Thuyên, chưa đủ cơ sở chốt một chiều thuận hay nghịch cho cung phối ngẫu.`,
      anchorVi: `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} có tương tác phức hợp`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
    };
  }

  const moMain = mo.hiddenStems?.[0];
  const dyMain = dy.hiddenStems?.[0];
  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const moGod = moMain?.tenGodVi;
  const dyGod = dyMain?.tenGodVi;

  if (!moGod || !dyGod) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự thiếu dữ kiện tàng can chính tại chi tháng ${mo.branchVi} hoặc chi ngày ${dy.branchVi} để xét tương quan cung phối ngẫu với nguyệt lệnh.`,
      anchorVi: `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi}`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
    };
  }

  const pairAnchor = `chi ngày ${dy.branchVi} (${dyGod}) phối nguyệt lệnh ${mo.branchVi} (${moGod})`;
  const mainExposed = exposed.some((p) => p.stemVi === moMain.stemVi);
  const secExposed = mo.hiddenStems.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secExposed) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} biến hóa qua tàng can phụ thấu can nên chưa đủ tiền đề trực tiếp để đối chiếu chi ngày ${dy.branchVi} (${dyGod}) theo một cách cố định.`,
      anchorVi: `${pairAnchor}, nguyệt lệnh biến hóa`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && ['Thực Thần', 'Thương Quan', 'Chính Quan'].includes(dyGod) && !hasGod('Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ sinh/bảo hộ dụng thần và không bị hình/xung/phá/hại; theo Luận thê tử, đây là thế tương trợ thuận nhịp (không gán tốt/xấu cố định cho từng thập thần).`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu trợ dụng thần nguyệt lệnh',
      conditionVi: `${pairAnchor}, không bị hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Chính Quan' && ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(dyGod) && !hasGod('Thương Quan', 'Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ hộ Chính Quan, không hình/xung/phá/hại và không Thương Quan lộ phá — nghiêng về thế tương trợ ổn định.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu trợ hộ Chính Quan nguyệt lệnh',
      conditionVi: `${pairAnchor}, không hình/xung/phá/hại và không Thương Quan lộ phá`,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && dyGod === 'Chính Quan' && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Chính Quan tương sinh Ấn, không bị Tài lộ phá Ấn và không bị hình/xung/phá/hại — theo Luận thê tử, đây là thế cung phối ngẫu trợ lực cho toàn cục.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu Quan–Ấn tương sinh',
      conditionVi: `${pairAnchor}, không Tài lộ phá Ấn và không hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Thất Sát' && ['Thực Thần', 'Thương Quan'].includes(dyGod) && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Thất Sát (${mo.branchVi}), chi ngày ${dy.branchVi} mang bản khí ${dyGod} có vai trò chế phục Sát và không bị hình/xung/phá/hại; theo Luận thê tử, trường hợp này cung phối ngẫu đứng vai trò hỗ trợ tích cực.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu chế phục Thất Sát nguyệt lệnh',
      conditionVi: `${pairAnchor}, không Tài lộ và không hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && ['Chính Tài', 'Thiên Tài'].includes(dyGod)) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} tương khắc dụng thần Ấn; theo Luận thê tử, thế khắc dụng thần ở chi ngày dễ tạo lệch nhịp cần dung hòa.`,
      anchorVi: `${pairAnchor} (khắc dụng thần Ấn)`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      term: 'Chi ngày khắc dụng thần Ấn nguyệt lệnh',
      conditionVi: `${pairAnchor} tương khắc dụng thần Ấn`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Chính Quan' && dyGod === 'Thương Quan') {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Thương Quan tương khắc Chính Quan; theo Luận thê tử, đây là điểm dễ sinh bất đồng khi chung sống.`,
      anchorVi: `${pairAnchor} (Thương Quan khắc Chính Quan)`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      term: 'Chi ngày Thương Quan khắc Chính Quan',
      conditionVi: `${pairAnchor} tương khắc Chính Quan`,
      factIds: dayMonthFacts,
    };
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} (${moGod}) và chi ngày ${dy.branchVi} (${dyGod}) không hình/xung trực tiếp, nhưng không rơi vào cặp tương trợ hay tương khắc dứt khoát nêu tại mục Luận thê tử; chưa đủ căn cứ chốt hướng riêng về quan hệ.`,
    anchorVi: pairAnchor,
    sourceId: 'ZBZQ-LUAN-THE-TU',
    sourceVi: baseSource,
    flipVi: baseFlip,
    factIds: dayMonthFacts,
  };
}

const DEFAULT_BAZI_TOPIC_EVALUATORS: Readonly<Record<GroundedReadingTopic, BaziTopicEvaluator>> = {
  'nghe-nghiep': (ctx) => evaluateBaziCareer(ctx.bazi, ctx.pillarFactIds, ctx.interactionFactIds),
  'phu-the': (ctx) => evaluateBaziPhuThe(ctx.bazi, ctx.pillarFactIds, ctx.interactionFactIds),
  'ban-than': (ctx) => evaluateBaziSelf(ctx.bazi, ctx.pillarFactIds, ctx.interactionFactIds),
  'tai-dien': (ctx) => evaluateBaziWealth(ctx.bazi, ctx.pillarFactIds, ctx.interactionFactIds),
  'theo-nam': (ctx) =>
    evaluateBaziAnnual(ctx.bazi, ctx.annual?.targetYear, ctx.pillarFactIds, ctx.interactionFactIds),
};

interface TopicCrossCheckCopy {
  readonly questionVi: string;
  readonly tuviScopeVi: string;
  readonly baziScopeVi: string;
  readonly steadySharedVi: string;
  readonly frictionSharedVi: string;
  readonly tuviSteadyBaziFrictionVi: string;
  readonly tuviFrictionBaziSteadyVi: string;
}

const TOPIC_CROSSCHECK_COPY: Readonly<Record<GroundedReadingTopic, TopicCrossCheckCopy>> = {
  'nghe-nghiep': {
    questionVi: 'câu hỏi nghề này',
    tuviScopeVi: 'cung Quan Lộc',
    baziScopeVi: 'nguyệt lệnh – bốn trụ',
    steadySharedVi: 'đường nghề có nền tổ chức và điểm tựa rõ ràng',
    frictionSharedVi: 'yếu tố trắc trở, biến động hoặc áp lực cần kiểm soát trong đường nghề',
    tuviSteadyBaziFrictionVi:
      'Tử Vi tại cung Quan Lộc nghiêng về nền tổ chức/chuyên môn ổn định, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận yếu tố phá cách hoặc hình/xung ở nguyệt lệnh cần dè chừng nhịp biến động',
    tuviFrictionBaziSteadyVi:
      'Tử Vi tại cung Quan Lộc lưu ý nhịp lên xuống hoặc trắc trở, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy cách cục nguyệt lệnh thành cách có trật tự và chỗ dựa',
  },
  'phu-the': {
    questionVi: 'câu hỏi tình cảm này',
    tuviScopeVi: 'cung Phu Thê',
    baziScopeVi: 'cung phối ngẫu – nguyệt lệnh',
    steadySharedVi: 'hướng thuận nhịp và có điểm tương trợ',
    frictionSharedVi: 'điểm dễ phát sinh va chạm, cần chú ý cách dung hòa',
    tuviSteadyBaziFrictionVi:
      'Tử Vi tại cung Phu Thê nghiêng về khả năng tìm tiếng nói chung, trong khi Bát Tự lại ghi nhận tương tác hình/xung hoặc khắc dụng thần ở chi ngày cần chú ý dung hòa',
    tuviFrictionBaziSteadyVi:
      'Tử Vi tại cung Phu Thê lưu ý dễ nảy sinh bất đồng, trong khi Bát Tự lại ghi nhận cung phối ngẫu ở chi ngày yên ổn và trợ lực cho dụng thần nguyệt lệnh',
  },
  'ban-than': {
    questionVi: 'chủ đề Bản thân này',
    tuviScopeVi: 'cung Mệnh – Phúc Đức',
    baziScopeVi: 'Nhật chủ – nguyệt lệnh',
    steadySharedVi: 'nền khí chất và điểm tựa tinh thần tương đối ổn định',
    frictionSharedVi: 'áp lực tự xoay xở hoặc điểm cần chủ động giữ kỷ luật tinh thần',
    tuviSteadyBaziFrictionVi:
      'Tử Vi tại cung Mệnh – Phúc Đức nghiêng về nền tảng ổn định, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận yếu tố mất cân bằng hoặc áp lực cần điều tiết',
    tuviFrictionBaziSteadyVi:
      'Tử Vi tại cung Mệnh – Phúc Đức lưu ý áp lực hoặc lo toan, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy thế Nhật chủ và dụng thần tương đối vững vàng',
  },
  'tai-dien': {
    questionVi: 'chủ đề Tài–Điền này',
    tuviScopeVi: 'cung Tài Bạch – Điền Trạch',
    baziScopeVi: 'Tài tinh – nguyệt lệnh',
    steadySharedVi: 'nền tích lũy tài chính hoặc giữ gìn nhà đất tương đối bền vững',
    frictionSharedVi: 'áp lực dòng tiền, hao tán hoặc biến động cần kỷ luật giữ quỹ dự phòng',
    tuviSteadyBaziFrictionVi:
      'Tử Vi tại cung Tài Bạch – Điền Trạch nghiêng về nền tích lũy ổn định, trong khi Bát Tự theo Tử Bình Chân Thuyên lại lưu ý yếu tố hao tán hoặc thiếu lực gánh Tài cần dè chừng',
    tuviFrictionBaziSteadyVi:
      'Tử Vi tại cung Tài Bạch – Điền Trạch lưu ý hao tán hoặc biến động, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận thế Tài tinh và dụng thần có điểm tựa rõ',
  },
  'theo-nam': {
    questionVi: 'chủ đề Theo năm này',
    tuviScopeVi: 'cung nhập Đại hạn – Tiểu hạn',
    baziScopeVi: 'lưu niên – đại vận Bát Tự',
    steadySharedVi: 'nhịp vận trong năm tương đối thuận để triển khai việc trọng tâm',
    frictionSharedVi: 'nhịp biến động hoặc lực cản trong năm cần thu gọn rủi ro',
    tuviSteadyBaziFrictionVi:
      'Tử Vi tại cung nhập hạn nghiêng về nhịp thuận, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận xung/khắc vận năm cần giữ biên độ an toàn',
    tuviFrictionBaziSteadyVi:
      'Tử Vi tại cung nhập hạn lưu ý nhịp biến động, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy lưu niên có yếu tố trợ dụng thần',
  },
};

function synthesizeTopicCrossCheck(
  topic: GroundedReadingTopic,
  tuviDirection: IndependentDirection,
  baziEval: BaziTopicEval,
  tuviAnchor: string,
): EvidenceCrossCheck {
  const copy = TOPIC_CROSSCHECK_COPY[topic];

  if (tuviDirection === 'undetermined' || baziEval.direction === 'undetermined') {
    const why = tuviDirection === 'undetermined' && baziEval.direction === 'undetermined'
      ? 'Cả Tử Vi lẫn Bát Tự hiện chưa hội đủ điều kiện đơn chiều trên cùng câu hỏi này.'
      : tuviDirection === 'undetermined'
        ? 'Phần Tử Vi hiện chỉ nêu yếu tố định hướng/nhịp độ hoặc có tín hiệu đan xen, chưa đủ để chốt cùng hướng hay khác hướng với Bát Tự.'
        : baziEval.pendingSourceAudit
          ? `Phần Bát Tự cho ${copy.questionVi} đang giữ trạng thái thiếu căn cứ cho tới khi hoàn tất đối chiếu nguyên văn Tử Bình Chân Thuyên, nên không tự suy ra cùng hướng hay khác hướng với Tử Vi.`
          : 'Phần Bát Tự hiện chưa đủ điều kiện thành cách hay phá cách dứt khoát theo Tử Bình Chân Thuyên để đối chiếu cùng hướng hay khác hướng với Tử Vi.';
    const practicalShiftVi =
      topic === 'nghe-nghiep'
        ? `Tác động tới gợi ý thực hành: Bát Tự (${baziEval.anchorVi}) và Tử Vi (${tuviAnchor}) chưa hội đủ điều kiện đối chiếu đơn chiều trên câu hỏi nghề này, nên giữ nguyên gợi ý theo đúng điều kiện của phần Tử Vi đã nêu và đọc riêng dữ kiện Bát Tự mà không tự cộng dồn hay triệt tiêu.`
        : topic === 'phu-the'
          ? `Tác động tới gợi ý thực hành: Bát Tự (${baziEval.anchorVi}) và Tử Vi (${tuviAnchor}) chưa đủ căn cứ chốt cùng hướng hay khác hướng trên câu hỏi tình cảm này, nên giữ nguyên phạm vi gợi ý theo điều kiện cụ thể của Tử Vi và đọc tách biệt dữ kiện Bát Tự, không tự suy ra đồng thuận.`
          : `Tác động tới gợi ý thực hành: Bát Tự (${baziEval.anchorVi}) và Tử Vi (${tuviAnchor}) chưa đủ căn cứ đối chiếu hai chiều trên ${copy.questionVi}, nên giữ nguyên phạm vi tham khảo theo đúng điều kiện của Tử Vi và đọc tách biệt dữ kiện Bát Tự, không tự cộng dồn hay gán đồng thuận.`;
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: 'Thiếu căn cứ để đối chiếu hai hệ',
      tuviDirection,
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi: `${why} Giữ riêng từng dữ kiện, không tự gán đồng thuận.`,
      practicalShiftVi,
      baziSourceId: baziEval.sourceId,
      baziSourceVi: baziEval.sourceVi,
      flipConditionVi: baziEval.flipVi,
    };
  }

  if (tuviDirection === baziEval.direction) {
    const shared =
      tuviDirection === 'steady'
        ? `cả Tử Vi (${copy.tuviScopeVi}) lẫn Bát Tự (${copy.baziScopeVi}) đều độc lập nghiêng về ${copy.steadySharedVi}`
        : `cả Tử Vi (${copy.tuviScopeVi}) lẫn Bát Tự (${copy.baziScopeVi}) đều độc lập lưu ý ${copy.frictionSharedVi}`;
    const practicalShiftVi =
      topic === 'nghe-nghiep'
        ? tuviDirection === 'steady'
          ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập cùng hướng ổn định, phần gợi ý ưu tiên giữ kỷ luật chuyên môn và tích lũy theo cấu trúc dài hạn thay vì tách nhỏ mục tiêu quá sớm; vẫn xem đây là sự đồng quy giữa hai khung tham chiếu, không bảo đảm kết quả.`
          : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập lưu ý tín hiệu trắc trở, phần gợi ý đặt nặng kiểm soát biên độ rủi ro, chia nhỏ cam kết nghề nghiệp và chừa phương án dự phòng trước bước ngoặt thay vì tăng tốc đơn tuyến.`
        : topic === 'phu-the'
          ? tuviDirection === 'steady'
            ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập cùng hướng tương trợ, phần gợi ý tập trung duy trì nhịp trao đổi minh bạch và nuôi dưỡng điểm chung bền vững thay vì dè chừng thái quá; vẫn giữ ranh giới tham khảo, không bảo đảm kết cục quan hệ.`
            : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập lưu ý nguy cơ va chạm, phần gợi ý ưu tiên làm chậm nhịp cam kết lớn và thống nhất nguyên tắc xử lý bất đồng từ sớm trước khi gộp quyết định sống chung.`
          : tuviDirection === 'steady'
            ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập cùng hướng ổn định trên ${copy.questionVi}, có thể giữ nhịp tích lũy nhất quán theo đúng điều kiện đã nêu; vẫn xem đây là sự tương đồng giữa hai khung tham chiếu, không bảo đảm kết quả.`
            : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập lưu ý áp lực hoặc biến động trên ${copy.questionVi}, ưu tiên giữ biên độ dự phòng và kiểm soát rủi ro trước các quyết định khó đảo ngược.`;
    return {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng giữa Tử Vi và Bát Tự',
      tuviDirection,
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi: `Đối chiếu độc lập trên cùng câu hỏi cho thấy ${shared}. Đây là sự tương đồng giữa hai khung tham chiếu cổ điển, không phải dự báo chắc chắn hay nhãn tốt/xấu cố định.`,
      practicalShiftVi,
      baziSourceId: baziEval.sourceId,
      baziSourceVi: baziEval.sourceVi,
      flipConditionVi: baziEval.flipVi,
    };
  }

  const diff = tuviDirection === 'steady' ? copy.tuviSteadyBaziFrictionVi : copy.tuviFrictionBaziSteadyVi;
  const practicalShiftVi =
    topic === 'nghe-nghiep'
      ? tuviDirection === 'steady'
        ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về nền tổ chức ổn định nhưng Bát Tự (${baziEval.anchorVi}) ghi nhận điểm phá cách hoặc hình/xung ở nguyệt lệnh, nên phần gợi ý hạ nhịp các cam kết nghề khó đảo ngược và kiểm chứng độ bền thực tế trước khi mở rộng quy mô thay vì dựa trọn vào chiều thuận của Tử Vi.`
        : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý nhịp lên xuống nhưng Bát Tự (${baziEval.anchorVi}) lại cho thấy nguyệt lệnh thành cách có trật tự, nên phần gợi ý không thu hẹp hoàn toàn cơ hội mà thử nghiệm theo từng chặng ngắn có mốc rà soát rõ để dung hòa hai tín hiệu trái chiều.`
      : topic === 'phu-the'
        ? tuviDirection === 'steady'
          ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về khả năng tìm tiếng nói chung nhưng Bát Tự (${baziEval.anchorVi}) ghi nhận hình/xung hoặc lệch nhịp tại cung phối ngẫu, nên phần gợi ý không mặc định mọi khâu sinh hoạt đều êm xuôi mà trì hoãn cam kết khó đảo ngược cho tới khi hai bên kiểm chứng cách giải quyết mâu thuẫn thực tế.`
          : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý dễ bất đồng nhưng Bát Tự (${baziEval.anchorVi}) lại cho thấy cung phối ngẫu yên ổn và trợ dụng thần, nên phần gợi ý tránh kết luận bi quan một chiều mà tách rõ điểm dễ cọ xát để đối thoại có ranh giới thay vì đóng lại khả năng đồng hành.`
        : tuviDirection === 'steady'
          ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về nền ổn định nhưng Bát Tự (${baziEval.anchorVi}) lại nêu điểm cần dè chừng trên ${copy.questionVi}, nên kiểm chứng điều kiện thực tế trước khi cam kết lớn thay vì chỉ dựa vào một hệ.`
          : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý áp lực hoặc biến động nhưng Bát Tự (${baziEval.anchorVi}) lại có điểm tựa trên ${copy.questionVi}, không cần kết luận bi quan một chiều mà giữ ranh giới kiểm soát theo từng bước ngắn.`;

  return {
    verdict: 'khac_huong',
    verdictLabelVi: 'Khác hướng giữa Tử Vi và Bát Tự',
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    comparisonSummaryVi: `Hai hệ cho hai góc nhìn khác nhau trên cùng câu hỏi: ${diff}. Không gộp thành một điểm trung bình; nên đọc song song cả hai điều kiện nguồn.`,
    practicalShiftVi,
    baziSourceId: baziEval.sourceId,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}

function describeTuViAnchor(palace: TopicPalaceInput, rules: readonly EvidenceMatchedRule[]): string {
  const starNames = palace.majorStars.length > 0
    ? palace.majorStars.map((s) => s.name).join(' – ')
    : [...new Set(rules.filter((r) => r.system === 'tuvi-nam-phai').map((r) => r.term))].join(', ');
  return starNames
    ? `cung ${palace.palaceName} tại chi ${palace.branchVi} (${starNames})`
    : `cung ${palace.palaceName} tại chi ${palace.branchVi}`;
}

interface TopicMetaConfig {
  readonly palaceName: GroundedPalaceScopeName;
  readonly topicLabelVi: string;
  readonly abstentionTopicLabel: string;
  readonly baziTargetIdx?: 1 | 2;
  readonly baziPalaceLabel: string;
  readonly baziTermDefault: string;
  readonly baziAbstainRuleId: string;
}

const TOPIC_META: Readonly<Record<GroundedReadingTopic, TopicMetaConfig>> = {
  'ban-than': {
    palaceName: 'Mệnh – Phúc Đức',
    topicLabelVi: 'Bản thân (Mệnh – Thân – Phúc Đức)',
    abstentionTopicLabel: 'Mệnh, Thân hoặc Phúc Đức',
    baziTargetIdx: 1,
    baziPalaceLabel: 'Bát Tự · Nhật Chủ & Nguyệt Lệnh',
    baziTermDefault: 'Nhật chủ – nguyệt lệnh Bát Tự',
    baziAbstainRuleId: 'ABSTAIN-ZBZQ-BAN-THAN-UNDETERMINED',
  },
  'nghe-nghiep': {
    palaceName: 'Quan Lộc',
    topicLabelVi: 'Nghề nghiệp (Quan Lộc)',
    abstentionTopicLabel: 'chủ đề nghề',
    baziTargetIdx: 1,
    baziPalaceLabel: 'Bát Tự · Nguyệt Lệnh',
    baziTermDefault: 'Cách cục nguyệt lệnh Bát Tự',
    baziAbstainRuleId: 'ABSTAIN-ZBZQ-NGHE-UNDETERMINED',
  },
  'tai-dien': {
    palaceName: 'Tài Bạch – Điền Trạch',
    topicLabelVi: 'Tài–Điền (Tài Bạch – Điền Trạch)',
    abstentionTopicLabel: 'Tài Bạch hoặc Điền Trạch',
    baziTargetIdx: 1,
    baziPalaceLabel: 'Bát Tự · Tài Tinh & Nguyệt Lệnh',
    baziTermDefault: 'Tài tinh – nguyệt lệnh Bát Tự',
    baziAbstainRuleId: 'ABSTAIN-ZBZQ-TAI-DIEN-UNDETERMINED',
  },
  'phu-the': {
    palaceName: 'Phu Thê',
    topicLabelVi: 'Tình cảm (Phu Thê)',
    abstentionTopicLabel: 'Phu Thê',
    baziTargetIdx: 2,
    baziPalaceLabel: 'Bát Tự · Chi Ngày',
    baziTermDefault: 'Cung phối ngẫu Bát Tự',
    baziAbstainRuleId: 'ABSTAIN-ZBZQ-PT-UNDETERMINED',
  },
  'theo-nam': {
    palaceName: 'Đại hạn – Tiểu hạn',
    topicLabelVi: 'Theo năm (Đại hạn – Tiểu hạn)',
    abstentionTopicLabel: 'phần Theo năm',
    baziTargetIdx: 1,
    baziPalaceLabel: 'Bát Tự · Lưu Niên & Nguyệt Lệnh',
    baziTermDefault: 'Lưu niên – nguyệt lệnh Bát Tự',
    baziAbstainRuleId: 'ABSTAIN-ZBZQ-THEO-NAM-UNDETERMINED',
  },
};

const EXPANDED_TOPIC_HELPER_KIT: ExpandedTopicHelperKit = {
  slugifyId,
  formatBrightnessVi,
  describePalacePlacement,
  buildFlipCondition,
  collectPalaceFacts,
  buildPalaceBlockers,
};

export function buildTopicEvidencePacketCore(
  chart: TopicChartInput,
  topic: GroundedReadingTopic,
  options?: TopicEvidenceCoreOptions,
): ReadingEvidencePacket {
  const meta = TOPIC_META[topic];
  const { palaceName, topicLabelVi, abstentionTopicLabel } = meta;

  // 1. Unknown hour: strictly date-only 3-pillar Bát Tự, zero 12-palace facts or rules
  if (!chart.hourKnown) {
    const { facts: dateOnlyFacts } = collectBaziFacts(chart.bazi, false);
    const abstentionReasonVi =
      `Chưa có giờ sinh nên hệ thống không an 12 cung Tử Vi và không luận riêng ${topicLabelVi}; chỉ hiển thị dữ kiện ba trụ ngày sinh (Năm, Tháng, Ngày) làm mốc tham khảo.`;
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: false,
      palaceName,
      facts: dateOnlyFacts,
      matchedRules: [],
      blockedOrAbstained: [
        {
          ruleId: `ABSTAIN-UNKNOWN-HOUR-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'unknown_hour',
          reasonVi: abstentionReasonVi,
          status: 'abstained',
        },
      ],
      allowedSourceIds: [],
      allowedSourceBySystem: {
        'tuvi-nam-phai': [],
        'bazi-zbzq': [],
      },
      crossCheck: null,
      uncertainty: {
        hourKnown: false,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: false,
        hasDeterminedBazi: false,
        abstentionReasonVi,
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  const annualTargetYear =
    topic === 'theo-nam' ? (chart.annual?.targetYear ?? chart.bazi?.luuNien?.targetYear) : undefined;
  const { facts: baziFacts, pillarFactIds, interactionFactIds } = collectBaziFacts(
    chart.bazi,
    true,
    meta.baziTargetIdx,
    annualTargetYear,
  );

  let tuviFacts: EvidenceFact[] = [];
  let focusPalaces: string[] = [];
  let tuviRules: EvidenceMatchedRule[] = [];
  let preBlockers: EvidenceBlockedRule[] = [];
  let extraAllowedSourceIds: string[] = [];
  let tuviAbstentionReasonVi: string | undefined;
  let tuviAnchor = palaceName as string;

  // 2. Collect topic palaces + enforce Nam Phái silo gate before matching Tân Biên rules
  if (topic === 'phu-the' || topic === 'nghe-nghiep') {
    const palace = chart.palacesByBranch.find((p) => p.palaceName === palaceName);
    if (!palace) {
      const abstentionReasonVi = `Chưa có dữ kiện cung ${palaceName} trong lá số nên không đủ căn cứ luận ${topicLabelVi}.`;
      return {
        schemaVersion: '1.0.0',
        topic,
        topicLabelVi,
        silo: chart.silo,
        hourKnown: true,
        palaceName,
        focusPalaces: [palaceName],
        facts: baziFacts,
        matchedRules: [],
        blockedOrAbstained: [
          {
            ruleId: `ABSTAIN-MISSING-PALACE-${topic.toUpperCase()}`,
            system: 'tuvi-nam-phai',
            palace: palaceName,
            blockerCode: 'no_verified_rule',
            reasonVi: abstentionReasonVi,
            status: 'abstained',
          },
        ],
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: {
          hourKnown: true,
          hourCertaintyMode: chart.hourCertaintyMode,
          hasMatchedTuViRule: false,
          hasDeterminedBazi: false,
          abstentionReasonVi,
          missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
        },
      };
    }

    const { facts: palaceFacts, palaceFactId, factIdByStarName, hoaKyFactId } = collectPalaceFacts(palace);
    focusPalaces = [palaceName];

    if (chart.silo !== 'nam-phai') {
      const abstentionReasonVi = `Chưa có quy tắc nguồn đã rà cho ${palaceName} ở hệ phái ${chart.silo}; tập đối chiếu Tân Biên hiện chỉ áp dụng cho Nam Phái.`;
      return {
        schemaVersion: '1.0.0',
        topic,
        topicLabelVi,
        silo: chart.silo,
        hourKnown: true,
        palaceName,
        focusPalaces,
        facts: [...palaceFacts, ...baziFacts],
        matchedRules: [],
        blockedOrAbstained: [
          {
            ruleId: `BLOCK-SILO-${topic.toUpperCase()}`,
            system: 'tuvi-nam-phai',
            palace: palaceName,
            blockerCode: 'non_nam_phai_silo',
            reasonVi: abstentionReasonVi,
            status: 'blocked',
          },
        ],
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: {
          hourKnown: true,
          hourCertaintyMode: chart.hourCertaintyMode,
          hasMatchedTuViRule: false,
          hasDeterminedBazi: false,
          abstentionReasonVi,
          missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
        },
      };
    }

    const extracted = topic === 'nghe-nghiep'
      ? extractQuanLocTuViRules(palace, chart.palacesByBranch, palaceFactId, factIdByStarName, hoaKyFactId, chart.thanBranch)
      : extractPhuTheTuViRules(palace, chart.palacesByBranch, palaceFactId, factIdByStarName, hoaKyFactId);
    tuviFacts = [...palaceFacts, ...extracted.extraFacts];
    tuviRules = extracted.rules;
    extraAllowedSourceIds = extracted.extraAllowedSourceIds;
    if (tuviRules.length === 0) {
      const built = buildPalaceBlockers(palace, abstentionTopicLabel);
      preBlockers = built.blockers;
      tuviAbstentionReasonVi = built.abstentionReasonVi;
    } else {
      tuviAnchor = describeTuViAnchor(palace, tuviRules);
    }
  } else {
    // Expanded topics: 'ban-than', 'tai-dien', 'theo-nam'
    const extracted =
      topic === 'ban-than'
        ? extractBanThanEvidence(chart, EXPANDED_TOPIC_HELPER_KIT)
        : topic === 'tai-dien'
          ? extractTaiDienEvidence(chart, EXPANDED_TOPIC_HELPER_KIT)
          : extractTheoNamEvidence(chart, EXPANDED_TOPIC_HELPER_KIT);

    tuviFacts = extracted.facts;
    focusPalaces = extracted.focusPalaces;

    if (chart.silo !== 'nam-phai') {
      const abstentionReasonVi = `Chưa có quy tắc nguồn đã rà cho ${palaceName} ở hệ phái ${chart.silo}; tập đối chiếu Tân Biên hiện chỉ áp dụng cho Nam Phái.`;
      return {
        schemaVersion: '1.0.0',
        topic,
        topicLabelVi,
        silo: chart.silo,
        hourKnown: true,
        palaceName,
        ...(focusPalaces.length > 0 ? { focusPalaces } : {}),
        facts: [...tuviFacts, ...baziFacts],
        matchedRules: [],
        blockedOrAbstained: [
          {
            ruleId: `BLOCK-SILO-${topic.toUpperCase()}`,
            system: 'tuvi-nam-phai',
            palace: palaceName,
            blockerCode: 'non_nam_phai_silo',
            reasonVi: abstentionReasonVi,
            status: 'blocked',
          },
        ],
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: {
          hourKnown: true,
          hourCertaintyMode: chart.hourCertaintyMode,
          hasMatchedTuViRule: false,
          hasDeterminedBazi: false,
          abstentionReasonVi,
          missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
        },
      };
    }

    tuviRules = extracted.rules;
    preBlockers = extracted.blockers;
    extraAllowedSourceIds = extracted.extraAllowedSourceIds;
    tuviAbstentionReasonVi = extracted.abstentionReasonVi;
    tuviAnchor = extracted.tuviAnchorVi;
  }

  const allFacts: EvidenceFact[] = [...tuviFacts, ...baziFacts];

  if (tuviRules.length === 0) {
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: true,
      palaceName,
      ...(focusPalaces.length > 0 ? { focusPalaces } : {}),
      facts: allFacts,
      matchedRules: [],
      blockedOrAbstained: preBlockers,
      allowedSourceIds: [],
      allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
      crossCheck: null,
      uncertainty: {
        hourKnown: true,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: false,
        hasDeterminedBazi: false,
        ...(tuviAbstentionReasonVi ? { abstentionReasonVi: tuviAbstentionReasonVi } : {}),
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  const tuviDirection = aggregateTuViDirection(tuviRules);
  const matchedRules: EvidenceMatchedRule[] = [...tuviRules];
  const blockedOrAbstained: EvidenceBlockedRule[] = [...preBlockers];
  const tuviSources = new Set<string>([
    ...tuviRules.map((r) => r.sourceId),
    ...extraAllowedSourceIds,
  ]);
  const baziSources = new Set<string>();
  let crossCheck: EvidenceCrossCheck | null = null;
  let hasDeterminedBazi = false;

  if (hasValidFourPillars(chart.bazi)) {
    const evaluator = options?.baziEvaluatorOverrides?.[topic] ?? DEFAULT_BAZI_TOPIC_EVALUATORS[topic];
    const rawBaziEval = evaluator({
      bazi: chart.bazi,
      pillarFactIds,
      interactionFactIds,
      annual: chart.annual,
    });
    const baziEval: BaziTopicEval = rawBaziEval.pendingSourceAudit
      ? {
          direction: 'undetermined',
          summaryVi: `Phần Bát Tự cho ${TOPIC_CROSSCHECK_COPY[topic].questionVi} đang tạm giữ trung lập vì chờ hoàn tất đối chiếu nguyên văn Tử Bình Chân Thuyên.`,
          anchorVi: 'tứ trụ gốc (chờ đối chiếu nguyên văn)',
          sourceId: '',
          sourceVi: '',
          flipVi: 'Điều kiện đổi: chỉ mở đối chiếu Bát Tự sau khi hoàn tất đối chiếu nguyên văn Tử Bình Chân Thuyên.',
          factIds: [],
          pendingSourceAudit: true,
        }
      : rawBaziEval;
    crossCheck = synthesizeTopicCrossCheck(topic, tuviDirection, baziEval, tuviAnchor);

    if (topic === 'ban-than' || topic === 'theo-nam') {
      const dieuHau = evaluateCungThongDieuHau(chart.bazi, {
        hourKnown: true,
        ...(topic === 'theo-nam' ? { targetYear: annualTargetYear } : {}),
      });
      if (dieuHau) {
        crossCheck = {
          ...crossCheck,
          dieuHauNoteVi: dieuHau.summaryVi,
          dieuHauSourceVi: dieuHau.sourceVi,
        };
        baziSources.add(dieuHau.sourceId);
      }
    }

    if (!baziEval.pendingSourceAudit && baziEval.sourceId) {
      baziSources.add(baziEval.sourceId);
      baziSources.add('ZBZQ-HINH-XUNG');
    }

    if (baziEval.direction !== 'undetermined' && baziEval.ruleId) {
      hasDeterminedBazi = true;
      matchedRules.push({
        ruleId: baziEval.ruleId,
        system: 'bazi-zbzq',
        section: baziEval.sourceId,
        sourceId: baziEval.sourceId,
        sourceLabelVi: baziEval.sourceVi,
        palace: meta.baziPalaceLabel,
        term: baziEval.term ?? meta.baziTermDefault,
        conditionVi: baziEval.conditionVi ?? baziEval.anchorVi,
        placementVi: `Bát Tự: ${baziEval.anchorVi}.`,
        flipConditionVi: baziEval.flipVi,
        meaningVi: baziEval.summaryVi,
        direction: baziEval.direction,
        status: 'matched',
        factIds: baziEval.factIds.length > 0 ? baziEval.factIds : pillarFactIds,
      });
    } else {
      blockedOrAbstained.push({
        ruleId: meta.baziAbstainRuleId,
        system: 'bazi-zbzq',
        palace: meta.baziPalaceLabel,
        blockerCode: 'bazi_undetermined',
        reasonVi: baziEval.summaryVi,
        status: 'abstained',
      });
    }
  }

  const allowedTuVi = [...tuviSources];
  const allowedBazi = [...baziSources];
  return {
    schemaVersion: '1.0.0',
    topic,
    topicLabelVi,
    silo: chart.silo,
    hourKnown: true,
    palaceName,
    ...(focusPalaces.length > 0 ? { focusPalaces } : {}),
    facts: allFacts,
    matchedRules,
    blockedOrAbstained,
    allowedSourceIds: [...allowedTuVi, ...allowedBazi],
    allowedSourceBySystem: {
      'tuvi-nam-phai': allowedTuVi,
      'bazi-zbzq': allowedBazi,
    },
    crossCheck,
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: chart.hourCertaintyMode,
      hasMatchedTuViRule: true,
      hasDeterminedBazi,
      missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
    },
  };
}
