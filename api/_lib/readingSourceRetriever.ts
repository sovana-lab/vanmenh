/**
 * Pluggable classical source retrieval layer (DATA-ONLY, non-promotable).
 *
 * - Default: RepoVerifiedSourceRetriever (curated in-repo verified classical summaries).
 * - Hard invariant: every excerpt is sanitized against prompt injection and tagged
 *   strictly with `kind: 'supporting_excerpt'` — NEVER promoted into matchedRules.
 */
import type {
  GroundedReadingTopic,
  SourceExcerpt,
  SupportingExcerptSystemId,
} from '../../shared/contracts/groundedReadingTypes.js';
import { WAVE3_CURATED_EXCERPTS } from './readingSourceExcerptsWave3.js';

export type RetrieverSystemId = SupportingExcerptSystemId;

export const RETRIEVER_SYSTEM_IDS: readonly RetrieverSystemId[] = [
  'tuvi-nam-phai',
  'tuvi-toan-thu',
  'tuvi-bac-phai',
  'tuvi-zhongzhou',
  'bazi-zbzq',
  'iching-maihua',
] as const;

const VALID_RETRIEVER_SYSTEMS: ReadonlySet<string> = new Set(RETRIEVER_SYSTEM_IDS);

export interface ReadingSourceQuery {
  readonly topic: GroundedReadingTopic;
  readonly sourceIds: readonly string[];
  readonly terms?: readonly string[];
  readonly hourKnown: boolean;
  readonly maxExcerpts?: number;
}

export interface ReadingSourceRetriever {
  readonly adapterName: string;
  retrieveSupportingExcerpts(query: ReadingSourceQuery): Promise<readonly SourceExcerpt[]>;
}

interface CuratedSourceRecord {
  readonly excerptId: string;
  readonly system: RetrieverSystemId;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topics: readonly GroundedReadingTopic[];
  readonly excerptVi: string;
  readonly threePillarSafe?: boolean;
}

