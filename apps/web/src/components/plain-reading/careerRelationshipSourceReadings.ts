import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import { extractWave3QuanLocRules, toWebGroundedNote } from '../../../../../shared/tanBienWave3Rules';
import { focusPalaceNotes, hoaKyPalaceNotes } from '../../lib/hanVietGlossary';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
  formatStarLabel,
  type GroundedReadingNote,
} from './groundedNote';

const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const BRIGHT_LEVELS = new Set(['Miếu', 'Vượng', 'Đắc']);

interface SingleMajorRuleSpec {
  palace: 'Quan Lộc' | 'Phu Thê';
  star: string;
  section: string;
  brightnessRef: string;
  branches: readonly string[];
  brightnesses: readonly string[];
  flipDetail: string;
  practicalCue: (branchVi: string) => string;
  meaning: string;
}

const SINGLE_MAJOR_EXPANSION_RULES: readonly SingleMajorRuleSpec[] = [
  // ── Quan Lộc (II.8) — 21 verified single-star branches ──
  {
    palace: 'Quan Lộc',
    star: 'Tử Vi',
    section: '8.1',
    brightnessRef: '3.1',
    branches: ['Ngọ'],
    brightnesses: ['Miếu'],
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
    flipDetail: 'Phá Quân đơn thủ tại Dần/Thân (Hãm) khác với Tý/Ngọ (Miếu) và Thìn/Tuất (Đắc), cũng đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Hãm) tại Quan Lộc ${b}, ưu tiên xây dựng tay nghề chuyên môn kỹ thuật hoặc mô hình kinh doanh thực tế thay vì đặt trọn kỳ vọng vào chức vị hành chính cố định.`,
    meaning: 'Nguồn lưu ý chức vị hành chính dễ gặp nhiều trắc trở và khó giữ lâu, gợi hướng chuyển sang chuyên môn kỹ thuật hoặc kinh doanh thực tế. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp.',
  },

  {
    palace: 'Quan Lộc',
    star: 'Liêm Trinh',
    section: '8.2',
    brightnessRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    flipDetail: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); đổi hướng hoàn toàn khi đồng cung Thiên Phủ, Thiên Tướng, Thất Sát, Phá Quân hoặc Tham Lang',
    practicalCue: (b) => `Với Liêm Trinh (Vượng) đơn thủ tại Quan Lộc ${b}, có thể phát huy thế mạnh quản trị kỷ cương, điều phối quy trình hoặc vai trò đại diện đòi hỏi nguyên tắc rõ ràng.`,
    meaning: 'Nguồn ghi nhận thế mạnh về tính kỷ luật, năng lực tổ chức và điều hành công việc đòi hỏi bản lĩnh, dễ tạo uy tín và sự tôn trọng trong tập thể. Đây là góc nhìn tham khảo theo điều kiện sao, không bảo đảm chức vụ hay quyền lực.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Mão'],
    brightnesses: ['Đắc'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Mão (Đắc); khác hẳn với Dậu (Hãm), Tỵ/Hợi (Đắc), Thìn/Tuất (Hãm) hoặc khi đồng cung Thái Âm, Thiên Lương, Cự Môn',
    practicalCue: (b) => `Với Thiên Đồng (Đắc) đơn thủ tại Quan Lộc ${b}, chủ động tích lũy bộ kỹ năng lõi chuyển đổi cao giúp mỗi lần đổi vai trò đều nối tiếp giá trị trước đó.`,
    meaning: 'Nguồn ghi nhận năng lực linh hoạt ở nhiều mảng việc khác nhau nhưng nhịp nghề nghiệp dễ có nhiều lần chuyển đổi vị trí hoặc môi trường. Đây là góc nhìn tham khảo, không ấn định kết quả nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Dậu'],
    brightnesses: ['Hãm'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Dậu (Hãm); khác với Mão (Đắc), Tỵ/Hợi (Đắc) và Thìn/Tuất (Hãm), cũng đổi khi có chính tinh khác đồng cung',
    practicalCue: (b) => `Với Thiên Đồng (Hãm) đơn thủ tại Quan Lộc ${b}, ưu tiên xây dựng năng lực chuyên môn kỹ thuật hoặc thương mại thực tế thay vì đặt trọn kỳ vọng vào lộ trình chức vị cố định.`,
    meaning: 'Nguồn lưu ý nhịp công danh hành chính thường đến muộn và dễ thăng giáng, thay đổi nhiều lần, đồng thời gợi hướng thực tế về thương mại hoặc kỹ thuật chuyên môn. Đây không phải giới hạn cố định về thành tựu.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Hãm'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Thìn/Tuất (Hãm); khác với Mão, Dậu, Tỵ/Hợi hoặc khi có chính tinh khác đồng cung',
    practicalCue: (b) => `Với Thiên Đồng (Hãm) đơn thủ tại Quan Lộc ${b}, phát huy thế mạnh giao tiếp, tư vấn hoặc lập luận và kiên trì tích lũy từng bậc từ nền tảng nhỏ.`,
    meaning: 'Nguồn nêu công việc mang tính di chuyển cao, lộ trình thường đi từ quy mô nhỏ đến lớn về sau và nổi bật thế mạnh diễn đạt, lập luận. Đây là góc nhìn tham khảo, không bảo đảm tiến trình nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Lương',
    section: '8.12',
    brightnessRef: '3.12',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Miếu'],
    flipDetail: 'chỉ áp dụng khi Thiên Lương đơn thủ tại Tý (Vượng) hoặc Ngọ (Miếu); khác với Sửu/Mùi (Đắc) và Tỵ/Hợi (Hãm), cũng đổi khi đồng cung Thái Dương, Thiên Cơ, Thiên Đồng',
    practicalCue: (b) => `Với Thiên Lương sáng tại Quan Lộc ${b}, ưu tiên các vai trò dựa trên tri thức, chuẩn mực quản trị, giảng dạy hoặc tham mưu chiến lược để phát huy thế mạnh ổn định và uy tín.`,
    meaning: 'Nguồn ghi nhận dấu hiệu thuận rất rõ cho công danh và uy tín chuyên môn, đặc biệt thiên về mảng tri thức, quản trị và văn chức hơn là vai trò thuần tác chiến. Đây là góc nhìn tham khảo, không bảo đảm danh vị.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Lương',
    section: '8.12',
    brightnessRef: '3.12',
    branches: ['Tỵ', 'Hợi'],
    brightnesses: ['Hãm'],
    flipDetail: 'chỉ áp dụng khi Thiên Lương đơn thủ tại Tỵ/Hợi (Hãm); khác hẳn Tý/Ngọ (Vượng/Miếu) và Sửu/Mùi (Đắc), cũng đổi khi đồng cung chính tinh khác',
    practicalCue: (b) => `Với Thiên Lương (Hãm) tại Quan Lộc ${b}, có thể cân nhắc công việc theo dự án, di chuyển nhiều hoặc có nhịp làm mới thường xuyên để giữ động lực bền lâu.`,
    meaning: 'Nguồn nêu tâm thế dễ chóng chán công việc tĩnh tại và ưa dịch chuyển, gợi mở các công việc có tính lưu động hoặc linh hoạt về môi trường làm việc. Đây là gợi ý đối chiếu, không ấn định giới hạn nghề nghiệp.',
  },
  // ── Phu Thê (II.14) — 13 verified single-star branches ──
  {
    palace: 'Phu Thê',
    star: 'Thiên Đồng',
    section: '14.3',
    brightnessRef: '3.3',
    branches: ['Dậu'],
    brightnesses: ['Hãm'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng đơn thủ tại Dậu (Hãm); khác với Mão (Đắc), Tỵ (Đắc), không dùng nhánh Thìn/Tuất do rào chắn an toàn nội dung, và đổi khi đồng cung chính tinh khác',
    practicalCue: (b) => `Với Thiên Đồng (Hãm) tại Phu Thê ${b}, chủ động duy trì nhịp trò chuyện định kỳ và thỏa thuận rõ cách sắp xếp thời gian bên nhau khi lịch sinh hoạt lệch nhịp.`,
    meaning: 'Nguồn lưu ý dễ nảy sinh bất hòa trong sinh hoạt chung hoặc có giai đoạn phải xa cách nhau vì hoàn cảnh. Đây là điểm tham khảo giao tiếp, không dự báo chia ly.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Đồng',
    section: '14.3',
    brightnessRef: '3.3',
    branches: ['Tỵ'],
    brightnesses: ['Đắc'],
    flipDetail: 'nguồn chỉ nêu đích danh Thiên Đồng đơn thủ tại Tỵ (không tự mở rộng sang Hợi); khác với Mão và Dậu, cũng đổi khi đồng cung chính tinh khác',
    practicalCue: (b) => `Với Thiên Đồng (Đắc) tại Phu Thê ${b}, sau giai đoạn đầu cuốn hút nhanh, nên dành thời gian xây dựng thói quen đồng hành thực tế và cam kết rõ ràng.`,
    meaning: 'Nguồn lưu ý quan hệ có xu hướng dễ bén duyên nhanh nhưng cũng dễ giảm gắn kết hoặc xa cách nếu thiếu nền tảng bền vững. Đây là góc nhìn tham khảo, không dự báo tan vỡ.',
  },
  {
    palace: 'Phu Thê',
    star: 'Tử Vi',
    section: '14.1',
    brightnessRef: '3.1',
    branches: ['Ngọ'],
    brightnesses: ['Miếu'],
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
    flipDetail: 'chỉ áp dụng khi Phá Quân đơn thủ tại Tý/Ngọ (Miếu); không sử dụng nhánh Dần/Thân/Thìn/Tuất do rào chắn an toàn nội dung, và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
    practicalCue: (b) => `Với Phá Quân (Miếu) tại Phu Thê ${b}, giữ nhịp tìm hiểu chín muồi và thống nhất kế hoạch công việc – nơi ở chung giúp giảm cảm giác xa cách về sau.`,
    meaning: 'Nguồn nêu nền tảng đời sống chung có thể ổn nhưng gợi ý chậm nhịp cam kết để giảm nguy cơ xa cách. Đây là góc nhìn tham khảo, không ấn định tuổi kết hôn hay dự báo chia ly.',
  },
];

interface PairMajorRuleSpec {
  palace: 'Quan Lộc' | 'Phu Thê';
  stars: readonly [string, string];
  section: string;
  branches: readonly string[];
  flipDetail: string;
  practicalCue: string;
  meaning: string;
}

