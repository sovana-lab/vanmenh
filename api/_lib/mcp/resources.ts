/**
 * Static, Zero-PII Curated Classical Corpus Resource Resolver for MCP v2.
 * Serves ONLY audited classical excerpts and clean curated rule entries via:
 *   - vanmenh://excerpts/{id}
 *   - vanmenh://rules/{id}
 *
 * Strictly blocks medical Tật Ách (II.11.*), ambiguous blocked rules (II.13.3.46, II.7.31),
 * missing classical sources (III.3.2.16–18), raw internal KB entries (VM-*, KBR-*),
 * query params, path traversal, and birth-date URI segments.
 */
import { isBlockedCorpusId } from '../../../shared/contracts/corpusRegistry.js';
import {
  GROUNDED_READING_TOPICS,
  type SourceExcerpt,
} from '../../../shared/contracts/groundedReadingTypes.js';
import { auxiliaryRules, type AuxiliaryRule } from '../../../shared/engine/rules/auxiliaryRules.js';
import { WAVE3_CURATED_EXCERPTS, type CuratedExcerptDef } from '../readingSourceExcerptsWave3.js';
import {
  retrieveVerifiedSupportingExcerptsSync,
  sanitizeSupportingExcerptText,
} from '../readingSourceRetriever.js';
import { tanBienIndex } from '../tanBien.js';

export interface McpStaticResourceEntry {
  readonly uri: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly mimeType: 'application/json';
}

export interface CuratedExcerptResourcePayload {
  readonly kind: 'excerpt';
  readonly uri: string;
  readonly excerptId: string;
  readonly sourceId: string;
  readonly system: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topics: readonly string[];
  readonly excerptVi: string;
  readonly verified: true;
  readonly staticZeroPii: true;
}

export interface CuratedRuleResourcePayload {
  readonly kind: 'rule';
  readonly uri: string;
  readonly ruleId: string;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly palace?: string;
  readonly scope?: string;
  readonly stars?: readonly string[];
  readonly textVi: string;
  readonly verified: true;
  readonly staticZeroPii: true;
}

export type CuratedResourcePayload = CuratedExcerptResourcePayload | CuratedRuleResourcePayload;

export type ReadCuratedResourceResult =
  | {
      readonly ok: true;
      readonly contents: readonly [
        {
          readonly uri: string;
          readonly mimeType: 'application/json';
          readonly text: string;
        },
      ];
      readonly data: CuratedResourcePayload;
    }
  | {
      readonly ok: false;
      readonly code: 'INVALID_URI' | 'FORBIDDEN_RESOURCE' | 'NOT_FOUND';
      readonly rpcCode: number;
      readonly message: string;
    };