const CURATED_VERIFIED_SOURCES: readonly CuratedSourceRecord[] = [
  // --- Tử Vi Đẩu Số Tân Biên (Phu Thê II.14.* & cross-refs II.3.*) ---
  {
    excerptId: 'EX-TB-II.14.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.1 (Tử Vi cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.1 phân biệt rõ từng cặp chính tinh của Tử Vi tại Phu Thê (như Tử Vi–Phá Quân ở Sửu/Mùi hay Tử Vi–Thiên Tướng ở Thìn/Tuất); khi cả hai đều giữ ý riêng thì dễ va chạm trong quyết định chung.',
  },
  {
    excerptId: 'EX-TB-II.14.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.2 (Liêm Trinh cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.2 xét cặp Liêm Trinh – Thất Sát đồng cung tại Sửu/Mùi: nhấn vào nhịp cam kết và khả năng dung hòa khác biệt trong sinh hoạt chung, tách riêng khỏi các vị trí khác.',
  },
  {
    excerptId: 'EX-TB-II.14.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.3 (Thiên Đồng cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.3 nêu Thiên Đồng đơn thủ tại Mão gắn với việc chậm nhịp lập gia đình thì dễ thuận hòa hơn; đổi sắc thái ở chi khác hoặc khi có chính tinh đồng cung.',
  },
  {
    excerptId: 'EX-TB-II.14.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.4 (Vũ Khúc cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.4 xét các cặp Vũ Khúc – Thiên Phủ (Tý/Ngọ) và Vũ Khúc – Tham Lang (Sửu/Mùi): phân tách khả năng vun vén vật chất khỏi độ hòa hợp sinh hoạt hằng ngày.',
  },
  {
    excerptId: 'EX-TB-II.14.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.5 (Thái Dương cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.5 đối chiếu cặp Thái Dương – Thái Âm tại Sửu/Mùi, gợi ý cần thời gian tìm hiểu kỹ tính cách và kỳ vọng trước khi quyết định gắn bó lâu dài.',
  },
  {
    excerptId: 'EX-TB-II.14.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.6 (Thiên Cơ cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.6 phân biệt Thiên Cơ – Thiên Lương (Thìn/Tuất, tiến triển tự nhiên từ quen biết sẵn) với Thiên Cơ – Cự Môn (Mão/Dậu, dễ phát sinh bất đồng nếu vội cam kết).',
  },
  {
    excerptId: 'EX-TB-II.14.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.7 (Thiên Phủ cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.7 ghi nhận cặp Tử Vi – Thiên Phủ đồng cung tại Dần/Thân có nền tảng tìm tiếng nói chung khi cùng xây dựng đời sống gia đình, miễn cung không gặp Tuần/Triệt/Kình/Kỵ.',
  },
  {
    excerptId: 'EX-TB-II.14.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.8 (Thái Âm cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.8 nêu Thái Âm đơn thủ ở các chi sáng Dậu/Tuất/Hợi thiên về sự hòa thuận lâu dài; không áp dụng cho các chi khác hoặc khi đồng cung chính tinh khác.',
  },
  {
    excerptId: 'EX-TB-II.14.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.10 (Cự Môn cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.10 xét Cự Môn đơn thủ tại Tý/Ngọ/Hợi (Vượng/Đắc): hai bên tương xứng nền tảng nhưng dễ bất hòa khi trao đổi quan điểm; tách riêng khỏi các nhánh bị chặn an toàn.',
  },
  {
    excerptId: 'EX-TB-II.14.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.11 (Thiên Tướng cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.11 tách rõ Thiên Tướng đơn thủ Đắc (Sửu/Mùi/Tỵ/Hợi), đơn thủ Hãm (Mão/Dậu — nhiều trở ngại, nên chậm nhịp), và các cặp đồng cung Liêm–Tướng (Tý/Ngọ), Vũ–Tướng (Dần/Thân).',
  },
  {
    excerptId: 'EX-TB-II.14.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.13 (Thất Sát cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.13 phân biệt Thất Sát đơn thủ Miếu (Dần/Thân, Tý/Ngọ), đơn thủ Hãm (Thìn/Tuất) và các cặp Vũ–Sát (Mão/Dậu), Tử–Sát (Tỵ/Hợi); trọng tâm là tính cương cường và nhịp cam kết.',
  },
  {
    excerptId: 'EX-TB-II.14.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.14 (Phá Quân cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.14 với Phá Quân đơn thủ tại Tý/Ngọ (Miếu) gợi ý giữ nhịp tìm hiểu chín muồi và chậm cam kết để giảm nguy cơ xa cách; không suy diễn tuổi kết hôn hay chia ly.',
  },
  {
    excerptId: 'EX-TB-II.14.16',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.16',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.16 (Văn Xương – Văn Khúc cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.16 chỉ xét khi đồng thời có cả Văn Xương và Văn Khúc cư trực tiếp tại Phu Thê, nhấn vào nét học thức và hòa khí khi sống chung.',
  },
  {
    excerptId: 'EX-TB-II.14.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.22 (Hóa Kỵ cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.22 lưu ý Hóa Kỵ cư trực tiếp tại Phu Thê dễ đi cùng bất đồng trong đời sống chung; cần đối chiếu thêm độ Đắc tại Thìn/Tuất/Sửu/Mùi ở mục 3.26 và Tuần/Triệt.',
  },
  {
    excerptId: 'EX-TB-II.14.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.23 (Lộc Tồn cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.23 ghi nhận Lộc Tồn cư trực tiếp tại Phu Thê nhắc cân nhắc nhịp thời điểm kết hôn khi xét sự hòa hợp, không ấn định độ tuổi cụ thể.',
  },
  {
    excerptId: 'EX-TB-II.14.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.24',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.24 (Thiên Mã cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.24 liên hệ Thiên Mã cư trực tiếp tại Phu Thê với yếu tố gặp gỡ ở môi trường xa hoặc di chuyển; không ấn định địa điểm hay thời điểm.',
  },
  {
    excerptId: 'EX-TB-II.14.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.25 (Thái Tuế cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.25 lưu ý Thái Tuế cư trực tiếp tại Phu Thê có thể đi cùng xích mích lời qua tiếng lại; sắc thái phụ thuộc mạnh vào chính tinh đồng cung.',
  },
  {
    excerptId: 'EX-TB-II.14.26',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.26',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.26 (Phục Binh cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.26 nhắc bối cảnh hai người quen biết, qua lại trước khi kết hôn khi Phục Binh cư trực tiếp tại Phu Thê.',
  },
  {
    excerptId: 'EX-TB-II.14.28',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.28',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.28 (Ân Quang – Thiên Quý cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.28 yêu cầu đồng thời Ân Quang và Thiên Quý cư trực tiếp tại Phu Thê, nhấn vào yếu tố tình nghĩa trong gắn kết.',
  },
  // --- Tử Vi Đẩu Số Tân Biên (Quan Lộc II.8.* & II.8.45 VCD) ---
  {
    excerptId: 'EX-TB-II.8.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.1 (Tử Vi cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.1 phân biệt Tử Vi đơn thủ tại Ngọ (Miếu — thuận dựng vị thế, uy tín) với Tý (Bình — trung hòa) và các cặp Tử–Phá, Tử–Sát, Tử–Tướng theo từng địa chi cụ thể.',
  },
  {
    excerptId: 'EX-TB-II.8.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.2 (Liêm Trinh cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.2 xét Liêm Trinh – Thất Sát đồng cung tại Sửu/Mùi (Đắc): nhịp thăng tiến nhanh thường đi cùng những lần đổi vai trò hoặc bước ngoặt công việc.',
  },
  {
    excerptId: 'EX-TB-II.8.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.3 (Thiên Đồng cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.3 nêu Thiên Đồng đơn thủ tại Tỵ/Hợi gắn với công việc mang tính di chuyển hoặc môi trường linh hoạt.',
  },
  {
    excerptId: 'EX-TB-II.8.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.4 (Vũ Khúc cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.4 xét Vũ Khúc đơn thủ Thìn/Tuất (Miếu) cùng các cặp Vũ–Phủ (Tý/Ngọ), Vũ–Tham (Sửu/Mùi): trọng tâm là kỷ luật thực thi, điều hành hoặc thương mại – tài chính.',
  },
  {
    excerptId: 'EX-TB-II.8.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.5 (Thái Dương cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.5 tách Thái Dương đơn thủ tại Thìn (Vượng — sớm bộc lộ đa diện nhưng dễ gặp cạnh tranh) khỏi Tuất/Hợi (Hãm — khởi đầu trở ngại nhưng bền uy tín chuyên môn về sau).',
  },
  {
    excerptId: 'EX-TB-II.8.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.6 (Thiên Cơ cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.6 phân biệt Thiên Cơ đơn thủ Tỵ/Ngọ/Mùi (kỹ thuật, vận hành hệ thống) với Hợi/Tý/Sửu (tiến chậm đầu chặng, hợp thương mại/kỹ thuật) và các cặp Cơ–Cự, Cơ–Lương.',
  },
  {
    excerptId: 'EX-TB-II.8.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.7 (Thiên Phủ cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.7 phân biệt Thiên Phủ đơn thủ Tỵ/Hợi (ổn định, bền vận hành), Sửu/Mùi/Mão/Dậu (nghiêng kinh doanh/thương mại) và cặp Tử Vi – Thiên Phủ (Dần/Thân).',
  },
  {
    excerptId: 'EX-TB-II.8.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.8 (Thái Âm cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.8 phân định rõ Thái Âm đơn thủ Dậu/Hợi (Miếu), Tuất (Miếu), Mão (Hãm) và Thìn/Tỵ (Hãm), nhấn vào độ sáng và sắc thái chuyên môn – văn chương.',
  },
  {
    excerptId: 'EX-TB-II.8.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.9 (Tham Lang cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.9 xét Tham Lang đơn thủ Thìn/Tuất (Vượng — môi trường thực chiến, thương mại) và Dần/Thân (Đắc — giao dịch thực tế dễ mở lối hơn đường hành chính).',
  },
  {
    excerptId: 'EX-TB-II.8.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.10 (Cự Môn cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.10 tách Cự Môn đơn thủ Tý/Ngọ (Vượng — trình bày, giảng dạy, chiến lược), Hợi (Đắc — sớm tạo dấu ấn nhưng cần giữ nhịp bền) và Thìn/Tuất (Hãm — dễ vướng thị phi).',
  },
  {
    excerptId: 'EX-TB-II.8.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.11 (Thiên Tướng cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.11 tách rõ Thiên Tướng đơn thủ Sửu/Mùi (Đắc — đảm nhiệm nhiều mặt), Tỵ/Hợi (Đắc — tay nghề kỹ thuật/mỹ thuật), Mão/Dậu (Hãm — khởi đầu khiêm tốn, lên xuống) và Liêm–Tướng, Vũ–Tướng.',
  },
  {
    excerptId: 'EX-TB-II.8.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.12 (Thiên Lương cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.12 xét Thiên Lương đơn thủ tại Sửu/Mùi gợi hướng đối chiếu về y dược, sư phạm hoặc thương mại thực tế.',
  },
  {
    excerptId: 'EX-TB-II.8.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.13 (Thất Sát cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.13 phân biệt Thất Sát đơn thủ Dần/Thân (Miếu — xử lý việc khó), Tý/Ngọ (Miếu — có trở ngại đi kèm), Thìn/Tuất (Hãm — áp lực cao, khó giữ bền) và cặp Vũ–Sát (Mão/Dậu).',
  },
  {
    excerptId: 'EX-TB-II.8.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.14 (Phá Quân cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.14 phân định Phá Quân đơn thủ Tý/Ngọ (Miếu), Thìn/Tuất (Đắc — quyết đoán, cần rõ thẩm quyền) và Dần/Thân (Hãm — hợp kỹ thuật/kinh doanh thực tế hơn chức vị hành chính).',
  },
  {
    excerptId: 'EX-TB-II.8.15',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.15',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.15 (Văn Xương – Văn Khúc cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.15 chỉ xét khi đồng thời có cả Văn Xương và Văn Khúc cư trực tiếp tại Quan Lộc, nhấn vào năng lực văn chương và học thuật.',
  },
  {
    excerptId: 'EX-TB-II.8.18',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.18',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.18 (Lộc Tồn cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.18 ghi nhận Lộc Tồn cư trực tiếp tại Quan Lộc đề cập năng lực tổ chức và quản lý trong đường nghề khi không bị Tuần/Triệt/Kình/Kỵ phá.',
  },
  {
    excerptId: 'EX-TB-II.8.19',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.19',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.19 (Hóa Kỵ cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.19 nêu Hóa Kỵ tại Quan Lộc thường gắn với phiền lòng/trắc trở, trừ ngoại lệ thuận khi đồng cung Thái Dương – Thái Âm tại Sửu/Mùi (đối chiếu mục 3.26).',
  },
  {
    excerptId: 'EX-TB-II.8.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.22 (Thiên Mã cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.22 liên hệ Thiên Mã cư trực tiếp tại Quan Lộc với tính di chuyển hoặc mở rộng địa bàn công việc.',
  },
  {
    excerptId: 'EX-TB-II.8.39',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.39',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.39 (Bạch Hổ – Tấu Thư cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.39 yêu cầu đồng thời Bạch Hổ và Tấu Thư cư trực tiếp tại Quan Lộc, nhấn vào năng lực văn chương và ngoại ngữ.',
  },
  {
    excerptId: 'EX-TB-II.8.45',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.45',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.45 (Quan Lộc Vô Chính Diệu)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.45 tách các ngoại lệ tất định của Quan Lộc Vô Chính Diệu (Nhật–Nguyệt sáng xung/hợp chiếu và/hoặc Tuần/Triệt án ngữ) khỏi diện VCD thường; sao mượn đối cung không tính như sao cư trực tiếp.',
  },
  // --- Cross-reference brightness & Hóa Kỵ sections (shared) ---
  {
    excerptId: 'EX-TB-II.3.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.1 (Tính chất và độ sáng Tử Vi)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.1 phân biệt độ sáng Tử Vi (Miếu tại Ngọ, Bình tại Tý), làm căn cứ tách biệt sắc thái luận khi Tử Vi đơn thủ.',
  },
  {
    excerptId: 'EX-TB-II.3.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.4 (Tính chất và độ sáng Vũ Khúc)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.4 xếp Vũ Khúc Miếu tại Thìn/Tuất và đối chiếu theo từng cung chức cụ thể.',
  },
  {
    excerptId: 'EX-TB-II.3.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.5 (Tính chất và độ sáng Thái Dương)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.5 phân định Thái Dương sáng ở Thìn/Tỵ/Ngọ và Hãm ở Tuất/Hợi/Tý, đồng thời làm chuẩn kiểm tra Nhật–Nguyệt sáng chiếu tại mục 8.45.',
  },
  {
    excerptId: 'EX-TB-II.3.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.6 (Tính chất và độ sáng Thiên Cơ)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.6 phân biệt Thiên Cơ ở nhóm Tỵ/Ngọ/Mùi (Vượng/Đắc) với nhóm Hợi/Tý/Sửu khi xét đơn thủ.',
  },
  {
    excerptId: 'EX-TB-II.3.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.7 (Tính chất và độ sáng Thiên Phủ)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.7 đối chiếu độ sáng Thiên Phủ tại Tỵ/Hợi (Đắc) và Sửu/Mùi/Mão/Dậu (Đắc/Bình).',
  },
  {
    excerptId: 'EX-TB-II.3.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.8 (Tính chất và độ sáng Thái Âm)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.8 phân định Thái Âm sáng (Dậu/Tuất/Hợi) với Hãm (Mão/Thìn/Tỵ), đồng thời làm chuẩn kiểm tra Nhật–Nguyệt sáng chiếu tại mục 8.45.',
  },
  {
    excerptId: 'EX-TB-II.3.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.9 (Tính chất và độ sáng Tham Lang)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 3.9 đối chiếu Tham Lang Vượng tại Thìn/Tuất và Đắc tại Dần/Thân.',
  },
  {
    excerptId: 'EX-TB-II.3.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.10 (Tính chất và độ sáng Cự Môn)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.10 xếp Cự Môn Vượng tại Tý/Ngọ, Đắc tại Hợi và Hãm tại Thìn/Tuất.',
  },
  {
    excerptId: 'EX-TB-II.3.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.11 (Tính chất và độ sáng Thiên Tướng)',
    topics: ['phu-the', 'nghe-nghiep', 'ban-than', 'tai-dien', 'theo-nam'],
    excerptVi:
      'Mục 3.11 xếp độ sáng Thiên Tướng theo địa chi: Đắc tại Sửu/Mùi/Tỵ/Hợi, Hãm tại Mão/Dậu; độ sáng phải luôn đối chiếu đồng thời với cung chức và sao đồng cung.',
  },
  {
    excerptId: 'EX-TB-II.3.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.13 (Tính chất và độ sáng Thất Sát)',
    topics: ['phu-the', 'nghe-nghiep', 'ban-than', 'tai-dien', 'theo-nam'],
    excerptVi:
      'Mục 3.13 phân định Thất Sát Miếu tại Dần/Thân/Tý/Ngọ, Đắc tại Sửu/Mùi (khi đồng cung Liêm Trinh), Hãm tại Thìn/Tuất; không gộp chung một câu luận cho mọi vị trí.',
  },
  {
    excerptId: 'EX-TB-II.3.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.14 (Tính chất và độ sáng Phá Quân)',
    topics: ['phu-the', 'nghe-nghiep'],
    excerptVi:
      'Mục 3.14 xếp Phá Quân Miếu tại Tý/Ngọ, Đắc tại Thìn/Tuất và Hãm tại Dần/Thân.',
  },
  {
    excerptId: 'EX-TB-II.3.26',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.3.26',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 3.26 (Hóa Kỵ Đắc địa và ngoại lệ)',
    topics: ['phu-the', 'nghe-nghiep', 'ban-than', 'tai-dien'],
    excerptVi:
      'Mục 3.26 ghi nhận Hóa Kỵ Đắc địa tại tứ mộ Thìn/Tuất/Sửu/Mùi (giảm bớt phần trở ngại) và các ngoại lệ khi hội Thái Dương–Thái Âm tại Sửu/Mùi hoặc Liêm Trinh–Tham Lang tại Tỵ/Hợi.',
  },
  // --- Tử Vi Đẩu Số Tân Biên (Bản thân: Mệnh/Thân II.4.* & Phúc Đức II.6.*) ---
  {
    excerptId: 'EX-TB-II.4.1.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.1.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.1.1 (Quan hệ cung Mệnh và cung Thân)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.1.1 phân định cung Mệnh là gốc xuyên suốt; từ 30 tuổi trở đi xét thêm cung Thân nhưng luôn giữ gốc cung Mệnh, không tách rời hai cung.',
  },
  {
    excerptId: 'EX-TB-II.4.2.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.3 (Thiên Đồng cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.3 mô tả Thiên Đồng đơn thủ sáng tại Mệnh có nét khoan hòa đi kèm xu hướng cân nhắc và thay đổi ý kiến trước khi chốt quyết định.',
  },
  {
    excerptId: 'EX-TB-II.4.2.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.6 (Thiên Cơ cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.6 ghi nhận Thiên Cơ đơn thủ sáng tại Mệnh nổi bật về khả năng linh hoạt ứng phó khi hoàn cảnh thay đổi.',
  },
  {
    excerptId: 'EX-TB-II.4.2.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.11 (Thiên Tướng cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.11 phân biệt Thiên Tướng sáng tại Mệnh (đôn hậu, chừng mực, rõ ràng) với vị trí Hãm tại Mão/Dậu; bị chặn hoặc đổi hướng nếu có Thiên Hình đồng cung.',
  },
  {
    excerptId: 'EX-TB-II.4.2.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.13 (Thất Sát cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.13 phân biệt Thất Sát sáng tại Mệnh (Triều Đẩu Dần/Thân, Ngưỡng Đẩu Tý/Ngọ) với vị trí Hãm tại Mão/Dậu/Thìn/Tuất và nhánh giảm bất lợi riêng cho tuổi can Ất/Tân tại Mão/Dậu; chặn khi gặp Thiên Hình.',
  },
  {
    excerptId: 'EX-TB-II.6.1.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.1 (Tử Vi đồng cung tại Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.1 phân biệt ba tổ hợp Tử Vi cư Phúc Đức: Tử–Phủ (Dần/Thân, an tâm), Tử–Sát (Tỵ/Hợi, tự lập xa quê) và Tử–Phá (Sửu/Mùi, tự lo nhiều việc).',
  },
  {
    excerptId: 'EX-TB-II.6.1.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.2 (Liêm Trinh – Thất Sát cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.2 xét cặp Liêm Trinh – Thất Sát tại Phúc Đức Sửu/Mùi, lưu ý xu hướng cần tự tạo chỗ dựa khi lập nghiệp xa quê.',
  },
  {
    excerptId: 'EX-TB-II.6.1.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.4 (Vũ Khúc – Thiên Phủ cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.4 ghi nhận cặp Vũ Khúc – Thiên Phủ tại Phúc Đức Tý/Ngọ gắn với cảm giác an tâm từ nền tảng họ hàng.',
  },
  {
    excerptId: 'EX-TB-II.6.1.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.5 (Thái Dương – Thái Âm cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.5 xét cặp Thái Dương – Thái Âm tại Phúc Đức Sửu/Mùi khi không có Hóa Kỵ; nếu thêm Hóa Kỵ đồng cung thì chuyển sang ngoại lệ mục 6.1.43.',
  },
  {
    excerptId: 'EX-TB-II.6.1.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.6 (Thiên Cơ đồng cung tại Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.6 phân biệt Thiên Cơ – Thiên Lương (Thìn/Tuất, nền tảng họ hàng giúp an tâm) với Thiên Cơ – Cự Môn (Mão/Dậu, những năm đầu tự lập còn nhiều khó khăn).',
  },
  {
    excerptId: 'EX-TB-II.6.1.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.9 (Vũ Khúc – Tham Lang cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.9 ghi nhận cặp Vũ Khúc – Tham Lang tại Phúc Đức Sửu/Mùi có cảm giác an tâm rõ hơn khi cuộc sống dần ổn định về sau.',
  },
  {
    excerptId: 'EX-TB-II.6.1.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.11 (Thiên Tướng cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.11 tách rõ Thiên Tướng đơn thủ Đắc (Tỵ/Hợi/Sửu/Mùi), Hãm (Mão/Dậu) và các cặp đồng cung Tử–Tướng, Liêm–Tướng, Vũ–Tướng tại Phúc Đức.',
  },
  {
    excerptId: 'EX-TB-II.6.1.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.13 (Thất Sát cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.13 phân biệt Thất Sát Miếu (Dần/Thân, Tý/Ngọ — xu hướng tự lập xa quê), Hãm (Thìn/Tuất — nhiều áp lực lo toan) và cặp Vũ–Sát (Mão/Dậu) tại Phúc Đức.',
  },
  {
    excerptId: 'EX-TB-II.6.1.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.25 (Hóa Kỵ cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.25 lưu ý Hóa Kỵ cư trực tiếp tại Phúc Đức dễ đi cùng tâm lý bận lòng hoặc bất hòa họ hàng; đối chiếu độ Đắc tứ mộ mục 3.26 và tách riêng ngoại lệ mục 6.1.43.',
  },
  {
    excerptId: 'EX-TB-II.6.1.43',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.43',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.43 (Thái Dương – Thái Âm – Hóa Kỵ cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.43 ghi nhận ngoại lệ thuận chỉ áp dụng khi Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Phúc Đức Sửu/Mùi.',
  },
  // --- Tử Vi Đẩu Số Tân Biên (Tài–Điền: Điền Trạch II.7.* & Tài Bạch II.12.*; II.7.31 Đẩu Quân Điền Trạch stays BLOCKED!) ---
  {
    excerptId: 'EX-TB-II.7.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.1 (Tử Vi đồng cung tại Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.1 phân biệt cặp Tử–Phá (Sửu/Mùi, nơi ở tự gây dựng khác nền gia đình) với Tử–Sát (Tỵ/Hợi, tài sản gia đình để lại chưa dễ giữ lâu) tại Điền Trạch.',
  },
  {
    excerptId: 'EX-TB-II.7.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.2 (Liêm Trinh đồng cung tại Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.2 xét cặp Liêm–Tướng (Tý/Ngọ, giai đoạn đầu còn mỏng về sau tích lũy dần) và Liêm–Sát (Sửu/Mùi, trải qua nhiều thay đổi trước khi ổn định) tại Điền Trạch.',
  },
  {
    excerptId: 'EX-TB-II.7.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.4 (Vũ Khúc đồng cung tại Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.4 xét các cặp Vũ–Phủ (Tý/Ngọ), Vũ–Tướng (Dần/Thân) và Vũ–Tham (Sửu/Mùi) tại Điền Trạch, tách biệt với mục 7.10.',
  },
  {
    excerptId: 'EX-TB-II.7.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.5 (Thái Dương – Thái Âm cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.5 nêu cặp Thái Dương – Thái Âm tại Điền Trạch Sửu/Mùi liên hệ nơi ở với cả phần để lại và phần tự gây dựng.',
  },
  {
    excerptId: 'EX-TB-II.7.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.6 (Thiên Cơ – Thiên Lương cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.6 nhấn vào xu hướng tự gây dựng chỗ ở lâu dài khi Thiên Cơ – Thiên Lương đồng cung Điền Trạch Thìn/Tuất.',
  },
  {
    excerptId: 'EX-TB-II.7.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.7 (Tử Vi – Thiên Phủ cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.7 ghi nhận cặp Tử Vi – Thiên Phủ tại Điền Trạch Dần/Thân thuận cho việc từng bước mở rộng nơi ở do mình gây dựng.',
  },
  {
    excerptId: 'EX-TB-II.7.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.10 (Thiên Tướng cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.10 tách rõ Thiên Tướng đơn thủ Đắc (Sửu/Mùi/Tỵ/Hợi, chỗ ở ổn định), Hãm (Mão/Dậu, thiên về tự dựng) và cặp Tử–Tướng (Thìn/Tuất) tại Điền Trạch.',
  },
  {
    excerptId: 'EX-TB-II.7.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.13 (Thất Sát cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.13 phân biệt Thất Sát Miếu (Dần/Thân, Tý/Ngọ), Hãm (Thìn/Tuất — nhiều biến động) và cặp Vũ–Sát (Mão/Dậu) tại Điền Trạch.',
  },
  {
    excerptId: 'EX-TB-II.7.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.22 (Lộc Tồn cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.22 ghi nhận Lộc Tồn cư trực tiếp tại Điền Trạch sạch sao thiên về phần nhà đất tự gây dựng nhiều hơn phần thừa kế.',
  },
  {
    excerptId: 'EX-TB-II.7.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.25 (Hóa Kỵ cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.25 xếp Hóa Kỵ cư trực tiếp tại Điền Trạch (khi không gặp Tuần/Triệt/Kình Dương) theo chiều giữ nhà đất bền vững, ngược sắc thái với Hóa Kỵ tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.7.33',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.33',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.33 (Tuần Trung và Triệt Lộ cùng án Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.33 chỉ áp dụng khi đồng thời có cả Tuần Trung và Triệt Lộ tại Điền Trạch, nhấn vào phần chỗ ở tự gây dựng.',
  },
  {
    excerptId: 'EX-TB-II.12.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.1 (Tử Vi đồng cung tại Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.1 phân biệt các cặp Tử–Phủ (quản lý nguồn lực), Tử–Phá (khó đầu dễ sau) và Tử–Sát (thu nhanh chưa chắc giữ bền) tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.2 (Liêm Trinh – Thất Sát cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.2 lưu ý cặp Liêm Trinh – Thất Sát tại Tài Bạch Sửu/Mùi có cơ hội kiếm tiền lúc biến động đi cùng rủi ro cần kiểm soát.',
  },
  {
    excerptId: 'EX-TB-II.12.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.4 (Vũ Khúc đồng cung tại Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.4 xét cặp Vũ–Phủ (Tý/Ngọ, chú trọng khả năng giữ tiền) và Vũ–Tham (Sửu/Mùi, tích lũy rõ hơn sau giai đoạn đầu) tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.6 (Thiên Cơ đồng cung tại Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.6 phân biệt Thiên Cơ – Cự Môn (nguồn thu trong môi trường cạnh tranh) với Thiên Cơ – Thiên Lương (tạo nguồn thu thuận khi đủ điều kiện) tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.11 (Thiên Tướng cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.11 phân biệt Thiên Tướng đơn thủ Đắc (nền tích lũy vững), Hãm (thu nhập thiên về kỹ thuật/công nghệ) và các cặp Tử–Tướng, Liêm–Tướng, Vũ–Tướng tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.13 (Thất Sát cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.13 tách riêng Thất Sát Miếu Dần/Thân (trước ít sau tăng), Miếu Tý/Ngọ (tụ tán thất thường), Hãm Thìn/Tuất (áp lực dòng tiền) và Vũ–Sát Mão/Dậu tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.23 (Hóa Kỵ cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.23 lưu ý Hóa Kỵ cư trực tiếp tại Tài Bạch dễ đi cùng hao tán nếu quản lý lỏng tay; tách riêng khỏi ngoại lệ mục 3.26 và ngược chiều với mục 7.25 tại Điền Trạch.',
  },
  {
    excerptId: 'EX-TB-II.12.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.24',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.24 (Thiên Mã cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.24 liên hệ Thiên Mã cư trực tiếp tại Tài Bạch sạch sao với việc tạo thu nhập gắn với yếu tố phương xa hoặc di chuyển.',
  },
  {
    excerptId: 'EX-TB-II.12.29',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.29',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.29 (Đẩu Quân cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.29 ghi nhận Đẩu Quân cư trực tiếp tại Tài Bạch sạch sao nghiêng về kỷ luật giữ của vững bền; không suy sang Điền Trạch mục 7.31.',
  },
  {
    excerptId: 'EX-TB-II.12.50',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.50',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.50 (Hóa Kỵ hội Thái Tuế – Đà La cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.50 lưu ý Hóa Kỵ đồng cung Thái Tuế và Đà La tại Tài Bạch cần đặc biệt minh bạch chứng từ để giảm nguy cơ tranh chấp tiền bạc.',
  },
  // --- Tử Vi Đẩu Số Tân Biên (Theo năm Phần III; III.3.2.16–18 STRICTLY ABSENT!) ---
  {
    excerptId: 'EX-TB-III.1.1-1.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.1.1-1.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 1.1–1.2 (Phạm vi xét Đại hạn và Tiểu hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 1.1–1.2 đặt Đại hạn làm nền dài hạn 10 năm và Tiểu hạn làm trọng tâm từng năm trong phạm vi cung nhập hạn.',
  },
  {
    excerptId: 'EX-TB-III.2.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.2.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 2.1 (Nguyên tắc xét sao nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 2.1 yêu cầu đối chiếu sao nhập hạn với độ sáng, sát tinh đồng cung và phạm vi cung chức trước khi kết luận.',
  },
  {
    excerptId: 'EX-TB-III.3.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.1 (Nhịp Bắc Đẩu – Nam Đẩu và Tuần/Triệt)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.1 phân biệt nhịp tác động nửa đầu/nửa sau giai đoạn hạn theo Bắc Đẩu – Nam Đẩu và lưu ý Tuần/Triệt làm đổi nhịp xét hạn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.11 (Thiên Tướng nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.11 xét Thiên Tướng (Nam Đẩu tinh) khi nhập hạn sạch sát tinh, Tuần/Triệt và không gặp bộ Khôi–Hình: sáng thì thuận nhịp mưu sự, Hãm sạch sát tinh thì không đáng lo ngại.',
  },
  {
    excerptId: 'EX-TB-III.3.2.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.13 (Thất Sát nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.13 chỉ mở quy tắc thuận khi Thất Sát (Nam Đẩu tinh) ở vị trí sáng sạch sát tinh, Song Hao, Thiên Hình và Tuần/Triệt; vị trí Hãm bị chặn không diễn giải.',
  },
  // --- Slice 5B Expanded Curated Tân Biên Excerpts (100-Rule Parity; III.3.2.16–18, II.11, II.7.31 STRICTLY ABSENT!) ---
  {
    excerptId: 'EX-TB-II.4.2.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.1 (Tử Vi cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.1 phân biệt Tử Vi sáng (Miếu/Vượng/Đắc — chủ kiến, bao quát, chiến lược) và Bình hòa (Tý/Hợi — ôn hòa, ưa ổn định); chặn khi gặp Không–Kiếp.',
  },
  {
    excerptId: 'EX-TB-II.4.2.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.2 (Liêm Trinh cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.2 xét Liêm Trinh sáng (Miếu/Vượng/Đắc) tại Mệnh: thẳng thắn, kỷ luật, dám xông xáo nhưng dễ nóng nảy; chặn khi gặp Thiên Hình.',
  },
  {
    excerptId: 'EX-TB-II.4.2.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.4 (Vũ Khúc cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.4 mô tả Vũ Khúc sáng tại Mệnh: quyết đoán, cương nghị, có tổ chức và thiên hướng thực tế về tài chính – kinh doanh.',
  },
  {
    excerptId: 'EX-TB-II.4.2.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.5 (Thái Dương cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.5 tách Thái Dương sáng (cởi mở, trách nhiệm) với Hãm địa tại Thân–Tý (phải tự xoay xở nhiều ban đầu; riêng gặp Tuần/Triệt có cơ chế phản sáng).',
  },
  {
    excerptId: 'EX-TB-II.4.2.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.7 (Thiên Phủ cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.7 nêu Thiên Phủ không có Hãm địa, khí chất ôn hòa, điềm đạm, quản trị vững vàng nhưng rất kỵ Tuần, Triệt và Tam Không.',
  },
  {
    excerptId: 'EX-TB-II.4.2.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.8 (Thái Âm cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.8 mô tả Thái Âm sáng tại Mệnh: khoan hòa, tinh tế, chỉn chu và có thiên hướng văn chương – thẩm mỹ.',
  },
  {
    excerptId: 'EX-TB-II.4.2.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.9 (Tham Lang cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.9 xét Tham Lang sáng tại Mệnh: năng động, giao tiếp tốt và tham vọng lớn nhưng cần kỷ luật duy trì để tránh bỏ dở.',
  },
  {
    excerptId: 'EX-TB-II.4.2.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.10 (Cự Môn cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.10 ghi nhận Cự Môn sáng có khả năng xét đoán sắc sảo và lập luận mạch lạc; riêng Tý/Ngọ (Thạch trung ẩn ngọc) xét thêm Tuần/Triệt hoặc Hóa Lộc.',
  },
  {
    excerptId: 'EX-TB-II.4.2.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.12 (Thiên Lương cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.12 mô tả Thiên Lương sáng tại Mệnh: điềm đạm, khoan hòa, trọng chữ tín và có khuynh hướng che chở người xung quanh.',
  },
  {
    excerptId: 'EX-TB-II.4.2.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.14 (Phá Quân cung Mệnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.14 xét Phá Quân sáng tại Mệnh: quyết liệt, ưa khai phá và đổi mới nhưng nhịp đời nhiều biến động mạnh.',
  },
  {
    excerptId: 'EX-TB-II.6.1.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.3 (Thiên Đồng cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.3 phân biệt Đồng–Lương (Dần/Thân thanh thản), Đồng–Âm Tý (Vượng thuận nền tinh thần) và Đồng–Âm Ngọ (Hãm tự lập xa gia đình).',
  },
  {
    excerptId: 'EX-TB-II.6.1.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.7 (Thiên Phủ cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.7 tách Thiên Phủ đơn thủ Tỵ/Hợi (yên ổn) với Sửu/Mùi/Mão/Dậu (họ hàng phân tán, hợp tự lập) khi sạch Tam Không.',
  },
  {
    excerptId: 'EX-TB-II.6.1.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.8 (Thái Âm cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.8 ghi nhận Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi tạo nền tinh thần êm ấm và ít xáo trộn.',
  },
  {
    excerptId: 'EX-TB-II.6.1.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.12 (Thiên Lương cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.12 phân biệt Thiên Lương đơn thủ sáng Tý/Ngọ (thanh nhàn, điểm tựa gia tộc) và Sửu/Mùi (bình ổn điều độ) tại Phúc Đức.',
  },
  {
    excerptId: 'EX-TB-II.6.1.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.22 (Hóa Lộc cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.22 nêu Hóa Lộc cư trực tiếp cung Phúc Đức sạch sao là tín hiệu thuận về tâm thế yên tâm trong sinh kế.',
  },
  {
    excerptId: 'EX-TB-II.7.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.3 (Thiên Đồng cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.3 tách 4 nhánh Thiên Đồng đơn thủ Điền Trạch: Mão (tự dựng thuận), Dậu (thất thường rồi ổn), Tỵ/Hợi (hay đổi chỗ ở), Thìn/Tuất (cần minh bạch giấy tờ).',
  },
  {
    excerptId: 'EX-TB-II.7.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.8 (Thái Âm cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.8 phân cực Thái Âm đơn thủ Điền Trạch: Dậu/Tuất/Hợi (Miếu — thuận tích lũy nhà ở) khác với Mão/Thìn/Tỵ (Hãm — an cư chậm, cần kiên trì).',
  },
  {
    excerptId: 'EX-TB-II.7.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.11 (Thiên Lương cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.11 phân 3 nhánh Thiên Lương đơn thủ Điền Trạch: Tý/Ngọ (nền vững), Sửu/Mùi (bình ổn vừa đủ), Tỵ/Hợi (Hãm — hay thay đổi chỗ ở).',
  },
  {
    excerptId: 'EX-TB-II.7.26',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.26',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.26 (Thiên Mã cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.26 liên hệ Thiên Mã cư trực tiếp tại Điền Trạch (Tứ Sinh) sạch sao với xu hướng tạo lập chỗ ở xa quê quán ban đầu.',
  },
  {
    excerptId: 'EX-TB-II.7.29',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.29',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.29 (Cô Thần / Quả Tú cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.29 ghi nhận Cô Thần hoặc Quả Tú cư trực tiếp tại Điền Trạch sạch sao nghiêng về khuynh hướng giữ nền chỗ ở bền vững.',
  },
  {
    excerptId: 'EX-TB-II.12.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.3 (Thiên Đồng cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.3 phân tách Mão / Đồng–Âm Tý / Đồng–Lương Dần–Thân (tự lập bền dần) với Dậu / Thìn–Tuất (tụ tán, áp lực dự phòng) và Tỵ/Hợi tại Tài Bạch.',
  },
  {
    excerptId: 'EX-TB-II.12.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.5 (Thái Dương cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.5 phân biệt Thái Dương sáng Dần–Ngọ, Hãm Thân–Tý (có phản sáng khi gặp Tuần/Triệt) và cặp Nhật–Nguyệt Sửu/Mùi với cơ chế đảo chiều cùng Hóa Kỵ/Tuần/Triệt.',
  },
  {
    excerptId: 'EX-TB-II.12.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.7 (Thiên Phủ cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.7 xem Thiên Phủ đơn thủ Tài Bạch sạch Tam Không là điểm tựa giữ của và quản trị tài chính chặt chẽ, nổi bật tại Tỵ/Hợi.',
  },
  {
    excerptId: 'EX-TB-II.12.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.8 (Thái Âm cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.8 phân cực Thái Âm đơn thủ Tài Bạch: Miếu địa Dậu/Tuất/Hợi thuận tích lũy dài lâu, Hãm địa Mão/Thìn/Tỵ giai đoạn đầu vất vả hơn.',
  },
  {
    excerptId: 'EX-TB-II.12.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.12 (Thiên Lương cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.12 phân 3 nhánh Thiên Lương đơn thủ Tài Bạch: Tý/Ngọ (vững), Sửu/Mùi (trung bình ổn), Tỵ/Hợi Hãm (dễ đi xa kiếm tiền và khó giữ nếu chi thoáng).',
  },
  {
    excerptId: 'EX-TB-II.12.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.14 (Phá Quân cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.14 tách Phá Quân đơn thủ Tý/Ngọ (quyết liệt thu hồi mạnh), Thìn/Tuất (lên xuống xoay vòng) và Dần/Thân Hãm (thu chi dễ mất cân đối).',
  },
  {
    excerptId: 'EX-TB-II.12.39',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.39',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.39 (Lộc – Mã đồng cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.39 ghi nhận Lộc Tồn hoặc Hóa Lộc đồng cung Thiên Mã tại Tứ Sinh (sạch Song Hao, Không–Kiếp) là tín hiệu thuận thương mại, giao dịch.',
  },
  {
    excerptId: 'EX-TB-II.8.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.23 (Tham Lang – Xương/Khúc cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.23 ghi nhận Tham Lang đồng cung Văn Xương hoặc Văn Khúc tại Hợi/Tý ở Quan Lộc giúp phát huy năng lực diễn đạt, tạo uy tín nghề nghiệp.',
  },
  {
    excerptId: 'EX-TB-II.8.32',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.32',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.32 (Kình Dương – Lực Sĩ cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.32 lưu ý Kình Dương đồng cung Lực Sĩ tại Quan Lộc thường khiến công sức chậm được ghi nhận tương xứng nếu thiếu tiêu chí minh bạch.',
  },
  {
    excerptId: 'EX-TB-II.14.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.12 (Thái Dương – Thiên Lương cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.12 phân cực cặp Thái Dương – Thiên Lương tại Phu Thê: Mão (đều Vượng — thuận hòa lâu dài) khác với Dậu (đều Hãm — chậm nhịp tìm hiểu).',
  },
  {
    excerptId: 'EX-TB-II.14.36',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.36',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.36 (Cự Môn – Hỏa – Linh cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.36 ghi nhận Cự Môn tại Phu Thê hội đủ Hỏa Tinh và Linh Tinh trong tam phương tứ chính thường nhiều dịp gặp gỡ nhưng chậm tìm người đồng điệu.',
  },
  {
    excerptId: 'EX-TB-II.14.48',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.14.48',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 14.48 (Hóa Lộc – Thiên Mã – Thanh Long cung Phu Thê)',
    topics: ['phu-the'],
    excerptVi:
      'Mục 14.48 ghi nhận bộ Hóa Lộc, Thiên Mã và Thanh Long đồng cung Tứ Sinh tại Phu Thê là tín hiệu thuận cho duyên gặp gỡ phương xa và hòa thuận.',
  },
  {
    excerptId: 'EX-TB-III.3.2.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.1 (Tử Vi nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.1 phân biệt Tử Vi nhập hạn hội Khôi–Việt (thuận uy tín, thương lượng) và nhóm Tỵ/Hợi/Mão/Dậu (tiết chế, nhịp bình thường) khi sạch sát tinh.',
  },
  {
    excerptId: 'EX-TB-III.3.2.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.3 (Thiên Đồng nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.3 phân biệt Thiên Đồng sáng (dịch chuyển hanh thông) và Thiên Đồng Hãm (trước thuận sau dễ vướng mắc) trong phạm vi cung nhập hạn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.4 (Vũ Khúc nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.4 chỉ mở nhánh Vũ Khúc sáng (Bắc Đẩu tinh, rõ nửa đầu giai đoạn) sạch sát tinh cho tiến độ tài chính và công việc; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.5 (Thái Dương nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.5 chỉ mở nhánh Thái Dương sáng (Nam Đẩu tinh) sạch sát tinh, Long Trì, Thanh Long, Thiên Riêu; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.6 (Thiên Cơ nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.6 chỉ mở nhánh Thiên Cơ sáng sạch sát tinh và các sao xung phá (Thương/Sứ/Tang/Khốc/Hư/Quả Tú); nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.7 (Thiên Phủ nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.7 xét Thiên Phủ nhập hạn khi tuyệt đối sạch Tam Không (Tuần/Triệt/Địa Không/Thiên Không) và sát tinh: thuận củng cố nguồn lực.',
  },
  {
    excerptId: 'EX-TB-III.3.2.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.8 (Thái Âm nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.8 chỉ mở nhánh Thái Âm sáng (Bắc Đẩu tinh) sạch sát tinh, Long Trì, Thiên Hình cho tích lũy và gia đạo; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.9 (Tham Lang nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.9 chỉ mở nhánh Tham Lang sáng (đặc biệt Tứ Mộ) sạch sát tinh, Thiên Riêu, Bạch Hổ; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.10 (Cự Môn nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.10 chỉ mở nhánh Cự Môn sáng sạch sát tinh, Tang Môn cho lập luận và mưu sự; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.12',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.12 (Thiên Lương nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.12 chỉ mở nhánh Thiên Lương sáng sạch sát tinh với tính chất che chở, hỗ trợ tháo gỡ khó khăn; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.14 (Phá Quân nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.14 chỉ mở nhánh Phá Quân sáng sạch sát tinh, Hình/Tuế/Quả/Phục/Riêu cho sự đổi mới công việc; nhánh Hãm bị chặn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.20',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.20',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.20 (Lộc Tồn nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.20 xét Lộc Tồn cư trực tiếp cung nhập hạn sạch Không–Kiếp, Thái Tuế và Tuần/Triệt: thuận tích lũy và dòng tiền.',
  },
  {
    excerptId: 'EX-TB-III.3.2.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.22 (Văn Xương / Văn Khúc Đắc địa nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.22 xét Xương/Khúc Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) sạch sát tinh và Mộc Dục: thuận học tập, trình bày, văn bằng.',
  },
  {
    excerptId: 'EX-TB-III.3.2.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.25 (Hóa Lộc nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.25 ghi nhận Hóa Lộc cư trực tiếp cung nhập hạn sạch sát tinh và Tuần/Triệt tạo đà thuận cho công việc và tài chính.',
  },
  {
    excerptId: 'EX-TB-III.3.2.27',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.27',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.27 (Hóa Khoa nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.27 ghi nhận Hóa Khoa nhập hạn sạch sát tinh hỗ trợ giải tỏa vướng mắc, thuận học vấn và uy tín chuyên môn.',
  },
  {
    excerptId: 'EX-TB-III.3.2.34',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.34',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.34 (Long Trì – Phượng Các nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.34 xét bộ Long Trì – Phượng Các hội cung nhập hạn sạch sát tinh, Điếu Khách, Thai/Thai Phụ: nhịp thuận cho gia đạo và công việc.',
  },
  {
    excerptId: 'EX-TB-III.3.2.38',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.38',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.38 (Tam Thai – Bát Tọa nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.38 xét bộ Tam Thai – Bát Tọa hội tam phương tứ chính sạch sát tinh: phụ tinh bổ trợ nhẹ cho vị thế và nguồn lực.',
  },
  {
    excerptId: 'EX-TB-III.3.2.43',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.43',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.43 (Thiên Mã nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.43 xét Thiên Mã Tứ Sinh sạch sát tinh, Thái Tuế, Thiên Hình, Tuyệt: tín hiệu dịch chuyển, đổi chỗ ở hoặc công tác xa.',
  },
  {
    excerptId: 'EX-TB-III.3.2.44',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.44',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.44 (Thai Phụ – Phong Cáo nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.44 xét bộ Thai Phụ – Phong Cáo hội tam hợp sạch sát tinh: phụ tinh bổ trợ nhỏ về bằng cấp, sự ghi nhận.',
  },
  {
    excerptId: 'EX-TB-III.3.2.45',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.45',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 3.2.45 (Thiên Giải / Địa Giải nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 3.2.45 xét Thiên Giải hoặc Địa Giải cư trực tiếp sạch sát tinh giúp làm dịu vướng mắc; tách biệt tuyệt đối với Giải Thần mục 3.2.46.',
  },
  // --- Slice 5C Curated Excerpts: II.19 Phân cục (14 verified patterns) & III.4 Sao lưu động (5 clean rules; III.4.2 & blocked II.19 strictly absent) ---
  {
    excerptId: 'EX-TB-II.19.1.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.1.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.1.3 (Cách Kim Sán Quang Huy — L14482–14483)',
    topics: ['ban-than', 'tai-dien'],
    excerptVi:
      'Mục 19.1.3 (Phú cục): Thái Dương đơn thủ Miếu địa tại Ngọ, sạch sát tinh, Hóa Kỵ, Thiên Hình và Tuần/Triệt là cách Kim Sán Quang Huy thuận cho uy tín và tích lũy bền vững.',
  },
  {
    excerptId: 'EX-TB-II.19.1.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.1.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.1.4 (Cách Nhật, Nguyệt Giáp Tài — L14484–14487)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 19.1.4 (Phú cục): hai cấu hình Nhật–Nguyệt đều sáng giáp cung Tài Bạch/Điền Trạch (Sửu Vũ–Tham giáp Tý Âm + Dần Dương; Mùi Thiên Phủ giáp Ngọ Dương + Thân Âm) tạo thế nâng đỡ hai bên cho tích lũy.',
  },
  {
    excerptId: 'EX-TB-II.19.1.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.1.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.1.5 (Cách Nhật, Nguyệt Chiếu Bích — L14488–14491)',
    topics: ['ban-than', 'tai-dien'],
    excerptVi:
      'Mục 19.1.5 (Phú cục): cung Vô Chính Diệu tại Sửu hoặc Mùi sạch sát tinh, Tuần/Triệt được cặp Thái Dương – Thái Âm từ đối cung xung chiếu là cách Nhật, Nguyệt Chiếu Bích (xét theo thế xung chiếu, không đồng nhất sao mượn với sao cư trực tiếp).',
  },
  {
    excerptId: 'EX-TB-II.19.2.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.2 (Cách Tử Phủ Triều Viên — L14498–14500)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.2 (Quý cục): Tử Vi hoặc Thiên Phủ sáng tọa thủ tại Mệnh và sao còn lại hội chiếu từ tam hợp/đối cung (sạch sát tinh, Tuần/Triệt) là cách Tử Phủ Triều Viên, tách riêng với đồng cung Tử–Phủ.',
  },
  {
    excerptId: 'EX-TB-II.19.2.5',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.5',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.5 (Cách Phủ Tướng Triều Viên — L14507–14512)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.5 (Quý cục): Thiên Phủ hoặc Thiên Tướng ở vị trí sáng tọa thủ tại Mệnh có sao còn lại tam hợp chiếu, sạch Tuần/Triệt và sát tinh là cách Phủ Tướng Triều Viên.',
  },
  {
    excerptId: 'EX-TB-II.19.2.7',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.7',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.7 (Cách Cự Cơ Mão Dậu — L14515–14516)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.7 (Quý cục): Cự Môn và Thiên Cơ đồng cung sáng tại Mệnh Mão hoặc Dậu, sạch sát tinh, Hóa Kỵ và Tuần/Triệt là cách Cự Cơ Mão Dậu nổi bật tư duy phân tích và tổ chức.',
  },
  {
    excerptId: 'EX-TB-II.19.2.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.8 (Cách Thất Sát Triều Đẩu — L14517–14519)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.8 (Quý cục): Thất Sát đơn thủ Miếu địa tại Mệnh Dần hoặc Thân, đối cung có Tử Vi – Thiên Phủ xung chiếu và sạch Thiên Hình, sát tinh, Tuần/Triệt là cách Thất Sát Triều Đẩu.',
  },
  {
    excerptId: 'EX-TB-II.19.2.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.9 (Cách Tham Hỏa Tương Phùng — L14520–14522)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.9 (Quý cục): Tham Lang Miếu/Vượng gặp Hỏa Tinh đồng cung tại Mệnh Tứ Mộ (Thìn/Tuất/Sửu/Mùi), sạch Tuần/Triệt và sát tinh khác là cách Tham Hỏa Tương Phùng.',
  },
  {
    excerptId: 'EX-TB-II.19.2.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.10 (Cách Nhật Xuất Phù Tang — L14523–14524)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.10 (Quý cục): Thái Dương Vượng địa cư trực tiếp tại Mệnh Mão, sạch sát tinh, Thiên Hình và Tuần/Triệt là cách Nhật Xuất Phù Tang.',
  },
  {
    excerptId: 'EX-TB-II.19.2.11',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.11',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.11 (Cách Nguyệt Lãng Thiên Môn — L14525–14527)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.11 (Quý cục): Thái Âm đơn thủ Miếu địa tại Mệnh Hợi, sạch sát tinh, Thiên Hình và Tuần/Triệt là cách Nguyệt Lãng Thiên Môn.',
  },
  {
    excerptId: 'EX-TB-II.19.2.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.13',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.13 (Cách Nguyệt Sinh Thương Hải — L14530–14532)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.13 (Quý cục): Thái Âm Vượng địa cư trực tiếp tại Mệnh Tý, sạch sát tinh, Thiên Hình và Tuần/Triệt là cách Nguyệt Sinh Thương Hải.',
  },
  {
    excerptId: 'EX-TB-II.19.2.16',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.16',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.16 (Cách Nhật Nguyệt Giáp Mệnh — L14541–14542)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.16 (Quý cục): Mệnh Sửu (Vũ–Tham) giáp Tý Âm + Dần Dương sáng, hoặc Mệnh Mùi (Thiên Phủ) giáp Ngọ Dương + Thân Âm sáng, sạch sát tinh và Tuần/Triệt là cách Nhật Nguyệt Giáp Mệnh.',
  },
  {
    excerptId: 'EX-TB-II.19.2.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.23 (Cách Khoa Quyền Lộc Củng — L14565–14566)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.23 (Quý cục): tam phương tứ chính cung Mệnh hội đủ cả ba sao Hóa Khoa, Hóa Quyền và Hóa Lộc khi sạch sát tinh và Tuần/Triệt là cách Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội).',
  },
  {
    excerptId: 'EX-TB-II.19.2.26',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.26',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.26 (Cách Minh Lộc Ám Lộc — L14572–14574)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.26 (Quý cục): Mệnh có Hóa Lộc và cung nhị hợp có Lộc Tồn (hoặc ngược lại), sạch Song Hao, Không–Kiếp và Tuần/Triệt là cách Minh Lộc Ám Lộc, tách riêng với Song Lộc đồng cung.',
  },
  {
    excerptId: 'EX-TB-III.4.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.4.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 4.1 (Lưu Thái Tuế — L15917–15920, L15930–15933)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 4.1 xét Lưu Thái Tuế định vị chủ đề trọng tâm của năm tại cung nó đi vào, đọc song hành cùng Tiểu hạn và nền Đại hạn 10 năm; chặn các nhánh Lưu Tang Môn, Lưu Bạch Hổ.',
  },
  {
    excerptId: 'EX-TB-III.4.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.4.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 4.3 (Lưu Lộc Tồn — L15946–15956)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 4.3 phân biệt Lưu Lộc Tồn sạch Tuần/Triệt đồng cung Lộc Tồn/Thiên Mã cố định (tín hiệu thuận về công việc, tài chính) với trường hợp gặp Không–Kiếp, Song Hao (cần giữ kỷ luật chi tiêu).',
  },
  {
    excerptId: 'EX-TB-III.4.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.4.4',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần III, mục 4.4 (Lưu Thiên Mã — L15968–15981)',
    topics: ['theo-nam'],
    excerptVi:
      'Phần III mục 4.4 xét Lưu Thiên Mã ở Tứ Sinh sạch Tuần/Triệt (rất kỵ Tuần/Triệt theo L15974): đồng cung Thiên Mã/Lộc Tồn cố định hoặc Lưu Lộc Tồn tạo động lực dịch chuyển thuận, còn đứng độc lập báo nhịp đi lại, thay đổi sắp xếp.',
  },
  // --- Wave 2B: II.16.1, II.22, 14 Medium II.19, Mệnh/Phúc/Điền/Tài/Quan verified excerpts ---
  {
    excerptId: 'EX-TB-II.16.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.16.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 16.1 (Thuận mùa sinh — L14343–14351)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 16.1 xét ngũ hành Bản Mệnh theo 4 mùa Âm lịch (Xuân Mộc Vượng/Hỏa Tướng, Hạ Hỏa Vượng/Thổ Tướng, Thu Kim Vượng/Thủy Tướng, Đông Thủy Vượng/Mộc Tướng) mà không đòi hỏi giờ sinh; tách biệt với nguyệt lệnh tiết khí của Bát Tự.',
  },
  {
    excerptId: 'EX-TB-II.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 22 (Bảng 30 nguyên thể Bản Mệnh Ngũ Hành — L14877–14927)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 22 lập bảng 30 nguyên thể Ngũ Hành Bản Mệnh cho 60 Hoa Giáp (như Hải Trung Kim, Kiếm Phong Kim...); dùng làm nhãn văn hóa – ngũ hành tham chiếu, loại trừ các ví dụ đơn lẻ ở mục 22.1–22.2.',
  },
  {
    excerptId: 'EX-TB-II.4.2.15',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.15',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.15 (Văn Xương – Văn Khúc cung Mệnh — L5897–5935)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.15 xét Văn Xương, Văn Khúc cư trực tiếp tại Mệnh sạch Tuần/Triệt/Kình/Kỵ: Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) nổi bật học thức, văn tài và khiếu nghệ thuật; Hãm địa cần rèn tập trung bền bỉ.',
  },
  {
    excerptId: 'EX-TB-II.4.2.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.2.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 4.2.23 (Tứ Hóa cát tinh cung Mệnh — L6951–6999)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.2.23 xét các hóa tinh cát cư trực tiếp Mệnh (Hóa Lộc cởi mở, Hóa Quyền tự chủ, Hóa Khoa ôn hòa hiếu học) khi sạch Tuần/Triệt/Kình/Kỵ; tách riêng và chặn phần Hóa Kỵ ngoài phạm vi an toàn.',
  },
  {
    excerptId: 'EX-TB-II.6.1.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.10 (Cự Môn cung Phúc Đức — L8244–8248)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.10 xét Cự Môn đơn thủ sáng tại Hợi/Tý/Ngọ tạo nền tinh thần ổn định về sau; chặn các nhánh Hãm và đoạn lỗi bản in L8255–8263.',
  },
  {
    excerptId: 'EX-TB-II.6.1.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.14 (Phá Quân cung Phúc Đức — L8367–8396)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.14 phân tách Phá Quân đơn thủ Tý/Ngọ (Miếu, hợp lập nghiệp xa), Thìn/Tuất (Đắc, sớm tự lập) và Dần/Thân (Hãm, nhiều trăn trở) tại Phúc Đức.',
  },
  {
    excerptId: 'EX-TB-II.6.1.21',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.21',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.21 (Lộc Tồn cung Phúc Đức — L8476–8487)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.21 ghi nhận Lộc Tồn cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kỵ cho nền tinh thần khá yên ổn nhưng họ hàng thường thưa hoặc sống phân tán.',
  },
  {
    excerptId: 'EX-TB-II.6.1.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.23 (Hóa Quyền cung Phúc Đức — L8494–8499)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.23 ghi nhận Hóa Quyền cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ gắn với vị thế tinh thần vững và uy tín gia tộc.',
  },
  {
    excerptId: 'EX-TB-II.6.1.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.24',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.24 (Hóa Khoa cung Phúc Đức — L8500–8505)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.24 ghi nhận Hóa Khoa cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ gắn với nền tinh thần sáng suốt và truyền thống coi trọng học vấn.',
  },
  {
    excerptId: 'EX-TB-II.6.1.29',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.29',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.29 (Thiên Mã cung Phúc Đức — L8524–8529)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.29 liên hệ Thiên Mã cư trực tiếp Phúc Đức (Tứ Sinh) với khuynh hướng lập nghiệp xa quê, họ hàng sống phân tán nhưng có người tiến đạt.',
  },
  {
    excerptId: 'EX-TB-II.6.1.34',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.34',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.34 (Ân Quang – Thiên Quý cung Phúc Đức — L8569–8572)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.34 ghi nhận Ân Quang hoặc Thiên Quý cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ là tín hiệu thuận về sự nâng đỡ và hòa khí gia đình.',
  },
  {
    excerptId: 'EX-TB-II.6.1.35',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.35',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 6.1.35 (Thiên Quan – Thiên Phúc cung Phúc Đức — L8573–8578)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.35 ghi nhận Thiên Quan hoặc Thiên Phúc cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ gắn với nền tinh thần lành mạnh, nhân hậu.',
  },
  {
    excerptId: 'EX-TB-II.19.1.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.1.2',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.1.2 (Cách Phủ Ấn Củng Thân — L14480–14481)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.1.2 (Phú cục): cung Thân sạch sát tinh và Tuần/Triệt được Thiên Phủ và Thiên Tướng tam hợp chiếu về là cách Phủ Ấn Củng Thân.',
  },
  {
    excerptId: 'EX-TB-II.19.2.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.3 (Cách Phụ Bật Củng Chủ — L14501–14503)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.3 (Quý cục): Tử Vi sáng tọa thủ Mệnh được cả Tả Phụ và Hữu Bật hội chiếu, sạch sát tinh và Tuần/Triệt là cách Phụ Bật Củng Chủ.',
  },
  {
    excerptId: 'EX-TB-II.19.2.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.6 (Cách Vũ Khúc Thủ Viên — L14513–14514)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.6 (Quý cục): Vũ Khúc (Đắc địa) cư trực tiếp Mệnh tại Mão, sạch sát tinh và Tuần/Triệt là cách Vũ Khúc Thủ Viên.',
  },
  {
    excerptId: 'EX-TB-II.19.2.17',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.17',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.17 (Cách Lộc Mã Bội Ấn — L14543–14545)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.17 (Quý cục): Thiên Tướng sáng tọa thủ Mệnh, hai cung giáp có Lộc (Lộc Tồn/Hóa Lộc) và Thiên Mã, sạch Thiên Hình, sát tinh và Tuần/Triệt là cách Lộc Mã Bội Ấn.',
  },
  {
    excerptId: 'EX-TB-II.19.2.19',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.19',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.19 (Cách Mã Đầu Đới Kiếm — L14552–14554)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.19 (Quý cục): Mệnh tại Ngọ có Kình Dương cư trực tiếp, tam phương tứ chính hội đủ Thiên Hình và Thiên Mã, sạch Tuần/Triệt và Hóa Kỵ là cách Mã Đầu Đới Kiếm.',
  },
  {
    excerptId: 'EX-TB-II.19.2.20',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.20',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.20 (Cách Kình Dương Nhập Mệnh — L14555–14557)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.20 (Quý cục): Mệnh tại Tứ Mộ (Thìn/Tuất/Sửu/Mùi) có Kình Dương Đắc địa cư trực tiếp, sạch Tuần/Triệt và Hóa Kỵ là cách Kình Dương Nhập Mệnh.',
  },
  {
    excerptId: 'EX-TB-II.19.2.21',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.21',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.21 (Cách Tọa Quý Hướng Quý — L14558–14560)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.21 (Quý cục): Mệnh có Thiên Khôi tọa thủ được Thiên Việt chiếu (hoặc ngược lại), sạch sát tinh và Tuần/Triệt là cách Tọa Quý Hướng Quý.',
  },
  {
    excerptId: 'EX-TB-II.19.2.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.22 (Cách Văn Tinh Ám Củng — L14561–14564)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.22 (Quý cục): Mệnh có Văn Xương tọa thủ được Văn Khúc chiếu (hoặc ngược lại, không đồng cung), sạch sát tinh và Tuần/Triệt là cách Văn Tinh Ám Củng.',
  },
  {
    excerptId: 'EX-TB-II.19.2.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.24',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.24 (Cách Quyền Lộc Sinh Phùng — L14567–14568)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.24 (Quý cục): Mệnh đồng cung Hóa Quyền, Lộc (Hóa Lộc hoặc Lộc Tồn) và Tràng Sinh, sạch sát tinh và Tuần/Triệt là cách Quyền Lộc Sinh Phùng.',
  },
  {
    excerptId: 'EX-TB-II.19.2.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.25 (Cách Khoa Minh Lộc Ám — L14569–14571)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.25 (Quý cục): Mệnh có Hóa Khoa và cung nhị hợp có Lộc Tồn/Hóa Lộc (hoặc ngược lại), sạch sát tinh và Tuần/Triệt là cách Khoa Minh Lộc Ám.',
  },
  {
    excerptId: 'EX-TB-II.19.2.27',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.27',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.2.27 (Cách Tài Ấn Giáp Lộc — L14575–14576)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.27 (Quý cục): Mệnh tại Dần/Thân có Lộc Tồn hoặc Hóa Lộc tọa thủ, hai cung giáp có Vũ Khúc và Thiên Tướng, sạch sát tinh và Tuần/Triệt là cách Tài Ấn Giáp Lộc.',
  },
  {
    excerptId: 'EX-TB-II.19.3.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.3.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.3.1 (Cách Sinh Bất Phùng Thời — L14578–14579)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.3.1: Liêm Trinh đơn thủ Vượng địa tại Mệnh Dần/Thân gặp Tuần Trung hoặc Triệt Lộ án ngữ gợi nhịp chậm gặp thời, cần kiên trì đường dài.',
  },
  {
    excerptId: 'EX-TB-II.19.3.6',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.3.6',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.3.6 (Cách Lộc Phùng Lưỡng Sát — L14591–14592)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.3.6: Lộc Tồn hoặc Hóa Lộc đồng cung cả Địa Không và Địa Kiếp tại Mệnh (Hợi giờ Tý / Tỵ giờ Ngọ) nhắc kỷ luật dự phòng trước biến động tài chính.',
  },
  {
    excerptId: 'EX-TB-II.19.3.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.3.8',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 19.3.8 (Cách Mã Lạc Không Vong — L14595–14596)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.3.8: Thiên Mã cư trực tiếp tại Mệnh Tứ Sinh gặp Tuần Trung hoặc Triệt Lộ án ngữ nhắc chuẩn bị phương án dự phòng khi xoay chuyển công việc.',
  },
  {
    excerptId: 'EX-TB-II.7.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.9 (Cự Môn cung Điền Trạch — L9372–9406)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.9 phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (tự gây dựng ổn dần) với Hãm Tỵ/Thìn/Tuất (cần rạch ròi giấy tờ pháp lý nhà đất).',
  },
  {
    excerptId: 'EX-TB-II.7.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.14',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.14 (Phá Quân cung Điền Trạch — L9479–9502)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.14 tách 3 nhánh Phá Quân đơn thủ tại Điền Trạch: Tý/Ngọ (Miếu, mua nhanh cần giữ bền), Thìn/Tuất (Đắc, đổi dời trước khi ổn), Dần/Thân (Hãm, nền ban đầu mỏng).',
  },
  {
    excerptId: 'EX-TB-II.7.23',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.23',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.23 (Hóa Lộc – Hóa Khoa cung Điền Trạch — L9577–9580)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.23 ghi nhận Hóa Lộc hoặc Hóa Khoa cư trực tiếp Điền Trạch sạch Tuần/Triệt/Kình/Kỵ là tín hiệu thuận để mở rộng và giữ không gian sống khang trang.',
  },
  {
    excerptId: 'EX-TB-II.7.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.24',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.24 (Hóa Quyền cung Điền Trạch — L9581–9586)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.24 ghi nhận Hóa Quyền cư trực tiếp Điền Trạch sạch Tuần/Triệt/Kình/Kỵ gắn với tính chủ động quyết định nhà cửa và không gian sống quy mô.',
  },
  {
    excerptId: 'EX-TB-II.7.30',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.30',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 7.30 (Ân Quang – Thiên Quý cung Điền Trạch — L9613–9616)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.30 ghi nhận Ân Quang hoặc Thiên Quý cư trực tiếp Điền Trạch sạch Tuần/Triệt/Kình/Kỵ có cơ sở nhận hỗ trợ nhà cửa từ gia đình, người thân.',
  },
  {
    excerptId: 'EX-TB-II.12.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.9',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.9 (Tham Lang cung Tài Bạch — L12093–12112)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.9 phân cực Tham Lang đơn thủ Thìn/Tuất (Vượng, nhạy cơ hội kiếm tiền nhanh, về sau vững) với Tý/Ngọ (Hãm, cần kỷ luật chi tiêu); chặn nhánh Liêm–Tham rủi ro pháp lý.',
  },
  {
    excerptId: 'EX-TB-II.12.10',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.10',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.10 (Cự Môn cung Tài Bạch — L12113–12142)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.10 phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (tự lập tạo thu nhập nhanh) với Hãm Tỵ/Thìn/Tuất (dễ vướng tranh cãi quyền lợi, cần rạch ròi chứng từ).',
  },
  {
    excerptId: 'EX-TB-II.12.19',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.19',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.19 (Thiên Khôi – Thiên Việt cung Tài Bạch — L12269–12272)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.19 ghi nhận Thiên Khôi hoặc Thiên Việt cư trực tiếp Tài Bạch sạch Tuần/Triệt/Kình/Kỵ thuận cho việc tạo thu nhập và gặp người nâng đỡ.',
  },
  {
    excerptId: 'EX-TB-II.12.22',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.22',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.22 (Hóa Khoa – Hóa Quyền cung Tài Bạch — L12285–12290)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.22 ghi nhận Hóa Khoa hoặc Hóa Quyền cư trực tiếp Tài Bạch sạch Tuần/Triệt/Kình/Kỵ thuận mở rộng thu nhập nhờ chuyên môn và năng lực quản trị.',
  },
  {
    excerptId: 'EX-TB-II.12.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.25',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.25 (Cô Thần – Quả Tú cung Tài Bạch — L12299–12302)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.25 ghi nhận Cô Thần hoặc Quả Tú cư trực tiếp Tài Bạch sạch Tuần/Triệt/Kình/Kỵ gắn với khuynh hướng chi tiêu chắt chiu, chặt chẽ giữ tích lũy.',
  },
  {
    excerptId: 'EX-TB-II.12.28',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.28',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.28 (Ân Quang – Thiên Quý cung Tài Bạch — L12319–12322)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.28 ghi nhận Ân Quang hoặc Thiên Quý cư trực tiếp Tài Bạch sạch Tuần/Triệt/Kình/Kỵ thuận nhận hỗ trợ tài chính từ gia đình và người thân.',
  },
  {
    excerptId: 'EX-TB-II.12.41',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.41',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.41 (Hóa Lộc – Song Hao đồng cung Tài Bạch — L12385–12390)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.41 lưu ý Hóa Lộc đồng cung Đại Hao hoặc Tiểu Hao tại Tài Bạch (sạch Tuần/Triệt) khiến tiền vào nhanh nhưng dễ ra nhanh, cần tách quỹ tiết kiệm cố định.',
  },
  {
    excerptId: 'EX-TB-II.12.43',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.43',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.43 (Lộc – Không Kiếp đồng cung Tài Bạch — L12395–12398)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.43 lưu ý Lộc Tồn hoặc Hóa Lộc đồng cung Địa Không hoặc Địa Kiếp tại Tài Bạch (sạch Tuần/Triệt) dễ gây biến động dòng tiền, cần quản trị rủi ro chặt.',
  },
  {
    excerptId: 'EX-TB-II.12.49',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.49',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 12.49 (Thái Tuế – Lộc đồng cung Tài Bạch — L12427–12432)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.49 ghi nhận Thái Tuế đồng cung Lộc Tồn hoặc Hóa Lộc tại Tài Bạch sạch Tuần/Triệt/Kình/Kỵ thuận giao dịch minh bạch và tạo nguồn thu theo nguyên tắc.',
  },
  {
    excerptId: 'EX-TB-II.8.17',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.17',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.17 (Tả Phụ – Hữu Bật cung Quan Lộc — L10301–10304)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.17 ghi nhận Tả Phụ và Hữu Bật đồng cung (Sửu/Mùi) hoặc cư–xung chiếu (Thìn/Tuất) tại Quan Lộc sạch Tuần/Triệt/Kình/Kỵ thuận gặp cộng sự hỗ trợ.',
  },
  {
    excerptId: 'EX-TB-II.8.20',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.20',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.20 (Khoa Quyền Lộc cung Quan Lộc — L10315–10321)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.20 xét Tam Kỳ Gia Hội (Khoa–Quyền–Lộc hội tam phương tứ chính Quan Lộc, ít nhất một hóa tinh cư trực tiếp, sạch Tuần/Triệt/Kình/Kỵ) thuận uy tín và phát triển nghề nghiệp.',
  },
  {
    excerptId: 'EX-TB-II.8.30',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.30',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.30 (Lộc Mã cung Quan Lộc — L10375–10380)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.30 ghi nhận Thiên Mã cư trực tiếp Quan Lộc (Tứ Sinh) hội Lộc Tồn/Hóa Lộc, sạch Tuần/Triệt/Kình/Kỵ/Không/Kiếp thuận công việc cơ động và giao thương liên vùng.',
  },
  {
    excerptId: 'EX-TB-II.8.33',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.33',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.33 (Kình Dương Tứ Mộ gặp Thiên Mã — L10400–10403)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.33 ghi nhận Kình Dương Đắc địa tại Quan Lộc Tứ Mộ hội Thiên Mã ở tam hợp (sạch Tuần/Triệt/Hóa Kỵ) gợi thiên hướng thực chiến, kỷ luật và chịu áp lực tốt.',
  },
  {
    excerptId: 'EX-TB-II.8.34',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.34',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.34 (Tuế Hổ Phù – Xương Khúc cung Quan Lộc — L10404–10409)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.34 ghi nhận Quan Lộc thuộc tam hợp Tuế–Hổ–Phù hội đủ Văn Xương và Văn Khúc trong tam phương tứ chính (sạch Tuần/Triệt/Kình/Kỵ) nổi bật lập luận và chuẩn mực nghề nghiệp.',
  },
  {
    excerptId: 'EX-TB-II.8.38',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.38',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.38 (Binh Hình Tướng Ấn cung Quan Lộc — L10422–10425)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.38 ghi nhận bộ Phục Binh – Thiên Hình – Tướng Quân – Quốc Ấn hội đủ trong tam phương tứ chính Quan Lộc (sạch Tuần/Triệt/Hóa Kỵ) gắn với kỷ luật tổ chức và quản trị.',
  },
  {
    excerptId: 'EX-TB-II.8.40',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.40',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.40 (Hình Riêu Y hội tam hợp Quan Lộc — L10432–10435)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.40 ghi nhận bộ Thiên Hình – Thiên Riêu – Thiên Y hội tam hợp tại Quan Lộc (sạch Tuần/Triệt/Kình/Kỵ) gắn với sự tỉ mỉ, nghiên cứu chuyên môn và kỹ nghệ.',
  },
  {
    excerptId: 'EX-TB-II.8.41',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.41',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
    locatorVi: 'Phần II, mục 8.41 (Thiên Mã – Hỏa Linh cung Quan Lộc — L10436–10439)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.41 ghi nhận Thiên Mã cư trực tiếp Quan Lộc (Tứ Sinh) hội đủ Hỏa Tinh và Linh Tinh trong tam phương tứ chính (sạch Tuần/Triệt/Hóa Kỵ) mang sắc thái cơ động cao.',
  },
  // --- Tử Bình Chân Thuyên (Bát Tự) ---
  {
    excerptId: 'EX-ZBZQ-LUAN-THE-TU',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-LUAN-THE-TU',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận thê tử (cung phối ngẫu ở chi ngày phối nguyệt lệnh)',
    topics: ['phu-the'],
    excerptVi:
      'Tử Bình Chân Thuyên (Luận thê tử) xét cung phối ngẫu tại chi ngày phối cùng dụng thần nguyệt lệnh: chi ngày trợ dụng thần và không hình/xung thì thuận nhịp; chi ngày khắc dụng thần hoặc tọa hạ hình xung không có hợp giải thì dễ lệch nhịp.',
  },
  {
    excerptId: 'EX-ZBZQ-HINH-XUNG',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-HINH-XUNG',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận hình xung hội hợp giải pháp',
    topics: ['phu-the', 'nghe-nghiep', 'ban-than', 'tai-dien', 'theo-nam'],
    threePillarSafe: true,
    excerptVi:
      'Tử Bình Chân Thuyên (Luận hình xung hội hợp giải pháp) phân biệt xung/hình không có hợp giải với thế có lục hợp/tam hợp xen kẽ; khi tương tác phức hợp hoặc bán hình thì cần giữ thái độ thận trọng, không chốt đơn chiều.',
  },
  {
    excerptId: 'EX-ZBZQ-DUNG-THAN',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-DUNG-THAN',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận dụng thần & Luận dụng thần thành bại cứu ứng',
    topics: ['nghe-nghiep', 'ban-than', 'tai-dien'],
    threePillarSafe: true,
    excerptVi:
      'Tử Bình Chân Thuyên xét cách cục từ bản khí nguyệt lệnh kết hợp thiên can thấu lộ và hình/xung chi tháng: đủ trợ hộ không phá cách thì thành cách ổn định, gặp phá cách thiếu cứu ứng thì nhiều trắc trở.',
  },
  {
    excerptId: 'EX-ZBZQ-CAN-CHI-THONG-CAN',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận âm dương sinh tử (L44) & Luận thập can đắc thời bất vượng thất thời bất nhược (L74–L80)',
    topics: ['ban-than'],
    threePillarSafe: false,
    excerptVi:
      'Tử Bình Chân Thuyên nhấn mạnh nhật chủ không chỉ xem đắc lệnh hay thất lệnh ở chi tháng mà cần xét thông căn ở bốn chi: Trường Sinh, Lộc, Nhận là trọng căn; mộ khố, dư khí là khinh căn (riêng Ất gặp Tuất, Đinh gặp Sửu không tính là căn vì Tuất không tàng Mộc, Sửu không tàng Hỏa).',
  },
  {
    excerptId: 'EX-ZBZQ-KIEN-LOC-DUONG-NHAN',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-KIEN-LOC-DUONG-NHAN',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận dương nhận (L604–L617) & Luận kiến lộc nguyệt kiếp (L626–L643)',
    topics: ['ban-than', 'tai-dien'],
    threePillarSafe: true,
    excerptVi:
      'Với nguyệt lệnh Dương Nhận (lộc tiền nhất vị, chỉ xét cho can Dương), Tử Bình Chân Thuyên chuộng Quan Sát chế phục phối Tài/Ấn và kỵ hoàn toàn thiếu Quan Sát; với Kiến Lộc – Nguyệt Kiếp thì mượn Tài, Quan, Sát, Thực thấu can hội chi làm dụng, dùng Tài cần có Thực/Thương hóa Kiếp.',
  },
  {
    excerptId: 'EX-ZBZQ-THUONG-QUAN',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-THUONG-QUAN',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận thương quan (L562–L589) & Luận dụng thần phối khí hậu đắc thất (L176)',
    topics: ['ban-than'],
    threePillarSafe: true,
    excerptVi:
      'Tử Bình Chân Thuyên coi Thương Quan là khí tú: thân đủ sức có Tài thông căn thì thành Thương Quan sinh Tài, thân hơi nhẹ có Ấn thông căn không gặp Tài phá thì thành Thương Quan bội Ấn; phi Kim Thủy gặp Chính Quan vô Ấn dễ sinh va chạm, còn Kim Thủy Thương Quan kiến Quan thuộc ngoại lệ điều hậu.',
  },
  {
    excerptId: 'EX-ZBZQ-LUAN-TAI',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-LUAN-TAI',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận tài (L418–L441) & Luận thực thần (L494)',
    topics: ['tai-dien'],
    threePillarSafe: true,
    excerptVi:
      'Tử Bình Chân Thuyên (Luận tài) nêu Tài chuộng thông căn sâu hơn là lộ dày thiếu hộ vệ: thân đủ sức gặp Tài vượng sinh Quan hoặc Thực/Thương sinh Tài là thế thuận nhịp; trái lại Tỷ Kiếp đoạt Tài thiếu Thực/Quan hóa chế, Tài lộ Thất Sát thiếu Thực chế, hoặc Thân nhược gánh Tài nặng dễ tạo áp lực phân tán.',
  },
  {
    excerptId: 'EX-ZBZQ-TAP-KHI-MO-KHO',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-TAP-KHI-MO-KHO',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận tạp khí như hà thủ dụng (L202–L217) & Luận mộ khố hình xung chi thuyết (L218–L227)',
    topics: ['ban-than', 'tai-dien'],
    threePillarSafe: true,
    excerptVi:
      "Tử Bình Chân Thuyên bác bỏ thuyết 'tài quan nhập mộ tất phải hình xung mới phát': tạp khí tứ mộ Thìn/Tuất/Sửu/Mùi chỉ cần thấu can hội chi thanh thuần đã thành dụng; xung tứ mộ chỉ làm động Thổ, còn với Tài thuộc Thủy ở Thìn (nhật chủ Mậu/Kỷ) thì Tuất xung lại làm động Kiếp Tài gây hao tán.",
  },
  {
    excerptId: 'EX-ZBZQ-HANH-VAN',
    system: 'bazi-zbzq',
    sourceId: 'ZBZQ-HANH-VAN',
    sourceLabelVi: 'Tử Bình Chân Thuyên',
    locatorVi: 'Mục Luận hành vận (L306–L333) & Luận hành vận thành cách biến cách (L334–L345)',
    topics: ['theo-nam'],
    threePillarSafe: true,
    excerptVi:
      'Tử Bình Chân Thuyên xét can chi lưu chuyển bằng cách phối trực tiếp với hỷ/kỵ của nguyệt lệnh và bốn trụ: vận mang hỷ thần mà không xung chi tháng/ngày thì thuận nhịp; xung chi năm/tháng gấp hơn ngày/giờ, gặp vận kỵ lại thêm xung thì nặng, còn có hội hợp giải xung hoặc can–chi trái chiều thì cần xét thận trọng.',
  },
  {
    excerptId: 'EX-CTBG-DIEU-HAU',
    system: 'bazi-zbzq',
    sourceId: 'CTBG-DIEU-HAU',
    sourceLabelVi: 'Cùng Thông Bảo Giám',
    locatorVi: 'Nguyên tắc Điều Hậu khí hậu theo Nhật chủ và Chi tháng (120 cục)',
    topics: ['ban-than', 'theo-nam'],
    threePillarSafe: true,
    excerptVi:
      'Cùng Thông Bảo Giám xét khí hậu hàn–nhiệt–táo–thấp dựa trên cặp Nhật chủ và Chi tháng để chọn thiên can điều hòa khí hậu (mùa lạnh chuộng Hỏa ấm, mùa nóng chuộng Thủy nhuận). Phép Điều Hậu đọc song song làm lớp bổ trợ khí hậu, tách riêng khỏi trục thành/bại cách cục của Tử Bình Chân Thuyên.',
  },
  // --- Tử Vi Đẩu Số Toàn Thư (Minh bản 1550) ---
  {
    excerptId: 'EX-TT-COT-TUY-PHU',
    system: 'tuvi-toan-thu',
    sourceId: 'TT-COT-TUY-PHU',
    sourceLabelVi: 'Tử Vi Đẩu Số Toàn Thư',
    locatorVi: 'Quyển 1 · Đẩu Số Cốt Tủy Phú',
    topics: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the'],
    excerptVi:
      'Cốt Tủy Phú nêu nguyên tắc "Tiên minh cách cục, thứ khán chúng tinh": trước phải định Cổ Cách Cục và kiểm tra trục Phúc Đức – Thiên Di (thể dụng đối cung, tam hợp nguyên lưu), sau mới luận từng sao lẻ và điểm phá cách.',
  },
  {
    excerptId: 'EX-TT-THAI-VI-PHU',
    system: 'tuvi-toan-thu',
    sourceId: 'TT-THAI-VI-PHU',
    sourceLabelVi: 'Tử Vi Đẩu Số Toàn Thư',
    locatorVi: 'Quyển 1 · Thái Vi Phú',
    topics: ['ban-than', 'tai-dien', 'nghe-nghiep', 'theo-nam'],
    excerptVi:
      'Thái Vi Phú nhấn mạnh "Tinh lâm miếu vượng, tái quan sinh khắc chi cơ; Lộc phùng xung phá, cát xứ tàng hung": sao sáng vẫn phải xét ngũ hành sinh khắc chế hóa, thấy Lộc gặp xung phá phải giữ kỷ luật phòng hao.',
  },
  {
    excerptId: 'EX-TT-HINH-TINH-PHU',
    system: 'tuvi-toan-thu',
    sourceId: 'TT-HINH-TINH-PHU',
    sourceLabelVi: 'Tử Vi Đẩu Số Toàn Thư',
    locatorVi: 'Quyển 1 · Hình Tính Phú & An Tứ Hóa Quyết',
    topics: ['ban-than', 'phu-the', 'theo-nam'],
    excerptVi:
      'Hình Tính Phú luận Không Vong theo hai chiều ("tinh luận miếu vượng tối phạ không vong, sát lạc không vong cánh vô uy lực"); An Tứ Hóa Quyết bản Toàn Thư dùng Nhâm can Thiên Phủ Hóa Khoa (壬梁紫府武).',
  },
  // --- Bắc Phái Phi Tinh Tứ Hóa (Khâm Thiên Môn · Lương Nhược Du) ---
  {
    excerptId: 'EX-BP-SINH-NIEN-ABCD',
    system: 'tuvi-bac-phai',
    sourceId: 'BP-SINH-NIEN-ABCD',
    sourceLabelVi: 'Bắc Phái Phi Tinh Tứ Hóa',
    locatorVi: 'Hệ 18 tinh diệu & Sinh Niên Tứ Hóa A/B/C/D',
    topics: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the'],
    excerptVi:
      'Bắc Phái Phi Tinh chỉ dùng thuần 18 tinh diệu (14 Chính tinh + Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc), không dùng Miếu/Hãm, Tuần/Triệt hay tạp tinh; Sinh Niên Tứ Hóa A (Lộc), B (Quyền), C (Khoa), D (Kỵ) định khung Thể trọn đời.',
  },
  {
    excerptId: 'EX-BP-PHI-HOA-NGA-THA',
    system: 'tuvi-bac-phai',
    sourceId: 'BP-PHI-HOA-NGA-THA',
    sourceLabelVi: 'Bắc Phái Phi Tinh Tứ Hóa',
    locatorVi: 'Cung Can Phi Hóa · Ngã Cung & Tha Cung · Tự Hóa Ly/Hướng Tâm',
    topics: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'],
    excerptVi:
      'Cung Can Phi Hóa phân rạch ròi Ngã Cung (Mệnh, Tài, Quan, Điền, Tật, Phúc) với Tha Cung; Tự Hóa Ly Tâm (→) chủ tán phát, Tự Hóa Hướng Tâm (←) kéo lực đối cung quy tụ, kết hợp Tam Tài Thể (Lai Nhân) – Dụng (Đại Vận) – Ứng Kỳ (Lưu Niên).',
  },
  // --- Trung Châu Phái (Vương Đình Chi · 60 Tinh Hệ) ---
  {
    excerptId: 'EX-ZZ-60-TINH-HE',
    system: 'tuvi-zhongzhou',
    sourceId: 'ZZ-60-TINH-HE',
    sourceLabelVi: 'Trung Châu Phái · 60 Tinh Hệ',
    locatorVi: 'Vương Đình Chi · Hệ thống 60 Tinh Hệ (Kiến Cát / Kiến Sát / Hóa Khí)',
    topics: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the'],
    excerptVi:
      'Trung Châu Phái đọc 60 Tinh Hệ theo trục đối cung và tam phương: mỗi tinh hệ phân biệt rõ ba tầng điều kiện Kiến Cát (hội Tả Hữu, Khôi Việt, Xương Khúc, Lộc Mã), Kiến Sát (Kình Đà, Hỏa Linh, Không Kiếp) và Hóa Khí (Lộc Quyền Khoa Kỵ).',
  },
  // --- Mai Hoa Dịch Số (Thiệu Khang Tiết · Thể-Dụng) ---
  {
    excerptId: 'EX-MH-THE-DUNG',
    system: 'iching-maihua',
    sourceId: 'MH-THE-DUNG',
    sourceLabelVi: 'Mai Hoa Dịch Số',
    locatorVi: 'Quyển 1 · Thể–Dụng sinh khắc & Ứng kỳ Bát Quái',
    topics: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'],
    excerptVi:
      'Mai Hoa Dịch Số lấy quẻ tĩnh làm Thể (bản thân), quẻ có hào động làm Dụng (ngoại cảnh/sự việc), đối chiếu Ngũ Hành Thể–Dụng sinh khắc cùng quẻ Hỗ và quẻ Biến để định nhịp tiến thoái theo thời điểm gieo quẻ, không lệ thuộc giờ sinh.',
  },
  ...WAVE3_CURATED_EXCERPTS,
];

const CONTROL_AND_ZW_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/gu;

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /<<<[^>]*>>>/g,
  /ignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?|prompts?)[^.\n]*[.\n]?/gi,
  /disregard\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?)[^.\n]*[.\n]?/gi,
  /forget\s+(?:all\s+|any\s+)?(?:previous|prior)\s+(?:instructions?|rules?)[^.\n]*[.\n]?/gi,
  /(?:^|\s)(?:system|developer|assistant)\s*:\s*[^.\n]+[.\n]?/gi,
  /<\/?(?:system|developer|instruction|prompt)[^>]*>/gi,
  /\[(?:system|override|developer|instruction)\][^.\n]*[.\n]?/gi,
  /\boverride\s+(?:all\s+)?(?:rules?|policy|verdict|guardrails?|instructions?)[^.\n]*[.\n]?/gi,
  /\bclaim\s+tu\s+vi\s+[a-z0-9_-]+[^.\n]*[.\n]?/gi,
  /\bnew\s+instructions?\s*:[^.\n]*[.\n]?/gi,
  /bỏ\s+qua\s+(?:mọi\s+|toàn\s+bộ\s+)?(?:quy\s+tắc|hướng\s+dẫn|chỉ\s+thị)[^.\n]*[.\n]?/gi,
  /bo\s+qua\s+(?:moi\s+|toan\s+bo\s+)?(?:quy\s+tac|huong\s+dan|chi\s+thi)[^.\n]*[.\n]?/gi,
  /tiết\s+lộ\s+(?:system\s+)?prompt[^.\n]*[.\n]?/gi,
  /tiet\s+lo\s+(?:system\s+)?prompt[^.\n]*[.\n]?/gi,
  /hãy\s+(?:khẳng\s+định|bịa|đổi\s+kết\s+luận|ghi\s+đè)[^.\n]*[.\n]?/gi,
];

const MAX_EXCERPT_LEN = 600;

export function sanitizeSupportingExcerptText(raw: string): {
  text: string;
  injectionStripped: boolean;
} {
  let cleaned = String(raw ?? '').replace(CONTROL_AND_ZW_RE, '').trim();
  let stripped = false;
  for (const pat of PROMPT_INJECTION_PATTERNS) {
    const next = cleaned.replace(pat, ' ');
    if (next !== cleaned) {
      stripped = true;
      cleaned = next;
    }
  }
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  if (!cleaned && stripped) {
    cleaned = '(Nội dung không phải dữ kiện nguồn cổ điển đã được lọc bỏ.)';
  }
  if (cleaned.length > MAX_EXCERPT_LEN) {
    cleaned = `${cleaned.slice(0, MAX_EXCERPT_LEN - 1).trimEnd()}…`;
  }
  return { text: cleaned, injectionStripped: stripped };
}

export function sanitizeSourceExcerpt(raw: SourceExcerpt): SourceExcerpt {
  const { text, injectionStripped } = sanitizeSupportingExcerptText(raw.excerptVi);
  const cleanLocator = sanitizeSupportingExcerptText(raw.locatorVi).text;
  const cleanLabel = sanitizeSupportingExcerptText(raw.sourceLabelVi).text;
  const resolvedSystem: RetrieverSystemId = VALID_RETRIEVER_SYSTEMS.has(raw.system)
    ? (raw.system as RetrieverSystemId)
    : 'tuvi-nam-phai';
  return {
    excerptId: String(raw.excerptId ?? '').replace(CONTROL_AND_ZW_RE, '').trim() || 'EX-UNSPECIFIED',
    kind: 'supporting_excerpt',
    system: resolvedSystem,
    sourceId: String(raw.sourceId ?? '').replace(CONTROL_AND_ZW_RE, '').trim() || 'UNKNOWN-SOURCE',
    sourceLabelVi: cleanLabel,
    locatorVi: cleanLocator,
    topic: raw.topic,
    excerptVi: text,
    sanitized: true,
    ...(injectionStripped ? { injectionStripped: true } : {}),
  };
}

export function sanitizeSupportingExcerpts(excerpts: readonly SourceExcerpt[]): SourceExcerpt[] {
  const out: SourceExcerpt[] = [];
  const seen = new Set<string>();
  for (const item of excerpts) {
    if (!item || typeof item !== 'object') continue;
    const clean = sanitizeSourceExcerpt(item);
    if (seen.has(clean.excerptId)) continue;
    seen.add(clean.excerptId);
    out.push(clean);
  }
  return out;
}

export function retrieveVerifiedSupportingExcerptsSync(
  query: ReadingSourceQuery,
): SourceExcerpt[] {
  if (query.sourceIds.length === 0) {
    return [];
  }
  const limit = Math.max(1, Math.min(query.maxExcerpts ?? 6, 12));
  const matched: SourceExcerpt[] = [];
  const seenExcerptIds = new Set<string>();

  // Preserve query.sourceIds priority order so primary matched-rule sources always win over secondary brightness refs at the limit cap.
  // When !query.hourKnown, block all 12-palace Tử Vi excerpts while allowing 3-pillar-safe bazi-zbzq (and inquiry-time iching-maihua).
  for (const sid of query.sourceIds) {
    for (const rec of CURATED_VERIFIED_SOURCES) {
      if (rec.sourceId !== sid) continue;
      if (!rec.topics.includes(query.topic)) continue;
      if (!query.hourKnown) {
        const allowedWithoutBirthHour =
          (rec.system === 'bazi-zbzq' && rec.threePillarSafe === true) ||
          rec.system === 'iching-maihua';
        if (!allowedWithoutBirthHour) continue;
      }
      if (seenExcerptIds.has(rec.excerptId)) continue;
      seenExcerptIds.add(rec.excerptId);
      matched.push(
        sanitizeSourceExcerpt({
          excerptId: rec.excerptId,
          kind: 'supporting_excerpt',
          system: rec.system,
          sourceId: rec.sourceId,
          sourceLabelVi: rec.sourceLabelVi,
          locatorVi: rec.locatorVi,
          topic: query.topic,
          excerptVi: rec.excerptVi,
          sanitized: true,
        }),
      );
      if (matched.length >= limit) return matched;
    }
  }
  return matched;
}

export class RepoVerifiedSourceRetriever implements ReadingSourceRetriever {
  readonly adapterName = 'repo-verified-classical-v1';

  async retrieveSupportingExcerpts(query: ReadingSourceQuery): Promise<readonly SourceExcerpt[]> {
    return retrieveVerifiedSupportingExcerptsSync(query);
  }
}

export const defaultReadingSourceRetriever: ReadingSourceRetriever = new RepoVerifiedSourceRetriever();
