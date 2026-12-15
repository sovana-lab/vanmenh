import { matchDirectPairReading } from '../../../../../shared/pairReadings';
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

  // ── Phu Thê (II.14) — 11 verified single-star branches ──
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

function hasDirectKinhOrKy(palace: WebPalaceViewModel): boolean {
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
  );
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

  return results;
}