const VALID_RESOURCE_URI_RE = /^vanmenh:\/\/(excerpts|rules)\/([A-Za-z0-9._-]+)$/;
const BIRTH_DATE_SEGMENT_RE = /(?:^|[^0-9])(?:19\d{2}|20\d{2}|2100)-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:$|[^0-9])/;
const COMPACT_DATE_SEGMENT_RE = /^(?:19\d{2}|20\d{2}|2100)(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/;

const EXTRA_BLOCKED_ID_PATTERNS: readonly RegExp[] = [
  /^(?:II[-_.]13[-_.]3[-_.]46|II[-_.]7[-_.]31|(?:III[-_.])?3[-_.]2[-_.]1[678])(?:$|[-_.])/i,
  /^II[-_.]11(?:$|[-_.])/i,
  /^11[-_.][12](?:$|[-_.])/i,
  /^(?:VM|KBR)[-_.]|^(?:VM|KBR)$/i,
  /vanmenh[-_.]?rules/i,
  /^(?:BP[-_.]PHI[-_.](?:(?:LNC|COL)[-_.]?)?)?TAT(?:[-_.]?ACH)?(?:$|[-_.])/i,
];

export function isBlockedResourceId(rawId: string): boolean {
  const id = rawId.trim();
  if (!id) return true;
  const bases = [
    id,
    id.replace(/[_-]+/g, '.'),
    id.replace(/[_.]+/g, '-'),
  ];
  const candidateSet = new Set<string>();
  for (const base of bases) {
    if (!base) continue;
    candidateSet.add(base);
    const withoutEx = base.replace(/^EX[-_.]/i, '');
    if (withoutEx) candidateSet.add(withoutEx);
    const withoutSchoolPrefix = withoutEx.replace(/^(?:TB|TT|BP|DTS)[-_.]/i, '');
    if (withoutSchoolPrefix) {
      candidateSet.add(withoutSchoolPrefix);
      const withoutReversedEx = withoutSchoolPrefix.replace(/^EX[-_.]/i, '');
      if (withoutReversedEx) candidateSet.add(withoutReversedEx);
    }
  }
  const candidates = [...candidateSet];
  if (candidates.some((candidate) => isBlockedCorpusId(candidate))) {
    return true;
  }
  return EXTRA_BLOCKED_ID_PATTERNS.some((re) => candidates.some((candidate) => re.test(candidate)));
}

interface CuratedMultischoolRuleDef {
  readonly ruleId: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly palace?: string;
  readonly scope: string;
  readonly stars?: readonly string[];
  readonly textVi: string;
}

const TOAN_THU_LABEL = 'Tử Vi Đẩu Số Toàn Thư';
const BAC_PHAI_LABEL = 'Bắc Phái Phi Tinh Tứ Hóa';
const BAZI_DTS_LABEL = 'Đích Thiên Tủy & Tử Bình Chân Thuyên';
const BAZI_CTBG_LABEL = 'Cùng Thông Bảo Giám & Đích Thiên Tủy';

const CURATED_MULTISCHOOL_RULES: readonly CuratedMultischoolRuleDef[] = [
  // --- Tử Vi Đẩu Số Toàn Thư (TT-*, 20 entries) ---
  {
    ruleId: 'TT-Q1-CACH-CUC',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Tổng cương Cách Cục & Đẩu Số Cốt Tủy Phú',
    scope: 'toan-thu',
    textVi:
      'Luận cách cục trong Toàn Thư lấy tam phương tứ chính quanh Mệnh làm gốc, đối chiếu độ sáng Miếu–Vượng–Đắc–Bất đắc địa–Hãm của chính tinh cùng cát tinh hội hợp, đồng thời kiểm tra Tuần–Triệt và sát tinh phá cách trước khi định mức độ thành cách.',
  },
  {
    ruleId: 'TT-Q1-NHAT-NGUYET',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Nhật Nguyệt đồng cung & Nhật Nguyệt tịnh minh',
    palace: 'Mệnh',
    scope: 'toan-thu',
    stars: ['Thái Dương', 'Thái Âm'],
    textVi:
      'Thế Nhật Nguyệt đồng cung tại Sửu hoặc Mùi (cùng các thế Nhật Nguyệt tịnh minh, chiếu bích) cần phân biệt rành mạch độ sáng của Thái Dương và Thái Âm: Sửu cung ánh sáng còn ẩn tàng nên thiên về nội liễm, rèn giũa lâu dài trước khi phát huy tầm đảm đương.',
  },
  {
    ruleId: 'TT-Q1-TU-PHU',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Tử Phủ đồng cung (Dần–Thân) & Tử Phủ Triều Viên',
    palace: 'Mệnh',
    scope: 'toan-thu',
    stars: ['Tử Vi', 'Thiên Phủ'],
    textVi:
      'Tử Vi và Thiên Phủ đồng cung tại Dần hoặc Thân (hay hội chiếu tam phương thành Tử Phủ Triều Viên) quy tụ hai đế tọa Nam – Bắc Đẩu, chủ nền tảng chững chạc, ưa nề nếp, khoan hòa và có sức giữ căn cơ ổn định lâu dài khi sạch sát tinh phá cách.',
  },
  {
    ruleId: 'TT-Q1-TU-TUONG',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Tử Tướng đồng cung (Thìn–Tuất)',
    scope: 'toan-thu',
    stars: ['Tử Vi', 'Thiên Tướng'],
    textVi:
      'Tử Vi đồng cung Thiên Tướng tại hai cung Thìn hoặc Tuất (thế Thiên La – Địa Võng) kết hợp uy thế chủ tọa của Tử Vi với đức phụ tá công minh của Thiên Tướng, tạo khung nền quy củ, giữ chuẩn mực tổ chức và uy tín tích lũy bền bỉ.',
  },
  {
    ruleId: 'TT-Q1-CO-NGUYET-DONG-LUONG',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Cơ Nguyệt Đồng Lương',
    scope: 'toan-thu',
    stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'],
    textVi:
      'Bộ bốn sao Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương hội đủ trong tam phương tứ chính của Mệnh – Tài – Quan tạo cách Cơ Nguyệt Đồng Lương, chủ phong thái điềm đạm, giỏi hoạch định, nghiên cứu, giáo dục hoặc vận hành hệ thống chuẩn mực.',
  },
  {
    ruleId: 'TT-Q1-SAT-PHA-LANG',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Sát Phá Lang (tam hợp Thất Sát – Phá Quân – Tham Lang)',
    scope: 'toan-thu',
    stars: ['Thất Sát', 'Phá Quân', 'Tham Lang'],
    textVi:
      'Thất Sát, Phá Quân và Tham Lang đóng trong tam hợp tạo thế Sát Phá Lang làm trục xoay chuyển mạnh mẽ của lá số: chủ khí chất hành động quyết đoán, tiên phong khai phá, đổi mới phương thức và trưởng thành qua thử thách thực chiến.',
  },
  {
    ruleId: 'TT-Q1-CO-CU',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Cơ Cự đồng cung (Mão–Dậu)',
    scope: 'toan-thu',
    stars: ['Thiên Cơ', 'Cự Môn'],
    textVi:
      'Thiên Cơ và Cự Môn đồng cung tại Mão hoặc Dậu (cách Cơ Cự Mão Dậu) kết hợp cơ trí biến thông với khả năng lập luận, phản biện sắc bén; khi gặp cát tinh và sạch Hóa Kỵ sát tinh thì thuận cho chuyên môn, pháp lý, giảng dạy và cố vấn.',
  },
  {
    ruleId: 'TT-Q1-XUONG-KHUC',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · Cách Xương Khúc hội Mệnh',
    palace: 'Mệnh',
    scope: 'toan-thu',
    stars: ['Văn Xương', 'Văn Khúc'],
    textVi:
      'Văn Xương và Văn Khúc đồng cung hoặc hội chiếu trong tam phương tứ chính cung Mệnh giúp tăng chiều sâu học thuật, năng lực diễn đạt minh bạch, cảm thụ văn nghệ tinh tế và thái độ ứng xử nhã nhặn.',
  },
  {
    ruleId: 'TT-TU-HOA',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 · An Tứ Hóa Tinh (Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ)',
    scope: 'toan-thu',
    stars: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
    textVi:
      'Phép an Tứ Hóa trong Toàn Thư căn cứ Thiên Can năm sinh (hoặc can Đại Hạn, can Lưu Niên) để định bốn trạng thái Lộc – Quyền – Khoa – Kỵ trên các sao tương ứng: Lộc mở nguồn, Quyền giữ lực điều phối, Khoa làm sáng và hòa giải, Kỵ nhấn điểm thu liễm hoặc vướng bận.',
  },
  {
    ruleId: 'TT-CHU-TINH-MENH',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1–2 · Luận cung Mệnh & Chủ tinh tọa thủ',
    palace: 'Mệnh',
    scope: 'toan-thu',
    textVi:
      'Luận cung Mệnh trong Toàn Thư đặt trọng tâm vào chính tinh tọa thủ (nếu Vô Chính Diệu thì xét sao mượn từ Thiên Di đối chiếu), cân nhắc độ sáng tại địa chi bản cung, tam phương cát–hung tinh, cùng tác động tiết chế hay phản sáng của Tuần–Triệt.',
  },
  {
    ruleId: 'TT-CHU-TINH-QUAN',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 2 · Quan Lộc cung tinh hệ & tam phương Mệnh–Tài–Quan',
    palace: 'Quan Lộc',
    scope: 'toan-thu',
    textVi:
      'Cung Quan Lộc phản ánh phương thức lập nghiệp, vị thế tổ chức và nhịp tiến thoái trong công việc; Toàn Thư đọc Quan Lộc trong trục tam hợp với Mệnh và Tài Bạch, chú trọng độ sáng chính tinh, Tả–Hữu, Khôi–Việt, Xương–Khúc và Tứ Hóa.',
  },
  {
    ruleId: 'TT-CHU-TINH-TAI-DIEN',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 2 · Tài Bạch cung & Điền Trạch cung tinh hệ',
    palace: 'Tài Bạch',
    scope: 'toan-thu',
    textVi:
      'Toàn Thư tách biệt Tài Bạch (dòng lưu chuyển thu nhập, năng lực tạo tài chính) với Điền Trạch (gia cơ, nền tảng an cư và tích lũy tài sản bền vững), đối chiếu thêm Lộc Tồn, Hóa Lộc, Song Hao và sự hiện diện của sát tinh hay Tuần–Triệt.',
  },
  {
    ruleId: 'TT-CHU-TINH-PHU-THE',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 2 · Phu Thê cung tinh hệ & Phúc Đức – Thiên Di phụ trợ',
    palace: 'Phu Thê',
    scope: 'toan-thu',
    textVi:
      'Luận cung Phu Thê trong Toàn Thư xét độ sáng chính tinh tại bản cung, các cặp sao đồng cung dễ cương hay nhu, cùng tam phương Phúc Đức – Quan Lộc – Thiên Di để đánh giá mức độ hòa hợp, cách giao tiếp và độ bền gắn kết gia đình.',
  },
  {
    ruleId: 'TT-HAN-VAN',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 1 & Quyển 3 · Phép xem Đại Hạn, Lưu Niên & Tiểu Hạn',
    scope: 'toan-thu',
    textVi:
      'Phép xem vận hạn Toàn Thư phân tầng rõ ràng: Đại Hạn 10 năm giữ vai trò khung nền chủ đạo, Lưu Niên Thái Tuế và Tiểu Hạn định biến số từng năm; kết hợp Tứ Hóa của can Đại Hạn và can Lưu Niên chiếu về nguyên bàn để nhận diện thuận – nghịch.',
  },
  {
    ruleId: 'TT-HAN-VAN-DH-LOC',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Đại Hạn Hóa Lộc nhập cung',
    scope: 'toan-thu',
    stars: ['Hóa Lộc'],
    textVi:
      'Can cung Đại Hạn đưa Hóa Lộc vào cung đích trên bản bàn, mở điểm sáng về cơ hội, nhân duyên và nguồn lực chủ đạo trong suốt chu kỳ 10 năm; lực Lộc phát huy rõ nhất khi cung đích không bị Hóa Kỵ Lưu Niên xung phá.',
  },
  {
    ruleId: 'TT-HAN-VAN-DH-KHOA',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Đại Hạn Hóa Khoa nhập cung',
    scope: 'toan-thu',
    stars: ['Hóa Khoa'],
    textVi:
      'Can cung Đại Hạn đưa Hóa Khoa vào cung đích, tạo điểm tựa uy tín chuyên môn, sự điềm tĩnh và cơ chế hòa giải khi chu kỳ 10 năm phát sinh áp lực hay biến động.',
  },
  {
    ruleId: 'TT-HAN-VAN-DH-KY',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Đại Hạn Hóa Kỵ nhập cung',
    scope: 'toan-thu',
    stars: ['Hóa Kỵ'],
    textVi:
      'Can cung Đại Hạn đưa Hóa Kỵ vào cung đích, chỉ ra mảng dễ tích tụ áp lực, ràng buộc trách nhiệm hoặc cần xử lý dứt điểm trong chặng 10 năm; mức độ nặng nhẹ tùy thuộc độ sáng sao nhận Kỵ và cát tinh hóa giải đi kèm.',
  },
  {
    ruleId: 'TT-HAN-VAN-LN-LOC',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Lưu Niên Hóa Lộc trong năm',
    scope: 'toan-thu',
    stars: ['Hóa Lộc'],
    textVi:
      'Can Lưu Niên kích hoạt Hóa Lộc tại cung nhận trên nguyên bàn, mở ra thuận lợi ngắn hạn theo chu kỳ năm dương lịch/âm lịch; nên phối hợp với cung nhận Hóa Lộc Đại Hạn để tập trung nguồn lực đúng trọng tâm.',
  },
  {
    ruleId: 'TT-HAN-VAN-LN-KHOA',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Lưu Niên Hóa Khoa trong năm',
    scope: 'toan-thu',
    stars: ['Hóa Khoa'],
    textVi:
      'Can Lưu Niên kích hoạt Hóa Khoa tại cung nhận, đóng vai trò điểm giải tỏa, minh bạch hóa thủ tục, củng cố học thuật hoặc danh tín giúp làm dịu các ma sát ngắn hạn trong năm.',
  },
  {
    ruleId: 'TT-HAN-VAN-LN-KY',
    sourceLabelVi: TOAN_THU_LABEL,
    locatorVi: 'Quyển 3 · Lưu Niên Hóa Kỵ trong năm',
    scope: 'toan-thu',
    stars: ['Hóa Kỵ'],
    textVi:
      'Can Lưu Niên kích hoạt Hóa Kỵ tại cung nhận, cảnh báo điểm nhạy dễ phát sinh trì trệ, hiểu lầm hoặc áp lực giấy tờ trong năm; cần đặc biệt thận trọng nếu trùng trục với Hóa Kỵ Đại Hạn.',
  },

  // --- Bắc Phái Phi Tinh Tứ Hóa (BP-*, 10 core entries) ---
  {
    ruleId: 'BP-PHI-LNC',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Cương lĩnh Lai Nhân Cung & Phân định Lục Nội – Lục Ngoại',
    scope: 'bac-phai-phi-tinh',
    textVi:
      'Lai Nhân Cung được xác định tại cung có Thiên Can trùng với Can năm sinh, là gốc phát ra Tứ Hóa Sinh Niên làm Thể cho toàn bàn. Thuộc Lục Nội Cung (Mệnh, Tài Bạch, Tật Ách, Quan Lộc, Điền Trạch, Phúc Đức) chủ tự thân cầm lái; thuộc Lục Ngoại Cung chủ duyên khởi qua hợp tác xã hội.',
  },
  {
    ruleId: 'BP-PHI-TU-HOA',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Phép Tự Hóa Ly Tâm & Hướng Tâm trên 18 sao cốt lõi',
    scope: 'bac-phai-phi-tinh',
    textVi:
      'Tự Hóa xét trên hệ 18 sao cốt lõi (14 chính tinh cùng Tả Phù, Hữu Bật, Văn Xương, Văn Khúc) chia hai chiều: Ly Tâm Tự Hóa là can bản cung tự hóa cho sao trong cung khiến khí dễ tán xuất; Hướng Tâm Tự Hóa là từ đối cung phi hóa nhập về bản cung tạo xu hướng thu nạp và biến chuyển tập trung.',
  },
  {
    ruleId: 'BP-PHI-NHAP-CUNG',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Nguyên tắc Phi Cung Tứ Hóa 12 cung (Thể – Dụng)',
    scope: 'bac-phai-phi-tinh',
    textVi:
      'Mỗi cung dùng Thiên Can bản cung phi Lộc, Quyền, Khoa, Kỵ nhập các cung khác để lập mạng liên kết Thể – Dụng: cung phát là chủ thể câu chuyện, cung nhận là điểm tụ kết quả, đồng thời xét cả trục xung chiếu đối cung để định cát – hung.',
  },
  {
    ruleId: 'BP-PHI-LOC-KY',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Phép giao hội Lộc – Kỵ (Lộc Kỵ Song Phùng & Lộc chuyển Kỵ)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Lộc', 'Hóa Kỵ'],
    textVi:
      'Trong Bắc Phái Phi Tinh, Lộc là duyên khởi và Kỵ là kết điểm thu tàng hoặc chấp niệm. Khi cung phi Lộc gặp Sinh Niên Kỵ (hoặc phi Kỵ gặp Sinh Niên Lộc) tạo thế Lộc Kỵ Song Phùng, mang tính hai mặt: vừa có cơ hội sinh lực vừa đòi hỏi ranh giới kiểm soát chặt.',
  },
  {
    ruleId: 'BP-PHI-NHAP-KHO',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Nguyên tắc Nhập Khố tại Tứ Mộ (Thìn – Tuất – Sửu – Mùi)',
    scope: 'bac-phai-phi-tinh',
    textVi:
      'Tứ Hóa (nhất là Hóa Lộc hoặc Hóa Kỵ) phi nhập bốn cung Thìn, Tuất, Sửu, Mùi mang tính chất Nhập Khố giúp thu giữ nguồn lực và thành quả; tuy nhiên nếu cung Khố phát sinh Tự Hóa thì thế giữ bị tiết giảm, cần có điểm neo quản trị.',
  },
  {
    ruleId: 'BP-PHI-DH-LOC',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Đại Vận Phi Hóa Lộc (Can cung Đại Vận phi nhập bản bàn)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Lộc'],
    textVi:
      'Can cung Đại Vận 10 năm phi Hóa Lộc nhập cung trên bản bàn định rõ trọng tâm mở rộng nguồn lực của cả chặng vận; kết hợp đối chiếu với Lục Nội/Lục Ngoại và Sinh Niên Tứ Hóa để biết thuận lợi thiên về tự thân hay nhân duyên ngoài.',
  },
  {
    ruleId: 'BP-PHI-DH-KY',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Đại Vận Phi Hóa Kỵ (Can cung Đại Vận phi nhập & xung cung)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Kỵ'],
    textVi:
      'Can cung Đại Vận 10 năm phi Hóa Kỵ nhập một cung và xung thẳng đối cung của nó, chỉ rõ trục áp lực cốt lõi trong chặng vận; khi Kỵ xung Mệnh hoặc xung trục Tài–Điền thì cần giữ kỷ luật và phương án dự phòng rõ ràng.',
  },
  {
    ruleId: 'BP-PHI-LN-LOC',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Lưu Niên Phi Hóa Lộc (Can Thái Tuế năm)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Lộc'],
    textVi:
      'Can Thái Tuế của Lưu Niên phi Hóa Lộc nhập bản bàn kích hoạt điểm sáng ngắn hạn trong năm, thuận cho việc chốt các hạng mục cụ thể khi đồng thuận cùng mạch Lộc của Đại Vận.',
  },
  {
    ruleId: 'BP-PHI-LN-KHOA',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Lưu Niên Phi Hóa Khoa (Can Thái Tuế năm)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Khoa'],
    textVi:
      'Can Thái Tuế của Lưu Niên phi Hóa Khoa nhập bản bàn tạo điểm đệm hòa giải, giúp làm rõ quy trình, giải tỏa bế tắc và giữ ổn định trước các đường phi Kỵ trong năm.',
  },
  {
    ruleId: 'BP-PHI-LN-KY',
    sourceLabelVi: BAC_PHAI_LABEL,
    locatorVi: 'Lưu Niên Phi Hóa Kỵ (Can Thái Tuế năm)',
    scope: 'bac-phai-phi-tinh',
    stars: ['Hóa Kỵ'],
    textVi:
      'Can Thái Tuế của Lưu Niên phi Hóa Kỵ nhập cung nhận và xung đối cung, báo hiệu điểm dễ nảy sinh ma sát, chậm tiến độ hoặc cần rà soát cam kết trong năm; cần đối chiếu với Hóa Kỵ Đại Vận để tránh trùng xung.',
  },

  // --- Đích Thiên Tủy / Tử Bình Chân Thuyên / Cùng Thông Bảo Giám (DTS-*, 8 entries) ---
  {
    ruleId: 'DTS-THONG-CAN',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Thiên Địa · Thấu Tàng & Luận Âm Dương Sinh Tử (Thông Căn Bốn Chi)',
    scope: 'bazi-classical',
    textVi:
      'Thiên can cần địa chi thông căn mới có lực dụng thực chất: Trường Sinh, Lộc, Nhận là trọng căn, còn mộ khố và dư khí là khinh căn; can thấu trên trời mà vô căn dưới đất thì lực yếu, dễ biến theo hợp hóa khi hành vận.',
  },
  {
    ruleId: 'DTS-THAN-VUONG-NHUOC',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Thể Dụng · Suy Vượng (Xét Nhật Chủ đủ 4 trụ Năm–Tháng–Ngày–Giờ)',
    scope: 'bazi-classical',
    textVi:
      'Định cường độ Thân Vượng hay Thân Nhược phải hợp xét đủ cả 4 trụ (đắc lệnh ở nguyệt chi, đắc địa thông căn và đắc trợ từ ấn tỷ). Khi thiếu giờ sinh (chỉ có 3 trụ), tuyệt đối không suy đoán Thân Vượng/Nhược hay ấn định Dụng Thần Phù Ức.',
  },
  {
    ruleId: 'DTS-BENH-DUOC',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Bệnh Dược · Phép Phù Ức định Dụng Thần theo chỗ thái quá – bất cập',
    scope: 'bazi-classical',
    textVi:
      'Trong Bát Tự, chỗ thái quá, thiên lệch hoặc xung phá cách cục gọi là Bệnh; chữ có khả năng tiết, chế, bổ hoặc cứu ứng cho điểm mất cân bằng đó gọi là Dược — có Bệnh gặp đúng Dược thì toàn cục trở nên hữu tình và phát huy tốt trong vận.',
  },
  {
    ruleId: 'DTS-THONG-QUAN',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Thông Quan · Dùng ngũ hành trung gian hòa giải thế lưỡng cường tương khắc',
    scope: 'bazi-classical',
    textVi:
      'Khi hai ngũ hành mạnh trong Tứ Trụ trực tiếp đối khắc nhau (như Kim–Mộc, Thủy–Hỏa, Mộc–Thổ), phép Thông Quan dùng ngũ hành đứng giữa làm cầu nối tương sinh để dẫn khí thông suốt thay vì cưỡng chế một chiều.',
  },
  {
    ruleId: 'DTS-DIEU-HAU',
    sourceLabelVi: BAZI_CTBG_LABEL,
    locatorVi: 'Hàn Noãn Thấp Táo · Điều Hậu khí hậu theo Nhật Chủ & Nguyệt Lệnh',
    scope: 'bazi-classical',
    textVi:
      'Phép Điều Hậu xét hàn–nhiệt–táo–thấp giữa Nhật Chủ và Chi tháng sinh để chọn can điều hòa khí hậu (mùa lạnh chuộng Hỏa ấm, mùa nóng chuộng Thủy nhuận), đóng vai trò lớp bổ trợ khí hậu song song và tách biệt khỏi trục thành–bại cách cục.',
  },
  {
    ruleId: 'DTS-THUAN-NGHICH',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Thuận Nghịch · Phân biệt Thuận Dụng (Tài/Quan/Ấn/Thực) & Nghịch Dụng (Sát/Thương/Kiếp/Nhận)',
    scope: 'bazi-classical',
    textVi:
      'Tứ cát thần (Tài, Quan, Ấn, Thực) phần lớn lấy thuận sinh hộ vệ làm thành; tứ hung thần (Thất Sát, Thương Quan, Kiêu Ấn, Dương Nhận) phần lớn lấy chế hóa, tiết tú hoặc tương phối làm thành — xét đúng chiều thuận nghịch mới không định nhầm Hỷ–Kỵ.',
  },
  {
    ruleId: 'DTS-HANH-VAN',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Hành Vận · Phối Đại Vận 10 năm & Lưu Niên với Hỷ–Kỵ và Hình Xung Hội Hợp',
    scope: 'bazi-classical',
    textVi:
      'Xem vận Bát Tự phối hợp trực tiếp Thiên Can và Địa Chi của Đại Vận, Lưu Niên với Hỷ–Kỵ Dụng Thần nguyên cục: vận hành Hỷ Thần không gặp xung phá thì thuận nhịp; gặp vận Kỵ kèm xung Đề Cương hoặc Nhật Chi thì cần thận trọng, có hợp giải xung thì xét hai chiều.',
  },
  {
    ruleId: 'DTS-PHU-THE',
    sourceLabelVi: BAZI_DTS_LABEL,
    locatorVi: 'Phu Thê & Luận Thê Tử · Nhật Chi cung phối ngẫu phối Dụng Thần & Hình Xung',
    scope: 'bazi-classical',
    textVi:
      'Trong Bát Tự, Nhật Chi (chi ngày) là cung phối ngẫu kết hợp cùng Tài tinh hoặc Quan/Sát tinh để luận duyên gắn bó: Nhật Chi trợ Dụng Thần và sạch hình xung thì thuận hòa; Nhật Chi tọa Kỵ Thần hoặc gặp hình xung thiếu hợp giải thì dễ nảy sinh lệch nhịp cần dung hòa.',
  },
];

const CURATED_MULTISCHOOL_BY_ID = new Map<string, CuratedMultischoolRuleDef>(
  CURATED_MULTISCHOOL_RULES.map((r) => [r.ruleId, r]),
);

interface BacPhaiPalaceMeta {
  readonly palaceVi: string;
  readonly group: 'Lục Nội Cung' | 'Lục Ngoại Cung';
  readonly roleDescVi: string;
}

const BAC_PHAI_PALACE_META: Readonly<Record<string, BacPhaiPalaceMeta>> = {
  MENH: { palaceVi: 'Mệnh', group: 'Lục Nội Cung', roleDescVi: 'bản mệnh, khí chất và trục chủ động tự thân' },
  PHU_MAU: { palaceVi: 'Phụ Mẫu', group: 'Lục Ngoại Cung', roleDescVi: 'song thân, trưởng bối và nền tảng che chở' },
  PHU: { palaceVi: 'Phụ Mẫu', group: 'Lục Ngoại Cung', roleDescVi: 'song thân, trưởng bối và nền tảng che chở' },
  PHUC: { palaceVi: 'Phúc Đức', group: 'Lục Nội Cung', roleDescVi: 'tâm đức, họ hàng và nguồn phúc khí nâng đỡ' },
  DIEN: { palaceVi: 'Điền Trạch', group: 'Lục Nội Cung', roleDescVi: 'gia trạch, kho giữ tài sản cố định và nền an cư' },
  QUAN: { palaceVi: 'Quan Lộc', group: 'Lục Nội Cung', roleDescVi: 'sự nghiệp, công danh và phương thức điều hành' },
  NO_BOC: { palaceVi: 'Nô Bộc', group: 'Lục Ngoại Cung', roleDescVi: 'bạn bè, cộng sự và mạng lưới giao hữu' },
  NO: { palaceVi: 'Nô Bộc', group: 'Lục Ngoại Cung', roleDescVi: 'bạn bè, cộng sự và mạng lưới giao hữu' },
  THIEN_DI: { palaceVi: 'Thiên Di', group: 'Lục Ngoại Cung', roleDescVi: 'môi trường bên ngoài, xuất hành và cơ hội đối ngoại' },
  DI: { palaceVi: 'Thiên Di', group: 'Lục Ngoại Cung', roleDescVi: 'môi trường bên ngoài, xuất hành và cơ hội đối ngoại' },
  TAI: { palaceVi: 'Tài Bạch', group: 'Lục Nội Cung', roleDescVi: 'dòng tiền, phương thức sinh tài và quản trị chi thu' },
  TU_TUC: { palaceVi: 'Tử Tức', group: 'Lục Ngoại Cung', roleDescVi: 'con cái, hậu duệ và thành quả tiếp nối' },
  TU: { palaceVi: 'Tử Tức', group: 'Lục Ngoại Cung', roleDescVi: 'con cái, hậu duệ và thành quả tiếp nối' },
  PHU_THE: { palaceVi: 'Phu Thê', group: 'Lục Ngoại Cung', roleDescVi: 'hôn nhân, bạn đời và trục hợp tác gắn bó' },
  PHUTHE: { palaceVi: 'Phu Thê', group: 'Lục Ngoại Cung', roleDescVi: 'hôn nhân, bạn đời và trục hợp tác gắn bó' },
  HUYNH_DE: { palaceVi: 'Huynh Đệ', group: 'Lục Ngoại Cung', roleDescVi: 'anh em, đồng trang lứa và kho tiền mặt dự phòng' },
  HUYNH: { palaceVi: 'Huynh Đệ', group: 'Lục Ngoại Cung', roleDescVi: 'anh em, đồng trang lứa và kho tiền mặt dự phòng' },
};

const BAC_PHAI_TRANSFORM_META: Readonly<Record<string, { readonly labelVi: string; readonly descVi: string }>> = {
  LOC: {
    labelVi: 'Hóa Lộc',
    descVi: 'mở dòng duyên thuận, tăng trưởng và cơ hội kết nối giữa hai cung',
  },
  QUYEN: {
    labelVi: 'Hóa Quyền',
    descVi: 'tăng trọng lực điều phối, tính chủ động và khả năng quyết đoán',
  },
  KHOA: {
    labelVi: 'Hóa Khoa',
    descVi: 'tăng mạch sáng tỏ, giữ chuẩn mực và cơ chế hòa giải ổn định',
  },
  KY: {
    labelVi: 'Hóa Kỵ',
    descVi: 'báo hiệu điểm chấp niệm, thu giữ hoặc áp lực xung đối cung cần kiểm soát chặt',
  },
};

function resolveSynthesizedBacPhaiRule(uri: string, id: string): CuratedRuleResourcePayload | null {
  const lncMatch = /^BP-PHI-LNC-([A-Z_]+)$/.exec(id);
  if (lncMatch) {
    const meta = BAC_PHAI_PALACE_META[lncMatch[1]!];
    if (!meta) return null;
    return {
      kind: 'rule',
      uri,
      ruleId: id,
      sourceId: id,
      sourceLabelVi: BAC_PHAI_LABEL,
      locatorVi: `Lai Nhân Cung tại cung ${meta.palaceVi}`,
      palace: meta.palaceVi,
      scope: 'bac-phai-phi-tinh',
      textVi: `Lai Nhân Cung đóng tại cung ${meta.palaceVi} (${meta.group}, chủ về ${meta.roleDescVi}). Can cung ${meta.palaceVi} là gốc phát Tứ Hóa Sinh Niên làm trục Thể định hướng vận trình và phân bổ lực vào Lục Nội – Lục Ngoại.`,
      verified: true,
      staticZeroPii: true,
    };
  }

  const colMatch = /^BP-PHI-COL-([A-Z_]+)-(LK|KL)$/.exec(id);
  if (colMatch) {
    const meta = BAC_PHAI_PALACE_META[colMatch[1]!];
    if (!meta) return null;
    const pairDesc =
      colMatch[2] === 'LK'
        ? 'Lộc Kỵ Song Phùng (phi Hóa Lộc gặp Sinh Niên Hóa Kỵ)'
        : 'Lộc Kỵ Song Phùng (phi Hóa Kỵ gặp Sinh Niên Hóa Lộc)';
    return {
      kind: 'rule',
      uri,
      ruleId: id,
      sourceId: id,
      sourceLabelVi: BAC_PHAI_LABEL,
      locatorVi: `Lộc Kỵ giao hội từ cung ${meta.palaceVi}`,
      palace: meta.palaceVi,
      scope: 'bac-phai-phi-tinh',
      stars: ['Hóa Lộc', 'Hóa Kỵ'],
      textVi: `Từ cung ${meta.palaceVi} (${meta.group}) phát sinh thế ${pairDesc}: vừa mở cơ hội kết nối vừa đi kèm ràng buộc hoặc biến số, cần đối chiếu giữa Lục Nội – Lục Ngoại cùng Đại Vận để giữ kỷ luật.`,
      verified: true,
      staticZeroPii: true,
    };
  }

  const phiMatch = /^BP-PHI-([A-Z_]+)-(LOC|QUYEN|KHOA|KY|TUHOA)$/.exec(id);
  if (phiMatch) {
    const meta = BAC_PHAI_PALACE_META[phiMatch[1]!];
    if (!meta) return null;
    const code = phiMatch[2]!;
    if (code === 'TUHOA') {
      return {
        kind: 'rule',
        uri,
        ruleId: id,
        sourceId: id,
        sourceLabelVi: BAC_PHAI_LABEL,
        locatorVi: `Tự Hóa tại cung ${meta.palaceVi}`,
        palace: meta.palaceVi,
        scope: 'bac-phai-phi-tinh',
        textVi: `Cung ${meta.palaceVi} (${meta.group}) xuất hiện Tự Hóa trên hệ 18 sao cốt lõi: phân biệt Ly Tâm Tự Hóa (tự chuyển dịch từ bản cung) và Hướng Tâm Tự Hóa (từ đối cung phi hóa nhập về ${meta.palaceVi}), cần giữ nhịp ổn định cho mảng ${meta.roleDescVi}.`,
        verified: true,
        staticZeroPii: true,
      };
    }

    const tMeta = BAC_PHAI_TRANSFORM_META[code];
    if (!tMeta) return null;
    return {
      kind: 'rule',
      uri,
      ruleId: id,
      sourceId: id,
      sourceLabelVi: BAC_PHAI_LABEL,
      locatorVi: `Cung ${meta.palaceVi} phi ${tMeta.labelVi}`,
      palace: meta.palaceVi,
      scope: 'bac-phai-phi-tinh',
      stars: [tMeta.labelVi],
      textVi: `Cung ${meta.palaceVi} (${meta.group}, chủ về ${meta.roleDescVi}) dùng Thiên Can bản cung phi ${tMeta.labelVi} nhập cung đích để ${tMeta.descVi}, đồng thời đối chiếu thêm trục xung chiếu và Tự Hóa tại cung tiếp nhận.`,
      verified: true,
      staticZeroPii: true,
    };
  }

  return null;
}

const WAVE3_BY_EXCERPT_ID = new Map<string, CuratedExcerptDef>(
  WAVE3_CURATED_EXCERPTS.map((e) => [e.excerptId, e]),
);
const WAVE3_BY_SOURCE_ID = new Map<string, CuratedExcerptDef>(
  WAVE3_CURATED_EXCERPTS.map((e) => [e.sourceId, e]),
);

const AUX_BY_SECTION = new Map<string, readonly AuxiliaryRule[]>();
for (const rule of auxiliaryRules) {
  const key = `II.${rule.section}`;
  const existing = AUX_BY_SECTION.get(key);
  if (existing) {
    AUX_BY_SECTION.set(key, [...existing, rule]);
  } else {
    AUX_BY_SECTION.set(key, [rule]);
  }
}

function lookupRetrieverExcerpt(rawId: string): {
  excerpt: SourceExcerpt;
  topics: string[];
} | null {
  const candidateSourceIds = new Set<string>([rawId]);
  if (rawId.startsWith('EX-')) {
    candidateSourceIds.add(rawId.slice(3));
  }
  if (/^(?:II|III)\./.test(rawId)) {
    candidateSourceIds.add(`TB-${rawId}`);
  }

  let found: SourceExcerpt | null = null;
  const matchedTopics: string[] = [];

  for (const topic of GROUNDED_READING_TOPICS) {
    const hits = retrieveVerifiedSupportingExcerptsSync({
      topic,
      sourceIds: [...candidateSourceIds],
      hourKnown: true,
      maxExcerpts: 12,
    });
    for (const hit of hits) {
      if (
        hit.excerptId === rawId ||
        hit.sourceId === rawId ||
        candidateSourceIds.has(hit.sourceId)
      ) {
        if (!found) found = hit;
        if (!matchedTopics.includes(topic)) matchedTopics.push(topic);
      }
    }
  }

  if (!found) return null;
  return { excerpt: found, topics: matchedTopics };
}

function resolveExcerpt(uri: string, id: string): CuratedExcerptResourcePayload | null {
  const w3 = WAVE3_BY_EXCERPT_ID.get(id) ?? WAVE3_BY_SOURCE_ID.get(id);
  if (w3) {
    return {
      kind: 'excerpt',
      uri,
      excerptId: w3.excerptId,
      sourceId: w3.sourceId,
      system: w3.system,
      sourceLabelVi: sanitizeSupportingExcerptText(w3.sourceLabelVi).text,
      locatorVi: sanitizeSupportingExcerptText(w3.locatorVi).text,
      topics: [...w3.topics],
      excerptVi: sanitizeSupportingExcerptText(w3.excerptVi).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  const fromRetriever = lookupRetrieverExcerpt(id);
  if (fromRetriever) {
    const ex = fromRetriever.excerpt;
    return {
      kind: 'excerpt',
      uri,
      excerptId: ex.excerptId,
      sourceId: ex.sourceId,
      system: ex.system,
      sourceLabelVi: ex.sourceLabelVi,
      locatorVi: ex.locatorVi,
      topics: fromRetriever.topics,
      excerptVi: ex.excerptVi,
      verified: true,
      staticZeroPii: true,
    };
  }

  return null;
}

function resolveRule(uri: string, id: string): CuratedRuleResourcePayload | null {
  // 1. Classic Tân Biên section index (TB01..TB14)
  if (Object.prototype.hasOwnProperty.call(tanBienIndex, id)) {
    const [titleVi, locatorVi] = tanBienIndex[id as keyof typeof tanBienIndex];
    return {
      kind: 'rule',
      uri,
      ruleId: id,
      sourceId: id,
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên (1956)',
      locatorVi,
      textVi: `Chuyên mục ${titleVi} — tham chiếu ${locatorVi}.`,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 2. Clean audited auxiliaryRules (shared/auxiliaryRules.ts)
  const normalizedSectionKey = id.startsWith('TB-') ? id.slice(3) : id;
  const auxList = AUX_BY_SECTION.get(normalizedSectionKey);
  if (auxList && auxList.length > 0) {
    const first = auxList[0]!;
    const mergedText = Array.from(new Set(auxList.map((r) => r.text))).join(' ');
    const mergedStars = Array.from(new Set(auxList.flatMap((r) => r.stars)));
    return {
      kind: 'rule',
      uri,
      ruleId: normalizedSectionKey,
      sourceId: `TB-${normalizedSectionKey}`,
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên (1956)',
      locatorVi: `Phần II, mục ${first.section} (dòng ${first.line})`,
      palace: first.palace,
      scope: first.scope ?? 'local',
      stars: mergedStars,
      textVi: sanitizeSupportingExcerptText(mergedText).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 3. Wave 3 curated rule source
  const w3Key = id.startsWith('TB-') ? id : `TB-${id}`;
  const w3 = WAVE3_BY_SOURCE_ID.get(id) ?? WAVE3_BY_SOURCE_ID.get(w3Key);
  if (w3) {
    return {
      kind: 'rule',
      uri,
      ruleId: w3.sourceId,
      sourceId: w3.sourceId,
      sourceLabelVi: sanitizeSupportingExcerptText(w3.sourceLabelVi).text,
      locatorVi: sanitizeSupportingExcerptText(w3.locatorVi).text,
      textVi: sanitizeSupportingExcerptText(w3.excerptVi).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 4. Curated multi-school & classical Bát Tự catalog (TT-*, BP-*, DTS-*)
  const curated = CURATED_MULTISCHOOL_BY_ID.get(id);
  if (curated) {
    return {
      kind: 'rule',
      uri,
      ruleId: curated.ruleId,
      sourceId: curated.ruleId,
      sourceLabelVi: curated.sourceLabelVi,
      locatorVi: curated.locatorVi,
      ...(curated.palace ? { palace: curated.palace } : {}),
      scope: curated.scope,
      ...(curated.stars ? { stars: curated.stars } : {}),
      textVi: curated.textVi,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 5. Strict allowlist synthesized Bắc Phái Phi Tinh rules across 11 non-Tật-Ách palaces
  const synthesizedBp = resolveSynthesizedBacPhaiRule(uri, id);
  if (synthesizedBp) {
    return synthesizedBp;
  }

  // 6. Audited curated rule source backed by readingSourceRetriever (TB-II.*, TB-III.*, ZBZQ-*, CTBG-*)
  const fromRetriever = lookupRetrieverExcerpt(id);
  if (fromRetriever) {
    const ex = fromRetriever.excerpt;
    return {
      kind: 'rule',
      uri,
      ruleId: ex.sourceId,
      sourceId: ex.sourceId,
      sourceLabelVi: ex.sourceLabelVi,
      locatorVi: ex.locatorVi,
      textVi: ex.excerptVi,
      verified: true,
      staticZeroPii: true,
    };
  }

  return null;
}

export function readCuratedResource(rawUri: unknown): ReadCuratedResourceResult {
  if (typeof rawUri !== 'string' || !rawUri.trim()) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: 'Resource URI must be a non-empty string.',
    };
  }
  const uri = rawUri.trim();
  if (
    uri.includes('?') ||
    uri.includes('#') ||
    uri.includes('..') ||
    uri.includes('%') ||
    /[\s\u0000-\u001F\u007F-\u009F]/u.test(uri) ||
    BIRTH_DATE_SEGMENT_RE.test(uri)
  ) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message:
        'Invalid MCP resource URI: query parameters, fragments, traversal, and birth-date segments are strictly forbidden.',
    };
  }

  const match = VALID_RESOURCE_URI_RE.exec(uri);
  if (!match) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: "Unsupported resource URI. Allowed templates: 'vanmenh://excerpts/{id}' and 'vanmenh://rules/{id}'.",
    };
  }

  const kind = match[1] as 'excerpts' | 'rules';
  const id = match[2]!;

  if (COMPACT_DATE_SEGMENT_RE.test(id)) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: 'Birth-date segments are forbidden in static MCP resource URIs.',
    };
  }

  if (isBlockedResourceId(id)) {
    return {
      ok: false,
      code: 'FORBIDDEN_RESOURCE',
      rpcCode: -32602,
      message: `Resource '${id}' is blocked by classical-source and safety policy.`,
    };
  }

  const data = kind === 'excerpts' ? resolveExcerpt(uri, id) : resolveRule(uri, id);
  if (!data) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      rpcCode: -32002,
      message: `Curated resource not found: ${uri}`,
    };
  }

  return {
    ok: true,
    data,
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

let cachedStaticList: readonly McpStaticResourceEntry[] | null = null;

export function listStaticResources(): readonly McpStaticResourceEntry[] {
  if (cachedStaticList) return cachedStaticList;

  const entries: McpStaticResourceEntry[] = [];
  const seen = new Set<string>();

  const pushEntry = (entry: McpStaticResourceEntry) => {
    if (seen.has(entry.uri)) return;
    const id = entry.uri.split('/').pop() ?? '';
    if (isBlockedResourceId(id)) return;
    seen.add(entry.uri);
    entries.push(entry);
  };

  // Curated Wave 3 excerpts
  for (const ex of WAVE3_CURATED_EXCERPTS) {
    pushEntry({
      uri: `vanmenh://excerpts/${ex.excerptId}`,
      name: ex.excerptId,
      title: `${ex.sourceLabelVi} — ${ex.sourceId}`,
      description: ex.locatorVi,
      mimeType: 'application/json',
    });
  }

  // Representative curated Bát Tự & Phu Thê excerpts
  for (const id of ['EX-TB-II.14.1', 'EX-ZBZQ-LUAN-TAI', 'EX-ZBZQ-HANH-VAN', 'EX-CTBG-DIEU-HAU']) {
    const resolved = readCuratedResource(`vanmenh://excerpts/${id}`);
    if (resolved.ok && resolved.data.kind === 'excerpt') {
      pushEntry({
        uri: resolved.data.uri,
        name: resolved.data.excerptId,
        title: `${resolved.data.sourceLabelVi} — ${resolved.data.sourceId}`,
        description: resolved.data.locatorVi,
        mimeType: 'application/json',
      });
    }
  }

  // Clean curated auxiliary rules (deduplicated by section)
  for (const [secKey, list] of AUX_BY_SECTION.entries()) {
    const first = list[0]!;
    pushEntry({
      uri: `vanmenh://rules/${secKey}`,
      name: secKey,
      title: `Tân Biên ${secKey} (${first.palace})`,
      description: `Phần II, mục ${first.section} — cung ${first.palace}`,
      mimeType: 'application/json',
    });
  }

  // Classical Tân Biên index sections (TB01..TB14)
  for (const [tbId, [titleVi, locatorVi]] of Object.entries(tanBienIndex)) {
    pushEntry({
      uri: `vanmenh://rules/${tbId}`,
      name: tbId,
      title: `Tân Biên ${tbId}: ${titleVi}`,
      description: locatorVi,
      mimeType: 'application/json',
    });
  }

  // Curated multi-school & classical Bát Tự rules (TT-*, BP-*, DTS-*)
  for (const rule of CURATED_MULTISCHOOL_RULES) {
    pushEntry({
      uri: `vanmenh://rules/${rule.ruleId}`,
      name: rule.ruleId,
      title: `${rule.sourceLabelVi} — ${rule.ruleId}`,
      description: rule.locatorVi,
      mimeType: 'application/json',
    });
  }

  cachedStaticList = entries;
  return cachedStaticList;
}

/**
 * Helper to build clean, verified, non-blocked vanmenh:// URIs from reading outputs.
 */
export function buildCuratedResourceUris(
  excerptIds: readonly string[],
  sourceIds: readonly string[],
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  for (const exId of excerptIds) {
    if (!exId || isBlockedResourceId(exId)) continue;
    const uri = `vanmenh://excerpts/${exId}`;
    if (!seen.has(uri) && readCuratedResource(uri).ok) {
      seen.add(uri);
      out.push(uri);
    }
  }
  for (const srcId of sourceIds) {
    if (!srcId || isBlockedResourceId(srcId)) continue;
    const uri = `vanmenh://rules/${srcId}`;
    if (!seen.has(uri) && readCuratedResource(uri).ok) {
      seen.add(uri);
      out.push(uri);
    }
  }
  return out;
}
