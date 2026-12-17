/**
 * Pure deterministic topic evidence extractor (Zero-PII, zero Node/DOM deps).
 * Mirrors the exact verified Tân Biên Nam Phái rules (incl. Track B's 35
 * deterministic II.8.45 / II.8 / II.14 rules) and Tử Bình Chân Thuyên Bát Tự
 * cross-check rules from plain-reading with 1-to-1 parity.
 */
import {
  MISSING_CLASSICAL_SOURCE_IDS,
  type EvidenceBlockedRule,
  type EvidenceCrossCheck,
  type EvidenceFact,
  type EvidenceMatchedRule,
  type GroundedPalaceScopeName,
  type GroundedReadingTopic,
  type IndependentDirection,
  type ReadingEvidencePacket,
} from '../../contracts/groundedReadingTypes.js';
import {
  collectBaziFacts,
  hasValidFourPillars,
  type TopicBaziHiddenStemInput,
  type TopicBaziPillarInput,
} from '../helpers/baziHelpers.js';
import {
  BRIGHT_LEVELS,
  DAC_BRANCH_INDICES,
  DAC_LABELS,
  HOA_KY_DAC_BRANCHES,
  MIEU_LABELS,
  buildFlipCondition,
  buildPalaceBlockers,
  collectPalaceFacts,
  createDefaultExpandedTopicHelperKit,
  describePalacePlacement,
  formatBrightnessVi,
  formatStarLabel,
  hasDirectKinhOrKy,
  isPalaceClear,
  matchAuxiliaryRulesForPalace,
  slugifyId,
  type ExpandedTopicHelperKit,
  type PalaceFactsBundle,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';
import {
  evaluateBaziAnnual,
  evaluateBaziCareer,
  evaluateBaziPhuThe,
  evaluateBaziSelf,
  evaluateBaziWealth,
  evaluateCungThongDieuHau,
} from '../rules/baziZbzqEvaluators.js';
import { matchDirectPairReading } from '../rules/pairReadings.js';
import {
  extractExpandedPhuTheRules,
  extractExpandedQuanLocRules,
} from '../rules/tanBienExpandedRules.js';
import { extractWave3QuanLocRules } from '../rules/tanBienWave3Rules.js';
import {
  MAJOR_STAR_SET,
  evaluateVcdPalaceStructure,
  extractBanThanEvidence,
  extractTaiDienEvidence,
  extractTheoNamEvidence,
  findHoaKyHost,
  formatHoaKySubject,
  getDirectMajorStars,
  getDirectMinorStars,
  type TopicBaziActiveDaiVanInput,
  type TopicBaziInput,
  type TopicChartInput,
  type VcdBorrowedStarEval,
  type VcdPalaceEvaluation,
} from './topicEvidenceExpandedTopics.js';

export {
  MAJOR_STAR_SET,
  evaluateVcdPalaceStructure,
  formatBrightnessVi,
  type TopicAnnualInput,
  type TopicBaziActiveDaiVanInput,
  type TopicBaziHiddenStemInput,
  type TopicBaziInput,
  type TopicBaziPillarInput,
  type TopicChartInput,
  type TopicPalaceInput,
  type TopicStarInput,
  type VcdBorrowedStarEval,
  type VcdPalaceEvaluation,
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
    meaning: 'Bố cục sao mở ra dấu hiệu thuận để xây dựng vị thế và uy tín vững trong công việc. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm chức vụ hay tài lộc.',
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
    meaning: 'Vị thế sao xếp ở mức bình thường, thiên về giữ nhịp ổn định hơn là bứt phá nổi bật so với vị trí Ngọ (Miếu). Đây là cách đọc tham khảo, không giới hạn thành quả nghề nghiệp.',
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
    practicalCue: (b) => `Với Vũ Khúc (Miếu) tại Quan Lộc ${b}, có thể đối chiếu cùng các vai trò đòi hỏi kỷ luật thực thi, điều hành thực chiến hoặc quản trị tài chính – thương mại.`,
    meaning: 'Thế sao gợi hướng phù hợp với công việc cần kỷ luật cao, điều hành thực chiến hoặc thương mại và tài chính. Đây là góc nhìn tham khảo, không bảo đảm mức thu nhập.',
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
    meaning: 'Cấu trúc sao cho thấy năng lực dễ sớm bộc lộ đa diện nhưng hay gặp cạnh tranh đố kỵ hoặc cảm giác bó buộc vào phần việc chưa hợp sở nguyện. Đây là điểm tham khảo, không ấn định hoàn cảnh làm việc.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Dương',
    section: '8.5',
    brightnessRef: '3.5',
    branches: ['Tuất', 'Hợi'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương đơn thủ tại Tuất/Hợi (Hãm); khác với Thìn (Vượng), đồng thời cần lưu ý Tuần/Triệt có thể làm đổi chiều cách đọc khi Thái Dương ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Dương (Hãm) tại Quan Lộc ${b}, có thể kiên trì tích lũy uy tín chuyên môn hoặc sản phẩm chữ nghĩa – tri thức thay vì vội đo kết quả ở giai đoạn khởi đầu.`,
    meaning: 'Thế sao này lưu ý giai đoạn đầu dễ nhiều trở ngại và chậm gặp thời điểm phát huy, bù lại có điểm sáng về uy tín chuyên môn và văn chương về lâu dài. Đây không phải dự báo bế tắc cố định.',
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
    meaning: 'Điểm nhấn của thế sao nằm ở nền tảng ổn định hơn hào quang bề nổi, gợi hướng phù hợp với kỹ thuật, công nghệ hoặc vận hành máy móc. Đây là gợi mở đối chiếu, không chọn nghề thay bạn.',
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
    meaning: 'Thế sao này lưu ý nhịp tiến thân giai đoạn đầu dễ chậm và vất vả hơn, gợi hướng thực tế về thương mại hoặc kỹ thuật. Đây là điểm tham khảo theo điều kiện, không giới hạn thành tựu.',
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
    meaning: 'Cấu trúc sao cho thấy công việc thiên về độ bền và tính ổn định hơn mức độ nổi bật bề ngoài. Đây là góc nhìn tham khảo, không ấn định giới hạn phát triển.',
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
    practicalCue: (b) => `Khi Thiên Phủ tọa Quan Lộc ${b}, có thể cân nhắc các vai trò gắn với kinh doanh, vận hành thương mại hoặc quản trị thực tế bên cạnh đường hành chính thuần túy.`,
    meaning: 'Thế sao gợi hướng nghiêng về kinh doanh và thương mại thực tế hơn là theo đuổi chức vị hành chính dài hạn. Đây là hướng tham khảo, không bảo đảm kết quả kinh doanh.',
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
    practicalCue: (b) => `Khi Thái Âm (Miếu) tọa Quan Lộc ${b}, có thể kết hợp năng lực chuyên môn sâu cùng kỹ năng điều phối linh hoạt ngay từ giai đoạn sớm để tạo nền tảng vững.`,
    meaning: 'Bố cục sao mở ra điều kiện thuận lợi để tạo nền tảng công việc sớm, kết hợp linh hoạt giữa chuyên môn và điều hành. Đây là cách đọc đối chiếu, không bảo đảm chức vụ.',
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
    meaning: 'Cấu trúc sao cho thấy dễ sớm được ghi nhận năng lực nhưng hay gặp đố kỵ hoặc cảm giác bị bó buộc vào phần việc chưa hợp chí hướng. Đây là điểm lưu ý tham khảo, không phải định sẵn.',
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
    meaning: 'Cấu trúc sao cho thấy nhịp công danh thiên về tiến chậm nhưng nổi bật thế mạnh diễn đạt, văn chương và trao đổi. Đây là góc nhìn tham khảo, không giới hạn con đường nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thái Âm',
    section: '8.8',
    brightnessRef: '3.8',
    branches: ['Thìn', 'Tỵ'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Thái Âm đơn thủ tại Thìn/Tỵ (Hãm) khác với Dậu/Tuất/Hợi (Miếu) và Mão (Hãm);, đồng thời cần lưu ý Tuần/Triệt làm đổi chiều cách đọc khi Thái Âm ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Âm (Hãm) tại Quan Lộc ${b}, giữ kỷ luật tích lũy uy tín cá nhân và chiều sâu học thuật – văn chương giúp mở rộng giá trị nghề về chặng sau.`,
    meaning: 'Thế sao này lưu ý giai đoạn đầu đường nghề dễ vất vả và chậm gặp dịp thi thố, nhưng về sau bền uy tín cá nhân và nổi bật thế mạnh văn chương hoặc học thuật. Đây không phải dự báo bế tắc.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Tham Lang',
    section: '8.9',
    brightnessRef: '3.9',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Vượng'],
    direction: 'undetermined',
    flipDetail: 'Tham Lang đơn thủ tại Thìn/Tuất (Vượng) khác với Dần/Thân (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Tham Lang (Vượng) tại Quan Lộc ${b}, có thể thử sức ở môi trường thực chiến, thương mại hoặc nơi cần khả năng xoay xở linh hoạt dưới áp lực cạnh tranh.`,
    meaning: 'Thế sao gợi hướng hợp với môi trường thực chiến, cạnh tranh hoặc kinh doanh thương mại. Đây là góc nhìn tham khảo theo điều kiện sao, không bảo đảm doanh thu hay vị trí.',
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
    practicalCue: (b) => `Khi Tham Lang (Đắc) tọa Quan Lộc ${b}, có thể mở rộng hướng giao dịch, thương mại hoặc nghề thực tế song hành cùng lộ trình chức vị hành chính vốn nhiều rào cản hơn.`,
    meaning: 'Thế sao này lưu ý đường chức vị hành chính thường chậm và nhiều trở ngại hơn, trong khi hướng kinh doanh hoặc giao dịch thực tế dễ mở lối hơn. Đây không phải kết luận cố định về sự nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Cự Môn',
    section: '8.10',
    brightnessRef: '3.10',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Vượng'],
    direction: 'undetermined',
    flipDetail: 'Cự Môn đơn thủ tại Tý/Ngọ (Vượng) khác với Hợi (Đắc) và Thìn/Tuất (Hãm); cũng lưu ý Hóa Lộc hoặc Tuần/Triệt làm đổi sắc thái Cự Môn',
    practicalCue: (b) => `Với Cự Môn (Vượng) tại Quan Lộc ${b}, có thể phát huy thế mạnh trình bày, giảng dạy, phân tích chiến lược hoặc tổ chức lập luận rõ ràng.`,
    meaning: 'Cấu trúc sao cho thấy thế mạnh đa năng về trình bày, giảng dạy, tổ chức và tư duy chiến lược. Đây là hướng tham khảo theo điều kiện, không bảo đảm danh vị.',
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
    meaning: 'Bố cục sao mở ra cơ hội tạo dấu ấn sớm trong công việc, đồng thời nhắc giữ nhịp bền vững và thận trọng khi mở rộng quyền hạn quá nhanh. Đây là điểm tham khảo, không phải dự báo biến cố.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Cự Môn',
    section: '8.10',
    brightnessRef: '3.10',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Cự Môn đơn thủ tại Thìn/Tuất (Hãm) khác với Tý/Ngọ (Vượng) và Hợi (Đắc); lưu ý Hóa Khoa có tác dụng chế giảm phần thị phi',
    practicalCue: (b) => `Với Cự Môn (Hãm) tại Quan Lộc ${b}, khi phát huy khả năng lập luận và xét đoán, việc giữ hồ sơ trao đổi minh bạch bằng văn bản giúp giảm hiểu lầm và thị phi công sở.`,
    meaning: 'Cấu trúc sao cho thấy lộ trình thường tiến dần từ nhỏ đến lớn và dễ thay đổi công việc; nổi bật khả năng lập luận, xét đoán nhưng dễ vướng thị phi hoặc gièm pha nơi làm việc. Đây không phải định sẵn kết cục.',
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
    meaning: 'Cấu trúc sao cho thấy bản lĩnh xử lý bài toán khó trong môi trường biến động, nhưng nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc tham khảo, không dự báo biến cố hay thất bại.',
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
    practicalCue: (b) => `Khi Phá Quân (Đắc) tọa Quan Lộc ${b}, lúc đảm nhận vai trò điều hành quyết đoán hoặc tự kinh doanh, thống nhất rõ thẩm quyền cùng cấp trên giúp giảm ma sát không cần thiết.`,
    meaning: 'Thế sao gợi thế mạnh điều hành quyết đoán hoặc kinh doanh thực tế, đồng thời lưu ý xu hướng nắm chủ động mạnh dễ va chạm với cấp trên. Đây là điểm tham khảo để điều chỉnh cách phối hợp.',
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
    meaning: 'Thế sao này lưu ý chức vị hành chính dễ gặp nhiều trắc trở và khó giữ lâu, gợi hướng chuyển sang chuyên môn kỹ thuật hoặc kinh doanh thực tế. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp.',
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
    meaning: 'Bố cục sao mở ra dấu hiệu thuận về độ hòa hợp và nền tảng chung ổn định lâu dài. Đây là góc nhìn đối chiếu theo điều kiện sao, không bảo đảm hôn nhân hay tài sản.',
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
    meaning: 'Vị thế sao xếp ở mức bình thường, nhịp sống gia đình thiên về trung hòa hơn là nổi bật một chiều so với Ngọ (Miếu). Đây là cách đọc tham khảo, không gán nhãn tốt xấu cố định.',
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
    meaning: 'Bố cục sao gợi ý chậm nhịp tiến tới hôn nhân, dễ hợp với người tương đồng độ tuổi và có khả năng cùng nâng đỡ nền tảng kinh tế chung. Không dùng đoạn này để phân vai giới tính hay bảo đảm giàu sang.',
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
    meaning: 'Bố cục sao mở ra dấu hiệu thuận cho sự hòa hợp và đồng hành lâu dài. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm kết cục quan hệ.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thái Dương',
    section: '14.5',
    brightnessRef: '3.5',
    branches: ['Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail: 'Thái Dương đơn thủ tại Tuất/Hợi/Tý (Hãm) khác với Thìn/Tỵ/Ngọ (Vượng/Miếu); cũng lưu ý Tuần/Triệt làm đổi chiều khi Thái Dương ở vị trí Hãm',
    practicalCue: (b) => `Với Thái Dương (Hãm) tại Phu Thê ${b}, kéo dài thời gian tìm hiểu thực tế và thống nhất cách xử lý áp lực trước khi cam kết lớn giúp giảm va chạm.`,
    meaning: 'Thế sao này lưu ý quá trình tiến tới gắn bó dễ có trục trặc và gợi ý chậm nhịp tìm hiểu để giảm va chạm. Đây không phải dự báo chia ly hay điềm xấu.',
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
    practicalCue: (b) => `Khi Thiên Cơ tọa Phu Thê ${b}, tôn trọng không gian phát triển năng lực riêng của mỗi người song hành cùng quy ước chung giúp đời sống đôi lứa giữ được nhịp ổn định.`,
    meaning: 'Thế sao khắc họa cả hai đều có cá tính vững và năng lực riêng nhưng vẫn có cơ sở duy trì đời sống chung ổn định. Không dùng đoạn này để gán điều kiện thứ bậc gia đình hay lời hứa tài sản.',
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
    meaning: 'Thế sao này lưu ý hai bên dễ khác tính và gợi ý dành thêm thời gian tìm hiểu trước khi cam kết lâu dài. Đây là điểm tham khảo, không ấn định tuổi kết hôn.',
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
    meaning: 'Bố cục sao mở ra dấu hiệu thuận cho sự hòa thuận và ổn định lâu dài. Đây là hướng tham khảo theo điều kiện sao, không bảo đảm tài chính hay kết cục hôn nhân.',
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
    meaning: 'Cấu trúc sao cho thấy nền tảng vật chất có thể ổn nhưng dễ nảy sinh tranh cãi vặt trong sinh hoạt hằng ngày. Đây là điểm lưu ý giao tiếp, không dự báo rạn nứt.',
  },
  {
    palace: 'Phu Thê',
    star: 'Cự Môn',
    section: '14.10',
    brightnessRef: '3.10',
    branches: ['Tý', 'Ngọ', 'Hợi'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Cự Môn đơn thủ tại Tý/Ngọ/Hợi (Vượng/Đắc), và đổi hướng khi đồng cung Thái Dương, Thiên Cơ hoặc Thiên Đồng',
    practicalCue: (b) => `Với Cự Môn tại Phu Thê ${b}, khi cả hai đều sắc sảo và ngang tầm, đặt quy ước lắng nghe trước khi phản biện giúp giảm bất hòa khi trao đổi quan điểm.`,
    meaning: 'Thế sao khắc họa hai bên tương xứng về nền tảng và năng lực nhưng dễ phát sinh bất hòa khi trao đổi quan điểm. Đây là điểm lưu ý cách giao tiếp, không dự báo đổ vỡ.',
  },
  {
    palace: 'Phu Thê',
    star: 'Phá Quân',
    section: '14.14',
    brightnessRef: '3.14',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Miếu'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Phá Quân đơn thủ tại Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Miếu) tại Phu Thê ${b}, giữ nhịp tìm hiểu chín muồi và thống nhất kế hoạch công việc – nơi ở chung giúp giảm cảm giác xa cách về sau.`,
    meaning: 'Cấu trúc sao cho thấy nền tảng đời sống chung có thể ổn nhưng gợi ý chậm nhịp cam kết để giảm nguy cơ xa cách. Đây là góc nhìn tham khảo, không ấn định tuổi kết hôn hay dự báo chia ly.',
  },
];

// Helper primitives (slugifyId, formatBrightnessVi, describePalacePlacement, buildFlipCondition,
// collectPalaceFacts, buildPalaceBlockers, analyzeBranchHits, collectBaziFacts, hasValidFourPillars)
// are imported from Tier 1 `../helpers/palaceHelpers.js` and `../helpers/baziHelpers.js`.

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
  const majors = getDirectMajorStars(palace);
  const majorNames = new Set(majors.map((s) => s.name));
  const minors = getDirectMinorStars(palace);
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
          : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại ${palace.branchVi}; nếu tách thành đơn thủ, đổi cung hoặc đổi tổ hợp thì lời luận thay đổi`;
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
        meaningVi: 'Thế sao này lưu ý đời sống chung dễ trải qua nhiều thử thách và xung đột cần xử lý kiên nhẫn. Không dùng câu sách để dự báo số lần kết hôn hay tai họa.',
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
        meaningVi: 'Thế sao này lưu ý dễ bất hòa nếu cam kết quá sớm và gợi ý dành đủ thời gian tìm hiểu trước khi gắn bó. Đây là cách đọc để đối chiếu, không dự báo chia ly.',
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
        meaningVi: 'Thế sao này lưu ý dễ gặp trở ngại trong giai đoạn tiến tới gắn bó và gợi ý chậm nhịp lập gia đình để giảm va chạm. Đây không phải dự báo chia ly hay định sẵn tuổi kết hôn.',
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
        meaningVi: 'Thế sao này lưu ý hai người dễ nảy sinh bất hòa nếu thiếu cách dung hòa trong đời sống chung. Đây là điểm cần chú ý, không phải dự báo chia ly.',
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
        meaningVi: 'Thế sao khắc họa cả hai bên đều có cá tính vững, giai đoạn đầu dễ hòa thuận nhưng về sau dễ phát sinh xích mích khi giữ ý riêng. Không dùng đoạn này để gán vai giới tính hay bảo đảm tài sản.',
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
        meaningVi: 'Thế sao này lưu ý mức căng thẳng dễ cao khi cả hai giữ lập trường mạnh và cần ranh giới giao tiếp rõ ràng. Không diễn giải câu sách thành dự báo tai họa hay chia ly.',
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
        meaningVi: 'Cấu trúc sao cho thấy giai đoạn đầu dễ có trở ngại và gợi ý chậm nhịp cam kết thì dễ ổn định hơn về sau. Đây là cách đọc tham khảo, không định sẵn thời điểm kết hôn.',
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
        meaningVi: 'Bố cục sao gắn với học thức của người đồng hành và sự hòa hợp khi sống chung. Đây không phải bảo đảm về một mối quan hệ.',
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
        meaningVi: 'Thế sao gắn liền với duyên gặp gỡ của vợ chồng ở nơi xa. Điều này không xác định nơi hay thời điểm gặp gỡ.',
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
        meaningVi: 'Thái Tuế tọa thủ Phu Thê dễ gợi sắc thái nguyên tắc, đôi khi phát sinh va chạm quan điểm trong đời sống chung nếu thiếu sự nhường nhịn. Một phụ tinh đơn lẻ không quyết định chất lượng hay kết cục quan hệ.',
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
        meaningVi: 'Bố cục sao gợi ý việc hai người đã quen biết và qua lại trước khi kết hôn. Đây không phải khẳng định về câu chuyện của bạn.',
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
        meaningVi: 'Thế sao gắn liền với tình nghĩa sâu nặng trong việc kết đôi. Đây là một cách đọc, không xác định câu chuyện của hai người.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Ân Quang', 'Thiên Quý']),
      });
    }
  }

  // 5. Hóa Kỵ at Phu Thê (II.14.22)
  const kyHost = findHoaKyHost(palace);
  if (kyHost && !palace.tuanTrung && !palace.trietLo) {
    const kyLabel = formatHoaKySubject(kyHost);
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    extraAllowedSourceIds.push('TB-II.3.26');
    pushRule({
      ruleId: `TB-II.14.22-hoa-ky-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.22',
      sourceId: 'TB-II.14.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.22',
      palace: 'Phu Thê',
      term: kyLabel,
      conditionVi: `Hóa Kỵ tại cung ${palace.branchVi}${kyHost.name !== 'Hóa Kỵ' ? ` (gắn với ${kyHost.name})` : ''}`,
      placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
      flipConditionVi: `Điều kiện làm đổi lời luận: một biến hóa Hóa Kỵ riêng không quyết định kết cục quan hệ; ở vị trí ${palace.branchVi}${isDac ? ' (thế Đắc địa giúp dịu bớt phần va chạm)' : ''}, lời luận còn thay đổi mạnh theo chính tinh đồng cung, Tuần/Triệt và các sao hội hợp; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.`,
      meaningVi: `${kyLabel} tại Phu Thê dễ gợi cảm giác bất đồng hoặc hiểu lầm trong sinh hoạt vợ chồng nếu thiếu đối thoại thẳng thắn. Một yếu tố đơn lẻ không quyết định chất lượng hay kết cục của mối quan hệ.`,
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(kyHost.name !== 'Hóa Kỵ' ? [kyHost.name, 'Hóa Kỵ'] : ['Hóa Kỵ']),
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
  const majors = getDirectMajorStars(palace);
  const majorNames = new Set(majors.map((s) => s.name));
  const minors = getDirectMinorStars(palace);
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
          conditionVi: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, có Thái Dương và Thái Âm cùng sáng (Miếu, Vượng hoặc Đắc) xung/hợp chiếu cùng ${tuanTrietLabel} án ngữ`,
          placementVi: `Cung Quan Lộc (${palace.branchVi}) thuộc thế Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ và được ${nnPart}.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ thuận nổi bật này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm đều sáng (Miếu, Vượng hoặc Đắc) cư trực tiếp ở cung xung/hợp chiếu cùng Tuần/Triệt án ngữ; bỏ Tuần/Triệt thì chuyển về nhánh chỉ có Nhật–Nguyệt sáng chiếu; nếu Thái Dương hoặc Thái Âm rơi Hãm/không chiếu mà còn Tuần/Triệt thì chuyển sang nhánh biến động; thiếu cả hai điều kiện sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích; cũng đổi khi cung có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} hội đủ Nhật–Nguyệt sáng chiếu và ${tuanTrietLabel}, có thể tận dụng thế mạnh tổ chức, điều phối nguồn lực theo từng giai đoạn rõ mốc thay vì bám một danh xưng cố định.`,
          meaningVi:
            'Vị thế sao xếp Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm cùng sáng (Miếu, Vượng hoặc Đắc) xung/hợp chiếu và Tuần/Triệt án ngữ là ngoại lệ thuận nổi bật nhất, gợi hướng phát triển mạnh về tổ chức, điều phối hoặc kinh tế; không bảo đảm chức vụ.',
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
          conditionVi: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, được Thái Dương và Thái Âm cùng sáng (Miếu, Vượng hoặc Đắc) xung/hợp chiếu`,
          placementVi: `Cung Quan Lộc (${palace.branchVi}) thuộc thế Vô Chính Diệu (${borrowedPart}); được ${nnPart}.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Quan Lộc Vô Chính Diệu được đồng thời Thái Dương và Thái Âm đều sáng (Miếu, Vượng hoặc Đắc) cư trực tiếp ở cung xung/hợp chiếu; thêm Tuần/Triệt án ngữ sẽ nâng sang nhánh kết hợp; nếu một trong hai sao rơi Hãm hoặc không chiếu trực tiếp ở tam phương tứ chính sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích; cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} được Nhật–Nguyệt sáng chiếu, có thể ưu tiên các vai trò quản trị, chính sách hoặc kinh tế cần tầm nhìn tổng hợp thay vì thu hẹp trong một lối đi đơn lẻ.`,
          meaningVi:
            'Thế sao cho thấy Quan Lộc Vô Chính Diệu được Thái Dương và Thái Âm cùng sáng (Miếu, Vượng hoặc Đắc) xung/hợp chiếu là ngoại lệ thuận, gợi thế mạnh quản trị, chính sách hoặc kinh tế; không bảo đảm địa vị.',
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
          placementVi: `Cung Quan Lộc (${palace.branchVi}) thuộc thế Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ.`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: ngoại lệ này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có Tuần hoặc Triệt án ngữ trực tiếp; thêm Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu sẽ chuyển sang nhánh thuận nổi bật hơn; bỏ Tuần/Triệt mà không có Nhật–Nguyệt cùng sáng chiếu sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích; cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} có ${tuanTrietLabel}, khi có nhịp bật lên trong công việc, việc củng cố nền chuyên môn và quỹ dự phòng sớm giúp giảm rủi ro đảo chiều nhanh.`,
          meaningVi:
            'Thế sao cho thấy Quan Lộc Vô Chính Diệu có Tuần/Triệt án ngữ là ngoại lệ đặc biệt: ban đầu nhiều trở ngại, về sau vẫn có cơ hội bật lên nhưng dễ lên xuống nhanh và khó giữ bền nếu thiếu nền tảng; không dự báo biến cố cố định.',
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
        meaningVi: 'Bố cục sao gợi ý công việc có tính di chuyển. Đây là một góc nhìn, không ấn định nghề hay dự báo công việc của bạn.',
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
        practicalCueVi: `Khi Thiên Lương đơn thủ tại Quan Lộc ${palace.branchVi}, có thể lấy các lĩnh vực nặng về chuyên môn phục vụ, hướng dẫn hoặc trao đổi thực tế làm mốc đối chiếu cùng nền tảng học tập hiện có.`,
        meaningVi: 'Vị thế sao xếp vị trí này ở mức bình thường và gợi hướng chuyên về y dược, sư phạm hoặc buôn bán. Đây là hướng tham khảo, không phải dự báo nghề của bạn.',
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
          ? 'Trọng tâm của thế sao đặt vào việc giải quyết công việc khó và vượt trở ngại. Đây không phải bảo đảm thành công.'
          : 'Thế sao mở ra đường nghề nhưng nhắc đến những trở ngại đi kèm. Đây không phải dự báo chắc chắn.',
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
        meaningVi: 'Thế sao này lưu ý công việc thiên về thực thi áp lực nhưng khó giữ bền lâu nếu thiếu điểm tựa, rủi ro dễ đi kèm thành quả. Đây không phải dự báo tai họa hay thất bại.',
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
        meaningVi: 'Thế sao này lưu ý vị trí khởi đầu thường khiêm tốn và nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp của bạn.',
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
        meaningVi: 'Điểm nhấn của thế sao nằm ở khả năng đảm nhiệm đồng thời chuyên môn và tổ chức, dễ xây dựng uy tín trong công việc. Đây là hướng đối chiếu, không bảo đảm địa vị hay thu nhập.',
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
        meaningVi: 'Cấu trúc sao cho thấy đường công việc tổ chức lẫn hướng kinh doanh thực tế đều có cơ sở thuận lợi. Đây là góc nhìn tham khảo, không bảo đảm kết quả tài chính.',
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
        meaningVi: 'Cấu trúc sao cho thấy khả năng bứt phá trong việc nặng hoặc môi trường xa, nhưng vị trí công việc dễ lên xuống thất thường. Đây không phải dự báo chắc chắn về thăng trầm.',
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
          `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại ${palace.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`,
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
        meaningVi: 'Điểm nhấn của bố cục là năng lực văn chương trong đường nghề. Đây là một cách đọc, không bảo đảm kết quả công việc.',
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
        meaningVi: 'Bố cục sao gắn với năng lực tổ chức trong đường nghề. Một yếu tố riêng không bảo đảm chức vụ hay tài chính.',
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
        meaningVi: 'Thế sao này hướng đường nghề về các công việc gắn với di chuyển, khảo sát hoặc kết nối liên vùng. Đây không phải một lựa chọn nghề nghiệp được định sẵn.',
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
        meaningVi: 'Điểm nhấn của thế sao nằm ở khả năng văn chương và việc học ngoại ngữ. Đây là một cách đọc để đối chiếu, không bảo đảm năng lực.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Bạch Hổ', 'Tấu Thư']),
      });
    }
  }

  // 5. Hóa Kỵ at Quan Lộc (II.8.19, guarded by !tuanTrung && !trietLo)
  const kyStar = findHoaKyHost(palace);
  if (kyStar && !palace.tuanTrung && !palace.trietLo) {
    const kyLabel = formatHoaKySubject(kyStar);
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
        term: kyLabel,
        conditionVi: `Hóa Kỵ tại ${palace.branchVi}, cùng cung Thái Dương và Thái Âm`,
        placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
        flipConditionVi:
          'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; ở chi khác hoặc thiếu một trong hai sao sẽ chuyển sang lưu ý phiền lòng và trắc trở; đồng thời nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên nhánh này.',
        meaningVi: `${kyLabel} đồng cung Thái Dương và Thái Âm tại ${palace.branchVi} tạo ngoại lệ thuận cho đường nghề. Đây chỉ là một điều kiện để tham khảo, không bảo đảm kết quả công việc.`,
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Hóa Kỵ', 'Thái Dương', 'Thái Âm']),
      });
    } else if (!isLiemThamTyHoi) {
      const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
      const dacNote = isDac
        ? ` Ở vị trí ${palace.branchVi}, ${kyLabel} ở thế Đắc địa nên mức trở ngại dịu hơn so với các cung khác.`
        : '';
      pushRule({
        ruleId: `TB-II.8.19-hoa-ky-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.19',
        sourceId: 'TB-II.8.19',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26',
        palace: 'Quan Lộc',
        term: kyLabel,
        conditionVi: `Hóa Kỵ cư trực tiếp tại ${palace.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
        placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
        flipConditionVi:
          'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đóng tại Sửu/Mùi cùng Thái Dương và Thái Âm đồng cung thì đổi hẳn sang cách đọc thuận; nếu đóng tại Tỵ/Hợi cùng Liêm Trinh – Tham Lang thì có cơ chế chế giảm; ngoài ra, nếu cung gặp Tuần hoặc Triệt, Hóa Kỵ chỉ đến từ cung đối chiếu, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.',
        practicalCueVi: `Với ${kyLabel} tại Quan Lộc (${palace.branchVi}), khi phối hợp cộng tác hoặc nhận trọng trách nên phân định rành mạch phạm vi đảm nhiệm và mốc đối chiếu để tránh hiểu lầm lặp lại.`,
        meaningVi: `${kyLabel} tại Quan Lộc dễ tạo áp lực phiền lòng hoặc trắc trở trong phối hợp công việc.${dacNote} Một yếu tố đơn lẻ không quyết định toàn bộ sự nghiệp.`,
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(kyStar.name !== 'Hóa Kỵ' ? [kyStar.name, 'Hóa Kỵ'] : ['Hóa Kỵ']),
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
  readonly scopePrepVi: string;
  readonly tuviScopeVi: string;
  readonly baziScopeVi: string;
  readonly steadySharedVi: string;
  readonly frictionSharedVi: string;
  readonly tuviSteadyBaziFrictionVi: string;
  readonly tuviFrictionBaziSteadyVi: string;
}

const TOPIC_CROSSCHECK_COPY: Readonly<Record<GroundedReadingTopic, TopicCrossCheckCopy>> = {
  'nghe-nghiep': {
    questionVi: 'đường sự nghiệp',
    scopePrepVi: 'trong đường sự nghiệp',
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
    questionVi: 'đời sống tình cảm',
    scopePrepVi: 'trong đời sống tình cảm',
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
    questionVi: 'nền tảng bản thân',
    scopePrepVi: 'ở nền tảng bản thân',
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
    questionVi: 'mạch tài chính và điền sản',
    scopePrepVi: 'ở mạch tài chính và điền sản',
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
    questionVi: 'vận trình năm đang xét',
    scopePrepVi: 'trong vận trình năm đang xét',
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

function formatBaziAnchorCompact(anchorVi: string): string {
  const trimmed = anchorVi.trim();
  if (!trimmed) return 'tứ trụ gốc';
  // Flatten nested parentheticals so cross-check sentences never emit `(nhật chủ X (...), trụ tháng Y (...))`.
  return trimmed
    .replace(/\b(nhật chủ [^(),]+?)\s*\(([^()]+)\)/gi, '$1 thế $2')
    .replace(/\b(trụ tháng [^(),]+?)\s*\(([^()]+)\)/gi, '$1 · $2')
    .replace(/\b(lưu niên \d{4})\s*\(([^()]+)\)/gi, '$1 $2')
    .replace(/\s*\(([^()]+)\)/g, ' · $1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

type SystemEvidenceState = 'steady' | 'friction' | 'conflicting' | 'neutral' | 'unavailable';

function classifyTuViEvidenceState(
  hasTuViRules: boolean,
  tuviDirection: IndependentDirection,
  tuviRules: readonly EvidenceMatchedRule[],
): SystemEvidenceState {
  if (!hasTuViRules) return 'unavailable';
  if (tuviDirection === 'steady' || tuviDirection === 'friction') return tuviDirection;
  const dirs = new Set<'steady' | 'friction'>();
  for (const r of tuviRules) {
    if (r.system !== 'tuvi-nam-phai') continue;
    if (r.direction === 'steady' || r.direction === 'friction') dirs.add(r.direction);
  }
  return dirs.size >= 2 ? 'conflicting' : 'neutral';
}

function classifyBaziEvidenceState(baziEval: BaziTopicEval): SystemEvidenceState {
  if (baziEval.pendingSourceAudit || !baziEval.sourceId) return 'unavailable';
  if (baziEval.direction === 'steady' || baziEval.direction === 'friction') return baziEval.direction;
  const probe = `${baziEval.ruleId ?? ''} ${baziEval.term ?? ''} ${baziEval.summaryVi}`;
  if (
    baziEval.ruleId === 'ZBZQ-BAN-THAN-THIEU-DU-KIEN' ||
    /thiếu dữ kiện|thiếu tàng can|chưa đủ bốn trụ|chưa đủ căn cứ/i.test(probe)
  ) {
    return 'unavailable';
  }
  if (/tương tác hai chiều|hình xung xen hội hợp|đan xen|hai chiều thuận nghịch/i.test(probe)) {
    return 'conflicting';
  }
  return 'neutral';
}

function stablePickIndex(seed: string, modulo: number): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % Math.max(1, modulo);
}

const CAUTIONARY_TUVI_ANCHOR_RE =
  /Đẩu Quân|Cô Thần|Quả Tú|Hóa Kỵ|Địa Không|Địa Kiếp|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Đại Hao|Tiểu Hao|Kiếp Sát|Tang Môn|Bạch Hổ|Thiên Hình|Thiên Khốc|Thiên Hư|Phá Toái|Phục Binh/i;

function hasCautionaryPalaceStars(palace: TopicPalaceInput | undefined): boolean {
  if (!palace) return false;
  const all = [...palace.majorStars, ...palace.minorStars];
  return all.some(
    (s) =>
      s.sihuaTransform === 'Hóa Kỵ' ||
      s.name === 'Hóa Kỵ' ||
      CAUTIONARY_TUVI_ANCHOR_RE.test(s.name),
  );
}

function refineTuViAnchorWithMajorStars(
  topic: GroundedReadingTopic,
  rawAnchor: string,
  palaces: readonly TopicPalaceInput[],
): string {
  const targetNames: readonly string[] =
    topic === 'tai-dien'
      ? ['Tài Bạch', 'Điền Trạch']
      : topic === 'ban-than'
        ? ['Mệnh']
        : [];
  if (targetNames.length === 0 || !rawAnchor) return rawAnchor;
  let out = rawAnchor;
  for (const pName of targetNames) {
    const pal = palaces.find((p) => p.palaceName === pName);
    if (!pal || pal.voChinhDieu || pal.majorStars.length === 0) continue;
    const majorLabel = pal.majorStars
      .map((s) => (s.sihuaTransform ? `${s.name} ${s.sihuaTransform}` : s.name))
      .join(' – ');
    const escapedPalace = pName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedBranch = pal.branchVi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const segRe = new RegExp(
      `(cung\\s+${escapedPalace}\\s+ở\\s+${escapedBranch})\\s*\\(([^)]*)\\)`,
      'i',
    );
    const match = out.match(segRe);
    if (match) {
      const inner = match[2] ?? '';
      const hasAllMajors = pal.majorStars.every((s) => inner.includes(s.name));
      if (!hasAllMajors) {
        out = out.replace(segRe, `$1 (${majorLabel})`);
      }
    }
  }
  return out;
}

function buildDistinctOpenShiftVi(
  topic: GroundedReadingTopic,
  tuviState: SystemEvidenceState,
  baziState: SystemEvidenceState,
  baziEval: BaziTopicEval,
  tuviAnchor: string,
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' = 'nam-phai',
  tuviHasCautionaryDominance = false,
): { comparisonSummaryVi: string; practicalShiftVi: string } {
  const baseCopy = TOPIC_CROSSCHECK_COPY[topic];
  const copy =
    topic === 'theo-nam' && silo === 'bac-phai-phi-tinh'
      ? { ...baseCopy, tuviScopeVi: 'trục Đại Vận – Lưu Niên' }
      : baseCopy;
  const baziAnchor = formatBaziAnchorCompact(baziEval.anchorVi);
  const anchorCautionary =
    tuviHasCautionaryDominance || CAUTIONARY_TUVI_ANCHOR_RE.test(tuviAnchor);

  // Case 0: Bát Tự evidence is unavailable (`pendingSourceAudit` or missing source/pillars).
  // NEVER turn unavailable Bát Tự into fake neutrality/balance — keep the determined Tử Vi finding intact!
  if (baziState === 'unavailable') {
    const baziUnavailableReasonVi = baziEval.pendingSourceAudit
      ? 'phần Bát Tự đang tạm chờ hoàn tất đối chiếu nguyên văn nên chưa mở kết luận bổ sung'
      : 'phần Bát Tự hiện chưa đủ dữ kiện để xác lập chiều đối chiếu độc lập';

    if (tuviState === 'steady' || tuviState === 'friction') {
      const isTuViSteady = tuviState === 'steady' && !(topic === 'tai-dien' && anchorCautionary);
      const comparisonSummaryVi = isTuViSteady
        ? `Phần Tử Vi tại ${copy.tuviScopeVi} nghiêng về ${copy.steadySharedVi}; ${baziUnavailableReasonVi}, nên giữ nguyên nhận định độc lập từ Tử Vi làm trục tham chiếu chính.`
        : `Phần Tử Vi tại ${copy.tuviScopeVi} lưu ý ${copy.frictionSharedVi}; ${baziUnavailableReasonVi}, nên giữ nguyên lưu ý độc lập từ Tử Vi mà không tự động giảm nhẹ.`;
      const practicalShiftVi = isTuViSteady
        ? anchorCautionary
          ? `Giữ kỷ luật chặt chẽ từ bố cục ${tuviAnchor} làm căn cứ tham chiếu hiện tại vì phía Bát Tự chưa có đối chiếu độc lập để cộng thêm hay đảo chiều.`
          : `Giữ nguyên trục thuận từ ${tuviAnchor} làm căn cứ tham chiếu hiện tại vì phía Bát Tự chưa có đối chiếu độc lập để cộng thêm hay đảo chiều.`
        : `Giữ nguyên lưu ý thận trọng từ ${tuviAnchor} làm mốc quản trị rủi ro chính vì phía Bát Tự chưa mở đối chiếu độc lập để xác nhận hay hóa giải.`;
      return { comparisonSummaryVi, practicalShiftVi };
    }

    if (tuviState === 'conflicting') {
      return {
        comparisonSummaryVi: `Phần Tử Vi tại ${copy.tuviScopeVi} ghi nhận đồng thời cả lực nâng lẫn điểm cần rèn; ${baziUnavailableReasonVi}.`,
        practicalShiftVi: `Đọc trọn vẹn hai chiều thuận – nghịch ngay trên ${tuviAnchor} và giữ nguyên ranh giới thận trọng vì phía Bát Tự chưa có đối chiếu độc lập.`,
      };
    }

    if (tuviState === 'neutral') {
      return {
        comparisonSummaryVi: `Phần Tử Vi tại ${copy.tuviScopeVi} ghi nhận sắc thái mô tả mở, chưa chốt chiều thuận hay nghịch; ${baziUnavailableReasonVi}.`,
        practicalShiftVi: `Đọc phần mô tả cụ thể tại ${tuviAnchor} như tư liệu độc lập vì hiện chưa có chiều đối chiếu bổ sung từ phía Bát Tự.`,
      };
    }

    return {
      comparisonSummaryVi: `Cả Tử Vi tại ${copy.tuviScopeVi} lẫn phía Bát Tự hiện đều chưa đủ căn cứ đã kiểm chứng để lập kết luận đối chiếu chiều hướng.`,
      practicalShiftVi: `Tạm đọc các dữ kiện nền tảng hiện có tại ${copy.tuviScopeVi} theo dạng mô tả mở, chưa vội chốt nhận định thuận hay nghịch.`,
    };
  }

  // Case 1: Tử Vi has no standalone matched rule (`unavailable`), while Bát Tự IS available.
  if (tuviState === 'unavailable') {
    const baziStance =
      baziState === 'steady'
        ? `Hệ Bát Tự (${baziAnchor}) giữ chiều ổn định, thiên về ${copy.steadySharedVi}`
        : baziState === 'friction'
          ? `Hệ Bát Tự (${baziAnchor}) báo hiệu rõ ${copy.frictionSharedVi}`
          : baziState === 'conflicting'
            ? `Hệ Bát Tự (${baziAnchor}) ghi nhận tương tác hai chiều đan xen`
            : `Hệ Bát Tự (${baziAnchor}) hiện chưa nghiêng hẳn về một chiều cố định`;
    const shiftSeed = `${topic}|${tuviAnchor}|${baziAnchor}|${baziState}`;
    const phuTheVariants: readonly string[] =
      baziState === 'steady'
        ? [
            `Đặt trục thuận từ ${baziAnchor} song hành cùng bố cục ${tuviAnchor} để bồi đắp sự tin cậy qua nhịp trao đổi đều đặn.`,
            `Nương theo sắc thái hài hòa nơi ${baziAnchor} khi đọc kèm ${tuviAnchor}, chú trọng nuôi dưỡng điểm đồng điệu bền lâu thay vì vội vàng.`,
          ]
        : baziState === 'friction'
          ? [
              `Đọc kỹ tín hiệu va chạm từ ${baziAnchor} đặt cạnh ${tuviAnchor}, chủ động thống nhất ranh giới ứng xử trước những quyết định gắn bó lâu dài.`,
              `Từ điểm nhạy cảm ở ${baziAnchor} đối chiếu cùng ${tuviAnchor}, ưu tiên nhịp trò chuyện thẳng thắn và lắng nghe sâu để sớm hóa giải khác biệt.`,
            ]
          : [
              `Đặt sắc thái hai chiều của ${baziAnchor} cạnh cấu trúc ${tuviAnchor}, giữ nhịp đối thoại chừng mực để hai bên kịp thấu hiểu nhau.`,
              `Đọc riêng tín hiệu từ ${baziAnchor} bên cạnh thế sao tại ${tuviAnchor}, để mỗi bước gắn kết dựa trên sự kiểm chứng và tôn trọng lẫn nhau.`,
              `Kết hợp quan sát ${baziAnchor} cùng thế cung ${tuviAnchor} nhằm nhận diện sớm điểm hợp – khắc và điều chỉnh cách tương tác cho phù hợp.`,
              `Đối chiếu nhịp ${baziAnchor} song song với ${tuviAnchor}, ưu tiên xây nền thấu cảm vững vàng trước khi đặt cam kết dài hạn.`,
            ];
    const topicAction: Record<GroundedReadingTopic, string> = {
      'ban-than': `Với nền khí chất, đặt trục ${baziAnchor} làm điểm đối chiếu độc lập khi quan sát tổng thể ${tuviAnchor}.`,
      'nghe-nghiep': `Trong định hướng nghề nghiệp, dùng nhịp ${baziAnchor} để rà soát độ tiến lùi song song với bố cục ${tuviAnchor}.`,
      'tai-dien': `Về tài chính và điền sản, đối chiếu trực tiếp nền ${baziAnchor} cùng cấu trúc dòng tiền tại ${tuviAnchor}.`,
      'phu-the': phuTheVariants[stablePickIndex(shiftSeed, phuTheVariants.length)]!,
      'theo-nam': `Trong vận trình năm, bám sát chuyển động ${baziAnchor} kết hợp bối cảnh ${tuviAnchor}.`,
    };
    return {
      comparisonSummaryVi: `Phía Tử Vi chưa có nhánh quy tắc đơn lẻ tại ${copy.tuviScopeVi}; ${baziStance}.`,
      practicalShiftVi: topicAction[topic],
    };
  }

  // Case A: Bát Tự has a clear direction ('steady' | 'friction') while Tử Vi is conflicting or neutral.
  if ((tuviState === 'conflicting' || tuviState === 'neutral') && (baziState === 'steady' || baziState === 'friction')) {
    const isBaziSteady = baziState === 'steady';
    const tuviLead =
      tuviState === 'conflicting'
        ? `Phần Tử Vi tại ${copy.tuviScopeVi} đan xen cả lực nâng lẫn điểm cần rèn`
        : `Phần Tử Vi tại ${copy.tuviScopeVi} ghi nhận sắc thái đặc thù nhưng chưa chốt chiều thuận hay nghịch`;
    const comparisonSummaryVi = isBaziSteady
      ? `${tuviLead}, trong khi Bát Tự (${baziAnchor}) nghiêng rõ về ${copy.steadySharedVi}.`
      : `${tuviLead}, còn Bát Tự (${baziAnchor}) chỉ rõ ${copy.frictionSharedVi}.`;
    const shiftByTopic: Record<GroundedReadingTopic, string> = {
      'ban-than': isBaziSteady
        ? `Nền Bát Tự vững giúp nâng đỡ tổng thể khí chất tại ${tuviAnchor}, thuận để phát huy điểm mạnh lõi mà vẫn giữ kỷ luật nội tâm.`
        : `Trục Bát Tự nhắc cần chủ động điều tiết sức bền và tâm thế trước các điểm cọ xát ở ${tuviAnchor}.`,
      'nghe-nghiep': isBaziSteady
        ? `Cách cục nguyệt lệnh Bát Tự tạo chỗ dựa rõ ràng cho đường nghề, giúp định hướng thêm cho bố cục tại ${tuviAnchor}.`
        : `Áp lực ở nguyệt lệnh Bát Tự đòi hỏi thận trọng nhịp mở rộng khi đối chiếu cùng ${tuviAnchor}.`,
      'tai-dien': isBaziSteady
        ? `Nền Tài tinh Bát Tự giữ lực tích lũy ổn định, hỗ trợ thêm điểm tựa cho dòng thu – chi tại ${tuviAnchor}.`
        : `Tín hiệu hao tán từ Bát Tự là mốc nhắc giữ chặt kỷ luật ngân sách song song với bố cục ${tuviAnchor}.`,
      'phu-the': isBaziSteady
        ? `Cung phối ngẫu Bát Tự yên ổn tạo điểm tựa hài hòa bên cạnh sắc thái sao nơi ${tuviAnchor}.`
        : `Ma sát tại chi ngày Bát Tự cần được ưu tiên dung hòa trong giao tiếp hằng ngày bên cạnh thế sao ở ${tuviAnchor}.`,
      'theo-nam': isBaziSteady
        ? `Vận trình Bát Tự đang có lực trợ nên có thể chủ động thúc đẩy mục tiêu trọng tâm trong khung ${tuviAnchor}.`
        : `Xung khắc vận năm từ Bát Tự nhắc ưu tiên phòng thủ và giảm đòn bẩy rủi ro trong phạm vi ${tuviAnchor}.`,
    };
    return { comparisonSummaryVi, practicalShiftVi: shiftByTopic[topic] };
  }

  // Case B: Tử Vi has a clear direction ('steady' | 'friction') while Bát Tự is conflicting or neutral.
  // Keep Tử Vi's determined finding intact — do NOT portray Bát Tự as canceling out friction,
  // and NEVER praise Sát/Cô/Kỵ hosts in Tài Bạch as "nền tích lũy thuận"!
  if ((tuviState === 'steady' || tuviState === 'friction') && (baziState === 'conflicting' || baziState === 'neutral')) {
    const isTuViSteady = tuviState === 'steady';
    const isGuardedTaiDien = topic === 'tai-dien' && anchorCautionary;
    const baziNote =
      baziState === 'conflicting'
        ? `còn Bát Tự (${baziAnchor}) ghi nhận tương tác hai chiều đan xen, chưa nghiêng hẳn về một phía`
        : `còn Bát Tự (${baziAnchor}) chưa xác lập chiều nghiêng riêng trên trục này`;
    const comparisonSummaryVi =
      isTuViSteady && !isGuardedTaiDien
        ? `Phần Tử Vi tại ${copy.tuviScopeVi} nghiêng về ${copy.steadySharedVi}, ${baziNote}.`
        : `Phần Tử Vi tại ${copy.tuviScopeVi} lưu ý ${copy.frictionSharedVi}, ${baziNote}.`;
    const shiftByTopic: Record<GroundedReadingTopic, string> = {
      'ban-than': isTuViSteady
        ? anchorCautionary
          ? `Giữ kỷ luật tự chủ từ ${tuviAnchor} để tiết chế các điểm sao nhạy cảm, đồng thời theo dõi thêm chuyển động Đại Vận bên hệ Bát Tự.`
          : `Giữ nền thuận từ ${tuviAnchor} làm điểm tựa chính để nuôi dưỡng bản lĩnh, đồng thời theo dõi thêm chuyển động Đại Vận bên hệ Bát Tự.`
        : `Ưu tiên hóa giải trực tiếp các điểm cọ xát nội tâm tại ${tuviAnchor} vì phía Bát Tự chưa tạo chiều ngược lại để triệt tiêu áp lực này.`,
      'nghe-nghiep': isTuViSteady
        ? `Tận dụng lợi thế cấu trúc tại ${tuviAnchor} để xây chuyên môn sâu, giữ nhịp rà soát thực tế theo từng chặng vận Bát Tự.`
        : `Chủ động phòng ngừa điểm nghẽn công việc ở ${tuviAnchor} và giữ mốc kiểm chứng rõ thay vì kỳ vọng yếu tố bên ngoài tự hóa giải.`,
      'tai-dien': isTuViSteady && !isGuardedTaiDien
        ? `Phát huy nền tích lũy thuận từ ${tuviAnchor} với kỷ luật quản trị rõ ràng trong khi tiếp tục theo dõi nhịp dẫn khí của Bát Tự.`
        : isGuardedTaiDien
          ? `Giữ chặt kỷ luật giữ của và phòng rò rỉ tài sản nơi ${tuviAnchor} (nơi sát tinh và Hóa Kỵ cùng tác động), tránh mở rộng mạo hiểm trong khi theo dõi nhịp dẫn khí của Bát Tự.`
          : `Ưu tiên giữ khoản dự phòng trước các dao động thu – chi nơi ${tuviAnchor}, tránh mở rộng quá tay khi Bát Tự chưa tạo lực đỡ ngược chiều.`,
      'phu-the': isTuViSteady
        ? `Nuôi dưỡng điểm đồng điệu sẵn có từ ${tuviAnchor}, kết hợp quan sát thực tế tương tác đôi bên theo chuyển vận Bát Tự.`
        : `Chủ động đặt quy ước trao đổi thẳng thắn để hóa giải ma sát tại ${tuviAnchor}, giữ nguyên sự thận trọng đã nêu từ bố cục cung này.`,
      'theo-nam': isTuViSteady
        ? `Tận dụng nhịp thuận của ${tuviAnchor} cho những mục tiêu trọng tâm và bám sát nhịp chuyển thời điểm của Lưu Niên Bát Tự.`
        : `Co gọn hạng mục rủi ro trong phạm vi ${tuviAnchor} và rà kỹ thời điểm triển khai theo Lưu Niên Bát Tự.`,
    };
    return { comparisonSummaryVi, practicalShiftVi: shiftByTopic[topic] };
  }

  // Case C: Both Tử Vi & Bát Tự are conflicting/neutral (neither determined, neither unavailable)
  const bothConflicting = tuviState === 'conflicting' || baziState === 'conflicting';
  const bothByTopic: Record<GroundedReadingTopic, { comparison: string; shift: string }> = {
    'ban-than': {
      comparison: bothConflicting
        ? `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều ghi nhận sắc thái đan xen hai chiều, vừa có sức bật riêng vừa có điểm cần tự rèn kỷ luật.`
        : `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều mang sắc thái mở, chưa nghiêng hẳn về một cực thuận hay nghịch cố định.`,
      shift: `Đọc song hành ${tuviAnchor} và nền Bát Tự (${baziAnchor}) để nhận diện rõ đâu là sở trường nên khuếch đại và đâu là thói quen cần tiết chế.`,
    },
    'nghe-nghiep': {
      comparison: bothConflicting
        ? `Cả ${copy.tuviScopeVi} và ${copy.baziScopeVi} đều đan xen giữa cơ hội mở lối và áp lực điều chỉnh trong đường nghề.`
        : `Cả ${copy.tuviScopeVi} và ${copy.baziScopeVi} đều mở nhiều hướng nghề hơn là bó hẹp vào một khuôn mẫu cố định.`,
      shift: `Kết hợp góc nhìn từ ${tuviAnchor} với nền Bát Tự (${baziAnchor}) để chọn môi trường làm việc phù hợp giai đoạn hiện tại thay vì gán nhãn cứng.`,
    },
    'tai-dien': {
      comparison: bothConflicting
        ? `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều phản ánh thế thu – chi đan xen hai chiều, thành quả phụ thuộc lớn vào kỷ luật quản trị.`
        : `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều giữ sắc thái mở về tích lũy, tùy nhiều vào nhịp dẫn vận và cách quản lý thực tế.`,
      shift: `Đối chiếu nhịp dòng tiền tại ${tuviAnchor} cùng cấu trúc Bát Tự (${baziAnchor}) để phân bổ hợp lý giữa phần tích lũy an toàn và phần đầu tư mở rộng.`,
    },
    'phu-the': {
      comparison: bothConflicting
        ? `Cả ${copy.tuviScopeVi} và ${copy.baziScopeVi} đều cho thấy đời sống tình cảm có cả điểm hút lẫn khác biệt cần thấu hiểu.`
        : `Cả ${copy.tuviScopeVi} và ${copy.baziScopeVi} đều nghiêng về sắc thái mở trong đời sống tình cảm, phụ thuộc nhiều vào cách hai người giữ nhịp đối thoại.`,
      shift: `Đọc song song thế sao ${tuviAnchor} và chi ngày Bát Tự (${baziAnchor}), tập trung xây nền đối thoại thực tế giữa hai người.`,
    },
    'theo-nam': {
      comparison: bothConflicting
        ? `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều cho thấy năm đang xét có cơ hội xen kẽ thử thách tùy từng thời điểm.`
        : `Cả ${copy.tuviScopeVi} lẫn ${copy.baziScopeVi} đều giữ nhịp chuyển động mở trong năm đang xét, cần bám sát từng mốc thời điểm cụ thể.`,
      shift: `Theo dõi sát từng giai đoạn của ${tuviAnchor} cùng chuyển vận Bát Tự (${baziAnchor}) để biết lúc nào nên đẩy tiến độ và lúc nào nên giữ nhịp phòng thủ.`,
    },
  };
  return {
    comparisonSummaryVi: bothByTopic[topic].comparison,
    practicalShiftVi: bothByTopic[topic].shift,
  };
}

function synthesizeTopicCrossCheck(
  topic: GroundedReadingTopic,
  tuviDirection: IndependentDirection,
  baziEval: BaziTopicEval,
  tuviAnchor: string,
  hasTuViRules = true,
  targetYear?: number,
  tuviRules: readonly EvidenceMatchedRule[] = [],
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' = 'nam-phai',
  taiBachVcdMarkVi?: string,
  tuviHasCautionaryDominance = false,
): EvidenceCrossCheck {
  const baseCopy = TOPIC_CROSSCHECK_COPY[topic];
  const copy =
    topic === 'theo-nam' && silo === 'bac-phai-phi-tinh'
      ? { ...baseCopy, tuviScopeVi: 'trục Đại Vận – Lưu Niên' }
      : baseCopy;
  const scopePrepVi =
    topic === 'theo-nam' && Number.isInteger(targetYear)
      ? `trong vận trình năm ${targetYear}`
      : copy.scopePrepVi;
  const baziAnchor = formatBaziAnchorCompact(baziEval.anchorVi);
  const tuviState = classifyTuViEvidenceState(hasTuViRules, tuviDirection, tuviRules);
  const baziState = classifyBaziEvidenceState(baziEval);
  const isCautionaryTaiDien =
    topic === 'tai-dien' &&
    (tuviHasCautionaryDominance || CAUTIONARY_TUVI_ANCHOR_RE.test(tuviAnchor));

  if (!hasTuViRules) {
    const { comparisonSummaryVi, practicalShiftVi } = buildDistinctOpenShiftVi(
      topic,
      'unavailable',
      baziState,
      baziEval,
      tuviAnchor,
      silo,
      tuviHasCautionaryDominance,
    );
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: 'Đọc độc lập hai hệ',
      tuviDirection: 'undetermined',
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi,
      practicalShiftVi,
      baziSourceId: baziEval.sourceId,
      baziSourceVi: baziEval.sourceVi,
      flipConditionVi: baziEval.flipVi,
    };
  }

  if (tuviDirection === 'undetermined' || baziEval.direction === 'undetermined') {
    const { comparisonSummaryVi, practicalShiftVi } = buildDistinctOpenShiftVi(
      topic,
      tuviState,
      baziState,
      baziEval,
      tuviAnchor,
      silo,
      tuviHasCautionaryDominance,
    );
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: baziState === 'unavailable' ? 'Đọc độc lập theo hệ có căn cứ' : 'Đọc song song hai hệ',
      tuviDirection,
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi,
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
          ? `Sự đồng quy giữa ${tuviAnchor} và nền ${baziAnchor} cho phép ưu tiên giữ kỷ luật chuyên môn và tích lũy theo cấu trúc dài hạn thay vì tách nhỏ mục tiêu quá sớm.`
          : `Khi ${tuviAnchor} và nền ${baziAnchor} cùng phát tín hiệu ma sát, cần quản trị rủi ro chặt chẽ, chia nhỏ cam kết nghề nghiệp và giữ phương án dự phòng trước bước ngoặt.`
        : topic === 'phu-the'
          ? tuviDirection === 'steady'
            ? `Điểm đồng thuận từ ${tuviAnchor} và ${baziAnchor} thuận cho việc duy trì nhịp trao đổi minh bạch và nuôi dưỡng điểm chung bền vững.`
            : `Khi ${tuviAnchor} và ${baziAnchor} cùng báo hiệu nguy cơ va chạm, ưu tiên làm chậm nhịp cam kết lớn và thống nhất nguyên tắc xử lý bất đồng từ sớm.`
          : tuviDirection === 'steady'
            ? isCautionaryTaiDien
              ? `Sự tương ứng giữa ${tuviAnchor} và ${baziAnchor} ${scopePrepVi} nhắc giữ kỷ luật bảo toàn vốn và phòng rò rỉ tài sản trước biến động.`
              : `Sự nhất quán giữa ${tuviAnchor} và ${baziAnchor} ${scopePrepVi} hỗ trợ giữ nhịp tích lũy đều đặn theo đúng điều kiện đã nêu.`
            : `Khi ${tuviAnchor} và ${baziAnchor} cùng cảnh báo áp lực hoặc biến động ${scopePrepVi}, ưu tiên giữ khoản dự phòng và rà kỹ giới hạn an toàn trước quyết định khó đảo ngược.`;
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

  const taiBachVcdCustomDiff =
    topic === 'tai-dien' &&
    Boolean(taiBachVcdMarkVi) &&
    tuviDirection === 'friction' &&
    baziEval.direction === 'steady';
  const diff = taiBachVcdCustomDiff
    ? `Tử Vi tại cung Tài Bạch – Điền Trạch ghi nhận thế Vô Chính Diệu có ${taiBachVcdMarkVi} án ngữ giúp giữ nhịp chậm chắc nhưng vẫn nhắc kỷ luật quản trị dòng tiền, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận thế Tài tinh và dụng thần có điểm tựa rõ`
    : tuviDirection === 'steady'
      ? copy.tuviSteadyBaziFrictionVi
      : copy.tuviFrictionBaziSteadyVi;
  const practicalShiftVi =
    topic === 'nghe-nghiep'
      ? tuviDirection === 'steady'
        ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về nền tổ chức ổn định nhưng Bát Tự (${baziAnchor}) ghi nhận điểm phá cách hoặc hình/xung ở nguyệt lệnh, nên phần gợi ý hạ nhịp các cam kết nghề khó đảo ngược và kiểm chứng độ bền thực tế trước khi mở rộng quy mô thay vì dựa trọn vào chiều thuận của Tử Vi.`
        : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý nhịp lên xuống nhưng Bát Tự (${baziAnchor}) lại cho thấy nguyệt lệnh thành cách có trật tự, nên phần gợi ý không thu hẹp hoàn toàn cơ hội mà thử nghiệm theo từng chặng ngắn có mốc rà soát rõ để dung hòa hai tín hiệu trái chiều.`
      : topic === 'phu-the'
        ? tuviDirection === 'steady'
          ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về khả năng tìm tiếng nói chung nhưng Bát Tự (${baziAnchor}) ghi nhận hình/xung hoặc lệch nhịp tại cung phối ngẫu, nên phần gợi ý không mặc định mọi khâu sinh hoạt đều êm xuôi mà trì hoãn cam kết khó đảo ngược cho tới khi hai bên kiểm chứng cách giải quyết mâu thuẫn thực tế.`
          : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý dễ bất đồng nhưng Bát Tự (${baziAnchor}) lại cho thấy cung phối ngẫu yên ổn và trợ dụng thần, nên phần gợi ý tránh kết luận bi quan một chiều mà tách rõ điểm dễ cọ xát để đối thoại có ranh giới thay vì đóng lại khả năng đồng hành.`
        : tuviDirection === 'steady'
          ? isCautionaryTaiDien
            ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) đòi hỏi kỷ luật giữ của và Bát Tự (${baziAnchor}) cũng nêu điểm cần dè chừng ${scopePrepVi}, nên rà kỹ điều kiện thực tế trước khi xuất vốn lớn.`
            : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về nền ổn định nhưng Bát Tự (${baziAnchor}) lại nêu điểm cần dè chừng ${scopePrepVi}, nên kiểm chứng điều kiện thực tế trước khi cam kết lớn thay vì chỉ dựa vào một hệ.`
          : taiBachVcdCustomDiff
            ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) ghi nhận thế Vô Chính Diệu có ${taiBachVcdMarkVi} giữ nhịp chậm chắc nhưng vẫn nhắc kỷ luật dòng tiền, còn Bát Tự (${baziAnchor}) lại có điểm tựa ${scopePrepVi}, nên ưu tiên tích lũy từng bước có kiểm soát thanh khoản.`
            : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý áp lực hoặc biến động nhưng Bát Tự (${baziAnchor}) lại có điểm tựa ${scopePrepVi}, không cần kết luận bi quan một chiều mà giữ ranh giới kiểm soát theo từng bước ngắn.`;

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
  if (!starNames) return `cung ${palace.palaceName} ở ${palace.branchVi}`;
  return starNames.includes('(')
    ? `cung ${palace.palaceName} ở ${palace.branchVi} với ${starNames}`
    : `cung ${palace.palaceName} ở ${palace.branchVi} (${starNames})`;
}

const TAN_BIEN_BRANCHES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

/**
 * Tân Biên §8.29 canonical Phá Toái placement from lunar birth year branch:
 * - Tý(0)/Mão(3)/Ngọ(6)/Dậu(9) -> Tỵ (5)
 * - Sửu(1)/Thìn(4)/Mùi(7)/Tuất(10) -> Sửu (1)
 * - Dần(2)/Tỵ(5)/Thân(8)/Hợi(11) -> Dậu (9)
 */
function getTanBienPhaToaiBranchIndex(lunarYearBranchVi: string | undefined): number | undefined {
  if (!lunarYearBranchVi) return undefined;
  const idx = TAN_BIEN_BRANCHES_VI.indexOf(
    lunarYearBranchVi.trim() as (typeof TAN_BIEN_BRANCHES_VI)[number],
  );
  if (idx < 0) return undefined;
  return ([5, 1, 9] as const)[idx % 3];
}

function normalizeNamPhaiPhaToaiPalaces(
  palaces: readonly TopicPalaceInput[],
  lunarYearBranchVi: string | undefined,
): readonly TopicPalaceInput[] {
  const expectedIdx = getTanBienPhaToaiBranchIndex(lunarYearBranchVi);
  if (expectedIdx === undefined) return palaces;
  let existingStar: TopicPalaceInput['minorStars'][number] | undefined;
  let alreadyCorrect = false;
  let hasMisplaced = false;
  for (const p of palaces) {
    const found = p.minorStars.find((s) => s.name === 'Phá Toái');
    if (found) {
      existingStar = found;
      if (p.branchIndex === expectedIdx) alreadyCorrect = true;
      else hasMisplaced = true;
    }
  }
  if (!existingStar || (alreadyCorrect && !hasMisplaced)) return palaces;
  return palaces.map((p) => {
    const filtered = p.minorStars.filter((s) => s.name !== 'Phá Toái');
    if (p.branchIndex === expectedIdx) {
      return { ...p, minorStars: [...filtered, existingStar!] };
    }
    return filtered.length !== p.minorStars.length ? { ...p, minorStars: filtered } : p;
  });
}

function formatSiloDisplayNameVi(silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh'): string {
  if (silo === 'toan-thu') return 'Tử Vi Đẩu Số Toàn Thư';
  if (silo === 'bac-phai-phi-tinh') return 'Bắc Phái Phi Tinh Tứ Hóa';
  return 'Nam Phái';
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

function buildCleanPalaceBlockers(
  palace: TopicPalaceInput,
  topicLabel: string,
  palacesByBranch: readonly TopicPalaceInput[] = [],
): { blockers: EvidenceBlockedRule[]; abstentionReasonVi: string } {
  const raw = buildPalaceBlockers(palace, topicLabel);
  const majors = getDirectMajorStars(palace);
  const isVcd = palace.voChinhDieu || majors.length === 0;
  const reasons: string[] = [];

  if (isVcd) {
    const vcd = evaluateVcdPalaceStructure(palace, palacesByBranch, formatBrightnessVi);
    reasons.push(vcd.structuralSummaryVi);
  } else {
    const marks: string[] = [];
    if (palace.tuanTrung) marks.push('Tuần Trung');
    if (palace.trietLo) marks.push('Triệt Lộ');
    const kyHost = findHoaKyHost(palace);
    const hasKinh = [...palace.majorStars, ...palace.minorStars].some((s) => s.name === 'Kình Dương');
    const starText = majors.map(formatStarLabel).join(' – ');
    const conds: string[] = [];
    if (marks.length > 0) conds.push(`${marks.join(' và ')} án ngữ`);
    if (hasKinh) conds.push('Kình Dương đồng cung');
    if (kyHost) conds.push(`${formatHoaKySubject(kyHost)} đồng cung`);
    if (conds.length > 0) {
      reasons.push(
        `Cung ${palace.palaceName} (${palace.branchVi}) có ${starText} đi cùng ${conds.join(', ')} nên cần luận tổng hợp theo thế điều tiết toàn trục thay vì tách đơn lẻ.`,
      );
    } else {
      reasons.push(
        `Cung ${palace.palaceName} (${palace.branchVi}) có ${starText}, cần đọc tổng hợp theo độ sáng và lực hội chiếu tam phương tứ chính cho ${topicLabel}.`,
      );
    }
  }

  const abstentionReasonVi = reasons
    .join(' ')
    .replace(/bị\s+chặn\s+không\s+áp\s+dụng/gi, 'cần luận phối hợp tổng hợp')
    .replace(/quy\s+tắc\s+(?:đơn\s+thủ|đồng\s+cung)\s+yêu\s+cầu/gi, 'thế sao này cần xét kèm');
  const blockers: EvidenceBlockedRule[] = raw.blockers.map((b) => ({
    ...b,
    reasonVi: abstentionReasonVi,
  }));
  return { blockers, abstentionReasonVi };
}

function sanitizeConsumerRuleText(raw: string): string {
  return raw
    .replace(/\s*\((?:theo\s+|tại\s+|ở\s+)?mục\s+(?:III\.)?\d+(?:\.\d+)*(?:[\/–-]\d+(?:\.\d+)*)?(?:\s+và\s+\d+(?:\.\d+)*)?[^)]*\)/gi, '')
    .replace(/\s*\(L\d+(?:[–-]\d+)?(?:,\s*L\d+(?:[–-]\d+)?)*\)/g, '')
    .replace(/\bmục\s+(?:III\.)?\d+(?:\.\d+)+/gi, 'nhánh đối chiếu riêng')
    .replace(/\(chặn an toàn nội dung\)/gi, '')
    .replace(/(?:theo|do)\s+rào chắn an toàn nội dung/gi, 'theo nguyên tắc phân tách vị trí')
    .replace(/\bNguồn ghi nhận\s+/g, 'Bố cục sao mở ra ')
    .replace(/\bNguồn đánh giá\s+/g, 'Cấu trúc sao cho thấy ')
    .replace(/\bNguồn mô tả\s+/g, 'Thế sao khắc họa ')
    .replace(/\bNguồn lưu ý\s+/g, 'Bố cục này lưu ý ')
    .replace(/\bNguồn nhận xét\s+/g, 'Thế sao cho thấy ')
    .replace(/\bNguồn nêu\s+/g, 'Cấu trúc sao nêu rõ ')
    .replace(/\bNguồn gợi mở\s+/g, 'Thế sao gợi mở ')
    .replace(/\bNguồn gợi hướng\s+/g, 'Thế sao gợi hướng ')
    .replace(/\bNguồn gợi\s+/g, 'Thế sao gợi ')
    .replace(/\bNguồn xếp\s+/g, 'Vị thế sao xếp ')
    .replace(/\bNguồn nhấn mạnh\s+/g, 'Điểm nhấn của bố cục là ')
    .replace(/\bNguồn nhấn vào\s+/g, 'Điểm nhấn của thế sao nằm ở ')
    .replace(/\bNguồn nhấn\s+/g, 'Điểm nhấn của thế sao là ')
    .replace(/\bNguồn xem\s+/g, 'Thế sao xem ')
    .replace(/\bNguồn gắn\s+/g, 'Thế sao gắn ')
    .replace(/\bNguồn nhắc\s+/g, 'Thế sao nhắc ')
    .replace(/\bNguồn bàn\s+/g, 'Thế sao bàn ')
    .replace(/\bNguồn liên hệ\s+/g, 'Thế sao liên hệ ')
    .replace(/\bnguồn ghi nhận\s+/g, 'thế sao mở ra ')
    .replace(/\bnguồn đánh giá\s+/g, 'bố cục cho thấy ')
    .replace(/\bnguồn mô tả\s+/g, 'thế sao khắc họa ')
    .replace(
      /khả năng nắm bắt cơ hội tạo thu nhập nhanh nhưng đi kèm (?:biên độ|độ rộng) biến động lớn, dễ tăng giảm mạnh giữa các giai đoạn/giu,
      'biến động bất ngờ và lối đột phá phi truyền thống, đi kèm rủi ro hao hụt cao nếu thiếu kỷ luật giữ vốn gốc',
    )
    .replace(/\(\s*Bất\s*\)/g, '(Bất đắc địa)')
    .replace(/\(\s*Lợi\s*\)/g, '(Lợi địa)')
    .replace(
      /(tại\s+cung\s+[^\n.,;:()]{2,22})\s+tại\s+(?:chi\s+)?(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)(?![\p{L}\p{N}])/giu,
      '$1 ($2)',
    )
    .replace(/\s+\./g, '.')
    .replace(/\s+,/g, ',')
    .replace(/  +/g, ' ')
    .trim();
}

function sanitizeTuViRuleProse(rule: EvidenceMatchedRule): EvidenceMatchedRule {
  if (rule.system !== 'tuvi-nam-phai') return rule;
  return {
    ...rule,
    meaningVi: sanitizeConsumerRuleText(rule.meaningVi),
    ...(rule.practicalCueVi ? { practicalCueVi: sanitizeConsumerRuleText(rule.practicalCueVi) } : {}),
    flipConditionVi: sanitizeConsumerRuleText(rule.flipConditionVi),
  };
}

const BASE_EXPANDED_TOPIC_HELPER_KIT: ExpandedTopicHelperKit = createDefaultExpandedTopicHelperKit();
const EXPANDED_TOPIC_HELPER_KIT: ExpandedTopicHelperKit = {
  ...BASE_EXPANDED_TOPIC_HELPER_KIT,
  buildPalaceBlockers: (palace, topicLabelForAbstention) =>
    buildCleanPalaceBlockers(palace, topicLabelForAbstention),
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

  // 2. Normalize Phá Toái per Tân Biên §8.29 for Nam Phái before collecting/matching rules
  const effectivePalaces =
    chart.silo === 'nam-phai'
      ? normalizeNamPhaiPhaToaiPalaces(chart.palacesByBranch, chart.lunarYearBranchVi)
      : chart.palacesByBranch;
  const effectiveChart: TopicChartInput =
    effectivePalaces === chart.palacesByBranch
      ? chart
      : { ...chart, palacesByBranch: effectivePalaces };
  const expectedPhaToaiBranchIdx =
    chart.silo === 'nam-phai' ? getTanBienPhaToaiBranchIndex(chart.lunarYearBranchVi) : undefined;
  const expectedPhaToaiBranchVi =
    expectedPhaToaiBranchIdx !== undefined ? TAN_BIEN_BRANCHES_VI[expectedPhaToaiBranchIdx] : undefined;
  const siloLabelVi = formatSiloDisplayNameVi(chart.silo);
  if (topic === 'theo-nam' && chart.silo === 'bac-phai-phi-tinh') {
    tuviAnchor = 'trục Đại Vận – Lưu Niên';
  }

  // 2b. Collect topic palaces + enforce Nam Phái silo gate before matching Tân Biên rules
  if (topic === 'phu-the' || topic === 'nghe-nghiep') {
    const palace = effectiveChart.palacesByBranch.find((p) => p.palaceName === palaceName);
    if (!palace) {
      const abstentionReasonVi = `Chưa có dữ kiện cung ${palaceName} trong lá số nên không đủ căn cứ luận ${topicLabelVi}.`;
      focusPalaces = [palaceName];
      tuviFacts = [];
      tuviRules = [];
      preBlockers = [
        {
          ruleId: `ABSTAIN-MISSING-PALACE-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'no_verified_rule',
          reasonVi: abstentionReasonVi,
          status: 'abstained',
        },
      ];
      tuviAbstentionReasonVi = abstentionReasonVi;
    } else {
      const { facts: palaceFacts, palaceFactId, factIdByStarName, hoaKyFactId } = collectPalaceFacts(palace);
      focusPalaces = [palaceName];

      if (effectiveChart.silo !== 'nam-phai') {
        const abstentionReasonVi = `Hệ thống đối chiếu Nam Phái không áp dụng cho cung ${palaceName} khi lá số đang đặt ở hệ phái ${siloLabelVi}; giữ nguyên phần luận Bát Tự độc lập.`;
        tuviFacts = palaceFacts;
        tuviRules = [];
        preBlockers = [
          {
            ruleId: `BLOCK-SILO-${topic.toUpperCase()}`,
            system: 'tuvi-nam-phai',
            palace: palaceName,
            blockerCode: 'non_nam_phai_silo',
            reasonVi: abstentionReasonVi,
            status: 'blocked',
          },
        ];
        tuviAbstentionReasonVi = abstentionReasonVi;
      } else {
        const extracted = topic === 'nghe-nghiep'
          ? extractQuanLocTuViRules(palace, effectiveChart.palacesByBranch, palaceFactId, factIdByStarName, hoaKyFactId, effectiveChart.thanBranch)
          : extractPhuTheTuViRules(palace, effectiveChart.palacesByBranch, palaceFactId, factIdByStarName, hoaKyFactId);
        tuviFacts = [...palaceFacts, ...extracted.extraFacts];
        tuviRules = extracted.rules;
        extraAllowedSourceIds = extracted.extraAllowedSourceIds;
        if (tuviRules.length === 0) {
          const built = buildCleanPalaceBlockers(palace, abstentionTopicLabel, effectiveChart.palacesByBranch);
          preBlockers = built.blockers;
          tuviAbstentionReasonVi = built.abstentionReasonVi;
        } else {
          tuviAnchor = describeTuViAnchor(palace, tuviRules);
        }
      }
    }
  } else {
    // Expanded topics: 'ban-than', 'tai-dien', 'theo-nam'
    const extracted =
      topic === 'ban-than'
        ? extractBanThanEvidence(effectiveChart, EXPANDED_TOPIC_HELPER_KIT)
        : topic === 'tai-dien'
          ? extractTaiDienEvidence(effectiveChart, EXPANDED_TOPIC_HELPER_KIT)
          : extractTheoNamEvidence(effectiveChart, EXPANDED_TOPIC_HELPER_KIT);

    tuviFacts = extracted.facts;
    focusPalaces = extracted.focusPalaces;

    if (effectiveChart.silo !== 'nam-phai') {
      const scopeNameVi =
        topic === 'theo-nam' && effectiveChart.silo === 'bac-phai-phi-tinh'
          ? 'trục Đại Vận – Lưu Niên'
          : palaceName;
      const abstentionReasonVi = `Hệ thống đối chiếu Nam Phái không áp dụng cho ${scopeNameVi} khi lá số đang đặt ở hệ phái ${siloLabelVi}; giữ nguyên phần luận Bát Tự độc lập.`;
      tuviRules = [];
      preBlockers = [
        {
          ruleId: `BLOCK-SILO-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'non_nam_phai_silo',
          reasonVi: abstentionReasonVi,
          status: 'blocked',
        },
      ];
      tuviAbstentionReasonVi = abstentionReasonVi;
      if (extracted.tuviAnchorVi) {
        tuviAnchor = refineTuViAnchorWithMajorStars(topic, extracted.tuviAnchorVi, effectivePalaces);
      }
    } else {
      tuviRules = extracted.rules;
      preBlockers = extracted.blockers;
      extraAllowedSourceIds = extracted.extraAllowedSourceIds;
      tuviAbstentionReasonVi = extracted.abstentionReasonVi;
      tuviAnchor = refineTuViAnchorWithMajorStars(topic, extracted.tuviAnchorVi, effectivePalaces);
    }
  }

  // Belt-and-suspenders DQ1 guard: drop any Nam Phái Phá Toái rule firing on a palace whose branch != Tân Biên §8.29
  if (expectedPhaToaiBranchVi) {
    tuviRules = tuviRules.filter((r) => {
      if (!/phá toái|pha-toai/i.test(`${r.ruleId} ${r.term}`)) return true;
      const rulePalace = effectivePalaces.find((p) => p.palaceName === r.palace);
      return !rulePalace || rulePalace.branchVi === expectedPhaToaiBranchVi;
    });
  }

  tuviRules = tuviRules.map(sanitizeTuViRuleProse);

  // Part 1 Core: optionally attach up to 1–2 matched AUXILIARY_RULES_DATA entries for active Nam Phái packets
  if (
    effectiveChart.silo === 'nam-phai' &&
    chart.hourKnown &&
    (topic as string) !== 'tat-ach' &&
    topic !== 'theo-nam' &&
    tuviRules.length > 0 &&
    preBlockers.length === 0
  ) {
    const auxTopicConfig: Partial<Record<
      GroundedReadingTopic,
      { palaces: readonly string[]; curatedSections: ReadonlySet<string> }
    >> = {
      'ban-than': {
        palaces: ['Phúc Đức'],
        curatedSections: new Set(['6.1.43']),
      },
      'nghe-nghiep': {
        palaces: ['Quan Lộc'],
        curatedSections: new Set(['8.17', '8.20', '8.23', '8.24', '8.34', '8.35', '8.40', '8.41', '8.42']),
      },
      'tai-dien': {
        palaces: ['Tài Bạch', 'Điền Trạch'],
        curatedSections: new Set(['7.23', '12.17', '12.20', '12.21', '12.41', '12.43', '12.44', '12.50', '12.51']),
      },
      'phu-the': {
        palaces: ['Phu Thê'],
        curatedSections: new Set(['14.48']),
      },
    };
    const cfg = auxTopicConfig[topic];
    if (cfg) {
      const existingSections = new Set(tuviRules.map((r) => r.section.replace(/^II\./, '')));
      const existingRuleIds = new Set(tuviRules.map((r) => r.ruleId));
      const existingSourceSet = new Set([...tuviRules.map((r) => r.sourceId), ...extraAllowedSourceIds]);
      const existingFactIds = new Set(tuviFacts.map((f) => f.factId));
      const byBranch = new Map<number, TopicPalaceInput>();
      for (const p of effectivePalaces) byBranch.set(p.branchIndex, p);
      const normIdx = (idx: number): number => ((idx % 12) + 12) % 12;
      const normalizeAuxAlias = (name: string): string => {
        const t = name.trim();
        if (t === 'Tả Phù') return 'Tả Phụ';
        if (t === 'Thiên Hỷ') return 'Thiên Hỉ';
        if (t === 'Thiên Diêu') return 'Thiên Riêu';
        return t;
      };
      const palaceFactsCache = new Map<number, PalaceFactsBundle>();
      const getCachedPalaceFacts = (p: TopicPalaceInput): PalaceFactsBundle => {
        let cached = palaceFactsCache.get(p.branchIndex);
        if (!cached) {
          cached = collectPalaceFacts(p);
          palaceFactsCache.set(p.branchIndex, cached);
        }
        return cached;
      };

      let attachedCount = 0;
      for (const focusName of cfg.palaces) {
        if (attachedCount >= 2) break;
        const targetPalace = effectivePalaces.find((p) => p.palaceName === focusName);
        if (!targetPalace || targetPalace.tuanTrung || targetPalace.trietLo) continue;

        const auxMatches = matchAuxiliaryRulesForPalace(targetPalace, effectivePalaces);
        for (const r of auxMatches) {
          if (attachedCount >= 2) break;
          if (!cfg.curatedSections.has(r.section)) continue;
          if (existingSections.has(r.section)) continue;
          const ruleId = `TB-AUX-${r.section}`;
          if (existingRuleIds.has(ruleId)) continue;
          const sourceId = `TB-II.${r.section}`;
          if (!existingSourceSet.has(sourceId) && existingSourceSet.size >= 10) continue;
          if (
            expectedPhaToaiBranchVi &&
            r.stars.includes('Phá Toái') &&
            targetPalace.branchVi !== expectedPhaToaiBranchVi
          ) {
            continue;
          }

          const rawScope = (r as { scope?: 'tam_hop' | 'tam_phuong' }).scope;
          const scopePalaces: TopicPalaceInput[] = [targetPalace];
          if (rawScope === 'tam_hop' || rawScope === 'tam_phuong') {
            const th1 = byBranch.get(normIdx(targetPalace.branchIndex + 4));
            const th2 = byBranch.get(normIdx(targetPalace.branchIndex + 8));
            if (th1) scopePalaces.push(th1);
            if (th2) scopePalaces.push(th2);
          }
          if (rawScope === 'tam_phuong') {
            const xc = byBranch.get(normIdx(targetPalace.branchIndex + 6));
            if (xc) scopePalaces.push(xc);
          }

          const ruleFactIds: string[] = [];
          const newFactsForRule: EvidenceFact[] = [];
          const targetBundle = getCachedPalaceFacts(targetPalace);
          if (!existingFactIds.has(targetBundle.palaceFactId)) {
            const pf = targetBundle.facts.find((f) => f.factId === targetBundle.palaceFactId);
            if (pf) newFactsForRule.push(pf);
          }
          ruleFactIds.push(targetBundle.palaceFactId);

          for (const reqStar of r.stars) {
            const reqKey = normalizeAuxAlias(reqStar);
            let matchedStarFactId: string | undefined;
            for (const sp of scopePalaces) {
              const allSpStars = [...sp.majorStars, ...sp.minorStars];
              const resident = allSpStars.find((s) => normalizeAuxAlias(s.name) === reqKey);
              if (!resident) continue;
              const spBundle = getCachedPalaceFacts(sp);
              const candidateFid =
                reqKey === 'Hóa Kỵ' && spBundle.hoaKyFactId
                  ? spBundle.hoaKyFactId
                  : spBundle.factIdByStarName.get(resident.name) ??
                    spBundle.factIdByStarName.get(reqStar);
              if (candidateFid) {
                matchedStarFactId = candidateFid;
                if (!existingFactIds.has(candidateFid)) {
                  const sf = spBundle.facts.find((f) => f.factId === candidateFid);
                  if (sf) newFactsForRule.push(sf);
                }
                if (!existingFactIds.has(spBundle.palaceFactId)) {
                  const spf = spBundle.facts.find((f) => f.factId === spBundle.palaceFactId);
                  if (spf && !newFactsForRule.some((f) => f.factId === spf.factId)) {
                    newFactsForRule.push(spf);
                  }
                }
                break;
              }
            }
            if (matchedStarFactId && !ruleFactIds.includes(matchedStarFactId)) {
              ruleFactIds.push(matchedStarFactId);
            }
          }

          for (const nf of newFactsForRule) {
            if (!existingFactIds.has(nf.factId)) {
              existingFactIds.add(nf.factId);
              tuviFacts.push(nf);
            }
          }

          const localStarNames = new Set(
            [...targetPalace.majorStars, ...targetPalace.minorStars].map((s) => normalizeAuxAlias(s.name)),
          );
          const localMatchedStars = r.stars.filter((s) => localStarNames.has(normalizeAuxAlias(s)));
          const placementVi =
            localMatchedStars.length > 0
              ? describePalacePlacement(
                  targetPalace,
                  localMatchedStars.map((s) => {
                    const actual = [...targetPalace.majorStars, ...targetPalace.minorStars].find(
                      (st) => normalizeAuxAlias(st.name) === normalizeAuxAlias(s),
                    );
                    return actual?.name ?? s;
                  }),
                )
              : `Cung ${targetPalace.palaceName} (${targetPalace.branchVi}) hội đủ tổ hợp ${r.stars.join(', ')} qua tam phương tương chiếu.`;

          const scopeCondition =
            rawScope === 'tam_phuong'
              ? `${r.stars.join(', ')} hội trong tam phương tứ chính của cung ${targetPalace.palaceName} (${targetPalace.branchVi})`
              : rawScope === 'tam_hop'
                ? `${r.stars.join(', ')} hội trong tam hợp của cung ${targetPalace.palaceName} (${targetPalace.branchVi})`
                : `${r.stars.join(', ')} cùng hiện diện tại cung ${targetPalace.palaceName} (${targetPalace.branchVi})`;

          const attachedRule = sanitizeTuViRuleProse({
            ruleId,
            system: 'tuvi-nam-phai',
            section: `II.${r.section}`,
            sourceId,
            sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${r.section}`,
            palace: r.palace,
            term: r.stars.join(' – '),
            conditionVi: scopeCondition,
            placementVi,
            flipConditionVi: buildFlipCondition(
              `chỉ giữ nguyên khi tổ hợp ${r.stars.join(', ')} hội đủ tại trục cung ${targetPalace.palaceName}`,
            ),
            meaningVi: r.text,
            direction: 'undetermined',
            status: 'matched',
            factIds: ruleFactIds,
          });

          tuviRules.push(attachedRule);
          existingSections.add(r.section);
          existingRuleIds.add(ruleId);
          existingSourceSet.add(sourceId);
          attachedCount++;
        }
      }
    }
  }

  const allFacts: EvidenceFact[] = [...tuviFacts, ...baziFacts];
  const hasMatchedTuViRule = tuviRules.length > 0;
  const tuviDirection: IndependentDirection = hasMatchedTuViRule
    ? aggregateTuViDirection(tuviRules)
    : 'undetermined';
  const matchedRules: EvidenceMatchedRule[] = [...tuviRules];
  const blockedOrAbstained: EvidenceBlockedRule[] = [...preBlockers];
  const tuviSources = new Set<string>(
    hasMatchedTuViRule
      ? [...tuviRules.map((r) => r.sourceId), ...extraAllowedSourceIds]
      : [],
  );
  const baziSources = new Set<string>();
  let crossCheck: EvidenceCrossCheck | null = null;
  let hasDeterminedBazi = false;

  // Independent Bát Tự un-gating: ALWAYS evaluate Bát Tự (Tử Bình Chân Thuyên + Cùng Thông Bảo Giám)
  // whenever hourKnown && valid 4-pillar Bát Tự exists — even if Tử Vi has 0 matched rules or non-Nam-Phái silo!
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
          summaryVi: `Phần Bát Tự cho ${TOPIC_CROSSCHECK_COPY[topic].questionVi} đang tạm chưa mở đối chiếu vì chờ hoàn tất đối chiếu nguyên văn Tử Bình Chân Thuyên.`,
          anchorVi: 'tứ trụ gốc (chờ đối chiếu nguyên văn)',
          sourceId: '',
          sourceVi: '',
          flipVi: 'Điều kiện đổi: chỉ mở đối chiếu Bát Tự sau khi hoàn tất đối chiếu nguyên văn Tử Bình Chân Thuyên.',
          factIds: [],
          pendingSourceAudit: true,
        }
      : rawBaziEval;
    const taiBachVcdMarkVi = (() => {
      if (topic !== 'tai-dien') return undefined;
      const tb = effectivePalaces.find((p) => p.palaceName === 'Tài Bạch');
      if (!tb) return undefined;
      const isVcd = tb.voChinhDieu || getDirectMajorStars(tb).length === 0;
      if (!isVcd || (!tb.tuanTrung && !tb.trietLo)) return undefined;
      return tb.tuanTrung && tb.trietLo
        ? 'Tuần Trung và Triệt Lộ'
        : tb.tuanTrung
          ? 'Tuần Trung'
          : 'Triệt Lộ';
    })();
    const taiBachCautionaryDominance =
      topic === 'tai-dien' &&
      hasCautionaryPalaceStars(effectivePalaces.find((p) => p.palaceName === 'Tài Bạch'));
    crossCheck = synthesizeTopicCrossCheck(
      topic,
      tuviDirection,
      baziEval,
      tuviAnchor,
      hasMatchedTuViRule,
      annualTargetYear,
      tuviRules,
      chart.silo,
      taiBachVcdMarkVi,
      taiBachCautionaryDominance,
    );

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
      // Preserve backward-compatible packet.matchedRules === [] when Tử Vi abstains on v1 draft pipeline,
      // while full independent Bát Tự evaluation is always exposed on packet.crossCheck for ReadingDocumentV2.
      if (hasMatchedTuViRule) {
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
      }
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
      hasMatchedTuViRule,
      hasDeterminedBazi,
      ...(!hasMatchedTuViRule && tuviAbstentionReasonVi ? { abstentionReasonVi: tuviAbstentionReasonVi } : {}),
      missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
    },
  };
}
