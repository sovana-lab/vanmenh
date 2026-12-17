/**
 * Curated DATA-ONLY classical excerpts for all 42 Wave 3 Tân Biên (1956)
 * 6-chapter sections. Structurally identical to `CuratedSourceRecord` in
 * `api/_lib/readingSourceRetriever.ts` for zero-conflict spread wiring.
 */
import type {
  GroundedReadingTopic,
  GroundedSystemId,
} from '../../shared/contracts/groundedReadingTypes.js';
import type { Wave3SourceId } from '../../shared/engine/rules/tanBienWave3Rules.js';

export interface CuratedExcerptDef {
  readonly excerptId: string;
  readonly system: GroundedSystemId;
  readonly sourceId: Wave3SourceId;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topics: readonly GroundedReadingTopic[];
  readonly excerptVi: string;
}

const TB = 'Tử Vi Đẩu Số Tân Biên';

export const WAVE3_CURATED_EXCERPTS: readonly CuratedExcerptDef[] = [
  // --- A. Bản thân (13) ---
  {
    excerptId: 'EX-TB-II.4.1.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.1.2',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 4.1.2 (Âm Dương thuận lý – nghịch lý)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.1.2 đối chiếu cực Âm Dương của can năm sinh với địa chi cung Mệnh: cùng cực là thuận lý giúp bổ trợ độ số nền, khác cực là nghịch lý khiến giai đoạn khởi đầu cần thêm sự thích nghi.',
  },
  {
    excerptId: 'EX-TB-II.4.1.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.4.1.3',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 4.1.3 (Sinh/Vượng/Bại/Tuyệt địa & Ngũ hành Mệnh – Chính diệu)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 4.1.3 lập bảng Tứ thế Sinh/Vượng/Bại/Tuyệt địa theo ngũ hành Bản Mệnh so với địa chi cung Mệnh (kèm thế Tuyệt xứ phùng sinh khi chính tinh sáng sinh Bản Mệnh) và xét chuỗi tương sinh thuận lý Cung Mệnh – Chính diệu – Bản Mệnh.',
  },
  {
    excerptId: 'EX-TB-II.16.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.16.2',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 16.2 (Thuận giờ sinh theo bốn mùa)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 16.2 nêu bảng 12 chi giờ thuận sinh theo bốn mùa Âm lịch: Xuân (Dậu/Thìn/Tỵ), Hạ (Mão/Mùi/Hợi), Thu (Ngọ/Thân/Dần), Đông (Sửu/Tuất/Tý); chỉ áp dụng khi đã xác định rõ giờ sinh.',
  },
  {
    excerptId: 'EX-TB-II.16.3.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.16.3.1',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 16.3.1 (Giờ sinh – cung an Mệnh thuận/nghịch lý)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 16.3.1 đối chiếu cực Âm Dương của giờ sinh với cung an Mệnh: giờ Dương an Mệnh Dương cung hoặc giờ Âm an Mệnh Âm cung là thuận lý, khác cực là nghịch lý; chỉ áp dụng khi đã rõ giờ sinh.',
  },
  {
    excerptId: 'EX-TB-II.6.1.17',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.17',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 6.1.17 (Địa Không – Địa Kiếp Đắc địa cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.17 xét nhánh Địa Không hoặc Địa Kiếp Đắc địa tại Tứ Sinh (Dần/Thân/Tỵ/Hợi) ở Phúc Đức sạch Tuần/Triệt/Kình/Kỵ: mưu sự buổi đầu dễ trắc trở nhưng về sau hanh thông dần, họ hàng hay ở xa nhau.',
  },
  {
    excerptId: 'EX-TB-II.6.1.28',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.28',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 6.1.28 (Thiên Khốc – Thiên Hư cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.28 ghi nhận Thiên Khốc hoặc Thiên Hư cư trực tiếp Phúc Đức sạch Tuần/Triệt lưu ý tâm lý dễ nặng nề và dễ nảy sinh trách móc trong quan hệ họ hàng; chỉ giữ phần hòa khí gia tộc.',
  },
  {
    excerptId: 'EX-TB-II.6.1.30',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.30',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 6.1.30 (Thái Tuế cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.30 ghi nhận Thái Tuế cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ lưu ý không khí họ hàng dễ thiếu hòa khí hoặc tranh luận quan điểm; bỏ hoàn toàn các diễn đạt cực đoan.',
  },
  {
    excerptId: 'EX-TB-II.6.1.31',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.31',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 6.1.31 (Long Trì – Phượng Các cung Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.31 ghi nhận Long Trì hoặc Phượng Các cư trực tiếp Phúc Đức sạch Tuần/Triệt/Kình/Kỵ là tín hiệu thuận về nề nếp tinh thần và điều kiện gia đình, họ hàng.',
  },
  {
    excerptId: 'EX-TB-II.6.1.45',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.45',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 6.1.45 (Tham – Vũ – Hỏa/Linh đồng cung Sửu/Mùi tại Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 6.1.45 ghi nhận Vũ Khúc – Tham Lang đồng cung Sửu/Mùi có thêm Hỏa Tinh hoặc Linh Tinh tại Phúc Đức (sạch Tuần/Triệt/Kình/Kỵ): nền tinh thần thuận lợi và họ hàng khá giả.',
  },
  {
    excerptId: 'EX-TB-II.19.2.1',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.1',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 19.2.1 (Cách Kim Dư Phù Giá)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.1 định nghĩa Kim Dư Phù Giá: Tử Vi sáng (Sửu/Mùi) thủ Mệnh có đủ Tả Phụ, Hữu Bật, Thiếu Dương, Thiếu Âm giáp hai cung kề, sạch sát tinh và Tuần/Triệt, ví như xe vàng phò trợ.',
  },
  {
    excerptId: 'EX-TB-II.19.2.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.2.4',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 19.2.4 (Cách Quân Thần Khánh Hội)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.2.4 định nghĩa Quân Thần Khánh Hội: Tử Vi sáng thủ Mệnh kèm đủ 8 cát tinh Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt, Long Trì, Phượng Các trong tam phương tứ chính.',
  },
  {
    excerptId: 'EX-TB-II.19.3.4',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.19.3.4',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 19.3.4 (Cách Nhật Nguyệt Tàng Hung)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 19.3.4 xét thế Thái Dương Hãm (Thân–Tý) và Thái Âm Hãm (Dần–Ngọ) cùng thủ, chiếu hoặc giáp Mệnh khi sạch Tuần/Triệt phản sáng (loại trừ thế Nhật–Nguyệt sáng giáp Sửu/Mùi).',
  },
  {
    excerptId: 'EX-TB-II.20.14',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.14',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.14 (Tinh thần hướng nội / ưa thanh tịnh)',
    topics: ['ban-than'],
    excerptVi:
      'Mục 20.14 nêu tổ hợp Tử–Tham Mão/Dậu gặp Không/Kiếp hoặc Thiên Phủ gặp Tam Không tại Mệnh/Thân theo tinh thần mở là tâm tính ưa thanh tịnh, hướng nội và chú trọng tu dưỡng nội tâm.',
  },

  // --- B. Tài–Điền (16) ---
  {
    excerptId: 'EX-TB-II.7.14-KINH',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.14-KINH',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.14 (Kình Dương cung Điền Trạch — đánh trùng số mục trong bản in 1956)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.14 (Kình Dương tại Điền Trạch, sạch Tuần/Triệt) phân 3 nhánh: Đắc địa Tứ Mộ (trước biến động sau tự dựng vững), Hãm địa (khó giữ lâu bền) và hội Không/Kiếp (rủi ro hao tán nhà đất).',
  },
  {
    excerptId: 'EX-TB-II.7.16',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.16',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.16 (Đà La cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.16 ghi nhận Đà La cư trực tiếp Điền Trạch sạch Tuần/Triệt thường khó thừa hưởng nền nhà đất sẵn từ gia đình, thiên về tự xoay xở chỗ ở riêng.',
  },
  {
    excerptId: 'EX-TB-II.7.17',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.17',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.17 (Hỏa Tinh – Linh Tinh cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.17 phân Hỏa Tinh hoặc Linh Tinh tại Điền Trạch sạch Tuần/Triệt thành 3 nhánh: đồng cung Tham–Vũ Sửu/Mùi (thuận tự gây dựng nhà đất), hội Không/Kiếp (rủi ro hao tán) và đơn cư (xu hướng rời nền cũ tự lập).',
  },
  {
    excerptId: 'EX-TB-II.7.18',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.18',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.18 (Địa Không – Địa Kiếp cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.18 phân cực Địa Không hoặc Địa Kiếp cư trực tiếp Điền Trạch sạch Tuần/Triệt: Đắc địa Tứ Sinh (giao dịch mua nhanh bán nhanh, khó giữ bền) với Hãm địa (khó tích lũy nhà đất sớm).',
  },
  {
    excerptId: 'EX-TB-II.7.20',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.20',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.20 (Thiên Khôi – Thiên Việt cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.20 ghi nhận Thiên Khôi hoặc Thiên Việt cư trực tiếp Điền Trạch sạch Tuần/Triệt/Kình/Kỵ là tín hiệu thuận về điều kiện chỗ ở khang trang, tươm tất.',
  },
  {
    excerptId: 'EX-TB-II.7.28',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.28',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 7.28 (Long Trì – Phượng Các cung Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 7.28 ghi nhận Long Trì hoặc Phượng Các cư trực tiếp Điền Trạch sạch Tuần/Triệt/Kình/Kỵ gắn với không gian sống thoáng rộng, chỉn chu và đẹp mắt.',
  },
  {
    excerptId: 'EX-TB-II.12.16',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.16',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.16 (Hỏa Tinh – Linh Tinh cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.16 phân cực Hỏa Tinh hoặc Linh Tinh cư trực tiếp Tài Bạch sạch Tuần/Triệt: Đắc địa Dần–Ngọ (kiếm nhanh nhưng dễ hao nhanh — hoạnh phát hoạnh phá) với Hãm địa (dòng tiền dễ căng thẳng, khó tích lũy).',
  },
  {
    excerptId: 'EX-TB-II.12.17',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.17',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.17 (Địa Không – Địa Kiếp cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.17 phân cực Địa Không hoặc Địa Kiếp cư trực tiếp Tài Bạch sạch Tuần/Triệt: Đắc địa Tứ Sinh (tăng thu nhanh nhưng biên độ biến động lớn, cần quản trị rủi ro) với Hãm địa (dòng tiền dễ thiếu ổn định).',
  },
  {
    excerptId: 'EX-TB-II.12.20',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.20',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.20 (Tả Phụ – Hữu Bật cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.20 ghi nhận Tả Phụ hoặc Hữu Bật cư trực tiếp Tài Bạch sạch Tuần/Triệt/Kình/Kỵ thuận có người phối hợp, giới thiệu và hỗ trợ trong việc tạo nguồn thu.',
  },
  {
    excerptId: 'EX-TB-II.12.21',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.21',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.21 (Lộc Tồn – Hóa Lộc cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.21 ghi nhận Lộc Tồn hoặc Hóa Lộc (hay Song Lộc đồng cung) cư trực tiếp Tài Bạch sạch Song Hao, Không–Kiếp, Kình/Kỵ và Tuần/Triệt là tín hiệu thuận tạo nguồn thu và tích lũy.',
  },
  {
    excerptId: 'EX-TB-II.12.42',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.42',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.42 (Hóa Lộc – Tang Môn – Đà La cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.42 ghi nhận Hóa Lộc đồng cung Tang Môn và Đà La trực tiếp tại Tài Bạch sạch Tuần/Triệt (không dùng Lộc Tồn vì bất khả thi đồng cung Đà La) là tín hiệu có thể nhận phần thừa hưởng gia tộc.',
  },
  {
    excerptId: 'EX-TB-II.12.44',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.44',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.44 (Lộc – Mã hội chiếu cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.44 xét thế Lộc – Mã hội chiếu (tam hợp hoặc xung chiếu, riêng biệt với trường hợp đồng cung tại mục 12.39) tại Tài Bạch sạch Hao, Không–Kiếp, Kình/Kỵ và Tuần/Triệt: thuận giao thương và mở rộng thị trường xa.',
  },
  {
    excerptId: 'EX-TB-II.12.48',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.48',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.48 (Long Trì – Phượng Các – Mộ cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.48 ghi nhận Long Trì, Phượng Các và Mộ (vòng Tràng Sinh) đồng cung trực tiếp tại Tài Bạch sạch Tuần/Triệt/Kình/Kỵ là tín hiệu thuận kế thừa nền tảng từ thế hệ trước.',
  },
  {
    excerptId: 'EX-TB-II.12.51',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.51',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.51 (Thiên Hình – Thiên Cơ – Thái Tuế cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.51 ghi nhận Thiên Hình, Thiên Cơ và Thái Tuế đồng cung trực tiếp tại Tài Bạch sạch Tuần/Triệt/Kình/Kỵ gắn với sự khéo léo tay nghề kỹ thuật, thuận tạo thu nhập từ chuyên môn.',
  },
  {
    excerptId: 'EX-TB-II.12.55',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.55',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 12.55 (Thiên Không – Địa Kiếp cung Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 12.55 cảnh báo tổ hợp Thiên Không (năm sinh) đồng cung Địa Kiếp (giờ sinh) tại Tài Bạch sạch Tuần/Triệt dễ gặp rủi ro hao hụt mạnh nếu đầu tư mạo hiểm, cần giữ quỹ dự phòng chặt.',
  },
  {
    excerptId: 'EX-TB-II.20.3',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.3',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.3 (Cách tích lũy tài sản)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục 20.3 nêu nhánh xác định: Vũ Khúc Miếu tại Tài Bạch Tứ Mộ phối Thái Âm sáng tọa hoặc chiếu Điền Trạch trong nền Mệnh–Thân–Tài sạch Song Hao, sát tinh và Tuần/Triệt là dấu hiệu thuận tích lũy.',
  },

  // --- C. Quan Lộc (11) ---
  {
    excerptId: 'EX-TB-II.8.21',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.21',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.21 (Thiên Khốc – Thiên Hư cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.21 phân cực Khốc–Hư hội tam phương tứ chính Quan Lộc sạch Tuần/Triệt/Kình/Kỵ: cả hai Đắc (Tý/Ngọ/Mão/Dậu, mạnh suy xét và lập luận) với cả hai Hãm (Thìn/Thân/Dần/Tuất, dễ phiền lòng trở ngại).',
  },
  {
    excerptId: 'EX-TB-II.8.24',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.24',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.24 (Cự Môn – Thiên Đồng – Thiên Hình cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.24 ghi nhận Cự Môn – Thiên Đồng tại Quan Lộc Sửu/Mùi gặp Thiên Hình (đồng cung hoặc hội tam phương tứ chính) nhấn mạnh vai trò người đi trước dìu dắt và quy chuẩn tổ chức.',
  },
  {
    excerptId: 'EX-TB-II.8.25',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.25',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.25 (Thiên Đồng – Thái Âm – Kình Dương tại Quan Lộc Ngọ)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.25 xét Thiên Đồng – Thái Âm – Kình Dương đồng cung trực tiếp tại Quan Lộc Ngọ sạch Tuần/Triệt/Hóa Kỵ: nhấn bản lĩnh vững vàng xử lý bài toán khó trong môi trường áp lực cao.',
  },
  {
    excerptId: 'EX-TB-II.8.27',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.27',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.27 (Cơ–Nguyệt–Đồng–Lương hội Xương–Khúc–Tả–Hữu)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.27 xét Quan Lộc tại Dần/Thân/Thìn/Tuất hội đủ bộ Cơ–Nguyệt–Đồng–Lương và Xương–Khúc–Tả–Hữu trong tam phương tứ chính sạch Tuần/Triệt/Kình/Kỵ: gợi tham khảo lĩnh vực y khoa hoặc giảng dạy.',
  },
  {
    excerptId: 'EX-TB-II.8.35',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.35',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.35 (Xương – Khúc – Tấu – Long – Phượng cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.35 ghi nhận Quan Lộc hội đủ Văn Xương, Văn Khúc, Tấu Thư, Long Trì và Phượng Các trong tam phương tứ chính (ít nhất 1 sao cư trực tiếp) gợi thiên hướng nghệ thuật, âm nhạc và biểu đạt.',
  },
  {
    excerptId: 'EX-TB-II.8.42',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.42',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.42 (Tam Thai – Bát Tọa – Đào Hoa – Hồng Loan cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.42 ghi nhận Quan Lộc có Đào Hoa hoặc Hồng Loan cư trực tiếp và hội đủ bộ Tam Thai – Bát Tọa – Đào Hoa – Hồng Loan sạch Tuần/Triệt/Kình/Kỵ thuận sớm có cơ hội thể hiện năng lực.',
  },
  {
    excerptId: 'EX-TB-II.8.44',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.8.44',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 8.44 (Thiên Lương – Phá Toái đồng cung Quan Lộc)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 8.44 xét Thiên Lương đồng cung Phá Toái tại Quan Lộc (Tỵ/Sửu/Dậu) sạch Tuần/Triệt/Kình/Kỵ gợi sự quyết đoán, xử lý việc khó (không áp dụng cho Phá Quân vì bất khả thi đồng cung Thiên Lương).',
  },
  {
    excerptId: 'EX-TB-II.20.8',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.8',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.8 (Hướng Văn chức)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 20.8 ghi nhận cụm Mệnh–Thân–Quan Lộc (tam phương tứ chính) hội đủ 9 cát tinh Tả–Hữu, Xương–Khúc, Khôi–Việt, Khoa–Quyền–Lộc sạch Tuần/Triệt/Hóa Kỵ thuận cho các vai trò tri thức và quản trị.',
  },
  {
    excerptId: 'EX-TB-II.20.9',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.9',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.9 (Biệt tài về văn nghệ)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 20.9 phân 3 cụm văn tinh xác định trên cụm Mệnh–Thân–Quan Lộc sạch Tuần/Triệt/Hóa Kỵ: Tả–Hữu–Xương–Khúc (viết lách), Tả–Hữu–Long–Phượng–Đào–Hồng–Thai–Tọa (mỹ thuật), Long–Phượng–Xương–Khúc–Tấu–Riêu–Đào–Hồng (âm nhạc).',
  },
  {
    excerptId: 'EX-TB-II.20.12',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.12',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.12 (Hướng Buôn bán)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 20.12 phân 2 nhánh kinh doanh xác định sạch Tuần/Triệt/Hóa Kỵ: Vũ Khúc tại Thiên Di Tứ Mộ (thuận giao thương bên ngoài) hoặc Không/Kiếp Đắc tại Tứ Sinh (nhạy bén buôn bán, cần giữ kỷ luật dòng tiền).',
  },
  {
    excerptId: 'EX-TB-II.20.13',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.20.13',
    sourceLabelVi: TB,
    locatorVi: 'Phần II, mục 20.13 (Chuyên về kỹ nghệ)',
    topics: ['nghe-nghiep'],
    excerptVi:
      'Mục 20.13 phân 2 nhánh kỹ nghệ xác định tại Mệnh/Thân sạch Tuần/Triệt/Kình/Kỵ: Vũ Khúc – Phá Quân tại Tỵ/Hợi hoặc Liêm Trinh – Phá Quân tại Mão, gợi thế mạnh kỹ thuật và chế tác tinh xảo.',
  },

  // --- D. Theo năm (2) ---
  {
    excerptId: 'EX-TB-III.2.2',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.2.2',
    sourceLabelVi: TB,
    locatorVi: 'Phần III, mục 2.2 (Liên hệ giữa Tiểu hạn và Lưu Nguyệt hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Mục III.2.2 nêu nguyên tắc phân tầng: Tiểu hạn 1 năm làm khung nền cho 12 Lưu Nguyệt hạn; nền Tiểu hạn thuận giúp làm dịu tháng trắc trở, ngược lại nền Tiểu hạn bất lợi tiết giảm phần thuận của tháng đẹp.',
  },
  {
    excerptId: 'EX-TB-III.3.2.39',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-III.3.2.39',
    sourceLabelVi: TB,
    locatorVi: 'Phần III, mục 3.2.39 (Tướng Quân nhập hạn)',
    topics: ['theo-nam'],
    excerptVi:
      'Mục III.3.2.39 ghi nhận Tướng Quân cư trực tiếp cung nhập hạn sạch 7 sát tinh và tuyệt đối sạch Tuần/Triệt tạo dấu ấn chủ động, uy tín điều hành (nhấn thêm khi đồng cung Thiên Tướng hoặc Hình–Quốc Ấn); chặn tuyệt đối nhánh Tuần/Triệt.',
  },
];
