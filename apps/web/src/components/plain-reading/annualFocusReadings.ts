import { extractWave3AnnualRules, toWebAnnualFocusNote } from '../../../../../shared/tanBienWave3Rules';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const BRIGHT = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM = new Set(['H', 'Hãm', 'Hãm địa']);
const SAT_BLOCKERS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
]);

export interface AnnualFocusNote extends GroundedReadingNote {
  scopeLabelVi: string;
  targetYear: number;
}

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.trangSinhLabel === name || palace.thaiTueLabel === name) return true;
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

function normalizeLuuStarName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.startsWith('L.') ? `Lưu ${trimmed.slice(2).trimStart()}` : trimmed;
}

function hasLuuStar(palace: WebPalaceViewModel, canonicalName: string): boolean {
  return (palace.luuDongTinh ?? []).some((s) => normalizeLuuStarName(s) === canonicalName);
}

function hasInIndices(
  palaces: readonly WebPalaceViewModel[],
  indices: readonly number[],
  name: string,
): boolean {
  return indices.some((i) => {
    const p = palaces.find((x) => x.branchIndex === i);
    return p ? hasResident(p, name) : false;
  });
}

function isClearOfSat(palace: WebPalaceViewModel, extraBlockers: readonly string[] = []): boolean {
  if (palace.tuanTrung || palace.trietLo) return false;
  for (const b of SAT_BLOCKERS) {
    if (hasResident(palace, b)) return false;
  }
  return !extraBlockers.some((b) => hasResident(palace, b));
}

interface AnnualMajorRuleSpec {
  star: string;
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnessMode: 'bright' | 'dim' | 'any';
  extraBlockers?: readonly string[];
  requireEmptyTamKhong?: boolean;
  meaning: (palace: WebPalaceViewModel) => string;
  cue: string;
  flip: string;
}

