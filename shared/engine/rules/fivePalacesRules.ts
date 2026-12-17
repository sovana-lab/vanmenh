/**
 * Tier 2 Rule Module — Five Non-Default Palaces Tân Biên Source Readings
 * (Phụ Mẫu II.5, Nô Bộc II.9, Thiên Di II.10, Tử Tức II.13, Huynh Đệ II.15).
 * Migrated from client to server-only single source of truth; returns PalaceReadingDetailV2.
 * Strict DAG Invariant: imports ONLY Tier 0 + Tier 1 (0 cross-rule imports).
 */
import type {
  PalaceReadingDetailV2,
  PalaceReadingNoteV2,
  ReadingSiloId,
} from '../../contracts/readingDocument.js';
import {
  CAT_PHU_TINH_105_SET,
  SAT_BIEN_DONG_105_SET,
  buildFlipCondition,
  buildPalaceAuxSynthesisSentence,
  buildThayBoiPalaceSummaryVi,
  collectLocalStarNames,
  collectTamPhuongStarNames as collectTamPhuongNamesByPalaces,
  describePalaceAbstentionReason,
  formatBrightnessVi,
  formatStarLabel,
  type TopicPalaceInput,
} from '../helpers/palaceHelpers.js';

export interface FivePalaceSheetInput {
  readonly silo: ReadingSiloId | string;
  readonly isInvariantMasked?: boolean | undefined;
  readonly palacesByBranch: readonly TopicPalaceInput[];
}

export type FivePalaceName = 'Phụ Mẫu' | 'Nô Bộc' | 'Thiên Di' | 'Tử Tức' | 'Huynh Đệ';

export interface FivePalaceSourceReading {
  readonly id: string;
  readonly palace: FivePalaceName;
  readonly section: string;
  readonly sourceLines: string;
  readonly term: string;
  readonly placementVi: string;
  readonly meaningVi: string;
  readonly practicalCueVi: string;
  readonly flipConditionVi: string;
  readonly sourceVi: string;
  readonly toanThuNoteVi?: string | undefined;
}

export interface FivePalaceReadingResult {
  readonly supported: boolean;
  readonly palace: FivePalaceName | null;
  readonly notes: readonly FivePalaceSourceReading[];
  readonly abstentionVi: string | null;
  readonly vcdNoticeVi: string | null;
}

type MatchKind =
  | 'solo'          // strict single direct major star at branch + clean
  | 'pair'          // strict 2 direct major stars at branch + clean
  | 'major_no_am'   // Thái Dương resident (without Thái Âm) at branch + clean
  | 'pair_exc'      // II.10.5 Nhật–Nguyệt Sửu/Mùi + (Tuần || Triệt || Hóa Kỵ)
  | 'aux_all'       // all listed stars directly resident in palace
  | 'aux_any'       // at least 1 listed star directly resident in palace
  | 'aux_combo'     // stars[0] directly resident + at least 1 of anyOf directly resident
  | 'aux_tp'        // all listed stars present across bản cung + tam hợp + đối cung (never borrowed)
  | 'tuan_triet'    // Tuần Trung || Triệt Lộ directly resident in palace
  | 'vcd';          // Vô Chính Diệu with borrowedMajorStars from opposite palace (reference only)

type CleanMode = 'clean' | 'no_tt' | 'exc' | 'tt_only' | 'any';

interface FivePalaceRuleSpec {
  readonly id: string;
  readonly palace: FivePalaceName;
  readonly section: string;
  readonly sourceLines: string;
  readonly kind: MatchKind;
  readonly stars: readonly string[];
  readonly anyOf?: readonly string[];
  readonly forbid?: readonly string[];
  readonly forbidCombos?: readonly {
    readonly stars: readonly string[];
    readonly branches?: readonly string[];
  }[];
  readonly branches?: readonly string[];
  readonly clean?: CleanMode;
  readonly term: string;
  readonly meaningVi: string;
  readonly practicalCueVi: string;
  readonly flipVi: string;
  readonly ttKey?: keyof typeof TOAN_THU_NOTES;
}

const FIVE_PALACES_SET = new Set<FivePalaceName>([
  'Phụ Mẫu',
  'Nô Bộc',
  'Thiên Di',
  'Tử Tức',
  'Huynh Đệ',
]);

// Separate doctrinal divergence notes vs Tử Vi Đẩu Số Toàn Thư (never merged with Nam Phái rules).
const TOAN_THU_NOTES = {
  pm_tu_vi: 'Dị bản Toàn Thư (Phụ Mẫu, L3252/L3262): ghi nhận Tử–Tham không sát tinh theo hướng thuận hơn Nam Phái Tân Biên. Không gộp hai hệ phái.',
  pm_liem: 'Dị bản Toàn Thư (Phụ Mẫu, L3259): ghi Liêm–Phủ ôn hòa hơn Tân Biên và chấm Liêm Trinh Tý/Ngọ là Bình (Nam Phái chấm Vượng). Không gộp hai phái.',
  pm_dong: 'Dị bản Toàn Thư (Phụ Mẫu, L3258): bảng độ sáng Thiên Đồng khác Nam Phái (Mão Bình, Tỵ/Hợi Miếu) và sắc thái các cặp Đồng–Nguyệt/Đồng–Lương khác nhau. Không gộp.',
  pm_nhat: 'Dị bản Toàn Thư (Phụ Mẫu, L3255–3256): chấm Thái Dương tại Thân là Đắc (Nam Phái chấm Hãm) và Sửu là Bất (Nam Phái chấm Đắc). Không gộp.',
  pm_co: 'Dị bản Toàn Thư (Phụ Mẫu, L3253–3254): chấm Thiên Cơ Sửu/Mùi Hãm, Dần Đắc (ngược bảng Nam Phái) và không tách Cơ–Nguyệt Thân với Dần như Tân Biên.',
  pm_phu: 'Dị bản Toàn Thư (Phụ Mẫu, L3260): luận Thiên Phủ chung theo hướng ổn định, không tách nhánh xa nhà ở Sửu/Mùi/Mão/Dậu như Tân Biên.',
  pm_cu: 'Dị bản Toàn Thư (Phụ Mẫu, L3263): không tách Cự–Nhật Dần với Thân rõ như Tân Biên và chấm Cự Môn Tỵ là Vượng (Nam Phái chấm Hãm).',
  pm_luong: 'Dị bản Toàn Thư (Phụ Mẫu, L3265–3266): chấm Thiên Lương tại Dậu là Đắc (Nam Phái chấm Hãm). Không gộp.',
  pm_pha: 'Dị bản Toàn Thư (Phụ Mẫu, L3268): chấm Phá Quân tại Dần/Thân là Đắc (Nam Phái chấm Hãm). Không gộp.',
  pm_khoi_viet: 'Dị bản Toàn Thư (Phụ Mẫu, L3278): nhấn mạnh uy tín, thuận hòa khi có cát tinh; không có câu gán vai trò trụ cột riêng như Tân Biên.',
  pm_loc_ton: 'Dị bản Toàn Thư (Phụ Mẫu, L3273): đối lập với Tân Biên — Toàn Thư xem Lộc Tồn đơn lẻ khá ôn hòa nếu không gặp sát tinh. Giữ riêng theo Nam Phái.',
  nb_loc_ton: 'Dị bản Toàn Thư (Nô Bộc, L3133): đối lập 180° — Toàn Thư luận Lộc Tồn Nô Bộc đông người hỗ trợ nếu không gặp sát tinh, trái với Tân Biên. Giữ riêng Nam Phái.',
  nb_tam_hoa: 'Dị bản Toàn Thư (L1565): nhấn mạnh bản thân vẫn vất vả bôn ba dù bạn bè/cộng sự có vị thế; không tách mục Khoa–Quyền–Lộc riêng trong bài Nô Bộc.',
  nb_chung: 'Dị bản Toàn Thư (Nô Bộc, L3120–3140): chấm trực tiếp từng chính tinh thay vì lập bảng đối chiếu Mệnh – Nô Bộc theo Nam Phái Tân Biên. Không gộp hai phái.',
  td_tu_vi: 'Dị bản Toàn Thư (Thiên Di, L3088): nhấn mạnh Tử Vi cần hội Tả–Hữu khi ra ngoài, không tách nhánh Tử–Tham căng thẳng như Tân Biên.',
  td_liem: 'Dị bản Toàn Thư (Thiên Di, L3093): đánh giá Liêm–Tham và các cặp Liêm Trinh dịu hơn Tân Biên khi không gặp sát tinh. Không gộp.',
  td_dong: 'Dị bản Toàn Thư (Thiên Di, L3092): luận Đồng–Nguyệt chung là vất vả, không tách Tý thuận với Ngọ bất lợi như Tân Biên.',
  td_nhat: 'Dị bản Toàn Thư (Thiên Di, L3090): không có ngoại lệ thuận cho Thái Dương tại Tý và không có ngoại lệ Nhật–Nguyệt Sửu/Mùi gặp Tuần/Triệt/Kỵ như Tân Biên.',
  td_co: 'Dị bản Toàn Thư (Thiên Di, L3089): luận Thiên Cơ chung là ra ngoài gặp người giúp, không tách Tỵ/Ngọ/Mùi với Hợi/Tý/Sửu hay Cơ–Nguyệt Thân với Dần.',
  td_cu: 'Dị bản Toàn Thư (Thiên Di, L3097): luận Cự Môn chung dễ vướng tranh luận, không tách nhánh thuận Tý/Ngọ/Hợi và chấm Cự Môn Tỵ là Vượng (Nam Phái Hãm).',
  td_pha: 'Dị bản Toàn Thư (Thiên Di, L3101): chấm Phá Quân tại Dần/Thân là Đắc (Nam Phái chấm Hãm) và xem Phá Quân sáng nổi bật khi ra ngoài.',
  td_hoa_linh: 'Dị bản Toàn Thư (Thiên Di, L3109–3110): mở thêm nhánh thuận khi Hỏa/Linh gặp cát tinh; Tân Biên chỉ nhấn nhịp gấp gáp khó yên chân.',
  tt_co_luong: 'Dị bản Toàn Thư (Tử Nữ, L3001): khác biệt rõ cách luận Cơ–Lương và Cơ–Nguyệt so với Tân Biên. Giữ riêng theo Nam Phái.',
  tt_cuc_bo: 'Dị bản Toàn Thư (Tử Nữ, L2999–3025): khác biệt nhiều sắc thái so với Tân Biên ở các mục chính tinh và phụ tinh Tử Tức; tuyệt đối không gộp hai phái.',
  hd_chung: 'Dị bản Toàn Thư (Huynh Đệ, L2943–2960): khác biệt rõ với Tân Biên về độ sáng một số chính tinh (Cự Môn Tỵ, Phá Quân Dần/Thân) và cách luận phụ tinh. Không gộp.',
} as const;

