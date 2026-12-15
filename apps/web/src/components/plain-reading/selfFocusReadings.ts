import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const BRIGHT = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM = new Set(['H', 'Hãm', 'Hãm địa']);
const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.trangSinhLabel === name) return true;
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

function isPalaceClear(palace: WebPalaceViewModel, extraBlockers: readonly string[] = []): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    !hasResident(palace, 'Kình Dương') &&
    !hasResident(palace, 'Hóa Kỵ') &&
    !extraBlockers.some((b) => hasResident(palace, b));
}

interface MenhMajorRuleSpec {
  id: string;
  star: string;
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnesses: readonly string[];
  extraBlockers?: readonly string[];
  allowTuanTriet?: 'always' | 'ty-ngo';
  meaning: string;
  cue: string;
  flip: string;
}

const MENH_EXPANSION_RULES: readonly MenhMajorRuleSpec[] = [
  {
    id: 'TB-MENH-4.2.1-BRIGHT',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tỵ', 'Ngọ', 'Dần', 'Thân', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Địa Không', 'Địa Kiếp'],
    meaning: 'Nguồn mô tả khí chất có chủ kiến, khả năng bao quát và ý thức tự chủ cao; ở vị trí Miếu địa nổi bật sự đĩnh đạc, thẳng thắn, còn ở Vượng/Đắc địa nghiêng nhiều hơn về tính toán chiến lược. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay tuổi thọ.',
    cue: 'Khi đứng vai trò điều phối, nên giữ cân bằng giữa quyết đoán và lắng nghe để tránh cảm giác áp đặt.',
    flip: 'Tử Vi ở Miếu địa (Tỵ/Ngọ/Dần/Thân) thiên về nhân hậu, thẳng thắn; ở Vượng/Đắc (Thìn/Tuất/Sửu/Mùi) thiên về mưu lược, quyết đoán hơn; khác với Bình hòa (Hợi/Tý/Mão/Dậu); bị chặn nếu gặp Địa Không hoặc Địa Kiếp',
  },
  {
    id: 'TB-MENH-4.2.1-BINH',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tý', 'Hợi', 'Mão', 'Dậu'],
    brightnesses: ['Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Tham Lang'],
    meaning: 'Nguồn nhận xét Tử Vi ở thế Bình hòa thiên về sự ôn hòa, thẳng thắn và coi trọng ổn định hơn là phô trương quyền lực; nhịp tiến triển thường đều đặn khi có môi trường phù hợp. Đây là diễn ý tham khảo, không gán nhãn trí tuệ hay tuổi thọ.',
    cue: 'Nên xây thế mạnh chuyên sâu từng bước và chọn tập thể rõ quy trình thay vì chạy theo cạnh tranh ồn ào.',
    flip: 'chỉ áp dụng khi Tử Vi ở Bình hòa (Tý/Hợi hoặc tách riêng nhánh Tử–Tham Mão/Dậu); khác với Miếu/Vượng/Đắc và bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Tham Lang đồng cung',
  },
  {
    id: 'TB-MENH-4.2.2-BRIGHT',
    star: 'Liêm Trinh',
    section: '4.2.2',
    brRef: '3.2',
    branches: ['Thìn', 'Tuất', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất thẳng thắn, coi trọng nguyên tắc, dám xông xáo và có tinh thần kỷ luật cao nhưng dễ nóng nảy khi gặp chuyện trái ý. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay biến cố.',
    cue: 'Tận dụng sự quyết liệt cho mục tiêu rõ ràng, đồng thời đặt khoảng dừng trước khi phản hồi lúc căng thẳng.',
    flip: 'Liêm Trinh Miếu/Vượng/Đắc khác hẳn thế Hãm tại Tỵ/Hợi/Mão/Dậu; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.3-DIM',
    star: 'Thiên Đồng',
    section: '4.2.3',
    brRef: '3.3',
    branches: ['Ngọ', 'Dậu', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả tâm tính vẫn có nét hiền hòa nhưng dễ chóng chán, hay đổi mục tiêu giữa chừng và cần rèn sự nhất quán; về sinh kế nguồn gợi mở hướng kinh doanh hoặc giao thương linh hoạt. Đây là diễn ý tính cách tham khảo.',
    cue: 'Nên chia mục tiêu dài hạn thành chặng ngắn có mốc hoàn thành rõ ràng để giữ nhịp đều.',
    flip: 'Thiên Đồng Hãm khác với nhánh Miếu/Vượng/Đắc; riêng tại Tuất/Ngọ với tuổi can Đinh nguồn ghi nhận có yếu tố ứng hợp thuận hơn; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.4-BRIGHT',
    star: 'Vũ Khúc',
    section: '4.2.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Dần', 'Thân', 'Tý', 'Ngọ', 'Mão', 'Dậu'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: 'Nguồn mô tả khí chất quyết đoán, cương nghị, có tinh thần tổ chức và thiên hướng thực tế về tài chính, kinh doanh; đi kèm nét độc lập mạnh và đôi khi cứng rắn trong giao tiếp. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Kết hợp tính dứt khoát với sự mềm mỏng trong phối hợp để tránh tạo khoảng cách với người thân và đồng đội.',
    flip: 'Vũ Khúc Miếu/Vượng/Đắc khác với Hãm địa tại Tỵ/Hợi (Vũ–Phá); riêng tại Sửu/Mùi (đồng cung Tham Lang) nguồn lưu ý giai đoạn đầu còn nhiều trắc trở, từ sau 30 tuổi mới dần vững nền',
  },
  {
    id: 'TB-MENH-4.2.5-BRIGHT',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất cởi mở, thẳng thắn, giàu tinh thần trách nhiệm và sẵn lòng giúp đỡ người khác, tuy đôi lúc nóng tính hoặc ôm nhiều việc. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay thể trạng.',
    cue: 'Giữ sự nhiệt huyết nhưng biết phân bổ năng lượng và giới hạn cam kết để tránh quá tải.',
    flip: 'Thái Dương sáng tại Dần–Ngọ (Miếu/Vượng) và Sửu/Mùi (Đắc, đồng cung Thái Âm) khác với Hãm địa tại Thân–Tý; nguồn cũng lưu ý sinh ban đêm giảm độ thuận và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.5-DIM',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình', 'Thiên Riêu', 'Địa Không', 'Địa Kiếp'],
    allowTuanTriet: 'always',
    meaning: 'Nguồn mô tả bản tính vẫn giữ nét nhân hậu nhưng dễ thiếu sự bền bỉ khi gặp trở ngại ban đầu, thường phải tự xoay xở nhiều trước khi dần ổn về sau; tại Hợi/Tý có xu hướng thiên về suy tư, học thuật và đạo lý. Không suy diễn vấn đề thể chất hay tuổi thọ.',
    cue: 'Chú trọng rèn tính kiên trì theo kế hoạch dài hạn và tận dụng thế mạnh phân tích, nghiên cứu.',
    flip: 'Thái Dương Hãm tại Thân–Tý khác hẳn Miếu/Vượng/Đắc; tại Hợi/Tý nhấn nét chuộng văn chương, đạo lý và nếu gặp Tuần/Triệt án ngữ nguồn xếp cơ chế phản sáng; bị chặn nếu gặp Thiên Hình, Thiên Riêu, Địa Không, Địa Kiếp, Kình Dương hoặc Hóa Kỵ',
  },
  {
    id: 'TB-MENH-4.2.6-DIM',
    star: 'Thiên Cơ',
    section: '4.2.6',
    brRef: '3.6',
    branches: ['Dần', 'Hợi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn ghi nhận vẫn có óc xoay xở thương mại hoặc khéo tay làm nghề thủ công, nhưng dễ suy tính ngắn hạn và nóng vội nếu thiếu nguyên tắc rõ ràng. Đây là diễn ý tính cách tham khảo, không gán nhãn đạo đức.',
    cue: 'Tập trung trau dồi tay nghề chuyên môn và kiểm chứng kỹ cam kết trước khi quyết định nhanh.',
    flip: 'Thiên Cơ Hãm (Dần đồng cung Thái Âm, Hợi đơn thủ) khác với nhánh Miếu/Vượng/Đắc; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.7-CORE',
    star: 'Thiên Phủ',
    section: '4.2.7',
    brRef: '3.7',
    branches: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    meaning: 'Nguồn mô tả khí chất ôn hòa, điềm đạm, biết cân nhắc thiệt hơn và có năng lực sắp xếp giải quyết việc khó theo hướng vững vàng, bền bỉ. Đây là diễn ý tính cách tham khảo, không bảo đảm giàu sang hay tuổi thọ.',
    cue: 'Phát huy khả năng quản trị nguồn lực và lập kế hoạch dự phòng, tránh rơi vào tâm lý quá cầu toàn hoặc ngại đổi mới.',
    flip: 'Thiên Phủ không có Hãm địa nhưng rất kỵ Tuần Trung, Triệt Lộ, Địa Không, Địa Kiếp và Thiên Không làm đổi hẳn chiều ổn định',
  },
  {
    id: 'TB-MENH-4.2.8-BRIGHT',
    star: 'Thái Âm',
    section: '4.2.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Thân', 'Tý', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất nhẹ nhàng, khoan hòa, tinh tế và có thiên hướng yêu thích văn chương, nghệ thuật hoặc công việc đòi hỏi sự chỉn chu, kiên nhẫn. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Tạo môi trường làm việc yên ổn, có chiều sâu thẩm mỹ và tránh để sự nhạy cảm kéo dài thành do dự.',
    flip: 'Thái Âm sáng (Dậu/Tuất/Hợi/Thân/Tý/Sửu/Mùi) khác với Hãm địa tại Dần–Ngọ; nguồn lưu ý hợp sinh ban đêm hơn ban ngày và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.9-BRIGHT',
    star: 'Tham Lang',
    section: '4.2.9',
    brRef: '3.9',
    branches: ['Sửu', 'Mùi', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Riêu'],
    meaning: 'Nguồn mô tả tính cách năng động, thích giao tiếp, có óc tổ chức và tham vọng lớn, nhưng thường hăng hái lúc khởi đầu và dễ chán nản bỏ dở nếu thiếu kỷ luật duy trì. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tập trung hoàn tất từng việc trọng tâm đến nơi đến chốn thay vì mở quá nhiều đầu việc cùng lúc.',
    flip: 'Tham Lang Miếu/Vượng/Đắc khác với Hãm địa tại Tý/Ngọ/Tỵ/Hợi/Mão/Dậu; riêng Sửu/Mùi (đồng cung Vũ Khúc) thường vất vả sớm và vững dần từ sau 30 tuổi; bị chặn nếu gặp Thiên Riêu đồng cung',
  },
  {
    id: 'TB-MENH-4.2.10-BRIGHT',
    star: 'Cự Môn',
    section: '4.2.10',
    brRef: '3.10',
    branches: ['Mão', 'Dậu', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    allowTuanTriet: 'ty-ngo',
    meaning: 'Nguồn mô tả khả năng quan sát, xét đoán sắc sảo và lối diễn đạt mạch lạc, thuyết phục; tại Tý/Ngọ mang nét tài năng ẩn sâu cần đúng dịp hoặc cơ chế mở khóa mới phát huy hết. Đây là diễn ý tính cách tham khảo.',
    cue: 'Dùng thế mạnh phân tích và ngôn ngữ để làm rõ vấn đề, đồng thời chú ý chọn thời điểm và tông giọng tránh tạo cảm giác tranh cãi.',
    flip: 'Cự Môn sáng khác với Hãm địa (Thìn/Tuất/Sửu/Mùi/Tỵ); riêng tại Tý/Ngọ (cách Thạch trung ẩn ngọc) nguồn nhấn mạnh cần có Hóa Lộc hoặc Tuần/Triệt thì tài năng dễ bộc lộ hơn; bị chặn nếu gặp Hóa Kỵ, Kình Dương hoặc Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.12-BRIGHT',
    star: 'Thiên Lương',
    section: '4.2.12',
    brRef: '3.12',
    branches: ['Ngọ', 'Thìn', 'Tuất', 'Tý', 'Mão', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: 'Nguồn mô tả khí chất điềm đạm, khoan hòa, coi trọng chữ tín và có khuynh hướng giúp đỡ, che chở người xung quanh. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay tuổi thọ.',
    cue: 'Phát huy vai trò cố vấn, giữ chuẩn mực công việc nhưng tránh ôm trách nhiệm thay người khác quá mức.',
    flip: 'Thiên Lương sáng khác hẳn thế Hãm tại Tỵ/Hợi/Dậu và đảo chiều rất mạnh khi gặp Tuần/Triệt',
  },
  {
    id: 'TB-MENH-4.2.14-BRIGHT',
    star: 'Phá Quân',
    section: '4.2.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Thìn', 'Tuất'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    meaning: 'Nguồn mô tả khí chất quyết liệt, dám nghĩ dám làm, ưa hành động và có năng lực xoay chuyển việc lớn nhưng dễ nóng vội, ưa tự khẳng định và trải qua nhiều nhịp lên xuống mạnh. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tận dụng tinh thần khai phá vào giai đoạn cần đổi mới, đồng thời luôn chuẩn bị phương án dự phòng tài chính và lắng nghe góp ý trái chiều.',
    flip: 'Phá Quân Miếu/Vượng/Đắc khác với Hãm địa (Mão/Dậu/Dần/Thân/Tỵ/Hợi); nguồn lưu ý Miếu địa (Tý/Ngọ) ứng hợp can Đinh/Kỷ/Quý hơn và bị chặn nếu gặp Thiên Hình đồng cung',
  },
];

interface PhucDucRuleSpec {
  id: string;
  mode: 'solo' | 'pair';
  stars: readonly string[];
  section: string;
  brRef: string;
  branches: readonly string[];
  brightnesses?: readonly string[];
  extraBlockers?: readonly string[];
  meaning: (branchVi: string) => string;
  cue: string;
  flip: string;
}

const PHUC_DUC_EXPANSION_RULES: readonly PhucDucRuleSpec[] = [
  {
    id: 'TB-PHUC-6.1.1-SOLO',
    mode: 'solo',
    stars: ['Tử Vi'],
    section: '6.1.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    meaning: (b) => b === 'Ngọ'
      ? 'Nguồn ghi nhận Tử Vi đơn thủ tại Ngọ (Miếu) tạo nền tinh thần vững vàng và điểm tựa gia đình, dòng họ khá thuận. Đây là diễn ý tham khảo, không dự báo tuổi thọ.'
      : 'Nguồn ghi nhận Tử Vi đơn thủ tại Tý (Bình) mang sắc thái ổn định vừa phải, họ hàng tuy thưa người hơn nhưng vẫn giữ được nền nếp êm ấm. Không dự báo tuổi thọ.',
    cue: 'Duy trì sự gắn kết văn minh với gia đình và phát huy nề nếp tốt đã có.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) mạnh về điểm tựa tinh thần và gia tộc hơn Tý (Bình), và khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGLUONG',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Dần', 'Thân'],
    meaning: () => 'Nguồn mô tả đời sống tinh thần thiên về sự thanh thản, dễ giữ lòng bình an và có nền nếp gia tộc khá tốt. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Giữ nhịp sinh hoạt điều độ, tránh tự cuốn vào cạnh tranh tiêu hao tinh thần.',
    flip: 'chỉ áp dụng khi Thiên Đồng và Thiên Lương đồng cung trực tiếp tại Dần/Thân; khác hẳn Thiên Đồng đơn thủ hay đồng cung Cự Môn/Thái Âm',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGNGUYET',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Tý', 'Ngọ'],
    meaning: (b) => b === 'Tý'
      ? 'Nguồn ghi nhận cặp Thiên Đồng – Thái Âm tại Tý (cùng Vượng) cho nền tinh thần thuận lợi và có điểm tựa khi mở rộng môi trường lập nghiệp. Không dự báo tuổi thọ.'
      : 'Nguồn lưu ý cặp Thiên Đồng – Thái Âm tại Ngọ (cùng Hãm) thường phải tự bươn chải xa nhà để tìm sự yên ổn thay vì dựa sẵn vào họ hàng. Không dự báo tuổi thọ.',
    cue: 'Nếu ở thế Ngọ, chủ động xây dựng mạng lưới hỗ trợ độc lập bên ngoài gia đình.',
    flip: 'tách cực rõ theo chi: tại Tý (cả hai Vượng) thuận nền tinh thần hơn hẳn Ngọ (cả hai Hãm, thiên về tự lập xa gia đình)',
  },
  {
    id: 'TB-PHUC-6.1.7-SOLO',
    mode: 'solo',
    stars: ['Thiên Phủ'],
    section: '6.1.7',
    brRef: '3.7',
    branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    meaning: (b) => ['Tỵ', 'Hợi'].includes(b)
      ? 'Nguồn nhận xét Thiên Phủ đơn thủ tại Tỵ/Hợi mang lại cảm giác yên ổn và nền tảng gia đình khá thuận. Không dự báo tuổi thọ.'
      : 'Nguồn nhận xét Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu tuy họ hàng có người khá giả nhưng thường phân tán nên hợp hướng tự lập xa quê hơn. Không dự báo tuổi thọ.',
    cue: 'Xác định rõ phần tự lực và phần gắn kết gia đình để không đặt kỳ vọng lệch thực tế.',
    flip: 'tách rõ Tỵ/Hợi (Đắc) với Sửu/Mùi/Mão/Dậu (họ hàng phân tán, hợp tự lập xa quê); bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    id: 'TB-PHUC-6.1.8-SOLO-MIEU',
    mode: 'solo',
    stars: ['Thái Âm'],
    section: '6.1.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu'],
    meaning: () => 'Nguồn mô tả đời sống tinh thần êm ấm, ít xáo trộn và nền tảng họ hàng tương đối ổn định, khá giả. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
    cue: 'Trân trọng sự bình ổn tinh thần và duy trì thói quen chăm sóc cảm xúc bền vững.',
    flip: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi; đối lập hoàn toàn với thế Hãm tại Mão/Thìn/Tỵ và tách riêng các cặp Đồng–Nguyệt, Nhật–Nguyệt, Cơ–Nguyệt',
  },
  {
    id: 'TB-PHUC-6.1.12-SOLO-BRIGHT',
    mode: 'solo',
    stars: ['Thiên Lương'],
    section: '6.1.12',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    meaning: (b) => ['Tý', 'Ngọ'].includes(b)
      ? 'Nguồn ghi nhận Thiên Lương đơn thủ tại Tý/Ngọ tạo nền tinh thần thanh nhàn, dễ giữ bình tĩnh và có điểm tựa gia tộc rõ hơn. Không dự báo tuổi thọ.'
      : 'Nguồn ghi nhận Thiên Lương đơn thủ tại Sửu/Mùi thiên về sự bình ổn vừa phải và đời sống tinh thần điều độ. Không dự báo tuổi thọ.',
    cue: 'Duy trì lối sống điều độ và nguyên tắc rõ ràng để bảo toàn sự an tâm dài lâu.',
    flip: 'chỉ áp dụng khi Thiên Lương đơn thủ sáng tại Tý/Ngọ (Miếu/Vượng) hoặc Sửu/Mùi (Đắc); đối lập hoàn toàn với thế Hãm tại Tỵ/Hợi',
  },
];

/**
 * Sibling focus-star and guarded pair readings for Mệnh (II.4.2.11, II.4.2.13, II.4.1.1)
 * and Phúc Đức (II.6.1.11, II.6.1.13, II.6.1.25, II.6.1.43, and reviewed pairReadings).
 * Kept separate from menhThanReading() and selfSourceReading() to preserve their exact contracts.
 */
export function selfFocusReadings(bundle: WebFullBundle): GroundedReadingNote[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const out: GroundedReadingNote[] = [];
  const seen = new Set<string>();
  const push = (note: GroundedReadingNote) => {
    const key = `${note.palace}|${note.section}|${note.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(note);
    }
  };

  // 1. Mệnh focus stars (II.4.2.11 Thiên Tướng, II.4.2.13 Thất Sát) + Thân framing (II.4.1.1)
  const menh = sheet.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh');
  const than = sheet.palacesByBranch.find((p) => p.isThan);
  const thanCue = than
    ? than.palaceName === 'Mệnh'
      ? 'Thân đồng cung Mệnh: theo mục 4.1.1, khi xem giai đoạn từ 30 tuổi trở đi, nguồn vẫn tập trung ngay tại cung Mệnh.'
      : `Thân cư cung ${than.palaceName} (${than.branchVi}): theo mục 4.1.1, từ 30 tuổi trở đi cần xét thêm cung Thân nhưng vẫn giữ gốc cung Mệnh.`
    : undefined;

  if (menh && !menh.voChinhDieu && isPalaceClear(menh, ['Thiên Hình'])) {
    const tt = menh.majorStars.find((s) => s.name === 'Thiên Tướng');
    if (tt) {
      const brRaw = tt.brightness ?? '';
      const brVi = formatBrightnessVi(tt.brightness);
      if (BRIGHT.has(brRaw)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng sáng (Miếu/Vượng/Đắc) khác với vị trí Hãm tại Mão/Dậu; đồng thời bị chặn hoặc đổi hướng nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả khí chất thiên về đôn hậu, thẳng thắn, coi trọng chừng mực và hình thức; chuộng sự rõ ràng trong cách cư xử. Đây là diễn ý tính cách tham khảo, không gán nhãn cố định hay dự báo giàu sang, tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ sáng tại mục 3.11.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu'].includes(menh.branchVi)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng Hãm tại Mão/Dậu khác với các vị trí Miếu/Vượng/Đắc; đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả bản tính vẫn có nét đôn hậu nhưng dễ đam mê nhất thời và đôi lúc thiếu tính toán đường dài nếu không tự giữ kỷ luật. Đây là diễn ý có điều kiện, không dự báo cuộc đời.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ Hãm tại mục 3.11.',
        });
      }
    }

    const ts = menh.majorStars.find((s) => s.name === 'Thất Sát');
    if (ts) {
      const brRaw = ts.brightness ?? '';
      const brVi = formatBrightnessVi(ts.brightness);
      if (BRIGHT.has(brRaw)) {
        const posture = ['Dần', 'Thân'].includes(menh.branchVi)
          ? ' (tại Dần/Thân nguồn xếp thế Triều Đẩu)'
          : ['Tý', 'Ngọ'].includes(menh.branchVi)
            ? ' (tại Tý/Ngọ nguồn xếp thế Ngưỡng Đẩu)'
            : '';
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition('Thất Sát Miếu/Vượng/Đắc khác với vị trí Hãm tại Mão/Dậu/Thìn/Tuất (riêng Mão/Dậu tuổi can Ất/Tân có nhánh giảm bất lợi); đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: `Nguồn mô tả khí chất can đảm, cương nghị, dám gánh việc khó nhưng nhịp đời thường có nhiều bước lên xuống mạnh${posture}. Đây là diễn ý tính cách tham khảo, không dự báo biến cố hay tuổi thọ.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ sáng tại mục 3.13.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu', 'Thìn', 'Tuất'].includes(menh.branchVi)) {
        const lunarStem = bundle.temporal?.pillars?.lunarYearPillar?.stemVi ?? '';
        const isAtTanMaoDau = ['Mão', 'Dậu'].includes(menh.branchVi) && ['Ất', 'Tân'].includes(lunarStem);
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: isAtTanMaoDau
            ? `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm, tuổi can ${lunarStem}`
            : `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition(
            isAtTanMaoDau
              ? 'nhánh giảm bất lợi này chỉ áp dụng khi Thất Sát Hãm tại Mão/Dậu gặp tuổi can Ất hoặc Tân; ở can năm khác hoặc tại Thìn/Tuất sẽ đổi sang nhánh Hãm thông thường, và bị chặn nếu có Thiên Hình đồng cung'
              : 'tại Mão/Dậu nếu thuộc tuổi can Ất hoặc Tân thì nguồn ghi nhận yếu tố ứng hợp đỡ bất lợi hơn; khác hẳn các vị trí Miếu/Vượng/Đắc và bị chặn nếu có Thiên Hình đồng cung',
          ),
          practicalCueVi: thanCue,
          meaning: isAtTanMaoDau
            ? 'Nguồn lưu ý Thất Sát ở vị trí Hãm thường nhiều vất vả, nhưng riêng tại Mão/Dậu với tuổi can Ất hoặc Tân thì có yếu tố ứng hợp giúp giảm bớt phần bất lợi so với các can tuổi khác. Đây là diễn ý có điều kiện, không dự báo biến cố hay tuổi thọ.'
            : 'Nguồn lưu ý Thất Sát ở vị trí Hãm dễ tạo cảm giác vất vả, thiếu điểm tựa ổn định và phải tự xoay xở nhiều hơn so với các vị trí sáng. Đây là diễn ý tham khảo, không suy diễn tai họa hay số phận cố định.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ Hãm tại mục 3.13.',
        });
      }
    }
  }

  // 1b. Expanded Mệnh 12 remaining major stars (completing 14/14 in II.4.2.1–14, zero overlap with menhThanReading)
  if (menh && !menh.voChinhDieu && !hasResident(menh, 'Kình Dương') && !hasResident(menh, 'Hóa Kỵ')) {
    for (const rule of MENH_EXPANSION_RULES) {
      const resident = menh.majorStars.find((s) => s.name === rule.star);
      if (!resident || !rule.branches.includes(menh.branchVi)) continue;
      const brVi = formatBrightnessVi(resident.brightness);
      if (!brVi || !rule.brightnesses.includes(brVi)) continue;
      const hasTuanTriet = Boolean(menh.tuanTrung || menh.trietLo);
      const tuanTrietAllowed =
        rule.allowTuanTriet === 'always' ||
        (rule.allowTuanTriet === 'ty-ngo' && ['Tý', 'Ngọ'].includes(menh.branchVi));
      if (hasTuanTriet && !tuanTrietAllowed) continue;
      if (rule.extraBlockers?.some((b) => hasResident(menh, b))) continue;
      const prefix =
        rule.id === 'TB-MENH-4.2.5-DIM' && hasTuanTriet
          ? 'Tại vị trí Hãm gặp Tuần/Triệt án ngữ, nguồn ghi nhận cơ chế phản sáng giúp giảm bớt trở ngại ban đầu. '
          : rule.id === 'TB-MENH-4.2.10-BRIGHT' &&
              ['Tý', 'Ngọ'].includes(menh.branchVi) &&
              (hasTuanTriet || hasResident(menh, 'Hóa Lộc'))
            ? 'Tại Tý/Ngọ (cách Thạch trung ẩn ngọc) có yếu tố mở khóa đồng cung giúp tài năng dễ bộc lộ rõ hơn. '
            : '';
      push({
        term: rule.star,
        section: rule.section,
        palace: 'Mệnh',
        condition: `${rule.star} cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
        placementVi: describePalacePlacement(menh, [rule.star]),
        flipConditionVi: buildFlipCondition(rule.flip),
        practicalCueVi: thanCue ? `${rule.cue} ${thanCue}` : rule.cue,
        meaning: `${prefix}${rule.meaning}`,
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section} và 4.1.1; đối chiếu độ ${brVi} tại mục ${rule.brRef}.`,
      });
    }
  }

  // 2. Phúc Đức focus stars (II.6.1.11, II.6.1.13), reviewed pairs, and Hóa Kỵ (II.6.1.43 vs II.6.1.25)
  const pd = sheet.palacesByBranch.find((p) => p.palaceName === 'Phúc Đức');
  if (pd) {
    const pdMajors = pd.majorStars;
    const pdNames = new Set(pdMajors.map((s) => s.name));

    if (!pd.voChinhDieu && isPalaceClear(pd)) {
      // II.6.1.11 Thiên Tướng
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thiên Tướng') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(pd.branchVi) && br === 'Đắc') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Đắc`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả nền tinh thần và không khí họ hàng tương đối yên ổn, có điểm tựa để giữ sự bình tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ hay kết cục.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Đắc tại mục 3.11.',
          });
        } else if (['Mão', 'Dậu'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý giai đoạn đầu dễ có trắc trở hoặc kém yên tâm về nền tinh thần, về sau có xu hướng thuận ổn hơn. Đây là diễn ý có điều kiện, không dự báo cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Hãm tại mục 3.11.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thiên Tướng')) {
        if (pdNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(pd.branchVi)) {
          push({
            term: 'Liêm Trinh – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Liêm Trinh và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ vướng bận lo toan và khó giữ nhịp nhàn tĩnh nếu ôm nhiều việc cùng lúc. Đây là diễn ý tham khảo, không gán nhãn cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        } else if (pdNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(pd.branchVi)) {
          push({
            term: 'Vũ Khúc – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Vũ Khúc và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng'),
            meaning: 'Nguồn ghi nhận nền tảng gia đình và đời sống tinh thần có chỗ dựa thực tế, dễ duy trì nhịp sinh hoạt ngăn nắp. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        }
      }

      // II.6.1.13 Thất Sát (skip Tử–Sát Tỵ/Hợi already in selfSourceReading 6.1.1; Liêm–Sát uses pairReadings 6.1.2 below)
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thất Sát') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Dần', 'Thân'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn nhấn vào xu hướng tự lập, dễ tạo chỗ đứng riêng khi đi xa quê hoặc rời môi trường quen thuộc; họ hàng thường sống phân tán hơn là ở gần nhau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Tý', 'Ngọ'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả thuận lợi và trắc trở dễ đan xen, khuynh hướng tự lập xa nhà rõ nét hơn là dựa vào nền sẵn có. Đây là diễn ý có điều kiện, không dự báo biến cố.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Thìn', 'Tuất'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng áp lực lo toan hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ chịu nhiều thử thách và áp lực lo toan hơn so với các vị trí sáng; cần chủ động giữ nhịp nghỉ ngơi và chỗ dựa lành mạnh. Không suy diễn tai họa hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Hãm tại mục 3.13.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thất Sát') && pdNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(pd.branchVi)) {
        push({
          term: 'Vũ Khúc – Thất Sát',
          section: '6.1.13',
          palace: 'Phúc Đức',
          condition: `Vũ Khúc và Thất Sát đồng cung tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát'),
          meaning: 'Nguồn lưu ý tâm thế dễ căng thẳng và nhiều lo toan khi tự gánh vác nhiều việc; nên tách rạch ròi giữa công việc và thời gian hồi phục tinh thần. Không suy diễn biến cố hay tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13.',
        });
      }

      // Unwired reviewed pairReadings for Phúc Đức (skipping Tử–Phủ, Tử–Sát, Tử–Phá already in selfSourceReading)
      if (pdMajors.length === 2) {
        const pair = matchDirectPairReading(pd, 'Phúc Đức');
        if (pair && !(pair[1] === 'Tử Vi' && ['Thiên Phủ', 'Thất Sát', 'Phá Quân'].includes(pair[2]))) {
          const [, first, second, , section, reading] = pair;
          const extraFlip = first === 'Thái Dương' && second === 'Thái Âm'
            ? `chỉ áp dụng khi cặp Thái Dương – Thái Âm cư trực tiếp tại ${pd.branchVi} mà không có Hóa Kỵ; nếu thêm Hóa Kỵ đồng cung tại Sửu/Mùi thì nguồn đổi sang ngoại lệ mục 6.1.43`
            : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${pd.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`;
          push({
            term: `${first} – ${second}`,
            section,
            palace: 'Phúc Đức',
            condition: `${first} và ${second} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, [first, second]),
            flipConditionVi: buildFlipCondition(extraFlip),
            meaning: `${reading} Đây là diễn ý theo tổ hợp tại cung Phúc Đức, không dự báo số phận.`,
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}.`,
          });
        }
      }

      // Expanded verified Phúc Đức solo & pair rules (II.6.1.1, 6.1.3, 6.1.7, 6.1.8, 6.1.12)
      for (const rule of PHUC_DUC_EXPANSION_RULES) {
        if (!rule.branches.includes(pd.branchVi)) continue;
        if (rule.extraBlockers?.some((b) => hasResident(pd, b))) continue;
        if (rule.mode === 'solo') {
          if (pdMajors.length !== 1 || pdMajors[0]?.name !== rule.stars[0]) continue;
          const brVi = formatBrightnessVi(pdMajors[0].brightness);
          if (rule.brightnesses && (!brVi || !rule.brightnesses.includes(brVi))) continue;
          push({
            term: rule.stars[0]!,
            section: rule.section,
            palace: 'Phúc Đức',
            condition: `${rule.stars[0]} đơn thủ tại Phúc Đức ${pd.branchVi}${brVi ? `, độ ${brVi}` : ''}`,
            placementVi: describePalacePlacement(pd, rule.stars),
            flipConditionVi: buildFlipCondition(rule.flip),
            practicalCueVi: rule.cue,
            meaning: rule.meaning(pd.branchVi),
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}; đối chiếu độ sáng tại mục ${rule.brRef}.`,
          });
        } else {
          if (pdMajors.length !== 2 || !rule.stars.every((s) => pdNames.has(s))) continue;
          push({
            term: `${rule.stars[0]} – ${rule.stars[1]}`,
            section: rule.section,
            palace: 'Phúc Đức',
            condition: `${rule.stars[0]} và ${rule.stars[1]} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, rule.stars),
            flipConditionVi: buildFlipCondition(rule.flip),
            practicalCueVi: rule.cue,
            meaning: rule.meaning(pd.branchVi),
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}.`,
          });
        }
      }
    }

    // II.6.1.22 Hóa Lộc cư trực tiếp Phúc Đức (guard: clean palace)
    if (isPalaceClear(pd) && hasResident(pd, 'Hóa Lộc')) {
      const locHost = [...pd.majorStars, ...pd.minorStars].find(
        (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
      );
      push({
        term: 'Hóa Lộc',
        section: '6.1.22',
        palace: 'Phúc Đức',
        condition: `Hóa Lộc cư trực tiếp tại Phúc Đức ${pd.branchVi}${locHost && locHost.name !== 'Hóa Lộc' ? ` (gắn với ${locHost.name})` : ''}`,
        placementVi: describePalacePlacement(pd, [locHost?.name ?? 'Hóa Lộc']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Hóa Lộc cư trực tiếp tại Phúc Đức; không tính sao mượn hoặc chiếu từ cung đối'),
        practicalCueVi: 'Dùng sự thuận lợi về tâm thế để xây kế hoạch dài hạn thay vì chủ quan.',
        meaning: 'Nguồn ghi nhận một tín hiệu thuận về sự yên tâm trong sinh kế và nền tảng đời sống tinh thần, giảm cảm giác lo âu thường trực về thiếu hụt. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.22.',
      });
    }

    // Hóa Kỵ at Phúc Đức: II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu/Mùi positive flip) vs II.6.1.25 (general)
    const pdResidents = [...pd.majorStars, ...pd.minorStars];
    const kyStar = pdResidents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (kyStar && !pd.tuanTrung && !pd.trietLo) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(pd.branchVi) &&
        pdNames.has('Thái Dương') &&
        pdNames.has('Thái Âm');
      if (isNhatNguyetSuuMui) {
        push({
          term: 'Thái Dương – Thái Âm – Hóa Kỵ',
          section: '6.1.43',
          palace: 'Phúc Đức',
          condition: `Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Thái Dương', 'Thái Âm', 'Hóa Kỵ']),
          flipConditionVi: buildFlipCondition('ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; nếu thiếu một chính tinh hoặc khác chi sẽ đổi sang mục 6.1.25'),
          meaning: 'Ngoại lệ thuận tại Phúc Đức: nguồn ghi nhận đời sống tinh thần dễ giữ được nền ổn định, đi xa quê có thể dễ xoay xở hơn dù họ hàng khó gần gũi thường xuyên. Đây là diễn ý có điều kiện, không dự báo tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.43; đối chiếu mục 3.26.',
        });
      } else {
        const hasCompoundKyClause =
          pdNames.has('Cự Môn') ||
          hasResident(pd, 'Kình Dương') ||
          hasResident(pd, 'Đà La') ||
          (hasResident(pd, 'Địa Không') && hasResident(pd, 'Địa Kiếp'));
        if (!hasCompoundKyClause) {
          const dacNote = HOA_KY_DAC_BRANCHES.has(pd.branchVi)
            ? ` Tại chi ${pd.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn các chi khác).`
            : '';
          push({
            term: 'Hóa Kỵ',
            section: '6.1.25',
            palace: 'Phúc Đức',
            condition: `Hóa Kỵ cư trực tiếp tại Phúc Đức ${pd.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
            placementVi: describePalacePlacement(pd, ['Hóa Kỵ']),
            flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Sửu/Mùi thì nguồn đổi sang ngoại lệ thuận mục 6.1.43; nếu gặp thêm Cự Môn, Kình Dương, Đà La, Không–Kiếp hoặc Tuần/Triệt thì rơi vào các điều kiện khác; đồng thời không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
            meaning: `Nguồn lưu ý Hóa Kỵ tại Phúc Đức dễ đi cùng tâm lý bận lòng hoặc bất hòa trong quan hệ họ hàng.${dacNote} Một phụ tinh đơn lẻ không ấn định toàn bộ đời sống tinh thần hay tuổi thọ.`,
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.25; đối chiếu mục 3.26.',
          });
        }
      }
    }
  }

  return out;
}