const ANNUAL_MAJOR_EXPANSION_RULES: readonly AnnualMajorRuleSpec[] = [
  {
    star: 'Thiên Đồng',
    section: 'III.3.2.3',
    brRef: '3.3',
    branches: ['Dần', 'Thân', 'Tý', 'Mão', 'Tỵ', 'Hợi'],
    brightnessMode: 'bright',
    meaning: () => 'Thiên Đồng (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu thay đổi chỗ ở hoặc công việc theo chiều hướng hanh thông, thuận cho danh vị và tài chính trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả.',
    cue: 'Chủ động chuẩn bị cho một nhịp dịch chuyển hoặc làm mới môi trường sống/làm việc, đặc biệt chú ý giai đoạn nửa sau của chu kỳ hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Đồng ở vị trí sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Hóa Kỵ, Tuần/Triệt; nếu Thiên Đồng rơi Hãm (Ngọ/Dậu/Thìn/Tuất/Sửu/Mùi) thì chuyển sang nhịp trước thuận sau trắc trở; Nam Đẩu tinh thường rõ nét hơn về nửa sau giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Đồng',
    section: 'III.3.2.3',
    brRef: '3.3',
    branches: ['Ngọ', 'Dậu', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnessMode: 'dim',
    meaning: () => 'Thiên Đồng (Nam Đẩu tinh) ở vị trí Hãm khi nhập hạn: nguồn lưu ý vẫn có dấu hiệu thay đổi chỗ ở hoặc công việc nhưng dễ theo nhịp ban đầu thuận lợi về sau gặp vướng mắc, cần thận trọng quản trị chi tiêu và thủ tục pháp lý trong phạm vi cung nhập hạn. Đây là góc nhìn thận trọng tham khảo, không dự báo thất bại hay mất chức.',
    cue: 'Khi thay đổi công việc hoặc kế hoạch trong giai đoạn này, nên kiểm tra kỹ hợp đồng, dòng tiền dự phòng và không vội cam kết lớn ở nửa sau chu kỳ.',
    flip: 'Điều kiện làm đổi lời luận: khác hẳn Thiên Đồng ở vị trí sáng (Miếu/Vượng/Đắc); nếu cung nhập hạn có thêm sát tinh, Hóa Kỵ hoặc Tuần/Triệt thì quy tắc này bị chặn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Vũ Khúc',
    section: 'III.3.2.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Dần', 'Thân', 'Tý', 'Ngọ', 'Mão', 'Dậu'],
    brightnessMode: 'bright',
    meaning: () => 'Vũ Khúc (Bắc Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận tín hiệu thuận cho tài lộc và hiệu quả công việc trong phạm vi cung nhập hạn, tác động thường rõ nét hơn về nửa đầu giai đoạn (mục III.3.1), càng thêm điểm tựa nếu hội Tả–Hữu, Xương–Khúc. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
    cue: 'Ưu tiên triển khai các mục tiêu tài chính, thương mại hoặc đầu việc cần tính kỷ luật ngay từ nửa đầu giai đoạn nhập hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Vũ Khúc sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt; nhánh Vũ Khúc Hãm tại Tỵ/Hợi bị chặn theo rào chắn an toàn nội dung; Bắc Đẩu tinh thường rõ nét hơn về nửa đầu giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thái Dương',
    section: 'III.3.2.5',
    brRef: '3.5',
    branches: ['Tỵ', 'Ngọ', 'Dần', 'Mão', 'Thìn', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Long Trì', 'Thanh Long', 'Thiên Riêu'],
    meaning: () => 'Thái Dương (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và các sao xung phá: nguồn ghi nhận dấu hiệu thuận để mở rộng uy tín và tạo đà phát triển tài chính trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả.',
    cue: 'Tận dụng lợi thế minh bạch, chủ động chia sẻ năng lực và mở rộng mạng lưới công việc, đặc biệt chú trọng giai đoạn nửa sau của chu kỳ hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thái Dương sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt, Long Trì, Thanh Long, Thiên Riêu; nhánh Thái Dương Hãm (Thân/Dậu/Tuất/Hợi/Tý) bị chặn theo rào chắn an toàn nội dung; Nam Đẩu tinh rõ hơn nửa sau giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Cơ',
    section: 'III.3.2.6',
    brRef: '3.6',
    branches: ['Thìn', 'Tuất', 'Mão', 'Dậu', 'Tỵ', 'Thân', 'Tý', 'Ngọ', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Thương', 'Thiên Sứ', 'Tang Môn', 'Thiên Khốc', 'Thiên Hư', 'Quả Tú'],
    meaning: () => 'Thiên Cơ (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và các sao xung phá: nguồn ghi nhận dấu hiệu thuận cho hoạt động kinh doanh, điều phối công việc và gặp người hỗ trợ trong phạm vi cung nhập hạn (càng rõ thêm nếu gặp Lộc Tồn hoặc Hóa Lộc), nổi bật hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả.',
    cue: 'Chú trọng kế hoạch tổ chức, tối ưu quy trình hoặc mở rộng hợp tác thương mại, đồng thời tận dụng sự cố vấn từ người có kinh nghiệm.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Cơ sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt, Thiên Thương, Thiên Sứ, Tang Môn, Thiên Khốc, Thiên Hư, Quả Tú; nhánh Thiên Cơ Hãm (Dần/Hợi) bị chặn theo rào chắn an toàn nội dung; Nam Đẩu tinh rõ hơn nửa sau giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Phủ',
    section: 'III.3.2.7',
    brRef: '3.7',
    branches: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
    brightnessMode: 'any',
    extraBlockers: ['Thiên Không'],
    requireEmptyTamKhong: true,
    meaning: () => 'Thiên Phủ (Nam Đẩu tinh) nhập hạn khi sạch Tam Không và sát tinh: nguồn ví như kho tài lộc ổn định, thuận cho việc tích lũy, củng cố vị thế và mở rộng nguồn lực trong phạm vi cung nhập hạn (càng rõ thêm nếu hội Khoa, Quyền, Lộc), rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm tài sản.',
    cue: 'Tập trung tích lũy tài sản bền vững, giữ kỷ luật ngân sách và xây dựng nền tảng công việc dài hạn trong phạm vi cung nhập hạn.',
    flip: 'Điều kiện làm đổi lời luận: Thiên Phủ không có Hãm địa nhưng điều kiện cốt lõi là xa lánh Tam Không (Tuần, Triệt, Địa Không, Thiên Không); nếu cung nhập hạn gặp bất kỳ sao Không nào hoặc sát tinh thì cách đọc thuận bị chặn hoàn toàn; Nam Đẩu tinh rõ nét hơn về nửa sau giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thái Âm',
    section: 'III.3.2.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Thân', 'Tý', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Long Trì', 'Thiên Hình'],
    meaning: () => 'Thái Âm (Bắc Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu thuận cho tích lũy tài chính, chuyện nhà đất, uy tín và tin vui gia đạo trong phạm vi cung nhập hạn, rõ nét hơn về nửa đầu giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm mua tậu hay hỉ sự.',
    cue: 'Có thể tận dụng nửa đầu giai đoạn để rà soát kế hoạch tài chính, tích lũy nhà ở hoặc vun đắp chuyện gia đình trong phạm vi cung nhập hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thái Âm sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Long Trì, Thiên Hình, Tuần/Triệt; nhánh Thái Âm Hãm (Dần/Mão/Thìn/Tỵ/Ngọ) bị chặn theo rào chắn an toàn nội dung; Bắc Đẩu tinh rõ nét hơn về nửa đầu giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Tham Lang',
    section: 'III.3.2.9',
    brRef: '3.9',
    branches: ['Sửu', 'Mùi', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Riêu', 'Bạch Hổ'],
    meaning: () => 'Tham Lang (Bắc Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và các sao xung phá: nguồn ghi nhận dấu hiệu thuận cho tiến độ công việc và cơ hội tài chính bất ngờ trong phạm vi cung nhập hạn (nhấn mạnh thêm khi nhập hạn tại Tứ Mộ Thìn/Tuất/Sửu/Mùi), rõ nét hơn về nửa đầu giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả.',
    cue: 'Chủ động nắm bắt cơ hội thương mại hoặc giao tiếp mở rộng trong nửa đầu chu kỳ, đi kèm kiểm soát rủi ro và kỷ luật cá nhân rõ ràng.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Tham Lang sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Thiên Riêu, Bạch Hổ, Tuần/Triệt; nhánh Tham Lang Hãm bị chặn theo rào chắn an toàn nội dung; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Cự Môn',
    section: 'III.3.2.10',
    brRef: '3.10',
    branches: ['Mão', 'Dậu', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Hợi'],
    brightnessMode: 'bright',
    extraBlockers: ['Tang Môn'],
    meaning: (p) => {
      const hoiLoc = p.branchVi === 'Hợi' && (hasResident(p, 'Lộc Tồn') || hasResident(p, 'Hóa Lộc'))
        ? ' Riêng tại chi Hợi gặp Lộc, nguồn nhắc thêm nên giữ mục tiêu thực tế thay vì ôm đồm quá sức.'
        : '';
      return `Cự Môn (Bắc Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu thuận cho khả năng trình bày, thuyết phục và triển khai mưu sự trong phạm vi cung nhập hạn, rõ nét hơn về nửa đầu giai đoạn (mục III.3.1).${hoiLoc} Đây là diễn ý tham khảo, không bảo đảm kết quả.`;
    },
    cue: 'Phát huy thế mạnh lập luận, thương lượng và trình bày minh bạch trong nửa đầu giai đoạn; riêng nếu nhập hạn tại Hợi có Lộc thì nên chia nhỏ mốc mục tiêu để tránh quá tải.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Cự Môn sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tang Môn, Tuần/Triệt; nhánh Cự Môn Hãm (Thìn/Tuất/Sửu/Mùi/Tỵ) bị chặn theo rào chắn an toàn nội dung; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Lương',
    section: 'III.3.2.12',
    brRef: '3.12',
    branches: ['Ngọ', 'Thìn', 'Tuất', 'Tý', 'Mão', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    meaning: () => 'Thiên Lương (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận tính chất che chở, giảm nhẹ vướng mắc và thuận cho công việc cũng như gặp người hỗ trợ khi khó khăn trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm tránh mọi rủi ro.',
    cue: 'Duy trì cách làm việc chuẩn mực, thiện chí và chủ động nhờ sự cố vấn từ người có kinh nghiệm khi xử lý điểm nghẽn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Lương sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt; nhánh Hãm bị chặn do lỗi in bản số hóa và rào chắn an toàn nội dung; Nam Đẩu tinh rõ hơn nửa sau giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Phá Quân',
    section: 'III.3.2.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Thìn', 'Tuất'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Hình', 'Thái Tuế', 'Quả Tú', 'Phục Binh', 'Thiên Riêu'],
    meaning: () => 'Phá Quân (Bắc Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và các sao xung phá: nguồn ghi nhận dấu hiệu thuận cho sự đổi mới về công việc và tài chính trong phạm vi cung nhập hạn (càng nổi bật nếu hội Xương, Khúc, Khôi, Việt), rõ nét hơn về nửa đầu giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả.',
    cue: 'Phù hợp để chủ động cải tổ phương án cũ hoặc tạo bước ngoặt công việc trong nửa đầu chu kỳ, đi kèm phương án dự phòng rõ ràng.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Phá Quân sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Thiên Hình, Thái Tuế, Quả Tú, Phục Binh, Thiên Riêu, Tuần/Triệt; nhánh Phá Quân Hãm bị chặn theo rào chắn an toàn nội dung; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn (mục III.3.1); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
];

/**
 * Sibling Part III decade/annual focus-star readings (III.3.2.11 Thiên Tướng, III.3.2.13 Thất Sát bright).
 * Never alters annualScopeReading() and never wires missing III.3.2.16–18 or blocked Hãm Thất Sát clauses.
 */
export function annualFocusReadings(bundle: WebFullBundle): AnnualFocusNote[] {
  const sheet = bundle.activeSheet;
  const year = sheet.luuNienSummary;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
      !year || !Number.isInteger(year.targetYear) || year.activeDaiHanPalaceBranch == null) {
    return [];
  }

  const palaces = sheet.palacesByBranch;
  const decade = palaces.find((p) => p.branchIndex === year.activeDaiHanPalaceBranch);
  const annual = palaces.find((p) => p.branchIndex === year.tieuHanPalaceBranch);
  if (!decade || !annual) return [];

  const targets: Array<{ scopeLabelVi: string; palace: WebPalaceViewModel }> =
    decade.branchIndex === annual.branchIndex
      ? [{ scopeLabelVi: `Đại hạn và Tiểu hạn năm ${year.targetYear}`, palace: annual }]
      : [
          { scopeLabelVi: `Đại hạn (nền 10 năm đang xét năm ${year.targetYear})`, palace: decade },
          { scopeLabelVi: `Tiểu hạn năm ${year.targetYear}`, palace: annual },
        ];

  const out: AnnualFocusNote[] = [];
  const seen = new Set<string>();
  const push = (note: AnnualFocusNote) => {
    const key = `${note.scopeLabelVi}|${note.section}|${note.palace}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(note);
    }
  };

  for (const { scopeLabelVi, palace } of targets) {
    if (!isClearOfSat(palace)) continue;

    // 1. Major-star Part III rules (strictly direct-resident only — NEVER on VCD!)
    if (!palace.voChinhDieu) {
      const tt = palace.majorStars.find((s) => s.name === 'Thiên Tướng');
      if (tt && !(hasResident(palace, 'Thiên Khôi') && hasResident(palace, 'Thiên Hình'))) {
        const brRaw = tt.brightness ?? '';
        const brVi = formatBrightnessVi(tt.brightness);
        if (BRIGHT.has(brRaw)) {
          push({
            scopeLabelVi,
            targetYear: year.targetYear,
            term: 'Thiên Tướng',
            section: 'III.3.2.11',
            palace: palace.palaceName,
            condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ ${brVi}`,
            placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thiên Tướng'])}`,
            flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn gặp Tuần, Triệt (cũng làm đổi nhịp nửa đầu/nửa sau theo mục III.3.1), Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ hoặc bộ Thiên Khôi – Thiên Hình đồng cung thì cách đọc này bị chặn; vị trí Hãm tại Mão/Dậu đổi sắc thái; không áp dụng khi sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái.',
            meaning: 'Thiên Tướng (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn nhận xét thuận nhịp cho việc mưu sự trong phạm vi cung nhập hạn, tác động rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả hay tài lộc.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.11.',
          });
        } else if (DIM.has(brRaw) && ['Mão', 'Dậu'].includes(palace.branchVi)) {
          push({
            scopeLabelVi,
            targetYear: year.targetYear,
            term: 'Thiên Tướng',
            section: 'III.3.2.11',
            palace: palace.palaceName,
            condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ Hãm`,
            placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thiên Tướng'])}`,
            flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Thiên Tướng Hãm nhập hạn gặp thêm sát tinh (Kình/Đà/Hỏa/Linh/Không/Kiếp), Hóa Kỵ, Tuần/Triệt hoặc bộ Thiên Khôi – Thiên Hình thì mức trở ngại đổi hẳn nên quy tắc này bị chặn; khác với vị trí Miếu/Vượng/Đắc; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
            meaning: 'Thiên Tướng ở vị trí Hãm khi nhập hạn nhưng chưa gặp sát tinh, Tuần/Triệt hay Khôi–Hình đồng cung: nguồn nhận xét không đáng lo ngại khi giữ nhịp thận trọng trong phạm vi cung nhập hạn (Nam Đẩu tinh thường rõ hơn về nửa sau giai đoạn theo mục III.3.1). Đây là diễn ý có điều kiện, không dự báo biến cố.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ Hãm tại phần II mục 3.11.',
          });
        }
      }

      const ts = palace.majorStars.find((s) => s.name === 'Thất Sát');
      if (
        ts &&
        BRIGHT.has(ts.brightness ?? '') &&
        !hasResident(palace, 'Đại Hao') &&
        !hasResident(palace, 'Tiểu Hao') &&
        !hasResident(palace, 'Thiên Hình')
      ) {
        const brVi = formatBrightnessVi(ts.brightness);
        const danThanNote = ['Dần', 'Thân'].includes(palace.branchVi)
          ? ' Tại vị trí Dần/Thân, nguồn nhấn thêm tiến độ xử lý việc trọng tâm có phần nhanh hơn.'
          : '';
        push({
          scopeLabelVi,
          targetYear: year.targetYear,
          term: 'Thất Sát',
          section: 'III.3.2.13',
          palace: palace.palaceName,
          condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thất Sát độ ${brVi}`,
          placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thất Sát'])}`,
          flipConditionVi: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thất Sát ở vị trí sáng (Miếu/Vượng/Đắc); vị trí Hãm (Mão/Dậu/Thìn/Tuất) bị chặn không diễn giải; đồng thời bị chặn nếu cung nhập hạn có Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ, Đại/Tiểu Hao, Thiên Hình hoặc Tuần/Triệt; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          meaning: `Thất Sát (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh, Song Hao, Thiên Hình và Tuần/Triệt: nguồn nhận xét thuận cho việc giữ hòa khí và xử lý việc trọng tâm trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn (mục III.3.1).${danThanNote} Đây là diễn ý tham khảo, không bảo đảm diễn biến xảy ra.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.13, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.13.',
        });
      }

      // III.3.2.1 Tử Vi: hội Khôi–Việt trong tam phương tứ chính (ưu tiên) vs nhóm chi giảm lực (Tỵ/Hợi/Mão/Dậu)
      const tv = palace.majorStars.find((s) => s.name === 'Tử Vi');
      if (tv && !hasResident(palace, 'Thiên Không')) {
        const idx = palace.branchIndex;
        const tamPhuong = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
        const hasKhoiViet =
          hasInIndices(palaces, tamPhuong, 'Thiên Khôi') &&
          hasInIndices(palaces, tamPhuong, 'Thiên Việt');
        const brVi = formatBrightnessVi(tv.brightness);
        if (hasKhoiViet) {
          push({
            scopeLabelVi,
            targetYear: year.targetYear,
            term: 'Tử Vi – Khôi Việt',
            section: 'III.3.2.1',
            palace: palace.palaceName,
            condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Tử Vi hội Thiên Khôi và Thiên Việt`,
            placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Tử Vi'])}`,
            flipConditionVi: 'Điều kiện làm đổi lời luận: cần Tử Vi cư trực tiếp cung nhập hạn và hội đủ Thiên Khôi, Thiên Việt ở tam phương tứ chính; nếu thiếu một sao, rơi vào cung gặp Tam Không/Kình/Đà/Kiếp/Kỵ hoặc Tuần/Triệt thì quy tắc này bị chặn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
            practicalCueVi: 'Có thể chủ động chuẩn bị hồ sơ năng lực, kết nối quý nhân chuyên môn và tranh thủ các mốc đàm phán quan trọng trong phạm vi cung nhập hạn.',
            meaning: 'Tử Vi nhập hạn hội hợp Thiên Khôi và Thiên Việt, sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu thuận cho việc tạo dựng uy tín và giữ lợi thế khi xử lý cạnh tranh hoặc thương lượng trong phạm vi cung nhập hạn. Đây là diễn ý tham khảo, không bảo đảm kết quả thắng lợi.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.1, 2.1 và 3.1; đối chiếu phần II mục 3.1.',
          });
        } else if (['Tỵ', 'Hợi', 'Mão', 'Dậu'].includes(palace.branchVi)) {
          push({
            scopeLabelVi,
            targetYear: year.targetYear,
            term: 'Tử Vi',
            section: 'III.3.2.1',
            palace: palace.palaceName,
            condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Tử Vi${brVi ? ` độ ${brVi}` : ''}`,
            placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Tử Vi'])}`,
            flipConditionVi: 'Điều kiện làm đổi lời luận: tại Tỵ/Hợi/Mão/Dậu nguồn nêu Tử Vi giảm bớt vẻ rực rỡ so với Ngọ/Dần/Thân/Thìn/Tuất; nếu hội thêm Thiên Khôi – Thiên Việt thì đổi sang nhánh thuận; nếu gặp Tam Không, Địa Kiếp, Kình/Đà, Hóa Kỵ hoặc Tuần/Triệt thì bị chặn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
            practicalCueVi: 'Trong giai đoạn nhập hạn tại cung có Tử Vi ở nhóm chi giảm lực, ưu tiên giữ nhịp ổn định và củng cố nền tảng hiện có thay vì mở rộng rủi ro đột ngột.',
            meaning: 'Tử Vi vốn không rơi Hãm nhưng khi nhập hạn tại Tỵ, Hợi, Mão hoặc Dậu, nguồn ghi nhận sắc thái thuận lợi có phần tiết chế, công việc và tài chính thiên về nhịp bình thường hơn là bứt phá. Đây là góc nhìn tham khảo theo phạm vi cung nhập hạn, không ấn định giới hạn thành quả.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.1, 2.1 và 3.1; đối chiếu phần II mục 3.1.',
          });
        }
      }

      // Expanded bright/clear major-star Part III rules (III.3.2.3–10, 3.2.12, 3.2.14)
      for (const rule of ANNUAL_MAJOR_EXPANSION_RULES) {
        const resident = palace.majorStars.find((s) => s.name === rule.star);
        if (!resident || !rule.branches.includes(palace.branchVi)) continue;
        const brRaw = resident.brightness ?? '';
        const brVi = formatBrightnessVi(resident.brightness);
        if (rule.brightnessMode === 'bright' && !BRIGHT.has(brRaw)) continue;
        if (rule.brightnessMode === 'dim' && !DIM.has(brRaw)) continue;
        if (rule.requireEmptyTamKhong && (palace.tamKhongTypes?.length ?? 0) > 0) continue;
        if (rule.extraBlockers?.some((b) => hasResident(palace, b))) continue;
        push({
          scopeLabelVi,
          targetYear: year.targetYear,
          term: rule.star,
          section: rule.section,
          palace: palace.palaceName,
          condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${rule.star}${brVi ? ` độ ${brVi}` : ''}`,
          placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, [rule.star])}`,
          flipConditionVi: rule.flip,
          practicalCueVi: rule.cue,
          meaning: rule.meaning(palace),
          source: `Tử Vi Đẩu Số Tân Biên, phần III mục ${rule.section.replace(/^III\./, '')}, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục ${rule.brRef}.`,
        });
      }
    }

    // 2. Minor-star & Tứ Hóa Part III rules (do NOT require non-VCD; strictly zero III.3.2.16–18!)
    const idx = palace.branchIndex;
    const opp = [(idx + 6) % 12];
    const tamHop = [(idx + 4) % 12, (idx + 8) % 12];
    const tamPhuong = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];

    // III.3.2.20 Lộc Tồn
    if (
      ['Dần', 'Mão', 'Tỵ', 'Ngọ', 'Thân', 'Dậu', 'Hợi', 'Tý'].includes(palace.branchVi) &&
      hasResident(palace, 'Lộc Tồn') &&
      !hasResident(palace, 'Thái Tuế')
    ) {
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Lộc Tồn',
        section: 'III.3.2.20',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Lộc Tồn cư trực tiếp`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Lộc Tồn'])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn có Địa Không, Địa Kiếp, Thái Tuế, sát tinh khác hoặc Tuần/Triệt thì quy tắc này bị chặn; nếu Hóa Lộc đồng cung thay vì xung/hợp chiếu thì nguồn lưu ý lực thuận dịu bớt; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Ưu tiên củng cố nguồn thu chính, rà soát cơ hội giao dịch hoặc tích lũy dài hạn trong nửa đầu giai đoạn hạn.',
        meaning: 'Lộc Tồn (Bắc Đẩu tinh) cư trực tiếp cung nhập hạn khi sạch Không–Kiếp, Thái Tuế và Tuần/Triệt: nguồn ghi nhận dấu hiệu thuận cho dòng tiền, tích lũy và tiến độ công việc trong phạm vi cung nhập hạn (càng rõ thêm khi có Thiên Mã hoặc Hóa Lộc xung/hợp chiếu). Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.20, 2.1 và 3.1; đối chiếu phần II mục 3.20.',
      });
    }

    // III.3.2.22 Văn Xương / Văn Khúc Đắc địa
    if (
      ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
      !hasResident(palace, 'Mộc Dục') &&
      (hasResident(palace, 'Văn Xương') || hasResident(palace, 'Văn Khúc'))
    ) {
      const stars = [
        ...(hasResident(palace, 'Văn Xương') ? ['Văn Xương'] : []),
        ...(hasResident(palace, 'Văn Khúc') ? ['Văn Khúc'] : []),
      ];
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: stars.join(' – '),
        section: 'III.3.2.22',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${stars.join(' và ')} ở vị trí Đắc địa`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, stars)}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: chỉ áp dụng tại nhóm chi Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) và sạch sát tinh, Hóa Kỵ, Mộc Dục, Tuần/Triệt; ở chi Hãm hoặc gặp Mộc Dục, sát tinh thì bị chặn; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Thuận lợi để tập trung hoàn thiện văn bằng, hồ sơ chuyên môn, báo cáo hoặc kế hoạch đòi hỏi tư duy trình bày mạch lạc.',
        meaning: 'Văn Xương / Văn Khúc ở vị trí Đắc địa khi nhập hạn, sạch sát tinh và Hóa Kỵ: nguồn ghi nhận dấu hiệu thuận cho học tập, thi cử, viết lách và mưu sự trong phạm vi cung nhập hạn (rõ thêm nếu Văn Khúc đồng cung Vũ Khúc). Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.22 và 3.1; đối chiếu phần II mục 3.17.',
      });
    }

    // III.3.2.25 Hóa Lộc
    if (hasResident(palace, 'Hóa Lộc')) {
      const host = [...palace.majorStars, ...palace.minorStars].find(
        (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
      );
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Hóa Lộc',
        section: 'III.3.2.25',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Hóa Lộc${host && host.name !== 'Hóa Lộc' ? ` (gắn với ${host.name})` : ''}`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, [host?.name ?? 'Hóa Lộc'])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn có sát tinh, Hóa Kỵ hoặc Tuần/Triệt thì cách đọc này bị chặn; nguồn lưu ý Hóa Lộc nhập hạn gặp Lộc Tồn chiếu thuận hơn đồng cung; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Chủ động khai thác các đầu việc tạo doanh thu thực tế hoặc nâng chất lượng sản phẩm dịch vụ trong phạm vi cung nhập hạn.',
        meaning: 'Hóa Lộc cư trực tiếp cung nhập hạn khi sạch sát tinh và Tuần/Triệt: nguồn ghi nhận tính chất giảm nhẹ vướng mắc và tạo đà thuận cho tài chính, công việc trong phạm vi cung nhập hạn (càng rõ thêm nếu gặp Lộc Tồn xung/hợp chiếu hoặc đồng cung Tham Lang, Vũ Khúc). Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.25; đối chiếu phần II mục 3.23.',
      });
    }

    // III.3.2.27 Hóa Khoa
    if (hasResident(palace, 'Hóa Khoa')) {
      const host = [...palace.majorStars, ...palace.minorStars].find(
        (s) => s.name === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Khoa',
      );
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Hóa Khoa',
        section: 'III.3.2.27',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Hóa Khoa${host && host.name !== 'Hóa Khoa' ? ` (gắn với ${host.name})` : ''}`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, [host?.name ?? 'Hóa Khoa'])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn có sát tinh hoặc Tuần/Triệt thì quy tắc này bị chặn; không diễn giải sang cam kết sức khỏe hay y tế; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Thuận để đầu tư học sâu, thi chứng chỉ, công bố công trình hoặc xử lý các vấn đề cần lập luận và uy tín chuyên môn.',
        meaning: 'Hóa Khoa cư trực tiếp cung nhập hạn khi sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu hỗ trợ giải tỏa vướng mắc, thuận cho học vấn, thi cử và uy tín chuyên môn trong phạm vi cung nhập hạn (càng rõ nếu hội Khôi–Việt, Xương–Khúc). Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.27; đối chiếu phần II mục 3.25.',
      });
    }

    // III.3.2.34 Long Trì – Phượng Các (co-resident or opposite)
    const hasLong = hasResident(palace, 'Long Trì');
    const hasPhuong = hasResident(palace, 'Phượng Các');
    const longPhuongMatch =
      (hasLong && hasPhuong) ||
      (hasLong && hasInIndices(palaces, opp, 'Phượng Các')) ||
      (hasPhuong && hasInIndices(palaces, opp, 'Long Trì'));
    if (
      longPhuongMatch &&
      !hasResident(palace, 'Điếu Khách') &&
      !hasResident(palace, 'Thai') &&
      !hasResident(palace, 'Thai Phụ')
    ) {
      const residentStars = [
        ...(hasLong ? ['Long Trì'] : []),
        ...(hasPhuong ? ['Phượng Các'] : []),
      ];
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Long Trì – Phượng Các',
        section: 'III.3.2.34',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) hội Long Trì – Phượng Các`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, residentStars)}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn gặp Địa Không, Địa Kiếp, Điếu Khách, sát tinh khác, Thai, Thai Phụ hoặc Tuần/Triệt thì quy tắc này bị chặn theo rào chắn an toàn nội dung; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Tận dụng nhịp tích cực này để hoàn thiện các đầu việc gắn với không gian sống, gia đình hoặc sự kiện đối ngoại quan trọng.',
        meaning: 'Long Trì – Phượng Các hội tại cung nhập hạn khi sạch sát tinh, Điếu Khách và Tuần/Triệt: nguồn ghi nhận sắc thái tin vui trong nhà hoặc nhịp thuận trong công việc thuộc phạm vi cung nhập hạn. Đây là diễn ý tham khảo, không dự báo kết hôn hay hỉ sự cố định.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.34; đối chiếu phần II mục 3.33.',
      });
    }

    // III.3.2.38 Tam Thai – Bát Tọa (direct + same or tam phương tứ chính)
    const hasThai = hasResident(palace, 'Tam Thai');
    const hasToa = hasResident(palace, 'Bát Tọa');
    const thaiToaMatch =
      (hasThai && hasToa) ||
      (hasThai && hasInIndices(palaces, tamPhuong, 'Bát Tọa')) ||
      (hasToa && hasInIndices(palaces, tamPhuong, 'Tam Thai'));
    if (thaiToaMatch) {
      const residentStars = [
        ...(hasThai ? ['Tam Thai'] : []),
        ...(hasToa ? ['Bát Tọa'] : []),
      ];
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Tam Thai – Bát Tọa',
        section: 'III.3.2.38',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) hội Tam Thai – Bát Tọa`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, residentStars)}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: cần đủ cặp Tam Thai và Bát Tọa hội tại cung nhập hạn (một sao cư trực tiếp, sao còn lại đồng cung hoặc hội chiếu tam phương tứ chính); nếu thiếu một sao hoặc cung gặp sát tinh, Tuần/Triệt thì quy tắc này bị chặn; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Chú trọng xây dựng tác phong đĩnh đạc và giữ sự nhất quán trong các đầu việc đang đảm nhận.',
        meaning: 'Tam Thai – Bát Tọa hội tại cung nhập hạn khi sạch sát tinh và Tuần/Triệt: nguồn ghi nhận dấu hiệu thuận cho vị thế và nguồn lực trong phạm vi cung nhập hạn. Đây là phụ tinh bổ trợ mang tính tham khảo, không bảo đảm danh chức hay thu nhập.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.38; đối chiếu phần II mục 3.34.',
      });
    }

    // III.3.2.43 Thiên Mã (Tứ Sinh; outer isClearOfSat(palace) at loop entry already blocks Tuần/Triệt and all 6 sát tinh incl. Địa Không, Địa Kiếp, Đà La + Hóa Kỵ; additionally clean of Thái Tuế / Thiên Hình / Tuyệt)
    if (
      ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
      hasResident(palace, 'Thiên Mã') &&
      !hasResident(palace, 'Thái Tuế') &&
      !hasResident(palace, 'Thiên Hình') &&
      !hasResident(palace, 'Tuyệt')
    ) {
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Thiên Mã',
        section: 'III.3.2.43',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Mã cư trực tiếp`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thiên Mã'])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn có Thiên Mã gặp Địa Không, Địa Kiếp, Thái Tuế, Đà La, Thiên Hình, Tuyệt, Tuần hoặc Triệt thì toàn bộ các nhánh rủi ro cực đoan bị chặn tuyệt đối; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Chủ động chuẩn bị kế hoạch di chuyển, công tác xa hoặc chuyển đổi vai trò công việc có lộ trình rõ ràng.',
        meaning: 'Thiên Mã cư trực tiếp cung nhập hạn khi sạch sát tinh, Thiên Hình, Tuyệt và Tuần/Triệt: nguồn ghi nhận tín hiệu dịch chuyển, thay đổi chỗ ở, công việc hoặc đi xa trong phạm vi cung nhập hạn (càng thuận nếu đi cùng Tử Vi hoặc Thiên Phủ). Đây là diễn ý tham khảo, không bảo đảm kết quả dịch chuyển.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.43; đối chiếu phần II mục 3.30.',
      });
    }

    // III.3.2.44 Thai Phụ – Phong Cáo (always 4 palaces apart in tam hợp)
    const hasThaiPhu = hasResident(palace, 'Thai Phụ');
    const hasPhongCao = hasResident(palace, 'Phong Cáo');
    const thaiCaoMatch =
      (hasThaiPhu && hasInIndices(palaces, tamHop, 'Phong Cáo')) ||
      (hasPhongCao && hasInIndices(palaces, tamHop, 'Thai Phụ'));
    if (thaiCaoMatch) {
      const residentStar = hasThaiPhu ? 'Thai Phụ' : 'Phong Cáo';
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Thai Phụ – Phong Cáo',
        section: 'III.3.2.44',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${residentStar} hội tam hợp Thai Phụ – Phong Cáo`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, [residentStar])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: Thai Phụ và Phong Cáo luôn cách nhau 4 cung (tam hợp), không bao giờ đồng cung; quy tắc bị chặn nếu cung nhập hạn gặp sát tinh hoặc Tuần/Triệt; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Phù hợp để hoàn thiện hồ sơ chứng nhận, khen thưởng hoặc chuẩn hóa kết quả công việc.',
        meaning: 'Bộ Thai Phụ – Phong Cáo hội tại cung nhập hạn khi sạch sát tinh và Tuần/Triệt: nguồn ghi nhận điểm cộng nhỏ về uy tín, bằng cấp hoặc sự ghi nhận trong phạm vi cung nhập hạn. Đây là phụ tinh bổ trợ tham khảo, không bảo đảm chức vụ.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.44; đối chiếu phần II mục 3.38.',
      });
    }

    // III.3.2.45 Thiên Giải hoặc Địa Giải (always adjacent, never co-resident; strictly distinct from Giải Thần)
    const giaiStar = hasResident(palace, 'Thiên Giải')
      ? 'Thiên Giải'
      : hasResident(palace, 'Địa Giải')
        ? 'Địa Giải'
        : null;
    if (giaiStar) {
      push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: giaiStar,
        section: 'III.3.2.45',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${giaiStar} cư trực tiếp`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, [giaiStar])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: Thiên Giải và Địa Giải luôn đứng liền kề nhau nên xét từng sao cư trực tiếp; quy tắc mang tính trợ lực nhẹ và bị chặn nếu cung gặp sát tinh hoặc Tuần/Triệt; tuyệt đối không đồng nhất với Giải Thần (mục III.3.2.46 bị chặn); không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Khi gặp vướng mắc trong phạm vi cung nhập hạn, giữ bình tĩnh tháo gỡ từng bước thay vì phản ứng vội vàng.',
        meaning: 'Thiên Giải hoặc Địa Giải cư trực tiếp cung nhập hạn: nguồn ghi nhận tính chất hóa giải và làm dịu trở ngại trong phạm vi cung nhập hạn. Đây là phụ tinh bổ trợ tham khảo, không bảo đảm loại bỏ hoàn toàn rủi ro.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.45; đối chiếu phần II mục 3.47.',
      });
    }
  }

  // Part III.4 — 5 verified clean dynamic-star (Sao lưu động) rules on palace.luuDongTinh.
  // Strictly blocks III.4.2 (Lưu Thiên Khốc/Hư) and fatalistic Lưu Tang Môn / Lưu Bạch Hổ / Lưu Kình–Đà clauses.
  const luuScope = `Sao lưu động năm ${year.targetYear} (${year.yearCanChiVi})`;

  // III.4.1 Lưu Thái Tuế focus palace
  const luuThaiTuePalace = palaces.find((p) => hasLuuStar(p, 'Lưu Thái Tuế'));
  if (luuThaiTuePalace) {
    push({
      scopeLabelVi: luuScope,
      targetYear: year.targetYear,
      term: 'Lưu Thái Tuế',
      section: 'III.4.1',
      palace: luuThaiTuePalace.palaceName,
      condition: `Năm ${year.targetYear} (${year.yearCanChiVi}), Lưu Thái Tuế đi vào cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi})`,
      placementVi: `${luuScope} — Lưu Thái Tuế nhập cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi})`,
      flipConditionVi: 'Điều kiện làm đổi lời luận: đổi năm xem hạn làm Lưu Thái Tuế dịch sang cung chi mới và đổi chủ đề trọng tâm của năm; không dùng đoạn đánh giá chung chưa định lượng và chặn tuyệt đối các nhánh Lưu Tang Môn, Lưu Bạch Hổ; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Ưu tiên theo dõi các quyết định, kế hoạch và thay đổi lớn thuộc chủ đề cung ${luuThaiTuePalace.palaceName} trong năm đang xét.`,
      meaning: `Lưu Thái Tuế năm ${year.targetYear} đi vào cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi}): nguồn ghi nhận các diễn biến đáng chú ý trong năm thường xoay quanh chủ đề của cung chứa Lưu Thái Tuế (song hành cùng cung Tiểu hạn và nền Đại hạn 10 năm). Đây là phạm vi cần quan tâm theo năm, chưa tự kết luận thuận hay bất lợi.`,
      source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.1 (L15917–15920, L15930–15933).',
    });
  }

  // III.4.3 Lưu Lộc Tồn — mutually exclusive steady (hội Lộc/Mã) vs friction (gặp Không–Kiếp/Song Hao), blocked by Tuần/Triệt
  const luuLocPalace = palaces.find((p) => hasLuuStar(p, 'Lưu Lộc Tồn'));
  if (luuLocPalace && !luuLocPalace.tuanTrung && !luuLocPalace.trietLo) {
    const drainStars = (['Địa Không', 'Địa Kiếp', 'Đại Hao', 'Tiểu Hao'] as const).filter((s) =>
      hasResident(luuLocPalace, s),
    );
    const natalBoostStars = (['Lộc Tồn', 'Thiên Mã'] as const).filter((s) =>
      hasResident(luuLocPalace, s),
    );
    const hasLocBlockers =
      (['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Hóa Kỵ'] as const).some((s) => hasResident(luuLocPalace, s)) ||
      (['Lưu Kình Dương', 'Lưu Đà La'] as const).some((s) => hasLuuStar(luuLocPalace, s));

    if (drainStars.length > 0) {
      push({
        scopeLabelVi: luuScope,
        targetYear: year.targetYear,
        term: 'Lưu Lộc Tồn – Không Kiếp/Song Hao',
        section: 'III.4.3',
        palace: luuLocPalace.palaceName,
        condition: `Năm ${year.targetYear}, Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) gặp ${drainStars.join(', ')} đồng cung`,
        placementVi: `${luuScope} — Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${drainStars.join(', ')}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: khi bỏ Không/Kiếp/Song Hao và có Lộc Tồn hoặc Thiên Mã cố định đồng cung sạch sát tinh thì đảo hẳn sang nhánh thuận (mục III.4.3); Tuần Trung hoặc Triệt Lộ chặn quy tắc này; đổi Can năm xem hạn làm Lưu Lộc Tồn rời sang cung khác; các nhánh Lưu Kình Dương, Lưu Đà La mang sắc thái cực đoan bị chặn tuyệt đối; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Đặt hạn mức chi tiêu rõ ràng, giữ quỹ dự phòng và kiểm tra kỹ điều khoản tài chính trước khi giải ngân lớn trong lĩnh vực gắn với cung này.',
        meaning: `Lưu Lộc Tồn gặp ${drainStars.join(', ')} đồng cung tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}): nguồn lưu ý dòng tiền dễ phát sinh khoản chi ngoài dự tính hoặc tâm lý bận tâm về tài chính trong phạm vi chủ đề cung này của năm xem hạn. Đây là điểm nhắc quản trị ngân sách, không dự báo thất thoát cố định.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.3 (L15946–15951).',
      });
    } else if (natalBoostStars.length > 0 && !hasLocBlockers) {
      push({
        scopeLabelVi: luuScope,
        targetYear: year.targetYear,
        term: 'Lưu Lộc Tồn – Lộc/Mã',
        section: 'III.4.3',
        palace: luuLocPalace.palaceName,
        condition: `Năm ${year.targetYear}, Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${natalBoostStars.join(', ')} cố định`,
        placementVi: `${luuScope} — Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${natalBoostStars.join(', ')}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Lưu Lộc Tồn đồng cung Lộc Tồn hoặc Thiên Mã cố định và sạch Không/Kiếp, Song Hao, Kình/Đà (cố định & lưu), Hỏa/Linh, Hóa Kỵ, Tuần/Triệt; nếu cung có Địa Không, Địa Kiếp hoặc Đại/Tiểu Hao thì đảo sang nhánh nhắc quản trị chi tiêu; đổi Can năm làm đổi cung Lưu Lộc Tồn; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Chủ động rà soát các cơ hội mở rộng nguồn thu, thương lượng hoặc dịch chuyển công việc gắn với chủ đề cung có Lưu Lộc Tồn trong năm nay.',
        meaning: `Lưu Lộc Tồn gặp ${natalBoostStars.join(', ')} cố định đồng cung tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) khi sạch Không–Kiếp, Song Hao và Tuần/Triệt: nguồn ghi nhận tín hiệu thuận cho tiến độ công việc, giao dịch và tài chính trong phạm vi cung này của năm xem hạn. Đây là diễn ý tham khảo theo năm, không bảo đảm thu nhập.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.3 (L15946–15949, L15952–15956).',
      });
    }
  }

  // III.4.4 Lưu Thiên Mã — strictly blocked by Tuần/Triệt (L15974), strong Mã/Lộc combo vs general movement fallback
  const luuMaPalace = palaces.find(
    (p) => ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(p.branchVi) && hasLuuStar(p, 'Lưu Thiên Mã'),
  );
  if (luuMaPalace && !luuMaPalace.tuanTrung && !luuMaPalace.trietLo) {
    const comboParts: string[] = [];
    if (hasResident(luuMaPalace, 'Thiên Mã')) comboParts.push('Thiên Mã cố định');
    if (hasResident(luuMaPalace, 'Lộc Tồn')) comboParts.push('Lộc Tồn cố định');
    if (hasLuuStar(luuMaPalace, 'Lưu Lộc Tồn')) comboParts.push('Lưu Lộc Tồn');

    const hasMaSatBlocker =
      (['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ'] as const).some((s) =>
        hasResident(luuMaPalace, s),
      ) ||
      (['Lưu Kình Dương', 'Lưu Đà La'] as const).some((s) => hasLuuStar(luuMaPalace, s));

    if (comboParts.length > 0 && !hasMaSatBlocker) {
      push({
        scopeLabelVi: luuScope,
        targetYear: year.targetYear,
        term: 'Lưu Thiên Mã – Mã/Lộc',
        section: 'III.4.4',
        palace: luuMaPalace.palaceName,
        condition: `Năm ${year.targetYear}, Lưu Thiên Mã tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) đồng cung ${comboParts.join(', ')}`,
        placementVi: `${luuScope} — Lưu Thiên Mã tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) đồng cung ${comboParts.join(', ')}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nguồn nêu rõ Lưu Thiên Mã rất kỵ gặp Tuần, Triệt án ngữ nên nếu cung này gặp Tuần Trung, Triệt Lộ hoặc Kình/Đà (cố định & lưu), Hỏa/Linh, Không/Kiếp, Hóa Kỵ thì nhánh thuận bị chặn hoàn toàn; nếu không đồng cung Thiên Mã/Lộc Tồn cố định hay Lưu Lộc Tồn thì lùi về tín hiệu dịch chuyển chung; đổi Chi năm sẽ chuyển Lưu Thiên Mã sang chi Tứ Sinh khác; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Tận dụng nhịp dịch chuyển, công tác xa, mở rộng thị trường hoặc thay đổi phương án làm việc trong lĩnh vực thuộc cung này.',
        meaning: `Lưu Thiên Mã gặp ${comboParts.join(', ')} đồng cung tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}), sạch Tuần/Triệt và sát tinh: nguồn ghi nhận dấu hiệu chuyển động mạnh và thuận lợi để mở rộng công việc, giao dịch hoặc tài chính gắn với phạm vi cung này trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không bảo đảm kết quả.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.4 (L15968–15977).',
      });
    } else {
      push({
        scopeLabelVi: luuScope,
        targetYear: year.targetYear,
        term: 'Lưu Thiên Mã',
        section: 'III.4.4',
        palace: luuMaPalace.palaceName,
        condition: `Năm ${year.targetYear}, Lưu Thiên Mã nhập cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) sạch Tuần/Triệt`,
        placementVi: `${luuScope} — Lưu Thiên Mã nhập cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi})`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung có Lưu Thiên Mã gặp Tuần Trung hoặc Triệt Lộ án ngữ thì tín hiệu dịch chuyển bị chặn; nếu đồng cung thêm Thiên Mã cố định, Lộc Tồn cố định hoặc Lưu Lộc Tồn sạch sát tinh thì nâng lên nhánh thuận chuyển động mạnh; đổi Chi năm sẽ đổi cung có Lưu Thiên Mã; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: 'Chủ động lên phương án linh hoạt cho khả năng đi lại, thay đổi sắp xếp hoặc điều chỉnh kế hoạch ở mảng gắn với cung chứa Lưu Thiên Mã.',
        meaning: `Lưu Thiên Mã đi vào cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}, sạch Tuần/Triệt): nguồn ghi nhận dấu hiệu di chuyển, đi lại hoặc thay đổi nhịp sinh hoạt, công việc liên quan đến chủ đề cung này trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không khẳng định biến cố bắt buộc xảy ra.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.4 (L15968–15974, L15977–15981).',
      });
    }
  }

  // Wave 3 clean Part III rules (+2 sections: III.2.2 Tiểu–Lưu Nguyệt layering, III.3.2.39 Tướng Quân)
  const wave3Annual = extractWave3AnnualRules({
    annual: {
      targetYear: year.targetYear,
      ...(year.yearCanChiVi ? { yearCanChiVi: year.yearCanChiVi } : {}),
      luuNienPalaceBranch: year.luuNienPalaceBranch ?? null,
      tieuHanPalaceBranch: year.tieuHanPalaceBranch ?? null,
      activeDaiHanPalaceBranch: year.activeDaiHanPalaceBranch ?? null,
    },
    scopeFactId: 'tuvi:annual:scope',
    minorPalace: annual,
    targets: targets.map((t) => ({
      scopeLabelVi: t.scopeLabelVi,
      scopeSlug: decade.branchIndex === annual.branchIndex
        ? 'dai-tieu'
        : t.scopeLabelVi.startsWith('Đại hạn')
          ? 'dai-han'
          : 'tieu-han',
      palace: t.palace,
    })),
  });
  for (const r of wave3Annual.rules) push(toWebAnnualFocusNote(r, year.targetYear));

  return out;
}