export const FIVE_PALACES_RULE_CATALOG: readonly FivePalaceRuleSpec[] = [
  // =========================================================================
  // 1. PHỤ MẪU (II.5) — 28 safe sections, 65 verified rules
  // =========================================================================
  {
    id: 'TB-II.5.2.1-tu-vi-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.1', sourceLines: 'L7484',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Ngọ'], term: 'Tử Vi đơn thủ (Ngọ)',
    meaningVi: 'Nguồn mô tả nền tảng gia đình và uy tín của cha mẹ khá vững vàng, điều kiện sinh hoạt ổn định. Đây là góc nhìn tham khảo, không bảo đảm mức tài sản.',
    practicalCueVi: 'Chú trọng giữ sự tôn trọng lẫn nhau khi trao đổi các quyết định lớn với gia đình.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ Miếu địa tại Ngọ; khác hẳn Tý (Bình) hoặc khi đồng cung chính tinh khác',
    ttKey: 'pm_tu_vi',
  },
  {
    id: 'TB-II.5.2.1-tu-vi-ty', palace: 'Phụ Mẫu', section: 'II.5.2.1', sourceLines: 'L7486',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Tý'], term: 'Tử Vi đơn thủ (Tý)',
    meaningVi: 'Nguồn ghi nhận hoàn cảnh kinh tế của cha mẹ tương đối ổn định, có phần tự chủ. Không suy diễn chắc chắn mức tài sản.',
    practicalCueVi: 'Duy trì sự chủ động tài chính riêng song song với gắn kết gia đình.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Tý (Bình); khác với Ngọ (Miếu) hoặc khi đồng cung chính tinh khác',
    ttKey: 'pm_tu_vi',
  },
  {
    id: 'TB-II.5.2.1-tu-tham-mao-dau', palace: 'Phụ Mẫu', section: 'II.5.2.1', sourceLines: 'L7502-7504',
    kind: 'pair', stars: ['Tử Vi', 'Tham Lang'], branches: ['Mão', 'Dậu'], term: 'Tử Vi – Tham Lang (Mão, Dậu)',
    meaningVi: 'Nguồn gợi ý gia cảnh ở mức bình thường và dễ có khoảng cách địa lý hoặc khác nhịp sống sớm giữa hai thế hệ.',
    practicalCueVi: 'Nếu sống xa nhà sớm, nên chủ động giữ liên lạc đều đặn và thăm hỏi cha mẹ.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Tham Lang đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'pm_tu_vi',
  },
  {
    id: 'TB-II.5.2.2-liem-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.2', sourceLines: 'L7508-7510',
    kind: 'solo', stars: ['Liêm Trinh'], branches: ['Dần', 'Thân'], term: 'Liêm Trinh đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn mô tả nếp sống cha mẹ giản dị, coi trọng đạo lý nhưng con có xu hướng sớm sống tự lập hoặc ở xa gia đình.',
    practicalCueVi: 'Duy trì thăm hỏi chủ động và chia sẻ cách sống khi lập nghiệp xa nhà.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân',
    ttKey: 'pm_liem',
  },
  {
    id: 'TB-II.5.2.2-liem-phu-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.2', sourceLines: 'L7512-7514',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Phủ'], branches: ['Thìn', 'Tuất'], term: 'Liêm Trinh – Thiên Phủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận gia đình có nền tảng kinh tế tương đối ổn, nhưng dễ khác biệt quan điểm giữa cha mẹ hoặc giữa hai thế hệ.',
    practicalCueVi: 'Trao đổi thẳng thắn trên tinh thần tôn trọng ranh giới thay vì tranh đúng sai.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'pm_liem',
  },
  {
    id: 'TB-II.5.2.2-liem-tuong-ty-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.2', sourceLines: 'L7516-7518',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Tướng'], branches: ['Tý', 'Ngọ'], term: 'Liêm Trinh – Thiên Tướng (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý cha mẹ có thể vất vả trong cuộc sống và hai thế hệ thường hợp ở riêng hơn sống chung sát nhau.',
    practicalCueVi: 'Tạo không gian sống độc lập hợp lý giúp giữ hòa khí hằng ngày.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thiên Tướng đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'pm_liem',
  },
  {
    id: 'TB-II.5.2.2-liem-tham-ty-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.2', sourceLines: 'L7524-7526',
    kind: 'pair', stars: ['Liêm Trinh', 'Tham Lang'], branches: ['Tỵ', 'Hợi'], term: 'Liêm Trinh – Tham Lang (Tỵ, Hợi)',
    meaningVi: 'Nguồn nhấn mạnh giai đoạn gia đình có nhiều áp lực hoàn cảnh và xu hướng con sớm tự lập, ít ở gần cha mẹ.',
    practicalCueVi: 'Chủ động xây dựng năng lực tự lập và hỗ trợ cha mẹ trong khả năng thực tế.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Tham Lang đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'pm_liem',
  },
  {
    id: 'TB-II.5.2.3-dong-mao', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7530',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Mão'], term: 'Thiên Đồng đơn thủ (Mão)',
    meaningVi: 'Nguồn mô tả nền tảng gia đình khá ổn và sự gắn kết hoặc đồng điệu thường rõ hơn với phía mẹ.',
    practicalCueVi: 'Chủ động giữ nhịp giao tiếp ấm áp và cân bằng với cả cha và mẹ.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Đắc địa tại Mão; khác hẳn Dậu (Hãm)',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-dau', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7532',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Dậu'], term: 'Thiên Đồng đơn thủ (Dậu)',
    meaningVi: 'Nguồn mô tả điều kiện gia đình ở mức bình thường, thiên về nhịp sống giản dị và thực tế.',
    practicalCueVi: 'Quan tâm thiết thực đến đời sống thường ngày của gia đình thay vì lo lắng cảm tính.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm địa tại Dậu; khác với Mão (Đắc)',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-ty-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7540-7542',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Đồng đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn ghi nhận điều kiện vật chất gia đình tương đối tốt, nhưng nhịp sống hoặc công việc khiến các thành viên dễ ở cách xa nhau.',
    practicalCueVi: 'Duy trì kết nối chủ động dù có khoảng cách địa lý.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Đắc địa tại Tỵ/Hợi',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7544-7547',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Thìn', 'Tuất'], term: 'Thiên Đồng đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý trong nhà dễ có bất đồng nhỏ kéo dài và hai thế hệ hợp giữ khoảng cách sinh hoạt độc lập.',
    practicalCueVi: 'Giữ không gian sinh hoạt độc lập hợp lý để giảm va chạm lặt vặt.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm địa tại Thìn/Tuất',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-luong-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7549',
    kind: 'pair', stars: ['Thiên Đồng', 'Thiên Lương'], branches: ['Dần', 'Thân'], term: 'Thiên Đồng – Thiên Lương (Dần, Thân)',
    meaningVi: 'Nguồn mô tả nền tảng gia đình ổn định, nề nếp và không khí tương đối hài hòa.',
    practicalCueVi: 'Giữ gìn nền nếp trao đổi ôn hòa và tôn trọng kinh nghiệm của cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thiên Lương đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-nguyet-ty', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7551',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Tý'], term: 'Thiên Đồng – Thái Âm (Tý)',
    meaningVi: 'Nguồn ghi nhận nền tảng vật chất và sự chăm lo của gia đình ở thế thuận lợi hơn mức trung bình.',
    practicalCueVi: 'Trân trọng điểm tựa từ gia đình đi kèm việc rèn tính tự lập cá nhân.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung Vượng tại Tý; khác hẳn Ngọ (Hãm)',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-nguyet-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7553-7555',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Ngọ'], term: 'Thiên Đồng – Thái Âm (Ngọ)',
    meaningVi: 'Nguồn lưu ý dễ có bất đồng trong nhà và con có xu hướng sớm rời nhà tự lập.',
    practicalCueVi: 'Trao đổi bình tĩnh khi khác quan điểm và chủ động xây dựng nếp sống tự lập.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung Hãm tại Ngọ; khác hẳn Tý (Vượng)',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.3-dong-cu-suu-mui', palace: 'Phụ Mẫu', section: 'II.5.2.3', sourceLines: 'L7557-7560',
    kind: 'pair', stars: ['Thiên Đồng', 'Cự Môn'], branches: ['Sửu', 'Mùi'], term: 'Thiên Đồng – Cự Môn (Sửu, Mùi)',
    meaningVi: 'Nguồn nhấn mạnh khác biệt trong cách giao tiếp khiến không khí gia đình dễ căng thẳng và con hợp tự lập xa nhà sớm.',
    practicalCueVi: 'Chọn cách nói mềm mỏng, tránh tranh luận kéo dài về những việc vụn vặt trong nhà.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Cự Môn đồng cung tại Sửu/Mùi',
    ttKey: 'pm_dong',
  },
  {
    id: 'TB-II.5.2.4-vu-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.4', sourceLines: 'L7566',
    kind: 'solo', stars: ['Vũ Khúc'], branches: ['Thìn', 'Tuất'], term: 'Vũ Khúc đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận cha mẹ có năng lực tạo dựng vật chất khá vững, thiên về thực tế và nguyên tắc.',
    practicalCueVi: 'Học cách trao đổi ngắn gọn, rõ việc và minh bạch tài chính với gia đình.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc đơn thủ Miếu địa tại Thìn/Tuất',
  },
  {
    id: 'TB-II.5.2.4-vu-tuong-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.4', sourceLines: 'L7570',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Tướng'], branches: ['Dần', 'Thân'], term: 'Vũ Khúc – Thiên Tướng (Dần, Thân)',
    meaningVi: 'Nguồn mô tả cha mẹ có vị thế rõ ràng, tác phong quyết đoán và nền tảng vật chất tốt.',
    practicalCueVi: 'Tôn trọng nguyên tắc của cha mẹ đồng thời trình bày rõ lộ trình tự chủ của bản thân.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thiên Tướng đồng cung trực tiếp tại Dần/Thân',
  },
  {
    id: 'TB-II.5.2.4-vu-pha-ty-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.4', sourceLines: 'L7576-7578',
    kind: 'pair', stars: ['Vũ Khúc', 'Phá Quân'], branches: ['Tỵ', 'Hợi'], term: 'Vũ Khúc – Phá Quân (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý tính cách hai thế hệ khá cứng và dễ va chạm quan điểm; ở riêng sớm thường giúp giữ hòa khí hơn.',
    practicalCueVi: 'Thống nhất ranh giới sinh hoạt và tài chính rõ ràng để giảm xung đột.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Phá Quân đồng cung trực tiếp tại Tỵ/Hợi',
  },
  {
    id: 'TB-II.5.2.4-vu-sat-mao-dau', palace: 'Phụ Mẫu', section: 'II.5.2.4', sourceLines: 'L7580-7583',
    kind: 'pair', stars: ['Vũ Khúc', 'Thất Sát'], branches: ['Mão', 'Dậu'], term: 'Vũ Khúc – Thất Sát (Mão, Dậu)',
    meaningVi: 'Nguồn nhấn mạnh nhiều áp lực hoàn cảnh và xu hướng con sớm sống tự lập xa cha mẹ để giảm va chạm.',
    practicalCueVi: 'Giữ sự kiên nhẫn khi đối thoại và ưu tiên tự lập bền vững.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thất Sát đồng cung trực tiếp tại Mão/Dậu',
  },
  {
    id: 'TB-II.5.2.5-nhat-sang', palace: 'Phụ Mẫu', section: 'II.5.2.5', sourceLines: 'L7587-7589',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Thìn', 'Tỵ', 'Ngọ'], term: 'Thái Dương sáng đơn thủ (Thìn, Tỵ, Ngọ)',
    meaningVi: 'Nguồn mô tả nền tảng gia đình sáng sủa, đặc biệt dễ có sự đồng điệu hoặc điểm tựa rõ từ phía cha.',
    practicalCueVi: 'Duy trì sự gắn kết ấm áp với cả hai thân và trao đổi cởi mở về định hướng dài hạn.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ sáng tại Thìn/Tỵ/Ngọ; khác hẳn nhóm Hãm Tuất/Hợi/Tý',
    ttKey: 'pm_nhat',
  },
  {
    id: 'TB-II.5.2.5-nhat-ham', palace: 'Phụ Mẫu', section: 'II.5.2.5', sourceLines: 'L7591-7593',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Tuất', 'Hợi', 'Tý'], term: 'Thái Dương Hãm đơn thủ (Tuất, Hợi, Tý)',
    meaningVi: 'Nguồn ghi nhận cha mẹ có thể trải qua nhiều vất vả và con có xu hướng tự lập hoặc sống cách xa sớm.',
    practicalCueVi: 'Chủ động san sẻ việc gia đình và giữ liên lạc đều đặn khi sống xa.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ Hãm tại Tuất/Hợi/Tý; khác hẳn nhóm sáng Thìn/Tỵ/Ngọ',
    ttKey: 'pm_nhat',
  },
  {
    id: 'TB-II.5.2.6-co-ty-ngo-mui', palace: 'Phụ Mẫu', section: 'II.5.2.6', sourceLines: 'L7601',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Tỵ', 'Ngọ', 'Mùi'], term: 'Thiên Cơ đơn thủ (Tỵ, Ngọ, Mùi)',
    meaningVi: 'Nguồn ghi nhận nền tảng đời sống cha mẹ khá ổn định và linh hoạt xoay xở.',
    practicalCueVi: 'Tận dụng sự linh hoạt trong trao đổi để cùng tháo gỡ những việc phát sinh của gia đình.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi; khác với Hợi/Tý/Sửu',
    ttKey: 'pm_co',
  },
  {
    id: 'TB-II.5.2.6-co-hoi-ty-suu', palace: 'Phụ Mẫu', section: 'II.5.2.6', sourceLines: 'L7603-7606',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Hợi', 'Tý', 'Sửu'], term: 'Thiên Cơ đơn thủ (Hợi, Tý, Sửu)',
    meaningVi: 'Nguồn lưu ý hoàn cảnh ở mức bình thường và cha mẹ – con cái dễ lệch nhịp suy nghĩ.',
    practicalCueVi: 'Lắng nghe kỳ vọng của nhau trước khi phản biện để tránh hiểu lầm ý tốt.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ tại Hợi/Tý/Sửu; khác với Tỵ/Ngọ/Mùi',
    ttKey: 'pm_co',
  },
  {
    id: 'TB-II.5.2.6-co-nguyet-than', palace: 'Phụ Mẫu', section: 'II.5.2.6', sourceLines: 'L7608',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Thân'], term: 'Thiên Cơ – Thái Âm (Thân)',
    meaningVi: 'Nguồn ghi nhận gia đình có điều kiện tương đối vững vàng và nhịp sinh hoạt ổn định.',
    practicalCueVi: 'Duy trì nhịp chia sẻ đều đặn để giữ sự êm ấm lâu dài trong nhà.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Thái Âm đồng cung Vượng tại Thân; khác với Dần (Hãm)',
    ttKey: 'pm_co',
  },
  {
    id: 'TB-II.5.2.6-co-nguyet-dan', palace: 'Phụ Mẫu', section: 'II.5.2.6', sourceLines: 'L7616-7618',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Dần'], term: 'Thiên Cơ – Thái Âm (Dần)',
    meaningVi: 'Nguồn mô tả nền kinh tế gia đình có phần thuận nhưng dễ có khoảng cách địa lý sớm và cần lưu tâm sự thấu hiểu với phía mẹ.',
    practicalCueVi: 'Chủ động lắng nghe tâm tư phía mẹ và thu xếp thời gian thăm hỏi khi ở xa.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Thái Âm đồng cung Hãm tại Dần; khác với Thân (Vượng)',
    ttKey: 'pm_co',
  },
  {
    id: 'TB-II.5.2.7-phu-ty-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.7', sourceLines: 'L7630',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Phủ đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn mô tả nền tảng vật chất và uy tín xã hội của cha mẹ tương đối tốt.',
    practicalCueVi: 'Học hỏi kinh nghiệm giữ sự ổn định và quản lý tài chính cẩn trọng từ gia đình.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Tỵ/Hợi; khác với nhóm Sửu/Mùi/Mão/Dậu',
    ttKey: 'pm_phu',
  },
  {
    id: 'TB-II.5.2.7-phu-suu-mui-mao-dau', palace: 'Phụ Mẫu', section: 'II.5.2.7', sourceLines: 'L7632-7634',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'], term: 'Thiên Phủ đơn thủ (Sửu, Mùi, Mão, Dậu)',
    meaningVi: 'Nguồn ghi nhận gia đình có điều kiện tốt nhưng con có xu hướng sống tách riêng hoặc đi xa sớm.',
    practicalCueVi: 'Dù sớm sống tự lập vẫn nên duy trì sự gắn kết ấm áp với cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu; khác với Tỵ/Hợi',
    ttKey: 'pm_phu',
  },
  {
    id: 'TB-II.5.2.8-am-dau-tuat-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.8', sourceLines: 'L7648-7650',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Dậu', 'Tuất', 'Hợi'], term: 'Thái Âm đơn thủ (Dậu, Tuất, Hợi)',
    meaningVi: 'Nguồn mô tả điều kiện gia đình ổn định, sự gắn bó hoặc nâng đỡ thường rõ hơn từ phía mẹ.',
    practicalCueVi: 'Trân trọng sự chăm lo từ gia đình và giữ sự quan tâm cân bằng với cả cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu tại Dậu/Tuất/Hợi; khác hẳn Mão/Thìn/Tỵ (Hãm)',
  },
  {
    id: 'TB-II.5.2.8-am-mao-thin-ty', palace: 'Phụ Mẫu', section: 'II.5.2.8', sourceLines: 'L7652-7654',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Mão', 'Thìn', 'Tỵ'], term: 'Thái Âm đơn thủ (Mão, Thìn, Tỵ)',
    meaningVi: 'Nguồn lưu ý giai đoạn đầu gia đình vất vả hơn và con dễ sớm tự lập xa nhà.',
    practicalCueVi: 'Chủ động quan tâm đời sống tinh thần của cha mẹ khi mỗi người bận rộn việc riêng.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Hãm tại Mão/Thìn/Tỵ; khác hẳn Dậu/Tuất/Hợi (Miếu)',
  },
  {
    id: 'TB-II.5.2.9-tham-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.9', sourceLines: 'L7678-7680',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Thìn', 'Tuất'], term: 'Tham Lang đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận cha mẹ có khả năng tự chủ kinh tế, nhưng con thiên về tự lập tài chính và trong nhà dễ thiếu đồng điệu.',
    practicalCueVi: 'Tách bạch kế hoạch tài chính cá nhân với gia đình để giữ mối quan hệ nhẹ nhàng.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Vượng tại Thìn/Tuất; khác với Dần/Thân hoặc Tý/Ngọ',
  },
  {
    id: 'TB-II.5.2.9-tham-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.9', sourceLines: 'L7682-7684',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Dần', 'Thân'], term: 'Tham Lang đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn lưu ý bối cảnh gia đình nhiều vất vả và khoảng cách tính cách giữa hai thế hệ dễ tạo bất đồng.',
    practicalCueVi: 'Chấp nhận sự khác biệt thế hệ và giao tiếp ngắn gọn, tôn trọng ranh giới.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ tại Dần/Thân; khác với Thìn/Tuất hoặc Tý/Ngọ',
  },
  {
    id: 'TB-II.5.2.9-tham-ty-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.9', sourceLines: 'L7686-7692',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Tý', 'Ngọ'], term: 'Tham Lang đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả gia cảnh ở mức bình thường và không khí trong nhà dễ có va chạm nhỏ.',
    practicalCueVi: 'Giữ nhịp trao đổi bình tĩnh, tránh đẩy những bất đồng thường ngày thành căng thẳng kéo dài.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Hãm tại Tý/Ngọ',
  },
  {
    id: 'TB-II.5.2.10-cu-hoi-ty-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.10', sourceLines: 'L7712-7714',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Hợi', 'Tý', 'Ngọ'], term: 'Cự Môn đơn thủ (Hợi, Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận gia đình có nền tảng kinh tế ổn định nhưng lối diễn đạt thẳng và khác quan điểm dễ tạo tranh luận giữa hai thế hệ.',
    practicalCueVi: 'Chú ý giọng điệu khi góp ý với cha mẹ, ưu tiên giải pháp thay vì tranh lý lẽ.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ; khác với Tỵ (Hãm)',
    ttKey: 'pm_cu',
  },
  {
    id: 'TB-II.5.2.10-cu-ty', palace: 'Phụ Mẫu', section: 'II.5.2.10', sourceLines: 'L7716-7718',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Tỵ'], term: 'Cự Môn đơn thủ (Tỵ)',
    meaningVi: 'Nguồn lưu ý dễ có khoảng cách địa lý hoặc thiếu đồng điệu trong sinh hoạt gia đình.',
    practicalCueVi: 'Giữ cách trao đổi minh bạch và chủ động thu xếp thời gian quan tâm gia đình.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ Hãm tại Tỵ; khác với Hợi/Tý/Ngọ',
    ttKey: 'pm_cu',
  },
  {
    id: 'TB-II.5.2.10-cu-nhat-dan', palace: 'Phụ Mẫu', section: 'II.5.2.10', sourceLines: 'L7724-7726',
    kind: 'pair', stars: ['Cự Môn', 'Thái Dương'], branches: ['Dần'], term: 'Cự Môn – Thái Dương (Dần)',
    meaningVi: 'Nguồn mô tả nền tảng gia đình khá vững vàng và dễ có sự tương hỗ rõ từ phía cha.',
    practicalCueVi: 'Phát huy sự trao đổi thẳng thắn, xây dựng khi bàn bạc kế hoạch lớn cùng gia đình.',
    flipVi: 'chỉ áp dụng khi Cự Môn – Thái Dương đồng cung tại Dần (sáng); khác hẳn Thân',
    ttKey: 'pm_cu',
  },
  {
    id: 'TB-II.5.2.10-cu-nhat-than', palace: 'Phụ Mẫu', section: 'II.5.2.10', sourceLines: 'L7728-7730',
    kind: 'pair', stars: ['Cự Môn', 'Thái Dương'], branches: ['Thân'], term: 'Cự Môn – Thái Dương (Thân)',
    meaningVi: 'Nguồn ghi nhận cha mẹ dễ vất vả và con thiên về sớm tự lập xa gia đình.',
    practicalCueVi: 'Phân chia rõ phần việc tự gánh vác và giữ kết nối đều đặn khi đi xa.',
    flipVi: 'chỉ áp dụng khi Cự Môn – Thái Dương đồng cung tại Thân; khác hẳn Dần',
    ttKey: 'pm_cu',
  },
  {
    id: 'TB-II.5.2.11-tuong-dac', palace: 'Phụ Mẫu', section: 'II.5.2.11', sourceLines: 'L7740-7745',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi'], term: 'Thiên Tướng đơn thủ (Tỵ, Hợi, Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận nền tảng vật chất cha mẹ khá ổn nhưng trong nhà dễ nảy sinh bất đồng quan điểm.',
    practicalCueVi: 'Tôn trọng khác biệt thế hệ và trao đổi mềm mỏng thay vì giữ cái tôi khi bàn việc nhà.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi; khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử/Liêm/Vũ',
  },
  {
    id: 'TB-II.5.2.11-tuong-ham', palace: 'Phụ Mẫu', section: 'II.5.2.11', sourceLines: 'L7746-7748',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Mão', 'Dậu'], term: 'Thiên Tướng đơn thủ (Mão, Dậu)',
    meaningVi: 'Nguồn mô tả gia cảnh ở mức bình thường và hai thế hệ hợp giữ không gian sinh hoạt độc lập để giảm va chạm.',
    practicalCueVi: 'Chủ động tự lập sớm đi kèm duy trì sự hỏi thăm ấm áp, chừng mực với cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Hãm tại Mão/Dậu; khác với Tỵ/Hợi/Sửu/Mùi (Đắc)',
  },
  {
    id: 'TB-II.5.2.12-luong-suu-mui', palace: 'Phụ Mẫu', section: 'II.5.2.12', sourceLines: 'L7762',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Sửu', 'Mùi'], term: 'Thiên Lương đơn thủ (Sửu, Mùi)',
    meaningVi: 'Nguồn mô tả điều kiện gia đình ở mức bình thường và dễ có khác biệt quan điểm trong sinh hoạt chung.',
    practicalCueVi: 'Tôn trọng sự khác biệt nếp sống giữa hai thế hệ thay vì ép đồng nhất mọi việc.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Đắc tại Sửu/Mùi; khác với Tỵ/Hợi',
    ttKey: 'pm_luong',
  },
  {
    id: 'TB-II.5.2.12-luong-ty-hoi', palace: 'Phụ Mẫu', section: 'II.5.2.12', sourceLines: 'L7770-7772',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Lương đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý cha mẹ và con dễ sống xa nhau hoặc hợp độc lập hơn ở chung lâu dài.',
    practicalCueVi: 'Chủ động giữ nhịp hỏi thăm đều đặn khi mỗi người ở một nơi.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Hãm tại Tỵ/Hợi',
    ttKey: 'pm_luong',
  },
  {
    id: 'TB-II.5.2.12-nhat-luong-mao', palace: 'Phụ Mẫu', section: 'II.5.2.12', sourceLines: 'L7774-7776',
    kind: 'pair', stars: ['Thiên Lương', 'Thái Dương'], branches: ['Mão'], term: 'Thái Dương – Thiên Lương (Mão)',
    meaningVi: 'Nguồn ghi nhận gia đình có nền tảng uy tín, nề nếp và sự hỗ trợ thường rõ hơn từ phía cha.',
    practicalCueVi: 'Giữ gìn nếp trao đổi chuẩn mực, tôn trọng lẫn nhau giữa các thế hệ.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Thiên Lương đồng cung Vượng tại Mão; khác hẳn Dậu (Hãm)',
    ttKey: 'pm_luong',
  },
  {
    id: 'TB-II.5.2.12-nhat-luong-dau', palace: 'Phụ Mẫu', section: 'II.5.2.12', sourceLines: 'L7778-7780',
    kind: 'pair', stars: ['Thiên Lương', 'Thái Dương'], branches: ['Dậu'], term: 'Thái Dương – Thiên Lương (Dậu)',
    meaningVi: 'Nguồn ghi nhận gia đình trải qua vất vả và con thiên về tự lập sớm.',
    practicalCueVi: 'Chủ động san sẻ gánh nặng thực tế và giữ sự cảm thông với hoàn cảnh cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Thiên Lương đồng cung Hãm tại Dậu; khác hẳn Mão (Vượng)',
    ttKey: 'pm_luong',
  },
  {
    id: 'TB-II.5.2.13-sat-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.13', sourceLines: 'L7786-7793',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Dần', 'Thân'], term: 'Thất Sát đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận cha mẹ có uy tín, vị thế xã hội khá tốt, song tính cách mạnh dễ tạo khác biệt quan điểm trong nhà.',
    practicalCueVi: 'Giữ sự tôn trọng nguyên tắc của cha mẹ và trình bày ý kiến ngắn gọn, bình tĩnh.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Miếu tại Dần/Thân; khác với Tý/Ngọ hoặc Thìn/Tuất',
  },
  {
    id: 'TB-II.5.2.13-sat-ty-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.13', sourceLines: 'L7794-7797',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ'], term: 'Thất Sát đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận nền kinh tế gia đình tương đối ổn nhưng hoàn cảnh dễ khiến hai thế hệ sớm sống cách xa nhau.',
    practicalCueVi: 'Duy trì nhịp hỏi thăm đều đặn và chủ động chia sẻ khi sống xa gia đình.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Vượng tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
  },
  {
    id: 'TB-II.5.2.13-sat-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.13', sourceLines: 'L7798-7804',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Thìn', 'Tuất'], term: 'Thất Sát đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý hoàn cảnh gia đình nhiều áp lực và hai thế hệ khó hợp tính khi ở chung sát nhau lâu dài.',
    practicalCueVi: 'Xây dựng năng lực tự lập vững và giữ ranh giới sinh hoạt riêng để giảm căng thẳng.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Hãm tại Thìn/Tuất; khác với Dần/Thân hoặc Tý/Ngọ',
  },
  {
    id: 'TB-II.5.2.14-pha-ty-ngo', palace: 'Phụ Mẫu', section: 'II.5.2.14', sourceLines: 'L7823',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Tý', 'Ngọ'], term: 'Phá Quân đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận cha mẹ có nền tảng kinh tế khá ổn dù nếp sinh hoạt trong nhà có thể thẳng tính, hay thay đổi.',
    practicalCueVi: 'Giữ sự bình tĩnh trước tính cách thẳng thắn và thống nhất rõ việc chung.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Miếu tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
    ttKey: 'pm_pha',
  },
  {
    id: 'TB-II.5.2.14-pha-dan-than', palace: 'Phụ Mẫu', section: 'II.5.2.14', sourceLines: 'L7825-7827',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Dần', 'Thân'], term: 'Phá Quân đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn lưu ý dễ có bất đồng quan điểm và sống tự lập xa nhà thường giữ được hòa khí tốt hơn.',
    practicalCueVi: 'Duy trì không gian sống độc lập hợp lý và tránh tranh luận lúc đang nóng giận.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Hãm tại Dần/Thân',
    ttKey: 'pm_pha',
  },
  {
    id: 'TB-II.5.2.14-pha-thin-tuat', palace: 'Phụ Mẫu', section: 'II.5.2.14', sourceLines: 'L7829-7831',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Thìn', 'Tuất'], term: 'Phá Quân đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả hoàn cảnh gia đình có phần vất vả, hai thế hệ khác tính và xu hướng sớm sống riêng.',
    practicalCueVi: 'Chủ động rèn tính tự chủ sớm và giữ sự tôn trọng khi trao đổi việc nhà.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ tại Thìn/Tuất',
    ttKey: 'pm_pha',
  },
  {
    id: 'TB-II.5.2.17-khong-kiep', palace: 'Phụ Mẫu', section: 'II.5.2.17', sourceLines: 'L7874-7876',
    kind: 'aux_any', stars: ['Địa Không', 'Địa Kiếp'], clean: 'no_tt', term: 'Địa Không / Địa Kiếp tại Phụ Mẫu',
    meaningVi: 'Nguồn lưu ý cha mẹ có thể vất vả trong cuộc sống và hai thế hệ dễ có khoảng cách trong cách nhìn nhận vấn đề.',
    practicalCueVi: 'Giảm kỳ vọng một chiều và trao đổi thực tế về khả năng hỗ trợ lẫn nhau.',
    flipVi: 'áp dụng khi Địa Không hoặc Địa Kiếp cư trực tiếp tại Phụ Mẫu và không gặp Tuần/Triệt',
  },
  {
    id: 'TB-II.5.2.18-xuong-khuc', palace: 'Phụ Mẫu', section: 'II.5.2.18', sourceLines: 'L7880',
    kind: 'aux_all', stars: ['Văn Xương', 'Văn Khúc'], forbid: ['Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp'], term: 'Văn Xương – Văn Khúc đồng cung Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý gia đình coi trọng học vấn, chữ nghĩa và có uy tín nhất định trong môi trường sống. Không bảo đảm chức vị.',
    practicalCueVi: 'Phát huy truyền thống học hỏi và trao đổi có lý lẽ, chừng mực trong gia đình.',
    flipVi: 'chỉ áp dụng khi Văn Xương và Văn Khúc đồng cung trực tiếp tại Phụ Mẫu (sạch sát tinh, Tuần/Triệt)',
  },
  {
    id: 'TB-II.5.2.19-khoi-viet', palace: 'Phụ Mẫu', section: 'II.5.2.19', sourceLines: 'L7884',
    kind: 'aux_any', stars: ['Thiên Khôi', 'Thiên Việt'], term: 'Thiên Khôi / Thiên Việt tại Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý cha mẹ thường giữ vai trò trụ cột, gánh vác trách nhiệm chính hoặc có uy tín trong họ hàng.',
    practicalCueVi: 'Ghi nhận vai trò gánh vác của cha mẹ và chủ động chia sẻ trách nhiệm khi trưởng thành.',
    flipVi: 'áp dụng khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Phụ Mẫu (hai sao không bao giờ đồng cung)',
    ttKey: 'pm_khoi_viet',
  },
  {
    id: 'TB-II.5.2.20-ta-huu-clean', palace: 'Phụ Mẫu', section: 'II.5.2.20', sourceLines: 'L7888-7889',
    kind: 'aux_all', stars: ['Tả Phụ', 'Hữu Bật'], term: 'Tả Phụ – Hữu Bật đồng cung Phụ Mẫu',
    meaningVi: 'Nguồn ghi nhận gia đình có không khí tương trợ và cha mẹ sẵn lòng hỗ trợ con trên nhiều phương diện.',
    practicalCueVi: 'Trao đổi cụ thể điều bạn cần giúp và giữ sự minh bạch khi nhận hỗ trợ từ gia đình.',
    flipVi: 'chỉ áp dụng khi Tả Phụ và Hữu Bật đồng cung trực tiếp tại Phụ Mẫu, không gặp Tuần/Triệt/Kình/Hóa Kỵ',
  },
  {
    id: 'TB-II.5.2.21-loc-ton', palace: 'Phụ Mẫu', section: 'II.5.2.21', sourceLines: 'L7894-7896',
    kind: 'aux_all', stars: ['Lộc Tồn'], clean: 'no_tt', term: 'Lộc Tồn tại Phụ Mẫu',
    meaningVi: 'Theo Nam Phái Tân Biên, cha mẹ có nền tảng tích lũy nhưng hai thế hệ dễ khác quan điểm về tiền bạc hoặc lối sống, thiên về tự lập riêng.',
    practicalCueVi: 'Tách bạch kế hoạch chi tiêu cá nhân và minh bạch khi bàn chuyện tài sản chung.',
    flipVi: 'chỉ áp dụng khi Lộc Tồn cư trực tiếp tại Phụ Mẫu (không gặp Tuần/Triệt) theo hệ Nam Phái',
    ttKey: 'pm_loc_ton',
  },
  {
    id: 'TB-II.5.2.22-hoa-loc', palace: 'Phụ Mẫu', section: 'II.5.2.22', sourceLines: 'L7900',
    kind: 'aux_all', stars: ['Hóa Lộc'], term: 'Hóa Lộc tại Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý điều kiện tài chính và nguồn lực của cha mẹ có nét thuận lợi hơn. Đây là điểm tham khảo, không bảo đảm mức tài sản.',
    practicalCueVi: 'Trân trọng nền tảng gia đình đi đôi với việc rèn kỷ luật tài chính cá nhân.',
    flipVi: 'chỉ áp dụng khi Hóa Lộc gắn trên sao cư trực tiếp tại Phụ Mẫu (không gặp Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.5.2.23-hoa-quyen', palace: 'Phụ Mẫu', section: 'II.5.2.23', sourceLines: 'L7904',
    kind: 'aux_all', stars: ['Hóa Quyền'], term: 'Hóa Quyền tại Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý cha mẹ có phong cách chủ động, quyết đoán và dễ có vị thế nhất định trong gia đình hoặc công việc. Không bảo đảm chức vụ.',
    practicalCueVi: 'Khi bất đồng, trình bày phương án rõ ràng bằng kết quả thực tế thay vì đối đầu cảm xúc.',
    flipVi: 'chỉ áp dụng khi Hóa Quyền gắn trên sao cư trực tiếp tại Phụ Mẫu (không gặp Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.5.2.24-hoa-khoa', palace: 'Phụ Mẫu', section: 'II.5.2.24', sourceLines: 'L7908',
    kind: 'aux_all', stars: ['Hóa Khoa'], term: 'Hóa Khoa tại Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý gia đình đề cao học vấn, cách ứng xử ôn hòa và uy tín trong cộng đồng. Không bảo đảm danh vị cụ thể.',
    practicalCueVi: 'Duy trì lối giao tiếp điềm đạm, lắng nghe và coi trọng chữ tín trong nhà.',
    flipVi: 'chỉ áp dụng khi Hóa Khoa gắn trên sao cư trực tiếp tại Phụ Mẫu (không gặp Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.5.2.25-ky-nhat-nguyet', palace: 'Phụ Mẫu', section: 'II.5.2.25', sourceLines: 'L7920',
    kind: 'aux_all', stars: ['Thái Dương', 'Thái Âm', 'Hóa Kỵ'], branches: ['Sửu', 'Mùi'], clean: 'no_tt', forbid: ['Kình Dương'],
    term: 'Nhật – Nguyệt – Hóa Kỵ (Sửu, Mùi)',
    meaningVi: 'Ngoại lệ riêng của Tân Biên: khi Nhật–Nguyệt đồng cung tại Sửu/Mùi gặp Hóa Kỵ lại mở ra nét thuận về nền tảng vật chất gia đình. Không bảo đảm tài sản.',
    practicalCueVi: 'Trân trọng điểm tựa từ gia đình đi đôi với việc rèn tính tự lập và giao tiếp cởi mở.',
    flipVi: 'chỉ áp dụng cho ngoại lệ Nam Phái khi Thái Dương, Thái Âm và Hóa Kỵ đồng cung tại Sửu/Mùi',
    ttKey: 'pm_nhat',
  },
  {
    id: 'TB-II.5.2.25-hoa-ky', palace: 'Phụ Mẫu', section: 'II.5.2.25', sourceLines: 'L7914-7918',
    kind: 'aux_all', stars: ['Hóa Kỵ'], clean: 'no_tt',
    forbid: ['Văn Xương', 'Văn Khúc', 'Kình Dương'],
    forbidCombos: [{ stars: ['Thái Dương', 'Thái Âm'], branches: ['Sửu', 'Mùi'] }],
    term: 'Hóa Kỵ tại Phụ Mẫu',
    meaningVi: 'Nguồn lưu ý trong nhà dễ bất đồng ý kiến hoặc hai thế hệ lệch nhịp suy nghĩ khi trao đổi chuyện chung.',
    practicalCueVi: 'Chọn thời điểm bình tĩnh để lắng nghe trọn vẹn góc nhìn của cha mẹ trước khi góp ý.',
    flipVi: 'áp dụng khi Hóa Kỵ cư trực tiếp tại Phụ Mẫu (tách riêng ngoại lệ Nhật–Nguyệt Sửu/Mùi và loại nhánh Xương–Khúc)',
  },
  {
    id: 'TB-II.5.2.26-ma-loc', palace: 'Phụ Mẫu', section: 'II.5.2.26', sourceLines: 'L7928',
    kind: 'aux_combo', stars: ['Thiên Mã'], anyOf: ['Lộc Tồn', 'Hóa Lộc'], branches: ['Dần', 'Thân', 'Tỵ', 'Hợi'],
    term: 'Thiên Mã gặp Lộc tại Phụ Mẫu',
    meaningVi: 'Nguồn ghi nhận nền tảng kinh tế cha mẹ khá thuận và con phù hợp tự lập, phát triển ở môi trường bên ngoài.',
    practicalCueVi: 'Mạnh dạn mở rộng cơ hội học tập, làm việc xa nhà trong khi giữ liên lạc ấm áp với cha mẹ.',
    flipVi: 'chỉ áp dụng khi Thiên Mã đồng cung Lộc Tồn hoặc Hóa Lộc tại Tứ Sinh (không gặp Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.5.2.26-ma-da', palace: 'Phụ Mẫu', section: 'II.5.2.26', sourceLines: 'L7930-7932',
    kind: 'aux_all', stars: ['Thiên Mã', 'Đà La'], branches: ['Tỵ', 'Hợi'], clean: 'no_tt',
    term: 'Thiên Mã – Đà La (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý dễ nảy sinh xung đột quan điểm kéo dài khi ở gần; tự lập ở xa thường giúp giảm căng thẳng.',
    practicalCueVi: 'Giữ không gian sống độc lập và chọn thời điểm bình tĩnh để trao đổi việc gia đình.',
    flipVi: 'chỉ áp dụng khi Thiên Mã và Đà La đồng cung trực tiếp tại Tỵ/Hợi (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.5.2.26-ma-base', palace: 'Phụ Mẫu', section: 'II.5.2.26', sourceLines: 'L7926',
    kind: 'aux_all', stars: ['Thiên Mã'], forbid: ['Lộc Tồn', 'Hóa Lộc', 'Đà La'], branches: ['Dần', 'Thân', 'Tỵ', 'Hợi'],
    term: 'Thiên Mã tại Phụ Mẫu',
    meaningVi: 'Nguồn mô tả cha mẹ năng động, có uy tín nhất định nhưng công việc hoặc hoàn cảnh dễ khiến các thành viên thường sống cách xa nhau.',
    practicalCueVi: 'Chủ động lên lịch thăm hỏi định kỳ vì lịch trình hai thế hệ dễ bận rộn, di chuyển nhiều.',
    flipVi: 'áp dụng khi Thiên Mã cư trực tiếp tại Tứ Sinh (đổi nhánh nếu đồng cung Lộc Tồn, Hóa Lộc hoặc Đà La)',
  },
  {
    id: 'TB-II.5.2.27-thai-tue-base', palace: 'Phụ Mẫu', section: 'II.5.2.27', sourceLines: 'L7940-7942',
    kind: 'aux_all', stars: ['Thái Tuế'], clean: 'no_tt', term: 'Thái Tuế tại Phụ Mẫu',
    meaningVi: 'Nguồn lưu ý trong nhà dễ có tranh luận về quan điểm và sự khác biệt tính cách giữa các thế hệ. Không quyết định kết cục gia đình.',
    practicalCueVi: 'Tập trung thống nhất việc cần làm thay vì tranh luận ai đúng ai sai trong nhà.',
    flipVi: 'áp dụng khi Thái Tuế cư trực tiếp tại Phụ Mẫu (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.5.2.28-co-qua-base', palace: 'Phụ Mẫu', section: 'II.5.2.28', sourceLines: 'L7948-7950',
    kind: 'aux_any', stars: ['Cô Thần', 'Quả Tú'], clean: 'no_tt', term: 'Cô Thần / Quả Tú tại Phụ Mẫu',
    meaningVi: 'Nguồn gợi ý xu hướng sống độc lập, mỗi người giữ không gian riêng rõ rệt và dễ lệch nhịp nếu ở quá sát nhau.',
    practicalCueVi: 'Tôn trọng sự riêng tư của mỗi người đồng thời duy trì những dịp sum họp ngắn, chất lượng.',
    flipVi: 'áp dụng khi Cô Thần hoặc Quả Tú cư trực tiếp tại Phụ Mẫu (hai sao luôn cách 4 cung tam hợp)',
  },
  {
    id: 'TB-II.5.2.30-tuan-triet', palace: 'Phụ Mẫu', section: 'II.5.2.30', sourceLines: 'L7958-7966',
    kind: 'tuan_triet', stars: [], clean: 'tt_only', term: 'Tuần Trung hoặc Triệt Lộ tại Phụ Mẫu',
    meaningVi: 'Tuần Trung hoặc Triệt Lộ án ngữ Phụ Mẫu báo hiệu xu hướng sớm sống tự lập hoặc sớm xa cách hai thân; khi luận cung này cần nhận định đảo chiều ảnh hưởng của các sao tọa thủ (cát tinh giảm lực, bất lợi dịu bớt).',
    practicalCueVi: 'Chủ động xây dựng năng lực tự lập sớm, đồng thời duy trì liên lạc đều đặn và thăm hỏi cha mẹ khi sống cách xa.',
    flipVi: 'chỉ áp dụng khi Tuần Trung hoặc Triệt Lộ án ngữ trực tiếp tại Phụ Mẫu',
  },
  {
    id: 'TB-II.5.2.31-vcd', palace: 'Phụ Mẫu', section: 'II.5.2.31', sourceLines: 'L7968-7970',
    kind: 'vcd', stars: [], clean: 'any', term: 'Phụ Mẫu Vô Chính Diệu (tham chiếu sao mượn đối cung)',
    meaningVi: 'Nguồn ghi nhận khi cung Phụ Mẫu thuộc thế Vô Chính Diệu, cần tham khảo các chính tinh mượn xung chiếu từ cung đối chiếu kết hợp phụ tinh tại bản cung để nhận định nền tảng gia đình và nhịp gắn kết hai thế hệ; sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp.',
    practicalCueVi: 'Đọc tổng hợp hoàn cảnh thực tế cùng nhịp giao tiếp hằng ngày với cha mẹ thay vì dựa vào một dấu hiệu đơn lẻ.',
    flipVi: 'chỉ áp dụng khi Phụ Mẫu thuộc thế Vô Chính Diệu và có sao mượn xung chiếu từ cung đối chiếu (sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
  },

  // =========================================================================
  // 2. NÔ BỘC / GIAO HỮU (II.9) — 13 safe sections, 74 verified Nam Phái rules
  // =========================================================================
  // --- II.9.1 Chính đoán: 14 Chính Tinh (Miếu/Vượng/Đắc vs Hãm + song tinh) ---
  {
    id: 'TB-II.9.1-tu-vi-ngo', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Ngọ'], term: 'Tử Vi đơn thủ (Ngọ)',
    meaningVi: 'Theo Nam Phái Tân Biên, Tử Vi sáng tại Ngọ trong Nô Bộc phản ánh vòng bạn bè và cộng sự có nền tảng vững, trọng uy tín và sẵn lòng nâng đỡ khi trao đổi công bằng.',
    practicalCueVi: 'Giữ tác phong đĩnh đạc, tôn trọng ranh giới vai trò để phát huy lực cộng tác từ những người có vị thế.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Ngọ (Miếu); khác với Tý hoặc khi đồng cung chính tinh khác',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-vi-ty', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Tý'], term: 'Tử Vi đơn thủ (Tý)',
    meaningVi: 'Nguồn gợi ý vòng bạn bè ở mức ổn định, vẫn có người đáng tin nhưng mỗi bên đều giữ chủ kiến riêng nên cần sự khéo léo khi phân công.',
    practicalCueVi: 'Chủ động lắng nghe ý kiến cộng sự và thống nhất mục tiêu chung ngay từ đầu dự án.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Tý; khác với Ngọ hoặc khi đồng cung chính tinh khác',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-phu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Tử Vi', 'Thiên Phủ'], branches: ['Dần', 'Thân'], term: 'Tử Vi – Thiên Phủ (Dần, Thân)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự nhiều người chín chắn, điều kiện ổn định và có lòng tốt; hợp tác dài hạn thuận lợi khi phân minh quyền lợi.',
    practicalCueVi: 'Xây dựng mạng lưới đối tác bền vững dựa trên chữ tín và quy chuẩn làm việc rõ ràng.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Thiên Phủ đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-tuong', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Tử Vi', 'Thiên Tướng'], branches: ['Thìn', 'Tuất'], term: 'Tử Vi – Thiên Tướng (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận cộng sự và bạn bè đàng hoàng, có nguyên tắc và tinh thần hỗ trợ thiết thực trong công việc chung.',
    practicalCueVi: 'Giao việc theo quy trình chuẩn mực để người cộng tác phát huy trọn sự tận tâm và công tâm.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Thiên Tướng đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-tham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10678',
    kind: 'pair', stars: ['Tử Vi', 'Tham Lang'], branches: ['Mão', 'Dậu'], term: 'Tử Vi – Tham Lang (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý vòng giao du xã giao rộng, nhiều sắc thái nhưng thiếu sự đồng điệu sâu nếu chỉ dựa vào cảm hứng bề ngoài.',
    practicalCueVi: 'Tách bạch mối quan hệ xã giao vui vẻ với đối tác làm ăn thực chất bằng thỏa thuận cụ thể.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Tham Lang đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-sat', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Tử Vi', 'Thất Sát'], branches: ['Tỵ', 'Hợi'], term: 'Tử Vi – Thất Sát (Tỵ, Hợi)',
    meaningVi: 'Nguồn mô tả bạn bè và người dưới quyền có năng lực thực thi mạnh, quyết đoán; tuy vậy dễ xảy ra tranh chấp cách làm nếu không chốt quyền quyết định rõ.',
    practicalCueVi: 'Thống nhất quyền hạn dứt khoát và tôn trọng năng lực chuyên môn để giữ đội ngũ gắn kết.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Thất Sát đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tu-pha', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Tử Vi', 'Phá Quân'], branches: ['Sửu', 'Mùi'], term: 'Tử Vi – Phá Quân (Sửu, Mùi)',
    meaningVi: 'Nguồn gợi ý cộng sự có sức xông pha và dám đổi mới, nhưng dễ thay đổi hướng đi đột ngột nên cần cơ chế phối hợp linh hoạt.',
    practicalCueVi: 'Đặt mốc kiểm tra tiến độ rõ ràng và chủ động giữ phương án dự phòng nhân sự.',
    flipVi: 'chỉ áp dụng khi Tử Vi và Phá Quân đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-co-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Tỵ'], term: 'Thiên Cơ đơn thủ (Tý, Ngọ, Sửu, Mùi, Tỵ)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự nhanh nhạy ý tưởng, giỏi xoay xở kỹ thuật và thường mang lại nhiều góc nhìn sáng kiến khi hợp tác.',
    practicalCueVi: 'Khuyến khích trao đổi giải pháp mở nhưng cần chốt danh sách đầu việc để tránh đổi kế hoạch liên tục.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ sáng tại Tý/Ngọ/Sửu/Mùi/Tỵ; khác với Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-co-hoi', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Hợi'], term: 'Thiên Cơ đơn thủ (Hợi)',
    meaningVi: 'Nguồn lưu ý mối quan hệ cộng sự dễ thay đổi nhân sự nhanh hoặc thiếu sự kiên định lâu dài khi gặp việc khó.',
    practicalCueVi: 'Xây dựng quy trình bàn giao gọn rõ để công việc không bị gián đoạn khi cộng sự thay đổi.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ tại Hợi; khác với các cung sáng',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-co-luong', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thiên Cơ', 'Thiên Lương'], branches: ['Thìn', 'Tuất'], term: 'Thiên Cơ – Thiên Lương (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận bạn bè và đồng nghiệp giàu kinh nghiệm, sống có nguyên tắc và hay đóng vai trò cố vấn hữu ích khi bạn cần lời khuyên.',
    practicalCueVi: 'Chủ động tham vấn những người bạn chín chắn đồng thời giữ tính độc lập trong quyết định cuối cùng.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ và Thiên Lương đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-co-nguyet-than', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Thân'], term: 'Thiên Cơ – Thái Âm (Thân)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự tinh tế, khéo léo, phối hợp mềm mỏng nên dễ tạo được sự hỗ trợ ăn ý trong công việc.',
    practicalCueVi: 'Duy trì nhịp trao đổi nhẹ nhàng, ghi nhận sự tỉ mỉ của đồng nghiệp để giữ gắn bó dài lâu.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung sáng tại Thân; khác với Dần',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-co-nguyet-dan', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Dần'], term: 'Thiên Cơ – Thái Âm (Dần)',
    meaningVi: 'Nguồn lưu ý quan hệ cộng sự tuy khéo léo lúc đầu nhưng dễ thiếu sự bền bỉ hoặc phân tán theo thời gian.',
    practicalCueVi: 'Làm rõ trách nhiệm thực tế và kiểm tra tiến độ đều đặn thay vì chỉ dựa vào thiện cảm ban đầu.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung tại Dần; khác với Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-co-cu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thiên Cơ', 'Cự Môn'], branches: ['Mão', 'Dậu'], term: 'Thiên Cơ – Cự Môn (Mão, Dậu)',
    meaningVi: 'Nguồn gợi ý bạn bè và cộng sự giỏi lập luận, sắc bén về ngôn từ; dễ góp ý thẳng giúp sáng việc nhưng cần tránh tranh cãi kéo dài.',
    practicalCueVi: 'Hướng các buổi thảo luận vào dữ kiện cụ thể và chốt biên bản ngắn gọn sau mỗi lần trao đổi.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ và Cự Môn đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thai-duong-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Thìn', 'Tỵ', 'Ngọ'], term: 'Thái Dương đơn thủ (Thìn, Tỵ, Ngọ)',
    meaningVi: 'Nguồn mô tả vòng bạn bè rộng rãi, cởi mở và nhiều người nhiệt tình giúp đỡ công khai khi công việc cần chung sức.',
    practicalCueVi: 'Tận dụng sự minh bạch và tinh thần cởi mở để mở rộng hợp tác lành mạnh với mạng lưới quen biết.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ sáng tại Thìn/Tỵ/Ngọ; khác với Tuất/Hợi/Tý',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thai-duong-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Tuất', 'Hợi', 'Tý'], term: 'Thái Dương đơn thủ (Tuất, Hợi, Tý)',
    meaningVi: 'Nguồn lưu ý dễ chịu phần vất vả cho bạn bè hoặc cộng sự, bỏ công hỗ trợ nhiều nhưng khó nhận lại sự đáp đền tương xứng ngay.',
    practicalCueVi: 'Đặt giới hạn hỗ trợ hợp lý theo khả năng thực tế để tránh kiệt sức vì nể nang.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ tại Tuất/Hợi/Tý; khác với Thìn/Tỵ/Ngọ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-nhat-nguyet', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thái Dương', 'Thái Âm'], branches: ['Sửu', 'Mùi'], term: 'Thái Dương – Thái Âm (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận vòng giao lưu có cả người năng động đối ngoại lẫn người tỉ mỉ hậu cần, nhưng nhịp hợp tác đôi khi thay đổi giữa nóng và nguội.',
    practicalCueVi: 'Giữ nhịp trao đổi đều đặn và phân công đúng sở trường của từng người trong nhóm.',
    flipVi: 'chỉ áp dụng khi Thái Dương và Thái Âm đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-khuc-thin-tuat', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10513-10700',
    kind: 'solo', stars: ['Vũ Khúc'], branches: ['Thìn', 'Tuất'], term: 'Vũ Khúc đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự thực tế, giỏi năng lực chuyên môn hoặc kinh doanh, trọng hiệu quả hơn lời nói xã giao.',
    practicalCueVi: 'Hợp tác dựa trên con số, tiến độ và quyền lợi rõ ràng để xây dựng niềm tin bền vững.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-phu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10513-10700',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Phủ'], branches: ['Tý', 'Ngọ'], term: 'Vũ Khúc – Thiên Phủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận bạn bè và đối tác có điều kiện ổn định, làm việc chắc tay và có tinh thần hỗ trợ thiết thực.',
    practicalCueVi: 'Tôn trọng kỷ luật tài chính chung và giữ chữ tín để phát huy các mối quan hệ đối tác chất lượng.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thiên Phủ đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-tuong', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10513-10700',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Tướng'], branches: ['Dần', 'Thân'], term: 'Vũ Khúc – Thiên Tướng (Dần, Thân)',
    meaningVi: 'Nguồn mô tả nhóm cộng sự và bạn bè vừa vững năng lực thực thi vừa giữ nguyên tắc công tâm, đáng tin cậy khi hợp tác.',
    practicalCueVi: 'Phối hợp minh bạch từ đầu đến cuối để duy trì mạng lưới cộng sự trung thành lâu dài.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thiên Tướng đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-tham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Vũ Khúc', 'Tham Lang'], branches: ['Sửu', 'Mùi'], term: 'Vũ Khúc – Tham Lang (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận vòng bạn bè năng động, giỏi xoay xở và có nhiều người tháo vát trong làm ăn; cần phân tách rạch ròi tài chính chung.',
    practicalCueVi: 'Hợp tác theo từng dự án có định mức rõ ràng thay vì để lợi ích đan xen mơ hồ.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Tham Lang đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-sat', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10678',
    kind: 'pair', stars: ['Vũ Khúc', 'Thất Sát'], branches: ['Mão', 'Dậu'], term: 'Vũ Khúc – Thất Sát (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý cộng sự và bạn bè có tính khí cứng rắn, làm việc quyết liệt nhưng dễ va chạm quan điểm nếu hợp tác quá sát.',
    practicalCueVi: 'Phân ranh giới nhiệm vụ rạch ròi và giải quyết bất đồng bằng tiêu chí công việc khách quan.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thất Sát đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-vu-pha', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10527-10654',
    kind: 'pair', stars: ['Vũ Khúc', 'Phá Quân'], branches: ['Tỵ', 'Hợi'], term: 'Vũ Khúc – Phá Quân (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý mối quan hệ cộng sự và bạn bè dễ biến động nhanh, khó giữ gắn bó bền lâu nếu thiếu quy ước rõ về tài chính và trách nhiệm.',
    practicalCueVi: 'Tránh hùn hạp cảm tính hoặc đứng tên bảo lãnh chung; ưu tiên tự chủ khâu then chốt.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Phá Quân đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-dong-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Mão', 'Tỵ', 'Hợi'], term: 'Thiên Đồng đơn thủ (Mão, Tỵ, Hợi)',
    meaningVi: 'Nguồn mô tả bạn bè hòa đồng, thiện chí và dễ tạo không khí vui vẻ nhẹ nhàng khi cùng làm việc hoặc chia sẻ đời sống.',
    practicalCueVi: 'Nuôi dưỡng các mối quan hệ chân thành đồng thời giữ lịch trình làm việc kỷ luật để đạt hiệu quả.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ sáng tại Mão/Tỵ/Hợi; khác với Thìn/Tuất/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-dong-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Thìn', 'Tuất', 'Dậu'], term: 'Thiên Đồng đơn thủ (Thìn, Tuất, Dậu)',
    meaningVi: 'Nguồn lưu ý vòng bạn bè tuy dễ gần nhưng dễ thay đổi sở thích hoặc thiếu bền bỉ khi công việc bước vào giai đoạn áp lực.',
    practicalCueVi: 'Phân chia rõ hạng mục bắt buộc và hạn chót thay vì trông đợi sự tự giác hoàn toàn.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Thìn/Tuất/Dậu; khác với Mão/Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-dong-am-ty', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Tý'], term: 'Thiên Đồng – Thái Âm (Tý)',
    meaningVi: 'Nguồn mô tả bạn bè ôn hòa, chu đáo và dễ đồng cảm; môi trường cộng sự êm ấm, thuận lợi cho các việc cần sự khéo léo phối hợp.',
    practicalCueVi: 'Gìn giữ sự chân thành và phản hồi kịp thời để duy trì sự ăn ý bền vững trong nhóm.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung sáng tại Tý; khác với Ngọ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-dong-am-ngo', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Ngọ'], term: 'Thiên Đồng – Thái Âm (Ngọ)',
    meaningVi: 'Nguồn lưu ý quan hệ bạn bè và cộng sự dễ nặng cảm tính, có lúc thân gần rồi lại xa cách khi khác kỳ vọng.',
    practicalCueVi: 'Trao đổi rõ kỳ vọng thực tế ngay từ đầu để tránh hụt hẫng vì cả nể.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Ngọ; khác với Tý',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-dong-luong', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thiên Đồng', 'Thiên Lương'], branches: ['Dần', 'Thân'], term: 'Thiên Đồng – Thiên Lương (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận bạn bè hiền hòa, có lòng tốt và nhiều người sẵn lòng chỉ bảo, hỗ trợ khi công việc gặp vướng mắc.',
    practicalCueVi: 'Trân trọng các mối quan hệ lâu năm và chủ động trao đổi kinh nghiệm hai chiều.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Thiên Lương đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-dong-cu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'pair', stars: ['Thiên Đồng', 'Cự Môn'], branches: ['Sửu', 'Mùi'], term: 'Thiên Đồng – Cự Môn (Sửu, Mùi)',
    meaningVi: 'Nguồn lưu ý giữa bạn bè hoặc cộng sự dễ nảy sinh hiểu lầm lời nói hoặc bất đồng âm ỉ nếu không tháo gỡ kịp thời.',
    practicalCueVi: 'Nói chuyện thẳng thắn trên tinh thần xây dựng, tránh suy đoán ý định của nhau qua lời kể lại.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng và Cự Môn đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-trinh-dan-than', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'solo', stars: ['Liêm Trinh'], branches: ['Dần', 'Thân'], term: 'Liêm Trinh đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự có cá tính sắc sảo, trọng nguyên tắc và giỏi xử lý tình huống khó khi cùng chí hướng.',
    practicalCueVi: 'Giữ sự minh bạch và tôn trọng chuẩn mực chung để cộng sự có năng lực gắn bó lâu dài.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-phu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Phủ'], branches: ['Thìn', 'Tuất'], term: 'Liêm Trinh – Thiên Phủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận bạn bè và đối tác vừa vững nền tảng thực tế vừa rõ kỷ luật; hợp tác ổn định khi có thỏa thuận chặt chẽ.',
    practicalCueVi: 'Tập trung xây dựng quan hệ đối tác dài hạn trên nền tảng cam kết minh bạch.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-tuong', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Tướng'], branches: ['Tý', 'Ngọ'], term: 'Liêm Trinh – Thiên Tướng (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả cộng sự đàng hoàng, có tinh thần trách nhiệm và khả năng hỗ trợ tốt khi quyền hạn được phân định rõ.',
    practicalCueVi: 'Ghi nhận đóng góp công bằng và phân rạch ròi vai trò đại diện trong tập thể.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thiên Tướng đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-tham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10565-10679',
    kind: 'pair', stars: ['Liêm Trinh', 'Tham Lang'], branches: ['Tỵ', 'Hợi'], term: 'Liêm Trinh – Tham Lang (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý vòng giao lưu phức tạp, dễ phát sinh rắc rối lợi ích hoặc cạnh tranh ngầm nếu hợp tác thiếu kiểm chứng.',
    practicalCueVi: 'Chọn lọc kỹ đối tác, tránh chia sẻ bí mật công việc và luôn giữ chứng từ giao dịch đầy đủ.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Tham Lang đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-sat', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'pair', stars: ['Liêm Trinh', 'Thất Sát'], branches: ['Sửu', 'Mùi'], term: 'Liêm Trinh – Thất Sát (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận bạn bè và cộng sự quyết liệt, dám xông pha việc khó nhưng dễ xung đột quan điểm nếu thiếu kỷ luật phân quyền.',
    practicalCueVi: 'Đặt mục tiêu đo được rõ ràng và giải quyết mâu thuẫn nhanh gọn dựa trên kết quả thực tế.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thất Sát đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-liem-pha', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10565-10679',
    kind: 'pair', stars: ['Liêm Trinh', 'Phá Quân'], branches: ['Mão', 'Dậu'], term: 'Liêm Trinh – Phá Quân (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý quan hệ với người dưới quyền hoặc bạn bè dễ thiếu ổn định, hay bất đồng cách làm hoặc thay đổi bất ngờ.',
    practicalCueVi: 'Giữ ranh giới công việc rõ ràng và kiểm tra cam kết theo từng mốc ngắn thay vì thả nổi.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Phá Quân đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-phu-dac', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Tỵ', 'Mùi', 'Hợi'], term: 'Thiên Phủ đơn thủ (Tỵ, Mùi, Hợi)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự điềm đạm, chắc chắn, có nền tảng ổn định và đáng tin cậy khi hợp tác lâu dài.',
    practicalCueVi: 'Nuôi dưỡng các mối quan hệ đối tác ổn định, ưu tiên chất lượng tin cậy hơn số lượng đông.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Tỵ/Mùi/Hợi; khác với Sửu/Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-phu-binh', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Sửu', 'Mão', 'Dậu'], term: 'Thiên Phủ đơn thủ (Sửu, Mão, Dậu)',
    meaningVi: 'Nguồn ghi nhận quan hệ bạn bè ở mức ôn hòa, an toàn và chừng mực; sự hỗ trợ diễn ra đều đặn khi đôi bên giữ chữ tín.',
    practicalCueVi: 'Chủ động kết nối định kỳ và làm rõ phần việc đôi bên cùng hưởng lợi.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Sửu/Mão/Dậu; khác với Tỵ/Mùi/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thai-am-mieu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Dậu', 'Tuất', 'Hợi'], term: 'Thái Âm đơn thủ (Dậu, Tuất, Hợi)',
    meaningVi: 'Nguồn mô tả bạn bè tinh tế, kín kẽ và có lòng tốt; thường gặp người đồng hành chu đáo, hỗ trợ hậu cần rất đắc lực.',
    practicalCueVi: 'Trân trọng những cộng sự làm việc thầm lặng và giữ cách giao tiếp tinh tế, tôn trọng.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ sáng tại Dậu/Tuất/Hợi; khác với Mão/Thìn/Tỵ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thai-am-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Mão', 'Thìn', 'Tỵ'], term: 'Thái Âm đơn thủ (Mão, Thìn, Tỵ)',
    meaningVi: 'Nguồn lưu ý dễ nảy sinh hiểu lầm ngầm hoặc thiếu sự gắn kết bền lâu trong vòng bạn bè nếu ngại trao đổi thẳng thắn.',
    practicalCueVi: 'Hỏi thẳng nhẹ nhàng khi có điểm chưa rõ thay vì giữ suy đoán trong lòng.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ tại Mão/Thìn/Tỵ; khác với Dậu/Tuất/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tham-lang-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Dần', 'Thân', 'Thìn', 'Tuất'], term: 'Tham Lang đơn thủ (Dần, Thân, Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả vòng giao du rộng mở, bạn bè đa tài và năng động; thuận lợi mở rộng mối quan hệ khi biết chọn lọc người cùng giá trị.',
    practicalCueVi: 'Biến mạng lưới giao tiếp rộng thành hợp tác thực tế bằng kế hoạch và cam kết cụ thể.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ sáng tại Dần/Thân/Thìn/Tuất; khác với Tý/Ngọ',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-tham-lang-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10565-10679',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Tý', 'Ngọ'], term: 'Tham Lang đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý vòng xã giao dễ thiên về hưởng thụ hoặc thiếu chiều sâu, khó trông cậy dài hạn nếu thiếu chọn lọc.',
    practicalCueVi: 'Ưu tiên giữ vài người bạn thực tâm và tránh bị cuốn theo lời rủ rê thiếu tính toán.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ tại Tý/Ngọ; khác với Dần/Thân/Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-cu-mon-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Tý', 'Ngọ', 'Hợi'], term: 'Cự Môn đơn thủ (Tý, Ngọ, Hợi)',
    meaningVi: 'Nguồn ghi nhận bạn bè và cộng sự sắc sảo, phản biện rõ ràng và giỏi thương lượng; hợp tác hiệu quả khi mọi điều khoản đều minh bạch.',
    practicalCueVi: 'Đón nhận góp ý phản biện mang tính chuyên môn và chốt thỏa thuận rõ bằng văn bản.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ sáng tại Tý/Ngọ/Hợi; khác với Thìn/Tỵ/Tuất',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-cu-mon-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Thìn', 'Tỵ', 'Tuất'], term: 'Cự Môn đơn thủ (Thìn, Tỵ, Tuất)',
    meaningVi: 'Nguồn lưu ý giao tiếp với bạn bè hoặc cộng sự dễ phát sinh thị phi, tranh luận hoặc hiểu sai ý nếu nói chuyện thiếu mềm mỏng.',
    practicalCueVi: 'Giữ lời ăn tiếng nói chừng mực, kiểm chứng thông tin và tránh tham gia bình phẩm sau lưng.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ tại Thìn/Tỵ/Tuất; khác với Tý/Ngọ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-cu-nhat-dan', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Dần'], term: 'Thái Dương – Cự Môn (Dần)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự quang minh, nói năng thuyết phục và dễ hỗ trợ mở rộng danh tiếng hoặc cơ hội đối ngoại.',
    practicalCueVi: 'Tận dụng sự trao đổi thẳng thắn, công khai để thúc đẩy các dự án hợp tác chung.',
    flipVi: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Dần; khác với Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-cu-nhat-than', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Thân'], term: 'Thái Dương – Cự Môn (Thân)',
    meaningVi: 'Nguồn lưu ý dù lúc đầu dễ hòa hợp nhưng về sau có thể phát sinh bất đồng quan điểm hoặc tranh luận cách phân công.',
    practicalCueVi: 'Định kỳ rà soát lại kỳ vọng giữa các thành viên để tháo gỡ sớm điểm vênh.',
    flipVi: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Thân; khác với Dần',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-tuong-dac', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10513-10700',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Sửu', 'Mùi', 'Tỵ', 'Hợi'], term: 'Thiên Tướng đơn thủ (Sửu, Mùi, Tỵ, Hợi)',
    meaningVi: 'Nguồn mô tả bạn bè và người hỗ trợ trung thực, đàng hoàng, biết giữ lời hứa và sẵn sàng đứng ra đỡ đần công việc chung.',
    practicalCueVi: 'Đối xử công tâm, giữ chữ tín để duy trì đội ngũ cộng sự gắn bó bền bỉ.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ sáng tại Sửu/Mùi/Tỵ/Hợi; khác với Mão/Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-tuong-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10518-10703',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Mão', 'Dậu'], term: 'Thiên Tướng đơn thủ (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý cộng sự tuy có thiện chí nhưng năng lực hỗ trợ hoặc tính bền bỉ dễ hạn chế, khó gánh trọn khâu then chốt thay bạn.',
    practicalCueVi: 'Chủ động nắm phần việc cốt lõi và hướng dẫn quy trình cụ thể cho người phụ giúp.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ tại Mão/Dậu; khác với Sửu/Mùi/Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-luong-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi'], term: 'Thiên Lương đơn thủ (Tý, Ngọ, Sửu, Mùi)',
    meaningVi: 'Nguồn mô tả dễ gặp bạn bè đứng đắn, bậc đàn anh hoặc cộng sự chín chắn sẵn sàng góp ý chân thành và nâng đỡ đúng lúc.',
    practicalCueVi: 'Giữ sự khiêm tốn lắng nghe kinh nghiệm của người đi trước trong mạng lưới chuyên môn.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ sáng tại Tý/Ngọ/Sửu/Mùi; khác với Tỵ/Hợi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-thien-luong-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Lương đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý bạn bè có xu hướng sống tự do, hay thay đổi chỗ ở hoặc công việc nên khó giữ sự gắn bó thường xuyên.',
    practicalCueVi: 'Tôn trọng nhịp sống riêng của mỗi người và duy trì liên lạc gọn nhẹ vào dịp thích hợp.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ tại Tỵ/Hợi; khác với Tý/Ngọ/Sửu/Mùi',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-duong-luong-mao', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10530-10668',
    kind: 'pair', stars: ['Thái Dương', 'Thiên Lương'], branches: ['Mão'], term: 'Thái Dương – Thiên Lương (Mão)',
    meaningVi: 'Nguồn ghi nhận bạn bè và cộng sự ngay thẳng, học thức tốt và hay giúp đỡ công tâm trong công việc lẫn định hướng chuyên môn.',
    practicalCueVi: 'Phát huy tinh thần trao đổi minh bạch và gắn kết với những người có chung chuẩn mực nghề nghiệp.',
    flipVi: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung sáng tại Mão; khác với Dậu',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-duong-luong-dau', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10510-10640',
    kind: 'pair', stars: ['Thái Dương', 'Thiên Lương'], branches: ['Dậu'], term: 'Thái Dương – Thiên Lương (Dậu)',
    meaningVi: 'Nguồn lưu ý quan hệ cộng sự đôi khi thiếu đồng nhất về nguyên tắc, dễ hao sức giải thích nếu thiếu quy trình chung.',
    practicalCueVi: 'Thống nhất nguyên tắc làm việc rõ từ đầu thay vì tranh luận nguyên tắc giữa chừng.',
    flipVi: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Dậu; khác với Mão',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-that-sat-mieu', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ', 'Dần', 'Thân'], term: 'Thất Sát đơn thủ (Tý, Ngọ, Dần, Thân)',
    meaningVi: 'Nguồn mô tả bạn bè và cộng sự có năng lực thực chiến mạnh, dứt khoát và dám nhận việc khó; tuy vậy tính tự chủ cao nên dễ lệch nhịp nếu phân quyền mờ.',
    practicalCueVi: 'Giao mục tiêu rõ ràng, trao quyền có giới hạn và giữ sự tôn trọng thẳng thắn khi phối hợp.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ sáng tại Tý/Ngọ/Dần/Thân và không gặp Tuần/Triệt (khi gặp Tuần/Triệt xét nhánh Tuần–Triệt)',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-that-sat-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10565-10679',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Thìn', 'Tuất'], term: 'Thất Sát đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý quan hệ với người hỗ trợ hoặc bạn bè dễ thiếu bền bỉ, dễ xảy ra mâu thuẫn lợi ích hoặc bất đồng cách làm.',
    practicalCueVi: 'Giữ quyền kiểm soát các khâu quan trọng và xác minh kỹ cam kết trước khi giao phó việc lớn.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ tại Thìn/Tuất; khác với Tý/Ngọ/Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-pha-quan-sang', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10550-10675',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất'], term: 'Phá Quân đơn thủ (Tý, Ngọ, Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận bạn bè và cộng sự giỏi tiên phong, tháo vát khi mở hướng mới, nhưng quan hệ thường tụ tán theo từng chặng dự án.',
    practicalCueVi: 'Hợp tác linh hoạt theo từng giai đoạn mục tiêu và luôn chuẩn bị sẵn quy trình bàn giao.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ sáng tại Tý/Ngọ/Thìn/Tuất; khác với Dần/Thân',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.1-pha-quan-ham', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10565-10679',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Dần', 'Thân'], term: 'Phá Quân đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn lưu ý nhân sự hỗ trợ khó ổn định lâu dài, dễ phát sinh thay đổi bất ngờ hoặc bất mãn ngầm nếu thiếu kiểm soát.',
    practicalCueVi: 'Phân nhỏ đầu việc, chốt nghiệm thu từng bước và tránh phụ thuộc hoàn toàn vào một cá nhân.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ tại Dần/Thân; khác với Tý/Ngọ/Thìn/Tuất',
    ttKey: 'nb_chung',
  },
  // --- II.9.1 Vô Chính Diệu & II.9.2.11 Tuần / Triệt (bao gồm Thất Sát + Triệt Lộ) ---
  {
    id: 'TB-II.9.1-vcd', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10714-10716',
    kind: 'vcd', stars: [], clean: 'any', term: 'Nô Bộc Vô Chính Diệu (tham chiếu sao mượn đối cung)',
    meaningVi: 'Nguồn ghi nhận khi cung Nô Bộc thuộc thế Vô Chính Diệu, cần tham khảo các chính tinh mượn xung chiếu từ cung Huynh Đệ kết hợp phụ tinh tại bản cung để nhận định chất lượng vòng bạn bè và cộng sự; sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp.',
    practicalCueVi: 'Đánh giá đối tác và bạn bè qua hành động thực tế qua thời gian thay vì ấn tượng ban đầu.',
    flipVi: 'chỉ áp dụng khi Nô Bộc thuộc thế Vô Chính Diệu và có sao mượn xung chiếu từ cung đối chiếu (sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.2.11-that-sat-tuan-triet', palace: 'Nô Bộc', section: 'II.9.2.11', sourceLines: 'L10804-10812',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ', 'Dần', 'Thân'], clean: 'tt_only',
    term: 'Thất Sát gặp Tuần Trung / Triệt Lộ tại Nô Bộc (Tý, Ngọ, Dần, Thân)',
    meaningVi: 'Theo Nam Phái Tân Biên, Thất Sát tọa thủ Nô Bộc gặp Tuần Trung hoặc Triệt Lộ án ngữ làm tiết chế bớt sức xung đột gay gắt nhưng khiến việc tìm và giữ cộng sự đắc lực thường trải qua nhịp trước khó sau dễ, khó gắn bó trọn vẹn nếu thiếu phân quyền minh bạch.',
    practicalCueVi: 'Chấp nhận giai đoạn chọn lọc nhân sự ban đầu, phân định rõ trách nhiệm và duy trì cơ chế hợp tác linh hoạt.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ tại Tý/Ngọ/Dần/Thân và có Tuần Trung hoặc Triệt Lộ án ngữ trực tiếp tại Nô Bộc',
    ttKey: 'nb_chung',
  },
  {
    id: 'TB-II.9.2.11-tuan-triet', palace: 'Nô Bộc', section: 'II.9.2.11', sourceLines: 'L10804-10812',
    kind: 'tuan_triet', stars: [], clean: 'tt_only', term: 'Tuần Trung / Triệt Lộ án ngữ tại Nô Bộc',
    meaningVi: 'Theo Nam Phái Tân Biên, khi Tuần Trung hoặc Triệt Lộ án ngữ Nô Bộc, việc tìm người hỗ trợ thường trước khó sau dễ nhưng cũng khó duy trì lâu bền; đồng thời làm giảm độ sáng của cát tinh hoặc tiết chế bớt thế gắt của sao mờ ám.',
    practicalCueVi: 'Kiên nhẫn chọn lọc cộng sự qua từng chặng và tách bạch chuyện hợp tác ăn ý ban đầu với cam kết dài hạn.',
    flipVi: 'chỉ áp dụng khi Tuần Trung hoặc Triệt Lộ án ngữ trực tiếp tại Nô Bộc',
    ttKey: 'nb_chung',
  },
  // --- II.9.2 Phụ đoán: Cát tinh, Sát tinh & Tổ hợp trọng yếu ---
  {
    id: 'TB-II.9.2.1-xuong-khuc', palace: 'Nô Bộc', section: 'II.9.2.1', sourceLines: 'L10728-10740',
    kind: 'aux_any', stars: ['Văn Xương', 'Văn Khúc'], term: 'Văn Xương / Văn Khúc tại Nô Bộc',
    meaningVi: 'Nguồn mô tả vòng bạn bè và cộng sự có nhiều người học thức, giỏi diễn đạt hoặc có danh chức; khi bản cung sáng sủa thì kết giao người tri thức càng thêm thuận lợi.',
    practicalCueVi: 'Chủ động kết nối với nhóm bạn chuyên môn, học thuật và trao đổi rõ nguyên tắc hợp tác.',
    flipVi: 'áp dụng khi Văn Xương hoặc Văn Khúc cư trực tiếp tại Nô Bộc (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.9.2.1-khoi-viet', palace: 'Nô Bộc', section: 'II.9.2.1', sourceLines: 'L10728-10740',
    kind: 'aux_any', stars: ['Thiên Khôi', 'Thiên Việt'], term: 'Thiên Khôi / Thiên Việt tại Nô Bộc',
    meaningVi: 'Nguồn gợi ý dễ kết giao với bạn bè hoặc cộng sự có uy tín, vị thế xã hội tốt và có khả năng nâng đỡ đúng thời điểm khi bản cung sáng sủa.',
    practicalCueVi: 'Giữ tác phong chuyên nghiệp và chữ tín khi làm việc cùng các đối tác, đồng nghiệp có vị thế.',
    flipVi: 'áp dụng khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Nô Bộc (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.9.2.2-ta-huu', palace: 'Nô Bộc', section: 'II.9.2.2', sourceLines: 'L10742-10750',
    kind: 'aux_any', stars: ['Tả Phụ', 'Hữu Bật'],
    forbidCombos: [{ stars: ['Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp'] }],
    term: 'Tả Phụ / Hữu Bật tại Nô Bộc',
    meaningVi: 'Nguồn mô tả dễ có người trợ giúp kề vai và vòng bạn bè sẵn lòng san sẻ công việc khi bản cung sáng sủa; nếu gặp thêm nhiều sát tinh mờ ám cần đề phòng sự thiếu tin cậy.',
    practicalCueVi: 'Trân trọng cộng sự tận tâm đồng thời thiết lập quy trình kiểm soát công việc minh bạch.',
    flipVi: 'áp dụng khi Tả Phụ hoặc Hữu Bật cư trực tiếp tại Nô Bộc không đi cùng bộ Tả–Hữu–Không–Kiếp (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.9.2.3-loc-ton', palace: 'Nô Bộc', section: 'II.9.2.3', sourceLines: 'L10754',
    kind: 'aux_all', stars: ['Lộc Tồn'], clean: 'no_tt', term: 'Lộc Tồn tại Nô Bộc',
    meaningVi: 'Theo Nam Phái Tân Biên, vòng bạn bè và cộng sự thường tinh gọn, việc nhờ cậy hay tuyển người hỗ trợ dễ mất công chọn lọc nên thiên về tự chủ.',
    practicalCueVi: 'Ưu tiên xây dựng quy trình tự vận hành tốt và chọn lọc kỹ một vài cộng sự thật sự tin cậy.',
    flipVi: 'chỉ áp dụng khi Lộc Tồn cư trực tiếp tại Nô Bộc theo hệ Nam Phái (khác hẳn Toàn Thư)',
    ttKey: 'nb_loc_ton',
  },
  {
    id: 'TB-II.9.2.4-khoa-quyen-loc', palace: 'Nô Bộc', section: 'II.9.2.4', sourceLines: 'L10758-10760',
    kind: 'aux_tp', stars: ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'], term: 'Khoa – Quyền – Lộc hội Nô Bộc',
    meaningVi: 'Nguồn mô tả vòng bạn bè và cộng sự có năng lực, vị thế tốt; tuy nhiên người dưới quyền hoặc cộng sự cũng có cá tính mạnh, dễ lấn vai nếu phân quyền không rõ.',
    practicalCueVi: 'Trân trọng người giỏi đồng thời thống nhất rõ phạm vi quyết định và trách nhiệm ngay từ đầu.',
    flipVi: 'chỉ áp dụng khi đủ Hóa Khoa, Hóa Quyền và Hóa Lộc hội hợp bản cung – tam hợp – đối cung của Nô Bộc',
    ttKey: 'nb_tam_hoa',
  },
  {
    id: 'TB-II.9.2.5-hoa-ky', palace: 'Nô Bộc', section: 'II.9.2.5', sourceLines: 'L10762-10767',
    kind: 'aux_all', stars: ['Hóa Kỵ'], clean: 'no_tt', forbid: ['Kình Dương', 'Đà La'], term: 'Hóa Kỵ tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý quan hệ bạn bè, cộng sự dễ phát sinh thị phi, khác ý hoặc lời ra tiếng vào nếu thiếu minh bạch.',
    practicalCueVi: 'Thống nhất rõ kỳ vọng công việc bằng văn bản và tránh để hiểu lầm nhỏ kéo dài thành oán trách.',
    flipVi: 'áp dụng khi Hóa Kỵ cư trực tiếp tại Nô Bộc, không đi kèm Kình Dương hoặc Đà La',
  },
  {
    id: 'TB-II.9.2.6-song-hao', palace: 'Nô Bộc', section: 'II.9.2.6', sourceLines: 'L10770-10772',
    kind: 'aux_any', stars: ['Đại Hao', 'Tiểu Hao'], clean: 'no_tt', term: 'Song Hao (Đại / Tiểu Hao) tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý việc tuyển giữ người hỗ trợ dễ biến động và quan hệ bạn bè dễ phát sinh chi tiêu hoặc thiếu gắn bó bền vững.',
    practicalCueVi: 'Minh bạch thỏa thuận công việc, ngân sách chung và tránh cho vay mượn theo cảm tính.',
    flipVi: 'áp dụng khi Đại Hao hoặc Tiểu Hao cư trực tiếp tại Nô Bộc (sao còn lại tự động xung chiếu từ Huynh Đệ)',
  },
  {
    id: 'TB-II.9.2.7-khoc-hu', palace: 'Nô Bộc', section: 'II.9.2.7', sourceLines: 'L10776',
    kind: 'aux_any', stars: ['Thiên Khốc', 'Thiên Hư'], clean: 'no_tt', term: 'Thiên Khốc / Thiên Hư tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý mối quan hệ với cộng sự hoặc người hỗ trợ dễ phát sinh cảm giác thiệt thòi, hiểu lầm hay bất mãn ngầm nếu thiếu phản hồi kịp thời.',
    practicalCueVi: 'Tạo kênh phản hồi định kỳ rõ ràng và ghi nhận công sức đúng lúc khi làm việc nhóm.',
    flipVi: 'áp dụng khi Thiên Khốc hoặc Thiên Hư cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.2.8-tuong-quan', palace: 'Nô Bộc', section: 'II.9.2.8', sourceLines: 'L10780',
    kind: 'aux_all', stars: ['Tướng Quân'], clean: 'no_tt', term: 'Tướng Quân tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý cộng sự hoặc người hỗ trợ thường có cái tôi và tính chủ động cao, dễ vượt ranh giới vai trò nếu không thống nhất rõ từ đầu.',
    practicalCueVi: 'Định rõ quyền hạn và chuẩn mực công việc ngay từ đầu khi cộng tác với người có cá tính mạnh.',
    flipVi: 'áp dụng khi Tướng Quân cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.2.9-phuc-binh', palace: 'Nô Bộc', section: 'II.9.2.9', sourceLines: 'L10782-10790',
    kind: 'aux_all', stars: ['Phục Binh'], clean: 'no_tt',
    forbidCombos: [{ stars: ['Tả Phụ', 'Hữu Bật', 'Tướng Quân', 'Phục Binh'] }],
    term: 'Phục Binh tại Nô Bộc',
    meaningVi: 'Nguồn phân tách hai sắc thái: bản cung sáng sủa thì cộng sự phối hợp kín kẽ và đắc lực; bản cung mờ ám dễ nảy sinh cạnh tranh ngầm hoặc thiếu trung thực.',
    practicalCueVi: 'Kiểm chứng thông tin, giữ chứng từ công việc rõ ràng và tránh giao phó toàn quyền khi chưa đủ tin cậy.',
    flipVi: 'áp dụng khi Phục Binh cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt; khi đủ bộ Tả–Hữu–Tướng–Binh xét nhánh tổ hợp đầy đủ)',
  },
  {
    id: 'TB-II.9.2.12-ta-huu-khong-kiep', palace: 'Nô Bộc', section: 'II.9.2.12', sourceLines: 'L10814-10818',
    kind: 'aux_all', stars: ['Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp'], clean: 'no_tt',
    term: 'Tả Phụ – Hữu Bật – Địa Không – Địa Kiếp tại Nô Bộc',
    meaningVi: 'Nguồn cảnh báo tổ hợp Tả–Hữu đi cùng Không–Kiếp đồng cung tại Nô Bộc dễ gặp rủi ro lợi dụng lòng tin hoặc tranh chấp lợi ích trong hợp tác.',
    practicalCueVi: 'Xác minh kỹ nhân thân đối tác, chốt hợp đồng chặt chẽ và kiểm tra cam kết trước khi giao việc hay tài chính.',
    flipVi: 'chỉ áp dụng khi đủ Tả Phụ, Hữu Bật, Địa Không và Địa Kiếp đồng cung trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.2.13-ta-huu-tuong-binh', palace: 'Nô Bộc', section: 'II.9.2.13', sourceLines: 'L10820-10822',
    kind: 'aux_tp', stars: ['Tả Phụ', 'Hữu Bật', 'Tướng Quân', 'Phục Binh'],
    term: 'Tả – Hữu – Tướng – Binh hội Nô Bộc',
    meaningVi: 'Nguồn ghi nhận bộ Tả–Hữu–Tướng–Binh hội hợp Nô Bộc phản ánh đội ngũ cộng sự tận tâm, bám việc chắc và sẵn lòng đồng hành khi tổ chức quy củ.',
    practicalCueVi: 'Giao nhiệm vụ rõ trọng tâm và ghi nhận xứng đáng để giữ sự trung thành của cộng sự.',
    flipVi: 'chỉ áp dụng khi đủ Tả Phụ, Hữu Bật, Tướng Quân và Phục Binh hội hợp tam phương tứ chính của Nô Bộc',
  },
  {
    id: 'TB-II.9.1-khong-kiep', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10521-10528',
    kind: 'aux_any', stars: ['Địa Không', 'Địa Kiếp'], clean: 'no_tt',
    forbidCombos: [{ stars: ['Tả Phụ', 'Hữu Bật', 'Địa Không', 'Địa Kiếp'] }],
    term: 'Địa Không / Địa Kiếp tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý vòng bạn bè và cộng sự dễ đến đi đột ngột, khó giữ ổn định dài hạn hoặc dễ phát sinh rủi ro bất ngờ khi hùn hạp.',
    practicalCueVi: 'Tránh góp vốn thiếu kiểm soát hoặc đặt toàn bộ niềm tin vào một đối tác duy nhất.',
    flipVi: 'áp dụng khi Địa Không hoặc Địa Kiếp cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt; khi đủ bộ Tả–Hữu–Không–Kiếp xét nhánh tổ hợp đầy đủ)',
  },
  {
    id: 'TB-II.9.1-kinh-da', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10521-10528',
    kind: 'aux_any', stars: ['Kình Dương', 'Đà La'], clean: 'no_tt',
    term: 'Kình Dương / Đà La tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý dễ nảy sinh va chạm trực diện (Kình Dương) hoặc trì hoãn, hiểu lầm ngầm kéo dài (Đà La) trong quá trình làm việc cùng cộng sự.',
    practicalCueVi: 'Đặt mốc bàn giao rõ ràng, trao đổi thẳng vào đầu việc và tránh để khúc mắc kéo dài.',
    flipVi: 'áp dụng khi Kình Dương hoặc Đà La cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.1-hoa-linh', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10521-10528',
    kind: 'aux_any', stars: ['Hỏa Tinh', 'Linh Tinh'], clean: 'no_tt',
    term: 'Hỏa Tinh / Linh Tinh tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý môi trường cộng sự dễ nóng nảy nhất thời (Hỏa Tinh) hoặc giữ bực bội âm ỉ trong lòng (Linh Tinh) khi áp lực tiến độ tăng cao.',
    practicalCueVi: 'Tạo cơ chế phản hồi sớm, hạ nhiệt kịp lúc và không đẩy căng thẳng tiến độ thành xung đột cá nhân.',
    flipVi: 'áp dụng khi Hỏa Tinh hoặc Linh Tinh cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.1-thien-hinh', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10521-10528',
    kind: 'aux_all', stars: ['Thiên Hình'], clean: 'no_tt',
    term: 'Thiên Hình tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý bạn bè hoặc cộng sự có xu hướng khắt khe về nguyên tắc; hợp khi làm việc theo quy chuẩn chặt nhưng dễ căng thẳng nếu thiếu mềm dẻo.',
    practicalCueVi: 'Chuẩn hóa quy trình, biên bản nghiệm thu và giữ thái độ chuyên nghiệp khi góp ý.',
    flipVi: 'áp dụng khi Thiên Hình cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.9.1-am-sat', palace: 'Nô Bộc', section: 'II.9.1', sourceLines: 'L10782-10790',
    kind: 'aux_all', stars: ['Âm Sát'], clean: 'no_tt',
    term: 'Âm Sát tại Nô Bộc',
    meaningVi: 'Nguồn lưu ý cần thận trọng trước lời đồn đoán hoặc yếu tố cạnh tranh khuất mặt trong môi trường bạn bè và đồng nghiệp.',
    practicalCueVi: 'Giữ thông tin công việc minh bạch, kiểm chứng từ nguồn trực tiếp thay vì nghe tin truyền miệng.',
    flipVi: 'áp dụng khi Âm Sát cư trực tiếp tại Nô Bộc (không gặp Tuần/Triệt)',
  },

  // =========================================================================
  // 3. THIÊN DI (II.10) — 25 safe sections, 60 verified rules
  // =========================================================================
  {
    id: 'TB-II.10.1-tu-vi-ngo', palace: 'Thiên Di', section: 'II.10.1', sourceLines: 'L10860-10862',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Ngọ'], term: 'Tử Vi đơn thủ (Ngọ)',
    meaningVi: 'Nguồn mô tả khi bước ra môi trường bên ngoài hoặc làm việc xa quê, bạn dễ gặp người có kinh nghiệm nâng đỡ và tạo được thế chủ động.',
    practicalCueVi: 'Chủ động mở rộng mạng lưới chuyên môn ngoài vùng quen thuộc để tận dụng lợi thế đối ngoại.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ Miếu địa tại Ngọ; khác với Tý (Bình)',
    ttKey: 'td_tu_vi',
  },
  {
    id: 'TB-II.10.1-tu-vi-ty', palace: 'Thiên Di', section: 'II.10.1', sourceLines: 'L10864-10866',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Tý'], term: 'Tử Vi đơn thủ (Tý)',
    meaningVi: 'Nguồn ghi nhận ra ngoài vẫn có người hỗ trợ nhưng cần tự nỗ lực và chuẩn bị kỹ hơn so với thế Ngọ.',
    practicalCueVi: 'Chuẩn bị kỹ năng tự chủ trước khi dựa vào sự giới thiệu hay giúp đỡ từ bên ngoài.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Tý (Bình); khác với Ngọ (Miếu)',
    ttKey: 'td_tu_vi',
  },
  {
    id: 'TB-II.10.1-tu-tham-mao-dau', palace: 'Thiên Di', section: 'II.10.1', sourceLines: 'L10877-10879',
    kind: 'pair', stars: ['Tử Vi', 'Tham Lang'], branches: ['Mão', 'Dậu'], term: 'Tử Vi – Tham Lang (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý khi giao thiệp bên ngoài dễ gặp phiền toái, cạnh tranh ngầm hoặc áp lực xã giao.',
    practicalCueVi: 'Giữ sự tỉnh táo trong các mối quan hệ xã giao và xác minh kỹ cam kết hợp tác.',
    flipVi: 'chỉ áp dụng khi Tử Vi – Tham Lang đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'td_tu_vi',
  },
  {
    id: 'TB-II.10.2-liem-dan-than', palace: 'Thiên Di', section: 'II.10.2', sourceLines: 'L10883-10885',
    kind: 'solo', stars: ['Liêm Trinh'], branches: ['Dần', 'Thân'], term: 'Liêm Trinh đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn mô tả khi giao thiệp bên ngoài, bạn dễ tạo thiện cảm, được tôn trọng và nhận sự hỗ trợ thuận lợi.',
    practicalCueVi: 'Giữ phong thái thẳng thắn, giữ chữ tín để biến thiện cảm ban đầu thành hợp tác bền vững.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh đơn thủ Vượng tại Dần/Thân',
    ttKey: 'td_liem',
  },
  {
    id: 'TB-II.10.2-liem-phu-thin-tuat', palace: 'Thiên Di', section: 'II.10.2', sourceLines: 'L10887-10889',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Phủ'], branches: ['Thìn', 'Tuất'], term: 'Liêm Trinh – Thiên Phủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận môi trường bên ngoài tạo nhiều cơ hội thực tế hơn khi ở yên một chỗ và dễ gặp đối tác hỗ trợ.',
    practicalCueVi: 'Chủ động tìm cơ hội hợp tác mở rộng địa bàn đi kèm quản trị rủi ro cẩn thận.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'td_liem',
  },
  {
    id: 'TB-II.10.2-liem-tuong-ty-ngo', palace: 'Thiên Di', section: 'II.10.2', sourceLines: 'L10891-10892',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Tướng'], branches: ['Tý', 'Ngọ'], term: 'Liêm Trinh – Thiên Tướng (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả phong thái đĩnh đạc giúp bạn tạo uy tín trong các môi trường giao tiếp nghiêm túc và hạn chế sự quấy nhiễu.',
    practicalCueVi: 'Duy trì tác phong chuẩn mực, rõ ràng khi đại diện tập thể hoặc thương lượng đối ngoại.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Tướng đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'td_liem',
  },
  {
    id: 'TB-II.10.2-liem-pha-mao-dau', palace: 'Thiên Di', section: 'II.10.2', sourceLines: 'L10894-10896',
    kind: 'pair', stars: ['Liêm Trinh', 'Phá Quân'], branches: ['Mão', 'Dậu'], term: 'Liêm Trinh – Phá Quân (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý khi đi xa hoặc đổi môi trường có thể gặp nhiều biến động ngoài dự tính hơn kỳ vọng ban đầu.',
    practicalCueVi: 'Luôn chuẩn bị phương án dự phòng về tài chính và nơi ở trước khi chuyển địa bàn.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Phá Quân đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'td_liem',
  },
  {
    id: 'TB-II.10.2-liem-tham-ty-hoi', palace: 'Thiên Di', section: 'II.10.2', sourceLines: 'L10903-10906',
    kind: 'pair', stars: ['Liêm Trinh', 'Tham Lang'], branches: ['Tỵ', 'Hợi'], term: 'Liêm Trinh – Tham Lang (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý môi trường bên ngoài dễ nảy sinh thị phi, tranh chấp thủ tục hoặc va chạm lợi ích nếu chủ quan.',
    practicalCueVi: 'Đọc kỹ giấy tờ, hợp đồng và tránh cuốn vào chuyện bàn tán nội bộ ở môi trường mới.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Tham Lang đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'td_liem',
  },
  {
    id: 'TB-II.10.3-dong-mao', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10910-10912',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Mão'], term: 'Thiên Đồng đơn thủ (Mão)',
    meaningVi: 'Nguồn mô tả việc di chuyển, thay đổi môi trường mới giúp bạn mở rộng cơ hội và dễ gặp người hỗ trợ hơn so với giữ nguyên một chỗ.',
    practicalCueVi: 'Mạnh dạn đón nhận cơ hội công tác, học tập hoặc chuyển đổi không gian làm việc phù hợp.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Đắc tại Mão; khác hẳn Dậu (Hãm)',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-dau', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10914-10916',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Dậu'], term: 'Thiên Đồng đơn thủ (Dậu)',
    meaningVi: 'Nguồn lưu ý việc đi xa hoặc thay đổi chỗ ở có thể đem lại nhiều băn khoăn, đòi hỏi thời gian thích nghi.',
    practicalCueVi: 'Cho mình khoảng đệm thích nghi và duy trì nhịp sinh hoạt ổn định khi đổi môi trường.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm tại Dậu; khác hẳn Mão (Đắc)',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-ty-hoi', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10918',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Đồng đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn nhấn mạnh nhịp di chuyển thường xuyên, khó yên một chỗ lâu dài.',
    practicalCueVi: 'Chọn mô hình công việc linh hoạt không gian và sắp xếp hậu phương gọn gàng.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Tỵ/Hợi',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-thin-tuat', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10926',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Thìn', 'Tuất'], term: 'Thiên Đồng đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý khi giao thiệp bên ngoài dễ vướng lời ra tiếng vào hoặc tranh chấp nếu thiếu cẩn trọng trong cam kết.',
    practicalCueVi: 'Xác nhận thỏa thuận bằng văn bản và giữ thái độ chừng mực với người mới quen.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm tại Thìn/Tuất',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-nguyet-ty', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10928-10930',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Tý'], term: 'Thiên Đồng – Thái Âm (Tý)',
    meaningVi: 'Nguồn mô tả môi trường bên ngoài thuận lợi cho giao tiếp và giao thương, dễ gặp người hỗ trợ và tạo thiện cảm. Không bảo đảm mức thu nhập.',
    practicalCueVi: 'Phát huy phong cách giao tiếp mềm mỏng, chu đáo khi kết nối đối tác mới.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thái Âm đồng cung Vượng tại Tý; khác hẳn Ngọ (Hãm)',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-luong-dan-than', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10928-10930',
    kind: 'pair', stars: ['Thiên Đồng', 'Thiên Lương'], branches: ['Dần', 'Thân'], term: 'Thiên Đồng – Thiên Lương (Dần, Thân)',
    meaningVi: 'Nguồn mô tả môi trường bên ngoài thuận lợi cho giao tiếp và giao thương, dễ tạo thiện cảm và nhận sự nâng đỡ đáng tin cậy.',
    practicalCueVi: 'Xây dựng uy tín từ sự tận tâm và minh bạch trong từng dự án hợp tác.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thiên Lương đồng cung sáng tại Dần/Thân',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-nguyet-ngo', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10932-10934',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Ngọ'], term: 'Thiên Đồng – Thái Âm (Ngọ)',
    meaningVi: 'Nguồn lưu ý khi bước ra ngoài dễ gặp môi trường cạnh tranh gắt hoặc thiếu thiện chí nếu quá tin người.',
    practicalCueVi: 'Quan sát kỹ động cơ hợp tác và giữ thông tin cốt lõi cẩn thận trước khi tin tưởng.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thái Âm đồng cung Hãm tại Ngọ; khác hẳn Tý (Vượng)',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.3-dong-cu-suu-mui', palace: 'Thiên Di', section: 'II.10.3', sourceLines: 'L10936-10939',
    kind: 'pair', stars: ['Thiên Đồng', 'Cự Môn'], branches: ['Sửu', 'Mùi'], term: 'Thiên Đồng – Cự Môn (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận khả năng ăn nói có sức thuyết phục và cơ hội tiếp cận giới uy tín, nhưng dễ gặp thị phi nếu phát ngôn quá đà.',
    practicalCueVi: 'Tận dụng điểm mạnh trình bày rõ ràng nhưng kiểm soát lời nói ở môi trường nhạy cảm.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi',
    ttKey: 'td_dong',
  },
  {
    id: 'TB-II.10.4-vu-thin-tuat', palace: 'Thiên Di', section: 'II.10.4', sourceLines: 'L10943',
    kind: 'solo', stars: ['Vũ Khúc'], branches: ['Thìn', 'Tuất'], term: 'Vũ Khúc đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả hoạt động giao thương hoặc mở rộng công việc bên ngoài có thế thuận lợi hơn khi thu hẹp tại chỗ. Không bảo đảm lợi nhuận.',
    practicalCueVi: 'Kết nối trực tiếp với thị trường hoặc khách hàng mới bằng năng lực thực thi rõ ràng.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc đơn thủ Miếu địa tại Thìn/Tuất',
  },
  {
    id: 'TB-II.10.4-vu-phu-ty-ngo', palace: 'Thiên Di', section: 'II.10.4', sourceLines: 'L10945-10947',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Phủ'], branches: ['Tý', 'Ngọ'], term: 'Vũ Khúc – Thiên Phủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận ra ngoài dễ tạo uy tín chuyên môn, gặp đối tác hỗ trợ và thuận lợi mở rộng nguồn lực.',
    practicalCueVi: 'Phát huy tính chỉn chu, giữ cam kết tài chính để xây dựng mạng lưới đối tác lâu dài.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Thiên Phủ đồng cung trực tiếp tại Tý/Ngọ',
  },
  {
    id: 'TB-II.10.4-vu-tuong-dan-than', palace: 'Thiên Di', section: 'II.10.4', sourceLines: 'L10945-10947',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Tướng'], branches: ['Dần', 'Thân'], term: 'Vũ Khúc – Thiên Tướng (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận ra ngoài dễ tạo uy tín, gặp đối tác hỗ trợ và mở rộng cơ hội hợp tác vững vàng.',
    practicalCueVi: 'Duy trì tác phong chuyên nghiệp, rõ ràng nguyên tắc khi làm việc cùng đối tác mới.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Thiên Tướng đồng cung trực tiếp tại Dần/Thân',
  },
  {
    id: 'TB-II.10.4-vu-pha-ty-hoi', palace: 'Thiên Di', section: 'II.10.4', sourceLines: 'L10953-10955',
    kind: 'pair', stars: ['Vũ Khúc', 'Phá Quân'], branches: ['Tỵ', 'Hợi'], term: 'Vũ Khúc – Phá Quân (Tỵ, Hợi)',
    meaningVi: 'Nguồn ghi nhận hoạt động giao thương bên ngoài vẫn có cơ hội nhưng đi kèm nhiều biến động và áp lực.',
    practicalCueVi: 'Kiểm soát quy mô rủi ro trong mỗi thương vụ và tránh mở rộng quá nhanh khi thiếu đệm vốn.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Phá Quân đồng cung trực tiếp tại Tỵ/Hợi',
  },
  {
    id: 'TB-II.10.4-vu-sat-mao-dau', palace: 'Thiên Di', section: 'II.10.4', sourceLines: 'L10957-10959',
    kind: 'pair', stars: ['Vũ Khúc', 'Thất Sát'], branches: ['Mão', 'Dậu'], term: 'Vũ Khúc – Thất Sát (Mão, Dậu)',
    meaningVi: 'Nguồn mô tả tác phong quyết đoán và lời nói có trọng lượng khi ra ngoài, nhưng cần thận trọng cao trước rủi ro bất ngờ.',
    practicalCueVi: 'Tiết chế sự cứng rắn trong giao tiếp và ưu tiên an toàn khi đi lại, công tác xa.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Thất Sát đồng cung trực tiếp tại Mão/Dậu',
  },
  {
    id: 'TB-II.10.5-nhat-sang', palace: 'Thiên Di', section: 'II.10.5', sourceLines: 'L10963-10965',
    kind: 'major_no_am', stars: ['Thái Dương'], branches: ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ'],
    term: 'Thái Dương sáng tại Thiên Di',
    meaningVi: 'Nguồn mô tả khi giao tiếp bên ngoài, bạn dễ gây ấn tượng rõ ràng, nhận được sự tôn trọng và hỗ trợ thuận lợi.',
    practicalCueVi: 'Chủ động hiện diện, chia sẻ giá trị minh bạch ở các diễn đàn hoặc tập thể mới.',
    flipVi: 'chỉ áp dụng khi Thái Dương cư trực tiếp tại nhóm chi sáng Dần–Ngọ; khác hẳn nhóm Hãm Thân–Hợi',
    ttKey: 'td_nhat',
  },
  {
    id: 'TB-II.10.5-nhat-ham', palace: 'Thiên Di', section: 'II.10.5', sourceLines: 'L10967-10969',
    kind: 'major_no_am', stars: ['Thái Dương'], branches: ['Thân', 'Dậu', 'Tuất', 'Hợi'],
    term: 'Thái Dương Hãm tại Thiên Di (Thân–Hợi)',
    meaningVi: 'Nguồn lưu ý môi trường bên ngoài dễ thiếu thuận lợi hoặc khó được đánh giá đúng ngay từ đầu.',
    practicalCueVi: 'Kiên trì chứng minh bằng kết quả thực tế thay vì vội kỳ vọng thiện cảm tức thì.',
    flipVi: 'chỉ áp dụng khi Thái Dương cư trực tiếp tại Thân/Dậu/Tuất/Hợi; khác hẳn Tý (nhánh thuận riêng) và nhóm Dần–Ngọ',
    ttKey: 'td_nhat',
  },
  {
    id: 'TB-II.10.5-nhat-ty-special', palace: 'Thiên Di', section: 'II.10.5', sourceLines: 'L10971',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Tý'], term: 'Thái Dương đơn thủ Tý (nhánh riêng Tân Biên)',
    meaningVi: 'Dù Thái Dương ở Tý thuộc độ Hãm theo bảng chung, riêng tại Thiên Di Tân Biên ghi nhận nét thuận về uy tín và sự quý mến khi giao tiếp bên ngoài.',
    practicalCueVi: 'Giữ sự khiêm tốn, ấm áp để phát huy thiện cảm tự nhiên khi làm việc với cộng đồng mới.',
    flipVi: 'chỉ áp dụng cho nhánh ngoại lệ Nam Phái khi Thái Dương đơn thủ tại Tý; khác hẳn Thân/Dậu/Tuất/Hợi',
    ttKey: 'td_nhat',
  },
  {
    id: 'TB-II.10.5-nhat-nguyet-tuan-ky', palace: 'Thiên Di', section: 'II.10.5', sourceLines: 'L10973-10976',
    kind: 'pair_exc', stars: ['Thái Dương', 'Thái Âm'], branches: ['Sửu', 'Mùi'], clean: 'exc',
    term: 'Nhật – Nguyệt Sửu/Mùi gặp Tuần, Triệt hoặc Hóa Kỵ',
    meaningVi: 'Nguồn nêu ngoại lệ riêng tại Thiên Di Sửu/Mùi: khi Nhật–Nguyệt đồng cung gặp Tuần, Triệt hoặc Hóa Kỵ lại mở ra nét nổi bật và dễ được ghi nhận khi tiếp xúc môi trường bên ngoài.',
    practicalCueVi: 'Đừng ngại thử thách ban đầu ở môi trường mới; kiên trì vượt giai đoạn mở màn sẽ tạo dấu ấn rõ.',
    flipVi: 'chỉ áp dụng cho ngoại lệ Nam Phái tại Sửu/Mùi khi có cả Nhật–Nguyệt đồng cung VÀ ít nhất một yếu tố Tuần, Triệt hoặc Hóa Kỵ',
    ttKey: 'td_nhat',
  },
  {
    id: 'TB-II.10.6-co-ty-ngo-mui', palace: 'Thiên Di', section: 'II.10.6', sourceLines: 'L10980-10982',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Tỵ', 'Ngọ', 'Mùi'], term: 'Thiên Cơ đơn thủ (Tỵ, Ngọ, Mùi)',
    meaningVi: 'Nguồn mô tả môi trường bên ngoài tạo không gian xoay xở thuận lợi hơn và dễ gặp người hỗ trợ so với bó hẹp tại chỗ.',
    practicalCueVi: 'Tận dụng sự nhanh nhạy để mở rộng kết nối và học hỏi từ môi trường bên ngoài.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ tại Tỵ/Ngọ/Mùi; khác với Hợi/Tý/Sửu',
    ttKey: 'td_co',
  },
  {
    id: 'TB-II.10.6-co-hoi-ty-suu', palace: 'Thiên Di', section: 'II.10.6', sourceLines: 'L10984',
    kind: 'solo', stars: ['Thiên Cơ'], branches: ['Hợi', 'Tý', 'Sửu'], term: 'Thiên Cơ đơn thủ (Hợi, Tý, Sửu)',
    meaningVi: 'Nguồn lưu ý khi đi xa dễ nhiều băn khoăn, khó giữ cảm giác ổn định lâu dài.',
    practicalCueVi: 'Chuẩn bị kế hoạch hậu cần rõ ràng trước mỗi đợt di chuyển hay thay đổi môi trường.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ đơn thủ tại Hợi/Tý/Sửu; khác với Tỵ/Ngọ/Mùi',
    ttKey: 'td_co',
  },
  {
    id: 'TB-II.10.6-co-nguyet-than', palace: 'Thiên Di', section: 'II.10.6', sourceLines: 'L10994',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Thân'], term: 'Thiên Cơ – Thái Âm (Thân)',
    meaningVi: 'Nguồn ghi nhận sự khéo léo trong giao tiếp giúp bạn dễ được đón nhận và thuận lợi hơn khi giao thương.',
    practicalCueVi: 'Phát huy sự tinh tế, lắng nghe nhu cầu đối tác khi mở rộng thị trường mới.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Thái Âm đồng cung Vượng tại Thân; khác với Dần (Hãm)',
    ttKey: 'td_co',
  },
  {
    id: 'TB-II.10.6-co-nguyet-dan', palace: 'Thiên Di', section: 'II.10.6', sourceLines: 'L10996-11001',
    kind: 'pair', stars: ['Thiên Cơ', 'Thái Âm'], branches: ['Dần'], term: 'Thiên Cơ – Thái Âm (Dần)',
    meaningVi: 'Nguồn ghi nhận hoạt động giao thương bên ngoài có cơ hội nhưng dễ gặp sự cạnh tranh, đố kỵ nếu đi xa quá lâu mà thiếu hậu thuẫn.',
    practicalCueVi: 'Giữ hậu phương vững chắc và tránh phô trương sớm khi cạnh tranh ở địa bàn mới.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Thái Âm đồng cung Hãm tại Dần; khác với Thân (Vượng)',
    ttKey: 'td_co',
  },
  {
    id: 'TB-II.10.7-phu-ty-hoi', palace: 'Thiên Di', section: 'II.10.7', sourceLines: 'L11007',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Phủ đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn ghi nhận khi bước ra bên ngoài dễ gặp người đáng tin cậy hỗ trợ và có cơ hội tạo nguồn lực ổn định.',
    practicalCueVi: 'Xây dựng uy tín dài hạn bằng sự nhất quán và cẩn trọng trong giao dịch.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Tỵ/Hợi',
  },
  {
    id: 'TB-II.10.7-phu-suu-mui-mao-dau', palace: 'Thiên Di', section: 'II.10.7', sourceLines: 'L11009-11011',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'], term: 'Thiên Phủ đơn thủ (Sửu, Mùi, Mão, Dậu)',
    meaningVi: 'Nguồn mô tả việc hoạt động hoặc lập nghiệp ngoài vùng quen thuộc mang lại sự ổn định và thuận lợi giao thương hơn so với thu hẹp tại chỗ.',
    practicalCueVi: 'Cân nhắc mở rộng phạm vi làm việc hoặc hợp tác ngoài địa bàn cũ khi thời cơ chín muồi.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu',
  },
  {
    id: 'TB-II.10.8-am-dau-tuat-hoi', palace: 'Thiên Di', section: 'II.10.8', sourceLines: 'L11027',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Dậu', 'Tuất', 'Hợi'], term: 'Thái Âm đơn thủ (Dậu, Tuất, Hợi)',
    meaningVi: 'Nguồn mô tả khi giao tiếp bên ngoài, phong thái điềm đạm giúp bạn được tôn trọng và thuận lợi tạo nguồn thu. Không bảo đảm tài chính.',
    practicalCueVi: 'Duy trì nhịp giao tiếp nhẹ nhàng, đáng tin cậy để mở rộng cơ hội hợp tác lâu dài.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu tại Dậu/Tuất/Hợi; khác hẳn Mão/Thìn/Tỵ (Hãm)',
  },
  {
    id: 'TB-II.10.8-am-mao-thin-ty', palace: 'Thiên Di', section: 'II.10.8', sourceLines: 'L11029-11031',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Mão', 'Thìn', 'Tỵ'], term: 'Thái Âm đơn thủ (Mão, Thìn, Tỵ)',
    meaningVi: 'Nguồn lưu ý khi bước ra ngoài dễ gặp cảm giác lạc nhịp, phiền lòng hoặc khó nhận thiện cảm ngay.',
    practicalCueVi: 'Tìm hiểu văn hóa nhóm mới trước khi tham gia sâu và tránh tự tạo áp lực phải làm hài lòng tất cả.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Hãm tại Mão/Thìn/Tỵ; khác hẳn Dậu/Tuất/Hợi (Miếu)',
  },
  {
    id: 'TB-II.10.9-tham-thin-tuat', palace: 'Thiên Di', section: 'II.10.9', sourceLines: 'L11054',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Thìn', 'Tuất'], term: 'Tham Lang đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận khi ra ngoài giao tiếp, sự linh hoạt giúp bạn dễ gặp người hỗ trợ và nắm cơ hội tạo nguồn thu.',
    practicalCueVi: 'Phát huy khả năng kết nối linh hoạt đi kèm việc chọn lọc đối tác nghiêm túc.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Vượng tại Thìn/Tuất; khác với Tý/Ngọ hoặc Dần/Thân',
  },
  {
    id: 'TB-II.10.9-tham-ty-ngo', palace: 'Thiên Di', section: 'II.10.9', sourceLines: 'L11056-11058',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Tý', 'Ngọ'], term: 'Tham Lang đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý môi trường bên ngoài dễ gây nhiều phiền toái hoặc mệt mỏi xã giao.',
    practicalCueVi: 'Tiết chế các cuộc xã giao dàn trải, tập trung vào các mối quan hệ rõ mục tiêu.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Hãm tại Tý/Ngọ',
  },
  {
    id: 'TB-II.10.9-tham-dan-than', palace: 'Thiên Di', section: 'II.10.9', sourceLines: 'L11060',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Dần', 'Thân'], term: 'Tham Lang đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn lưu ý việc đi xa hoặc đổi địa bàn dễ gặp trở ngại ngoài dự tính nếu chủ quan.',
    practicalCueVi: 'Chuẩn bị kỹ kế hoạch an toàn, lịch trình và điểm tựa tin cậy trước mỗi chuyến đi xa.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ tại Dần/Thân',
  },
  {
    id: 'TB-II.10.10-cu-ty-ngo-hoi', palace: 'Thiên Di', section: 'II.10.10', sourceLines: 'L11083-11085',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Tý', 'Ngọ', 'Hợi'], term: 'Cự Môn đơn thủ (Tý, Ngọ, Hợi)',
    meaningVi: 'Nguồn mô tả năng lực diễn đạt mạch lạc giúp bạn tạo được sự tín nhiệm và thuận lợi trong giao tiếp bên ngoài.',
    practicalCueVi: 'Tận dụng thế mạnh thuyết trình, đàm phán rõ ràng để mở rộng hợp tác.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ sáng tại Tý/Ngọ/Hợi; khác hẳn Thìn/Tuất/Tỵ (Hãm)',
    ttKey: 'td_cu',
  },
  {
    id: 'TB-II.10.10-cu-thin-tuat-ty', palace: 'Thiên Di', section: 'II.10.10', sourceLines: 'L11087-11089',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Thìn', 'Tuất', 'Tỵ'], term: 'Cự Môn đơn thủ (Thìn, Tuất, Tỵ)',
    meaningVi: 'Nguồn lưu ý khi giao thiệp bên ngoài dễ vướng hiểu lầm lời nói hoặc tranh cãi kéo dài nếu thiếu thận trọng.',
    practicalCueVi: 'Làm rõ thỏa thuận trước khi nhận lời và tránh tranh luận cảm tính với người chưa hiểu rõ mình.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ Hãm tại Thìn/Tuất/Tỵ; khác hẳn Tý/Ngọ/Hợi',
    ttKey: 'td_cu',
  },
  {
    id: 'TB-II.10.11-tuong-dac', palace: 'Thiên Di', section: 'II.10.11', sourceLines: 'L11091-11095',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi'], term: 'Thiên Tướng đơn thủ (Tỵ, Hợi, Sửu, Mùi)',
    meaningVi: 'Nguồn mô tả tác phong đĩnh đạc giúp bạn được tôn trọng khi giao tiếp bên ngoài và dễ mở ra cơ hội thu nhập. Không bảo đảm tài chính.',
    practicalCueVi: 'Giữ chữ tín và sự chỉn chu trong giao thiệp để mở rộng mạng lưới đối tác tin cậy.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi (gặp Tuần/Triệt đổi nhánh mục 10.27)',
  },
  {
    id: 'TB-II.10.11-tuong-ham', palace: 'Thiên Di', section: 'II.10.11', sourceLines: 'L11096-11099',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Mão', 'Dậu'], term: 'Thiên Tướng đơn thủ (Mão, Dậu)',
    meaningVi: 'Nguồn ghi nhận việc đi xa khó tạo lợi thế vật chất lớn ngay nhưng bạn vẫn dễ nhận thiện cảm và sự quý mến.',
    practicalCueVi: 'Tận dụng thiện cảm cá nhân để xây dựng uy tín dần thay vì kỳ vọng kết quả nhanh khi xa nhà.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Hãm tại Mão/Dậu (gặp Tuần/Triệt đổi nhánh mục 10.27)',
  },
  {
    id: 'TB-II.10.12-luong-ty-ngo', palace: 'Thiên Di', section: 'II.10.12', sourceLines: 'L11115-11117',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tý', 'Ngọ'], term: 'Thiên Lương đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả phong thái điềm đạm, chừng mực giúp bạn được tôn trọng và dễ hòa nhập các môi trường uy tín bên ngoài.',
    practicalCueVi: 'Giữ sự điềm tĩnh và đạo đức nghề nghiệp làm lợi thế khi giao thiệp rộng.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Miếu/Vượng tại Tý/Ngọ; khác với Tỵ/Hợi (Hãm)',
  },
  {
    id: 'TB-II.10.12-luong-suu-mui', palace: 'Thiên Di', section: 'II.10.12', sourceLines: 'L11119',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Sửu', 'Mùi'], term: 'Thiên Lương đơn thủ (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận khi bước ra bên ngoài dễ gặp người thiện chí hỗ trợ hoặc chỉ dẫn.',
    practicalCueVi: 'Chủ động học hỏi từ người đi trước và giữ sự chân thành trong hợp tác.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Đắc tại Sửu/Mùi',
  },
  {
    id: 'TB-II.10.12-luong-ty-hoi', palace: 'Thiên Di', section: 'II.10.12', sourceLines: 'L11121',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Lương đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn nhấn mạnh nhịp sống hay dịch chuyển, khó gắn cố định lâu một chỗ.',
    practicalCueVi: 'Sắp xếp công việc linh hoạt địa điểm và giữ nếp nghỉ ngơi ổn định khi đi lại nhiều.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Hãm tại Tỵ/Hợi',
  },
  {
    id: 'TB-II.10.13-sat-dan-than', palace: 'Thiên Di', section: 'II.10.13', sourceLines: 'L11135-11140',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Dần', 'Thân'], term: 'Thất Sát đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn mô tả phong thái bản lĩnh giúp bạn được nể trọng, lời nói có trọng lượng và dễ tiếp xúc người có vị thế bên ngoài.',
    practicalCueVi: 'Giữ sự quyết đoán đi kèm chừng mực để tạo uy tín bền vững nơi môi trường rộng.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Miếu tại Dần/Thân; khác với Tý/Ngọ hoặc Thìn/Tuất',
  },
  {
    id: 'TB-II.10.13-sat-ty-ngo', palace: 'Thiên Di', section: 'II.10.13', sourceLines: 'L11141-11146',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ'], term: 'Thất Sát đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận sự uy nghiêm giúp dễ được tin phục ở môi trường có vị thế, song di chuyển xa đi kèm nhiều rủi ro bất ngờ nên cần thận trọng.',
    practicalCueVi: 'Chuẩn bị kỹ phương án an toàn và không chủ quan khi mở rộng đi lại hay công tác xa.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Vượng tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
  },
  {
    id: 'TB-II.10.13-sat-thin-tuat', palace: 'Thiên Di', section: 'II.10.13', sourceLines: 'L11147-11150',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Thìn', 'Tuất'], term: 'Thất Sát đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý khi bước ra địa bàn lạ hoặc đổi môi trường gấp dễ gặp trở ngại và thiếu thuận lợi hơn khi bám trụ nền tảng vững.',
    practicalCueVi: 'Củng cố hậu phương và kiểm tra kỹ điều kiện thực tế trước khi chuyển địa bàn hoạt động.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Hãm tại Thìn/Tuất; khác với Dần/Thân hoặc Tý/Ngọ',
  },
  {
    id: 'TB-II.10.14-pha-ty-ngo', palace: 'Thiên Di', section: 'II.10.14', sourceLines: 'L11172-11174',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Tý', 'Ngọ'], term: 'Phá Quân đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả phong thái mạnh mẽ, quyết liệt giúp tạo uy thế và xoay xở tài chính linh hoạt khi ra ngoài, song cần tránh liều lĩnh quá mức.',
    practicalCueVi: 'Kết hợp sự quyết đoán với kỷ luật kiểm tra rủi ro trước khi chốt quyết định lớn bên ngoài.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Miếu tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
    ttKey: 'td_pha',
  },
  {
    id: 'TB-II.10.14-pha-dan-than', palace: 'Thiên Di', section: 'II.10.14', sourceLines: 'L11176-11178',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Dần', 'Thân'], term: 'Phá Quân đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn lưu ý khi đi xa hoặc xoay vòng tiền bạc bên ngoài dễ phát sinh rủi ro bất ngờ và cạnh tranh gay gắt.',
    practicalCueVi: 'Giữ biên độ an toàn cao về tài chính và lịch trình khi mở rộng ra địa bàn mới.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Hãm tại Dần/Thân',
    ttKey: 'td_pha',
  },
  {
    id: 'TB-II.10.14-pha-thin-tuat', palace: 'Thiên Di', section: 'II.10.14', sourceLines: 'L11180-11183',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Thìn', 'Tuất'], term: 'Phá Quân đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả môi trường bên ngoài nhiều biến động đan xen giữa cơ hội và sự đố kỵ, kèm xu hướng thích dịch chuyển.',
    practicalCueVi: 'Giữ thái độ khiêm tốn khi đạt kết quả tốt và phân tán rủi ro thay vì đặt cược một chỗ.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Đắc tại Thìn/Tuất',
    ttKey: 'td_pha',
  },
  {
    id: 'TB-II.10.16-hoa-linh', palace: 'Thiên Di', section: 'II.10.16', sourceLines: 'L11199',
    kind: 'aux_any', stars: ['Hỏa Tinh', 'Linh Tinh'], clean: 'no_tt', term: 'Hỏa Tinh / Linh Tinh tại Thiên Di',
    meaningVi: 'Nguồn mô tả nhịp di chuyển và làm việc bên ngoài thường gấp gáp, dễ thay đổi lịch trình hoặc khó yên ổn lâu một chỗ.',
    practicalCueVi: 'Chừa khoảng đệm thời gian giữa các lịch hẹn và tránh quyết định vội khi đang di chuyển.',
    flipVi: 'áp dụng khi Hỏa Tinh hoặc Linh Tinh cư trực tiếp tại Thiên Di theo Nam Phái (không gặp Tuần/Triệt)',
    ttKey: 'td_hoa_linh',
  },
  {
    id: 'TB-II.10.18-xuong-khuc-khoi-viet', palace: 'Thiên Di', section: 'II.10.18', sourceLines: 'L11207',
    kind: 'aux_tp', stars: ['Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt'],
    term: 'Xương – Khúc – Khôi – Việt hội Thiên Di',
    meaningVi: 'Nguồn gợi ý khi giao tiếp bên ngoài dễ gặp người có học thức, kinh nghiệm hoặc vị thế sẵn lòng nâng đỡ. Không bảo đảm địa vị.',
    practicalCueVi: 'Chủ động tham gia cộng đồng chuyên môn để gặp người dẫn dắt phù hợp.',
    flipVi: 'chỉ áp dụng khi đủ Văn Xương, Văn Khúc, Thiên Khôi và Thiên Việt hội hợp tam phương tứ chính của Thiên Di',
  },
  {
    id: 'TB-II.10.19-ta-huu', palace: 'Thiên Di', section: 'II.10.19', sourceLines: 'L11211',
    kind: 'aux_all', stars: ['Tả Phụ', 'Hữu Bật'], term: 'Tả Phụ – Hữu Bật đồng cung Thiên Di',
    meaningVi: 'Nguồn gợi ý khi ra ngoài học tập hay làm việc, bạn dễ kết nối được người đồng hành và hỗ trợ thực tế.',
    practicalCueVi: 'Phối hợp đội nhóm rõ vai trò để nhân rộng kết quả khi làm việc ở môi trường mới.',
    flipVi: 'chỉ áp dụng khi Tả Phụ và Hữu Bật đồng cung trực tiếp tại Thiên Di (không gặp Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.10.20-loc-ton-hoa-loc', palace: 'Thiên Di', section: 'II.10.20', sourceLines: 'L11215',
    kind: 'aux_any', stars: ['Lộc Tồn', 'Hóa Lộc'], forbid: ['Thiên Mã'], term: 'Lộc Tồn / Hóa Lộc tại Thiên Di',
    meaningVi: 'Nguồn gợi ý việc mở rộng quan hệ hoặc giao thương bên ngoài có nhiều cơ hội tài chính hơn so với chỉ ở yên một chỗ. Không bảo đảm mức thu nhập.',
    practicalCueVi: 'Chủ động tìm khách hàng, đối tác mới đi kèm kỷ luật quản lý chi phí.',
    flipVi: 'áp dụng khi Lộc Tồn hoặc Hóa Lộc cư trực tiếp tại Thiên Di (nếu đi cùng Thiên Mã sẽ xét mục 10.29 Lộc Mã)',
  },
  {
    id: 'TB-II.10.21-khoa-quyen', palace: 'Thiên Di', section: 'II.10.21', sourceLines: 'L11219-11221',
    kind: 'aux_any', stars: ['Hóa Khoa', 'Hóa Quyền'], term: 'Hóa Khoa / Hóa Quyền tại Thiên Di',
    meaningVi: 'Nguồn gợi ý khi bước ra xã hội, năng lực và phong thái chừng mực giúp bạn xây dựng uy tín tốt và dễ được tin cậy.',
    practicalCueVi: 'Duy trì chuẩn mực chuyên môn và lời nói đi đôi với việc làm khi đối ngoại.',
    flipVi: 'áp dụng khi Hóa Khoa hoặc Hóa Quyền gắn trên sao cư trực tiếp tại Thiên Di (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.10.22-hoa-ky', palace: 'Thiên Di', section: 'II.10.22', sourceLines: 'L11223-11232',
    kind: 'aux_all', stars: ['Hóa Kỵ'], clean: 'no_tt',
    forbidCombos: [
      { stars: ['Thái Dương', 'Thái Âm'], branches: ['Sửu', 'Mùi'] },
      { stars: ['Thái Tuế', 'Đà La'] },
    ],
    term: 'Hóa Kỵ tại Thiên Di',
    meaningVi: 'Nguồn lưu ý khi giao tiếp bên ngoài dễ vướng thị phi, hiểu lầm lời nói hoặc gặp chuyện phiền lòng.',
    practicalCueVi: 'Diễn đạt rõ ý, xác nhận cam kết bằng văn bản và tránh cuốn vào chuyện bàn tán ngoài xã hội.',
    flipVi: 'áp dụng khi Hóa Kỵ cư trực tiếp tại Thiên Di (tách riêng ngoại lệ 10.5 Nhật–Nguyệt–Kỵ và tổ hợp 10.30 Tuế–Đà–Kỵ)',
  },
  {
    id: 'TB-II.10.23-song-hao', palace: 'Thiên Di', section: 'II.10.23', sourceLines: 'L11235',
    kind: 'aux_any', stars: ['Đại Hao', 'Tiểu Hao'], clean: 'no_tt', term: 'Song Hao (Đại / Tiểu Hao) tại Thiên Di',
    meaningVi: 'Nguồn mô tả nhịp sống hay dịch chuyển, thay đổi địa bàn hoặc công tác xa nhưng lại dễ tạo thiện cảm trong giao tiếp xã hội.',
    practicalCueVi: 'Dự trù ngân sách di chuyển hợp lý và tận dụng sự cởi mở để xây dựng quan hệ tốt.',
    flipVi: 'áp dụng khi Đại Hao hoặc Tiểu Hao cư trực tiếp tại Thiên Di (sao còn lại tự động xung chiếu từ Mệnh)',
  },
  {
    id: 'TB-II.10.29-loc-ma', palace: 'Thiên Di', section: 'II.10.29', sourceLines: 'L11271',
    kind: 'aux_combo', stars: ['Thiên Mã'], anyOf: ['Lộc Tồn', 'Hóa Lộc'], branches: ['Dần', 'Thân', 'Tỵ', 'Hợi'],
    term: 'Lộc Mã đồng cung Thiên Di',
    meaningVi: 'Nguồn mô tả cơ hội kinh doanh hoặc công việc gắn với di chuyển, kết nối nhiều địa bàn mang lại triển vọng tài chính sáng hơn. Không bảo đảm lợi nhuận.',
    practicalCueVi: 'Tận dụng công việc cần giao thương, di chuyển nhưng nhớ theo dõi dòng tiền thực tế sau chi phí.',
    flipVi: 'chỉ áp dụng khi Thiên Mã đồng cung Lộc Tồn hoặc Hóa Lộc tại Tứ Sinh (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.10.24-thien-ma', palace: 'Thiên Di', section: 'II.10.24', sourceLines: 'L11239',
    kind: 'aux_all', stars: ['Thiên Mã'], forbid: ['Lộc Tồn', 'Hóa Lộc'], branches: ['Dần', 'Thân', 'Tỵ', 'Hợi'],
    term: 'Thiên Mã tại Thiên Di',
    meaningVi: 'Nguồn mô tả xu hướng di chuyển thường xuyên, hợp môi trường năng động bên ngoài và dễ được đón nhận trong giao tiếp.',
    practicalCueVi: 'Tận dụng nhịp di chuyển năng động để mở rộng góc nhìn và cơ hội nghề nghiệp.',
    flipVi: 'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Tứ Sinh (đổi sang mục 10.29 nếu đồng cung Lộc Tồn hoặc Hóa Lộc)',
  },
  {
    id: 'TB-II.10.30-tue-da-ky', palace: 'Thiên Di', section: 'II.10.30', sourceLines: 'L11275',
    kind: 'aux_all', stars: ['Thái Tuế', 'Đà La', 'Hóa Kỵ'], clean: 'no_tt',
    term: 'Thái Tuế – Đà La – Hóa Kỵ đồng cung Thiên Di',
    meaningVi: 'Nguồn lưu ý khi giao thiệp bên ngoài rất dễ vướng thị phi, hiểu lầm kéo dài hoặc tranh chấp quan điểm.',
    practicalCueVi: 'Mọi thỏa thuận hợp tác với người mới nên xác nhận rõ bằng văn bản và kiểm chứng thông tin kỹ.',
    flipVi: 'chỉ áp dụng khi cả Thái Tuế, Đà La và Hóa Kỵ cùng cư trực tiếp tại Thiên Di (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.10.36-vcd', palace: 'Thiên Di', section: 'II.10.36', sourceLines: 'L11305-11307',
    kind: 'vcd', stars: [], clean: 'any', term: 'Thiên Di Vô Chính Diệu (tham chiếu sao mượn đối cung)',
    meaningVi: 'Nguồn ghi nhận khi cung Thiên Di thuộc thế Vô Chính Diệu, cần tham khảo các chính tinh mượn xung chiếu từ cung đối chiếu kết hợp phụ tinh tại bản cung để nhận định cách giao thiệp xã hội và xu hướng dịch chuyển bên ngoài; sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp.',
    practicalCueVi: 'Chủ động quan sát môi trường mới và giữ nguyên tắc ứng xử rõ ràng khi mở rộng quan hệ bên ngoài.',
    flipVi: 'chỉ áp dụng khi Thiên Di thuộc thế Vô Chính Diệu và có sao mượn xung chiếu từ cung đối chiếu (sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
  },

  // =========================================================================
  // 4. TỬ TỨC (II.13) — 28 safe sections, 50 verified rules (zero child count/gender/mortality)
  // =========================================================================
  {
    id: 'TB-II.13.2.1-tu-vi-ngo', palace: 'Tử Tức', section: 'II.13.2.1', sourceLines: 'L12569',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Ngọ'], term: 'Tử Vi đơn thủ (Ngọ)',
    meaningVi: 'Nguồn gợi ý môi trường nuôi dạy chú trọng khí chất tự trọng và định hướng phát triển tốt cho thế hệ sau.',
    practicalCueVi: 'Làm gương bằng sự chừng mực và khuyến khích tinh thần tự lập, tự trọng ở người trẻ.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ Miếu địa tại Ngọ; khác với Tý (Bình)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.1-tu-vi-ty', palace: 'Tử Tức', section: 'II.13.2.1', sourceLines: 'L12571',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Tý'], term: 'Tử Vi đơn thủ (Tý)',
    meaningVi: 'Nguồn ghi nhận xu hướng đời sống thế hệ sau về lâu dài tương đối ổn định và biết tự lo.',
    practicalCueVi: 'Đầu tư vào thói quen tự chủ và kỹ năng thực tế cho thế hệ sau.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Tý (Bình); khác với Ngọ (Miếu)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.2-liem-phu', palace: 'Tử Tức', section: 'II.13.2.2', sourceLines: 'L12589',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Phủ'], branches: ['Thìn', 'Tuất'], term: 'Liêm Trinh – Thiên Phủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận xu hướng thế hệ sau trưởng thành có nền tảng sống ổn định và tự lập.',
    practicalCueVi: 'Khuyến khích sự kỷ luật đi kèm lắng nghe để hai thế hệ dễ đồng hành lâu dài.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.2-liem-tuong', palace: 'Tử Tức', section: 'II.13.2.2', sourceLines: 'L12591',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Tướng'], branches: ['Tý', 'Ngọ'], term: 'Liêm Trinh – Thiên Tướng (Tý, Ngọ)',
    meaningVi: 'Nguồn gợi ý giai đoạn nuôi dạy ban đầu đòi hỏi nhiều kiên nhẫn, nhưng về lâu dài thế hệ sau có triển vọng phát triển rõ nét.',
    practicalCueVi: 'Kiên nhẫn đồng hành ở giai đoạn đầu và tránh áp đặt quá sớm lên lựa chọn riêng.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Tướng đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.3-dong-ty-hoi', palace: 'Tử Tức', section: 'II.13.2.3', sourceLines: 'L12611-12613',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Đồng đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý thế hệ sau có xu hướng thích dịch chuyển, sống độc lập xa gia đình khi trưởng thành.',
    practicalCueVi: 'Rèn kỹ năng tự lập sớm và giữ nhịp trao đổi ấm áp, cởi mở khi ở xa nhau.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Tỵ/Hợi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.3-dong-nguyet-ty', palace: 'Tử Tức', section: 'II.13.2.3', sourceLines: 'L12617-12625',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Tý'], term: 'Thiên Đồng – Thái Âm (Tý)',
    meaningVi: 'Nguồn mô tả triển vọng học hỏi và phát triển đời sống tinh thần thuận lợi ở thế hệ sau.',
    practicalCueVi: 'Nuôi dưỡng môi trường gia đình nhẹ nhàng, khuyến khích tư duy sáng tạo và lòng nhân hậu.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thái Âm đồng cung Vượng tại Tý',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.3-dong-luong-dan', palace: 'Tử Tức', section: 'II.13.2.3', sourceLines: 'L12631',
    kind: 'pair', stars: ['Thiên Đồng', 'Thiên Lương'], branches: ['Dần'], term: 'Thiên Đồng – Thiên Lương (Dần)',
    meaningVi: 'Nguồn ghi nhận nền tảng giáo dục và phẩm chất ôn hòa có thể tạo điều kiện phát triển tốt cho thế hệ sau.',
    practicalCueVi: 'Chú trọng nêu gương về nếp sống điềm đạm và sự tử tế trong sinh hoạt hằng ngày.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thiên Lương đồng cung sáng tại Dần',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.3-dong-cu', palace: 'Tử Tức', section: 'II.13.2.3', sourceLines: 'L12635-12637',
    kind: 'pair', stars: ['Thiên Đồng', 'Cự Môn'], branches: ['Sửu', 'Mùi'], term: 'Thiên Đồng – Cự Môn (Sửu, Mùi)',
    meaningVi: 'Nguồn lưu ý dễ có khác biệt quan điểm giữa hai thế hệ khi trưởng thành, hợp giữ không gian sống độc lập.',
    practicalCueVi: 'Lắng nghe cách lý giải của người trẻ và hạn chế phê bình gay gắt khi khác quan điểm.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.4-vu-phu', palace: 'Tử Tức', section: 'II.13.2.4', sourceLines: 'L12645',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Phủ'], branches: ['Tý', 'Ngọ'], term: 'Vũ Khúc – Thiên Phủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận xu hướng thế hệ sau trưởng thành có tính thực tế, nền tảng vững vàng và triển vọng tốt.',
    practicalCueVi: 'Khuyến khích sự cân bằng giữa kỷ luật công việc và chia sẻ cảm xúc trong nhà.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Thiên Phủ đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.5-nhat-thin-ty-ngo', palace: 'Tử Tức', section: 'II.13.2.5', sourceLines: 'L12662-12664',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Thìn', 'Tỵ', 'Ngọ'], term: 'Thái Dương đơn thủ (Thìn, Tỵ, Ngọ)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có năng lượng sáng, sự tự tin và triển vọng học vấn, phát triển tích cực.',
    practicalCueVi: 'Khuyến khích tinh thần chủ động khám phá đi kèm hướng dẫn cách hợp tác với tập thể.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ sáng tại Thìn/Tỵ/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.5-cu-nhat-dan', palace: 'Tử Tức', section: 'II.13.2.5', sourceLines: 'L12670',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Dần'], term: 'Thái Dương – Cự Môn (Dần)',
    meaningVi: 'Nguồn ghi nhận thế hệ sau trưởng thành có năng lực diễn đạt mạch lạc và nền tảng đời sống khá ổn định.',
    practicalCueVi: 'Tạo không gian đối thoại cởi mở để khuyến khích tư duy phản biện lành mạnh.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Cự Môn đồng cung sáng tại Dần; khác với Thân',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.5-cu-nhat-than', palace: 'Tử Tức', section: 'II.13.2.5', sourceLines: 'L12672-12674',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Thân'], term: 'Thái Dương – Cự Môn (Thân)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có triển vọng phát triển rõ hơn ở giai đoạn trưởng thành chín muồi.',
    practicalCueVi: 'Kiên nhẫn đồng hành dài hạn, tránh sốt ruột so sánh tiến độ ở giai đoạn đầu.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Cự Môn đồng cung tại Thân; khác với Dần',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.5-duong-luong-mao', palace: 'Tử Tức', section: 'II.13.2.5', sourceLines: 'L12676',
    kind: 'pair', stars: ['Thái Dương', 'Thiên Lương'], branches: ['Mão'], term: 'Thái Dương – Thiên Lương (Mão)',
    meaningVi: 'Nguồn mô tả thế hệ sau thiên về nền nếp, học hành chỉn chu và có nền tảng sống ổn định.',
    practicalCueVi: 'Duy trì môi trường học tập ổn định và tôn trọng nhịp phát triển tự nhiên.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Thiên Lương đồng cung Vượng tại Mão',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.2.5-nhat-nguyet', palace: 'Tử Tức', section: 'II.13.2.5', sourceLines: 'L12682',
    kind: 'pair', stars: ['Thái Dương', 'Thái Âm'], branches: ['Sửu', 'Mùi'], term: 'Thái Dương – Thái Âm (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận thế hệ sau có triển vọng phát triển hài hòa và sáng sủa.',
    practicalCueVi: 'Kết hợp định hướng rõ ràng với sự lắng nghe dịu dàng trong quá trình đồng hành.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Thái Âm đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.6-co-luong', palace: 'Tử Tức', section: 'II.13.3.6', sourceLines: 'L12690',
    kind: 'pair', stars: ['Thiên Cơ', 'Thiên Lương'], branches: ['Thìn', 'Tuất'], term: 'Thiên Cơ – Thiên Lương (Thìn, Tuất)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có tư duy sáng, nền nếp và triển vọng tự lập ổn định về sau.',
    practicalCueVi: 'Khuyến khích thói quen đọc sách, tự suy luận và giải quyết vấn đề có phương pháp.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Thiên Lương đồng cung Miếu tại Thìn/Tuất',
    ttKey: 'tt_co_luong',
  },
  {
    id: 'TB-II.13.3.6-co-cu', palace: 'Tử Tức', section: 'II.13.3.6', sourceLines: 'L12704-12706',
    kind: 'pair', stars: ['Thiên Cơ', 'Cự Môn'], branches: ['Mão', 'Dậu'], term: 'Thiên Cơ – Cự Môn (Mão, Dậu)',
    meaningVi: 'Nguồn ghi nhận thế hệ sau trưởng thành có năng lực phân tích, diễn đạt sắc sảo và triển vọng ổn định về sau.',
    practicalCueVi: 'Khuyến khích tranh luận lịch sự dựa trên dữ kiện thay vì áp đặt một chiều.',
    flipVi: 'chỉ áp dụng khi Thiên Cơ – Cự Môn đồng cung Miếu tại Mão/Dậu',
    ttKey: 'tt_co_luong',
  },
  {
    id: 'TB-II.13.3.7-phu-ty-hoi', palace: 'Tử Tức', section: 'II.13.3.7', sourceLines: 'L12710',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Phủ đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có nền tảng ổn định và triển vọng phát triển vững vàng.',
    practicalCueVi: 'Xây dựng nếp sống điềm đạm và khuyến khích tinh thần tự chủ từng bước.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ Đắc tại Tỵ/Hợi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.8-am-dau-tuat-hoi', palace: 'Tử Tức', section: 'II.13.3.8', sourceLines: 'L12722-12724',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Dậu', 'Tuất', 'Hợi'], term: 'Thái Âm đơn thủ (Dậu, Tuất, Hợi)',
    meaningVi: 'Nguồn gợi ý không khí nuôi dạy nhẹ nhàng, tinh tế và triển vọng phát triển tốt cho thế hệ sau.',
    practicalCueVi: 'Duy trì sự lắng nghe dịu dàng đi kèm khích lệ tính tự tin khi bước ra ngoài.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu tại Dậu/Tuất/Hợi; khác hẳn Mão/Thìn/Tỵ (Hãm)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.8-am-mao-thin-ty', palace: 'Tử Tức', section: 'II.13.3.8', sourceLines: 'L12726-12727',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Mão', 'Thìn', 'Tỵ'], term: 'Thái Âm đơn thủ (Mão, Thìn, Tỵ)',
    meaningVi: 'Nguồn lưu ý dễ có sự lệch nhịp về cảm xúc hoặc khác biệt quan điểm giữa cha mẹ và người trẻ khi trưởng thành.',
    practicalCueVi: 'Chủ động hỏi thăm cảm nhận thật thay vì suy đoán ý muốn của thế hệ sau.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Hãm tại Mão/Thìn/Tỵ; khác hẳn Dậu/Tuất/Hợi (Miếu)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.9-tham-thin-tuat', palace: 'Tử Tức', section: 'II.13.3.9', sourceLines: 'L12736-12738',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Thìn', 'Tuất'], term: 'Tham Lang đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý hai thế hệ dễ có cá tính mạnh và dễ xung khắc quan điểm nếu thiếu sự lắng nghe.',
    practicalCueVi: 'Thống nhất nguyên tắc chung rõ ràng và tôn trọng quyền tự quyết trong giới hạn phù hợp.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Vượng tại Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.9-tham-dan-than', palace: 'Tử Tức', section: 'II.13.3.9', sourceLines: 'L12740-12742',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Dần', 'Thân'], term: 'Tham Lang đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận thế hệ sau có xu hướng tự lập và có triển vọng phát triển riêng, dù tính cách khác nhiều so với cha mẹ.',
    practicalCueVi: 'Khuyến khích sở trường riêng của người trẻ thay vì ép theo khuôn mẫu cũ.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Đắc tại Dần/Thân',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.9-tham-ty-ngo', palace: 'Tử Tức', section: 'II.13.3.9', sourceLines: 'L12744-12746',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Tý', 'Ngọ'], term: 'Tham Lang đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý việc định hướng nề nếp và ranh giới sinh hoạt cho thế hệ sau cần nhiều kiên nhẫn và nhất quán.',
    practicalCueVi: 'Thiết lập thói quen sinh hoạt rõ ràng, nhất quán bằng sự đồng hành thay vì quát mắng.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Hãm tại Tý/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.10-cu-hoi-ty-ngo', palace: 'Tử Tức', section: 'II.13.3.10', sourceLines: 'L12754',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Hợi', 'Tý', 'Ngọ'], term: 'Cự Môn đơn thủ (Hợi, Tý, Ngọ)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có xu hướng tự lập sớm, học tập hoặc làm việc xa gia đình từ trẻ.',
    practicalCueVi: 'Rèn kỹ năng tự chăm sóc và giữ thói quen trò chuyện định kỳ khi sống cách xa.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ; khác với Tỵ/Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.10-cu-ty-thin-tuat', palace: 'Tử Tức', section: 'II.13.3.10', sourceLines: 'L12756-12759',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Tỵ', 'Thìn', 'Tuất'], term: 'Cự Môn đơn thủ (Tỵ, Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý dễ nảy sinh hiểu lầm lời nói hoặc tranh luận gay gắt giữa hai thế hệ.',
    practicalCueVi: 'Chọn thời điểm bình tĩnh để góp ý và chú ý lắng nghe hết câu trước khi kết luận.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ Hãm tại Tỵ/Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.11-tuong-dac', palace: 'Tử Tức', section: 'II.13.3.11', sourceLines: 'L12765-12775',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi'], term: 'Thiên Tướng đơn thủ (Tỵ, Hợi, Sửu, Mùi)',
    meaningVi: 'Nguồn gợi ý nhịp nuôi dạy khá vững vàng, đề cao nền nếp và sự hài hòa giữa các thế hệ trong gia đình.',
    practicalCueVi: 'Duy trì nếp sinh hoạt nhất quán đi kèm sự lắng nghe ấm áp với thế hệ trẻ.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi; khác với Mão/Dậu (Hãm)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.11-tuong-ham', palace: 'Tử Tức', section: 'II.13.3.11', sourceLines: 'L12776-12780',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Mão', 'Dậu'], term: 'Thiên Tướng đơn thủ (Mão, Dậu)',
    meaningVi: 'Nguồn gợi ý quá trình đồng hành với thế hệ sau cần nhiều sự kiên nhẫn ở chặng đầu, về lâu dài nền tảng trưởng thành dần ổn định hơn.',
    practicalCueVi: 'Kiên nhẫn giữ nhịp đối thoại nhẹ nhàng và tránh vội tạo áp lực ở giai đoạn đầu.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Hãm tại Mão/Dậu; khác với Tỵ/Hợi/Sửu/Mùi (Đắc)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.11-vu-tuong', palace: 'Tử Tức', section: 'II.13.3.11', sourceLines: 'L12781-12784',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Tướng'], branches: ['Dần', 'Thân'], term: 'Vũ Khúc – Thiên Tướng (Dần, Thân)',
    meaningVi: 'Nguồn gợi ý phong cách nuôi dạy thực tế, rõ nguyên tắc; giữ sự mềm dẻo trong giao tiếp giúp hai thế hệ dễ gắn kết hơn.',
    practicalCueVi: 'Kết hợp kỷ luật rõ ràng với sự ghi nhận cảm xúc để tạo nhịp đồng hành êm ấm.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thiên Tướng đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.12-luong-ty-ngo', palace: 'Tử Tức', section: 'II.13.3.12', sourceLines: 'L12787',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tý', 'Ngọ'], term: 'Thiên Lương đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có nền tảng đạo đức, học thức và triển vọng trưởng thành vững vàng.',
    practicalCueVi: 'Bồi dưỡng tinh thần trách nhiệm và sự điềm đạm từ sớm.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Miếu/Vượng tại Tý/Ngọ; khác với Tỵ/Hợi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.12-luong-ty-hoi', palace: 'Tử Tức', section: 'II.13.3.12', sourceLines: 'L12791-12793',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Lương đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý thế hệ sau có xu hướng thích đi xa, sống độc lập phân tán khi trưởng thành.',
    practicalCueVi: 'Tôn trọng sự tự do tích cực đi kèm duy trì kết nối gia đình ấm áp.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Hãm tại Tỵ/Hợi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.13-sat-dan-than', palace: 'Tử Tức', section: 'II.13.3.13', sourceLines: 'L12809-12814',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Dần', 'Thân'], term: 'Thất Sát đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có cá tính mạnh, tinh thần độc lập rõ nét và triển vọng tự xây dựng vị thế vững vàng.',
    practicalCueVi: 'Tôn trọng tính tự chủ của người trẻ và đồng hành bằng đối thoại bình đẳng thay vì kiểm soát chặt.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Miếu tại Dần/Thân; khác với Tý/Ngọ hoặc Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.13-sat-ty-ngo', palace: 'Tử Tức', section: 'II.13.3.13', sourceLines: 'L12815-12817',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ'], term: 'Thất Sát đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn gợi ý hai thế hệ đều có chính kiến rõ, cần giữ không gian tôn trọng ranh giới riêng để dễ hòa hợp.',
    practicalCueVi: 'Thống nhất nguyên tắc chung gọn gàng và tránh tranh luận căng thẳng về lựa chọn cá nhân.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Vượng tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.13-sat-thin-tuat', palace: 'Tử Tức', section: 'II.13.3.13', sourceLines: 'L12818-12822',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Thìn', 'Tuất'], term: 'Thất Sát đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý sự khác biệt cá tính giữa hai thế hệ khá lớn, đòi hỏi kiên nhẫn và tôn trọng ranh giới trong quá trình đồng hành.',
    practicalCueVi: 'Lắng nghe nhu cầu tự lập của người trẻ và chọn cách góp ý ngắn gọn, không phán xét.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Hãm tại Thìn/Tuất; khác với Dần/Thân hoặc Tý/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.13-liem-sat', palace: 'Tử Tức', section: 'II.13.3.13', sourceLines: 'L12826-12828',
    kind: 'pair', stars: ['Liêm Trinh', 'Thất Sát'], branches: ['Sửu', 'Mùi'], term: 'Liêm Trinh – Thất Sát (Sửu, Mùi)',
    meaningVi: 'Nguồn lưu ý khoảng cách quan điểm giữa hai thế hệ dễ gây nhiều trăn trở nếu thiếu cách trò chuyện mềm mỏng.',
    practicalCueVi: 'Giữ sự bình tĩnh, chia sẻ kỳ vọng thực tế và tôn trọng không gian độc lập của thế hệ sau.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh và Thất Sát đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.13-vu-sat', palace: 'Tử Tức', section: 'II.13.3.13', sourceLines: 'L12829-12832',
    kind: 'pair', stars: ['Vũ Khúc', 'Thất Sát'], branches: ['Mão', 'Dậu'], term: 'Vũ Khúc – Thất Sát (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý hai thế hệ đều thiên về tính cứng rắn và độc lập cao nên dễ va chạm nếu áp đặt khuôn mẫu.',
    practicalCueVi: 'Thiết lập ranh giới rõ ràng trên tinh thần tôn trọng và hạn chế đối đầu trực diện khi khác ý.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thất Sát đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.14-pha-ty-ngo', palace: 'Tử Tức', section: 'II.13.3.14', sourceLines: 'L12835-12837',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Tý', 'Ngọ'], term: 'Phá Quân đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý thế hệ sau có cá tính độc lập, khác tính cha mẹ và thường có xu hướng sống xa nhà khi trưởng thành.',
    practicalCueVi: 'Tạo không gian cho người trẻ tự trải nghiệm trong giới hạn an toàn thay vì kiểm soát chặt.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Miếu tại Tý/Ngọ',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.14-pha-thin-tuat', palace: 'Tử Tức', section: 'II.13.3.14', sourceLines: 'L12849-12851',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Thìn', 'Tuất'], term: 'Phá Quân đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận hai thế hệ dễ khác quan điểm và người trẻ có xu hướng tự lập xa gia đình.',
    practicalCueVi: 'Giữ cuộc trò chuyện ngắn gọn, tôn trọng lựa chọn nghề nghiệp và nơi sống của thế hệ sau.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Đắc tại Thìn/Tuất',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.18-khoi-viet', palace: 'Tử Tức', section: 'II.13.3.18', sourceLines: 'L12891',
    kind: 'aux_any', stars: ['Thiên Khôi', 'Thiên Việt'], term: 'Thiên Khôi / Thiên Việt tại Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau có tiềm năng học hỏi tốt và triển vọng phát triển rõ nét nếu được đầu tư giáo dục phù hợp. Không bảo đảm kết quả cố định.',
    practicalCueVi: 'Khơi gợi niềm yêu thích học tập tự thân thay vì đặt áp lực thành tích.',
    flipVi: 'áp dụng khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.20-loc-ton-base', palace: 'Tử Tức', section: 'II.13.3.20', sourceLines: 'L12901-12903',
    kind: 'aux_all', stars: ['Lộc Tồn'], clean: 'no_tt', term: 'Lộc Tồn tại Tử Tức',
    meaningVi: 'Nguồn lưu ý hai thế hệ dễ có khoảng cách tính cách và người trẻ có xu hướng tự lập, sống cách xa cha mẹ khi trưởng thành.',
    practicalCueVi: 'Chủ động lắng nghe và giữ liên lạc đều đặn thay vì giữ khoảng cách im lặng.',
    flipVi: 'áp dụng khi Lộc Tồn cư trực tiếp tại Tử Tức (không gặp Tuần/Triệt)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.21-hoa-loc', palace: 'Tử Tức', section: 'II.13.3.21', sourceLines: 'L12908',
    kind: 'aux_all', stars: ['Hóa Lộc'], term: 'Hóa Lộc tại Tử Tức',
    meaningVi: 'Nguồn gợi ý đời sống thế hệ sau khi trưởng thành có nét thuận lợi và sự quan tâm, hỗ trợ giữa hai thế hệ khá ấm áp. Không bảo đảm tài chính.',
    practicalCueVi: 'Nuôi dưỡng sự sẻ chia chân thành và thói quen quản lý tài chính lành mạnh trong nhà.',
    flipVi: 'áp dụng khi Hóa Lộc gắn trên sao cư trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.22-hoa-quyen', palace: 'Tử Tức', section: 'II.13.3.22', sourceLines: 'L12912',
    kind: 'aux_all', stars: ['Hóa Quyền'], term: 'Hóa Quyền tại Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau có cá tính mạnh, tinh thần chủ động và xu hướng sớm tự lập trong học tập, công việc. Không bảo đảm thành tích cố định.',
    practicalCueVi: 'Trao quyền tự chủ phù hợp theo độ tuổi để chuyển cá tính mạnh thành năng lực lãnh đạo.',
    flipVi: 'áp dụng khi Hóa Quyền gắn trên sao cư trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.23-hoa-khoa', palace: 'Tử Tức', section: 'II.13.3.23', sourceLines: 'L12916',
    kind: 'aux_all', stars: ['Hóa Khoa'], term: 'Hóa Khoa tại Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau có xu hướng thích học hỏi, tiếp thu nhanh và phù hợp môi trường giáo dục có định hướng. Không gán nhãn cố định.',
    practicalCueVi: 'Tạo điều kiện tiếp cận sách vở, người thầy tốt và thói quen tự học bền bỉ.',
    flipVi: 'áp dụng khi Hóa Khoa gắn trên sao cư trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.24-hoa-ky', palace: 'Tử Tức', section: 'II.13.3.24', sourceLines: 'L12922-12927',
    kind: 'aux_all', stars: ['Hóa Kỵ'], clean: 'no_tt', term: 'Hóa Kỵ tại Tử Tức',
    meaningVi: 'Nguồn lưu ý giữa cha mẹ và thế hệ sau dễ khác biệt quan điểm hoặc khó hiểu ý nhau ngay nếu trao đổi vội.',
    practicalCueVi: 'Ưu tiên đối thoại kiên nhẫn, lắng nghe hết câu chuyện trước khi đưa lời khuyên cho người trẻ.',
    flipVi: 'áp dụng khi Hóa Kỵ cư trực tiếp tại Tử Tức (không gặp Tuần/Triệt)',
    ttKey: 'tt_cuc_bo',
  },
  {
    id: 'TB-II.13.3.37-long-phuong', palace: 'Tử Tức', section: 'II.13.3.37', sourceLines: 'L12986',
    kind: 'aux_all', stars: ['Long Trì', 'Phượng Các'], term: 'Long Trì – Phượng Các đồng cung Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau thiên về nét thanh lịch, chỉn chu và có triển vọng phát triển tốt về học vấn hoặc thẩm mỹ. Không bảo đảm cố định.',
    practicalCueVi: 'Khuyến khích sự cảm thụ nghệ thuật và tác phong lịch thiệp trong đời sống hằng ngày.',
    flipVi: 'chỉ áp dụng khi Long Trì và Phượng Các đồng cung trực tiếp tại Tử Tức (Sửu/Mùi, sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.38-quang-quy', palace: 'Tử Tức', section: 'II.13.3.38', sourceLines: 'L12996',
    kind: 'aux_all', stars: ['Ân Quang', 'Thiên Quý'], term: 'Ân Quang – Thiên Quý đồng cung Tử Tức',
    meaningVi: 'Nguồn nhấn mạnh sợi dây tình nghĩa, sự biết ơn và gắn bó ấm áp với thế hệ trẻ mà bạn đồng hành, nâng đỡ.',
    practicalCueVi: 'Duy trì sự đồng hành chân thành với con em hoặc học trò, lớp trẻ quanh mình.',
    flipVi: 'chỉ áp dụng khi Ân Quang và Thiên Quý đồng cung trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.39-khoc-hu', palace: 'Tử Tức', section: 'II.13.3.39', sourceLines: 'L13000',
    kind: 'aux_any', stars: ['Thiên Khốc', 'Thiên Hư'], clean: 'no_tt', term: 'Thiên Khốc / Thiên Hư tại Tử Tức',
    meaningVi: 'Nguồn lưu ý cha mẹ dễ mang nhiều nỗi lo trong quá trình đồng hành và dễ có khoảng cách quan điểm với thế hệ sau.',
    practicalCueVi: 'Chia sẻ nỗi lo một cách nhẹ nhàng thay vì biến sự lo lắng thành áp lực lên người trẻ.',
    flipVi: 'áp dụng khi Thiên Khốc hoặc Thiên Hư cư trực tiếp tại Tử Tức (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.13.3.40-song-hao', palace: 'Tử Tức', section: 'II.13.3.40', sourceLines: 'L13004-13006',
    kind: 'aux_any', stars: ['Đại Hao', 'Tiểu Hao'], clean: 'no_tt', term: 'Song Hao (Đại / Tiểu Hao) tại Tử Tức',
    meaningVi: 'Nguồn lưu ý thế hệ sau có xu hướng sớm sống xa cha mẹ và cần được hướng dẫn thói quen quản lý tài chính ngay từ nhỏ.',
    practicalCueVi: 'Rèn kỹ năng lập ngân sách và tự chịu trách nhiệm chi tiêu sớm cho người trẻ.',
    flipVi: 'áp dụng khi Đại Hao hoặc Tiểu Hao cư trực tiếp tại Tử Tức (sao còn lại tự động xung chiếu từ Điền Trạch)',
  },
  {
    id: 'TB-II.13.3.44-hong-loan', palace: 'Tử Tức', section: 'II.13.3.44', sourceLines: 'L13024',
    kind: 'aux_all', stars: ['Hồng Loan'], term: 'Hồng Loan tại Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau có thể có thiên hướng khéo léo, tinh tế về nghệ thuật, thủ công hoặc thẩm mỹ. Đây là điểm tham khảo nhẹ nhàng.',
    practicalCueVi: 'Tạo cơ hội cho người trẻ trải nghiệm các hoạt động sáng tạo, nghệ thuật hoặc thủ công.',
    flipVi: 'áp dụng khi Hồng Loan cư trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.55-luong-khoc-tue', palace: 'Tử Tức', section: 'II.13.3.55', sourceLines: 'L13080',
    kind: 'aux_all', stars: ['Thiên Lương', 'Thiên Khốc', 'Thái Tuế'], branches: ['Mão', 'Dậu'],
    term: 'Thiên Lương – Thiên Khốc – Thái Tuế (Mão, Dậu)',
    meaningVi: 'Nguồn gợi ý thế hệ sau có chính kiến, bản lĩnh và triển vọng khẳng định mình trong công việc. Không bảo đảm địa vị cố định.',
    practicalCueVi: 'Khích lệ sự thẳng thắn có chừng mực và tinh thần theo đuổi mục tiêu dài hạn.',
    flipVi: 'chỉ áp dụng khi Thiên Lương, Thiên Khốc và Thái Tuế đồng cung trực tiếp tại Mão/Dậu (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.63-hy-than-duong', palace: 'Tử Tức', section: 'II.13.3.63', sourceLines: 'L13116',
    kind: 'aux_all', stars: ['Hỷ Thần', 'Dưỡng'], term: 'Hỷ Thần – Dưỡng đồng cung Tử Tức',
    meaningVi: 'Nguồn gợi ý thế hệ sau có xu hướng nhạy bén, tiếp thu nhanh và có năng khiếu nổi bật nếu được khơi gợi đúng cách. Không hứa hẹn cố định.',
    practicalCueVi: 'Quan sát sớm sở thích tự nhiên của người trẻ và nuôi dưỡng bằng phương pháp phù hợp.',
    flipVi: 'chỉ áp dụng khi Hỷ Thần và Dưỡng đồng cung trực tiếp tại Tử Tức (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.13.3.68-vcd', palace: 'Tử Tức', section: 'II.13.3.68', sourceLines: 'L13140-13142',
    kind: 'vcd', stars: [], clean: 'any', term: 'Tử Tức Vô Chính Diệu (tham chiếu sao mượn đối cung)',
    meaningVi: 'Nguồn ghi nhận khi cung Tử Tức thuộc thế Vô Chính Diệu, cần tham khảo các chính tinh mượn xung chiếu từ cung đối chiếu kết hợp phụ tinh tại bản cung để nhận định không khí nuôi dạy và sự đồng hành giữa hai thế hệ; sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp.',
    practicalCueVi: 'Chú trọng đối thoại cởi mở và điều chỉnh cách đồng hành linh hoạt theo từng giai đoạn trưởng thành của thế hệ sau.',
    flipVi: 'chỉ áp dụng khi Tử Tức thuộc thế Vô Chính Diệu và có sao mượn xung chiếu từ cung đối chiếu (sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
  },

  // =========================================================================
  // 5. HUYNH ĐỆ (II.15) — 24 safe sections, 49 verified rules (zero sibling count/gender/defamation)
  // =========================================================================
  {
    id: 'TB-II.15.2.1-tu-vi-ngo', palace: 'Huynh Đệ', section: 'II.15.2.1', sourceLines: 'L13870',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Ngọ'], term: 'Tử Vi đơn thủ (Ngọ)',
    meaningVi: 'Nguồn ghi nhận anh chị em có xu hướng tự lập và điều kiện sống tương đối ổn định.',
    practicalCueVi: 'Giữ sự tôn trọng lẫn nhau và phân vai rõ ràng khi cùng lo việc chung của gia đình.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ Miếu địa tại Ngọ; khác với Tý (Bình)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.1-tu-vi-ty', palace: 'Huynh Đệ', section: 'II.15.2.1', sourceLines: 'L13872-13874',
    kind: 'solo', stars: ['Tử Vi'], branches: ['Tý'], term: 'Tử Vi đơn thủ (Tý)',
    meaningVi: 'Nguồn mô tả anh chị em có xu hướng sớm sống hoặc lập nghiệp tách riêng ở các nơi khác nhau.',
    practicalCueVi: 'Chủ động duy trì liên lạc đều đặn dù mỗi người sinh sống một nơi.',
    flipVi: 'chỉ áp dụng khi Tử Vi đơn thủ tại Tý (Bình); khác với Ngọ (Miếu)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.1-tu-pha', palace: 'Huynh Đệ', section: 'II.15.2.1', sourceLines: 'L13884-13886',
    kind: 'pair', stars: ['Tử Vi', 'Phá Quân'], branches: ['Sửu', 'Mùi'], term: 'Tử Vi – Phá Quân (Sửu, Mùi)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ khác cá tính, thiếu hòa khí khi ở sát nhau và có xu hướng sớm sống riêng.',
    practicalCueVi: 'Tôn trọng không gian riêng của từng gia đình nhỏ và bàn bạc việc chung minh bạch.',
    flipVi: 'chỉ áp dụng khi Tử Vi – Phá Quân đồng cung trực tiếp tại Sửu/Mùi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.1-tu-tham', palace: 'Huynh Đệ', section: 'II.15.2.1', sourceLines: 'L13888-13890',
    kind: 'pair', stars: ['Tử Vi', 'Tham Lang'], branches: ['Mão', 'Dậu'], term: 'Tử Vi – Tham Lang (Mão, Dậu)',
    meaningVi: 'Nguồn mô tả mỗi anh chị em thường tự xoay xở con đường riêng, ít gần nhau và giai đoạn đầu dễ vất vả.',
    practicalCueVi: 'Hỗ trợ nhau trong khả năng thực tế mà không áp đặt cách sống của mình lên anh chị em.',
    flipVi: 'chỉ áp dụng khi Tử Vi – Tham Lang đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.2-liem-phu', palace: 'Huynh Đệ', section: 'II.15.2.2', sourceLines: 'L13896-13898',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Phủ'], branches: ['Thìn', 'Tuất'], term: 'Liêm Trinh – Thiên Phủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận anh chị em đều có khả năng tự lập ổn định nhưng cá tính khác nhau nên khó thật gần gũi trong sinh hoạt hằng ngày.',
    practicalCueVi: 'Giữ sự rõ ràng trong tài chính chung và tôn trọng lối sống riêng của mỗi người.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.2-liem-tuong', palace: 'Huynh Đệ', section: 'II.15.2.2', sourceLines: 'L13900',
    kind: 'pair', stars: ['Liêm Trinh', 'Thiên Tướng'], branches: ['Tý', 'Ngọ'], term: 'Liêm Trinh – Thiên Tướng (Tý, Ngọ)',
    meaningVi: 'Nguồn gợi ý anh chị em có phong thái nghiêm túc và triển vọng xây dựng vị thế vững vàng.',
    practicalCueVi: 'Học hỏi sự chững mực của nhau và phối hợp rõ việc khi gia đình có sự kiện lớn.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Thiên Tướng đồng cung trực tiếp tại Tý/Ngọ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.2-liem-tham', palace: 'Huynh Đệ', section: 'II.15.2.2', sourceLines: 'L13908-13909',
    kind: 'pair', stars: ['Liêm Trinh', 'Tham Lang'], branches: ['Tỵ', 'Hợi'], term: 'Liêm Trinh – Tham Lang (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ nảy sinh hiểu lầm hoặc va chạm lời nói và thường sống cách xa nhau.',
    practicalCueVi: 'Trao đổi trực tiếp, ngắn gọn và tránh nghe qua trung gian khi xử lý việc gia đình.',
    flipVi: 'chỉ áp dụng khi Liêm Trinh – Tham Lang đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-dau', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13915',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Dậu'], term: 'Thiên Đồng đơn thủ (Dậu)',
    meaningVi: 'Nguồn ghi nhận anh chị em có xu hướng sớm sống tách riêng hoặc lập nghiệp khác nơi.',
    practicalCueVi: 'Duy trì những cuộc gọi thăm hỏi ngắn để giữ tình cảm bền lâu dù ở xa.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm tại Dậu',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-ty-hoi', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13917-13919',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Đồng đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý anh chị em sớm tách rời môi trường sống và mỗi người có nhịp sống khá tự do, khó gắn chặt một chỗ.',
    practicalCueVi: 'Tôn trọng hướng đi riêng và chủ động kết nối vào các dịp lễ, việc nhà quan trọng.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Tỵ/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-thin-tuat', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13921-13923',
    kind: 'solo', stars: ['Thiên Đồng'], branches: ['Thìn', 'Tuất'], term: 'Thiên Đồng đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn mô tả sự gắn kết anh chị em thường mỏng, mỗi người tự xoay xở cuộc sống riêng và dễ xa cách.',
    practicalCueVi: 'Tự chủ cuộc sống cá nhân và giữ thái độ hòa nhã mỗi khi có dịp gặp gỡ.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng đơn thủ Hãm tại Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-luong', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13925',
    kind: 'pair', stars: ['Thiên Đồng', 'Thiên Lương'], branches: ['Dần', 'Thân'], term: 'Thiên Đồng – Thiên Lương (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận anh chị em có nền tảng sống khá ổn định và không khí tương đối ôn hòa.',
    practicalCueVi: 'Duy trì tinh thần nhường nhịn, lắng nghe để giữ hòa khí bền chặt giữa các anh chị em.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thiên Lương đồng cung sáng tại Dần/Thân',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-nguyet-ty', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13927-13929',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Tý'], term: 'Thiên Đồng – Thái Âm (Tý)',
    meaningVi: 'Nguồn mô tả không khí anh chị em tương đối hòa thuận, dễ cảm thông và có điều kiện sống ổn định.',
    practicalCueVi: 'Tiếp tục chia sẻ và nâng đỡ nhau chân thành trong cả lúc thuận lợi lẫn khó khăn.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thái Âm đồng cung Vượng tại Tý; khác hẳn Ngọ (Hãm)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-nguyet-ngo', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13931-13937',
    kind: 'pair', stars: ['Thiên Đồng', 'Thái Âm'], branches: ['Ngọ'], term: 'Thiên Đồng – Thái Âm (Ngọ)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ khác quan điểm và có xu hướng giữ khoảng cách trong cuộc sống.',
    practicalCueVi: 'Tránh so sánh hoàn cảnh giữa các anh chị em và ưu tiên giao tiếp nhẹ nhàng.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Thái Âm đồng cung Hãm tại Ngọ; khác hẳn Tý (Vượng)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.3-dong-cu', palace: 'Huynh Đệ', section: 'II.15.2.3', sourceLines: 'L13941-13943',
    kind: 'pair', stars: ['Thiên Đồng', 'Cự Môn'], branches: ['Sửu', 'Mùi'], term: 'Thiên Đồng – Cự Môn (Sửu, Mùi)',
    meaningVi: 'Nguồn lưu ý khác biệt lời nói dễ làm không khí anh chị em căng thẳng nên sống độc lập thường êm ấm hơn.',
    practicalCueVi: 'Nói rõ ý định tốt thay vì để lời nói ngắn cộc gây hiểu lầm kéo dài.',
    flipVi: 'chỉ áp dụng khi Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.4-vu-thin-tuat', palace: 'Huynh Đệ', section: 'II.15.2.4', sourceLines: 'L13947',
    kind: 'solo', stars: ['Vũ Khúc'], branches: ['Thìn', 'Tuất'], term: 'Vũ Khúc đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn ghi nhận anh chị em có tính tự chủ kinh tế tốt nhưng phong cách cứng rắn nên dễ khác quan điểm.',
    practicalCueVi: 'Rõ ràng đóng góp tài chính khi có việc chung để giữ mối quan hệ thoải mái.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc đơn thủ Miếu địa tại Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.4-vu-pha', palace: 'Huynh Đệ', section: 'II.15.2.4', sourceLines: 'L13957-13959',
    kind: 'pair', stars: ['Vũ Khúc', 'Phá Quân'], branches: ['Tỵ', 'Hợi'], term: 'Vũ Khúc – Phá Quân (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ va chạm quan điểm mạnh khi ở gần nên sống tự lập riêng thường êm ấm hơn.',
    practicalCueVi: 'Thống nhất nguyên tắc chia sẻ việc gia đình rõ ràng, tránh can thiệp sâu vào chuyện riêng.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc – Phá Quân đồng cung trực tiếp tại Tỵ/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.5-nhat-thin-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.5', sourceLines: 'L13967-13969',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Thìn', 'Tỵ', 'Ngọ'], term: 'Thái Dương đơn thủ (Thìn, Tỵ, Ngọ)',
    meaningVi: 'Nguồn gợi ý anh chị em có chí hướng rõ ràng và triển vọng phát triển tốt.',
    practicalCueVi: 'Khích lệ mục tiêu riêng của nhau và phối hợp nhịp nhàng khi lo việc chung.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ sáng tại Thìn/Tỵ/Ngọ; khác với Tuất/Hợi/Tý',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.5-nhat-tuat-hoi-ty', palace: 'Huynh Đệ', section: 'II.15.2.5', sourceLines: 'L13971',
    kind: 'solo', stars: ['Thái Dương'], branches: ['Tuất', 'Hợi', 'Tý'], term: 'Thái Dương đơn thủ (Tuất, Hợi, Tý)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ có bất đồng quan điểm và thiếu sự đồng điệu nếu không chủ động lắng nghe.',
    practicalCueVi: 'Chủ động lắng nghe góc nhìn của nhau trước khi kết luận trong các cuộc họp gia đình.',
    flipVi: 'chỉ áp dụng khi Thái Dương đơn thủ Hãm tại Tuất/Hợi/Tý; khác với Thìn/Tỵ/Ngọ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.5-cu-nhat-dan', palace: 'Huynh Đệ', section: 'II.15.2.5', sourceLines: 'L13973',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Dần'], term: 'Thái Dương – Cự Môn (Dần)',
    meaningVi: 'Nguồn ghi nhận anh chị em có khả năng tự lập ổn định và giao tiếp thẳng thắn.',
    practicalCueVi: 'Giữ sự minh bạch trong trao đổi và tránh để tính thẳng thắn làm tổn thương nhau.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Cự Môn đồng cung sáng tại Dần; khác với Thân',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.5-cu-nhat-than', palace: 'Huynh Đệ', section: 'II.15.2.5', sourceLines: 'L13975-13977',
    kind: 'pair', stars: ['Thái Dương', 'Cự Môn'], branches: ['Thân'], term: 'Thái Dương – Cự Môn (Thân)',
    meaningVi: 'Nguồn lưu ý anh chị em dễ khác quan điểm nên giữ khoảng cách sinh hoạt độc lập sẽ đỡ va chạm hơn.',
    practicalCueVi: 'Phân rõ đầu việc khi cần phối hợp và giữ giọng điệu điềm tĩnh.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Cự Môn đồng cung tại Thân; khác với Dần',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.5-duong-luong-mao', palace: 'Huynh Đệ', section: 'II.15.2.5', sourceLines: 'L13979',
    kind: 'pair', stars: ['Thái Dương', 'Thiên Lương'], branches: ['Mão'], term: 'Thái Dương – Thiên Lương (Mão)',
    meaningVi: 'Nguồn gợi ý anh chị em có nếp sống chừng mực, uy tín và triển vọng phát triển tốt.',
    practicalCueVi: 'Duy trì nền nếp hỗ trợ nhau ôn hòa và cùng gìn giữ truyền thống tốt của gia đình.',
    flipVi: 'chỉ áp dụng khi Thái Dương – Thiên Lương đồng cung Vượng tại Mão',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.7-phu-suu-mui-mao-dau', palace: 'Huynh Đệ', section: 'II.15.2.7', sourceLines: 'L14001-14003',
    kind: 'solo', stars: ['Thiên Phủ'], branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'], term: 'Thiên Phủ đơn thủ (Sửu, Mùi, Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý dù mỗi người có sự vững vàng riêng nhưng không khí giữa anh chị em dễ thiếu hòa khí nếu cùng giữ cái tôi.',
    practicalCueVi: 'Nhường nhịn nhau ở những chi tiết nhỏ để giữ tình cảm bền lâu.',
    flipVi: 'chỉ áp dụng khi Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.8-am-dau-tuat-hoi', palace: 'Huynh Đệ', section: 'II.15.2.8', sourceLines: 'L14017-14019',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Dậu', 'Tuất', 'Hợi'], term: 'Thái Âm đơn thủ (Dậu, Tuất, Hợi)',
    meaningVi: 'Nguồn ghi nhận anh chị em có điều kiện sống tương đối ổn định và nếp sinh hoạt điềm đạm.',
    practicalCueVi: 'Duy trì sự quan tâm nhẹ nhàng, bền bỉ qua những dịp sum họp gia đình.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu tại Dậu/Tuất/Hợi; khác với Mão/Thìn/Tỵ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.8-am-mao-thin-ty', palace: 'Huynh Đệ', section: 'II.15.2.8', sourceLines: 'L14021-14023',
    kind: 'solo', stars: ['Thái Âm'], branches: ['Mão', 'Thìn', 'Tỵ'], term: 'Thái Âm đơn thủ (Mão, Thìn, Tỵ)',
    meaningVi: 'Nguồn lưu ý anh chị em khó sống chung lâu dài trong một mái nhà và hợp tự lập riêng.',
    practicalCueVi: 'Tôn trọng không gian riêng của mỗi nhà và giữ liên lạc chân thành khi ở xa.',
    flipVi: 'chỉ áp dụng khi Thái Âm đơn thủ Hãm tại Mão/Thìn/Tỵ; khác với Dậu/Tuất/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.9-tham-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.9', sourceLines: 'L14036-14038',
    kind: 'solo', stars: ['Tham Lang'], branches: ['Tý', 'Ngọ'], term: 'Tham Lang đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả xu hướng sống tự do, thích di chuyển và ít gắn cố định một nơi giữa anh chị em.',
    practicalCueVi: 'Chấp nhận nhịp sống linh hoạt của nhau và hẹn lịch gặp mặt trước khi cần bàn việc chung.',
    flipVi: 'chỉ áp dụng khi Tham Lang đơn thủ Hãm tại Tý/Ngọ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.10-cu-hoi-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.10', sourceLines: 'L14053',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Hợi', 'Tý', 'Ngọ'], term: 'Cự Môn đơn thủ (Hợi, Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý anh chị em đều có chính kiến rõ và dễ tranh luận, bất đồng trong lời nói.',
    practicalCueVi: 'Nói rõ mục tiêu chung trước khi góp ý chi tiết để tránh hiểu lầm ý định của nhau.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ tại Hợi/Tý/Ngọ; khác với Tỵ/Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.10-cu-ty-thin-tuat', palace: 'Huynh Đệ', section: 'II.15.2.10', sourceLines: 'L14055-14057',
    kind: 'solo', stars: ['Cự Môn'], branches: ['Tỵ', 'Thìn', 'Tuất'], term: 'Cự Môn đơn thủ (Tỵ, Thìn, Tuất)',
    meaningVi: 'Nguồn khuyên anh chị em hợp sống độc lập riêng để giữ không khí êm ấm.',
    practicalCueVi: 'Giữ ranh giới sinh hoạt rõ ràng và hạn chế để chuyện nhỏ tích tụ thành tranh cãi.',
    flipVi: 'chỉ áp dụng khi Cự Môn đơn thủ Hãm tại Tỵ/Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.11-tuong-dac', palace: 'Huynh Đệ', section: 'II.15.2.11', sourceLines: 'L14071-14075',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi'], term: 'Thiên Tướng đơn thủ (Tỵ, Hợi, Sửu, Mùi)',
    meaningVi: 'Nguồn gợi ý mối quan hệ anh chị em tương đối chừng mực, giữ được sự tôn trọng và nhịp tương trợ ổn định.',
    practicalCueVi: 'Duy trì thói quen trao đổi rõ ràng, công bằng khi cùng xử lý việc chung của gia đình.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi; khác với Mão/Dậu (Hãm)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.11-tuong-ham', palace: 'Huynh Đệ', section: 'II.15.2.11', sourceLines: 'L14076-14079',
    kind: 'solo', stars: ['Thiên Tướng'], branches: ['Mão', 'Dậu'], term: 'Thiên Tướng đơn thủ (Mão, Dậu)',
    meaningVi: 'Nguồn gợi ý sự gắn bó giữa anh chị em thiên về nhịp sống độc lập, mỗi người tập trung ổn định con đường riêng.',
    practicalCueVi: 'Tôn trọng không gian riêng của nhau và giữ nhịp hỏi thăm chân thành vào các dịp quan trọng.',
    flipVi: 'chỉ áp dụng khi Thiên Tướng đơn thủ Hãm tại Mão/Dậu; khác với Tỵ/Hợi/Sửu/Mùi (Đắc)',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.11-vu-tuong', palace: 'Huynh Đệ', section: 'II.15.2.11', sourceLines: 'L14088-14090',
    kind: 'pair', stars: ['Vũ Khúc', 'Thiên Tướng'], branches: ['Dần', 'Thân'], term: 'Vũ Khúc – Thiên Tướng (Dần, Thân)',
    meaningVi: 'Nguồn gợi ý anh chị em có phong cách thực tế, rõ nguyên tắc và độc lập trong công việc lẫn tài chính.',
    practicalCueVi: 'Phân minh trách nhiệm và đóng góp tài chính khi có việc chung để giữ sự thoải mái lâu dài.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thiên Tướng đồng cung trực tiếp tại Dần/Thân',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.12-luong-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.12', sourceLines: 'L14093',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tý', 'Ngọ'], term: 'Thiên Lương đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn mô tả không khí anh chị em khá thuận hòa, biết nâng đỡ nhau và có nền tảng sống ổn định.',
    practicalCueVi: 'Gìn giữ thói quen tương trợ ấm áp và chia sẻ kinh nghiệm thực tế giữa anh chị em.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Miếu/Vượng tại Tý/Ngọ; khác với Tỵ/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.12-luong-ty-hoi', palace: 'Huynh Đệ', section: 'II.15.2.12', sourceLines: 'L14097-14099',
    kind: 'solo', stars: ['Thiên Lương'], branches: ['Tỵ', 'Hợi'], term: 'Thiên Lương đơn thủ (Tỵ, Hợi)',
    meaningVi: 'Nguồn lưu ý anh chị em sớm tách nhau lập nghiệp và có lối sống khá tự do, khó gắn gần.',
    practicalCueVi: 'Giữ sự tôn trọng lựa chọn sống riêng và chủ động hỏi thăm khi có dịp.',
    flipVi: 'chỉ áp dụng khi Thiên Lương đơn thủ Hãm tại Tỵ/Hợi',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.13-sat-dan-than', palace: 'Huynh Đệ', section: 'II.15.2.13', sourceLines: 'L14107-14111',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Dần', 'Thân'], term: 'Thất Sát đơn thủ (Dần, Thân)',
    meaningVi: 'Nguồn ghi nhận anh chị em có năng lực tự lập khá vững nhưng cá tính mạnh nên dễ thiếu hòa khí khi bàn việc chung.',
    practicalCueVi: 'Trao đổi thẳng vào đầu việc cần giải quyết, tránh đẩy sự khác tính thành mâu thuẫn cá nhân.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Miếu tại Dần/Thân; khác với Tý/Ngọ hoặc Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.13-sat-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.13', sourceLines: 'L14112-14115',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Tý', 'Ngọ'], term: 'Thất Sát đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn lưu ý không khí giữa anh chị em dễ thiếu hòa thuận nếu giữ cái tôi cao; sống độc lập thường êm ấm hơn.',
    practicalCueVi: 'Giữ khoảng cách sinh hoạt hợp lý và tiết chế lời nói lúc tranh luận việc nhà.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Vượng tại Tý/Ngọ; khác với Dần/Thân hoặc Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.13-sat-thin-tuat', palace: 'Huynh Đệ', section: 'II.15.2.13', sourceLines: 'L14116-14118',
    kind: 'solo', stars: ['Thất Sát'], branches: ['Thìn', 'Tuất'], term: 'Thất Sát đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn gợi ý xu hướng tự lập rất rõ, mỗi người tự lo cuộc sống riêng và ít gắn bó gần gũi trong sinh hoạt thường ngày.',
    practicalCueVi: 'Chủ động tự chủ cuộc sống cá nhân và duy trì thái độ hòa nhã khi có dịp gặp gỡ.',
    flipVi: 'chỉ áp dụng khi Thất Sát đơn thủ Hãm tại Thìn/Tuất; khác với Dần/Thân hoặc Tý/Ngọ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.13-vu-sat', palace: 'Huynh Đệ', section: 'II.15.2.13', sourceLines: 'L14125-14128',
    kind: 'pair', stars: ['Vũ Khúc', 'Thất Sát'], branches: ['Mão', 'Dậu'], term: 'Vũ Khúc – Thất Sát (Mão, Dậu)',
    meaningVi: 'Nguồn lưu ý anh chị em đều có cá tính cứng rắn, dễ va chạm nếu ở sát nhau nên giữ khoảng cách sinh hoạt độc lập sẽ tốt hơn.',
    practicalCueVi: 'Tôn trọng ranh giới riêng của mỗi gia đình và thống nhất việc chung ngắn gọn, minh bạch.',
    flipVi: 'chỉ áp dụng khi Vũ Khúc và Thất Sát đồng cung trực tiếp tại Mão/Dậu',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.14-pha-ty-ngo', palace: 'Huynh Đệ', section: 'II.15.2.14', sourceLines: 'L14131-14133',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Tý', 'Ngọ'], term: 'Phá Quân đơn thủ (Tý, Ngọ)',
    meaningVi: 'Nguồn ghi nhận anh chị em có khả năng tự lập ổn định nhưng cá tính mạnh nên dễ thiếu hòa khí và sớm sống xa nhau.',
    practicalCueVi: 'Phân rõ phần việc mỗi người đảm nhận khi cần phối hợp việc lớn trong nhà.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Miếu tại Tý/Ngọ',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.14-pha-thin-tuat', palace: 'Huynh Đệ', section: 'II.15.2.14', sourceLines: 'L14135-14137',
    kind: 'solo', stars: ['Phá Quân'], branches: ['Thìn', 'Tuất'], term: 'Phá Quân đơn thủ (Thìn, Tuất)',
    meaningVi: 'Nguồn lưu ý anh chị em hợp sống độc lập ở khoảng cách địa lý nhất định hơn là ở sát nhau.',
    practicalCueVi: 'Tôn trọng sự độc lập và tránh áp đặt quan điểm cá nhân lên anh chị em.',
    flipVi: 'chỉ áp dụng khi Phá Quân đơn thủ Đắc tại Thìn/Tuất',
    ttKey: 'hd_chung',
  },
  {
    id: 'TB-II.15.2.17-khoi-viet', palace: 'Huynh Đệ', section: 'II.15.2.17', sourceLines: 'L14179',
    kind: 'aux_any', stars: ['Thiên Khôi', 'Thiên Việt'], term: 'Thiên Khôi / Thiên Việt tại Huynh Đệ',
    meaningVi: 'Nguồn gợi ý anh chị em có xu hướng giữ được uy tín, vị thế xã hội tốt hoặc có vai trò rõ nét trong công việc. Không bảo đảm địa vị cố định.',
    practicalCueVi: 'Trân trọng thế mạnh của nhau và chủ động trao đổi kinh nghiệm nghề nghiệp.',
    flipVi: 'áp dụng khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Huynh Đệ (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.15.2.20-khoa-quyen-loc', palace: 'Huynh Đệ', section: 'II.15.2.20', sourceLines: 'L14197',
    kind: 'aux_tp', stars: ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'], term: 'Khoa – Quyền – Lộc hội Huynh Đệ',
    meaningVi: 'Nguồn gợi ý anh chị em có tinh thần cầu tiến, năng lực học tập và triển vọng xây dựng cuộc sống ổn định. Không bảo đảm kết quả cố định.',
    practicalCueVi: 'Ghi nhận thành tựu của nhau bằng thái độ nâng đỡ thay vì tạo áp lực so sánh.',
    flipVi: 'chỉ áp dụng khi đủ Hóa Khoa, Hóa Quyền và Hóa Lộc hội hợp tam phương tứ chính của Huynh Đệ',
  },
  {
    id: 'TB-II.15.2.21-hoa-ky', palace: 'Huynh Đệ', section: 'II.15.2.21', sourceLines: 'L14199-14202',
    kind: 'aux_all', stars: ['Hóa Kỵ'], clean: 'no_tt', term: 'Hóa Kỵ tại Huynh Đệ',
    meaningVi: 'Nguồn lưu ý giữa anh chị em dễ nảy sinh bất hòa, hiểu lầm hoặc giữ khoảng cách trong cuộc sống.',
    practicalCueVi: 'Giữ khoảng cách chừng mực, trao đổi thẳng thắn và tránh nghe qua trung gian khi có khúc mắc.',
    flipVi: 'áp dụng khi Hóa Kỵ cư trực tiếp tại Huynh Đệ (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.15.2.22-song-hao', palace: 'Huynh Đệ', section: 'II.15.2.22', sourceLines: 'L14205-14207',
    kind: 'aux_any', stars: ['Đại Hao', 'Tiểu Hao'], clean: 'no_tt', term: 'Song Hao (Đại / Tiểu Hao) tại Huynh Đệ',
    meaningVi: 'Nguồn lưu ý anh chị em dễ sống xa nhau, thiếu đồng thuận trong chi tiêu hoặc sinh hoạt chung.',
    practicalCueVi: 'Rõ ràng ngân sách, thỏa thuận ngay từ đầu khi anh chị em cùng đóng góp việc chung.',
    flipVi: 'áp dụng khi Đại Hao hoặc Tiểu Hao cư trực tiếp tại Huynh Đệ (sao còn lại tự động xung chiếu từ Nô Bộc)',
  },
  {
    id: 'TB-II.15.2.40-tang-ma', palace: 'Huynh Đệ', section: 'II.15.2.40', sourceLines: 'L14304',
    kind: 'aux_all', stars: ['Tang Môn', 'Thiên Mã'], branches: ['Dần', 'Tỵ', 'Thân', 'Hợi'], clean: 'no_tt',
    term: 'Tang Môn – Thiên Mã đồng cung Huynh Đệ',
    meaningVi: 'Nguồn lưu ý khi Tang Môn đi cùng Thiên Mã tại Huynh Đệ, anh chị em dễ sống phân tán mỗi người một nơi và khó giữ nhịp hòa thuận nếu thiếu chủ động kết nối.',
    practicalCueVi: 'Chủ động hỏi thăm, chia sẻ kịp thời khi trong nhà có chuyện lo lắng để tránh xa mặt cách lòng.',
    flipVi: 'chỉ áp dụng khi Tang Môn và Thiên Mã đồng cung trực tiếp tại Tứ Sinh (đổi sang mục 15.2.23 nếu không có Tang Môn)',
  },
  {
    id: 'TB-II.15.2.23-thien-ma', palace: 'Huynh Đệ', section: 'II.15.2.23', sourceLines: 'L14211',
    kind: 'aux_all', stars: ['Thiên Mã'], forbid: ['Tang Môn'], branches: ['Dần', 'Thân', 'Tỵ', 'Hợi'],
    term: 'Thiên Mã tại Huynh Đệ',
    meaningVi: 'Nguồn mô tả anh chị em có xu hướng năng động, tự lập về cuộc sống nhưng thường sinh sống hoặc làm việc cách xa nhau.',
    practicalCueVi: 'Duy trì nhịp liên lạc gọn gàng, đều đặn phù hợp lịch trình bận rộn của mỗi người.',
    flipVi: 'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Tứ Sinh không có Tang Môn (có Tang Môn chuyển sang mục 15.2.40)',
  },
  {
    id: 'TB-II.15.2.32-tu-trang-sinh', palace: 'Huynh Đệ', section: 'II.15.2.32', sourceLines: 'L14257',
    kind: 'aux_all', stars: ['Tử'], clean: 'no_tt', term: 'Sao Tử (vòng Tràng Sinh) tại Huynh Đệ',
    meaningVi: 'Nguồn lưu ý anh chị em dễ lệch nhịp suy nghĩ hoặc thiếu đồng điệu khi trao đổi việc chung. Đây là nét giao tiếp, không mang hàm ý cực đoan.',
    practicalCueVi: 'Thống nhất trước cách trao đổi khi bàn việc nhà để tránh hiểu lầm không đáng có.',
    flipVi: 'áp dụng khi sao Tử (vòng Tràng Sinh) cư trực tiếp tại Huynh Đệ (không gặp Tuần/Triệt)',
  },
  {
    id: 'TB-II.15.2.36-tu-vi-tang-ta-huu', palace: 'Huynh Đệ', section: 'II.15.2.36', sourceLines: 'L14280',
    kind: 'aux_all', stars: ['Tử Vi', 'Tang Môn', 'Tả Phụ', 'Hữu Bật'], branches: ['Sửu', 'Mùi'], clean: 'no_tt',
    term: 'Tử Vi – Tang Môn – Tả Phụ – Hữu Bật (Sửu, Mùi)',
    meaningVi: 'So với thế Tử Vi – Tả – Hữu thuần túy, khi có thêm Tang Môn, nguồn lưu ý anh chị em tuy vẫn tự chủ kinh tế nhưng dễ nảy sinh nỗi lo và bất đồng trong nhà.',
    practicalCueVi: 'Giữ sự bình tĩnh và phân minh trách nhiệm khi giải quyết các việc khiến cả nhà lo lắng.',
    flipVi: 'chỉ áp dụng khi Tử Vi, Tang Môn, Tả Phụ và Hữu Bật đồng cung tại Sửu/Mùi (không có Tang Môn chuyển sang mục 15.2.35)',
  },
  {
    id: 'TB-II.15.2.35-tu-vi-ta-huu', palace: 'Huynh Đệ', section: 'II.15.2.35', sourceLines: 'L14276',
    kind: 'aux_all', stars: ['Tử Vi', 'Tả Phụ', 'Hữu Bật'], forbid: ['Tang Môn'], branches: ['Sửu', 'Mùi'],
    term: 'Tử Vi – Tả Phụ – Hữu Bật (Sửu, Mùi)',
    meaningVi: 'Nguồn ghi nhận anh chị em có điều kiện sống ổn định và sẵn sàng nâng đỡ, thuận hòa với nhau.',
    practicalCueVi: 'Phát huy sự gắn kết và hỗ trợ lẫn nhau trong những việc chung của gia đình.',
    flipVi: 'chỉ áp dụng khi Tử Vi, Tả Phụ và Hữu Bật đồng cung tại Sửu/Mùi và không có Tang Môn (có Tang Môn chuyển sang mục 15.2.36)',
  },
  {
    id: 'TB-II.15.2.42-tue-xuong-khuc', palace: 'Huynh Đệ', section: 'II.15.2.42', sourceLines: 'L14312-14314',
    kind: 'aux_all', stars: ['Thái Tuế', 'Văn Xương', 'Văn Khúc'], branches: ['Sửu', 'Mùi'],
    term: 'Thái Tuế – Văn Xương – Văn Khúc (Sửu, Mùi)',
    meaningVi: 'Nguồn gợi ý trong hàng anh chị em có người nổi trội về học thức, khả năng ngôn ngữ hoặc uy tín chuyên môn. Không bảo đảm địa vị cố định.',
    practicalCueVi: 'Khuyến khích chia sẻ tri thức và tôn trọng lập luận của nhau khi bàn việc chung.',
    flipVi: 'chỉ áp dụng khi Thái Tuế, Văn Xương và Văn Khúc đồng cung trực tiếp tại Sửu/Mùi (sạch Tuần/Triệt/Kình/Hóa Kỵ)',
  },
  {
    id: 'TB-II.15.2.47-vcd', palace: 'Huynh Đệ', section: 'II.15.2.47', sourceLines: 'L14332-14334',
    kind: 'vcd', stars: [], clean: 'any', term: 'Huynh Đệ Vô Chính Diệu (tham chiếu sao mượn đối cung)',
    meaningVi: 'Nguồn ghi nhận khi cung Huynh Đệ thuộc thế Vô Chính Diệu, cần tham khảo các chính tinh mượn xung chiếu từ cung đối chiếu kết hợp phụ tinh tại bản cung để nhận định nhịp tương tác và mức độ đồng điệu giữa anh chị em; sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp.',
    practicalCueVi: 'Duy trì cách trao đổi thẳng thắn, tôn trọng ranh giới riêng để giữ hòa khí bền lâu giữa anh chị em.',
    flipVi: 'chỉ áp dụng khi Huynh Đệ thuộc thế Vô Chính Diệu và có sao mượn xung chiếu từ cung đối chiếu (sao mượn chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)',
  },
];