const PAIR_MAJOR_EXPANSION_RULES: readonly PairMajorRuleSpec[] = [
  // Quan Lộc (12 direct major-star pairs)
  {
    palace: 'Quan Lộc',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '8.2',
    branches: ['Thìn', 'Tuất'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Liêm Trinh – Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất; đổi hướng nếu tách đơn thủ hoặc sang cặp Liêm–Sát/Liêm–Phá/Liêm–Tham',
    practicalCue: 'Tận dụng lợi thế vừa chặt chẽ trong nguyên tắc vừa bền bỉ trong quản trị nguồn lực để đảm nhận các vị trí điều phối dự án dài hạn.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận kết hợp giữa kỷ luật thực thi và khả năng quản trị nguồn lực bền vững, có cơ sở xây dựng uy tín vững chắc. Đây là góc nhìn tham khảo, không bảo đảm chức vị hay giàu sang.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '8.2',
    branches: ['Mão', 'Dậu'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu; đổi hướng nếu sang cặp Liêm–Phủ, Liêm–Tướng hoặc đơn thủ',
    practicalCue: 'Cân nhắc ưu tiên các vai trò đo kết quả bằng tay nghề kỹ thuật, sản phẩm thực tế hoặc hoạt động thương mại thay vì bám chặt thang bậc hành chính cứng nhắc.',
    meaning: 'Nguồn lưu ý con đường hành chính hoặc chức vị thuần túy dễ gây cảm giác gò bó, kém toại nguyện, đồng thời gợi mở hướng thực tế về kỹ thuật chuyên môn hoặc kinh doanh thương mại. Đây là gợi ý đối chiếu, không ấn định giới hạn nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '8.3',
    branches: ['Tý'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Tý (đều Vượng); tại Ngọ (đều Hãm) đổi sang hướng kỹ nghệ/doanh thương',
    practicalCue: 'Có thể phát huy vai trò tham mưu chiến lược, phản biện xây dựng hoặc điều phối chính sách nơi cần góc nhìn điềm tĩnh và khách quan.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho uy tín nghề nghiệp cùng thế mạnh góp ý, tham mưu thẳng thắn và khéo léo với cấp trên. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm vị trí.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '8.3',
    branches: ['Ngọ'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Ngọ (đều Hãm); khác hẳn vị trí Tý (đều Vượng)',
    practicalCue: 'Cân nhắc các lĩnh vực kỹ nghệ, sản phẩm dịch vụ hoặc thương mại thực chiến nơi năng lực thực thi được đo trực tiếp bằng giá trị thị trường.',
    meaning: 'Nguồn gợi hướng thực tế nghiêng về chuyên môn kỹ thuật, sản xuất hoặc kinh doanh thương mại hơn là theo đuổi đường công danh hành chính thuần túy. Đây là gợi mở đối chiếu, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '8.3',
    branches: ['Dần', 'Thân'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Thiên Lương đồng cung tại Dần/Thân; đổi hướng nếu tách đơn thủ',
    practicalCue: 'Đối chiếu thế mạnh bền bỉ và tinh thần hướng dẫn với các ngành giáo dục, chăm sóc sức khỏe, cố vấn chuyên môn hoặc quản trị tổ chức.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự nghiệp ổn định, gợi các nhóm lĩnh vực nặng về chuyên môn phục vụ, đào tạo, y tế hoặc quản trị công. Đây là hướng tham khảo để đối chiếu với nền tảng học tập, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Cự Môn'],
    section: '8.3',
    branches: ['Sửu', 'Mùi'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi; bỏ yếu tố dự báo cực đoan của sách cũ',
    practicalCue: 'Chủ động tìm cố vấn nghề nghiệp đáng tin cậy và chuẩn hóa trao đổi công việc bằng văn bản rõ ràng để tránh hiểu lầm tích tụ.',
    meaning: 'Nguồn lưu ý lộ trình công danh dễ vất vả, cần sự dìu dắt của người đi trước và chú ý giao tiếp minh bạch để hạn chế thị phi nơi làm việc. Đây không phải dự báo tranh chấp pháp lý cố định.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Vũ Khúc', 'Phá Quân'],
    section: '8.4',
    branches: ['Tỵ', 'Hợi'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Vũ Khúc – Phá Quân đồng cung tại Tỵ/Hợi; đổi hướng khi tách đơn thủ (Thìn/Tuất) hoặc sang cặp Vũ–Phủ/Vũ–Tướng/Vũ–Tham/Vũ–Sát',
    practicalCue: 'Cân nhắc các vai trò kinh doanh, phát triển thị trường hoặc tự chủ vận hành nơi tinh thần quyết đoán và thực tế được phát huy rõ nét.',
    meaning: 'Nguồn lưu ý con đường điều hành cứng nhắc hoặc chức vị truyền thống dễ vất vả, trong khi hướng kinh doanh, thương mại thực tế dễ tạo cảm giác phù hợp và chủ động hơn. Đây là hướng tham khảo, không bảo đảm kết quả kinh doanh.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '8.5',
    branches: ['Dần'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Dần (đều Vượng); tại Thân (Thái Dương Hãm, Cự Môn Đắc) đổi sang nhịp thăng giáng và chậm thành',
    practicalCue: 'Phát huy khả năng phân tích logic, thuyết trình minh bạch và xét đoán vấn đề trong các vai trò pháp lý, chính sách, kiểm toán hoặc chiến lược.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận nổi bật về uy tín nghề nghiệp cùng thế mạnh lập luận, phân tích và xét đoán rõ ràng, gợi mở các mảng liên quan đến pháp chế, kiểm định hoặc tư vấn chuyên sâu. Đây là hướng đối chiếu, không bảo đảm vị trí.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '8.5',
    branches: ['Thân'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Thân (khác hẳn vị trí Dần đều Vượng)',
    practicalCue: 'Đặt mục tiêu dài hơi, giữ hồ sơ trao đổi công việc chặt chẽ để tránh thị phi không đáng có khi còn ở chặng tích lũy.',
    meaning: 'Nguồn lưu ý nhịp thăng tiến giai đoạn đầu dễ lên xuống thất thường và dễ vướng tranh luận, thị phi, nhưng càng tích lũy lâu dài về hậu vận càng dễ ổn định và hài lòng hơn. Đây là điểm tham khảo theo điều kiện, không ấn định trắc trở.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '8.5',
    branches: ['Mão'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Mão (đều Vượng); tại Dậu (đều Hãm) đổi sang nhịp đến muộn và vất vả hơn',
    practicalCue: 'Đầu tư bài bản vào nền tảng học thuật hoặc chứng chỉ chuyên sâu ngay từ sớm để tận dụng lợi thế tích lũy uy tín lâu dài.',
    meaning: 'Nguồn ghi nhận nhịp công danh dễ sớm có dấu ấn, gợi mở các lĩnh vực dựa trên chuyên môn chuẩn mực và uy tín dài hạn như y dược, đào tạo hoặc nghiên cứu. Đây là gợi ý đối chiếu, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '8.5',
    branches: ['Dậu'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Dậu (đều Hãm); khác hẳn vị trí Mão (đều Vượng)',
    practicalCue: 'Kiên trì tích lũy chuyên môn sâu có tính ứng dụng bền bỉ thay vì nản lòng khi tốc độ ghi nhận ở chặng đầu chưa nhanh như kỳ vọng.',
    meaning: 'Nguồn lưu ý dù có năng lực nhưng nhịp gặp thời thường chậm và giai đoạn đầu dễ vất vả, đồng thời gợi hướng chuyên môn bền vững như y dược, đào tạo hoặc công việc nặng kỹ năng lõi. Đây không phải giới hạn thành tựu.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '8.6',
    branches: ['Dần'],
    flipDetail: 'chỉ áp dụng cho Thiên Cơ – Thái Âm đồng cung tại Dần (đều Hãm); nhánh Thân tạm giữ tách riêng do lỗi in bản số hóa',
    practicalCue: 'Kiên trì trau dồi chuyên môn lõi hoặc kỹ năng kinh doanh thực tế và đặt kế hoạch tích lũy nhiều năm thay vì kỳ vọng kết quả nhanh.',
    meaning: 'Nguồn gợi mở hướng chuyên môn về y khoa, đào tạo hoặc kinh doanh nhưng lưu ý tại vị trí Dần nhịp tiến thường đến muộn và gặp nhiều trở ngại hơn. Đây là điểm tham khảo để chuẩn bị sức bền dài hạn.',
  },
  // Phu Thê (13 direct major-star pairs)
  {
    palace: 'Phu Thê',
    stars: ['Tử Vi', 'Tham Lang'],
    section: '14.1',
    branches: ['Mão', 'Dậu'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Tử Vi – Tham Lang đồng cung trực tiếp tại Mão/Dậu; đổi hướng nếu tách đơn thủ hoặc sang cặp Tử–Phủ/Tử–Tướng/Tử–Sát/Tử–Phá',
    practicalCue: 'Xây dựng ranh giới tin cậy minh bạch và trao đổi thẳng thắn khi có bất an cảm xúc thay vì để nghi ngờ tích tụ.',
    meaning: 'Nguồn gợi ý chậm nhịp cam kết để quan hệ thêm chín chắn và lưu ý dễ phát sinh bất hòa do tính nhạy cảm hoặc ghen tuông trong đời sống chung. Đây là điểm tham khảo giao tiếp, không dự báo đổ vỡ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '14.2',
    branches: ['Thìn', 'Tuất'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Liêm Trinh – Thiên Phủ đồng cung tại Thìn/Tuất; đổi hướng nếu tách đơn thủ hoặc sang cặp Liêm–Tướng/Liêm–Sát/Liêm–Phá/Liêm–Tham',
    practicalCue: 'Tôn trọng lập trường riêng của mỗi người và thống nhất sớm nguyên tắc tài chính – sinh hoạt chung để cá tính mạnh trở thành điểm tựa thay vì va chạm.',
    meaning: 'Nguồn gợi ý chậm nhịp lập gia đình và mô tả cả hai đều có cá tính mạnh, nhưng có nền tảng vững để đồng hành lâu dài và xây dựng đời sống chung ổn định. Đây là góc nhìn tham khảo, không bảo đảm tài sản hay hôn nhân.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '14.2',
    branches: ['Mão', 'Dậu'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu; đổi hướng khi sang cặp Liêm–Phủ hoặc đơn thủ',
    practicalCue: 'Thống nhất sớm kế hoạch tài chính chung và giữ thói quen kết nối đều đặn khi công việc đòi hỏi xa nhau.',
    meaning: 'Nguồn lưu ý đời sống chung dễ gặp bất hòa, khoảng cách địa lý hoặc áp lực sinh kế cần hai bên chủ động chia sẻ. Đây là điểm thận trọng tham khảo, không dự báo chia ly hay túng thiếu cố định.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '14.3',
    branches: ['Dần', 'Thân'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Thiên Lương đồng cung tại Dần/Thân; đổi hướng khi tách đơn thủ',
    practicalCue: 'Trân trọng những mối quan hệ có nền tảng hiểu biết chung về giá trị sống và gia đình.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự hòa hợp, quan hệ thường nảy nở từ môi trường quen biết sẵn có hoặc gia đình thân tình từ trước. Đây là cách đọc tham khảo, không ấn định tuổi kết hôn hay giàu sang.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '14.3',
    branches: ['Tý'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Tý (đều Vượng); tại Ngọ (đều Hãm) chuyển sang gợi ý chậm nhịp cam kết',
    practicalCue: 'Nuôi dưỡng sự lắng nghe, tôn trọng ý kiến của bạn đời và cùng chia sẻ trách nhiệm chung một cách linh hoạt.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự gắn kết tự nhiên và tinh thần tôn trọng, nâng đỡ lẫn nhau trong đời sống chung. Không dùng đoạn sách để gán vai giới tính cố định.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '14.3',
    branches: ['Ngọ'],
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Ngọ (đều Hãm); khác hẳn vị trí Tý (đều Vượng)',
    practicalCue: 'Cho mối quan hệ đủ thời gian trải qua các tình huống thực tế trước khi đưa ra quyết định cam kết dài hạn.',
    meaning: 'Nguồn gợi ý nên chậm nhịp lập gia đình để hai bên có thêm độ chín và hạn chế nguy cơ xa cách. Đây là góc nhìn tham khảo, không dự báo chia ly hay ấn định tuổi kết hôn.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Cự Môn'],
    section: '14.3',
    branches: ['Sửu', 'Mùi'],
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi; chỉ nêu góc nhìn tham khảo, không diễn giải thành kết cục cố định',
    practicalCue: 'Khi cả hai đều nhanh nhạy và có chính kiến riêng, đặt quy ước trao đổi bình tĩnh giúp giảm hiểu lầm kéo dài.',
    meaning: 'Nguồn mô tả cả hai đều sắc sảo, thông minh nhưng dễ có giai đoạn xa cách hoặc khác biệt cách biểu đạt cần kiên nhẫn dung hòa. Đây là lưu ý giao tiếp, không dự báo chia ly.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '14.5',
    branches: ['Dần'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Dần (đều Vượng); tại Thân (Thái Dương Hãm, Cự Môn Đắc) chuyển sang gợi ý chậm nhịp cam kết',
    practicalCue: 'Xem khác biệt quan điểm là cơ hội làm rõ kỳ vọng chung thay vì giữ căng thẳng âm ỉ trong sinh hoạt hằng ngày.',
    meaning: 'Nguồn nêu hai bên đôi khi tranh luận hoặc bất đồng quan điểm nhưng vẫn có nền tảng ổn định để gắn bó lâu dài. Đây là góc nhìn tham khảo, không bảo đảm giàu sang hay kết cục hôn nhân.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '14.5',
    branches: ['Thân'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Thân (khác hẳn vị trí Dần đều Vượng)',
    practicalCue: 'Dành đủ thời gian kiểm chứng sự hòa hợp về cách giao tiếp và xử lý mâu thuẫn trước khi gắn bó dài lâu.',
    meaning: 'Nguồn gợi ý nên chậm nhịp tiến tới cam kết lớn để giảm va chạm và nguy cơ xa cách. Đây là góc nhìn tham khảo, không dự báo chia ly hay ấn định tuổi kết hôn.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '14.12',
    branches: ['Mão'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Mão (đều Vượng); tại Dậu (đều Hãm) chuyển sang lưu ý trắc trở giai đoạn đầu; không dùng nhánh Thiên Lương đơn thủ',
    practicalCue: 'Duy trì sự thẳng thắn, tôn trọng lẫn nhau và cùng vun đắp các mục tiêu gia đình dài hạn.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự hòa hợp và gắn bó ổn định lâu dài. Đây là cách đọc tham khảo theo điều kiện sao, không bảo đảm giàu sang hay kết cục quan hệ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '14.12',
    branches: ['Dậu'],
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Dậu (đều Hãm); khác hẳn vị trí Mão (đều Vượng)',
    practicalCue: 'Ưu tiên sự kiên nhẫn trong giai đoạn tìm hiểu và thống nhất kế hoạch gia đình rõ ràng trước khi tiến tới bước ngoặt lớn.',
    meaning: 'Nguồn lưu ý quá trình tiến tới hôn nhân dễ gặp trắc trở và gợi ý chậm nhịp tìm hiểu để giảm va chạm. Đây không phải dự báo điềm xấu hay tan vỡ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '14.6',
    branches: ['Thân'],
    flipDetail: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung tại Thân (đều Vượng); tại Dần (đều Hãm) đổi sang lưu ý trở ngại cưới hỏi và nên chậm nhịp cam kết',
    practicalCue: 'Phát huy sự tôn trọng năng lực riêng của nhau và cùng hoạch định mục tiêu chung dài hạn.',
    meaning: 'Nguồn ghi nhận dấu hiệu thuận cho sự tương xứng về năng lực và khả năng sớm ổn định nhịp sống chung. Không dùng đoạn sách để gán vai giới tính hay bảo đảm tài sản.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '14.6',
    branches: ['Dần'],
    flipDetail: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung tại Dần (đều Hãm); khác hẳn vị trí Thân (đều Vượng)',
    practicalCue: 'Giữ giao tiếp bình đẳng, tránh để áp lực công việc hoặc sự cầu toàn gây căng thẳng khi chuẩn bị cam kết dài hạn.',
    meaning: 'Nguồn nêu cả hai đều có năng lực riêng nhưng quá trình tiến tới gắn bó dễ có trở ngại, gợi ý chậm nhịp cam kết để giảm bất hòa hoặc xa cách. Không dùng đoạn sách để gán vai giới tính.',
  },
];

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  if (palace.trangSinhLabel === name || palace.thaiTueLabel === name) return true;
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

function hasInTamPhuong(
  palace: WebPalaceViewModel,
  palacesByBranch: readonly WebPalaceViewModel[],
  name: string,
): boolean {
  const idx = palace.branchIndex;
  const indices = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  return indices.some((i) => {
    const target = palacesByBranch.find((p) => p.branchIndex === i);
    return target ? hasResident(target, name) : false;
  });
}

function hasDirectKinhOrKy(palace: WebPalaceViewModel): boolean {
  return hasResident(palace, 'Kình Dương') || hasResident(palace, 'Hóa Kỵ');
}

function isPalaceClear(palace: WebPalaceViewModel): boolean {
  return !palace.tuanTrung && !palace.trietLo && !hasDirectKinhOrKy(palace);
}

function quanLocVcdExceptionNote(
  palace: WebPalaceViewModel,
  palacesByBranch: readonly WebPalaceViewModel[],
): GroundedReadingNote | undefined {
  if (
    palace.palaceName !== 'Quan Lộc' ||
    !palace.voChinhDieu ||
    palace.majorStars.length !== 0 ||
    hasDirectKinhOrKy(palace)
  ) {
    return undefined;
  }

  const idx = palace.branchIndex;
  const illuminatingIndices = [(idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  let sunHit: { palaceName: string; branchVi: string; brightnessVi: string } | undefined;
  let moonHit: { palaceName: string; branchVi: string; brightnessVi: string } | undefined;

  for (const targetIdx of illuminatingIndices) {
    const target = palacesByBranch.find((p) => p.branchIndex === targetIdx);
    if (!target) continue;
    // Check ONLY direct majorStars on illuminating palaces — never borrowedMajorStars.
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

  // Plain damped VCD (L10458–10468, neither bright Nhật–Nguyệt nor Tuần/Triệt) MUST stay abstained.
  if (!hasBrightNhatNguyet && !hasTuanTriet) return undefined;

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
  const nnPart =
    sunHit && moonHit
      ? `Thái Dương (${sunHit.brightnessVi}) tại ${sunHit.palaceName} ${sunHit.branchVi} và Thái Âm (${moonHit.brightnessVi}) tại ${moonHit.palaceName} ${moonHit.branchVi} xung/hợp chiếu`
      : '';

  if (hasBrightNhatNguyet && hasTuanTriet) {
    return {
      term: 'Vô Chính Diệu (Nhật – Nguyệt sáng chiếu, Tuần/Triệt án ngữ)',
      section: '8.45',
      palace: 'Quan Lộc',
      condition: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, có Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu cùng ${tuanTrietLabel} án ngữ`,
      placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ và được ${nnPart}.`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: ngoại lệ thuận nổi bật này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm đều sáng (Miếu/Vượng/Đắc) cư trực tiếp ở cung xung/hợp chiếu cùng Tuần/Triệt án ngữ; bỏ Tuần/Triệt thì chuyển về nhánh chỉ có Nhật–Nguyệt sáng chiếu; nếu Thái Dương hoặc Thái Âm rơi Hãm/không chiếu mà còn Tuần/Triệt thì chuyển sang nhánh biến động; thiếu cả hai điều kiện sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không suy diễn từ sao mượn); cũng đổi khi cung có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} hội đủ Nhật–Nguyệt sáng chiếu và ${tuanTrietLabel}, có thể tận dụng thế mạnh tổ chức, điều phối nguồn lực theo từng giai đoạn rõ mốc thay vì bám một danh xưng cố định.`,
      meaning:
        'Nguồn xếp Quan Lộc Vô Chính Diệu có đồng thời Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu và Tuần/Triệt án ngữ là ngoại lệ thuận nổi bật nhất mục 8.45, gợi hướng phát triển mạnh về tổ chức, điều phối hoặc kinh tế; không bảo đảm chức vụ.',
      source:
        'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45; đối chiếu độ sáng Thái Dương mục 3.5 và Thái Âm mục 3.8.',
    };
  }

  if (hasBrightNhatNguyet) {
    return {
      term: 'Vô Chính Diệu (Nhật – Nguyệt sáng chiếu)',
      section: '8.45',
      palace: 'Quan Lộc',
      condition: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, được Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu`,
      placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); được ${nnPart}.`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Quan Lộc Vô Chính Diệu được đồng thời Thái Dương và Thái Âm đều sáng (Miếu/Vượng/Đắc) cư trực tiếp ở cung xung/hợp chiếu; thêm Tuần/Triệt án ngữ sẽ nâng sang nhánh kết hợp; nếu một trong hai sao rơi Hãm hoặc không chiếu trực tiếp ở tam phương tứ chính sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không tính sao mượn như sao cư trực tiếp); cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} được Nhật–Nguyệt sáng chiếu, có thể ưu tiên các vai trò quản trị, chính sách hoặc kinh tế cần tầm nhìn tổng hợp thay vì thu hẹp trong một lối đi đơn lẻ.`,
      meaning:
        'Nguồn xem Quan Lộc Vô Chính Diệu được Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu là ngoại lệ thuận, gợi thế mạnh quản trị, chính sách hoặc kinh tế; không bảo đảm địa vị.',
      source:
        'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45; đối chiếu độ sáng Thái Dương mục 3.5 và Thái Âm mục 3.8.',
    };
  }

  return {
    term: 'Vô Chính Diệu (Tuần/Triệt án ngữ)',
    section: '8.45',
    palace: 'Quan Lộc',
    condition: `Quan Lộc Vô Chính Diệu tại ${palace.branchVi}, có ${tuanTrietLabel} án ngữ`,
    placementVi: `Cung Quan Lộc tại chi ${palace.branchVi}: cung Vô Chính Diệu (${borrowedPart}); có ${tuanTrietLabel} án ngữ.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: ngoại lệ này chỉ áp dụng khi Quan Lộc Vô Chính Diệu có Tuần hoặc Triệt án ngữ trực tiếp; thêm Thái Dương và Thái Âm cùng sáng (Miếu/Vượng/Đắc) xung/hợp chiếu sẽ chuyển sang nhánh thuận nổi bật hơn; bỏ Tuần/Triệt mà không có Nhật–Nguyệt cùng sáng chiếu sẽ trở về diện Vô Chính Diệu thường và tạm dừng đọc có giải thích (mục 8.45, không tính sao mượn như sao cư trực tiếp); cũng đổi khi có Kình Dương/Hóa Kỵ trực tiếp, thiếu giờ sinh hoặc đổi phái.',
    practicalCueVi: `Với Quan Lộc Vô Chính Diệu tại ${palace.branchVi} có ${tuanTrietLabel}, khi có nhịp bật lên trong công việc, việc củng cố nền chuyên môn và quỹ dự phòng sớm giúp giảm rủi ro đảo chiều nhanh.`,
    meaning:
      'Nguồn xem Quan Lộc Vô Chính Diệu có Tuần/Triệt án ngữ là ngoại lệ đặc biệt: ban đầu nhiều trở ngại, về sau vẫn có cơ hội bật lên nhưng dễ lên xuống nhanh và khó giữ bền nếu thiếu nền tảng; không dự báo biến cố cố định.',
    source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.45.',
  };
}

function flipAndCueForGlossaryNote(
  section: string,
  palace: WebPalaceViewModel,
): { flipConditionVi: string; practicalCueVi?: string } {
  switch (section) {
    case '8.3':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Tỵ/Hợi; đổi hướng ở Mão hoặc khi có chính tinh khác đồng cung'),
        practicalCueVi: `Với Thiên Đồng tại Quan Lộc ${palace.branchVi}, có thể cân nhắc các môi trường làm việc linh hoạt hoặc có yếu tố di chuyển thay vì đóng khung một vị trí cố định.`,
      };
    case '8.12':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Lương đơn thủ trực tiếp tại Sửu/Mùi; đổi hướng ở chi khác hoặc khi đồng cung Thái Dương, Thiên Cơ, Thiên Đồng'),
        practicalCueVi: `Với Thiên Lương đơn thủ tại Quan Lộc ${palace.branchVi}, có thể lấy các lĩnh vực nặng về chuyên môn phục vụ, hướng dẫn hoặc trao đổi thực tế làm mốc đối chiếu với nền tảng học tập hiện có.`,
      };
    case '8.13':
      return {
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), và đổi hẳn khi rơi sang Thìn/Tuất (Hãm) hoặc đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Miếu) tại Quan Lộc ${palace.branchVi}, nên chia rõ mục tiêu thử thách thành từng chặng để giảm rủi ro dồn áp lực cùng lúc.`,
      };
    case '8.15':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Quan Lộc; thiếu một trong hai sao sẽ không giữ nhánh này'),
      };
    case '8.18':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Quan Lộc; đổi hướng nếu bị Tuần, Triệt, Kình Dương hoặc Hóa Kỵ tác động'),
      };
    case '8.22':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Quan Lộc; nếu ở cung khác (như Phu Thê hay Tài Bạch) thì chủ đề thay đổi'),
      };
    case '8.39':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Bạch Hổ và Tấu Thư cùng cư trực tiếp tại Quan Lộc'),
      };
    case '14.3':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Mão; khác với Tỵ/Hợi ở Quan Lộc và đổi hướng ở chi khác hoặc khi có chính tinh đồng cung'),
      };
    case '14.8':
      return {
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thái Âm đơn thủ trực tiếp tại Dậu/Tuất/Hợi; đổi hướng ở các chi khác hoặc khi có chính tinh đồng cung'),
      };
    case '14.13':
      return {
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
        practicalCueVi: `Với Thất Sát tại Phu Thê ${palace.branchVi}, khi cả hai đều có chính kiến mạnh, việc thống nhất cách trao đổi khi bất đồng quan trọng hơn việc phân thắng thua.`,
      };
    case '14.16':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Phu Thê'),
      };
    case '14.23':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Phu Thê'),
      };
    case '14.24':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Phu Thê; khác với Thiên Mã ở Quan Lộc hay Tài Bạch'),
      };
    case '14.25':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Thái Tuế cư trực tiếp tại Phu Thê; một phụ tinh đơn lẻ đổi sắc thái mạnh theo chính tinh và các sao đồng cung'),
      };
    case '14.26':
      return {
        flipConditionVi: buildFlipCondition('chỉ xét khi Phục Binh cư trực tiếp tại Phu Thê'),
      };
    case '14.28':
      return {
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Ân Quang và Thiên Quý cùng cư trực tiếp tại Phu Thê'),
      };
    default:
      return { flipConditionVi: buildFlipCondition() };
  }
}

function focusStarExtraNotes(
  palace: WebPalaceViewModel,
  palacesByBranch: readonly WebPalaceViewModel[],
): GroundedReadingNote[] {
  const out: GroundedReadingNote[] = [];
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const clear = isPalaceClear(palace);
  const career = palace.palaceName === 'Quan Lộc';
  const love = palace.palaceName === 'Phu Thê';
  if (!career && !love) return out;

  // Condition Family 0: II.8.45 Quan Lộc Vô Chính Diệu deterministic exceptions (plain VCD stays abstained)
  if (career) {
    const vcdNote = quanLocVcdExceptionNote(palace, palacesByBranch);
    if (vcdNote) out.push(vcdNote);
  }

  // Condition Family 0b: Verified single major-star rules in Quan Lộc (II.8) & Phu Thê (II.14)
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const resident = majors[0]!;
    const br = formatBrightnessVi(resident.brightness);
    if (br) {
      const matched = SINGLE_MAJOR_EXPANSION_RULES.find(
        (rule) =>
          rule.palace === palace.palaceName &&
          rule.star === resident.name &&
          rule.branches.includes(palace.branchVi) &&
          rule.brightnesses.includes(br),
      );
      if (matched) {
        out.push({
          term: matched.star,
          section: matched.section,
          palace: matched.palace,
          condition: `${matched.star} đơn thủ tại ${palace.branchVi}, độ ${br}`,
          placementVi: describePalacePlacement(palace, [matched.star]),
          flipConditionVi: buildFlipCondition(matched.flipDetail),
          practicalCueVi: matched.practicalCue(palace.branchVi),
          meaning: matched.meaning,
          source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${matched.section}; đối chiếu độ ${br} tại mục ${matched.brightnessRef}.`,
        });
      }
    }
  }

  // Condition Family 1: Thiên Tướng — II.8.11 & II.14.11 (Hãm đơn thủ Mão/Dậu, Liêm–Tướng Tý/Ngọ, Vũ–Tướng Dần/Thân)
  if (clear && !palace.voChinhDieu && majors.length === 1 && majors[0]?.name === 'Thiên Tướng' &&
      ['Mão', 'Dậu'].includes(palace.branchVi)) {
    const br = formatBrightnessVi(majors[0].brightness);
    if (br === 'Hãm') {
      out.push(career ? {
        term: 'Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác hẳn với Sửu/Mùi hoặc Tỵ/Hợi (Đắc), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Quan Lộc ${palace.branchVi}, nên đánh giá đường nghề theo độ bền từng chặng và tích lũy năng lực lõi thay vì kỳ vọng thăng tiến thẳng một mạch.`,
        meaning: 'Nguồn lưu ý vị trí khởi đầu thường khiêm tốn và nhịp thăng tiến dễ lên xuống thất thường. Đây là cách đọc có điều kiện, không ấn định giới hạn nghề nghiệp của bạn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11; đối chiếu độ Hãm tại mục 3.11.',
      } : {
        term: 'Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) có nhiều trở ngại hơn so với Tỵ/Hợi/Sửu/Mùi (Đắc), và đổi hướng khi có Tử Vi, Liêm Trinh hoặc Vũ Khúc đồng cung'),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Phu Thê ${palace.branchVi}, nên cho giai đoạn tìm hiểu và thống nhất kỳ vọng thêm thời gian trước khi cam kết lớn.`,
        meaning: 'Nguồn lưu ý dễ gặp trở ngại trong giai đoạn tiến tới gắn bó và gợi ý chậm nhịp lập gia đình để giảm va chạm. Đây không phải dự báo chia ly hay định sẵn tuổi kết hôn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Hãm tại mục 3.11.',
      });
    }
  }

  if (clear && !palace.voChinhDieu && majors.length === 2 && majorNames.has('Thiên Tướng')) {
    if (majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Liêm Trinh – Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi cả Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; đổi hướng nếu tách đơn thủ hoặc có Tuần/Triệt/Kình/Kỵ'),
        meaning: 'Nguồn nhấn vào khả năng đảm nhiệm đồng thời chuyên môn và tổ chức, dễ xây dựng uy tín trong công việc. Đây là hướng đối chiếu, không bảo đảm địa vị hay thu nhập.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11.',
      } : {
        term: 'Liêm Trinh – Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với Vũ–Tướng hay đơn thủ Sửu/Mùi/Tỵ/Hợi'),
        practicalCueVi: `Với Liêm Trinh – Thiên Tướng tại Phu Thê ${palace.branchVi}, nên chú ý hạ nhiệt sớm khi bất đồng quan điểm để tránh tranh luận kéo dài.`,
        meaning: 'Nguồn lưu ý hai người dễ nảy sinh bất hòa nếu thiếu cách dung hòa trong đời sống chung. Đây là điểm cần chú ý, không phải dự báo chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11.',
      });
    }
    if (majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Vũ Khúc – Thiên Tướng',
        section: '8.11',
        palace: 'Quan Lộc',
        condition: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; đổi hướng nếu thiếu một sao hoặc gặp Tuần/Triệt/Kình/Kỵ'),
        meaning: 'Nguồn nêu đường công việc tổ chức lẫn hướng kinh doanh thực tế đều có cơ sở thuận lợi. Đây là góc nhìn tham khảo, không bảo đảm kết quả tài chính.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.11.',
      } : {
        term: 'Vũ Khúc – Thiên Tướng',
        section: '14.11',
        palace: 'Phu Thê',
        condition: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; bỏ câu phân vai giới tính của sách'),
        practicalCueVi: `Với Vũ Khúc – Thiên Tướng tại Phu Thê ${palace.branchVi}, khi cả hai đều cứng cỏi, việc phân định rõ ranh giới quyết định chung–riêng giúp giảm xích mích về sau.`,
        meaning: 'Nguồn mô tả cả hai bên đều có cá tính vững, giai đoạn đầu dễ hòa thuận nhưng về sau dễ phát sinh xích mích khi giữ ý riêng. Không dùng đoạn này để gán vai giới tính hay bảo đảm tài sản.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11.',
      });
    }
  }

  // Condition Family 2: Thất Sát — II.8.13 & II.14.13 (Thìn/Tuất Hãm, Tý/Ngọ Phu Thê, Vũ–Sát Mão/Dậu, Tử–Sát Tỵ/Hợi Phu Thê)
  if (clear && !palace.voChinhDieu && majors.length === 1 && majors[0]?.name === 'Thất Sát') {
    const br = formatBrightnessVi(majors[0].brightness);
    if (['Thìn', 'Tuất'].includes(palace.branchVi) && br === 'Hãm') {
      out.push(career ? {
        term: 'Thất Sát',
        section: '8.13',
        palace: 'Quan Lộc',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát tại Thìn/Tuất (Hãm) khác hẳn với Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Hãm) tại Quan Lộc ${palace.branchVi}, nên đặt ngưỡng kiểm soát rủi ro rõ ràng trước khi nhận vai trò áp lực cao hoặc đổi hướng đột ngột.`,
        meaning: 'Nguồn lưu ý công việc thiên về thực thi áp lực nhưng khó giữ bền lâu nếu thiếu điểm tựa, rủi ro dễ đi kèm thành quả. Đây không phải dự báo tai họa hay thất bại.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13; đối chiếu độ Hãm tại mục 3.13.',
      } : {
        term: 'Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng thử thách hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc'),
        practicalCueVi: `Với Thất Sát (Hãm) tại Phu Thê ${palace.branchVi}, nên trao đổi sớm về cách xử lý xung đột và tránh quyết định cảm tính lúc căng thẳng.`,
        meaning: 'Nguồn lưu ý đời sống chung dễ trải qua nhiều thử thách và xung đột cần xử lý kiên nhẫn. Không dùng câu sách để dự báo số lần kết hôn hay tai họa.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Hãm tại mục 3.13.',
      });
    } else if (love && ['Tý', 'Ngọ'].includes(palace.branchVi) && br === 'Miếu') {
      out.push({
        term: 'Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Miếu`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition('Thất Sát tại Tý/Ngọ (Miếu) khác sắc thái với Dần/Thân (Miếu) và Thìn/Tuất (Hãm), cũng khác khi đồng cung Liêm Trinh/Tử Vi/Vũ Khúc'),
        meaning: 'Nguồn lưu ý dễ bất hòa nếu cam kết quá sớm và gợi ý dành đủ thời gian tìm hiểu trước khi gắn bó. Đây là cách đọc để đối chiếu, không dự báo chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Miếu tại mục 3.13.',
      });
    }
  }

  if (clear && !palace.voChinhDieu && majors.length === 2 && majorNames.has('Thất Sát')) {
    if (majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(palace.branchVi)) {
      out.push(career ? {
        term: 'Vũ Khúc – Thất Sát',
        section: '8.13',
        palace: 'Quan Lộc',
        condition: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; đổi hướng nếu đơn thủ hoặc sang cặp Tử–Sát, Liêm–Sát'),
        meaning: 'Nguồn nêu khả năng bứt phá trong việc nặng hoặc môi trường xa, nhưng vị trí công việc dễ lên xuống thất thường. Đây không phải dự báo chắc chắn về thăng trầm.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.13.',
      } : {
        term: 'Vũ Khúc – Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với Tử–Sát (Tỵ/Hợi) hoặc Liêm–Sát (Sửu/Mùi)'),
        practicalCueVi: `Với Vũ Khúc – Thất Sát tại Phu Thê ${palace.branchVi}, cần sớm gỡ những khác biệt nhỏ trước khi tích tụ thành tranh chấp cứng nhắc giữa hai lập trường mạnh.`,
        meaning: 'Nguồn lưu ý mức căng thẳng dễ cao khi cả hai giữ lập trường mạnh và cần ranh giới giao tiếp rõ ràng. Không diễn giải câu sách thành dự báo tai họa hay chia ly.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13.',
      });
    }
    if (love && majorNames.has('Tử Vi') && ['Tỵ', 'Hợi'].includes(palace.branchVi)) {
      out.push({
        term: 'Tử Vi – Thất Sát',
        section: '14.13',
        palace: 'Phu Thê',
        condition: `Tử Vi và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Tử Vi', 'Thất Sát']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Tử Vi và Thất Sát cùng cư trực tiếp tại Tỵ/Hợi; đổi hướng nếu đơn thủ hoặc đổi cặp chính tinh'),
        meaning: 'Nguồn nêu giai đoạn đầu dễ có trở ngại và gợi ý chậm nhịp cam kết thì dễ ổn định hơn về sau. Đây là cách đọc tham khảo, không định sẵn thời điểm kết hôn.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13.',
      });
    }
  }

  // Condition Family 3: Hóa Kỵ — II.8.19 & II.14.22 (cross-ref II.3.26)
  // Guarded conservatively by !tuanTrung && !trietLo in continuous reading.
  const residents = [...palace.majorStars, ...palace.minorStars];
  const kyStar = residents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  if (kyStar && !palace.tuanTrung && !palace.trietLo) {
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    const dacNote = isDac
      ? ` Tại chi ${palace.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn so với các chi khác).`
      : '';
    if (career) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(palace.branchVi) &&
        majorNames.has('Thái Dương') &&
        majorNames.has('Thái Âm');
      const isLiemThamTyHoi =
        ['Tỵ', 'Hợi'].includes(palace.branchVi) &&
        majorNames.has('Liêm Trinh') &&
        majorNames.has('Tham Lang');
      if (!isNhatNguyetSuuMui && !isLiemThamTyHoi) {
        out.push({
          term: 'Hóa Kỵ',
          section: '8.19',
          palace: 'Quan Lộc',
          condition: `Hóa Kỵ cư trực tiếp tại ${palace.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
          placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
          flipConditionVi: `Điều kiện làm đổi lời luận: nếu Hóa Kỵ đóng tại Sửu/Mùi cùng Thái Dương và Thái Âm đồng cung thì nguồn đổi hẳn sang cách đọc thuận (mục 8.19 và 3.26); nếu đóng tại Tỵ/Hợi cùng Liêm Trinh – Tham Lang thì nguồn xét tác dụng chế giảm (mục 3.26); ngoài ra, nếu cung gặp Tuần hoặc Triệt, Hóa Kỵ chỉ đến từ cung đối chiếu, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`,
          practicalCueVi: `Với Hóa Kỵ tại Quan Lộc ${palace.branchVi}, khi làm việc nhóm hoặc chốt trách nhiệm nên ghi rõ phạm vi và mốc bàn giao để hạn chế hiểu lầm lặp lại.`,
          meaning: `Nguồn lưu ý Hóa Kỵ tại Quan Lộc dễ đi cùng phiền lòng hoặc trắc trở trong đường nghề.${dacNote} Một yếu tố đơn lẻ không quyết định toàn bộ sự nghiệp.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.19; đối chiếu mục 3.26.',
        });
      }
    }
  }

  // Condition Family 4: Direct major-star pairs in Quan Lộc from reviewed shared/pairReadings.ts
  // Exclude Liêm Trinh–Thất Sát (8.2) because it is already rendered by reviewedTopicContext card.
  if (career && clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = matchDirectPairReading(palace, 'Quan Lộc');
    if (pair && !(pair[1] === 'Liêm Trinh' && pair[2] === 'Thất Sát')) {
      const [, first, second, , section, reading] = pair;
      out.push({
        term: `${first} – ${second}`,
        section,
        palace: 'Quan Lộc',
        condition: `${first} và ${second} đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, [first, second]),
        flipConditionVi: buildFlipCondition(`chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`),
        meaning: `${reading} Đây là cách đọc theo tổ hợp tại cung Quan Lộc, không dự báo chắc chắn kết quả nghề nghiệp.`,
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}.`,
      });
    }
  }

  // Condition Family 5: Expanded verified direct major-star pairs (12 Quan Lộc + 13 Phu Thê)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    const matchedPair = PAIR_MAJOR_EXPANSION_RULES.find(
      (rule) =>
        rule.palace === palace.palaceName &&
        rule.branches.includes(palace.branchVi) &&
        majorNames.has(rule.stars[0]) &&
        majorNames.has(rule.stars[1]),
    );
    if (matchedPair) {
      out.push({
        term: `${matchedPair.stars[0]} – ${matchedPair.stars[1]}`,
        section: matchedPair.section,
        palace: matchedPair.palace,
        condition: `${matchedPair.stars[0]} và ${matchedPair.stars[1]} đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, matchedPair.stars),
        flipConditionVi: buildFlipCondition(matchedPair.flipDetail),
        practicalCueVi: matchedPair.practicalCue,
        meaning: matchedPair.meaning,
        source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${matchedPair.section}.`,
      });
    }
  }

  // Condition Family 6: II.8.5 Nhật–Nguyệt Sửu/Mùi at Quan Lộc with Tuần/Triệt flip (Hóa Kỵ defers to 8.19)
  if (
    career &&
    !palace.voChinhDieu &&
    majors.length === 2 &&
    majorNames.has('Thái Dương') &&
    majorNames.has('Thái Âm') &&
    ['Sửu', 'Mùi'].includes(palace.branchVi) &&
    !hasDirectKinhOrKy(palace)
  ) {
    const hasTT = Boolean(palace.tuanTrung || palace.trietLo);
    out.push({
      term: 'Thái Dương – Thái Âm',
      section: '8.5',
      palace: 'Quan Lộc',
      condition: hasTT
        ? `Thái Dương và Thái Âm đồng cung tại ${palace.branchVi} có Tuần/Triệt án ngữ`
        : `Thái Dương và Thái Âm đồng cung tại ${palace.branchVi} (không Tuần/Triệt)`,
      placementVi: describePalacePlacement(palace, ['Thái Dương', 'Thái Âm']),
      flipConditionVi: 'Điều kiện làm đổi lời luận: cặp Thái Dương – Thái Âm tại Sửu/Mùi có điểm đảo chiều rõ trong nguồn — không có Tuần/Triệt thì dễ bất đắc chí buổi đầu và chậm đạt danh vị; khi có Tuần hoặc Triệt án ngữ thì nguồn đánh giá ban đầu khó nhưng về sau chuyển mạnh sang thuận lợi nổi bật; nếu có Hóa Kỵ đồng cung (không Tuần/Triệt) thì ưu tiên quy tắc mục 8.19; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Xây dựng chiến lược nghề nghiệp dài hạn theo từng giai đoạn, không lấy độ chậm ở chặng khởi đầu để đánh giá thấp tiềm năng về sau.',
      meaning: hasTT
        ? 'Ngoại lệ đảo chiều mục 8.5: cặp Thái Dương – Thái Âm tại Sửu/Mùi có Tuần hoặc Triệt án ngữ, nguồn đánh giá giai đoạn khởi đầu nhiều trở ngại nhưng về chặng sau dễ mở ra bước tiến rõ nét. Đây là góc nhìn tham khảo theo điều kiện sao.'
        : 'Nguồn lưu ý cặp Thái Dương – Thái Âm tại Sửu/Mùi khi không có Tuần/Triệt án ngữ thường khiến giai đoạn trẻ dễ lận đận và chậm gặp dịp phát huy năng lực. Đây là góc nhìn tham khảo theo điều kiện sao.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.5; đối chiếu độ sáng mục 3.5 và 3.8.',
    });
  }

  // Condition Family 7: Special verified combos (II.8.23, II.8.32, II.14.36, II.14.48)
  if (
    career &&
    clear &&
    !palace.voChinhDieu &&
    ['Hợi', 'Tý'].includes(palace.branchVi) &&
    majorNames.has('Tham Lang') &&
    (hasResident(palace, 'Văn Xương') || hasResident(palace, 'Văn Khúc'))
  ) {
    const xk = [
      ...(hasResident(palace, 'Văn Xương') ? ['Văn Xương'] : []),
      ...(hasResident(palace, 'Văn Khúc') ? ['Văn Khúc'] : []),
    ];
    out.push({
      term: `Tham Lang – ${xk.join('/')}`,
      section: '8.23',
      palace: 'Quan Lộc',
      condition: `Tham Lang đồng cung ${xk.join(' và ')} tại ${palace.branchVi}`,
      placementVi: describePalacePlacement(palace, ['Tham Lang', ...xk]),
      flipConditionVi: buildFlipCondition('chỉ áp dụng tại chi Hợi hoặc Tý khi Tham Lang đồng cung trực tiếp với Văn Xương hoặc Văn Khúc; khác hẳn Tham Lang đơn thủ tại Tý (bị chặn an toàn ở mục 8.9)'),
      practicalCueVi: 'Kết hợp năng lực kết nối linh hoạt với thế mạnh trình bày, truyền thông hoặc sáng tạo nội dung để gia tăng độ nhận diện nghề nghiệp.',
      meaning: 'Nguồn ghi nhận tổ hợp tại Hợi/Tý làm dịu sắc thái biến động của Tham Lang, tạo cơ hội xây dựng uy tín, được nhiều người biết đến và mở rộng nguồn thu nhờ năng lực diễn đạt, giao tiếp. Đây là góc nhìn tham khảo, không bảo đảm danh tiếng hay thu nhập.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.23.',
    });
  }

  if (
    career &&
    !palace.tuanTrung &&
    !palace.trietLo &&
    hasResident(palace, 'Kình Dương') &&
    hasResident(palace, 'Lực Sĩ')
  ) {
    out.push({
      term: 'Kình Dương – Lực Sĩ',
      section: '8.32',
      palace: 'Quan Lộc',
      condition: `Kình Dương và Lực Sĩ đồng cung trực tiếp tại ${palace.branchVi}`,
      placementVi: describePalacePlacement(palace, ['Kình Dương', 'Lực Sĩ']),
      flipConditionVi: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi cả Kình Dương và Lực Sĩ cùng cư trực tiếp tại Quan Lộc (ở lá số Âm Nam / Dương Nữ, Lực Sĩ đứng cùng Đà La nên không đồng cung Kình Dương); đổi sắc thái theo chính tinh tọa thủ và bị chặn khi gặp Tuần/Triệt, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Chủ động lượng hóa thành quả bằng báo cáo rõ mốc và trao đổi minh bạch tiêu chí đánh giá với cấp quản lý để tránh làm nhiều nhưng ít được ghi nhận.',
      meaning: 'Nguồn lưu ý công sức đóng góp đôi khi chậm được cấp trên ghi nhận tương xứng và nhịp giữ vị trí dễ gặp trắc trở hoặc cảm giác bất đắc chí. Đây là điểm tham khảo để chủ động cách làm việc, không ấn định bế tắc dài hạn.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.32.',
    });
  }

  // Wave 2B Quan Lộc verified medium combo rules (8.17, 8.20, 8.30, 8.33, 8.34, 8.38, 8.40, 8.41)
  if (career) {
    const qIdx = palace.branchIndex;
    const oppPalace = palacesByBranch.find((p) => p.branchIndex === (qIdx + 6) % 12);
    const trinePalaces = [(qIdx + 4) % 12, (qIdx + 8) % 12]
      .map((i) => palacesByBranch.find((p) => p.branchIndex === i))
      .filter((p): p is WebPalaceViewModel => Boolean(p));
    const hasInTrines = (starName: string) => trinePalaces.some((p) => hasResident(p, starName));

    // II.8.17 Tả Phụ + Hữu Bật đồng cung (Sửu/Mùi) hoặc cư–xung chiếu (Thìn/Tuất)
    if (clear) {
      const bothDirect =
        ['Sửu', 'Mùi'].includes(palace.branchVi) &&
        hasResident(palace, 'Tả Phụ') &&
        hasResident(palace, 'Hữu Bật');
      const directOpp =
        ['Thìn', 'Tuất'].includes(palace.branchVi) &&
        Boolean(oppPalace) &&
        ((hasResident(palace, 'Tả Phụ') && hasResident(oppPalace!, 'Hữu Bật')) ||
          (hasResident(palace, 'Hữu Bật') && hasResident(oppPalace!, 'Tả Phụ')));
      if (bothDirect || directOpp) {
        const directStars = [
          ...(hasResident(palace, 'Tả Phụ') ? ['Tả Phụ'] : []),
          ...(hasResident(palace, 'Hữu Bật') ? ['Hữu Bật'] : []),
        ];
        out.push({
          term: 'Tả Phụ – Hữu Bật',
          section: '8.17',
          palace: 'Quan Lộc',
          condition: bothDirect
            ? `Tả Phụ và Hữu Bật đồng cung trực tiếp tại Quan Lộc ${palace.branchVi}`
            : `Quan Lộc (${palace.branchVi}) có ${directStars.join(', ')} cư trực tiếp và đối cung có sao còn lại trong cặp Tả–Hữu xung chiếu`,
          placementVi: describePalacePlacement(palace, directStars),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Tả Phụ và Hữu Bật đồng cung tại Quan Lộc (Sửu/Mùi) hoặc cư–xung chiếu (Thìn/Tuất) và sạch Tuần/Triệt/Kình/Kỵ'),
          practicalCueVi: 'Chủ động xây dựng đội nhóm cộng tác và chia sẻ trách nhiệm rõ ràng để nhân rộng hiệu quả công việc.',
          meaning: 'Nguồn ghi nhận dấu hiệu thuận về sự hỗ trợ của đồng nghiệp, cộng sự và khả năng phối hợp tập thể để giữ nhịp công việc ổn định. Đây là diễn ý tham khảo theo tổ hợp phụ tinh.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.17 (L10301–10304).',
        });
      }
    }

    // II.8.20 Tam Kỳ Gia Hội (Khoa–Quyền–Lộc hội tam phương tứ chính Quan Lộc, >=1 cư trực tiếp)
    if (
      clear &&
      (hasResident(palace, 'Hóa Khoa') || hasResident(palace, 'Hóa Quyền') || hasResident(palace, 'Hóa Lộc')) &&
      hasInTamPhuong(palace, palacesByBranch, 'Hóa Khoa') &&
      hasInTamPhuong(palace, palacesByBranch, 'Hóa Quyền') &&
      hasInTamPhuong(palace, palacesByBranch, 'Hóa Lộc')
    ) {
      const directHoa = (['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'] as const).filter((h) => hasResident(palace, h));
      const hosts = directHoa.map((h) => {
        const hit = [...palace.majorStars, ...palace.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
        return hit?.name ?? h;
      });
      out.push({
        term: 'Khoa – Quyền – Lộc (Tam Kỳ)',
        section: '8.20',
        palace: 'Quan Lộc',
        condition: `Quan Lộc (${palace.branchVi}) có ${directHoa.join(', ')} cư trực tiếp và hội đủ cả Hóa Khoa, Hóa Quyền, Hóa Lộc trong tam phương tứ chính`,
        placementVi: describePalacePlacement(palace, [...new Set(hosts)]),
        flipConditionVi: buildFlipCondition('yêu cầu tối thiểu một hóa tinh cát cư trực tiếp tại Quan Lộc và đủ cả Khoa–Quyền–Lộc trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt/Kình/Kỵ'),
        practicalCueVi: 'Phối hợp đồng bộ chuyên môn (Khoa), quyền chủ động thực thi (Quyền) và giá trị thương mại (Lộc) để tạo bước tiến bền vững.',
        meaning: 'Nguồn xếp tổ hợp Khoa–Quyền–Lộc hội tại Quan Lộc là tín hiệu thuận nổi bật về uy tín nghề nghiệp, năng lực tổ chức và cơ hội phát triển lâu dài. Đây là diễn ý tham khảo, không bảo đảm chức vị.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.20 (L10315–10321).',
      });
    }

    // II.8.30 Lộc – Mã tại Quan Lộc (Thiên Mã cư trực tiếp Tứ Sinh + Lộc Tồn/Hóa Lộc tam phương tứ chính, sạch Không/Kiếp)
    if (
      clear &&
      ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
      hasResident(palace, 'Thiên Mã') &&
      !hasResident(palace, 'Địa Không') &&
      !hasResident(palace, 'Địa Kiếp') &&
      (hasInTamPhuong(palace, palacesByBranch, 'Lộc Tồn') || hasInTamPhuong(palace, palacesByBranch, 'Hóa Lộc'))
    ) {
      out.push({
        term: 'Lộc – Thiên Mã',
        section: '8.30',
        palace: 'Quan Lộc',
        condition: `Thiên Mã cư trực tiếp tại Quan Lộc ${palace.branchVi} hội Lộc Tồn hoặc Hóa Lộc trong tam phương tứ chính`,
        placementVi: describePalacePlacement(palace, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Mã cư trực tiếp tại Quan Lộc (Tứ Sinh) hội Lộc Tồn/Hóa Lộc và sạch Tuần/Triệt/Kình/Kỵ/Địa Không/Địa Kiếp'),
        practicalCueVi: 'Tận dụng các cơ hội công việc gắn với di chuyển, giao thương liên vùng hoặc mở rộng thị trường mới.',
        meaning: 'Nguồn ghi nhận tổ hợp Lộc – Mã hội tại Quan Lộc thuận cho công việc năng động, mở rộng phạm vi hoạt động và tạo nguồn thu qua dịch chuyển, giao dịch. Đây là diễn ý tham khảo, không bảo đảm kết quả.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.30 (L10375–10380).',
      });
    }

    // II.8.33 Kình Dương cư trực tiếp Tứ Mộ (Đắc) + Thiên Mã ở tam hợp
    if (
      ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(palace.branchVi) &&
      !palace.tuanTrung &&
      !palace.trietLo &&
      !hasResident(palace, 'Hóa Kỵ') &&
      hasResident(palace, 'Kình Dương') &&
      hasInTrines('Thiên Mã')
    ) {
      out.push({
        term: 'Kình Dương – Thiên Mã',
        section: '8.33',
        palace: 'Quan Lộc',
        condition: `Kình Dương (Đắc địa) cư trực tiếp tại Quan Lộc ${palace.branchVi} (Tứ Mộ), hội Thiên Mã ở cung tam hợp`,
        placementVi: describePalacePlacement(palace, ['Kình Dương']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Kình Dương cư trực tiếp tại Quan Lộc Tứ Mộ (Thìn/Tuất/Sửu/Mùi) và có Thiên Mã ở tam hợp; bị chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ', ['Kình Dương']),
        practicalCueVi: 'Hướng sự quyết liệt và sức bền hành động vào các lĩnh vực thực chiến, kỹ thuật hoặc điều hành dự án có nhịp độ cao.',
        meaning: 'Nguồn ghi nhận tổ hợp Kình Dương Tứ Mộ hội Thiên Mã gợi thiên hướng quyết đoán, chịu được áp lực thực thi cao và phù hợp môi trường cạnh tranh rõ ràng. Đây là diễn ý tham khảo, không định sẵn ngành nghề.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.33 (L10400–10403).',
      });
    }

    // II.8.34 Tuế – Hổ – Phù (1 sao cư trực tiếp) + hội đủ Văn Xương & Văn Khúc trong tam phương tứ chính
    if (
      clear &&
      (hasResident(palace, 'Thái Tuế') || hasResident(palace, 'Bạch Hổ') || hasResident(palace, 'Quan Phù')) &&
      hasInTamPhuong(palace, palacesByBranch, 'Văn Xương') &&
      hasInTamPhuong(palace, palacesByBranch, 'Văn Khúc')
    ) {
      const lead = hasResident(palace, 'Thái Tuế') ? 'Thái Tuế' : hasResident(palace, 'Bạch Hổ') ? 'Bạch Hổ' : 'Quan Phù';
      out.push({
        term: 'Tuế Hổ Phù – Xương Khúc',
        section: '8.34',
        palace: 'Quan Lộc',
        condition: `Quan Lộc (${palace.branchVi}) thuộc tam hợp Thái Tuế – Bạch Hổ – Quan Phù (có ${lead} cư trực tiếp) và hội đủ Văn Xương, Văn Khúc trong tam phương tứ chính`,
        placementVi: describePalacePlacement(palace, [lead]),
        flipConditionVi: buildFlipCondition('yêu cầu Quan Lộc thuộc tam hợp Tuế–Hổ–Phù và hội đủ cả Văn Xương lẫn Văn Khúc trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt/Kình/Kỵ'),
        practicalCueVi: 'Khai thác thế mạnh lập luận chặt chẽ, tuân thủ quy chuẩn và năng lực diễn đạt trong công việc pháp lý, quản trị hoặc chuyên môn.',
        meaning: 'Nguồn ghi nhận tổ hợp Tuế–Hổ–Phù hội Xương–Khúc tại Quan Lộc nổi bật khả năng lý luận sắc sảo, trình bày mạch lạc và thái độ làm việc chuẩn mực. Đây là diễn ý tham khảo theo tổ hợp phụ tinh.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.34 (L10404–10409).',
      });
    }

    // II.8.38 Binh – Hình – Tướng – Ấn hội tam phương tứ chính Quan Lộc
    if (
      !palace.tuanTrung &&
      !palace.trietLo &&
      !hasResident(palace, 'Hóa Kỵ') &&
      ((hasResident(palace, 'Phục Binh') && Boolean(oppPalace && hasResident(oppPalace, 'Tướng Quân'))) ||
        (hasResident(palace, 'Tướng Quân') && Boolean(oppPalace && hasResident(oppPalace, 'Phục Binh')))) &&
      hasInTamPhuong(palace, palacesByBranch, 'Quốc Ấn') &&
      hasInTamPhuong(palace, palacesByBranch, 'Thiên Hình')
    ) {
      const lead = hasResident(palace, 'Tướng Quân') ? 'Tướng Quân' : 'Phục Binh';
      out.push({
        term: 'Binh – Hình – Tướng – Ấn',
        section: '8.38',
        palace: 'Quan Lộc',
        condition: `Quan Lộc (${palace.branchVi}) có ${lead} cư trực tiếp, hội đủ bộ Phục Binh – Thiên Hình – Tướng Quân – Quốc Ấn trong tam phương tứ chính`,
        placementVi: describePalacePlacement(palace, [lead]),
        flipConditionVi: buildFlipCondition('yêu cầu trục Phục Binh – Tướng Quân tại Quan Lộc – đối cung đồng thời hội đủ Quốc Ấn và Thiên Hình trong tam phương tứ chính; chặn khi gặp Tuần/Triệt/Hóa Kỵ', ['Kình Dương']),
        practicalCueVi: 'Phù hợp môi trường đề cao kỷ luật quy trình, điều phối nhân sự và trách nhiệm quản trị chặt chẽ.',
        meaning: 'Nguồn ghi nhận bộ Binh–Hình–Tướng–Ấn hội tại Quan Lộc gắn với tác phong kỷ luật, năng lực tổ chức và điều hành hệ thống có nguyên tắc rõ ràng. Đây là diễn ý tham khảo, không bảo đảm chức vụ.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.38 (L10422–10425).',
      });
    }

    // II.8.40 Hình – Riêu – Y hội tam hợp Quan Lộc (không bao giờ cả 3 đồng cung!)
    if (clear) {
      const caseRieuYDirect =
        hasResident(palace, 'Thiên Riêu') &&
        hasResident(palace, 'Thiên Y') &&
        hasInTrines('Thiên Hình');
      const caseHinhDirect =
        hasResident(palace, 'Thiên Hình') &&
        trinePalaces.some((p) => hasResident(p, 'Thiên Riêu') && hasResident(p, 'Thiên Y'));
      if (caseRieuYDirect || caseHinhDirect) {
        const directStars = caseRieuYDirect ? ['Thiên Riêu', 'Thiên Y'] : ['Thiên Hình'];
        out.push({
          term: 'Hình – Riêu – Y',
          section: '8.40',
          palace: 'Quan Lộc',
          condition: `Quan Lộc (${palace.branchVi}) có ${directStars.join(' và ')} cư trực tiếp, hội bộ Thiên Hình – Thiên Riêu – Thiên Y trong tam hợp`,
          placementVi: describePalacePlacement(palace, directStars),
          flipConditionVi: buildFlipCondition('áp dụng theo thế hội tam hợp thực tế (Riêu+Y đồng cung trực tiếp hội Hình tam hợp, hoặc Hình trực tiếp hội Riêu+Y tam hợp); bị chặn khi gặp Tuần/Triệt/Kình/Kỵ'),
          practicalCueVi: 'Có thể tham khảo các mảng công việc đòi hỏi sự tỉ mỉ, chăm sóc, kỹ thuật chuyên sâu hoặc nghiên cứu ứng dụng.',
          meaning: 'Nguồn liên hệ bộ Hình–Riêu–Y hội tam hợp tại Quan Lộc với thiên hướng tỉ mỉ, kiên nhẫn nghiên cứu chuyên môn và các ngành nghề mang tính chăm sóc hoặc kỹ nghệ. Đây là gợi mở tham khảo, không chọn nghề thay bạn.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.40 (L10432–10435).',
        });
      }
    }

    // II.8.41 Thiên Mã cư trực tiếp Quan Lộc (Tứ Sinh) + hội đủ Hỏa Tinh & Linh Tinh trong tam phương tứ chính
    if (
      !palace.tuanTrung &&
      !palace.trietLo &&
      !hasResident(palace, 'Hóa Kỵ') &&
      ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
      hasResident(palace, 'Thiên Mã') &&
      hasInTamPhuong(palace, palacesByBranch, 'Hỏa Tinh') &&
      hasInTamPhuong(palace, palacesByBranch, 'Linh Tinh')
    ) {
      out.push({
        term: 'Thiên Mã – Hỏa Tinh – Linh Tinh',
        section: '8.41',
        palace: 'Quan Lộc',
        condition: `Thiên Mã cư trực tiếp tại Quan Lộc ${palace.branchVi} hội đủ Hỏa Tinh và Linh Tinh trong tam phương tứ chính`,
        placementVi: describePalacePlacement(palace, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ áp dụng khi Thiên Mã cư trực tiếp tại Quan Lộc (Tứ Sinh) và hội đủ cả Hỏa Tinh lẫn Linh Tinh trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ', ['Kình Dương']),
        practicalCueVi: 'Đặt nhịp nghỉ hợp lý và chia mốc công việc rõ ràng khi theo đuổi môi trường năng động, cường độ cao.',
        meaning: 'Nguồn ghi nhận tổ hợp Thiên Mã hội Hỏa–Linh tại Quan Lộc mang sắc thái cơ động cao, nhịp làm việc nhanh và thiên về các vai trò thực thi ngoài hiện trường hoặc thay đổi bối cảnh thường xuyên. Đây là diễn ý tham khảo.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.41 (L10436–10439).',
      });
    }
  }

  if (
    love &&
    !palace.voChinhDieu &&
    !palace.tuanTrung &&
    !palace.trietLo &&
    majorNames.has('Cự Môn') &&
    hasInTamPhuong(palace, palacesByBranch, 'Hỏa Tinh') &&
    hasInTamPhuong(palace, palacesByBranch, 'Linh Tinh')
  ) {
    out.push({
      term: 'Cự Môn – Hỏa Tinh – Linh Tinh',
      section: '14.36',
      palace: 'Phu Thê',
      condition: `Cự Môn cư trực tiếp tại ${palace.branchVi}, hội đủ Hỏa Tinh và Linh Tinh trong tam phương tứ chính`,
      placementVi: describePalacePlacement(palace, ['Cự Môn']),
      flipConditionVi: 'Điều kiện làm đổi lời luận: cần Cự Môn cư trực tiếp tại Phu Thê và hội đủ cả Hỏa Tinh lẫn Linh Tinh (đồng cung hoặc tam phương tứ chính); thiếu một sao hoặc gặp Tuần/Triệt, sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nhánh này.',
      practicalCueVi: 'Làm rõ tiêu chí cốt lõi về sự đồng điệu giá trị sống thay vì bị cuốn vào nhiều lựa chọn vội vã.',
      meaning: 'Nguồn ghi nhận dù có nhiều cơ hội gặp gỡ hoặc được giới thiệu nhưng vẫn chậm tìm thấy người thật sự đồng điệu để đi đường dài. Đây là điểm tham khảo, không ấn định khó lập gia đình.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.36.',
    });
  }

  if (
    love &&
    clear &&
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    hasResident(palace, 'Thiên Mã') &&
    hasResident(palace, 'Thanh Long') &&
    hasResident(palace, 'Hóa Lộc')
  ) {
    out.push({
      term: 'Hóa Lộc – Thiên Mã – Thanh Long',
      section: '14.48',
      palace: 'Phu Thê',
      condition: `Hóa Lộc, Thiên Mã và Thanh Long đồng cung trực tiếp tại ${palace.branchVi}`,
      placementVi: describePalacePlacement(palace, ['Thiên Mã', 'Thanh Long']),
      flipConditionVi: buildFlipCondition('Thanh Long luôn cách Lộc Tồn 2 cung trong vòng Bác Sỹ nên chỉ Hóa Lộc đồng cung trực tiếp được với cả Thiên Mã và Thanh Long tại Tứ Sinh (Dần/Thân/Tỵ/Hợi)'),
      practicalCueVi: 'Cởi mở với những cơ hội kết nối từ môi trường học tập, công việc hoặc hành trình ngoài không gian quen thuộc.',
      meaning: 'Nguồn ghi nhận dấu hiệu thuận cho duyên gặp gỡ ở môi trường xa, quá trình tiến tới gắn bó tương đối nhẹ nhàng và hòa thuận. Đây là hướng tham khảo theo điều kiện sao, không bảo đảm tài chính hay hôn nhân.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.48.',
    });
  }

  return out;
}

/** Surface the individually reviewed, palace-specific Career & Relationship conditions. */
export function careerRelationshipSourceReadings(bundle: WebFullBundle): GroundedReadingNote[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const palaceByName = (name: string) => sheet.palacesByBranch.find((p) => p.palaceName === name);
  const results: GroundedReadingNote[] = [];
  const seen = new Set<string>();
  const pushUnique = (note: GroundedReadingNote) => {
    const key = `${note.palace}|${note.section}|${note.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(note);
    }
  };

  // 1. Wired reviewed glossary rules (preserving exact section/condition/meaning/source for existing tests)
  const selectedGlossary = [
    { term: 'Thiên Đồng', section: '8.3', palace: 'Quan Lộc' },
    { term: 'Thiên Lương', section: '8.12', palace: 'Quan Lộc' },
    { term: 'Thất Sát', section: '8.13', palace: 'Quan Lộc' },
    { term: 'Văn Xương', section: '8.15', palace: 'Quan Lộc' },
    { term: 'Lộc Tồn', section: '8.18', palace: 'Quan Lộc' },
    { term: 'Thiên Mã', section: '8.22', palace: 'Quan Lộc' },
    { term: 'Bạch Hổ', section: '8.39', palace: 'Quan Lộc' },
    { term: 'Thiên Đồng', section: '14.3', palace: 'Phu Thê' },
    { term: 'Thái Âm', section: '14.8', palace: 'Phu Thê' },
    { term: 'Thất Sát', section: '14.13', palace: 'Phu Thê' },
    { term: 'Văn Xương', section: '14.16', palace: 'Phu Thê' },
    { term: 'Lộc Tồn', section: '14.23', palace: 'Phu Thê' },
    { term: 'Thiên Mã', section: '14.24', palace: 'Phu Thê' },
    { term: 'Thái Tuế', section: '14.25', palace: 'Phu Thê' },
    { term: 'Phục Binh', section: '14.26', palace: 'Phu Thê' },
    { term: 'Ân Quang', section: '14.28', palace: 'Phu Thê' },
  ] as const;

  for (const { term, section, palace: palaceName } of selectedGlossary) {
    const palace = palaceByName(palaceName);
    if (!palace) continue;
    const focusStars =
      section === '8.15' || section === '14.16'
        ? ['Văn Xương', 'Văn Khúc']
        : section === '8.39'
          ? ['Bạch Hổ', 'Tấu Thư']
          : section === '14.28'
            ? ['Ân Quang', 'Thiên Quý']
            : [term];
    for (const note of focusPalaceNotes(bundle, term)) {
      const matchesSection =
        note.palace === palaceName &&
        (note.source.includes(`mục ${section}.`) || note.source.includes(`và ${section}.`));
      if (!matchesSection) continue;
      const extra = flipAndCueForGlossaryNote(section, palace);
      pushUnique({
        ...note,
        term,
        section,
        placementVi: describePalacePlacement(palace, focusStars),
        ...extra,
      });
    }
  }

  // 2. Hóa Kỵ glossary rules (8.19 Nhật–Nguyệt–Kỵ Sửu/Mùi and 14.22 Phu Thê), guarded by !tuanTrung && !trietLo
  for (const note of hoaKyPalaceNotes(bundle)) {
    const palace = palaceByName(note.palace);
    if (!palace || palace.tuanTrung || palace.trietLo) continue;
    const section = note.palace === 'Quan Lộc' ? '8.19' : '14.22';
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    const flipConditionVi = section === '8.19'
      ? 'Điều kiện làm đổi lời luận: ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; ở chi khác hoặc thiếu một trong hai sao, mục 8.19 chuyển sang lưu ý phiền lòng và trắc trở; đồng thời nếu cung gặp Tuần hoặc Triệt, sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên nhánh này.'
      : `Điều kiện làm đổi lời luận: một sao Hóa Kỵ riêng không quyết định kết cục quan hệ; tại chi ${palace.branchVi}${isDac ? ' (mục 3.26 xếp Đắc địa)' : ''}, lời luận còn thay đổi mạnh theo chính tinh đồng cung, Tuần/Triệt và các sao hội hợp; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.`;
    pushUnique({
      ...note,
      term: 'Hóa Kỵ',
      section,
      placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
      flipConditionVi,
    });
  }

  // 3. Expanded reviewed Focus Stars (II.8.45 VCD exceptions, single-star II.8/II.14, Thiên Tướng, Thất Sát, Hóa Kỵ) & Quan Lộc pairs
  for (const palaceName of ['Quan Lộc', 'Phu Thê'] as const) {
    const palace = palaceByName(palaceName);
    if (!palace) continue;
    for (const note of focusStarExtraNotes(palace, sheet.palacesByBranch)) {
      pushUnique(note);
    }
  }

  // 4. Wave 3 clean Quan Lộc & II.20 career rules (+11 sections, single source of truth with Server)
  const quanLoc = palaceByName('Quan Lộc');
  if (quanLoc) {
    const wave3Ql = extractWave3QuanLocRules({
      palacesByBranch: sheet.palacesByBranch,
      quanLoc,
      menh: sheet.palacesByBranch.find((p) => p.isMenh || p.palaceName === 'Mệnh'),
      than: sheet.palacesByBranch.find((p) => p.isThan),
    });
    for (const r of wave3Ql.rules) pushUnique(toWebGroundedNote(r));
  }

  return results;
}