export function normalizeFivePalaceName(rawName: string): FivePalaceName | null {
  const normalized = rawName === 'Giao Hữu' ? 'Nô Bộc' : rawName;
  return FIVE_PALACES_SET.has(normalized as FivePalaceName)
    ? (normalized as FivePalaceName)
    : null;
}

function collectTamPhuongStarNames(
  palace: TopicPalaceInput,
  sheet: FivePalaceSheetInput,
): Set<string> {
  return collectTamPhuongNamesByPalaces(palace, sheet.palacesByBranch);
}
function passesCleanCheck(
  palace: TopicPalaceInput,
  localNames: ReadonlySet<string>,
  mode: CleanMode = 'clean',
): boolean {
  if (mode === 'any') return true;
  if (mode === 'tt_only') {
    return Boolean(palace.tuanTrung || palace.trietLo);
  }
  if (mode === 'exc') {
    if (localNames.has('Kình Dương')) return false;
    return Boolean(palace.tuanTrung || palace.trietLo || localNames.has('Hóa Kỵ'));
  }
  if (palace.tuanTrung || palace.trietLo) return false;
  if (mode === 'no_tt') return true;
  return !localNames.has('Kình Dương') && !localNames.has('Hóa Kỵ');
}

const SIHUA_NAMES = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);

function formatDirectPlacement(
  palace: TopicPalaceInput,
  focusStars: readonly string[],
): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const focusSet = new Set(focusStars);
  const hostNamesUsed = new Set<string>();

  const matchedStars = focusStars.flatMap((name) => {
    if (SIHUA_NAMES.has(name)) {
      const host = residents.find((s) => s.sihuaTransform === name || s.name === name);
      if (!host) return [];
      hostNamesUsed.add(host.name);
      if (host.name === name) return [name];
      const br = formatBrightnessVi(host.brightness);
      return [`${name} (gắn với ${host.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    if (found) return [formatStarLabel(found)];
    if (
      palace.trangSinhLabel === name ||
      palace.thaiTueLabel === name ||
      palace.bacSyLabel === name
    ) {
      return [name];
    }
    return [];
  });

  const otherMajors = palace.majorStars
    .filter((s) => !focusSet.has(s.name) && !hostNamesUsed.has(s.name))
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

function describeMatchedPlacement(
  palace: TopicPalaceInput,
  rule: FivePalaceRuleSpec,
  localNames: ReadonlySet<string>,
  sheet: FivePalaceSheetInput,
): string {
  if (rule.kind === 'tuan_triet') {
    const ttText = [
      palace.tuanTrung ? 'Tuần Trung' : '',
      palace.trietLo ? 'Triệt Lộ' : '',
    ]
      .filter(Boolean)
      .join(' và ');
    const directMajors = palace.majorStars.map(formatStarLabel);
    const starContext = directMajors.length > 0
      ? `; chính tinh tọa thủ gồm ${directMajors.join(', ')}`
      : palace.borrowedMajorStars.length > 0
        ? `; cung Vô Chính Diệu với ${palace.borrowedMajorStars.map(formatStarLabel).join(', ')} là sao mượn xung chiếu từ cung đối chiếu (chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)`
        : '; cung Vô Chính Diệu';
    return `Cung ${palace.palaceName} tại chi ${palace.branchVi}: có ${ttText} án ngữ trực tiếp${starContext}.`;
  }
  if (rule.kind === 'vcd') {
    const borrowedText = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
    const marks = [
      palace.tuanTrung ? 'có Tuần Trung' : '',
      palace.trietLo ? 'có Triệt Lộ' : '',
    ].filter(Boolean);
    const markSuffix = marks.length > 0 ? `; hiện ${marks.join(' và ')} án ngữ` : '';
    return `Cung ${palace.palaceName} tại chi ${palace.branchVi} thuộc thế Vô Chính Diệu, không có chính tinh cư trực tiếp; sao mượn xung chiếu từ cung đối chiếu (chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp): ${borrowedText}${markSuffix}.`;
  }
  if (rule.kind === 'aux_tp') {
    const presentLocally = rule.stars.filter((s) => localNames.has(s));
    const presentLinked = rule.stars.filter((s) => !localNames.has(s));
    const linkedSummary = presentLinked.length > 0
      ? `hội chiếu từ tam hợp/đối cung: ${presentLinked.join(', ')}`
      : 'cùng tụ tại bản cung';
    const localSummary = presentLocally.length > 0
      ? `tại bản cung có ${presentLocally.join(', ')}; `
      : '';
    const linkedNames = [4, 8, 6]
      .map((off) => sheet.palacesByBranch.find((p) => p.branchIndex === (palace.branchIndex + off) % 12)?.palaceName)
      .filter(Boolean)
      .join(', ');
    return `Cung ${palace.palaceName} tại chi ${palace.branchVi}: ${localSummary}${linkedSummary}${linkedNames ? ` (tam phương: ${linkedNames})` : ''}.`;
  }
  if (rule.kind === 'aux_any') {
    const matched = rule.stars.filter((s) => localNames.has(s));
    return formatDirectPlacement(palace, matched.length > 0 ? matched : rule.stars);
  }
  if (rule.kind === 'aux_combo') {
    const matchedAny = (rule.anyOf ?? []).filter((s) => localNames.has(s));
    return formatDirectPlacement(palace, [...rule.stars, ...matchedAny]);
  }
  return formatDirectPlacement(palace, rule.stars);
}

function matchesRule(
  rule: FivePalaceRuleSpec,
  palace: TopicPalaceInput,
  localNames: ReadonlySet<string>,
  tpNames: ReadonlySet<string>,
): boolean {
  if (rule.branches && !rule.branches.includes(palace.branchVi)) return false;
  if (rule.forbid && rule.forbid.some((s) => localNames.has(s))) return false;
  if (
    rule.forbidCombos?.some(
      (c) =>
        (!c.branches || c.branches.includes(palace.branchVi)) &&
        c.stars.every((s) => localNames.has(s)),
    )
  ) {
    return false;
  }
  if (!passesCleanCheck(palace, localNames, rule.clean ?? 'clean')) return false;

  const hasDirectMajors = !palace.voChinhDieu && palace.majorStars.length > 0;
  const majorNames = hasDirectMajors ? new Set(palace.majorStars.map((s) => s.name)) : null;

  switch (rule.kind) {
    case 'solo':
      return Boolean(
        hasDirectMajors &&
          palace.majorStars.length === 1 &&
          palace.majorStars[0]?.name === rule.stars[0],
      );
    case 'pair':
    case 'pair_exc':
      return Boolean(
        hasDirectMajors &&
          palace.majorStars.length === 2 &&
          majorNames &&
          rule.stars.every((s) => majorNames.has(s)),
      );
    case 'major_no_am':
      return Boolean(
        hasDirectMajors &&
          majorNames &&
          majorNames.has(rule.stars[0]!) &&
          !majorNames.has('Thái Âm'),
      );
    case 'aux_all':
      return rule.stars.every((s) => localNames.has(s));
    case 'aux_any':
      return rule.stars.some((s) => localNames.has(s));
    case 'aux_combo':
      return (
        rule.stars.every((s) => localNames.has(s)) &&
        Boolean(rule.anyOf?.some((s) => localNames.has(s)))
      );
    case 'aux_tp':
      return rule.stars.every((s) => tpNames.has(s));
    case 'tuan_triet':
      return Boolean(palace.tuanTrung || palace.trietLo);
    case 'vcd':
      return Boolean(
        (palace.voChinhDieu || palace.majorStars.length === 0) &&
          palace.borrowedMajorStars.length > 0,
      );
  }
}

export function evaluateFivePalaceReading(
  palace: TopicPalaceInput,
  sheet: FivePalaceSheetInput,
): FivePalaceReadingResult {
  // STRICT SAFETY GUARD: Tật Ách (II.11) and non-5 palaces NEVER emit grounded rules here.
  if (palace.palaceName === 'Tật Ách') {
    return { supported: false, palace: null, notes: [], abstentionVi: null, vcdNoticeVi: null };
  }
  const canonicalPalace = normalizeFivePalaceName(palace.palaceName);
  if (!canonicalPalace) {
    return { supported: false, palace: null, notes: [], abstentionVi: null, vcdNoticeVi: null };
  }

  if (sheet.isInvariantMasked) {
    return {
      supported: true,
      palace: canonicalPalace,
      notes: [],
      abstentionVi: `Chưa xác định rõ giờ sinh nên tạm dừng đối chiếu nguồn Tân Biên riêng cho cung ${palace.palaceName} để tránh suy đoán lệch cung.`,
      vcdNoticeVi: null,
    };
  }

  if (sheet.silo !== 'nam-phai') {
    return {
      supported: true,
      palace: canonicalPalace,
      notes: [],
      abstentionVi: `Mục đối chiếu Tử Vi Đẩu Số Tân Biên cho cung ${palace.palaceName} chỉ áp dụng riêng trên hệ Nam Phái, không trộn sang hệ phái khác.`,
      vcdNoticeVi: null,
    };
  }

  const localNames = collectLocalStarNames(palace);
  const tpNames = collectTamPhuongStarNames(palace, sheet);
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;

  const matched: FivePalaceSourceReading[] = [];
  for (const rule of FIVE_PALACES_RULE_CATALOG) {
    if (rule.palace !== canonicalPalace) continue;
    if (!matchesRule(rule, palace, localNames, tpNames)) continue;
    const sectionNoPrefix = rule.section.replace(/^II\./, '');
    const excludeBlockers: ('Tuần' | 'Triệt' | 'Kình Dương' | 'Hóa Kỵ')[] =
      rule.clean === 'tt_only' || rule.clean === 'any'
        ? ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ']
        : rule.clean === 'exc'
          ? ['Tuần', 'Triệt', 'Hóa Kỵ']
          : rule.clean === 'no_tt'
            ? (rule.forbid?.includes('Kình Dương') ? ['Hóa Kỵ'] : ['Kình Dương', 'Hóa Kỵ'])
            : [];
    if (rule.stars.includes('Kình Dương') && !excludeBlockers.includes('Kình Dương')) {
      excludeBlockers.push('Kình Dương');
    }
    if (rule.stars.includes('Hóa Kỵ') && !excludeBlockers.includes('Hóa Kỵ')) {
      excludeBlockers.push('Hóa Kỵ');
    }
    const resolveBranchSlash = (raw: string): string =>
      raw.replace(
        /(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)(?:\/(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi))+/g,
        palace.branchVi,
      );
    const flipConditionVi = rule.kind === 'vcd'
      ? `Điều kiện làm đổi lời luận: ${rule.flipVi}; ngoài ra, nếu cung đã có chính tinh cư trực tiếp, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`
      : buildFlipCondition(
          rule.flipVi,
          excludeBlockers.length > 0 ? excludeBlockers : undefined,
        );
    const note: FivePalaceSourceReading = {
      id: rule.id,
      palace: canonicalPalace,
      section: rule.section,
      sourceLines: rule.sourceLines,
      term: resolveBranchSlash(rule.term),
      placementVi: describeMatchedPlacement(palace, rule, localNames, sheet),
      meaningVi: resolveBranchSlash(rule.meaningVi),
      practicalCueVi: resolveBranchSlash(rule.practicalCueVi),
      flipConditionVi,
      sourceVi: `Tử Vi Đẩu Số Tân Biên, phần II, mục ${sectionNoPrefix} (${rule.sourceLines}).`,
      ...(rule.ttKey ? { toanThuNoteVi: TOAN_THU_NOTES[rule.ttKey] } : {}),
    };
    matched.push(note);
  }

  const vcdNoticeVi = isVcd
    ? `Cung ${palace.palaceName} (${palace.branchVi}) là cung Vô Chính Diệu: không nâng sao mượn từ đối cung thành chính tinh cư trực tiếp.`
    : null;

  const abstentionVi = matched.length === 0
    ? `Tạm dừng quy tắc nguồn Tân Biên cho cung ${palace.palaceName}: ${describePalaceAbstentionReason(palace)}`
    : null;

  return {
    supported: true,
    palace: canonicalPalace,
    notes: matched,
    abstentionVi,
    vcdNoticeVi,
  };
}

export function fivePalacesSourceReadings(
  palace: TopicPalaceInput,
  sheet: FivePalaceSheetInput,
): FivePalaceSourceReading[] {
  return [...evaluateFivePalaceReading(palace, sheet).notes];
}

function hasUntoldResidentAuxStars(
  palace: TopicPalaceInput,
  baseSummary: string,
): boolean {
  const lower = baseSummary.toLowerCase();
  for (const star of palace.minorStars) {
    const name = star.name.trim();
    if (!CAT_PHU_TINH_105_SET.has(name) && !SAT_BIEN_DONG_105_SET.has(name)) continue;
    const mentioned =
      lower.includes(name.toLowerCase()) ||
      (name === 'Tả Phụ' && lower.includes('tả phù')) ||
      (name === 'Tả Phù' && lower.includes('tả phụ')) ||
      (name === 'Thiên Hỷ' && lower.includes('thiên hỉ')) ||
      (name === 'Thiên Hỉ' && lower.includes('thiên hỷ')) ||
      (name === 'Thiên Riêu' && lower.includes('thiên diêu')) ||
      (name === 'Thiên Diêu' && lower.includes('thiên riêu'));
    if (!mentioned) return true;
  }
  return false;
}

export function evaluateFivePalaceDetailV2(
  palace: TopicPalaceInput,
  sheet: FivePalaceSheetInput,
): PalaceReadingDetailV2 {
  const result = evaluateFivePalaceReading(palace, sheet);
  const notes: readonly PalaceReadingNoteV2[] = result.notes;

  let summaryVi: string;
  const sheetNominalAge = (sheet as { nominalAge?: number }).nominalAge;
  if (sheet.silo === 'nam-phai' && !sheet.isInvariantMasked && palace.palaceName !== 'Tật Ách') {
    if (notes.length === 0) {
      summaryVi = buildThayBoiPalaceSummaryVi(palace, sheet.palacesByBranch, {
        silo: 'nam-phai',
        nominalAge: sheetNominalAge,
      });
    } else {
      const baseSummary = notes.slice(0, 2).map((n) => n.meaningVi).join(' ');
      const hasMajorMentioned =
        palace.majorStars.length === 0 ||
        palace.majorStars.some((s) => baseSummary.toLowerCase().includes(s.name.trim().toLowerCase()));
      const majorLead = !hasMajorMentioned
        ? `Cung ${palace.palaceName} (${palace.branchVi}) có ${palace.majorStars.map((s) => s.name).join(', ')} tọa thủ.`
        : '';
      const combinedPrefix = majorLead ? `${majorLead} ${baseSummary}` : baseSummary;
      const auxSentence = hasUntoldResidentAuxStars(palace, combinedPrefix)
        ? buildPalaceAuxSynthesisSentence(palace, sheet.palacesByBranch, 'nam-phai', {
            nominalAge: sheetNominalAge,
          })
        : '';
      summaryVi = auxSentence ? `${combinedPrefix} ${auxSentence}` : combinedPrefix;
    }
    if (typeof sheetNominalAge === 'number' && Number.isFinite(sheetNominalAge) && sheetNominalAge < 23) {
      summaryVi = summaryVi.replace(/\bbạn đời\b/gi, 'người đồng hành');
    }
  } else {
    summaryVi =
      notes.length > 0
        ? notes.slice(0, 2).map((n) => n.meaningVi).join(' ')
        : result.abstentionVi ?? '';
  }

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    palaceName: palace.palaceName,
    isFivePalaceSource: result.supported,
    supported: result.supported,
    summaryVi,
    notes,
    abstentionVi: result.abstentionVi,
    vcdNoticeVi: result.vcdNoticeVi,
  };
}

export function evaluateAllFivePalacesDetailV2(
  sheet: FivePalaceSheetInput,
): Readonly<Record<number, PalaceReadingDetailV2>> {
  const out: Record<number, PalaceReadingDetailV2> = {};
  for (const palace of sheet.palacesByBranch) {
    if (!normalizeFivePalaceName(palace.palaceName)) continue;
    out[palace.branchIndex] = evaluateFivePalaceDetailV2(palace, sheet);
  }
  return out;
}
