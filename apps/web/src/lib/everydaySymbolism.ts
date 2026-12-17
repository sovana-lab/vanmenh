import type { WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';
import { getStarElement, PHI_TINH_AUX_STARS, SHA_STAR_NAMES } from './starMetadata';

// Phu Thê everyday conflict cues for direct sha stars (kept locally in UI lexicon to avoid shared/engine coupling).
const PHU_THE_SHA_CUES: Readonly<Record<string, string>> = {
  'Kình Dương': 'dễ biến bất đồng thành tranh hơn thua khi cả hai muốn quyết ngay',
  'Đà La': 'dễ để một chuyện chưa giải quyết kéo dài qua nhiều lần tranh luận',
  'Hỏa Tinh': 'dễ phản ứng nóng khi kế hoạch chung thay đổi',
  'Linh Tinh': 'dễ giữ bực bội trong lòng rồi nhắc lại chuyện cũ',
  'Địa Không': 'dễ hụt hẫng khi kỳ vọng của hai người khác xa nhau',
  'Địa Kiếp': 'dễ mất bình tĩnh khi một việc bất ngờ làm đảo lộn kế hoạch chung',
};

export interface StarEverydaySymbol {
  readonly everydayVi: string;
  readonly workHabitVi: string;
  readonly triggerVi?: string;
}

/**
 * Deterministic modern symbolic lexicon ("Tượng Ý Đời Thường") grounded in classical Zi Wei semantics.
 * Only stars actually present in a palace's computed IR are ever mapped — zero hallucination.
 */
export const STAR_EVERYDAY_SYMBOLISM: Readonly<Record<string, StarEverydaySymbol>> = {
  // 14 Chính Tinh
  'Tử Vi': {
    everydayVi: 'cầm trịch, thích tự quyết, trọng thể diện và chuẩn mực',
    workHabitVi: 'đứng mũi chịu sào, điều phối tổng thể',
  },
  'Thiên Cơ': {
    everydayVi: 'đầu óc xoay chuyển nhanh, hay tính toán phương án B, dễ suy nghĩ nhiều',
    workHabitVi: 'lập kế hoạch, tối ưu quy trình, giải bài toán logic',
  },
  'Thái Dương': {
    everydayVi: 'công khai, nhiệt tình giúp người, thích sự rõ ràng minh bạch',
    workHabitVi: 'trình bày trước đám đông, dẫn dắt đội nhóm, đối ngoại',
  },
  'Vũ Khúc': {
    everydayVi: 'thực tế, rạch ròi tiền bạc, nói ít làm nhiều, hơi cứng nguyên tắc',
    workHabitVi: 'quản trị ngân sách, thực thi kỷ luật, chốt số liệu',
  },
  'Thiên Đồng': {
    everydayVi: 'ưa thoải mái, hay tìm niềm vui nhỏ, dễ chán việc gò bó quá mức',
    workHabitVi: 'kết nối nhẹ nhàng, sáng tạo trải nghiệm, chăm sóc con người',
  },
  'Liêm Trinh': {
    everydayVi: 'cá tính mạnh, yêu ghét rõ ràng, nhạy với quy tắc và thẩm mỹ',
    workHabitVi: 'kiểm soát tuân thủ, xử lý việc khó, ngoại giao sắc sảo',
  },
  'Thiên Phủ': {
    everydayVi: 'chắc chắn, thích tích lũy dự phòng, chuộng sự an toàn bền vững',
    workHabitVi: 'quản lý tài sản, giữ nhịp ổn định, hậu cần vững vàng',
  },
  'Thái Âm': {
    everydayVi: 'tinh tế, để ý chi tiết nhỏ, coi trọng cảm xúc và không gian sống',
    workHabitVi: 'tích sản dài hạn, chăm chút chất lượng, làm việc kín kẽ',
  },
  'Tham Lang': {
    everydayVi: 'tò mò cái mới, đa tài, thích giao lưu trải nghiệm và tận hưởng',
    workHabitVi: 'mở rộng quan hệ, kinh doanh linh hoạt, nắm bắt xu hướng',
  },
  'Cự Môn': {
    everydayVi: 'hay đặt câu hỏi, phản biện kỹ, nhạy cảm với lời ăn tiếng nói',
    workHabitVi: 'phân tích sâu, đàm phán, kiểm tra lỗi và phản biện',
    triggerVi: 'dễ vướng tranh luận hoặc hiểu lầm nếu nói thẳng quá mức',
  },
  'Thiên Tướng': {
    everydayVi: 'công tâm, chỉn chu hình thức, hay đứng ra hòa giải giúp người khác',
    workHabitVi: 'cố vấn, đại diện ký kết, phối hợp giữa các bên',
  },
  'Thiên Lương': {
    everydayVi: 'chín chắn, hay lo xa và thích chỉ bảo, sống có nguyên tắc đạo lý',
    workHabitVi: 'cố vấn chuyên môn, đào tạo, kiểm định chất lượng',
  },
  'Thất Sát': {
    everydayVi: 'quyết đoán, làm nhanh gọn, không thích vòng vo hay trì hoãn',
    workHabitVi: 'đột phá dự án mới, xử lý khủng hoảng, tự chủ cao',
  },
  'Phá Quân': {
    everydayVi: 'thích đập cũ xây mới, hay thay đổi thói quen hoặc không gian',
    workHabitVi: 'cải tổ quy trình, tiên phong thử nghiệm, tái cấu trúc',
  },

  // Phụ tinh, Sát tinh & Vòng Tràng Sinh trọng yếu
  'Mộc Dục': {
    everydayVi: 'tắm rửa, chăm chút ngoại hình, làm mới bản thân, chuộng thẩm mỹ',
    workHabitVi: 'trau chuốt hình ảnh, thiết kế, dễ phân tâm bởi chuyện tiểu tiết',
  },
  'Đà La': {
    everydayVi: 'trì hoãn, kéo dài thời gian, làm kỹ nhưng hay chần chừ hoặc vướng việc cũ',
    workHabitVi: 'nghiên cứu sâu một điểm, cần đặt mốc thời gian rõ để tránh lề mề',
  },
  'Kình Dương': {
    everydayVi: 'nóng vội, va chạm trực diện, hành động dứt khoát nhưng dễ căng cơ',
    workHabitVi: 'bứt tốc ngắn hạn, cần hạ nhiệt khi tranh luận',
  },
  'Hỏa Tinh': {
    everydayVi: 'bộc phát nhanh, dễ sốt ruột khi phải chờ đợi',
    workHabitVi: 'khởi động cực nhanh, cần giữ đều sức về sau',
  },
  'Linh Tinh': {
    everydayVi: 'âm ỉ trong lòng, hay nhớ lâu chi tiết gây khó chịu',
    workHabitVi: 'bền bỉ theo đuổi mục tiêu kín đáo',
  },
  'Địa Không': {
    everydayVi: 'ý tưởng táo bạo khác số đông, đôi khi kế hoạch đổi hướng bất ngờ',
    workHabitVi: 'tư duy sáng tạo đột phá, nên luôn có phương án dự phòng',
  },
  'Địa Kiếp': {
    everydayVi: 'biến động đột ngột, dễ phát sinh khoản chi hoặc việc ngoài dự tính',
    workHabitVi: 'linh hoạt ứng biến, tránh dồn toàn bộ nguồn lực vào một cửa',
  },
  'Tang Môn': {
    everydayVi: 'dễ lo âu, bầu không khí trầm lắng hoặc nặng tâm sự',
    workHabitVi: 'cẩn trọng trước rủi ro, cần chủ động giải tỏa tinh thần',
  },
  'Bạch Hổ': {
    everydayVi: 'áp lực trực diện, không khí căng thẳng hoặc chuyện giấy tờ/cơ thể cần chú ý',
    workHabitVi: 'chịu áp lực tốt, làm việc quyết liệt khi có mục tiêu rõ',
  },
  'Thiên Mã': {
    everydayVi: 'di chuyển nhiều, đi lại công tác, thay đổi môi trường mới có lộc',
    workHabitVi: 'chạy dự án bên ngoài, giao thương, dịch chuyển linh hoạt',
  },
  'Lộc Tồn': {
    everydayVi: 'giữ tiền chặt, tích cóp chắc tay, đôi khi hơi thận trọng quá mức',
    workHabitVi: 'tối ưu chi phí, tích lũy ổn định dài hạn',
  },
  'Văn Xương': {
    everydayVi: 'ghi chép gọn gàng, ưa sách vở, học thuật và văn bản chuẩn chỉ',
    workHabitVi: 'viết lách, hợp đồng, chứng chỉ và tài liệu chuyên môn',
  },
  'Văn Khúc': {
    everydayVi: 'ăn nói có duyên, nhạy nghệ thuật, ứng biến mềm dẻo',
    workHabitVi: 'truyền thông, thuyết phục, sáng tạo nội dung',
  },
  'Đào Hoa': {
    everydayVi: 'dễ tạo thiện cảm, thu hút sự chú ý, quan tâm giao tiếp xã hội',
    workHabitVi: 'xây thương hiệu cá nhân, kết nối khách hàng',
  },
  'Hồng Loan': {
    everydayVi: 'tin vui tình cảm, sự kiện vui trong nhà, tinh thần phấn chấn',
    workHabitVi: 'hợp tác thuận duyên, dễ được yêu mến',
  },
  'Cô Thần': {
    everydayVi: 'thích không gian riêng tư, tự làm một mình cho yên tĩnh',
    workHabitVi: 'làm việc độc lập hiệu quả, không lệ thuộc đám đông',
  },
  'Quả Tú': {
    everydayVi: 'kín tiếng, giữ khoảng cách an toàn trong cảm xúc',
    workHabitVi: 'tập trung sâu, ít bị chi phối bởi chuyện bên lề',
  },
  'Thiên Khôi': {
    everydayVi: 'dễ gặp người nâng đỡ công khai, quý nhân đúng lúc',
    workHabitVi: 'được cấp trên hoặc đàn anh/chị tin tưởng giao việc',
  },
  'Thiên Việt': {
    everydayVi: 'có cơ hội mở ra từ người quen hoặc mối duyên ngầm',
    workHabitVi: 'được hỗ trợ hậu trường khi gặp nút thắt',
  },
  'Tả Phụ': {
    everydayVi: 'có cộng sự kề vai, dễ phối hợp và san sẻ gánh nặng',
    workHabitVi: 'làm việc nhóm ăn ý, điều phối nguồn lực hỗ trợ',
  },
  'Hữu Bật': {
    everydayVi: 'linh hoạt ứng phó, có người âm thầm tiếp sức khi cần',
    workHabitVi: 'hỗ trợ hậu cần, xử lý linh hoạt các tình huống phát sinh',
  },

  // Phụ tinh & Sát tinh Nam Phái
  'Thiên Hỷ': {
    everydayVi: 'không khí vui vẻ, dễ đón tin mừng hoặc chuyện đáng ăn mừng',
    workHabitVi: 'tạo tinh thần tích cực, gắn kết mọi người trong nhóm',
  },
  'Thiên Hình': {
    everydayVi: 'kỷ luật nghiêm khắc, nguyên tắc rõ, dễ gặp va chạm nếu quá cứng',
    workHabitVi: 'tuân thủ quy định chặt, hợp việc pháp lý, kỹ thuật, kiểm duyệt',
  },
  'Thiên Riêu': {
    everydayVi: 'nhạy cảm xúc, giàu sức hút, dễ bị cuốn theo sở thích riêng',
    workHabitVi: 'sáng tạo thẩm mỹ, truyền thông, cần giữ ranh giới tỉnh táo',
  },
  'Thiên Không': {
    everydayVi: 'tư duy khác lối mòn, dễ buông bỏ cái cũ hoặc đổi hướng bất ngờ',
    workHabitVi: 'ý tưởng đột phá, nên kiểm chứng thực tế trước khi đầu tư lớn',
  },
  'Nguyệt Đức': {
    everydayVi: 'hiền hòa, bao dung, hay gặp người tốt giúp hóa giải việc khó',
    workHabitVi: 'hòa giải mâu thuẫn, tạo môi trường hợp tác êm ấm',
  },
  'Thiên Đức': {
    everydayVi: 'sống ngay thẳng, có phúc khí che chở nên việc dữ dễ hóa lành',
    workHabitVi: 'giữ chữ tín, xử lý việc minh bạch và bền vững',
  },
  'Long Trì': {
    everydayVi: 'tinh tế về nhà cửa, ẩm thực và thẩm mỹ, ưa không gian chỉnh chu',
    workHabitVi: 'chăm chút chất lượng sản phẩm, khéo léo trong nghề tinh xảo',
  },
  'Phượng Các': {
    everydayVi: 'chú trọng phong thái, gu thẩm mỹ cao và coi trọng danh dự',
    workHabitVi: 'xây dựng hình ảnh chuyên nghiệp, giao tiếp lịch thiệp',
  },
  'Giải Thần': {
    everydayVi: 'hay gặp lối thoát kịp thời, hóa giải vướng mắc hoặc lo âu',
    workHabitVi: 'tháo gỡ nút thắt, giảm xung đột trong quy trình',
  },
  'Tam Thai': {
    everydayVi: 'đàng hoàng, điềm đạm, thích làm việc có thứ tự và vị thế rõ',
    workHabitVi: 'xây nền tảng vững từng bước, tạo uy tín ổn định',
  },
  'Bát Tọa': {
    everydayVi: 'ung dung, chuộng sự ổn định, giữ được nhịp sống cân bằng',
    workHabitVi: 'duy trì chất lượng đều đặn, ít bị cuốn vào xáo trộn ngắn hạn',
  },
  'Ân Quang': {
    everydayVi: 'trọng ân nghĩa, dễ nhận sự nâng đỡ hoặc khen thưởng bất ngờ',
    workHabitVi: 'gắn bó lâu dài, được cấp trên ghi nhận công sức',
  },
  'Thiên Quý': {
    everydayVi: 'được quý nhân chiếu cố, gặp may mắn đúng thời điểm cần thiết',
    workHabitVi: 'có người chỉ dẫn tận tình, dễ mở ra cơ hội tốt',
  },
  'Thiên Hư': {
    everydayVi: 'hay suy nghĩ viển vông hoặc dễ hụt hẫng khi kỳ vọng quá cao',
    workHabitVi: 'cần bám sát số liệu thực tế để tránh kế hoạch thiếu nền',
  },
  'Thiên Khốc': {
    everydayVi: 'dễ xúc động, hay lo xa hoặc nặng lòng vì chuyện cũ',
    workHabitVi: 'thận trọng với rủi ro, nên chia sẻ áp lực thay vì giữ kín',
  },
  'Thiên Tài': {
    everydayVi: 'nhạy bén, ứng biến nhanh, có duyên với cơ hội tài năng',
    workHabitVi: 'giải quyết vấn đề sáng tạo, thích nghi tốt với việc mới',
  },
  'Thiên Thọ': {
    everydayVi: 'điềm tĩnh, sống chừng mực, chú trọng sức khỏe và sự bền lâu',
    workHabitVi: 'kiên trì theo đường dài, ít hấp tấp vội vàng',
  },
  'Thiên Quan': {
    everydayVi: 'có tinh thần trách nhiệm, chuộng nguyên tắc công bằng và phúc hậu',
    workHabitVi: 'giữ vai trò điều hành tin cậy, xử lý công vụ chuẩn mực',
  },
  'Thiên Phúc': {
    everydayVi: 'tâm tính rộng rãi, dễ gặp may và được mọi người yêu mến',
    workHabitVi: 'lan tỏa thiện chí, hợp các việc phục vụ cộng đồng',
  },
  'Thiên Y': {
    everydayVi: 'quan tâm sức khỏe, vệ sinh và chăm sóc bản thân lẫn người nhà',
    workHabitVi: 'tỉ mỉ, có duyên với ngành y dược, dinh dưỡng hoặc chăm sóc',
  },
  'Văn Tinh': {
    everydayVi: 'ưa học hỏi, đầu óc sáng suốt, tiếp thu kiến thức nhanh',
    workHabitVi: 'nghiên cứu, phân tích, thi cử và cập nhật chuyên môn tốt',
  },
  'Đường Phù': {
    everydayVi: 'phong thái chững chạc, thích không gian sống khang trang gọn gàng',
    workHabitVi: 'giữ tác phong chuẩn mực, tạo sự tin cậy khi đại diện nhóm',
  },
  'Quốc Ấn': {
    everydayVi: 'trọng lời hứa, có uy tín cá nhân và thích sự chính danh',
    workHabitVi: 'quản lý chứng từ, ký kết, nắm giữ trách nhiệm chính thức',
  },
  'Thai Phụ': {
    everydayVi: 'chỉn chu, coi trọng bằng cấp, danh hiệu và sự công nhận',
    workHabitVi: 'trình bày bài bản, theo đuổi chuẩn mực nghề nghiệp cao',
  },
  'Phong Cáo': {
    everydayVi: 'ưa sự ghi nhận rõ ràng, thích hoàn thành việc có dấu ấn',
    workHabitVi: 'xây dựng hồ sơ năng lực, dễ đạt khen thưởng hoặc chứng nhận',
  },
  'Thiên Giải': {
    everydayVi: 'gặp chuyện rắc rối thường có hướng gỡ, biết tự xoa dịu tâm lý',
    workHabitVi: 'xử lý sự cố bình tĩnh, giảm thiệt hại khi có biến cố',
  },
  'Địa Giải': {
    everydayVi: 'thực tế, biết cách thu xếp êm thấm chuyện gia đạo và sinh hoạt',
    workHabitVi: 'tìm giải pháp cụ thể, giải quyết ổn thỏa khâu hậu cần',
  },
  'Thiên La': {
    everydayVi: 'dễ cảm thấy bị ràng buộc, vướng bận suy nghĩ khó dứt nhanh',
    workHabitVi: 'cần gỡ từng nút thắt rõ ràng thay vì ôm đồm nhiều việc',
  },
  'Địa Võng': {
    everydayVi: 'hay gặp rào cản thủ tục hoặc cảm giác bị kìm chân nhất thời',
    workHabitVi: 'kiểm tra kỹ điều khoản, đi từng bước chắc để tránh vướng mắc',
  },
  'Thiên Thương': {
    everydayVi: 'dễ hao sức vì người khác hoặc gánh thêm áp lực từ môi trường',
    workHabitVi: 'cần phân bổ sức hợp lý, tránh ôm việc quá tải',
  },
  'Thiên Sứ': {
    everydayVi: 'hay đối mặt thử thách bất ngờ nhắc nhở phải cẩn trọng sức khỏe',
    workHabitVi: 'lường trước phương án dự phòng khi bước vào giai đoạn căng',
  },
  'Hoa Cái': {
    everydayVi: 'có gu thẩm mỹ riêng, khí chất nổi bật, đôi lúc hơi kiêu hãnh',
    workHabitVi: 'làm tốt lĩnh vực sáng tạo, nghệ thuật hoặc thương hiệu cá nhân',
  },
  'Kiếp Sát': {
    everydayVi: 'phản ứng nhanh mạnh, dễ gặp chuyện bất ngờ đòi hỏi xử lý gấp',
    workHabitVi: 'quyết đoán trong tình huống khẩn, cần tránh hành động bốc đồng',
  },
  'Phá Toái': {
    everydayVi: 'hay bị phân tán bởi chuyện vụn vặt hoặc trục trặc nhỏ làm gián đoạn',
    workHabitVi: 'cần gom việc theo danh sách ưu tiên để khỏi dang dở',
  },
  'Đẩu Quân': {
    everydayVi: 'kín đáo, nguyên tắc chặt, giữ ranh giới rõ và chi tiêu có kế hoạch',
    workHabitVi: 'quản trị chặt chẽ, kiểm soát chi tiết và kỷ luật thời gian tốt',
  },
  'Lưu Hà': {
    everydayVi: 'ăn nói lưu loát, phản xạ nhanh, cần cẩn trọng khi đi lại đường thủy',
    workHabitVi: 'trình bày trôi chảy, giao tiếp thuyết phục và xử lý thông tin nhanh',
  },
  'Thiên Trù': {
    everydayVi: 'có duyên ăn uống, khéo chăm lo bữa cơm và tiếp đãi chu đáo',
    workHabitVi: 'hợp hậu cần, ẩm thực, dịch vụ khách hàng hoặc quản lý tài nguyên',
  },

  // Vòng Thái Tuế
  'Thái Tuế': {
    everydayVi: 'chính trực, thích nói thẳng, hay tự đặt tiêu chuẩn cao cho mình và người',
    workHabitVi: 'bảo vệ lập trường, làm việc có nguyên tắc, cần mềm mỏng khi góp ý',
  },
  'Thiếu Dương': {
    everydayVi: 'thông minh, lanh lợi, cởi mở và hay nghĩ ra cách giải quyết mới',
    workHabitVi: 'nắm bắt ý tưởng nhanh, cần kiên nhẫn theo sát đến lúc hoàn tất',
  },
  'Thiếu Âm': {
    everydayVi: 'nhẹ nhàng, biết nhường nhịn, sống tình cảm và kín đáo',
    workHabitVi: 'phối hợp hài hòa, giữ bầu không khí dễ chịu trong tập thể',
  },
  'Quan Phù': {
    everydayVi: 'hay để ý đúng sai, dễ vướng tranh luận lý lẽ hoặc thủ tục giấy tờ',
    workHabitVi: 'làm việc chặt chẽ theo hồ sơ, hợp đồng để tránh hiểu lầm',
  },
  'Tử Phù': {
    everydayVi: 'dễ mệt mỏi vì chuyện lặt vặt hoặc lo lắng quá mức không cần thiết',
    workHabitVi: 'nên đơn giản hóa đầu việc và giữ sức bền tinh thần',
  },
  'Tuế Phá': {
    everydayVi: 'cá tính ngang tàng, hay phản biện ngược số đông và khó chịu sự áp đặt',
    workHabitVi: 'dám chỉ ra lỗ hổng hệ thống, cần khéo léo để tránh đối đầu gay gắt',
  },
  'Long Đức': {
    everydayVi: 'nhân hậu, biết điều, hay nhẫn nhịn nên dễ hóa giải va chạm',
    workHabitVi: 'xây dựng quan hệ bền vững bằng sự chân thành và uy tín',
  },
  'Phúc Đức': {
    everydayVi: 'tính tình ôn hòa, thích làm việc thiện và dễ gặp điều may bất ngờ',
    workHabitVi: 'hợp tác thuận lợi, hay được đồng nghiệp sẵn lòng hỗ trợ',
  },
  'Điếu Khách': {
    everydayVi: 'thích giao du, phóng khoáng, dễ chi tiêu ngẫu hứng hoặc lo chuyện bên ngoài',
    workHabitVi: 'mở rộng quan hệ nhanh, cần kiểm soát ngân sách và cam kết rõ',
  },
  'Trực Phù': {
    everydayVi: 'cẩn trọng, hay quan sát trước sau, đôi lúc ngại thay đổi đột ngột',
    workHabitVi: 'kiểm tra kỹ rủi ro trước khi triển khai, phù hợp vai trò hậu kiểm',
  },

  // Vòng Tràng Sinh
  'Tràng Sinh': {
    everydayVi: 'giàu sinh khí, ham học hỏi, luôn có năng lượng khởi đầu mới mẻ',
    workHabitVi: 'phát triển bền bỉ, dễ mở rộng kỹ năng và dự án mới',
  },
  'Quan Đới': {
    everydayVi: 'có chí tiến thủ, chú trọng hình ảnh trưởng thành và vị thế xã hội',
    workHabitVi: 'chủ động đảm nhận vai trò lớn hơn, nâng chuẩn chuyên môn',
  },
  'Lâm Quan': {
    everydayVi: 'tự tin, sung sức, sẵn sàng gánh vác việc lớn và khẳng định năng lực',
    workHabitVi: 'hiệu suất cao, dễ bước vào giai đoạn thăng tiến rõ rệt',
  },
  'Đế Vượng': {
    everydayVi: 'khí thế mạnh mẽ, tự chủ cao, thích làm chủ cuộc chơi và quy mô lớn',
    workHabitVi: 'dẫn dắt dự án trọng điểm, cần lắng nghe để tránh quá chủ quan',
  },
  'Suy': {
    everydayVi: 'điềm đạm, thích nhịp sống chậm rãi và ưu tiên sự ổn định an toàn',
    workHabitVi: 'duy trì hệ thống sẵn có tốt, nên phân kỳ mục tiêu vừa sức',
  },
  'Bệnh': {
    everydayVi: 'nhạy cảm với môi trường, dễ mệt khi quá sức nên cần giữ nhịp nghỉ ngơi',
    workHabitVi: 'làm việc theo nhịp điều độ, chú ý cân bằng sức khỏe và tiến độ',
  },
  'Tử': {
    everydayVi: 'trầm lắng, sâu sắc, hay suy tư nội tâm và kín tiếng với người ngoài',
    workHabitVi: 'tập trung nghiên cứu chiều sâu, làm việc độc lập hiệu quả',
  },
  'Mộ': {
    everydayVi: 'thích tích lũy, giữ gìn tài sản và sống kín đáo có dự phòng',
    workHabitVi: 'quản lý kho dữ liệu, ngân sách và bảo toàn thành quả dài hạn',
  },
  'Tuyệt': {
    everydayVi: 'dễ khép lại chu kỳ cũ để chuyển sang hướng hoàn toàn mới',
    workHabitVi: 'biết cắt bỏ phương án kém hiệu quả và tái khởi động linh hoạt',
  },
  'Thai': {
    everydayVi: 'giàu mầm ý tưởng mới, dễ nảy sinh dự định và kỳ vọng cho tương lai',
    workHabitVi: 'ươm mầm kế hoạch mới, cần thêm kỷ luật để biến ý tưởng thành kết quả',
  },
  'Dưỡng': {
    everydayVi: 'kiên nhẫn vun đắp, thích chăm sóc con người và nuôi dưỡng nền tảng',
    workHabitVi: 'bồi dưỡng đội ngũ, xây dựng quy trình bền vững theo thời gian',
  },

  // Vòng Bác Sỹ
  'Bác Sỹ': {
    everydayVi: 'hiểu biết rộng, ăn nói có lý lẽ, thích tìm hiểu gốc rễ vấn đề',
    workHabitVi: 'tư vấn chuyên môn, tổng hợp kiến thức và giải thích rõ ràng',
  },
  'Lực Sĩ': {
    everydayVi: 'nhiệt tình, có sức bền hành động, sẵn sàng xắn tay làm việc nặng',
    workHabitVi: 'thực thi quyết liệt, gánh vác khối lượng công việc lớn',
  },
  'Thanh Long': {
    everydayVi: 'nhanh nhạy, khéo léo, dễ gặp cơ hội thuận lợi và tin vui bất ngờ',
    workHabitVi: 'nắm bắt thời cơ tốt, giao tiếp và trình bày có sức thuyết phục',
  },
  'Tiểu Hao': {
    everydayVi: 'hay phát sinh chi tiêu nhỏ lặt vặt, thích đổi mới không gian hoặc đồ dùng',
    workHabitVi: 'cần theo dõi chi phí định kỳ để tránh rò rỉ ngân sách nhỏ',
  },
  'Tướng Quân': {
    everydayVi: 'mạnh mẽ, thẳng thắn, có khí chất dẫn đầu nhưng hơi nóng tính',
    workHabitVi: 'xung phong nhận mục tiêu khó, đốc thúc tiến độ quyết liệt',
  },
  'Tấu Thư': {
    everydayVi: 'khéo ăn nói, tinh tế với ngôn từ, giấy tờ và âm thanh',
    workHabitVi: 'soạn thảo văn bản, đàm phán, truyền thông và thuyết trình sắc nét',
  },
  'Phi Liêm': {
    everydayVi: 'nhanh nhẹn, hay có chuyện bất ngờ hoặc tin đồn thoáng qua',
    workHabitVi: 'xử lý việc tốc độ cao, nên xác minh thông tin trước khi phản ứng',
  },
  'Hỷ Thần': {
    everydayVi: 'vui tính, dễ tạo thiện cảm và mang lại cảm giác nhẹ nhõm cho người quanh',
    workHabitVi: 'gắn kết đồng đội, hỗ trợ khách hàng với thái độ niềm nở',
  },
  'Bệnh Phù': {
    everydayVi: 'dễ uể oải khi thiếu ngủ hoặc căng thẳng kéo dài, cần chú ý sinh hoạt',
    workHabitVi: 'nên sắp xếp lịch làm việc khoa học, tránh dồn việc sát hạn',
  },
  'Đại Hao': {
    everydayVi: 'phóng khoáng, dễ có khoản chi lớn hoặc biến động mạnh về nguồn lực',
    workHabitVi: 'dám đầu tư đổi mới quy mô lớn, cần quản trị dòng tiền chặt chẽ',
  },
  'Phục Binh': {
    everydayVi: 'cẩn trọng, hay đề phòng, cần lưu tâm những yếu tố ẩn chưa lộ rõ',
    workHabitVi: 'rà soát rủi ro tiềm ẩn, kiểm tra kỹ đối tác và điều khoản ngầm',
  },
  'Quan Phủ': {
    everydayVi: 'chú trọng quy tắc, giấy tờ và thủ tục hành chính rõ ràng',
    workHabitVi: 'làm việc chuẩn quy trình, lưu trữ hồ sơ đầy đủ để phòng tranh chấp',
  },
};

export const SAT_CUE_STAR_NAMES: ReadonlySet<string> = SHA_STAR_NAMES;

const STANDALONE_SIHUA_NAMES: ReadonlySet<string> = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

const TIER1_NOTABLE_STARS: ReadonlySet<string> = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
]);

const TIER2_NOTABLE_STARS: ReadonlySet<string> = new Set([
  'Đẩu Quân',
  'Hồng Loan',
  'Đào Hoa',
  'Thiên Hỷ',
  'Long Trì',
  'Phượng Các',
  'Cô Thần',
  'Quả Tú',
  'Thiên Hình',
  'Thiên Riêu',
  'Hoa Cái',
  'Phá Toái',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Đại Hao',
  'Tiểu Hao',
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thiên Đức',
  'Nguyệt Đức',
  'Thiên Quan',
  'Thiên Phúc',
  'Quốc Ấn',
  'Đường Phù',
  'Giải Thần',
  'Thanh Long',
  'Kiếp Sát',
  'Phục Binh',
  'Thiên Không',
]);

export function getNotableStarPriority(star: WebStarViewModel): number {
  if (TIER1_NOTABLE_STARS.has(star.name) || Boolean(star.sihuaTransform)) return 100;
  if (TIER2_NOTABLE_STARS.has(star.name)) return 80;
  return 40;
}

const BRIGHTNESS_NORMALIZE_VI: Readonly<Record<string, string>> = {
  M: 'Miếu',
  V: 'Vượng',
  D: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
  'Miếu địa': 'Miếu',
  'Vượng địa': 'Vượng',
  'Đắc địa': 'Đắc',
  'Bình hòa': 'Bình',
  'Hãm địa': 'Hãm',
  Bất: 'Bất đắc địa',
  'Bất đắc': 'Bất đắc địa',
  Lợi: 'Lợi địa',
};

const BRIGHTNESS_SHADE_VI: Readonly<Record<string, string>> = {
  'Miếu': 'ở thế Miếu địa nên lực sao sáng rõ, phát huy trọn nét cát lành',
  'Vượng': 'ở thế Vượng địa nên sinh khí dồi dào, biểu hiện mạnh mẽ và chủ động',
  'Đắc': 'ở thế Đắc địa nên có nền tảng vững vàng, dễ phát huy mặt thuận',
  'Bình': 'ở thế Bình hòa nên tính chất điềm đạm, tùy duyên sao hội hợp',
  'Lợi địa': 'ở thế Lợi địa nên dễ xoay xở thuận lợi theo bối cảnh thực tế',
  'Hãm': 'ở thế Hãm địa nên dễ chệch nhịp hoặc vất vả hơn, cần tiết chế thêm',
  'Bất đắc địa': 'ở thế Bất đắc địa nên cần giữ kiên nhẫn và nếp kỷ luật để bù sức',
};

/**
 * Palace-specific classical everyday manifestations keyed by star name and canonical palace name
 * (`Giao Hữu` aliases to `Nô Bộc`). Anchored dynamically to `palace.branchVi` at build time.
 */
export const PALACE_STAR_SPECIFIC_CUES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  // 14 Chính Tinh
  'Tử Vi': {
    'Mệnh': 'khí chất đĩnh đạc, trọng thể diện, thích tự cầm trịch và định hướng tổng thể',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên có uy tín, nề nếp nghiêm minh và tầm ảnh hưởng lớn',
    'Phúc Đức': 'tâm thế vững vàng, coi trọng danh dự gia phong và sự nâng đỡ từ gốc rễ',
    'Điền Trạch': 'ưa nhà cửa khang trang, có vị thế ổn định và cách quản lý gia sản bài bản',
    'Quan Lộc': 'dễ giữ vai trò điều phối, quản lý hoặc làm đầu mối chịu trách nhiệm chính',
    'Nô Bộc': 'giao du với người có vị thế hoặc chuyên môn cao, giữ phong thái chững chạc',
    'Thiên Di': 'ra ngoài dễ tạo uy tín, hay gặp người đứng đầu hoặc môi trường chuẩn mực',
    'Tài Bạch': 'quản lý tiền bạc theo tầm nhìn lớn, trọng sự chính danh hơn lợi nhỏ lẻ',
    'Tử Tức': 'con cái có chí hướng riêng, được kỳ vọng cao về bản lĩnh và sự đàng hoàng',
    'Phu Thê': 'người bạn đời đĩnh đạc, có chủ kiến và trọng thể diện chung của gia đình',
    'Huynh Đệ': 'anh em hoặc người đồng hành có uy tín, mỗi người đều chuộng tự chủ',
  },
  'Thiên Cơ': {
    'Mệnh': 'tư duy xoay chuyển nhanh, hay tính nhiều phương án dự phòng và giàu sáng kiến',
    'Phụ Mẫu': 'cha mẹ hay cấp trên thông minh, linh hoạt, trao đổi dựa trên lý lẽ rõ ràng',
    'Phúc Đức': 'đầu óc luôn suy nghĩ sâu xa, cần khoảng tĩnh để tránh bận tâm quá nhiều việc',
    'Điền Trạch': 'nhà cửa hay sắp xếp, sửa sang hoặc thay đổi không gian làm việc gọn linh hoạt',
    'Quan Lộc': 'hợp mảng kế hoạch, tối ưu quy trình, phân tích hệ thống và giải pháp kỹ thuật',
    'Nô Bộc': 'bạn bè, đồng nghiệp nhanh nhạy ý tưởng, hay trao đổi bàn bạc phương án mới',
    'Thiên Di': 'ra ngoài ứng biến khéo, hợp di chuyển, học hỏi và thích nghi môi trường mới',
    'Tài Bạch': 'tiền bạc đến từ trí tuệ, kỹ năng xoay xở và nhịp luân chuyển linh hoạt',
    'Tử Tức': 'con cái lanh lợi, hiếu học, hay đặt câu hỏi và tiếp thu kiến thức rất nhanh',
    'Phu Thê': 'vợ chồng đồng điệu về đối thoại và tư duy, thích cùng bàn bạc kế hoạch chung',
    'Huynh Đệ': 'anh em, bạn thân nhanh nhạy, hay chia sẻ thông tin và hỗ trợ góc nhìn mới',
  },
  'Thái Dương': {
    'Mệnh': 'tính khí quang minh, nhiệt tình gánh vác, thích rõ ràng và dễ làm tâm điểm nhóm',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên thẳng thắn, quan tâm công khai và định hướng rõ ràng',
    'Phúc Đức': 'tinh thần hướng ngoại, thích làm việc ích chung và giữ lòng lạc quan rộng mở',
    'Điền Trạch': 'chuộng không gian sống nhiều ánh sáng, thoáng đãng và hay tiếp đón người thân',
    'Quan Lộc': 'hợp công việc đối ngoại, dẫn dắt đội nhóm, truyền đạt và đại diện công khai',
    'Nô Bộc': 'giao tiếp rộng, bạn bè đông và dễ nhận sự giúp đỡ minh bạch từ người quanh',
    'Thiên Di': 'ra ngoài tỏa sáng hơn ở nhà, càng chủ động giao lưu càng mở rộng cơ hội',
    'Tài Bạch': 'tài chính minh bạch, dễ có thu nhập từ danh tiếng và công việc phục vụ số đông',
    'Tử Tức': 'con cái năng động, thẳng tính, có xu hướng phát triển nổi bật khi tự lập',
    'Phu Thê': 'người thương ngay thẳng, nhiệt tâm, đời sống chung đề cao sự rõ ràng chân thật',
    'Huynh Đệ': 'anh em cởi mở, sẵn sàng hỗ trợ nhau công khai khi có việc cần đứng ra',
  },
  'Vũ Khúc': {
    'Mệnh': 'thực tế, nói ít làm nhiều, rạch ròi công việc tài chính và bền bỉ kỷ luật',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên nghiêm túc, trọng kết quả thực tế hơn lời nói hoa mỹ',
    'Phúc Đức': 'tâm tính kiên định nhưng dễ tự tạo áp lực nếu ít dành thời gian thư giãn',
    'Điền Trạch': 'giữ tài sản chắc tay, coi trọng giá trị thực của nhà đất và quy củ trong nhà',
    'Quan Lộc': 'hợp tài chính, kỹ thuật, vận hành thực thi và những việc đòi hỏi chốt số liệu',
    'Nô Bộc': 'quan hệ cộng sự thiên về tính thực tế, đúng việc đúng hẹn, ít xã giao suông',
    'Thiên Di': 'ra ngoài làm ăn quyết đoán, chuộng hiệu quả rõ ràng và uy tín cam kết',
    'Tài Bạch': 'rất nhạy với dòng tiền, biết kiểm soát chi phí và tích lũy theo nguyên tắc chặt',
    'Tử Tức': 'dạy con theo nếp tự lập sớm, rèn tính kỷ luật và trách nhiệm cá nhân',
    'Phu Thê': 'vợ chồng sống thực tế, thẳng thắn việc chung nhưng cần thêm mềm mỏng tình cảm',
    'Huynh Đệ': 'anh em rõ ràng rành mạch chuyện tiền bạc, ít dựa dẫm cảm tính lẫn nhau',
  },
  'Thiên Đồng': {
    'Mệnh': 'tính tình ôn hòa, ưa thoải mái, giàu cảm hứng và biết tìm niềm vui bình dị',
    'Phụ Mẫu': 'không khí với cha mẹ, bậc trên nhẹ nhàng, dễ trò chuyện gần gũi',
    'Phúc Đức': 'đời sống tinh thần dễ chịu, biết hưởng niềm vui nhỏ và hóa giải lo âu sớm',
    'Điền Trạch': 'nhà cửa ấm cúng, thích thay đổi trang trí nhẹ nhàng tạo cảm giác thư thái',
    'Quan Lộc': 'hợp môi trường sáng tạo, chăm sóc trải nghiệm, giáo dục hoặc kết nối mềm',
    'Nô Bộc': 'bạn bè thân thiện, dễ hòa nhập tập thể và giữ bầu không khí vui vẻ',
    'Thiên Di': 'ra ngoài dễ gặp người thiện chí, hợp di chuyển đổi gió để nạp lại năng lượng',
    'Tài Bạch': 'tiền bạc đến theo duyên nhẹ nhàng, cần giữ thói quen tích lũy đều tránh tùy hứng',
    'Tử Tức': 'con cái dễ thương, tình cảm, gần gũi và mang lại niềm vui ấm áp cho gia đình',
    'Phu Thê': 'người bạn đời hiền hòa, chuộng sự êm ấm, thích cùng chia sẻ niềm vui đời thường',
    'Huynh Đệ': 'anh em hòa thuận, ít so đo và hay giữ kết nối thân tình thoải mái',
  },
  'Liêm Trinh': {
    'Mệnh': 'cá tính rõ nét, yêu ghét phân minh, nhạy với quy chuẩn và có sức hút riêng',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên nguyên tắc, đặt tiêu chuẩn cao và rèn tính tự trọng',
    'Phúc Đức': 'nội tâm sâu sắc, hay suy xét đúng sai, cần giữ tâm thoáng tránh tự gò bó',
    'Điền Trạch': 'nhà cửa gọn gàng theo gu riêng, coi trọng ranh giới và sự riêng tư gia đạo',
    'Quan Lộc': 'hợp kiểm soát tuân thủ, ngoại giao sắc bén, xử lý hồ sơ hoặc việc gai góc',
    'Nô Bộc': 'chọn lọc bạn bè kỹ theo sự tôn trọng và sòng phẳng, khó chấp nhận sự mập mờ',
    'Thiên Di': 'ra ngoài giữ phong thái đĩnh đạc, dễ tạo ấn tượng mạnh về bản lĩnh cá nhân',
    'Tài Bạch': 'kiếm tiền gắn với nguyên tắc, uy tín nghề nghiệp và khả năng thương lượng cứng',
    'Tử Tức': 'con cái có cá tính mạnh và tự trọng cao, hợp cách hướng dẫn bằng sự tôn trọng',
    'Phu Thê': 'tình cảm sâu và mãnh liệt nhưng dễ gắt khi chạm tự ái, cần lắng nghe nhau kỹ',
    'Huynh Đệ': 'anh em có chính kiến riêng, hợp phối hợp khi phân định rõ ranh giới vai trò',
  },
  'Thiên Phủ': {
    'Mệnh': 'chắc chắn, bao dung, biết lo xa dự phòng và giữ được phong độ ổn định',
    'Phụ Mẫu': 'nền tảng gia đình vững vàng, cha mẹ hoặc bậc trên chu đáo và biết che chở',
    'Phúc Đức': 'tâm thế an ổn, có độ lượng giữ hòa khí và phúc ấm tích lũy lâu dài',
    'Điền Trạch': 'rất có duyên giữ nhà cửa, đất đai và tích trữ tài sản ổn định qua năm tháng',
    'Quan Lộc': 'hợp quản trị nguồn lực, hậu cần, tài chính ổn định và vai trò giữ nhịp lâu dài',
    'Nô Bộc': 'bạn bè, cộng sự đáng tin, hay có người chín chắn đứng sau hỗ trợ bền bỉ',
    'Thiên Di': 'ra ngoài điềm đạm, giữ uy tín tốt nên dễ được đối tác tin tưởng giao phó',
    'Tài Bạch': 'biết giữ của và tích lũy dự phòng, ưu tiên an toàn tài chính bền vững',
    'Tử Tức': 'con cái ngoan, biết giữ nề nếp và hiếu thuận, gia đạo có hậu thuẫn ổn định',
    'Phu Thê': 'người bạn đời chín chắn, biết vun vén gia đình và giữ nền kinh tế vững vàng',
    'Huynh Đệ': 'anh em tương trợ thực tế, giữ được sự gắn bó ổn định và nếp nhà chung',
  },
  'Thái Âm': {
    'Mệnh': 'tinh tế, giàu cảm xúc, để ý chi tiết nhỏ và chuộng nếp sống nhẹ nhàng kín đáo',
    'Phụ Mẫu': 'nhận nhiều sự chăm chút âm thầm từ mẹ, người thân hoặc bậc trên tinh tế',
    'Phúc Đức': 'nội tâm sâu lắng, chuộng sự thanh tịnh, hợp nuôi dưỡng tinh thần bằng nghệ thuật',
    'Điền Trạch': 'chăm chút tổ ấm êm dịu, có duyên tích lũy nhà cửa theo hướng bền chắc',
    'Quan Lộc': 'hợp công việc tỉ mỉ, quản lý chất lượng, tài chính kín kẽ hoặc sáng tạo thẩm mỹ',
    'Nô Bộc': 'giao tiếp nhẹ nhàng, hay có bạn nữ hoặc cộng sự chu đáo hỗ trợ thầm lặng',
    'Thiên Di': 'ra ngoài ôn nhu, giữ kẽ, hợp đi lại vào khung giờ yên tĩnh hoặc việc hậu trường',
    'Tài Bạch': 'tích sản đều đặn từ sự chắt chiu và đầu tư chắc chắn thay vì mạo hiểm gấp',
    'Tử Tức': 'con cái dịu dàng, tình cảm, sống biết quan tâm và tinh tế với người thân',
    'Phu Thê': 'người bạn đời nhẹ nhàng, chu đáo, coi trọng sự đồng cảm và chăm lo tổ ấm',
    'Huynh Đệ': 'anh em đối xử tinh tế, hay âm thầm quan tâm giúp đỡ nhau lúc cần',
  },
  'Tham Lang': {
    'Mệnh': 'đa tài, tò mò trải nghiệm mới, khéo giao thiệp và có sức sống dồi dào',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên cởi mở, đa dạng trải nghiệm và dễ thích nghi thời cuộc',
    'Phúc Đức': 'thích đời sống phong phú, ham học hỏi cái mới nhưng cần tránh phân tán tâm lực',
    'Điền Trạch': 'nhà cửa sinh động, hay đổi mới tiện nghi hoặc chuộng không gian nhiều giao lưu',
    'Quan Lộc': 'hợp kinh doanh linh hoạt, truyền thông, dịch vụ, sáng tạo và mở rộng thị trường',
    'Nô Bộc': 'bạn bè đa dạng lĩnh vực, giao lưu sôi nổi và dễ bắt nhịp cơ hội xã hội',
    'Thiên Di': 'ra ngoài hoạt bát, dễ hòa nhập đám đông và nắm bắt xu hướng nhanh nhạy',
    'Tài Bạch': 'xoay dòng tiền linh hoạt từ nhiều nguồn, cần kỷ luật để giữ phần tích lũy ròng',
    'Tử Tức': 'con cái năng động, nhiều sở thích phong phú, hợp khơi gợi năng khiếu tự nhiên',
    'Phu Thê': 'nhân duyên nhiều sắc màu và sức hút, cần sự chân thành để giữ độ gắn kết sâu',
    'Huynh Đệ': 'anh em, bạn bè giao lưu rộng, mỗi người theo đuổi một hướng năng động riêng',
  },
  'Cự Môn': {
    'Mệnh': 'tư duy phản biện sắc bén, hay tìm gốc rễ vấn đề và rất nhạy với ngôn từ',
    'Phụ Mẫu': 'quan hệ với cha mẹ hoặc cấp trên hay trao đổi thẳng, cần khéo lời để khỏi hiểu lầm',
    'Phúc Đức': 'hay suy tư cặn kẽ chuyện đúng sai, nên chọn cách chia sẻ nhẹ để lòng thanh thản',
    'Điền Trạch': 'hay để ý chi tiết nhỏ trong nhà, cần rành mạch giấy tờ và giao ước khi ở chung',
    'Quan Lộc': 'hợp nghiên cứu sâu, kiểm duyệt, giảng dạy, tư vấn và đàm phán bằng lập luận',
    'Nô Bộc': 'bạn bè, đồng nghiệp hay tranh luận thẳng thắn, dễ thân nếu chung chuẩn mực minh bạch',
    'Thiên Di': 'ra ngoài thuyết phục bằng lý lẽ, cần giữ nhịp nói chậm lại khi đối thoại căng',
    'Tài Bạch': 'kiếm tiền từ tri thức, ngôn ngữ, phân tích lỗi và thẩm định kỹ trước khi chi',
    'Tử Tức': 'con cái hay hỏi sâu và có chính kiến, cần lắng nghe lý lẽ thay vì áp đặt một chiều',
    'Phu Thê': 'vợ chồng nhạy cảm với lời ăn tiếng nói, dễ hiểu lầm nếu tranh luận lúc đang mệt',
    'Huynh Đệ': 'anh em hay góp ý thẳng với nhau, nên nói rõ thiện chí ngay từ đầu',
  },
  'Thiên Tướng': {
    'Mệnh': 'công tâm, chỉn chu tác phong, trọng lời hứa và hay đứng ra đỡ đần cho người khác',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên đàng hoàng, trọng lễ nghĩa và giữ chữ tín với con cái/cấp dưới',
    'Phúc Đức': 'tâm tính ngay thẳng, biết giữ chừng mực và hay gặp người giúp đúng lúc cần',
    'Điền Trạch': 'tổ ấm ngăn nắp, lịch sự, coi trọng nếp nhà đàng hoàng và hài hòa hàng xóm',
    'Quan Lộc': 'hợp cố vấn, điều phối giữa các bên, ký kết đại diện và giữ chuẩn mực nghề nghiệp',
    'Nô Bộc': 'bạn bè, cộng sự lịch thiệp, trọng chữ tín và sẵn sàng hợp tác có trước có sau',
    'Thiên Di': 'ra ngoài chỉn chu, giữ thể diện tốt nên dễ được tin cậy giao vai trò cầu nối',
    'Tài Bạch': 'tài chính ổn định theo uy tín, thu chi đàng hoàng và ít chọn đường tắt rủi ro',
    'Tử Tức': 'con cái biết lễ nghĩa, tác phong đàng hoàng và có trách nhiệm với gia đình',
    'Phu Thê': 'người phối ngẫu đĩnh đạc, trọng chữ tín, giữ chuẩn mực và biết đỡ đần việc chung',
    'Huynh Đệ': 'anh em, bạn thân giữ lễ nghĩa, sẵn sàng hỗ trợ đúng mực khi có việc hệ trọng',
  },
  'Thiên Lương': {
    'Mệnh': 'chín chắn, sống có đạo lý và nguyên tắc, hay lo xa và thích dìu dắt người khác',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên giàu kinh nghiệm, hay chỉ bảo tận tình theo nếp gia phong',
    'Phúc Đức': 'có phúc khí che chở và tâm thế điềm tĩnh, gặp chuyện khó thường có lối tháo gỡ',
    'Điền Trạch': 'nhà cửa yên ổn, truyền thống, coi trọng nếp sống điều độ và sự bình an lâu dài',
    'Quan Lộc': 'hợp cố vấn chuyên môn, đào tạo, kiểm định chất lượng và công việc phụng sự bền vững',
    'Nô Bộc': 'hay kết giao với người chín chắn, lớn tuổi hoặc có chuyên môn sâu để học hỏi',
    'Thiên Di': 'ra ngoài điềm đạm, được nể trọng nhờ sự đĩnh đạc và cách hành xử có trước sau',
    'Tài Bạch': 'tài chính hướng đến sự an toàn lâu bền, kiếm tiền bằng uy tín và tri thức chuẩn mực',
    'Tử Tức': 'con cái chín chắn, hiểu chuyện, gia đình giữ nếp giáo dục nghiêm cẩn mà ấm áp',
    'Phu Thê': 'người bạn đời trưởng thành, biết lo xa và giữ vai trò điểm tựa tinh thần vững chắc',
    'Huynh Đệ': 'anh em có người đóng vai trò trụ cột chỉ bảo, giữ hòa khí bằng sự nhường nhịn',
  },
  'Thất Sát': {
    'Mệnh': 'quyết đoán, tự chủ cao, dám nhận việc khó và làm nhanh gọn không thích vòng vo',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên nghiêm nghị, rèn tính tự lập từ sớm và ít nuông chiều',
    'Phúc Đức': 'tinh thần mạnh mẽ, thích tự giải quyết áp lực, cần học cách thả lỏng đúng lúc',
    'Điền Trạch': 'nhà cửa gọn gàng thực dụng, dễ tự tay gây dựng tài sản riêng không nhờ vả',
    'Quan Lộc': 'hợp mở hướng mới, xử lý khủng hoảng, dẫn dắt thực địa và công việc áp lực cao',
    'Nô Bộc': 'cộng sự ít nhưng chất, trọng thực lực và không thích kiểu quan hệ nể nang vòng vo',
    'Thiên Di': 'ra ngoài xông xáo, tự đứng vững trong môi trường cạnh tranh và biến động nhanh',
    'Tài Bạch': 'tài chính lên xuống theo nhịp bứt phá, kiếm được từ quyết đoán nhưng cần quỹ phòng vệ',
    'Tử Tức': 'con cái cá tính mạnh, tự lập sớm, hợp định hướng kỷ luật mềm thay vì áp đặt gắt',
    'Phu Thê': 'vợ chồng cá tính mạnh và thẳng thắn, cần học cách nhường một nhịp khi bất đồng',
    'Huynh Đệ': 'anh em mỗi người tự lập một phương, hỗ trợ nhau vào thời điểm then chốt',
  },
  'Phá Quân': {
    'Mệnh': 'tiên phong đổi mới, dám bỏ lối mòn cũ để tái thiết và ưa thử thách trực tiếp',
    'Phụ Mẫu': 'nếp sống giữa hai thế hệ có khác biệt quan điểm, sớm hình thành tư duy tự lập',
    'Phúc Đức': 'tâm thế ưa dịch chuyển và làm mới, không chịu ngồi yên lâu trong khuôn khổ cũ',
    'Điền Trạch': 'hay sửa sang, thay đổi chỗ ở hoặc làm mới hoàn toàn không gian sống theo giai đoạn',
    'Quan Lộc': 'hợp cải tổ quy trình, tiên phong dự án mới, tái cấu trúc và công việc sáng tạo mạnh',
    'Nô Bộc': 'mạng lưới bạn bè hay thay đổi theo từng chặng đời, hợp làm việc đột phá ngắn hạn',
    'Thiên Di': 'ra ngoài năng động, hay gặp bước ngoặt đổi môi trường mở ra cơ hội khác biệt',
    'Tài Bạch': 'dòng tiền biến động mạnh theo chu kỳ đầu tư mới, cần giữ biên an toàn thanh khoản',
    'Tử Tức': 'con cái giàu sáng kiến và cá tính riêng, dễ bứt phá nếu được tôn trọng không gian thử nghiệm',
    'Phu Thê': 'quan hệ vợ chồng trải qua nhịp điều chỉnh lớn trước khi tìm được tiếng nói chung bền vững',
    'Huynh Đệ': 'anh em cá tính khác nhau, ít sống gần gũi thường xuyên nhưng vẫn quý trọng nhau',
  },

  // Lục Cát, Lộc Mã & Phụ/Sát Tinh Trọng Yếu (38 sao được chỉ định)
  'Đẩu Quân': {
    'Mệnh': 'sống kín kẽ, giữ nguyên tắc chặt, tự lập và không thích bị xáo trộn nhịp riêng',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên quy củ, giữ nề nếp gia phong và chuẩn mực rõ ràng',
    'Phúc Đức': 'tâm tính trầm lắng, chuộng sự tĩnh tại và tự răn mình trước mọi biến động',
    'Điền Trạch': 'giữ nhà cửa gọn gàng ngăn nắp, ít thích tụ tập ồn ào tại tư gia',
    'Quan Lộc': 'làm việc kỷ luật, nắm chi tiết chắc tay, hợp quản trị chất lượng và vận hành chặt',
    'Nô Bộc': 'chọn bạn kỹ, ít giao du dàn trải, cộng sự thân thiết nhưng ranh giới rõ ràng',
    'Thiên Di': 'ra ngoài dè dặt, giữ kẽ trong giao tiếp mới nhưng rất giữ lời hứa',
    'Tài Bạch': 'chi tiêu chừng mực, giữ ngân sách chặt và rất ngại vung tay quá trán',
    'Tử Tức': 'dạy con nghiêm cẩn theo khuôn phép, rèn thói quen tự chủ từ nhỏ',
    'Phu Thê': 'vợ chồng dễ giữ khoảng riêng tư, rạch ròi thói quen sinh hoạt nên cần chủ động sẻ chia',
    'Huynh Đệ': 'anh em ít chia sẻ chuyện riêng tư, mỗi người tự chủ cuộc sống của mình',
  },
  'Hồng Loan': {
    'Mệnh': 'có duyên ngầm, ưa cái đẹp, dễ tạo thiện cảm ngay lần đầu gặp gỡ',
    'Phụ Mẫu': 'không khí với gia đình, bậc trên ôn hòa, dễ nhận sự quan tâm ấm áp',
    'Phúc Đức': 'tinh thần lạc quan, đời sống nội tâm giàu cảm xúc và nét duyên gia đạo',
    'Điền Trạch': 'thích chăm chút tổ ấm sáng sủa, nhà cửa hay có tin vui hoặc khách quý ghé thăm',
    'Quan Lộc': 'dễ gặp thuận duyên nghề nghiệp, hợp mảng thẩm mỹ, dịch vụ hoặc đối ngoại',
    'Nô Bộc': 'bạn bè, đồng nghiệp hòa nhã, dễ kết nối nhóm ăn ý và hỗ trợ nhiệt tình',
    'Thiên Di': 'ra ngoài dễ được quý mến, có duyên gặp người nâng đỡ một cách tự nhiên',
    'Tài Bạch': 'có lộc từ sự khéo léo, giao tiếp thiện cảm hoặc hợp tác tin cậy',
    'Tử Tức': 'con cái tình cảm, khéo léo, mang lại nhiều niềm vui trong gia đình',
    'Phu Thê': 'nhân duyên có nét gắn bó tình cảm, người bạn đời chú trọng ngoại hình và không khí ấm áp',
    'Huynh Đệ': 'anh em, bạn thân tình cảm gắn kết, hay hỏi thăm sẻ chia việc nhà',
  },
  'Lộc Tồn': {
    'Mệnh': 'tính cẩn trọng, trọng thực chất, biết tích lũy và giữ thành quả lâu bền',
    'Phụ Mẫu': 'nền tảng gia đình có tích lũy, cha mẹ hoặc cấp trên thực tế và chu đáo',
    'Phúc Đức': 'nếp nhà có phần nâng đỡ về vật chất, tinh thần yên tâm khi luôn có dự phòng',
    'Điền Trạch': 'tài sản tích góp chắc chắn theo thời gian, coi trọng giữ gìn nhà đất',
    'Quan Lộc': 'công việc bền vững, nắm giữ tài nguyên hoặc ngân sách chắc tay đáng tin cậy',
    'Nô Bộc': 'cộng sự hay bạn bè sòng phẳng, có người mang lại lợi ích hợp tác bền lâu',
    'Thiên Di': 'ra ngoài làm ăn gặp chỗ có lộc thực tế nhưng vẫn giữ sự thận trọng cao',
    'Tài Bạch': 'nguồn thu tích lũy đều, giữ tiền chặt và ưu tiên an toàn tài chính dài hạn',
    'Tử Tức': 'con cái có ý thức tự lập tài chính, gia đình biết lo tích lũy cho thế hệ sau',
    'Phu Thê': 'hôn nhân gắn với nền tảng tài chính thực tế, vợ chồng biết vun vén giữ của chung',
    'Huynh Đệ': 'anh em rõ ràng chuyện tiền bạc, dễ giữ nguồn dự phòng ổn định cho gia đình',
  },
  'Văn Xương': {
    'Mệnh': 'ưa sách vở, ghi chép chỉn chu, tiếp thu nhanh và trọng văn bản chuẩn mực',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên coi trọng học vấn, lễ nghĩa và giao tiếp có bài bản',
    'Phúc Đức': 'tinh thần chuộng tri thức, tìm thấy sự an yên qua đọc viết và chiêm nghiệm',
    'Điền Trạch': 'nhà cửa có góc sách vở gọn gàng, giấy tờ tài sản được lưu giữ cẩn thận',
    'Quan Lộc': 'hợp công việc chuyên môn, viết lách, hợp đồng, chứng từ và học thuật',
    'Nô Bộc': 'bạn bè, đồng nghiệp có học thức, trao đổi văn minh và rành mạch quy trình',
    'Thiên Di': 'ra ngoài ghi điểm nhờ ăn nói chuẩn mực, hồ sơ và trình bày bài bản',
    'Tài Bạch': 'kiếm tiền từ tri thức, chuyên môn, văn bản và quản lý sổ sách minh bạch',
    'Tử Tức': 'con cái sáng dạ, ham học hỏi, chú trọng nền tảng giáo dục bài bản',
    'Phu Thê': 'vợ chồng trọng sự tinh tế, văn minh trong đối thoại và tôn trọng tri thức nhau',
    'Huynh Đệ': 'anh em có người giỏi học thuật hoặc văn chương, trao đổi lịch thiệp',
  },
  'Văn Khúc': {
    'Mệnh': 'ăn nói có duyên, nhạy nghệ thuật, ứng biến mềm dẻo và giàu cảm hứng',
    'Phụ Mẫu': 'giao tiếp với cha mẹ hoặc cấp trên uyển chuyển, dễ tạo không khí nhẹ nhàng',
    'Phúc Đức': 'đời sống tinh thần phong phú, biết thưởng thức nghệ thuật và giữ lòng mềm mại',
    'Điền Trạch': 'chú trọng gu thẩm mỹ trong nhà, thích không gian sống có nét nghệ thuật ấm cúng',
    'Quan Lộc': 'hợp truyền thông, thuyết phục, sáng tạo nội dung, đào tạo và ngoại giao khéo',
    'Nô Bộc': 'bạn bè, đồng nghiệp khéo ăn nói, kết nối tốt và nhiều người có năng khiếu',
    'Thiên Di': 'ra ngoài ứng xử linh hoạt, khéo lời nên dễ mở thiện cảm với người mới',
    'Tài Bạch': 'có lộc từ tài khéo, truyền thông, thương lượng mềm dẻo và ý tưởng sáng tạo',
    'Tử Tức': 'con cái lanh lợi, giàu năng khiếu biểu đạt, nghệ thuật và giao tiếp tốt',
    'Phu Thê': 'giao tiếp vợ chồng khéo léo, giàu cảm xúc và dễ sẻ chia chuyện tinh thần',
    'Huynh Đệ': 'anh em, bạn thân trò chuyện có duyên, hay sẻ chia tâm tư nhẹ nhàng',
  },
  'Tả Phụ': {
    'Mệnh': 'tháo vát, có tinh thần đồng đội, dễ được người chung quanh kề vai hỗ trợ',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên hỗ trợ thiết thực, sẵn sàng san sẻ trách nhiệm khi cần',
    'Phúc Đức': 'phúc phần có lực nâng đỡ từ tập thể, tâm thế vững khi biết phối hợp rộng',
    'Điền Trạch': 'nhà cửa có người cùng chung tay vun vén, dễ mở rộng cơ ngơi nhờ hợp sức',
    'Quan Lộc': 'làm việc nhóm ăn ý, có cộng sự đắc lực và biết điều phối nguồn lực chung',
    'Nô Bộc': 'bạn bè, nhân sự sẵn lòng góp sức trực tiếp, giúp công việc trôi chảy hơn',
    'Thiên Di': 'ra ngoài hay gặp người đồng hành đáng tin, dễ phối hợp mở việc mới',
    'Tài Bạch': 'nguồn thu mở rộng qua hợp tác, làm nhiều đầu việc song song và hỗ trợ nhóm',
    'Tử Tức': 'con cái biết giúp đỡ gia đình, dễ có sự gắn kết hỗ trợ giữa các thế hệ',
    'Phu Thê': 'vợ chồng đồng lòng gánh vác việc chung, biết chia sẻ trách nhiệm thực tế',
    'Huynh Đệ': 'anh em đông lòng giúp sức khi có việc lớn, phối hợp ăn ý ngoài đời',
  },
  'Hữu Bật': {
    'Mệnh': 'linh hoạt ứng phó, khéo thu xếp hậu cần và hay có người âm thầm tiếp sức',
    'Phụ Mẫu': 'nhận sự nâng đỡ kín đáo từ bậc trên hoặc người thân khi gặp khúc mắc',
    'Phúc Đức': 'gặp lúc khó thường có lối xoay chuyển êm đẹp nhờ sự hỗ trợ hậu trường',
    'Điền Trạch': 'thu xếp việc nhà khéo léo, có hậu phương vững để yên tâm lo việc ngoài',
    'Quan Lộc': 'giỏi xử lý tình huống phát sinh, làm hậu cần hoặc trợ lý chiến lược rất vững',
    'Nô Bộc': 'có bạn bè, cộng sự tâm giao âm thầm giúp đỡ mà không phô trương',
    'Thiên Di': 'ra ngoài khéo thích nghi, hay gặp người chỉ đường hoặc gỡ rối kịp lúc',
    'Tài Bạch': 'xoay xở dòng tiền linh hoạt, có nguồn thu phụ hoặc hậu thuẫn đúng thời điểm',
    'Tử Tức': 'con cái biết quan tâm chu đáo, khéo léo lo liệu việc nhà giúp cha mẹ',
    'Phu Thê': 'người thương tinh tế, hay âm thầm đỡ đần và giữ hậu phương êm ấm cho nhau',
    'Huynh Đệ': 'anh em sẵn lòng tiếp sức kín đáo khi một bên gặp giai đoạn bận rộn',
  },
  'Thiên Khôi': {
    'Mệnh': 'tác phong đàng hoàng, tự trọng cao và hay gặp quý nhân nâng đỡ công khai',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên có vị thế, sẵn sàng nâng bước và tin tưởng giao việc',
    'Phúc Đức': 'có phúc khí quý nhân phù trợ rõ rệt, giữ vững danh dự trong biến động',
    'Điền Trạch': 'nhà cửa khang trang, dễ gặp người tốt giới thiệu chỗ ở hoặc tài sản đẹp',
    'Quan Lộc': 'dễ được cấp trên trọng dụng công khai, giao giữ vị trí đầu tàu hoặc trọng trách',
    'Nô Bộc': 'có bạn bè hoặc đồng nghiệp giỏi giang, đứng ra bảo trợ uy tín lúc cần',
    'Thiên Di': 'ra ngoài gặp bậc đàn anh, quý nhân mở đường và tạo cơ hội thăng tiến',
    'Tài Bạch': 'cơ hội tài chính đến từ người có vị thế hoặc cơ chế minh bạch đàng hoàng',
    'Tử Tức': 'con cái có chí tiến thủ, sáng sủa và dễ đạt thành tích nổi bật',
    'Phu Thê': 'người bạn đời có tư chất đàng hoàng, gia phong tốt và nâng đỡ nhau rõ rệt',
    'Huynh Đệ': 'anh em có người thành đạt, sẵn sàng nâng đỡ và giữ thể diện chung',
  },
  'Thiên Việt': {
    'Mệnh': 'tinh tế, có duyên ngầm gặp cơ hội tốt từ mối quen biết đúng lúc',
    'Phụ Mẫu': 'được gia đình hoặc bậc trên âm thầm tạo điều kiện, mở lối khi gặp nút thắt',
    'Phúc Đức': 'khi gặp khó khăn thường bất ngờ có người quen giúp tháo gỡ êm thấm',
    'Điền Trạch': 'có duyên tìm được chỗ ở thuận lợi nhờ người quen giới thiệu đúng lúc',
    'Quan Lộc': 'dễ có cơ hội nghề nghiệp mở ra từ mạng lưới quen biết và hậu thuẫn tin cậy',
    'Nô Bộc': 'gặp đồng nghiệp, cộng sự thiện chí âm thầm hỗ trợ qua các nút thắt công việc',
    'Thiên Di': 'ra ngoài dễ gặp người đồng hương hoặc mối duyên lành giúp đỡ tự nhiên',
    'Tài Bạch': 'tiền bạc hay có cơ hội bất ngờ từ đối tác quen hoặc kênh giới thiệu tin cậy',
    'Tử Tức': 'con cái hiền hòa, khéo léo và được người xung quanh quý mến nâng đỡ',
    'Phu Thê': 'nhân duyên dễ thành qua người mai mối, bạn quen hoặc sự tương trợ tự nhiên',
    'Huynh Đệ': 'anh em có duyên giúp nhau vượt qua trở ngại đúng thời điểm cần kíp',
  },
  'Thiên Mã': {
    'Mệnh': 'năng động, thích dịch chuyển, càng đi nhiều và đổi mới càng bật ra cơ hội',
    'Phụ Mẫu': 'ít ở gần cha mẹ thường xuyên hoặc sớm đi xa tự lập, cấp trên năng động',
    'Phúc Đức': 'tinh thần ưa vận động, làm việc và trải nghiệm bên ngoài mới thấy hứng khởi',
    'Điền Trạch': 'hay thay đổi chỗ ở, đi công tác xa nhà hoặc có tài sản gắn với di chuyển',
    'Quan Lộc': 'hợp chạy dự án bên ngoài, giao thương, vận tải, kinh doanh liên vùng',
    'Nô Bộc': 'bạn bè, đối tác phân bố nhiều nơi, hợp tác nhanh gọn theo nhịp dự án',
    'Thiên Di': 'ra ngoài rất hợp thế năng động, đi xa càng dễ gặp thời cơ bứt phá',
    'Tài Bạch': 'lộc đến từ sự xoay vòng nhanh, giao thương và chủ động đi tìm cơ hội mới',
    'Tử Tức': 'con cái năng động, có xu hướng đi học hoặc lập nghiệp xa gia đình',
    'Phu Thê': 'dễ gặp người thương ở xa hoặc hai vợ chồng cùng bận rộn, hay di chuyển',
    'Huynh Đệ': 'anh em mỗi người một phương lập nghiệp, gặp nhau ngắn nhưng nhiệt tình',
  },
  'Long Trì': {
    'Mệnh': 'tinh tế về ẩm thực, thẩm mỹ, ưa không gian chỉn chu và giữ phong thái thanh lịch',
    'Phụ Mẫu': 'gia đình có gu sống tinh tế, bậc trên chú trọng lễ nghi và sự tươm tất',
    'Phúc Đức': 'tâm hồn ưa thanh nhã, tìm thấy niềm vui ở nếp nhà gọn đẹp và ẩm thực tinh tế',
    'Điền Trạch': 'nhà cửa trang nhã, sạch sẽ, chú trọng tiện nghi và không gian sống hài hòa',
    'Quan Lộc': 'hợp nghề tinh xảo, kiến trúc, ẩm thực, thẩm mỹ hoặc chăm chút chất lượng',
    'Nô Bộc': 'bạn bè có gu tinh tế, giao lưu nhã nhặn và chuộng chất lượng hơn số đông',
    'Thiên Di': 'ra ngoài tạo thiện cảm bởi tác phong gọn đẹp và cách ứng xử chừng mực',
    'Tài Bạch': 'có duyên chi tiêu cho chất lượng sống và kiếm tiền từ lĩnh vực tinh xảo',
    'Tử Tức': 'con cái khéo tay, có gu thẩm mỹ tốt và nếp sinh hoạt gọn gàng',
    'Phu Thê': 'người bạn đời ưa sạch sẽ, tinh tế, biết chăm chút bữa cơm và góc nhà ấm áp',
    'Huynh Đệ': 'anh em lịch thiệp, coi trọng không khí sum họp ấm cúng chỉn chu',
  },
  'Phượng Các': {
    'Mệnh': 'coi trọng phong thái, danh dự và gu thẩm mỹ cao trong ăn mặc, cư xử',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên trọng thể diện, lịch thiệp và giữ nếp nhà trang trọng',
    'Phúc Đức': 'tinh thần hướng tới sự thanh cao, giữ tự trọng và khí chất điềm đạm',
    'Điền Trạch': 'ưa nhà cửa sáng sủa, bày trí đẹp mắt và có nét trang nhã lâu bền',
    'Quan Lộc': 'xây dựng hình ảnh chuyên nghiệp, hợp đối ngoại, truyền thông và vị trí đại diện',
    'Nô Bộc': 'giao tiếp với người lịch sự, có phong thái và biết giữ thể diện cho nhau',
    'Thiên Di': 'ra ngoài đĩnh đạc, dễ được đánh giá cao về tác phong và gu thẩm mỹ',
    'Tài Bạch': 'tiền bạc gắn với uy tín cá nhân, thương hiệu đẹp và khách hàng chất lượng',
    'Tử Tức': 'con cái sáng sủa, biết giữ hình ảnh và có khí chất thanh lịch',
    'Phu Thê': 'người bạn đời có phong thái đẹp, chú trọng hình thức và tôn trọng thể diện chung',
    'Huynh Đệ': 'anh em giữ tác phong đàng hoàng, giao tiếp tôn trọng lẫn nhau',
  },
  'Đào Hoa': {
    'Mệnh': 'dễ tạo sức hút tự nhiên, yêu cái đẹp, cởi mở và khéo kết nối xã hội',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên cởi mở, vui vẻ và có sức hút trong giao tiếp',
    'Phúc Đức': 'tinh thần tươi tắn, yêu đời, thích cái đẹp và sự giao lưu ấm áp',
    'Điền Trạch': 'nhà cửa trang trí bắt mắt, sinh khí vui tươi và hay có bạn bè ghé thăm',
    'Quan Lộc': 'hợp mảng sáng tạo, thương hiệu cá nhân, bán hàng, nghệ thuật và tiếp khách',
    'Nô Bộc': 'bạn bè đông đảo, dễ kết nối khác giới nhưng cần giữ ranh giới công tư rõ',
    'Thiên Di': 'ra ngoài thu hút ánh nhìn và thiện cảm, dễ mở rộng quan hệ nhanh chóng',
    'Tài Bạch': 'kiếm tiền thuận lợi từ sức hút cá nhân, nghệ thuật và dịch vụ khách hàng',
    'Tử Tức': 'con cái duyên dáng, hoạt bát và dễ được mọi người yêu mến',
    'Phu Thê': 'tình cảm nhiều lãng mạn và sức hút, cần giữ sự chung thủy rõ ràng trước cám dỗ ngoài',
    'Huynh Đệ': 'anh em, bạn bè vui vẻ hòa đồng, dễ tạo không khí sinh động khi gặp mặt',
  },
  'Thiên Hỷ': {
    'Mệnh': 'tính tình vui vẻ, lạc quan, dễ mang lại tiếng cười và bầu không khí nhẹ nhõm',
    'Phụ Mẫu': 'gia đình hay có tin vui, không khí giữa hai thế hệ cởi mở dễ gần',
    'Phúc Đức': 'tâm thế tích cực, biết tự khích lệ và ít để nỗi buồn kéo dài quá lâu',
    'Điền Trạch': 'trong nhà hay có dịp sum họp, tin mừng hoặc không khí sinh hoạt rộn ràng',
    'Quan Lộc': 'tạo tinh thần tích cực nơi làm việc, hợp việc gắn kết khách hàng và tập thể',
    'Nô Bộc': 'bạn bè, đồng nghiệp vui tính, dễ hợp tác trong không khí thoải mái',
    'Thiên Di': 'ra ngoài hay gặp chuyện vui bất ngờ và người sẵn lòng chào đón',
    'Tài Bạch': 'dễ đón tin vui tài chính nhỏ bất ngờ, chú ý đừng quá vui tay khi chi tiêu',
    'Tử Tức': 'con cái vui vẻ hoạt bát, gia đạo hay có tin mừng từ thế hệ sau',
    'Phu Thê': 'hôn nhân có nhiều khoảnh khắc vui vẻ, không khí nhà cửa tươi tắn ấm lòng',
    'Huynh Đệ': 'anh em, bạn thân hợp tính vui vẻ, hay rủ nhau tụ họp sẻ chia',
  },
  'Cô Thần': {
    'Mệnh': 'ưa không gian riêng tư, độc lập suy nghĩ và thích tự mình giải quyết việc lớn',
    'Phụ Mẫu': 'ít chia sẻ tâm sự sâu với cha mẹ, giữ sự độc lập sớm trong quan điểm sống',
    'Phúc Đức': 'hay suy tư một mình, chuộng sự yên tĩnh sâu lắng hơn đám đông ồn ào',
    'Điền Trạch': 'thích không gian sống yên tĩnh, có góc riêng kín đáo và giữ của chắc tay',
    'Quan Lộc': 'làm việc độc lập hiệu quả cao, hợp nghiên cứu sâu hoặc chuyên môn tự chủ',
    'Nô Bộc': 'ít bạn thân nhưng sâu, giữ khoảng cách an toàn với các mối quan hệ xã giao',
    'Thiên Di': 'ra ngoài ít hòa vào số đông ồn ào, thích đi một mình hoặc theo nhóm rất nhỏ',
    'Tài Bạch': 'giữ tiền kín đáo, ít hùn hạp tùy tiện và có thói quen tự phòng thân chắc chắn',
    'Tử Tức': 'con cái sống nội tâm, ít bộc lộ cảm xúc, cần cha mẹ gợi mở nhẹ nhàng',
    'Phu Thê': 'dễ có cảm giác lạc nhịp nếu ít trò chuyện, cần chủ động tạo thời gian gần gũi chung',
    'Huynh Đệ': 'anh em ít ở sát cạnh nhau, mỗi người có đời sống riêng khá kín tiếng',
  },
  'Quả Tú': {
    'Mệnh': 'kín tiếng, thận trọng cảm xúc, ít bộc lộ ra ngoài và giữ ranh giới rất rõ',
    'Phụ Mẫu': 'tình cảm gia đình sâu nhưng ít thể hiện bằng lời nói thân mật',
    'Phúc Đức': 'nội tâm trầm tĩnh, tự lực tinh thần tốt nhưng đôi khi dễ tự giữ nỗi buồn riêng',
    'Điền Trạch': 'giữ nhà cửa yên ắng, thận trọng khi mở cửa đón người lạ vào không gian riêng',
    'Quan Lộc': 'tập trung sâu vào công việc chuyên môn, ít bị phân tâm bởi chuyện bên lề',
    'Nô Bộc': 'giao tiếp chừng mực, không dễ mở lòng ngay với bạn mới quen',
    'Thiên Di': 'ra ngoài giữ vẻ điềm tĩnh khép kín, quan sát kỹ trước khi kết giao',
    'Tài Bạch': 'chi tiêu tiết chế, rất dè dặt với các khoản góp vốn thiếu kiểm soát',
    'Tử Tức': 'ít bày tỏ tình cảm trực diện với con, cần tăng tương tác ấm áp hằng ngày',
    'Phu Thê': 'cả hai hay giữ tâm sự trong lòng nên dễ xa cách âm thầm nếu thiếu lắng nghe',
    'Huynh Đệ': 'anh em giữ khoảng cách lịch sự, ít can dự sâu vào chuyện riêng của nhau',
  },
  'Thiên Hình': {
    'Mệnh': 'kỷ luật nghiêm khắc, nguyên tắc rõ ràng, thẳng tính và dễ va chạm nếu quá cứng',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên nghiêm khắc, hay nhắc nhở theo quy định chặt chẽ',
    'Phúc Đức': 'tâm tính hay tự phê bình khắt khe, cần học cách bao dung với sai sót nhỏ',
    'Điền Trạch': 'nội quy gia đình rõ ràng, cần cẩn trọng thủ tục giấy tờ nhà đất chặt chẽ',
    'Quan Lộc': 'hợp pháp lý, kỹ thuật, kiểm duyệt, y tế hoặc ngành đòi hỏi kỷ luật chuẩn xác',
    'Nô Bộc': 'cộng sự, bạn bè dễ nảy sinh cọ xát nguyên tắc nếu thiếu giao ước rõ từ đầu',
    'Thiên Di': 'ra ngoài giữ kỷ cương, cần lưu tâm quy định, luật lệ và giao thông cẩn thận',
    'Tài Bạch': 'kiếm tiền theo kỷ luật chặt, tránh mập mờ hợp đồng kẻo vướng tranh chấp',
    'Tử Tức': 'dạy con nghiêm khắc theo phép tắc, cần cân bằng bằng sự lắng nghe mềm mỏng',
    'Phu Thê': 'vợ chồng dễ căng thẳng vì lời nói cứng hoặc chấp nhặt nguyên tắc vụn vặt',
    'Huynh Đệ': 'anh em dễ tranh luận đúng sai, giữ hòa khí bằng việc tôn trọng khác biệt',
  },
  'Thiên Riêu': {
    'Mệnh': 'nhạy cảm xúc, giàu sức hút và trí tưởng tượng, dễ bị cuốn theo sở thích riêng',
    'Phụ Mẫu': 'bậc trên giàu cảm tính hoặc có nét nghệ sĩ, cách trao đổi thiên về tâm trạng',
    'Phúc Đức': 'tâm tư nhạy cảm, giàu mộng mơ, cần giữ nhịp sinh hoạt điều độ tránh suy diễn',
    'Điền Trạch': 'nhà cửa hay bày trí theo cảm hứng, dễ thay đổi góc riêng theo tâm trạng',
    'Quan Lộc': 'hợp sáng tạo nghệ thuật, truyền thông, tâm lý hoặc thẩm mỹ, cần giữ kỷ luật giờ giấc',
    'Nô Bộc': 'giao tiếp dễ tạo sự thân mật nhanh nhưng cần tỉnh táo chọn lọc bạn tin cậy',
    'Thiên Di': 'ra ngoài dễ gây chú ý về cảm xúc và thần thái, nên giữ ranh giới tỉnh táo',
    'Tài Bạch': 'dễ chi tiêu theo cảm hứng sở thích cá nhân, nên đặt hạn mức tự động',
    'Tử Tức': 'con cái giàu cảm xúc và trực giác, hợp môi trường khuyến khích sáng tạo lành mạnh',
    'Phu Thê': 'tình cảm nhiều say mê và nhạy cảm, cần minh bạch cảm xúc để tránh hiểu lầm ghen tuông',
    'Huynh Đệ': 'anh em, bạn bè dễ nhạy cảm chuyện tình cảm, nên trao đổi thẳng và tôn trọng nhau',
  },
  'Hoa Cái': {
    'Mệnh': 'khí chất nổi bật, có gu thẩm mỹ riêng, trọng tự tôn và thích sự khác biệt tinh tế',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên có phong thái riêng, chú trọng hình thức và nề nếp',
    'Phúc Đức': 'tâm hồn ưa tìm hiểu văn hóa, triết lý hoặc nghệ thuật sâu sắc',
    'Điền Trạch': 'nhà cửa được chăm chút có gu riêng, ưa vật dụng đẹp và mang dấu ấn cá nhân',
    'Quan Lộc': 'làm tốt lĩnh vực sáng tạo, thiết kế, thương hiệu cao cấp hoặc chuyên môn độc đáo',
    'Nô Bộc': 'chọn bạn đồng điệu về gu và tầm nhìn, không thích hòa lẫn vào số đông ồn ào',
    'Thiên Di': 'ra ngoài tạo dấu ấn khí chất riêng, cần giữ sự khiêm nhường để dễ kết nối rộng',
    'Tài Bạch': 'kiếm tiền từ chất lượng, thẩm mỹ và giá trị thương hiệu thay vì chạy số lượng',
    'Tử Tức': 'con cái có cá tính nghệ sĩ hoặc gu riêng rõ rệt từ nhỏ',
    'Phu Thê': 'người thương có khí chất và tự tôn cao, cần tránh thái độ kiêu hãnh giữ kẽ với nhau',
    'Huynh Đệ': 'anh em mỗi người có cá tính nổi bật, tôn trọng không gian thể hiện riêng',
  },
  'Phá Toái': {
    'Mệnh': 'hay gặp trục trặc vụn vặt làm đứt mạch tập trung nếu không gom việc theo ưu tiên',
    'Phụ Mẫu': 'dễ vướng bất đồng nhỏ lặt vặt với bậc trên về thói quen sinh hoạt hằng ngày',
    'Phúc Đức': 'tâm trí dễ bận tâm chuyện nhỏ nhặt, cần học cách buông bỏ điều vụn vặt',
    'Điền Trạch': 'trong nhà hay có đồ đạc nhỏ cần sửa sang hoặc tiếng ồn vụn làm phân tâm',
    'Quan Lộc': 'dễ bị ngắt quãng tiến độ bởi phát sinh nhỏ, cần danh sách kiểm tra rõ ràng',
    'Nô Bộc': 'quan hệ cộng sự hay trục trặc ở khâu phối hợp chi tiết nếu thiếu người chốt',
    'Thiên Di': 'ra ngoài dễ gặp lỡ nhịp nhỏ về lịch trình, nên dự phòng thời gian di chuyển',
    'Tài Bạch': 'hay phát sinh khoản chi lặt vặt hoặc thất thoát nhỏ do thiếu rà soát định kỳ',
    'Tử Tức': 'nuôi dạy con dễ vướng những chuyện vụn vặt lặp lại, cần kiên nhẫn đặt nếp',
    'Phu Thê': 'vợ chồng dễ càm ràm chuyện sinh hoạt nhỏ nhặt nếu không thống nhất cách chia việc',
    'Huynh Đệ': 'anh em dễ xích mích vì lời nói vụn hoặc hiểu lầm nhỏ không đáng có',
  },
  'Tang Môn': {
    'Mệnh': 'hay lo xa, tâm tư dễ trầm lắng và mang nhiều suy nghĩ trách nhiệm trong lòng',
    'Phụ Mẫu': 'hay lo lắng cho sức khỏe và cuộc sống của cha mẹ, dễ nặng tâm sự gia đình',
    'Phúc Đức': 'nội tâm hay bận lòng chuyện cũ hoặc lo xa quá mức, cần chủ động giải tỏa tinh thần',
    'Điền Trạch': 'bầu không khí trong nhà đôi lúc trầm lắng, cần giữ nhà sáng thoáng và ấm áp',
    'Quan Lộc': 'làm việc cẩn trọng trước rủi ro nhưng dễ căng thẳng tâm lý khi ôm trách nhiệm lâu',
    'Nô Bộc': 'ít chia sẻ nỗi lo với bạn bè, dễ thu mình khi công việc tập thể nhiều áp lực',
    'Thiên Di': 'ra ngoài hay giữ tâm thế dè chừng, cần cân bằng tinh thần khi đi xa dài ngày',
    'Tài Bạch': 'luôn lo dự phòng tài chính, đôi khi dè dặt quá khiến bỏ lỡ nhịp thuận lợi',
    'Tử Tức': 'hay lo lắng nhiều cho bước đường của con cái, nên tin tưởng để con tự trải nghiệm',
    'Phu Thê': 'vợ chồng dễ mang tâm trạng nặng nề hoặc giữ nỗi lo riêng thay vì sẻ chia thẳng',
    'Huynh Đệ': 'anh em hay bận tâm cho hoàn cảnh của nhau nhưng ít nói ra lời nhẹ nhàng',
  },
  'Bạch Hổ': {
    'Mệnh': 'quyết liệt, chịu áp lực tốt, thẳng thắn nhưng dễ tạo không khí căng nếu vội vã',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên cương nghị, đặt kỷ luật cao và hay tạo áp lực trưởng thành',
    'Phúc Đức': 'tâm thế kiên cường vượt khó, cần chú ý hạ nhịp căng thẳng để giữ lòng bình an',
    'Điền Trạch': 'cần lưu tâm thủ tục giấy tờ nhà cửa và giữ bầu không khí gia đạo dịu nhẹ',
    'Quan Lộc': 'làm việc quyết liệt khi có mục tiêu rõ, hợp mảng pháp chế, điều hành hoặc kỹ thuật nặng',
    'Nô Bộc': 'dễ gặp cộng sự cứng rắn hoặc cạnh tranh trực diện trong môi trường làm việc',
    'Thiên Di': 'ra ngoài đối mặt áp lực trực diện, giữ bình tĩnh khi xử lý giấy tờ và đi lại',
    'Tài Bạch': 'dễ gặp áp lực dòng tiền hoặc khoản chi lớn đột xuất, cần kỷ luật dự phòng',
    'Tử Tức': 'con cái mạnh mẽ, bướng bỉnh, hợp rèn nếp tự giác hơn là đối đầu căng thẳng',
    'Phu Thê': 'vợ chồng dễ có lúc căng thẳng trực diện khi cả hai cùng cứng ý, cần mềm một nhịp',
    'Huynh Đệ': 'anh em tính khí thẳng mạnh, dễ va chạm ý kiến nhưng vẫn bảo vệ nhau khi cần',
  },
  'Thiên Khốc': {
    'Mệnh': 'giàu cảm xúc, hay suy nghĩ sâu và dễ xúc động trước chuyện mất mát hay áp lực',
    'Phụ Mẫu': 'hay bận tâm về chuyện gia đình hoặc dễ chạnh lòng khi trao đổi chưa hiểu ý nhau',
    'Phúc Đức': 'tâm tư nhạy cảm, dễ nặng lòng chuyện cũ nên cần giữ thói quen chia sẻ giải tỏa',
    'Điền Trạch': 'trong nhà đôi lúc thiếu tiếng cười rộn ràng, nên mở thêm ánh sáng và sinh hoạt chung',
    'Quan Lộc': 'thận trọng với rủi ro công việc, tránh tự ôm áp lực một mình kéo dài',
    'Nô Bộc': 'hay nhạy cảm với thái độ bạn bè, đồng nghiệp, dễ buồn lòng vì lời vô tình',
    'Thiên Di': 'ra ngoài dễ chạnh lòng khi xa nhà, cần giữ kết nối đều với người thân tin cậy',
    'Tài Bạch': 'hay lo lắng chuyện thiếu hụt tương lai, nên lập kế hoạch tài chính rõ số liệu',
    'Tử Tức': 'dễ lo âu nhiều về con cái, cần giữ tâm thế bình tĩnh động viên thay vì than phiền',
    'Phu Thê': 'tình cảm dễ chạnh lòng vì những chuyện nhỏ chưa nói hết, cần đối thoại nhẹ nhàng',
    'Huynh Đệ': 'anh em dễ giữ tâm sự riêng, cần hỏi han chân thành để tránh hiểu nhầm xa cách',
  },
  'Thiên Hư': {
    'Mệnh': 'hay suy tưởng xa, dễ hụt hẫng nếu kỳ vọng quá cao so với thực tế hiện tại',
    'Phụ Mẫu': 'dễ có khoảng cách kỳ vọng giữa mình và cha mẹ hoặc cấp trên',
    'Phúc Đức': 'tâm trí hay nghĩ mông lung, cần bám vào thói quen thực tế để giữ vững tinh thần',
    'Điền Trạch': 'nhà cửa hoặc kế hoạch sửa sang dễ phát sinh thiếu sót nếu không kiểm tra kỹ',
    'Quan Lộc': 'cần bám sát số liệu và mốc nghiệm thu thực tế để tránh kế hoạch thiếu nền tảng',
    'Nô Bộc': 'cẩn trọng với lời hứa hẹn suông trong hợp tác, nên xác nhận bằng hành động cụ thể',
    'Thiên Di': 'ra ngoài dễ gặp chuyện bề ngoài hào nhoáng nhưng bên trong chưa chắc như kỳ vọng',
    'Tài Bạch': 'dễ hụt hẫng về doanh thu nếu tính thiếu chi phí ẩn, cần kiểm kê dòng tiền thật',
    'Tử Tức': 'đừng đặt kỳ vọng quá xa rời thực tế lên con, nên đồng hành từng bước vừa sức',
    'Phu Thê': 'tránh kỳ vọng lý tưởng hóa rồi hụt hẫng, hãy trao đổi rõ nhu cầu thực tế của hai bên',
    'Huynh Đệ': 'anh em dễ hứa hẹn lớn nhưng khó giữ trọn nếu không rõ ràng điều kiện thực hiện',
  },
  'Đại Hao': {
    'Mệnh': 'phóng khoáng, thích nghĩ lớn và tiêu rộng, dễ thay đổi nhanh nguồn lực cá nhân',
    'Phụ Mẫu': 'chi tiêu nhiều cho gia đình hoặc bậc trên, khó giữ của cố định nếu thiếu kế hoạch',
    'Phúc Đức': 'tâm tính rộng rãi, thích đổi mới trải nghiệm nhưng cần tránh hao tổn tinh lực quá đà',
    'Điền Trạch': 'dễ có khoản chi lớn cho nhà cửa, sửa sang hoặc luân chuyển tài sản cố định',
    'Quan Lộc': 'dám đầu tư đổi mới quy mô lớn, hợp kinh doanh luân chuyển nhanh nhưng phải kiểm vốn',
    'Nô Bộc': 'giao lưu phóng khoáng, dễ tốn kém cho các mối quan hệ xã hội nếu không đặt ngưỡng',
    'Thiên Di': 'ra ngoài hay phát sinh chi phí lớn cho đi lại, mở rộng quan hệ hoặc trải nghiệm',
    'Tài Bạch': 'dòng tiền vào ra rất mạnh, cần chia tách quỹ dự phòng riêng để tránh cạn vốn đột ngột',
    'Tử Tức': 'đầu tư tốn kém nhiều cho việc học hành, nuôi dưỡng và trang bị cho con cái',
    'Phu Thê': 'hai vợ chồng cần thống nhất ngân sách lớn chung để tránh chi tiêu phóng tay gây áp lực',
    'Huynh Đệ': 'dễ có sự san sẻ tiền bạc lớn giữa anh em hoặc cùng nhau chi cho việc chung',
  },
  'Tiểu Hao': {
    'Mệnh': 'hay tiêu pha cho niềm vui nhỏ, thích đổi mới đồ dùng và giữ nhịp sinh hoạt linh hoạt',
    'Phụ Mẫu': 'hay mua sắm quà cáp, chăm lo những khoản nhỏ đều đặn cho gia đình và bậc trên',
    'Phúc Đức': 'chi tiêu nhỏ để giải tỏa tâm trạng, tránh mua sắm tùy hứng khi căng thẳng',
    'Điền Trạch': 'hay sắm sửa vật dụng mới trong nhà, nên lọc bỏ đồ thừa để giữ không gian gọn',
    'Quan Lộc': 'cần theo dõi chi phí vận hành định kỳ để tránh rò rỉ ngân sách từ khoản nhỏ',
    'Nô Bộc': 'hay chi cho ăn uống, gặp gỡ bạn bè, nên cân đối vừa sức tài chính cá nhân',
    'Thiên Di': 'đi ra ngoài dễ phát sinh chi phí lặt vặt, nên chuẩn bị ngân sách gọn cho mỗi chuyến',
    'Tài Bạch': 'tiền hay rò rỉ qua nhiều khoản chi nhỏ hàng ngày, cần ghi chép kiểm soát đều',
    'Tử Tức': 'chi nhiều khoản nhỏ cho sở thích và đồ dùng của con, cần dạy con tiết kiệm sớm',
    'Phu Thê': 'vợ chồng dễ chi nhỏ cho sinh hoạt và sở thích, nên có quỹ chung minh bạch',
    'Huynh Đệ': 'hay rủ nhau ăn uống, mua sắm nhỏ, giữ chừng mực để khỏi hao hụt cuối tháng',
  },
  'Ân Quang': {
    'Mệnh': 'trọng ân nghĩa, sống có trước sau và hay nhận được sự nâng đỡ, ghi nhận bất ngờ',
    'Phụ Mẫu': 'nhận nhiều ân tình từ cha mẹ, thầy cô hoặc cấp trên tin tưởng cất nhắc',
    'Phúc Đức': 'tâm thiện lành, giữ lòng biết ơn nên gặp khó thường có duyên lành nâng đỡ',
    'Điền Trạch': 'nhà cửa có nếp ấm áp, được gia tộc hoặc người thân hỗ trợ chỗ ở thuận lợi',
    'Quan Lộc': 'gắn bó bền lâu với nơi làm việc, dễ được cấp trên ghi nhận và khen thưởng công sức',
    'Nô Bộc': 'có bạn bè, đồng nghiệp trọng tình nghĩa, giúp đỡ nhau lúc khó không tính toán',
    'Thiên Di': 'ra ngoài giữ uy tín và lòng tốt nên hay gặp người quý mến, ưu ái đúng lúc',
    'Tài Bạch': 'tài chính dễ nhận phần thưởng, lộc ân nghĩa hoặc cơ hội từ sự tin cậy lâu dài',
    'Tử Tức': 'con cái hiếu thảo, trọng tình nghĩa và biết ơn công sức dưỡng dục của gia đình',
    'Phu Thê': 'vợ chồng sống có tình có nghĩa, biết trân trọng sự hy sinh thầm lặng của nhau',
    'Huynh Đệ': 'anh em gắn bó tình nghĩa, nhớ ơn và sẵn sàng đỡ đần nhau khi gặp chuyện',
  },
  'Thiên Quý': {
    'Mệnh': 'hiền hậu, giữ lòng thanh sạch nên hay gặp may mắn và quý nhân chiếu cố đúng lúc',
    'Phụ Mẫu': 'cha mẹ nhân hậu, bậc trên dễ cảm mến và chỉ dẫn tận tình trên đường đời',
    'Phúc Đức': 'có phúc khí che chở tự nhiên, tâm bình an và dễ gặp cơ hội lành vào phút chót',
    'Điền Trạch': 'nhà cửa an lành, dễ giữ được không gian sống thanh tịnh và thuận hòa',
    'Quan Lộc': 'có người chỉ dẫn tận tình về chuyên môn, dễ mở ra cơ hội tốt một cách êm đẹp',
    'Nô Bộc': 'gặp bạn bè, đồng nghiệp hiền lành đáng tin, sẵn lòng chia sẻ kinh nghiệm quý',
    'Thiên Di': 'ra ngoài hay gặp người tốt giúp chỉ đường hoặc mở cho cơ hội bất ngờ',
    'Tài Bạch': 'tiền bạc kiếm theo đường ngay thẳng, gặp lúc thiếu hụt thường có lối xoay kịp',
    'Tử Tức': 'con cái ngoan hiền, có lòng nhân hậu và dễ gặp thầy giỏi bạn tốt',
    'Phu Thê': 'nhân duyên lành, người bạn đời hiền hòa, cư xử tử tế và biết nâng niu gia đạo',
    'Huynh Đệ': 'anh em sống chân thành, quý trọng nhau và giữ được hòa khí lâu bền',
  },
  'Tam Thai': {
    'Mệnh': 'đàng hoàng, điềm đạm, thích làm việc có thứ tự từng bước và giữ vị thế rõ ràng',
    'Phụ Mẫu': 'gia đình có nề nếp đàng hoàng, cha mẹ hoặc cấp trên trọng sự chỉn chu',
    'Phúc Đức': 'tâm thế vững vàng, bình tĩnh xây nền từng bước thay vì vội vàng đốt giai đoạn',
    'Điền Trạch': 'nhà cửa khang trang, ngay ngắn, từng bước ổn định và nâng cấp nơi ăn chốn ở',
    'Quan Lộc': 'từng bước xây uy tín chuyên môn vững vàng, thăng tiến theo trình tự chắc chắn',
    'Nô Bộc': 'quan hệ cộng sự lịch sự, có tôn ti trật tự và giữ sự tôn trọng lẫn nhau',
    'Thiên Di': 'ra ngoài giữ phong thái đàng hoàng, dễ tạo lòng tin bền vững với đối tác',
    'Tài Bạch': 'tích lũy tài chính theo nhịp tăng dần chắc chắn, ưu tiên nền tảng lâu dài',
    'Tử Tức': 'con cái có tư chất đàng hoàng, tiến bộ đều đặn theo lộ trình học tập rõ ràng',
    'Phu Thê': 'vợ chồng tôn trọng lẫn nhau, xây dựng gia đình theo từng bước ổn định đàng hoàng',
    'Huynh Đệ': 'anh em biết thứ bậc trước sau, giữ nề nếp và hỗ trợ nhau ổn định',
  },
  'Bát Tọa': {
    'Mệnh': 'ung dung, chuộng sự ổn định, giữ được nhịp sống cân bằng và ít xao động',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên điềm tĩnh, tạo chỗ dựa ổn định và ít thay đổi thất thường',
    'Phúc Đức': 'tâm thế thư thái, biết an định nội tâm và giữ chất lượng sống đều đặn',
    'Điền Trạch': 'chỗ ở ổn định lâu dài, thích không gian thoải mái, yên vị và ít phải di dời',
    'Quan Lộc': 'duy trì chất lượng công việc đều đặn, vững vị trí và ít bị cuốn vào xáo trộn ngắn hạn',
    'Nô Bộc': 'bạn bè, đồng nghiệp điềm đạm, hợp tác bền bỉ và giữ sự ổn định lâu dài',
    'Thiên Di': 'ra ngoài giữ nhịp từ tốn, đi lại an toàn và chuộng môi trường ổn định',
    'Tài Bạch': 'nguồn thu ổn định theo nền tảng sẵn có, giữ nhịp chi tiêu cân bằng đều đặn',
    'Tử Tức': 'con cái điềm đạm, nếp sinh hoạt ổn định và ít gây lo lắng bất ngờ',
    'Phu Thê': 'đời sống vợ chồng chuộng sự êm ả, ổn định, ít xáo trộn và biết tận hưởng bình yên',
    'Huynh Đệ': 'anh em giữ mối quan hệ ổn định, ít biến động va chạm trong đời sống chung',
  },
  'Thiên Đức': {
    'Mệnh': 'sống ngay thẳng, nhân hậu, có phúc khí che chở nên việc khó dễ hóa nhẹ nhàng',
    'Phụ Mẫu': 'cha mẹ hiền lương, giữ đức độ làm gương và che chở tinh thần cho con cái',
    'Phúc Đức': 'phúc ấm gia tộc dày dặn, tâm hướng thiện giúp hóa giải nhiều trắc trở ngầm',
    'Điền Trạch': 'nhà cửa bình an, hòa khí tốt, ít gặp sự cố lớn về nơi ăn chốn ở',
    'Quan Lộc': 'giữ chữ tín và đạo đức nghề nghiệp nên việc xử lý minh bạch, bền vững lâu dài',
    'Nô Bộc': 'gặp bạn bè, đồng nghiệp ngay thẳng, có chuyện khúc mắc dễ hóa giải êm thấm',
    'Thiên Di': 'ra ngoài hành xử quang minh nên gặp dữ hóa lành, được người tốt nể trọng',
    'Tài Bạch': 'kiếm tiền đường chính, biết chia sẻ đúng chỗ nên dòng tiền giữ được phúc bền',
    'Tử Tức': 'con cái hiền lành, sống có đạo đức và giữ nếp gia phong tốt đẹp',
    'Phu Thê': 'vợ chồng lấy sự chân thành và đức độ làm gốc nên dễ hóa giải bất đồng',
    'Huynh Đệ': 'anh em biết nhường nhịn giữ đạo, ít tranh giành hơn thiệt với nhau',
  },
  'Nguyệt Đức': {
    'Mệnh': 'hiền hòa, bao dung, biết lắng nghe và hay gặp người thiện chí giúp hóa giải việc khó',
    'Phụ Mẫu': 'nhận sự dịu dàng, cảm thông từ gia đình hoặc bậc trên sẵn lòng nâng đỡ',
    'Phúc Đức': 'tâm thế mềm mại, bao dung, giữ được bình yên trong lòng giữa nhiều áp lực',
    'Điền Trạch': 'không khí trong nhà êm ấm, nhường nhịn, ít xảy ra xung đột gay gắt',
    'Quan Lộc': 'giỏi hòa giải mâu thuẫn tập thể, tạo môi trường hợp tác êm ấm và bền lâu',
    'Nô Bộc': 'bạn bè, cộng sự hiền hòa, biết thông cảm và giúp nhau giữ hòa khí chung',
    'Thiên Di': 'ra ngoài ứng xử nhẹ nhàng nên dễ được cảm thông, thuận lợi giao tiếp',
    'Tài Bạch': 'tài chính ổn định nhờ uy tín mềm mỏng, hợp tác êm đẹp ít tranh chấp hay vướng mắc giấy tờ',
    'Tử Tức': 'con cái hiền hòa, dễ bảo, biết quan tâm tới cảm xúc của người nhà',
    'Phu Thê': 'vợ chồng biết nhường nhịn và xoa dịu cho nhau, giảm đáng kể va chạm nóng nảy',
    'Huynh Đệ': 'anh em hòa thuận, dễ cảm thông và giữ tình cảm ấm áp lâu dài',
  },
  'Kình Dương': {
    'Mệnh': 'nóng vội, hành động dứt khoát, ưa va chạm trực diện nhưng dễ căng khi tranh luận',
    'Phụ Mẫu': 'dễ bất đồng trực diện với cha mẹ hoặc cấp trên nếu cùng muốn quyết ngay',
    'Phúc Đức': 'tâm thế gấp gáp, khó ngồi yên, cần rèn nhịp hít thở chậm để giảm bốc đồng',
    'Điền Trạch': 'hay sửa chữa va chạm trong nhà hoặc dễ căng thẳng khi bàn chuyện tài sản chung',
    'Quan Lộc': 'bứt tốc ngắn hạn rất mạnh, hợp việc cần quyết đoán, cần hạ nhiệt khi phản biện',
    'Nô Bộc': 'dễ cọ xát thẳng mặt với đồng nghiệp, nên phân rõ trách nhiệm tránh tranh hơn thua',
    'Thiên Di': 'ra ngoài phản ứng nhanh mạnh, cần giữ bình tĩnh khi đi lại và tranh luận',
    'Tài Bạch': 'kiếm tiền quyết liệt theo nhịp nhanh, tránh xuống tiền nóng vội khi chưa kiểm rủi ro',
    'Tử Tức': 'con cái bướng và nhanh nhảu, cần hướng dẫn bình tĩnh thay vì quát mắng đối đầu',
    'Phu Thê': 'vợ chồng dễ biến bất đồng thành tranh hơn thua khi cả hai đều muốn chốt ý ngay',
    'Huynh Đệ': 'anh em dễ nói thẳng gây mất lòng, cần giữ khoảng dịu trước khi bàn việc tiền chung',
  },
  'Đà La': {
    'Mệnh': 'làm kỹ nhưng hay chần chừ, dễ vướng việc cũ kéo dài và giữ suy nghĩ âm ỉ',
    'Phụ Mẫu': 'chuyện gia đình hoặc trao đổi với cấp trên hay dây dưa chậm dứt điểm',
    'Phúc Đức': 'dễ suy nghĩ luẩn quẩn chuyện cũ chưa gỡ xong, cần tập buông dần đúng hạn',
    'Điền Trạch': 'giấy tờ hoặc việc sửa sang nhà cửa hay bị trì hoãn kéo dài nhiều đợt',
    'Quan Lộc': 'nghiên cứu sâu một điểm rất kỹ, cần đặt mốc thời gian rõ để tránh lề mề tiến độ',
    'Nô Bộc': 'hợp tác dễ gặp sự chậm trễ hoặc hiểu lầm ngầm kéo dài không nói thẳng',
    'Thiên Di': 'ra ngoài dễ gặp trở ngại nhỏ làm chậm lịch trình, nên chuẩn bị phương án B',
    'Tài Bạch': 'dòng tiền hoặc công nợ hay xoay chậm, cần chốt hạn thanh toán minh bạch',
    'Tử Tức': 'việc định hướng cho con tiến triển chậm chắc, tránh sốt ruột thúc ép quá mức',
    'Phu Thê': 'vợ chồng dễ để một chuyện chưa giải quyết kéo dài âm ỉ qua nhiều lần tranh luận',
    'Huynh Đệ': 'anh em hay còn vướng bận chuyện cũ chưa tháo gỡ hết với nhau',
  },
  'Hỏa Tinh': {
    'Mệnh': 'bộc phát nhanh, nhiệt huyết cao nhưng dễ sốt ruột và nóng tính khi phải chờ đợi',
    'Phụ Mẫu': 'không khí trao đổi với cha mẹ, bậc trên dễ bùng nhanh rồi nguôi nhanh',
    'Phúc Đức': 'tâm tính dễ nôn nóng, cần hoạt động thể chất điều độ để giải phóng năng lượng thừa',
    'Điền Trạch': 'trong nhà hay thay đổi gấp, cần lưu ý an toàn điện lửa và giữ bình tĩnh sinh hoạt',
    'Quan Lộc': 'khởi động công việc cực nhanh và bùng nổ, cần giữ đều sức để không đuối về sau',
    'Nô Bộc': 'giao tiếp nhóm sôi nổi nhưng dễ bốc đồng lời nói khi tiến độ bị chậm',
    'Thiên Di': 'ra ngoài hành động nhanh, dễ gặp tình huống bất ngờ đòi hỏi phản xạ bình tĩnh',
    'Tài Bạch': 'kiếm và tiêu tiền theo hứng nhanh mạnh, tránh đầu tư nóng theo hiệu ứng đám đông',
    'Tử Tức': 'con cái hiếu động, phản ứng nhanh, cần dạy tính kiên nhẫn hoàn thành việc đến cuối',
    'Phu Thê': 'vợ chồng dễ phản ứng nóng ngay khi kế hoạch chung thay đổi bất ngờ',
    'Huynh Đệ': 'anh em tính nóng nhưng mau quên, tránh tranh cãi lúc đang bực tức',
  },
  'Linh Tinh': {
    'Mệnh': 'bền bỉ kín đáo nhưng hay giữ bực bội âm ỉ trong lòng và nhớ lâu chi tiết khó chịu',
    'Phụ Mẫu': 'dễ giữ ấm ức âm thầm trong cách cư xử với gia đình hoặc cấp trên',
    'Phúc Đức': 'tâm tư hay nung nấu suy nghĩ thầm kín, cần có kênh tâm sự tin cậy để giải tỏa',
    'Điền Trạch': 'hay để ý những điều chưa vừa ý trong nhà kéo dài âm ỉ',
    'Quan Lộc': 'bền bỉ theo đuổi mục tiêu kín đáo, hợp việc đòi hỏi sức chịu đựng và tập trung dài',
    'Nô Bộc': 'khó quên chuyện va chạm cũ với cộng sự, nên nói rõ sớm để không tích tụ',
    'Thiên Di': 'ra ngoài bề ngoài điềm tĩnh nhưng bên trong dễ căng thẳng ngầm trước áp lực',
    'Tài Bạch': 'tính toán tài chính âm thầm chắc tay, tránh quyết định cực đoan lúc đang bức xúc',
    'Tử Tức': 'con cái sâu sắc nhưng hay giữ ấm ức riêng, cần cha mẹ khéo lắng nghe',
    'Phu Thê': 'vợ chồng dễ giữ bực bội âm ỉ trong lòng rồi nhắc lại chuyện cũ khi có va chạm',
    'Huynh Đệ': 'anh em ít nói thẳng lúc giận nhưng dễ để bụng lâu nếu không tháo nút sớm',
  },
  'Địa Không': {
    'Mệnh': 'tư duy táo bạo khác số đông, dễ đổi hướng bất ngờ và khó đoán theo lối mòn',
    'Phụ Mẫu': 'kỳ vọng hoặc nếp sống ít giống truyền thống gia đình, sớm tự mở lối riêng',
    'Phúc Đức': 'tâm trí giàu ý tưởng đột phá nhưng hay thấy trống trải nếu chạy theo hư danh',
    'Điền Trạch': 'không gian sống hoặc tài sản đất đai hay biến động theo bước ngoặt lớn',
    'Quan Lộc': 'sáng tạo đột phá khác thường, luôn cần phương án dự phòng tránh rủi ro bất ngờ',
    'Nô Bộc': 'bạn bè đến đi nhanh theo từng chặng, cần chọn lọc đối tác có nền tảng thực',
    'Thiên Di': 'ra ngoài hay gặp tình huống xoay chuyển bất ngờ ngoài kế hoạch ban đầu',
    'Tài Bạch': 'dòng tiền lên xuống thất thường nếu đầu cơ liều, ưu tiên giữ vốn gốc an toàn',
    'Tử Tức': 'con cái có tư duy khác biệt số đông, cần đồng hành định hướng thực tế',
    'Phu Thê': 'vợ chồng dễ hụt hẫng khi kỳ vọng thực tế của hai người khác xa nhau',
    'Huynh Đệ': 'anh em ít có chung hướng đi ổn định, mỗi người tự xoay xở con đường riêng',
  },
  'Địa Kiếp': {
    'Mệnh': 'thích trải nghiệm mạnh, phản ứng nhanh trước biến cố nhưng dễ gặp xoay chuyển đột ngột',
    'Phụ Mẫu': 'hoàn cảnh gia đình hoặc quan hệ bậc trên dễ trải qua thay đổi bất ngờ',
    'Phúc Đức': 'ý chí vượt biến cố tốt, cần tránh quyết định liều lĩnh lúc cảm xúc đang dâng cao',
    'Điền Trạch': 'cần dự phòng tài chính cho chi phí sửa chữa hoặc biến động chỗ ở ngoài dự tính',
    'Quan Lộc': 'linh hoạt ứng biến khủng hoảng tốt, tránh dồn toàn bộ nguồn lực vào một cửa',
    'Nô Bộc': 'cẩn trọng khi đứng tên bảo lãnh hoặc hùn hạp chung để tránh rủi ro dây chuyền',
    'Thiên Di': 'ra ngoài dễ gặp sự cố đột xuất về lịch trình, luôn kiểm tra kỹ an toàn trước khi đi',
    'Tài Bạch': 'dễ phát sinh khoản chi hoặc biến động tài chính đột ngột, buộc phải có quỹ dự phòng',
    'Tử Tức': 'việc nuôi dạy con có giai đoạn thử thách bất ngờ, cần giữ bình tĩnh đồng hành',
    'Phu Thê': 'dễ mất bình tĩnh khi biến cố bất ngờ làm đảo lộn kế hoạch chung của hai người',
    'Huynh Đệ': 'ít dựa được vào nguồn lực ngang hàng lúc gấp, tự lập vẫn là điểm tựa chính',
  },
  'Thiên Không': {
    'Mệnh': 'tư duy thoáng, khác lối mòn, dễ buông bỏ cái cũ để chuyển sang hướng hoàn toàn mới',
    'Phụ Mẫu': 'ít bị trói buộc bởi khuôn mẫu gia đình cũ, thích tự trải nghiệm để hiểu đời',
    'Phúc Đức': 'tâm thế biết buông nhẹ khi chuyện không thành, tránh cố chấp giữ điều đã qua',
    'Điền Trạch': 'không đặt nặng giữ đồ cũ, dễ chuyển đổi chỗ ở hoặc tối giản không gian sống',
    'Quan Lộc': 'giỏi nghĩ ý tưởng mới mẻ, cần kiểm chứng tính khả thi thực tế trước khi bỏ vốn lớn',
    'Nô Bộc': 'bạn bè có nhiều người tư duy tự do, hợp trao đổi ý tưởng hơn ràng buộc cứng',
    'Thiên Di': 'ra ngoài dễ đổi hướng hành trình bất ngờ, thích khám phá vùng mới chưa có sẵn lối',
    'Tài Bạch': 'tiền bạc đến đi nhanh theo dự án mới, không nên tin lời hứa lợi nhuận phi thực tế',
    'Tử Tức': 'con cái độc lập tư duy, không thích bị ép theo con đường định sẵn của cha mẹ',
    'Phu Thê': 'nhân duyên cần sự bao dung và tôn trọng tự do vừa đủ để tránh cảm giác trống trải',
    'Huynh Đệ': 'anh em mỗi người một suy nghĩ độc lập, ít ràng buộc lợi ích vật chất chung',
  },
  'Thiên Quan': {
    'Mệnh': 'có tinh thần trách nhiệm cao, chuộng công bằng, phúc hậu và giữ chuẩn mực công vụ',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên công tâm, hướng dẫn con cái/nhân sự theo phép tắc rõ ràng',
    'Phúc Đức': 'sống ngay thẳng làm điều thiện nên hay gặp sự che chở bình an lâu dài',
    'Điền Trạch': 'nhà cửa giữ nếp ngay ngắn, hàng xóm và gia đình đối xử đúng mực tôn trọng',
    'Quan Lộc': 'giữ vai trò điều hành tin cậy, xử lý công vụ chuẩn mực và dễ có uy tín cao',
    'Nô Bộc': 'gặp cộng sự, đồng nghiệp đứng đắn, làm việc dựa trên trách nhiệm chung rõ ràng',
    'Thiên Di': 'ra ngoài được tin cậy giao việc nghiêm túc nhờ phong thái đàng hoàng ngay thẳng',
    'Tài Bạch': 'tiền bạc đến từ công sức chính đáng và vai trò quản lý đáng tin cậy',
    'Tử Tức': 'con cái có tinh thần trách nhiệm, sống ngay thẳng và biết giữ chữ tín',
    'Phu Thê': 'vợ chồng đối xử công bằng, biết chia sẻ trách nhiệm chung một cách đàng hoàng',
    'Huynh Đệ': 'anh em phân minh trách nhiệm, sẵn lòng nâng đỡ khi có việc gia đình cần lo',
  },
  'Thiên Phúc': {
    'Mệnh': 'tâm tính rộng rãi, hiền hòa, dễ gặp may mắn tự nhiên và được mọi người yêu mến',
    'Phụ Mẫu': 'gia đình hòa thuận, cha mẹ hiền hậu tạo nền tảng tinh thần ấm áp cho con',
    'Phúc Đức': 'phúc khí dồi dào, hay gặp điều may bất ngờ và giữ được lòng lạc quan nhân hậu',
    'Điền Trạch': 'tổ ấm yên vui, có duyên sống ở nơi thanh bình và dễ nhận hỗ trợ gia đạo',
    'Quan Lộc': 'lan tỏa thiện chí trong tập thể, hợp các việc phục vụ cộng đồng và chăm sóc khách hàng',
    'Nô Bộc': 'bạn bè, đồng nghiệp thân thiện, hay sẵn lòng giúp đỡ vô tư khi có việc cần',
    'Thiên Di': 'ra ngoài gặp nhiều thiện cảm, đi lại thuận lợi và dễ có người giúp đúng lúc',
    'Tài Bạch': 'tài chính có lộc may nhẹ nhàng, kiếm tiền êm thấm ít phải tranh đoạt gắt',
    'Tử Tức': 'con cái hiền lành, có phúc khí và mang lại niềm an ủi cho cha mẹ về sau',
    'Phu Thê': 'tình cảm êm ấm, biết tha thứ và mang lại cảm giác bình yên cho nhau mỗi ngày',
    'Huynh Đệ': 'anh em hòa ái, quý trọng tình thân và sẵn sàng chia sẻ lúc khó khăn',
  },
  'Quốc Ấn': {
    'Mệnh': 'trọng lời hứa, giữ uy tín cá nhân, chuộng sự chính danh và trách nhiệm rõ ràng',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên có vị thế, coi trọng danh dự và bằng chứng công nhận',
    'Phúc Đức': 'giữ lòng tự trọng cao, làm việc gì cũng muốn danh chính ngôn thuận đàng hoàng',
    'Điền Trạch': 'giấy tờ nhà cửa, chủ quyền tài sản minh bạch, ưa không gian chỉnh tề trang nghiêm',
    'Quan Lộc': 'quản lý chứng từ, ký kết hợp đồng, nắm giữ vai trò hoặc chức danh chính thức',
    'Nô Bộc': 'làm việc với đối tác chính quy, đề cao chữ tín và văn bản thỏa thuận rõ ràng',
    'Thiên Di': 'ra ngoài dễ giữ vai trò đại diện chính thức, đi lại công vụ thuận lợi',
    'Tài Bạch': 'thu nhập gắn với chức trách chính thức, hợp đồng minh bạch và uy tín nghề nghiệp',
    'Tử Tức': 'con cái đàng hoàng, có ý thức giữ danh dự và theo đuổi vị trí chính quy',
    'Phu Thê': 'hôn nhân trọng lễ nghi, cam kết rõ ràng và giữ uy tín chung với hai bên gia đình',
    'Huynh Đệ': 'anh em giữ sự tôn trọng rành mạch, làm việc chung luôn có cam kết rõ',
  },
  'Đường Phù': {
    'Mệnh': 'phong thái chững chạc, thích không gian khang trang gọn gàng và tác phong chuẩn mực',
    'Phụ Mẫu': 'nếp nhà khang trang, cha mẹ hoặc bậc trên giữ tác phong nghiêm túc lịch sự',
    'Phúc Đức': 'tâm thế điềm đạm, thích môi trường văn minh gọn đẹp giúp tinh thần thư thái',
    'Điền Trạch': 'rất chú trọng nhà cửa rộng rãi, sáng sủa, chỉnh tề và có vị thế đẹp',
    'Quan Lộc': 'giữ tác phong chuyên nghiệp, tạo sự tin cậy khi đại diện nhóm làm việc lớn',
    'Nô Bộc': 'giao lưu với bạn bè, đối tác có phong thái chững chạc và môi trường chuyên nghiệp',
    'Thiên Di': 'ra ngoài ăn mặc chỉn chu, giữ hình ảnh lịch thiệp nên dễ tạo ấn tượng tốt',
    'Tài Bạch': 'có xu hướng đầu tư cho nơi ở, phương tiện và hình ảnh đàng hoàng tương xứng',
    'Tử Tức': 'con cái giữ tác phong gọn gàng, lịch sự và biết chăm chút nề nếp sinh hoạt',
    'Phu Thê': 'người thương chững chạc, thích cùng xây dựng tổ ấm khang trang, tươm tất',
    'Huynh Đệ': 'anh em gặp gỡ giữ sự đàng hoàng, lịch thiệp và tôn trọng nếp nhà chung',
  },
  'Giải Thần': {
    'Mệnh': 'hay gặp lối thoát kịp thời, biết tự điều tiết và hóa giải vướng mắc lo âu',
    'Phụ Mẫu': 'khi có bất đồng với bậc trên thường tìm được cách tháo gỡ êm đẹp',
    'Phúc Đức': 'tâm tính biết buông đúng lúc, hay gặp duyên lành giúp giải tỏa khúc mắc tinh thần',
    'Điền Trạch': 'các vướng mắc nhỏ về nhà cửa hoặc hàng xóm thường có hướng giải quyết ổn thỏa',
    'Quan Lộc': 'giỏi tháo gỡ nút thắt quy trình, giảm xung đột và xử lý ổn thỏa sự cố phát sinh',
    'Nô Bộc': 'khi tập thể xảy ra hiểu lầm thường có tiếng nói trung gian giúp dàn xếp êm',
    'Thiên Di': 'ra ngoài gặp trở ngại bất ngờ thường có người chỉ hướng gỡ rối kịp thời',
    'Tài Bạch': 'gặp áp lực dòng tiền thường tìm được phương án xoay xở giảm thiệt hại kịp lúc',
    'Tử Tức': 'những lo lắng về việc học hành hay sinh hoạt của con dần có hướng giải quyết sáng',
    'Phu Thê': 'vợ chồng biết hạ nhiệt đúng lúc và tìm cách tháo gỡ hiểu lầm thay vì kéo dài',
    'Huynh Đệ': 'anh em có va chạm rồi cũng dễ giảng hòa, giữ lại tình cảm gia đình',
  },
  'Thanh Long': {
    'Mệnh': 'nhanh nhạy, khéo léo, dễ nắm bắt thời cơ thuận lợi và đón tin vui bất ngờ',
    'Phụ Mẫu': 'không khí gia đình, bậc trên sáng sủa, dễ nhận tin vui hoặc hỗ trợ đúng dịp',
    'Phúc Đức': 'tinh thần phấn khởi, nhạy bén trước cơ hội mới và biết tận dụng thời thế',
    'Điền Trạch': 'nhà cửa có sinh khí tốt, dễ đón tin vui chuyển nhà hoặc nâng cấp nơi ở',
    'Quan Lộc': 'nắm bắt thời cơ nghề nghiệp nhanh, thuyết phục tốt và dễ có bước tiến thuận',
    'Nô Bộc': 'giao lưu với nhiều người năng động, mang lại thông tin và cơ hội hợp tác mới',
    'Thiên Di': 'ra ngoài gặp vận may di chuyển, dễ kết nối đúng người đúng thời điểm',
    'Tài Bạch': 'nhanh nhạy đón cơ hội tăng thu, luân chuyển dòng tiền khéo léo hiệu quả',
    'Tử Tức': 'con cái thông minh nhanh nhẹn, hay mang tin vui học tập về cho gia đình',
    'Phu Thê': 'quan hệ tình cảm tươi mới, hay có dịp cùng nhau đón tin vui hoặc bước tiến chung',
    'Huynh Đệ': 'anh em nhanh nhạy thời cuộc, hay chia sẻ cơ hội làm ăn và tin tức hữu ích',
  },
  'Kiếp Sát': {
    'Mệnh': 'phản ứng nhanh mạnh, quyết đoán trong tình huống gấp nhưng cần tránh hành động bốc đồng',
    'Phụ Mẫu': 'đôi khi gặp tình huống gấp liên quan gia đình hoặc bậc trên đòi hỏi xử lý ngay',
    'Phúc Đức': 'tâm thế sẵn sàng ứng phó biến cố, tránh hấp tấp để giữ vững sự sáng suốt',
    'Điền Trạch': 'lưu tâm bảo vệ tài sản và khóa cửa cẩn thận, tránh vội vàng khi giao dịch gấp',
    'Quan Lộc': 'xử lý tình huống khẩn cấp rất quyết đoán, cần kiểm tra kỹ trước khi chốt lệnh gấp',
    'Nô Bộc': 'cẩn trọng trước những người hối thúc quyết định quá nhanh, dễ phát sinh rủi ro',
    'Thiên Di': 'ra ngoài giữ tập trung cao khi di chuyển gấp, tránh vội vàng quên đồ hoặc va quệt',
    'Tài Bạch': 'tránh giao dịch tài chính hấp tấp lúc gấp gáp, cần kiểm chứng đủ thông tin an toàn',
    'Tử Tức': 'nhắc con giữ bình tĩnh khi gặp tình huống bất ngờ, không phản ứng nóng nảy',
    'Phu Thê': 'tránh nói lời quyết liệt dứt khoát lúc nóng giận trong các cuộc tranh luận gấp',
    'Huynh Đệ': 'anh em tránh thúc ép nhau quyết định vội vàng về tiền bạc hoặc việc chung',
  },
  'Phục Binh': {
    'Mệnh': 'cẩn trọng, hay quan sát yếu tố ẩn sau bề mặt trước khi đặt niềm tin hoàn toàn',
    'Phụ Mẫu': 'cần trao đổi thẳng thắn với bậc trên để tránh suy đoán ngầm gây hiểu lầm',
    'Phúc Đức': 'hay đề phòng quá mức trong lòng, nên phân biệt rõ sự thật với lo ngại chủ quan',
    'Điền Trạch': 'rà soát kỹ điều khoản giấy tờ, ranh giới nhà đất tránh phát sinh vướng mắc ẩn',
    'Quan Lộc': 'làm việc chặt chẽ, kiểm tra kỹ đối tác và điều khoản ngầm trước khi ký kết',
    'Nô Bộc': 'cẩn trọng với tin đồn hoặc cạnh tranh ngầm trong tập thể, giữ chứng cứ công việc rõ',
    'Thiên Di': 'ra ngoài giữ ý tứ, không chia sẻ hết kế hoạch riêng với người mới quen biết',
    'Tài Bạch': 'kiểm tra kỹ các khoản phí ẩn và điều khoản ràng buộc trước khi giải ngân hoặc cho vay',
    'Tử Tức': 'quan tâm nhẹ nhàng đời sống bạn bè của con để kịp hiểu điều con ít nói ra',
    'Phu Thê': 'vợ chồng tránh giữ nghi ngờ ngầm trong lòng, cần hỏi thẳng nhẹ nhàng để khỏi hiểu sai',
    'Huynh Đệ': 'anh em hoặc bạn ngang hàng cần minh bạch chuyện chung tránh âm thầm so đo',
  },

  // 14 Phụ tinh bổ sung (đủ 105/105 sao)
  'Thiên Tài': {
    'Mệnh': 'nhạy bén, xoay xở khéo léo, dễ bật ra sáng kiến hay khi gặp bài toán mới',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên đánh giá cao năng lực thực chiến và tinh thần tự lập',
    'Phúc Đức': 'tâm thế cởi mở, tin vào nỗ lực tự thân để bồi đắp nền tảng tinh thần',
    'Điền Trạch': 'khéo thu xếp không gian sống tiện nghi, hay tự tay cải thiện góc nhà',
    'Quan Lộc': 'giải quyết vấn đề sáng tạo, nổi bật ở việc cần ứng biến nhanh và kỹ năng sắc',
    'Nô Bộc': 'bạn bè, đồng nghiệp có nhiều người tháo vát, thích trao đổi cách làm mới mẻ',
    'Thiên Di': 'ra ngoài thích nghi nhanh, biết nắm bắt cơ hội nhờ tài ứng xử linh hoạt',
    'Tài Bạch': 'kiếm tiền bằng kỹ năng chuyên môn và khả năng xoay chuyển linh hoạt theo thị trường',
    'Tử Tức': 'con cái lanh lợi, sớm bộc lộ năng khiếu riêng và thích tự mày mò khám phá',
    'Phu Thê': 'người thương thông minh, lanh lợi, đồng hành ăn ý khi cùng giải quyết việc chung',
    'Huynh Đệ': 'anh em đều có sở trường riêng, dễ học hỏi và bổ trợ kinh nghiệm cho nhau',
  },
  'Thiên Thọ': {
    'Mệnh': 'điềm tĩnh, sống chừng mực, ưu tiên sự bền vững dài lâu hơn thắng nhanh vội vàng',
    'Phụ Mẫu': 'duyên gắn bó ôn hòa với bậc trưởng bối, coi trọng nếp nhà đầm ấm lâu bền',
    'Phúc Đức': 'nội tâm lắng dịu, biết trân trọng sự bình an và giữ nhịp sống khoan thai',
    'Điền Trạch': 'ưa chỗ ở yên tĩnh, chắc chắn, muốn gắn bó lâu dài thay vì dọn chuyển liên tục',
    'Quan Lộc': 'kiên trì theo đuổi đường dài, càng tích lũy thâm niên càng giữ được uy tín vững',
    'Nô Bộc': 'có duyên với bạn bè chín chắn, cộng sự bền bỉ đồng hành qua nhiều chặng',
    'Thiên Di': 'ra ngoài giữ phong thái điềm đạm, tạo sự tin cậy lâu dài với đối tác mới',
    'Tài Bạch': 'tài chính tăng trưởng theo kiểu tích tiểu thành đại, chuộng kênh an toàn dài hạn',
    'Tử Tức': 'con cái chín chắn sớm, biết kiên nhẫn theo đuổi mục tiêu học tập lâu dài',
    'Phu Thê': 'tình cảm thiên về sự thủy chung, bền bỉ vun đắp mái ấm từng ngày một',
    'Huynh Đệ': 'anh em giữ tình cảm bền lâu, càng về trung hậu vận càng hiểu và quý nhau',
  },
  'Thiên Y': {
    'Mệnh': 'chú trọng vệ sinh, nếp ăn ngủ gọn gàng và có thói quen tự chăm lo cho bản thân',
    'Phụ Mẫu': 'cha mẹ hoặc người thân để ý kỹ chuyện sinh hoạt, ăn uống chu đáo trong nhà',
    'Phúc Đức': 'tâm thế an hòa khi không gian sạch sẽ, ưa lối sống lành mạnh và cân bằng',
    'Điền Trạch': 'nhà cửa giữ ngăn nắp, thoáng sạch, có duyên với tủ đồ gọn gàng ngăn nắp',
    'Quan Lộc': 'tỉ mỉ, tận tâm, hợp các ngành chăm sóc, dinh dưỡng, kiểm chuẩn hoặc dịch vụ tận tình',
    'Nô Bộc': 'gặp bạn bè chu đáo, hay quan tâm nhắc nhở nhau giữ nhịp sinh hoạt điều độ',
    'Thiên Di': 'ra ngoài luôn chuẩn bị kỹ vật dụng cá nhân, chú ý ăn uống sạch sẽ khi đi xa',
    'Tài Bạch': 'chi tiêu có phần ưu tiên cho chất lượng ăn uống, tiện nghi và chăm sóc gia đình',
    'Tử Tức': 'cha mẹ chăm chút nếp sinh hoạt cho con kỹ lưỡng, dạy con tính gọn gàng sạch sẽ',
    'Phu Thê': 'vợ chồng thể hiện tình cảm qua sự chăm sóc thiết thực từng bữa cơm, giấc ngủ',
    'Huynh Đệ': 'anh em quan tâm đời sống hằng ngày của nhau bằng những việc giúp đỡ thiết thực',
  },
  'Văn Tinh': {
    'Mệnh': 'đầu óc sáng suốt, ham học hỏi, tiếp thu kiến thức mới và nắm ý chính rất nhanh',
    'Phụ Mẫu': 'gia đình hoặc bậc trên khuyến khích chuyện học hành, coi trọng nền tảng tri thức',
    'Phúc Đức': 'tinh thần thư thái nhờ đọc sách, nghiên cứu và mở rộng hiểu biết mỗi ngày',
    'Điền Trạch': 'nhà cửa có góc sách vở, bàn làm việc sáng sủa mang hơi hướng tri thức',
    'Quan Lộc': 'mạnh về phân tích, nghiên cứu, thi cử chuyên môn và cập nhật kiến thức nghề',
    'Nô Bộc': 'kết giao nhiều bạn bè ham học hỏi, môi trường làm việc giàu trao đổi tri thức',
    'Thiên Di': 'ra ngoài dễ gây thiện cảm nhờ cách nói chuyện hiểu biết, gãy gọn và tinh tế',
    'Tài Bạch': 'nguồn thu gắn với chất xám, chuyên môn sâu, tư vấn hoặc sản phẩm tri thức',
    'Tử Tức': 'con cái sáng dạ, thích tìm tòi sách vở và dễ nổi bật ở kết quả học tập',
    'Phu Thê': 'người thương có nền tảng hiểu biết tốt, hai người hợp trò chuyện sâu sắc',
    'Huynh Đệ': 'anh em đều đề cao học vấn, hay chia sẻ sách hay và kinh nghiệm chuyên môn',
  },
  'Thai Phụ': {
    'Mệnh': 'chỉn chu, coi trọng sự bài bản, bằng cấp và chuẩn mực đàng hoàng trong giao tiếp',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên đề cao danh dự, thành tích học tập và nề nếp nghiêm túc',
    'Phúc Đức': 'tâm thế tự hào về giá trị truyền thống và danh tiếng tốt đẹp của gia đình',
    'Điền Trạch': 'ưa nhà cửa bài trí trang trọng, gọn mắt, có góc trưng bày kỷ niệm gia đình',
    'Quan Lộc': 'trình bày hồ sơ năng lực bài bản, dễ đạt vị trí chính quy hoặc vai trò cố vấn',
    'Nô Bộc': 'làm việc cùng những cộng sự tôn trọng quy chuẩn, tác phong lịch sự và chỉn chu',
    'Thiên Di': 'ra ngoài giữ phong thái đĩnh đạc, dễ được đối tác tôn trọng ngay từ buổi đầu',
    'Tài Bạch': 'thu nhập tăng bền nhờ bằng cấp, chứng chỉ chuyên môn và uy tín nghề nghiệp',
    'Tử Tức': 'con cái được đầu tư học hành bài bản, có ý thức phấn đấu đạt thành tích tốt',
    'Phu Thê': 'tình cảm nghiêm túc, coi trọng lễ nghi ra mắt và sự công nhận của hai gia đình',
    'Huynh Đệ': 'anh em giữ sự lịch thiệp, tôn trọng danh dự chung và biết nâng đỡ thanh danh nhau',
  },
  'Phong Cáo': {
    'Mệnh': 'ưa sự ghi nhận rõ ràng, làm việc gì cũng muốn hoàn thiện đến nơi để tạo dấu ấn',
    'Phụ Mẫu': 'bậc trên hoặc cấp trên sẵn sàng ghi nhận, khen ngợi khi thấy kết quả cụ thể',
    'Phúc Đức': 'cảm thấy trọn vẹn khi đóng góp được cộng đồng và gia đình trân trọng đúng mức',
    'Điền Trạch': 'chú trọng giấy tờ minh bạch, có xu hướng lưu giữ thành tích và kỷ vật tổ ấm',
    'Quan Lộc': 'dễ nhận bằng khen, chứng nhận, quyết định bổ nhiệm hoặc lời ghi nhận chính thức',
    'Nô Bộc': 'tập thể biết khích lệ đúng lúc, tạo động lực giúp các cộng sự phát huy hết sức',
    'Thiên Di': 'ra ngoài dễ tạo dấu ấn cá nhân tốt, hay nhận lời mời hợp tác qua uy tín cũ',
    'Tài Bạch': 'có lộc thưởng thêm từ thành tích công việc, hoa hồng minh bạch hoặc giải thưởng',
    'Tử Tức': 'con cái có động lực phấn đấu mạnh khi được cha mẹ động viên và khen thưởng công tâm',
    'Phu Thê': 'vợ chồng biết trân trọng công sức của nhau và hay bày tỏ lời ghi nhận ấm áp',
    'Huynh Đệ': 'anh em tự hào về thành quả của nhau, dễ góp mặt chung vui trong các dịp vinh danh',
  },
  'Thiên Giải': {
    'Mệnh': 'gặp chuyện rối rắm thường có hướng gỡ kịp lúc, biết tự trấn an để giữ bình tĩnh',
    'Phụ Mẫu': 'khúc mắc với cha mẹ hoặc cấp trên thường dần dịu xuống nhờ đôi bên chịu lắng nghe',
    'Phúc Đức': 'tâm tính rộng mở, biết tự hóa giải phiền muộn để lòng nhẹ nhàng hơn sau áp lực',
    'Điền Trạch': 'vướng mắc nhỏ về sửa sang hay thủ tục nhà cửa thường gặp người chỉ hướng giải quyết',
    'Quan Lộc': 'xử lý sự cố phát sinh điềm tĩnh, giỏi giảm nhẹ tổn thất và xoay chuyển tình huống căng',
    'Nô Bộc': 'khi nhóm có hiểu lầm thường có cầu nối giúp đôi bên hạ nhiệt và nối lại hợp tác',
    'Thiên Di': 'đi xa gặp trục trặc lịch trình thường tìm được phương án thay thế êm đẹp kịp thời',
    'Tài Bạch': 'lúc dòng tiền căng thẳng dễ tìm được khoản xoay xở hoặc cách cắt giảm hợp lý',
    'Tử Tức': 'những lo âu trong chặng nuôi dạy con thường dần có lối tháo gỡ nhẹ nhàng',
    'Phu Thê': 'vợ chồng biết nhường nhau một bước đúng lúc để hóa giải căng thẳng trong nhà',
    'Huynh Đệ': 'anh em có bất đồng nhỏ rồi cũng dễ bỏ qua, giữ được tình thân lâu dài',
  },
  'Địa Giải': {
    'Mệnh': 'thực tế, biết thu xếp gọn ghẽ các chuyện vướng mắc thường ngày bằng giải pháp cụ thể',
    'Phụ Mẫu': 'dễ tháo gỡ những chuyện thực tế trong gia đình nhờ cách trao đổi mềm mỏng, thấu tình',
    'Phúc Đức': 'biết tìm sự yên ổn từ những điều giản dị, ít để rắc rối nhỏ ám ảnh tinh thần',
    'Điền Trạch': 'rất có duyên hóa giải trục trặc nhà cửa, hậu cần hoặc hàng xóm bằng cách làm thực tế',
    'Quan Lộc': 'gỡ rối khâu vận hành và hậu cần khéo léo, giữ công việc trôi chảy khi có phát sinh',
    'Nô Bộc': 'biết dàn xếp công việc phân công hợp lý để cộng sự bớt bức xúc vì việc vặt',
    'Thiên Di': 'ra ngoài gặp tình huống trở ngại thường có người địa phương hoặc người quen giúp đỡ',
    'Tài Bạch': 'biết cơ cấu lại chi tiêu thực tế để giảm áp lực tài chính trong giai đoạn eo hẹp',
    'Tử Tức': 'khéo sắp xếp nếp ăn học, sinh hoạt giúp chuyện nuôi dạy con đi vào quỹ đạo êm ấm',
    'Phu Thê': 'vợ chồng giải quyết mâu thuẫn bằng hành động quan tâm cụ thể hơn là lời tranh cãi',
    'Huynh Đệ': 'anh em thu xếp ổn thỏa việc phân chia công việc gia đình một cách thấu đáo',
  },
  'Thiên La': {
    'Mệnh': 'dễ tự thấy bị ràng buộc bởi trách nhiệm hoặc suy nghĩ vòng vo khó dứt khoát nhanh',
    'Phụ Mẫu': 'đôi lúc cảm thấy áp lực từ kỳ vọng của gia đình hoặc quy tắc chặt của cấp trên',
    'Phúc Đức': 'tâm trí hay vướng bận nhiều mối lo đan xen, cần viết ra giấy để gỡ từng nút một',
    'Điền Trạch': 'thủ tục hoặc kế hoạch chuyển đổi chỗ ở dễ mất thời gian cân nhắc trước khi quyết',
    'Quan Lộc': 'dễ vướng quy trình nhiều tầng nấc, nên ưu tiên chốt từng đầu việc gọn thay vì ôm đồm',
    'Nô Bộc': 'quan hệ cộng sự đôi khi thiếu ranh giới rõ khiến bạn khó từ chối việc nhờ vả ngoài lề',
    'Thiên Di': 'ra ngoài dễ chùn bước vì ngại thủ tục hoặc hoàn cảnh mới chưa nắm chắc hết',
    'Tài Bạch': 'dòng tiền dễ bị kẹt ở khoản cam kết dài hạn, nên giữ phần thanh khoản linh hoạt',
    'Tử Tức': 'lo lắng nhiều cho tương lai của con nên đôi khi hơi gò bó, cần cho con khoảng tự chủ',
    'Phu Thê': 'tình cảm dễ có cảm giác bị trói buộc nếu hai người ít chia sẻ thẳng mong muốn cá nhân',
    'Huynh Đệ': 'anh em đôi khi còn vướng bận lời hứa hoặc trách nhiệm chung chưa phân rõ ranh giới',
  },
  'Địa Võng': {
    'Mệnh': 'hay gặp rào cản thủ tục hoặc cảm giác bị kìm chân nhất thời, cần bền bỉ tháo gỡ từng bước',
    'Phụ Mẫu': 'cách nghĩ giữa hai thế hệ có vài điểm khác biệt cần kiên nhẫn trao đổi mới thông',
    'Phúc Đức': 'tâm lý đôi lúc nặng nề vì tự đặt quá nhiều điều kiện an toàn trước khi hành động',
    'Điền Trạch': 'khi mua bán, thuê mướn hay sửa nhà cần rà kỹ điều khoản giấy tờ để tránh bị kẹt tiến độ',
    'Quan Lộc': 'cần kiểm tra kỹ quy định và điều khoản hợp đồng trước khi nhận dự án nhiều ràng buộc',
    'Nô Bộc': 'cẩn trọng với các thỏa thuận miệng trong nhóm, nên có biên bản rõ để tránh vướng mắc',
    'Thiên Di': 'đi xa hoặc đổi môi trường cần chuẩn bị đầy đủ giấy tờ, lịch trình để khỏi chậm trễ',
    'Tài Bạch': 'tránh bỏ vốn vào kênh thiếu minh bạch điều khoản rút tiền để khỏi bị động dòng tiền',
    'Tử Tức': 'việc định hướng cho con cần kiên trì từng giai đoạn, tránh nóng vội ép kết quả ngay',
    'Phu Thê': 'vợ chồng nên tháo gỡ sớm các khúc mắc sinh hoạt thay vì để tích tụ thành rào cản ngầm',
    'Huynh Đệ': 'anh em khi cùng lo việc chung cần thống nhất quy ước rõ để tránh hiểu lầm về sau',
  },
  'Thiên Thương': {
    'Mệnh': 'dễ hao tâm tổn sức vì hay ôm trách nhiệm giùm người khác quá mức cần thiết',
    'Phụ Mẫu': 'dễ chạnh lòng hoặc chịu áp lực tinh thần khi lo toan nhiều cho chuyện gia đình',
    'Phúc Đức': 'cần biết chia sẻ gánh nặng nội tâm thay vì âm thầm chịu đựng áp lực một mình',
    'Điền Trạch': 'hay tốn công sức sửa sang, quán xuyến việc nhà, nên phân chia đều với người thân',
    'Quan Lộc': 'dễ nhận thêm phần việc khó của tập thể, cần phân bổ sức hợp lý để tránh quá tải',
    'Nô Bộc': 'dễ hao sức hoặc chịu thiệt thòi khi quá tin tưởng và gánh thay phần việc của cộng sự',
    'Thiên Di': 'ra ngoài làm việc năng nổ nhưng dễ mệt vì di chuyển nhiều, cần giữ nhịp nghỉ điều độ',
    'Tài Bạch': 'dễ phát sinh khoản chi hỗ trợ người quanh, cần đặt hạn mức ngân sách rõ ràng',
    'Tử Tức': 'tận tụy lo lắng nhiều cho con cái, nên rèn cho con tính tự giác để giảm áp lực chung',
    'Phu Thê': 'dễ buồn lòng vì những chuyện nhỏ nhặt nếu một bên gánh vác quá nhiều mà không nói ra',
    'Huynh Đệ': 'hay đứng ra gánh phần vất vả cho anh em, cần trao đổi thẳng để cùng san sẻ công bằng',
  },
  'Thiên Sứ': {
    'Mệnh': 'hay đối mặt các phép thử bất ngờ về lịch trình và sức bền, nhắc luôn có phương án dự phòng',
    'Phụ Mẫu': 'cần chủ động sắp xếp thời gian quan tâm cha mẹ đều đặn thay vì đợi lúc bận dồn việc',
    'Phúc Đức': 'tâm thế vững vàng hơn khi học cách chuẩn bị trước và đón biến động bằng sự điềm tĩnh',
    'Điền Trạch': 'nên kiểm tra định kỳ các hạng mục điện nước, bảo trì nhà cửa để tránh hỏng đột xuất',
    'Quan Lộc': 'dễ gặp yêu cầu gấp hoặc thay đổi kế hoạch bất ngờ, cần giữ mốc dự phòng tiến độ',
    'Nô Bộc': 'tránh phụ thuộc hoàn toàn vào một cộng sự duy nhất, nên có người dự bị khi việc gấp',
    'Thiên Di': 'đi công tác hoặc di chuyển xa cần xem kỹ dự báo lịch trình và chừa dư thời gian',
    'Tài Bạch': 'luôn duy trì quỹ dự phòng riêng để chủ động trước các khoản chi phát sinh bất ngờ',
    'Tử Tức': 'quan tâm kịp thời những giai đoạn chuyển cấp hay đổi môi trường của con cái',
    'Phu Thê': 'khi hoàn cảnh bên ngoài gây áp lực đột xuất, vợ chồng càng cần đồng lòng giữ bình tĩnh',
    'Huynh Đệ': 'khi gia đình có việc đột xuất cần phân công rõ ai phụ trách phần nào để khỏi rối',
  },
  'Lưu Hà': {
    'Mệnh': 'ăn nói lưu loát, phản xạ ngôn từ nhanh sắc, cần giữ sự cẩn trọng khi di chuyển đường nước',
    'Phụ Mẫu': 'giao tiếp với cha mẹ hoặc cấp trên thẳng nhanh, nên chọn lời mềm mỏng lúc góp ý',
    'Phúc Đức': 'tư duy chảy trôi linh hoạt, dễ giải tỏa cảm xúc qua viết lách, trò chuyện cởi mở',
    'Điền Trạch': 'chú ý hệ thống thoát nước, chống ẩm trong nhà và giữ không gian sống khô ráo thoáng đãng',
    'Quan Lộc': 'thuyết trình trôi chảy, ứng biến thông tin nhanh, hợp truyền thông, tư vấn và đối ngoại',
    'Nô Bộc': 'tập thể trao đổi thông tin rất nhanh nhưng cần lọc kỹ tin đồn trước khi kết luận',
    'Thiên Di': 'ra ngoài giao tiếp duyên dáng lanh lợi; đi xa lưu ý an toàn thời tiết và sông nước',
    'Tài Bạch': 'dòng tiền xoay chuyển nhanh, tránh quyết định chi tiêu theo cảm hứng nhất thời',
    'Tử Tức': 'con cái ăn nói lanh lợi, diễn đạt mạch lạc, cần nhắc con tính điềm tĩnh cẩn thận',
    'Phu Thê': 'vợ chồng trò chuyện sôi nổi, nên tránh nói lời vội vàng sắc cạnh lúc đang tranh luận',
    'Huynh Đệ': 'anh em nói chuyện thẳng thắn nhanh nhẹn, cần tránh lời qua tiếng lại lúc nóng ruột',
  },
  'Thiên Trù': {
    'Mệnh': 'có duyên ẩm thực, tinh tế trong ăn uống và thích chăm lo bữa cơm ấm cúng chu đáo',
    'Phụ Mẫu': 'gia đình coi trọng bữa cơm sum họp, cha mẹ khéo chăm lo đời sống vật chất đủ đầy',
    'Phúc Đức': 'tìm thấy niềm vui giản dị qua việc thưởng thức món ngon và tiếp đãi người thân',
    'Điền Trạch': 'rất chăm chút gian bếp gọn ấm, nhà cửa hay có dịp tụ họp ăn uống vui vẻ',
    'Quan Lộc': 'hợp mảng ẩm thực, dịch vụ khách hàng, tổ chức sự kiện, hậu cần hoặc quản trị tài nguyên',
    'Nô Bộc': 'gắn kết bạn bè, đồng nghiệp rất tốt qua những buổi gặp gỡ, ăn uống thân tình',
    'Thiên Di': 'ra ngoài dễ có lộc ăn uống, hay được bạn bè hoặc đối tác tiếp đãi nồng hậu',
    'Tài Bạch': 'biết xoay xở nguồn sống thực tế, có duyên kinh doanh đồ ăn uống hoặc nhu yếu phẩm',
    'Tử Tức': 'con cái có nết ăn uống tốt, dễ gắn kết tình cảm gia đình qua việc cùng vào bếp',
    'Phu Thê': 'tình cảm thêm ấm áp nhờ thói quen cùng nấu ăn và chăm chút bữa cơm gia đình',
    'Huynh Đệ': 'anh em hay tụ họp ăn uống ấm cúng, giữ tình thân qua những dịp sum vầy giản dị',
  },

  // 10 Vòng Thái Tuế bổ sung (Tang Môn & Bạch Hổ đã có đủ)
  'Thái Tuế': {
    'Mệnh': 'chính trực, chuộng lý lẽ rõ ràng, hay tự đặt tiêu chuẩn cao và thích nói thẳng vào việc',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên nghiêm túc, sống có nguyên tắc và hay góp ý thẳng thắn',
    'Phúc Đức': 'giữ lòng tự tôn và chuẩn mực đạo lý cao, ít chấp nhận sự qua loa thiếu minh bạch',
    'Điền Trạch': 'quản lý nhà cửa theo quy củ rõ ràng, thích giấy tờ và ranh giới tài sản minh bạch',
    'Quan Lộc': 'làm việc công minh, bảo vệ lập trường mạnh, hợp vai trò giám sát, pháp chế, quản trị',
    'Nô Bộc': 'bạn bè, cộng sự trọng lý lẽ thẳng thắn; cần giữ giọng điệu mềm mỏng để tránh cãi vã',
    'Thiên Di': 'ra ngoài giữ thái độ đàng hoàng đứng đắn, dễ vướng tranh luận nếu quá cứng lập trường',
    'Tài Bạch': 'kiếm tiền đường hoàng minh bạch, giữ kỷ luật tài chính và tránh nguồn thu mập mờ',
    'Tử Tức': 'con cái có chính kiến sớm, thích được cha mẹ giải thích bằng lý lẽ công bằng',
    'Phu Thê': 'vợ chồng thẳng thắn rõ ràng, cần tiết chế thói quen tranh đúng sai trong chuyện nhỏ',
    'Huynh Đệ': 'anh em đều có lập trường riêng rõ nét, nên bàn việc chung trên tinh thần tôn trọng',
  },
  'Thiếu Dương': {
    'Mệnh': 'thông minh, lanh lợi, cởi mở và hay nghĩ ra cách tháo gỡ vấn đề sáng tạo mới mẻ',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên cởi mở, dễ tiếp nhận ý tưởng mới và khích lệ tinh thần chủ động',
    'Phúc Đức': 'tinh thần lạc quan, thích khám phá điều mới và dễ tìm thấy niềm vui tích cực',
    'Điền Trạch': 'chuộng không gian sống sáng sủa hiện đại, hay cập nhật tiện ích mới cho gia đình',
    'Quan Lộc': 'nắm bắt ý tưởng nhanh, giỏi khởi xướng hướng mới nhưng cần bám sát đến khi hoàn tất',
    'Nô Bộc': 'giao lưu với bạn bè năng động, thông minh, hay khơi gợi nhiều góc nhìn sáng giá',
    'Thiên Di': 'ra ngoài hoạt bát, dễ tạo bầu không khí vui vẻ và bắt nhịp nhanh với môi trường mới',
    'Tài Bạch': 'nhanh nhạy nắm cơ hội kiếm tiền mới, cần kỷ luật giữ thành quả tránh ham đổi hướng sớm',
    'Tử Tức': 'con cái thông minh, tò mò, học hỏi nhanh khi được gợi mở hơn là ép khuôn cứng',
    'Phu Thê': 'quan hệ tình cảm tươi sáng cởi mở, hai người hay truyền năng lượng tích cực cho nhau',
    'Huynh Đệ': 'anh em nhanh nhẹn, cởi mở, trao đổi thẳng và dễ nảy ra ý tưởng hỗ trợ lẫn nhau',
  },
  'Thiếu Âm': {
    'Mệnh': 'nhẹ nhàng, biết nhường nhịn, sống tình cảm sâu sắc và ít thích phô trương ồn ào',
    'Phụ Mẫu': 'cha mẹ ôn hòa, quan tâm bằng sự dịu dàng tinh tế hơn là lời nói lớn tiếng',
    'Phúc Đức': 'tâm tính hiền hậu, biết nghĩ cho người khác nên giữ được sự an yên bền vững',
    'Điền Trạch': 'ưa tổ ấm yên bình, ấm cúng và bầu không khí gia đình hòa thuận nhẹ nhàng',
    'Quan Lộc': 'phối hợp tập thể êm thấm, giỏi lắng nghe và giữ hòa khí trong nhóm làm việc',
    'Nô Bộc': 'bạn bè, đồng nghiệp ôn hòa biết điều, dễ sẻ chia chân thành không toan tính gắt',
    'Thiên Di': 'ra ngoài cư xử nhã nhặn, dễ nhận thiện cảm và sự hỗ trợ âm thầm từ người quanh',
    'Tài Bạch': 'quản lý tiền bạc kín kẽ, tích lũy nhẹ nhàng từng bước, tránh phô trương ồn ào',
    'Tử Tức': 'con cái hiền lành, tình cảm, dễ dạy bảo bằng lời khuyên nhẹ nhàng ân cần',
    'Phu Thê': 'vợ chồng biết nhường nhịn, chăm sóc nhau dịu dàng và giữ nếp nhà êm ấm',
    'Huynh Đệ': 'anh em sống tình nghĩa, hay âm thầm đỡ đần nhau lúc cần mà không kể công',
  },
  'Quan Phù': {
    'Mệnh': 'nhạy với chuyện đúng sai, coi trọng quy tắc và dễ bận tâm nếu thấy điều thiếu công bằng',
    'Phụ Mẫu': 'trao đổi với cha mẹ hoặc cấp trên cần rõ lý lẽ, tránh hiểu lầm từ lời nói thiếu đầu đuôi',
    'Phúc Đức': 'dễ bận lòng về chuyện thị phi đúng sai bên ngoài, nên chọn giữ sự điềm tĩnh nội tâm',
    'Điền Trạch': 'giấy tờ nhà cửa, hợp đồng thuê mua cần làm chuẩn chỉnh ngay từ đầu để khỏi phiền',
    'Quan Lộc': 'làm việc chặt chẽ theo hồ sơ, quy trình và hợp đồng giúp phòng tránh tranh cãi công vụ',
    'Nô Bộc': 'cần phân công nhiệm vụ bằng văn bản rõ ràng để tránh đổ lỗi hay bất đồng với cộng sự',
    'Thiên Di': 'ra ngoài giữ lời ăn tiếng nói chuẩn mực, tránh tham gia tranh cãi chuyện không liên quan',
    'Tài Bạch': 'giao dịch tài chính cần chứng từ đầy đủ, rành mạch công nợ để phòng tranh chấp về sau',
    'Tử Tức': 'dạy con thói quen tuân thủ quy tắc công bằng và chịu trách nhiệm với lời hứa của mình',
    'Phu Thê': 'tránh mang tâm thế xét nét đúng sai vào đời sống vợ chồng, nên trao đổi nhẹ nhàng',
    'Huynh Đệ': 'việc chung liên quan giấy tờ hay quyền lợi giữa anh em càng minh bạch càng giữ được tình',
  },
  'Tử Phù': {
    'Mệnh': 'dễ xuống sức tinh thần vì ôm nhiều chuyện lặt vặt hoặc lo xa quá mức cần thiết',
    'Phụ Mẫu': 'đôi lúc nảy sinh nỗi lo âm thầm về công việc hay sinh hoạt của bậc trên trong nhà',
    'Phúc Đức': 'cần chủ động đơn giản hóa suy nghĩ, buông bớt việc vụn để tâm trí được nghỉ ngơi',
    'Điền Trạch': 'dễ mệt mỏi vì những việc sửa chữa lặt vặt trong nhà, nên xử lý gọn từng hạng mục',
    'Quan Lộc': 'tránh để nhiều đầu việc nhỏ vụn bào mòn tập trung, cần ưu tiên mục tiêu cốt lõi',
    'Nô Bộc': 'bạn bè hoặc cộng sự đôi lúc mang tâm lý nặng nề, nên giữ ranh giới cảm xúc lành mạnh',
    'Thiên Di': 'ra ngoài tránh ôm đồm quá nhiều lịch hẹn sát nhau gây mệt mỏi khi di chuyển',
    'Tài Bạch': 'cần soát lại các khoản chi nhỏ rải rác dễ làm hao hụt ngân sách mà không để ý',
    'Tử Tức': 'tránh tạo áp lực lo lắng thái quá lên con, nên đồng hành với tinh thần nhẹ nhàng vững chãi',
    'Phu Thê': 'những phiền muộn vụn vặt nên được chia sẻ sớm để không làm giảm sự ấm áp giữa hai người',
    'Huynh Đệ': 'anh em tránh để những hiểu lầm lặt vặt tích tụ làm nguội dần sự gắn kết vốn có',
  },
  'Tuế Phá': {
    'Mệnh': 'cá tính ngang tàng, hay phản biện ngược số đông và khó chịu trước sự áp đặt vô lý',
    'Phụ Mẫu': 'dễ khác quan điểm với bậc trên, nên trình bày lý lẽ bình tĩnh thay vì đối đầu ngay',
    'Phúc Đức': 'thích tự kiểm chứng giá trị sống theo cách riêng, không chạy theo khuôn mẫu sáo rỗng',
    'Điền Trạch': 'ưa thay đổi, sửa sang hoặc phá cách không gian sống theo gu cá nhân độc lập',
    'Quan Lộc': 'dám chỉ ra lỗ hổng quy trình cũ và đề xuất cải tổ, cần khéo léo để tránh va chạm gắt',
    'Nô Bộc': 'bạn bè có nhiều người cá tính mạnh, tranh luận thẳng nhưng nếu hợp gu lại rất thật lòng',
    'Thiên Di': 'ra ngoài dám nói thẳng quan điểm riêng, cần giữ chừng mực để tránh tự gây cản trở',
    'Tài Bạch': 'thích thử hướng kiếm tiền khác số đông, nên kiểm soát rủi ro và tránh chi theo bốc đồng',
    'Tử Tức': 'con cái có cá tính độc lập, không hợp cách ép buộc mà cần đối thoại tôn trọng',
    'Phu Thê': 'vợ chồng dễ tranh luận ngược ý khi cả hai đều cứng đầu, cần học cách lắng nghe trước',
    'Huynh Đệ': 'anh em mỗi người một cá tính mạnh, thẳng tính với nhau nên tránh nói lúc đang nóng',
  },
  'Long Đức': {
    'Mệnh': 'nhân hậu, biết điều, hay nhẫn nhịn đúng lúc nên thường hóa giải được va chạm lớn',
    'Phụ Mẫu': 'cha mẹ sống hiền hòa đức độ, dạy con cách cư xử nhã nhặn và biết nghĩ cho người',
    'Phúc Đức': 'lòng an hòa nhờ sống thiện lương, hay gặp duyên lành nâng đỡ khi bước vào khúc khó',
    'Điền Trạch': 'nhà cửa giữ được hòa khí êm ấm, hàng xóm láng giềng dễ mến và sẵn lòng hỗ trợ',
    'Quan Lộc': 'tạo uy tín bền vững nhờ thái độ chân thành, công tâm và biết giữ chữ tín lâu dài',
    'Nô Bộc': 'gặp bạn bè, đồng nghiệp tử tế, biết nhường nhịn nhau khi giải quyết việc chung',
    'Thiên Di': 'ra ngoài lấy chữ hòa làm đầu nên đi đâu cũng dễ gặp người tốt chỉ dẫn giúp đỡ',
    'Tài Bạch': 'tài lộc đến từ sự uy tín lâu dài, làm ăn chân chính nên giữ được thành quả bền',
    'Tử Tức': 'con cái ngoan hiền, hiểu chuyện và biết sống lễ phép, nhân ái với mọi người quanh',
    'Phu Thê': 'vợ chồng đối xử bao dung, biết nhẫn nhịn đúng lúc để giữ gìn mái ấm yên vui',
    'Huynh Đệ': 'anh em sống hòa thuận, biết nhường nhau trong việc gia đình và giữ trọn tình thân',
  },
  'Phúc Đức': {
    'Mệnh': 'tính tình ôn hòa, hay làm việc tốt và dễ gặp điều may nhẹ nhàng trong đời thường',
    'Phụ Mẫu': 'gia đình ấm áp, cha mẹ rộng lòng tạo điểm tựa tinh thần vững chắc cho con cái',
    'Phúc Đức': 'phúc khí sáng rõ, tinh thần dễ giữ lạc quan và hay gặp cơ duyên thuận lợi đúng lúc',
    'Điền Trạch': 'không gian sống yên bình, gia đạo thuận hòa và dễ đón tin vui nhỏ trong nhà',
    'Quan Lộc': 'hợp tác thuận lợi trong tập thể, hay được đồng nghiệp thiện chí sẵn lòng hỗ trợ',
    'Nô Bộc': 'vòng bạn bè thân thiện, dễ gặp người tốt bụng giúp đỡ kịp thời khi công việc cần',
    'Thiên Di': 'ra ngoài gặp nhiều thuận duyên, dễ tạo thiện cảm tự nhiên ngay từ lần gặp đầu',
    'Tài Bạch': 'dòng tiền có duyên may nhẹ nhàng, kiếm tiền bằng thiện chí ít phải tranh giành gắt',
    'Tử Tức': 'con cái hiền hòa, dễ nuôi dạy và mang lại không khí vui vẻ ấm áp cho gia đình',
    'Phu Thê': 'tình cảm nhẹ nhàng ấm áp, hai người biết động viên và mang lại bình yên cho nhau',
    'Huynh Đệ': 'anh em hòa thuận, sẵn sàng chia sẻ niềm vui và giúp nhau lúc cần một cách tự nhiên',
  },
  'Điếu Khách': {
    'Mệnh': 'phóng khoáng, thích giao du trải nghiệm, đôi lúc chi tiêu ngẫu hứng hoặc hay bận chuyện bên ngoài',
    'Phụ Mẫu': 'gia đình có nhịp giao tiếp xã giao rộng, cần dành thêm thời gian sum vầy ấm cúng tại nhà',
    'Phúc Đức': 'tâm tính chuộng sự sôi nổi bên ngoài, cần giữ khoảng tĩnh riêng để không bị cuốn theo đám đông',
    'Điền Trạch': 'nhà cửa hay có khách khứa ra vào hoặc dễ chi tiền trang hoàng, tiếp đãi phóng tay',
    'Quan Lộc': 'mở rộng quan hệ đối ngoại nhanh, cần kiểm soát cam kết và tránh hứa vượt tiến độ',
    'Nô Bộc': 'bạn bè đông vui, hay rủ rê tụ họp xã giao nên cần chọn lọc kỹ mối quan hệ thực chất',
    'Thiên Di': 'ra ngoài giao du rộng, dễ tốn chi phí đi lại giao tiếp nếu không đặt hạn mức trước',
    'Tài Bạch': 'tiền dễ ra nhanh cho việc xã giao, vui chơi hoặc mua sắm ngẫu hứng, cần khóa ngân sách rõ',
    'Tử Tức': 'con cái thích hoạt động tập thể bên ngoài, nên hướng con chọn môi trường bạn bè lành mạnh',
    'Phu Thê': 'cần cân bằng thời gian giao tiếp bên ngoài với sự chăm chút dành cho người thương ở nhà',
    'Huynh Đệ': 'anh em hoặc bạn đồng lứa tính phóng khoáng, tránh rủ nhau chi tiêu vượt kế hoạch',
  },
  'Trực Phù': {
    'Mệnh': 'cẩn trọng, hay quan sát trước sau kỹ lưỡng, đôi lúc hơi ngại đổi hướng quá đột ngột',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên sống chừng mực, chuộng sự chắc chắn và an toàn trong từng bước',
    'Phúc Đức': 'tâm thế trầm tĩnh biết suy xét trước sau, tránh quyết định vội vàng theo cảm xúc',
    'Điền Trạch': 'quản lý chuyện nhà cửa cẩn thận, thích kiểm tra kỹ mọi chi tiết trước khi sửa đổi',
    'Quan Lộc': 'hợp vai trò hậu kiểm, rà soát rủi ro và giữ quy trình ổn định vững chắc từng chặng',
    'Nô Bộc': 'kết bạn có chọn lọc, quan sát kỹ thái độ thực tế của cộng sự trước khi tin cậy sâu',
    'Thiên Di': 'ra ngoài giữ sự chừng mực quan sát tình hình trước khi nhập cuộc, ít bị bất ngờ',
    'Tài Bạch': 'cẩn trọng khi xuất tiền, ưu tiên soát kỹ rủi ro và điều khoản trước khi đầu tư',
    'Tử Tức': 'hướng dẫn con tính cẩn thận, biết suy nghĩ trước sau trong học tập và giao tiếp',
    'Phu Thê': 'tình cảm phát triển chậm chắc, coi trọng sự tin cậy thực tế hơn lời hứa phô trương',
    'Huynh Đệ': 'anh em giữ sự chừng mực điềm đạm, ít gây sóng gió khi bàn bạc việc chung gia đình',
  },

  // 12 Vòng Tràng Sinh (đủ 12/12 sao)
  'Tràng Sinh': {
    'Mệnh': 'giàu sinh khí, ham học hỏi, luôn có năng lượng tươi mới để khởi đầu chặng đường mới',
    'Phụ Mẫu': 'nền tảng gia đình có sinh khí ấm áp, cha mẹ nâng đỡ tinh thần để con vững bước',
    'Phúc Đức': 'tâm thế tươi sáng, dễ hồi phục tinh thần nhanh và nuôi dưỡng hy vọng tích cực',
    'Điền Trạch': 'nhà cửa có sức sống, dễ từng bước mở rộng tiện nghi và gầy dựng tổ ấm bền vững',
    'Quan Lộc': 'sự nghiệp có đà phát triển đều đặn, dễ mở rộng kỹ năng và khởi động dự án mới thuận',
    'Nô Bộc': 'vòng bạn bè, cộng sự trẻ trung năng động, mang lại nguồn năng lượng hợp tác tích cực',
    'Thiên Di': 'ra ngoài gặp nhiều cơ hội mở đầu mới mẻ, thích nghi nhanh với vùng đất hay vai trò mới',
    'Tài Bạch': 'nguồn thu có đà sinh trưởng ổn định từng bước, càng kiên trì tích lũy càng vững',
    'Tử Tức': 'con cái giàu sức sống, hiếu động, ham khám phá và phát triển hài hòa qua từng giai đoạn',
    'Phu Thê': 'tình cảm có sức sống tươi mới, biết cùng nhau làm mới nhịp sống vợ chồng lâu dài',
    'Huynh Đệ': 'anh em hòa thuận có sinh khí, dễ cùng hỗ trợ nhau lúc mới khởi sự cuộc sống',
  },
  'Mộc Dục': {
    'Mệnh': 'chú trọng ngoại hình, chuộng thẩm mỹ, thích làm mới bản thân nhưng đôi lúc dễ phân tâm vì tiểu tiết',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên quan tâm hình thức chỉn chu, đôi lúc có giai đoạn thay đổi cách sống',
    'Phúc Đức': 'ưa cái đẹp và sự chăm chút tinh thần, cần giữ nhịp sống điều độ tránh chiều theo cảm hứng nhất thời',
    'Điền Trạch': 'thích dọn dẹp, trang trí, làm mới nhà cửa theo gu thẩm mỹ riêng cho thoáng đẹp',
    'Quan Lộc': 'trau chuốt hình ảnh và sản phẩm tốt, hợp mảng thiết kế, làm đẹp, truyền thông; tránh bỏ dở giữa chừng',
    'Nô Bộc': 'bạn bè có gu thẩm mỹ và giao tiếp thu hút, cần giữ ranh giới tỉnh táo trong quan hệ xã giao',
    'Thiên Di': 'ra ngoài ăn mặc gọn đẹp, dễ gây chú ý, nên giữ sự tỉnh táo trước sức hút nhất thời',
    'Tài Bạch': 'hay chi cho làm đẹp, trải nghiệm và nâng cấp hình ảnh cá nhân, cần cân đối khoản tích lũy',
    'Tử Tức': 'con cái có khiếu thẩm mỹ sớm, thích được chăm chút diện mạo và không gian học tập đẹp',
    'Phu Thê': 'tình cảm lãng mạn, coi trọng sự cuốn hút và chăm chút ngoại hình trong đời sống đôi lứa',
    'Huynh Đệ': 'anh em có gu thẩm mỹ riêng, hay chia sẻ chuyện ăn mặc, chăm sóc cá nhân và lối sống',
  },
  'Quan Đới': {
    'Mệnh': 'có chí tiến thủ, chú trọng hình ảnh trưởng thành, lễ nghi và vị thế đàng hoàng trong xã hội',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên coi trọng tác phong trưởng thành, định hướng con sống có chí hướng',
    'Phúc Đức': 'tâm thế cầu tiến, muốn xây dựng giá trị bản thân và làm rạng rỡ nếp nhà',
    'Điền Trạch': 'ưa nhà cửa gọn gàng lịch sự, có ý thức từng bước nâng tầm nơi ở theo vị thế',
    'Quan Lộc': 'chủ động nhận vai trò lớn hơn, rèn chuẩn chuyên môn để bước lên nấc thang sự nghiệp mới',
    'Nô Bộc': 'kết giao với nhiều bạn bè có chí tiến thủ, cùng nhau thúc đẩy động lực phát triển nghề',
    'Thiên Di': 'ra ngoài giữ tác phong trưởng thành, dễ tạo ấn tượng chuyên nghiệp với đối tác mới',
    'Tài Bạch': 'tài chính đi lên cùng năng lực và vị thế nghề nghiệp, biết đầu tư cho hình ảnh chính quy',
    'Tử Tức': 'con cái sớm có ý thức tự giác, muốn khẳng định bản thân qua học tập và kỷ luật',
    'Phu Thê': 'người thương chững chạc có chí hướng, hai người cùng phấn đấu nâng chất lượng sống chung',
    'Huynh Đệ': 'anh em đều có chí tự lập, khích lệ nhau vươn lên trong học hành và công việc',
  },
  'Lâm Quan': {
    'Mệnh': 'tự tin, sung sức, sẵn sàng gánh vác việc lớn và khẳng định năng lực bằng kết quả thực tế',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên tin tưởng giao quyền chủ động, tạo nền tảng vững cho bước tiến của bạn',
    'Phúc Đức': 'tinh thần tự chủ mạnh mẽ, cảm thấy vững lòng khi nắm quyền điều phối cuộc sống mình',
    'Điền Trạch': 'có năng lực tự gây dựng tổ ấm khang trang, từng bước củng cố tài sản cố định ổn định',
    'Quan Lộc': 'hiệu suất công việc cao, dễ bước vào giai đoạn thăng tiến rõ nét và nắm vai trò trụ cột',
    'Nô Bộc': 'thu hút cộng sự có năng lực thực thi tốt, phối hợp hiệu quả khi mục tiêu chung rõ ràng',
    'Thiên Di': 'ra ngoài tự tin thể hiện bản lĩnh, dễ nắm cơ hội mở rộng tầm ảnh hưởng chuyên môn',
    'Tài Bạch': 'khả năng tự tạo thu nhập mạnh mẽ, tiền bạc tăng rõ theo năng lực gánh vác công việc',
    'Tử Tức': 'con cái năng động, tự tin, có khả năng tự lập và gánh vác trách nhiệm sớm',
    'Phu Thê': 'bạn đời có năng lực tự chủ tốt, hai người cùng song hành vững vàng xây dựng gia đình',
    'Huynh Đệ': 'anh em tự lập vững vàng, có thể làm chỗ dựa đáng tin cậy cho nhau trong việc lớn',
  },
  'Đế Vượng': {
    'Mệnh': 'khí thế mạnh mẽ, tự chủ cao, thích làm chủ cuộc chơi quy mô lớn nhưng cần lắng nghe thêm',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên có cá tính vững vàng, vị thế rõ nét và tầm ảnh hưởng mạnh',
    'Phúc Đức': 'nội lực tinh thần dồi dào, giữ niềm tin vững vàng nhưng tránh chủ quan khi đang thuận',
    'Điền Trạch': 'tổ ấm có khí thế khang trang vững chãi, dễ mở rộng không gian hoặc tài sản ổn định',
    'Quan Lộc': 'đủ sức dẫn dắt dự án trọng điểm quy mô lớn, nên giữ sự khiêm tốn để đội ngũ đồng lòng',
    'Nô Bộc': 'vòng giao lưu rộng với nhiều người bản lĩnh, cần phân quyền khéo để tránh va chạm cái tôi',
    'Thiên Di': 'ra ngoài phong thái tự tin nổi bật, dễ giữ vai trò trung tâm trong các tập thể mới',
    'Tài Bạch': 'dòng tiền có tiềm lực lớn khi làm đúng sở trường, cần dự phòng tránh mở rộng quá nhanh',
    'Tử Tức': 'con cái mạnh mẽ, có tố chất dẫn đầu, cần được dạy sự điềm đạm và biết lắng nghe',
    'Phu Thê': 'người thương có cá tính mạnh và bản lĩnh, vợ chồng cần tôn trọng nhau để giữ hòa khí',
    'Huynh Đệ': 'anh em đều có chí khí mạnh mẽ, hợp tác tốt khi tôn trọng vai trò độc lập của mỗi người',
  },
  'Suy': {
    'Mệnh': 'điềm đạm, chuộng nhịp sống chậm chắc, ưu tiên sự ổn định an toàn hơn mạo hiểm gấp gáp',
    'Phụ Mẫu': 'nhịp tương tác với gia đình thiên về sự trầm lắng, cần chủ động hỏi thăm đều đặn hơn',
    'Phúc Đức': 'tâm thế chuộng yên tĩnh, nên giữ nhịp nghỉ ngơi đều để tránh hụt hơi khi chạy việc dài',
    'Điền Trạch': 'ưa chỗ ở quen thuộc yên bình, cần định kỳ chăm chút lại nhà cửa để giữ sinh khí mới',
    'Quan Lộc': 'duy trì hệ thống sẵn có tốt, nên phân kỳ mục tiêu vừa sức thay vì ôm quá nhiều đầu việc',
    'Nô Bộc': 'vòng bạn bè thu gọn dần theo thời gian, ưu tiên giữ vài mối quan hệ tin cậy thực chất',
    'Thiên Di': 'ra ngoài giữ nhịp điềm tĩnh chừng mực, không cần cố phô trương mà đi từng bước chắc',
    'Tài Bạch': 'nên ưu tiên bảo toàn vốn và kiểm soát chi tiêu đều đặn hơn là chạy theo kèo mạo hiểm',
    'Tử Tức': 'đồng hành với con theo nhịp chậm rãi kiên nhẫn, khích lệ con giữ đều sức học lâu dài',
    'Phu Thê': 'tình cảm trầm ổn, cần chủ động tạo thêm những khoảnh khắc ấm áp để giữ lửa lâu dài',
    'Huynh Đệ': 'anh em ít ồn ào xã giao, chủ yếu giữ sự gắn kết lặng lẽ khi có việc cần hỗ trợ',
  },
  'Bệnh': {
    'Mệnh': 'nhạy cảm với môi trường và nhịp nghỉ ngơi, dễ xuống năng lượng nếu làm quá sức kéo dài',
    'Phụ Mẫu': 'quan tâm nhiều hơn đến nhịp sinh hoạt, nghỉ ngơi của cha mẹ và người thân trong nhà',
    'Phúc Đức': 'tâm lý dễ mệt khi căng thẳng dồn nén, cần thói quen thư giãn và ngủ nghỉ đúng giờ',
    'Điền Trạch': 'nên giữ không gian sống thông thoáng, đủ ánh sáng để tinh thần luôn dễ chịu thoải mái',
    'Quan Lộc': 'làm việc hiệu quả nhất khi giữ nhịp điều độ, tránh thức khuya dồn tiến độ sát hạn',
    'Nô Bộc': 'chú ý giữ năng lượng tích cực khi giao tiếp nhóm, tránh bị cuốn vào than phiền kéo dài',
    'Thiên Di': 'đi xa hoặc đổi môi trường cần mang đủ đồ cá nhân và sắp lịch nghỉ hợp lý giữa chặng',
    'Tài Bạch': 'ưu tiên cách kiếm tiền bền sức, không nên đánh đổi lịch sinh hoạt điều độ lấy lợi ngắn hạn',
    'Tử Tức': 'chăm chút thói quen ăn ngủ khoa học và cân bằng học tập – vui chơi cho con cái',
    'Phu Thê': 'vợ chồng quan tâm nhau từ nhịp nghỉ ngơi hằng ngày, tránh tranh luận lúc đang mệt mỏi',
    'Huynh Đệ': 'anh em nhắc nhở nhau giữ gìn nếp sinh hoạt cân bằng và đỡ đần nhau lúc bận rộn',
  },
  'Tử': {
    'Mệnh': 'trầm lắng, sâu sắc, hay suy tư nội tâm, kín tiếng với người ngoài và thích làm việc chuyên sâu',
    'Phụ Mẫu': 'ít bộc lộ cảm xúc ra ngoài với bậc trên, nên chủ động mở lời sẻ chia để đôi bên hiểu nhau',
    'Phúc Đức': 'nội tâm sâu lắng, thích sự tĩnh lặng chiêm nghiệm, cần tránh suy nghĩ bi quan kéo dài',
    'Điền Trạch': 'ưa không gian riêng tư yên tĩnh, ít muốn xáo trộn đồ đạc hoặc đổi nơi ở nhiều lần',
    'Quan Lộc': 'tập trung nghiên cứu chiều sâu rất tốt, hợp công việc đòi hỏi sự kiên định và kín kẽ',
    'Nô Bộc': 'vòng giao lưu chọn lọc kín đáo, ít bạn xã giao nhưng đã tin ai thường giữ nghĩa lâu',
    'Thiên Di': 'ra ngoài kiệm lời, quan sát kỹ trước khi thân thiết, giữ khoảng cách an toàn rõ ràng',
    'Tài Bạch': 'giữ tiền kín đáo thận trọng, biết dứt điểm các khoản đầu tư kém hiệu quả đúng lúc',
    'Tử Tức': 'con cái trầm tính, suy nghĩ sâu, cần cha mẹ nhẹ nhàng gợi chuyện để con thoải mái mở lòng',
    'Phu Thê': 'tình cảm sâu kín ít phô bày, nên nói ra lời quan tâm thường xuyên để tránh tạo khoảng cách',
    'Huynh Đệ': 'anh em mỗi người sống kín đáo tự lập, cần chủ động giữ liên lạc định kỳ để khỏi xa cách',
  },
  'Mộ': {
    'Mệnh': 'ưa tích lũy, sống kín đáo có dự phòng, giỏi giữ gìn thành quả và ít tiêu xài phô trương',
    'Phụ Mẫu': 'gia đình giữ nếp tiết kiệm chắc chắn, coi trọng tích lũy lâu dài làm nền tảng cho con',
    'Phúc Đức': 'tâm thế thích cảm giác an toàn dự phòng, giữ gìn kỷ niệm và giá trị gia tộc bền chặt',
    'Điền Trạch': 'có duyên tích lũy nhà đất, giữ tài sản cố định bền vững và chuộng nơi ở kín đáo chắc chắn',
    'Quan Lộc': 'giỏi quản lý kho dữ liệu, tài sản, ngân sách và lưu trữ hệ thống bài bản dài hạn',
    'Nô Bộc': 'giữ vòng bạn bè kín đáo tin cậy, ít phô trương nhưng có những mối quan hệ bền lâu',
    'Thiên Di': 'ra ngoài giữ ý tứ kín kẽ, không vội bộc lộ hết nguồn lực hay kế hoạch cá nhân',
    'Tài Bạch': 'có năng lực giữ tiền và tích trữ tài sản dự phòng rất chắc, hợp chiến lược tích sản',
    'Tử Tức': 'cha mẹ chú trọng chuẩn bị quỹ học hành và nền tảng vững vàng dài hạn cho con cái',
    'Phu Thê': 'vợ chồng đồng lòng vun vén tiết kiệm, cùng tích góp từng bước xây dựng nền tài sản chung',
    'Huynh Đệ': 'anh em đều có ý thức giữ gìn của cải chung, kín đáo hỗ trợ nhau khi có việc lớn',
  },
  'Tuyệt': {
    'Mệnh': 'dễ khép lại chu kỳ cũ để xoay hướng hoàn toàn mới, dứt khoát khi đã quyết buông lối mòn',
    'Phụ Mẫu': 'nhịp sống cá nhân có xu hướng tự lập tách hướng riêng sớm so với khuôn mẫu cũ của gia đình',
    'Phúc Đức': 'biết buông bỏ chuyện cũ nhẹ nhàng để tái tạo năng lượng tinh thần cho chặng đường mới',
    'Điền Trạch': 'dễ có giai đoạn thay đổi hẳn nơi ở hoặc thanh lọc đồ cũ để làm mới không gian sống',
    'Quan Lộc': 'dám cắt bỏ phương án kém hiệu quả và xoay trục nghề nghiệp linh hoạt khi bối cảnh đổi',
    'Nô Bộc': 'vòng bạn bè hay thay đổi theo từng chặng đời, biết khép lại mối hợp tác không còn phù hợp',
    'Thiên Di': 'ra ngoài sẵn sàng bước vào môi trường hoàn toàn mới, thích bắt đầu lại từ nền sạch',
    'Tài Bạch': 'biết cắt lỗ dứt khoát thay vì cố giữ kênh cũ kém hiệu quả, cần dự phòng trước khi chuyển hướng',
    'Tử Tức': 'cần lắng nghe giai đoạn chuyển tiếp tâm lý của con để tránh khoảng cách thế hệ quá rộng',
    'Phu Thê': 'khi có bất đồng cần đối thoại tháo gỡ thẳng, tránh im lặng dứt đoạn làm nguội tình cảm',
    'Huynh Đệ': 'anh em dễ lập nghiệp xa nhau theo hướng riêng, nên chủ động kết nối lại sau mỗi giai đoạn bận',
  },
  'Thai': {
    'Mệnh': 'giàu mầm ý tưởng mới, nhiều dự định cho tương lai nhưng cần thêm kỷ luật để biến thành hành động',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên đặt nhiều kỳ vọng tốt đẹp và gieo mầm định hướng sớm cho bạn',
    'Phúc Đức': 'tâm trí luôn ấp ủ hy vọng mới, nên chuyển từng mong muốn thành kế hoạch nhỏ dễ làm',
    'Điền Trạch': 'hay ấp ủ dự định sửa sang, mua sắm hoặc tạo dựng không gian sống mới cho tương lai',
    'Quan Lộc': 'nhạy bén ươm mầm kế hoạch và dự án mới, cần chốt mốc triển khai cụ thể để ra sản phẩm',
    'Nô Bộc': 'hay gặp bạn bè cùng chia sẻ hoài bão, hợp bàn khởi đầu ý tưởng mới rồi phân công thực thi',
    'Thiên Di': 'ra ngoài dễ nảy ra dự định mới khi tiếp xúc môi trường lạ, cần kiểm chứng trước khi quyết',
    'Tài Bạch': 'có nhiều ý tưởng tạo nguồn thu mới, nên thử quy mô nhỏ trước khi dồn vốn lớn',
    'Tử Tức': 'chú trọng giai đoạn chuẩn bị nền tảng, giáo dục sớm và ươm mầm sở thích lành mạnh cho con',
    'Phu Thê': 'tình cảm giàu sự kỳ vọng cho tương lai chung, hai người hay bàn kế hoạch dài hạn cùng nhau',
    'Huynh Đệ': 'anh em hay chia sẻ dự định mới và góp ý cho nhau từ giai đoạn phác thảo kế hoạch',
  },
  'Dưỡng': {
    'Mệnh': 'kiên nhẫn vun đắp, thích chăm sóc người quanh và bồi dưỡng nền tảng vững chắc theo thời gian',
    'Phụ Mẫu': 'có tình cảm gắn bó ấm áp, coi trọng sự chăm sóc và báo hiếu thiết thực với cha mẹ',
    'Phúc Đức': 'nuôi dưỡng nội tâm bền bỉ bằng thói quen lành mạnh, biết tự bồi đắp bình an mỗi ngày',
    'Điền Trạch': 'chăm chút từng góc tổ ấm ngày càng gọn đẹp, ấm cúng và thân thiện với mọi thành viên',
    'Quan Lộc': 'giỏi đào tạo, bồi dưỡng đội ngũ và xây dựng quy trình vận hành bền vững lâu dài',
    'Nô Bộc': 'chịu khó dìu dắt đồng nghiệp, cộng sự trẻ nên dần xây được nhóm làm việc gắn bó',
    'Thiên Di': 'ra ngoài biết nuôi dưỡng mối quan hệ đối tác từ từ bằng sự chân thành và kiên trì',
    'Tài Bạch': 'kiên nhẫn nuôi dòng tiền và tài sản tăng trưởng đều theo thời gian, không nóng vội',
    'Tử Tức': 'rất có tâm huyết nuôi dạy, kiên nhẫn đồng hành vun đắp nhân cách và kỹ năng cho con',
    'Phu Thê': 'vợ chồng bền bỉ chăm chút tình cảm hằng ngày, lấy sự ân cần làm gốc cho mái ấm',
    'Huynh Đệ': 'anh em biết quan tâm, nâng đỡ và vun vén tình thân gia đình qua nhiều năm tháng',
  },

  // 8 Vòng Bác Sỹ bổ sung (Thanh Long, Tiểu Hao, Đại Hao, Phục Binh đã có đủ)
  'Bác Sỹ': {
    'Mệnh': 'hiểu biết rộng, ăn nói có lý lẽ, thích tìm hiểu gốc rễ vấn đề trước khi đưa ra kết luận',
    'Phụ Mẫu': 'cha mẹ hoặc bậc trên am hiểu rộng, hay chỉ bảo kiến thức thực tế và định hướng sáng rõ',
    'Phúc Đức': 'tâm thế sáng suốt nhờ học hỏi không ngừng, giải tỏa băn khoăn bằng hiểu biết đúng đắn',
    'Điền Trạch': 'nhà cửa có nếp sống văn minh, thích góc học tập gọn gàng và đầy đủ tài liệu tham khảo',
    'Quan Lộc': 'mạnh về tư vấn chuyên môn, tổng hợp tri thức, giảng giải mạch lạc và xử lý bài toán khó',
    'Nô Bộc': 'bạn bè, đồng nghiệp có nhiều người am hiểu sâu, hay trao đổi kiến thức hữu ích',
    'Thiên Di': 'ra ngoài ăn nói mạch lạc hiểu chuyện nên dễ được người khác tôn trọng và hỏi ý kiến',
    'Tài Bạch': 'kiếm tiền từ tri thức, chuyên môn tư vấn và cách tính toán tài chính có căn cứ rõ',
    'Tử Tức': 'con cái ham tìm hiểu nguyên nhân gốc rễ, dễ phát triển tốt trong môi trường học thuật',
    'Phu Thê': 'vợ chồng trao đổi có lý có tình, tôn trọng hiểu biết của nhau khi quyết định việc chung',
    'Huynh Đệ': 'anh em đều có nền tảng hiểu biết tốt, hay bàn bạc phân tích sáng rõ các việc trong nhà',
  },
  'Lực Sĩ': {
    'Mệnh': 'nhiệt tình, có sức bền hành động tốt, sẵn sàng xắn tay gánh vác phần việc nặng nhọc',
    'Phụ Mẫu': 'cha mẹ chịu thương chịu khó, truyền cho con tinh thần bền bỉ và không ngại vất vả',
    'Phúc Đức': 'ý chí dẻo dai, càng giữ thói quen rèn luyện thể lực đều càng thấy tinh thần phấn chấn',
    'Điền Trạch': 'chịu khó tự tay thu dọn, cải tạo và chăm lo công việc nặng nhẹ trong gia đình',
    'Quan Lộc': 'thực thi quyết liệt, chịu được khối lượng việc lớn; nên nhớ phối hợp khéo để được ghi nhận đúng',
    'Nô Bộc': 'có cộng sự chăm chỉ chịu làm, cần phân bổ công việc công bằng và ghi nhận công sức rõ',
    'Thiên Di': 'ra ngoài xông xáo năng nổ, chịu khó di chuyển để mở lối khi khởi đầu ở nơi mới',
    'Tài Bạch': 'kiếm tiền bằng sức lao động thực chất và sự bền bỉ, tích cóp chắc tay từng khoản một',
    'Tử Tức': 'con cái khỏe khoắn năng động, hợp các hoạt động thể thao và trải nghiệm thực hành',
    'Phu Thê': 'bạn đời chịu khó vun vén thực tế cho gia đình, thể hiện tình cảm qua việc làm cụ thể',
    'Huynh Đệ': 'anh em sẵn sàng xắn tay giúp nhau việc nặng nhẹ lúc gia đình có công việc cần lo',
  },
  'Tướng Quân': {
    'Mệnh': 'mạnh mẽ, thẳng thắn, có khí chất xung phong dẫn đầu nhưng cần tiết chế nét nóng vội',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên quyết đoán, nguyên tắc rõ, thích con cái dứt khoát tự chủ',
    'Phúc Đức': 'tinh thần khí khái, không chịu khuất phục trước khó khăn, cần giữ lòng bình tĩnh mềm dẻo',
    'Điền Trạch': 'quản lý việc nhà dứt khoát, thích mọi thứ gọn gàng đâu ra đấy và rõ người phụ trách',
    'Quan Lộc': 'xung phong nhận mục tiêu khó, đốc thúc tiến độ quyết liệt, hợp vai trò trưởng nhóm triển khai',
    'Nô Bộc': 'cộng sự có cá tính mạnh và chủ động cao, cần thống nhất ranh giới quyền hạn rõ ngay từ đầu',
    'Thiên Di': 'ra ngoài tác phong dứt khoát tự tin, tránh nóng nảy tranh hơn thua trong giao tiếp xã giao',
    'Tài Bạch': 'dám quyết nhanh khi thấy cơ hội tốt, cần kiểm tra kỹ rủi ro trước khi xuống tiền lớn',
    'Tử Tức': 'con cái bộc trực, có tính dẫn đầu trong nhóm bạn, cần rèn thêm sự kiên nhẫn lắng nghe',
    'Phu Thê': 'người thương thẳng tính quyết đoán, vợ chồng tránh nói chuyện bằng giọng mệnh lệnh với nhau',
    'Huynh Đệ': 'anh em đều có cái tôi mạnh và thẳng tính, phân việc rõ ràng sẽ hợp tác rất hiệu quả',
  },
  'Tấu Thư': {
    'Mệnh': 'khéo ăn nói, tinh tế với ngôn từ, giấy tờ, âm thanh và cách trình bày lịch thiệp',
    'Phụ Mẫu': 'giao tiếp với cha mẹ hoặc cấp trên êm đẹp nhờ cách trình bày lễ phép, rõ ràng',
    'Phúc Đức': 'yêu thích âm nhạc, đọc viết và không gian tinh tế giúp nuôi dưỡng cảm xúc nhẹ nhàng',
    'Điền Trạch': 'giấy tờ nhà cửa gọn gàng, ưa không gian có điểm nhấn nghệ thuật hoặc âm thanh dễ chịu',
    'Quan Lộc': 'mạnh về soạn thảo văn bản, đàm phán, truyền thông, thuyết trình và dịch vụ ngôn từ',
    'Nô Bộc': 'trao đổi với bạn bè, cộng sự khéo léo duyên dáng, dễ thuyết phục tập thể đồng thuận',
    'Thiên Di': 'ra ngoài lời nói có sức thu hút, giỏi đối ngoại và dễ tạo thiện cảm ngay khi trò chuyện',
    'Tài Bạch': 'tạo thu nhập tốt từ kỹ năng ngôn ngữ, tư vấn, viết lách, bán hàng hoặc hợp đồng chuẩn chỉ',
    'Tử Tức': 'con cái nói năng lễ phép, giàu năng khiếu ngôn ngữ, ca hát hoặc trình bày trước lớp',
    'Phu Thê': 'vợ chồng biết nói lời dịu dàng tinh tế, giữ sự lãng mạn qua cách trò chuyện hằng ngày',
    'Huynh Đệ': 'anh em giao tiếp vui vẻ khéo léo, dễ tìm được tiếng nói chung khi bàn việc gia đình',
  },
  'Phi Liêm': {
    'Mệnh': 'nhanh nhẹn, phản ứng tốc độ cao, đôi lúc gặp chuyện bất ngờ hoặc tin đồn thoáng qua',
    'Phụ Mẫu': 'nhịp liên lạc với gia đình hay có tin tức bất ngờ, nên kiểm chứng kỹ trước khi lo lắng',
    'Phúc Đức': 'tâm trí xoay chuyển nhanh, tránh để lời đồn hay thông tin chưa xác thực làm rối lòng',
    'Điền Trạch': 'dễ có thay đổi nhỏ đột xuất trong lịch sinh hoạt hoặc kế hoạch sửa sang nhà cửa',
    'Quan Lộc': 'xử lý công việc tốc độ cao, nhạy thông tin nhưng cần xác minh nguồn tin trước khi phản hồi',
    'Nô Bộc': 'tập thể dễ lan truyền tin đồn nhanh, nên nghe từ hai phía và tránh vội tin lời truyền miệng',
    'Thiên Di': 'đi lại nhanh gọn, dễ có chuyến đi đột xuất, cần kiểm tra kỹ hành lý và lịch trình',
    'Tài Bạch': 'tiền đến và đi nhanh theo biến động ngắn hạn, tránh rót vốn theo tin đồn chưa kiểm chứng',
    'Tử Tức': 'con cái lanh lẹ, hoạt bát, cần dạy con kiểm tra kỹ bài vở để tránh sai sót vì làm quá nhanh',
    'Phu Thê': 'vợ chồng tránh để lời nói bên ngoài làm nảy sinh nghi ngại, có chuyện nên hỏi thẳng nhau',
    'Huynh Đệ': 'anh em trao đổi tin tức nhanh, tránh vội hiểu lầm nhau chỉ qua vài câu nhắn ngắn gọn',
  },
  'Hỷ Thần': {
    'Mệnh': 'vui tính, niềm nở, dễ tạo thiện cảm và mang lại bầu không khí nhẹ nhõm cho người quanh',
    'Phụ Mẫu': 'không khí gia đình vui vẻ cởi mở, bậc trên dễ đón nhận lời góp ý nhẹ nhàng của bạn',
    'Phúc Đức': 'tâm tính lạc quan, dễ tìm thấy niềm vui trong sinh hoạt hằng ngày và ít để bụng lâu',
    'Điền Trạch': 'nhà cửa ấm cúng rộn tiếng cười, hay có dịp tụ họp nhỏ hoặc đón tin vui gia đình',
    'Quan Lộc': 'gắn kết đồng đội tốt, làm việc trong không khí thoải mái và hợp mảng chăm sóc khách hàng',
    'Nô Bộc': 'bạn bè vui tính dễ gần, tạo được vòng quan hệ thân thiện và sẵn sàng ủng hộ nhau',
    'Thiên Di': 'ra ngoài niềm nở cởi mở, dễ gặp chuyện vui nhỏ và nhận sự tiếp đón thân tình',
    'Tài Bạch': 'có duyên gặp khoản lộc vui bất ngờ hoặc giao dịch thuận lợi nhờ thái độ niềm nở',
    'Tử Tức': 'con cái vui vẻ hòa đồng, dễ tạo bầu không khí tươi sáng ấm áp trong mái ấm',
    'Phu Thê': 'tình cảm nhiều tiếng cười, biết pha trò làm dịu căng thẳng và giữ sự ngọt ngào',
    'Huynh Đệ': 'anh em hòa đồng vui vẻ, mỗi lần gặp mặt đều tạo cảm giác thoải mái thân tình',
  },
  'Bệnh Phù': {
    'Mệnh': 'dễ uể oải khi thiếu ngủ hoặc căng thẳng kéo dài, nhắc ưu tiên nhịp sinh hoạt khoa học',
    'Phụ Mẫu': 'nên quan tâm đều đặn lịch nghỉ ngơi của bậc trưởng bối và tránh để việc nhà quá tải',
    'Phúc Đức': 'cần giữ giấc ngủ đủ và khoảng nghỉ tinh thần để không rơi vào trạng thái chán nản mệt mỏi',
    'Điền Trạch': 'giữ nhà cửa thoáng khí, sạch gọn giúp cả nhà duy trì năng lượng sinh hoạt tích cực',
    'Quan Lộc': 'tránh dồn việc sát hạn gây kiệt sức, nên lập lịch làm việc xen kẽ khoảng nghỉ ngắn đều',
    'Nô Bộc': 'cần cân bằng thời gian hỗ trợ bạn bè, tránh vì cả nể mà làm ảnh hưởng nhịp nghỉ của mình',
    'Thiên Di': 'khi đi công tác hay di chuyển xa cần chuẩn bị kỹ lịch nghỉ ngơi để giữ phong độ ổn định',
    'Tài Bạch': 'tránh làm việc quá sức kéo dài chỉ để tăng thu ngắn hạn, nên giữ nhịp bền bỉ dài lâu',
    'Tử Tức': 'rèn cho con thói quen ngủ sớm, vận động đều và không thức khuya học dồn quá sức',
    'Phu Thê': 'khi một trong hai đang mệt mỏi nên ưu tiên nghỉ ngơi trước rồi mới bàn việc quan trọng',
    'Huynh Đệ': 'anh em quan tâm nhắc nhau giữ nhịp sống điều độ, đỡ đần nhau lúc ai đó quá bận rộn',
  },
  'Quan Phủ': {
    'Mệnh': 'chú trọng quy tắc, giấy tờ và thủ tục rõ ràng, thích làm việc đúng chuẩn hành chính',
    'Phụ Mẫu': 'cha mẹ hoặc cấp trên làm việc quy củ, coi trọng tính minh bạch và kỷ luật gia phong',
    'Phúc Đức': 'yên tâm hơn khi mọi việc lớn nhỏ đều có kế hoạch và giấy tờ minh bạch rõ ràng',
    'Điền Trạch': 'rất cẩn trọng về hồ sơ pháp lý nhà đất, hợp đồng thuê mua và quyền sở hữu minh bạch',
    'Quan Lộc': 'làm việc chuẩn quy trình, lưu trữ hồ sơ đầy đủ giúp giữ vững vị thế và phòng tranh chấp',
    'Nô Bộc': 'hợp tác với cộng sự trên cơ sở hợp đồng, biên bản phân việc rõ ràng thay vì chỉ nói miệng',
    'Thiên Di': 'ra ngoài tuân thủ quy định địa phương và giữ đủ giấy tờ cần thiết để mọi chuyến đi thuận',
    'Tài Bạch': 'quản lý hóa đơn, chứng từ, thuế phí minh bạch giúp bảo vệ thành quả tài chính an toàn',
    'Tử Tức': 'hướng dẫn con tính kỷ luật, giữ lời hứa và làm việc có quy củ từ những việc nhỏ',
    'Phu Thê': 'vợ chồng minh bạch cam kết chung về tài chính và trách nhiệm gia đình để yên tâm lâu dài',
    'Huynh Đệ': 'khi anh em có tài sản hay dự án chung nên lập thỏa thuận rõ ràng để giữ hòa khí bền',
  },
};

const TRANG_SINH_STAR_NAMES: ReadonlySet<string> = new Set([
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
]);

const TRANG_SINH_CAUTION_NAMES: ReadonlySet<string> = new Set([
  'Suy',
  'Bệnh',
  'Tử',
  'Tuyệt',
]);

function normalizeTrangSinhName(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const canonical = trimmed === 'Trường Sinh' ? 'Tràng Sinh' : trimmed;
  return TRANG_SINH_STAR_NAMES.has(canonical) ? canonical : null;
}

function normalizePalaceKey(palaceName: string): string {
  return palaceName === 'Giao Hữu' ? 'Nô Bộc' : palaceName;
}

function buildStarCueVi(
  star: WebStarViewModel,
  palace: WebPalaceViewModel,
  isBorrowed: boolean,
): string {
  const palaceKey = normalizePalaceKey(palace.palaceName);
  const specificCue = PALACE_STAR_SPECIFIC_CUES[star.name]?.[palaceKey];
  const lex = STAR_EVERYDAY_SYMBOLISM[star.name];

  const baseCue =
    specificCue ??
    (palaceKey === 'Phu Thê' && PHU_THE_SHA_CUES[star.name]
      ? PHU_THE_SHA_CUES[star.name]!
      : palaceKey === 'Quan Lộc' || palaceKey === 'Tài Bạch'
        ? `${lex!.workHabitVi} (${lex!.everydayVi})`
        : lex!.everydayVi);

  const anchor = isBorrowed
    ? `Chiếu về cung tại chi ${palace.branchVi} (mượn từ đối cung), ${baseCue}`
    : `Đóng tại chi ${palace.branchVi}, ${baseCue}`;

  const normBr = star.brightness
    ? BRIGHTNESS_NORMALIZE_VI[star.brightness.trim()] ?? star.brightness.trim()
    : null;
  const brShade = normBr ? BRIGHTNESS_SHADE_VI[normBr] : undefined;
  const sihuaNote = star.sihuaTransform ? SIHUA_MODIFIER_VI[star.sihuaTransform] : null;

  let out = anchor;
  if (brShade) {
    out += `; ${brShade}`;
  }
  if (sihuaNote && star.sihuaTransform) {
    out += ` — gặp ${star.sihuaTransform} nên ${sihuaNote}`;
  }
  return `${out}.`;
}

const PALACE_CONTEXT_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'trong tính cách và phản xạ hàng ngày',
  'Phụ Mẫu': 'khi tương tác với cha mẹ hoặc cấp trên',
  'Phúc Đức': 'trong đời sống tinh thần và cách thư giãn',
  'Điền Trạch': 'trong không gian sống và bầu không khí gia đình',
  'Quan Lộc': 'trong nhịp làm việc và xử lý công việc hàng ngày',
  'Nô Bộc': 'khi giao tiếp với bạn bè, đồng nghiệp, cộng sự',
  'Giao Hữu': 'khi giao tiếp với bạn bè, đồng nghiệp, cộng sự',
  'Thiên Di': 'khi ra ngoài xã hội, đi xa hoặc gặp người mới',
  'Tật Ách': 'ở thói quen sinh hoạt và phản ứng cơ thể khi căng thẳng',
  'Tài Bạch': 'trong cách kiếm tiền và thói quen chi tiêu',
  'Tử Tức': 'khi chăm sóc, trao đổi với con cái hoặc thế hệ nhỏ hơn',
  'Phu Thê': 'trong cách trò chuyện và chung sống với người thương',
  'Huynh Đệ': 'khi phối hợp với anh chị em hoặc bạn thân ngang hàng',
};

const SIHUA_MODIFIER_VI: Readonly<Record<string, string>> = {
  'Hóa Lộc': 'mở ra sự hanh thông, thoải mái và thêm lộc duyên',
  'Hóa Quyền': 'tăng thế chủ động, thích tự kiểm soát và quyết nhanh',
  'Hóa Khoa': 'giúp xử lý êm đẹp, có lý lẽ và giữ uy tín',
  'Hóa Kỵ': 'dễ tạo điểm vướng, áp lực tâm lý hoặc lời qua tiếng lại cần khéo tiết chế',
};

export type EverydayCueGroup = 'major' | 'cat' | 'sat';
export type EverydayCueTier = 'major' | 'tier1' | 'tier2' | 'tier3' | 'trang-sinh';

export interface EverydayCueItem {
  readonly starName: string;
  readonly brightness?: string | null;
  readonly sihua?: string | null;
  readonly isMajor: boolean;
  readonly group: EverydayCueGroup;
  readonly tier: EverydayCueTier;
  readonly cueVi: string;
}

export interface PalaceEverydaySummary {
  readonly contextVi: string;
  readonly items: readonly EverydayCueItem[];
  readonly majorItems: readonly EverydayCueItem[];
  readonly catAuxItems: readonly EverydayCueItem[];
  readonly satAuxItems: readonly EverydayCueItem[];
  readonly trangSinhItem: EverydayCueItem | null;
  readonly comboNoteVi: string | null;
}

export interface BuildPalaceEverydayCuesOptions {
  readonly isPhiTinh?: boolean;
}

export function buildPalaceEverydayCues(
  palace: WebPalaceViewModel,
  options?: BuildPalaceEverydayCuesOptions,
): PalaceEverydaySummary | null {
  if (palace.palaceName === 'Tật Ách') return null;
  const isPhiTinh = Boolean(options?.isPhiTinh);
  const contextVi = PALACE_CONTEXT_VI[palace.palaceName] ?? `ở cung ${palace.palaceName}`;
  const isBorrowedMajors = palace.majorStars.length === 0 && palace.borrowedMajorStars.length > 0;
  const activeMajors = palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;

  const seen = new Set<string>();
  const majorItems: EverydayCueItem[] = [];

  for (const s of activeMajors) {
    if (seen.has(s.name)) continue;
    if (!STAR_EVERYDAY_SYMBOLISM[s.name]) continue;
    seen.add(s.name);
    majorItems.push({
      starName: s.name,
      brightness: s.brightness,
      sihua: s.sihuaTransform,
      isMajor: true,
      group: 'major',
      tier: 'major',
      cueVi: buildStarCueVi(s, palace, isBorrowedMajors),
    });
  }

  const candidateMinors: { star: WebStarViewModel; tier: Exclude<EverydayCueTier, 'major'>; prio: number }[] = [];
  for (const s of palace.minorStars) {
    if (isPhiTinh && !PHI_TINH_AUX_STARS.has(s.name)) continue;
    if (STANDALONE_SIHUA_NAMES.has(s.name)) continue;
    const normalizedName = s.name === 'Trường Sinh' ? 'Tràng Sinh' : s.name;
    if (seen.has(normalizedName)) continue;
    if (!STAR_EVERYDAY_SYMBOLISM[normalizedName]) continue;
    seen.add(normalizedName);
    const starObj = normalizedName === s.name ? s : { ...s, name: normalizedName };
    if (TRANG_SINH_STAR_NAMES.has(normalizedName)) {
      candidateMinors.push({ star: starObj, tier: 'trang-sinh', prio: 20 });
    } else {
      const prio = getNotableStarPriority(starObj);
      const tier: Exclude<EverydayCueTier, 'major'> =
        prio >= 100 ? 'tier1' : prio >= 80 ? 'tier2' : 'tier3';
      candidateMinors.push({ star: starObj, tier, prio });
    }
  }

  let synthesizedTrangSinh: WebStarViewModel | null = null;
  if (!isPhiTinh) {
    const trangSinhName = normalizeTrangSinhName(palace.trangSinhLabel);
    if (trangSinhName && !seen.has(trangSinhName) && STAR_EVERYDAY_SYMBOLISM[trangSinhName]) {
      seen.add(trangSinhName);
      synthesizedTrangSinh = {
        name: trangSinhName,
        isMajor: false,
        elementVi: getStarElement(trangSinhName, palace.branchIndex),
        brightness: null,
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      };
      candidateMinors.push({ star: synthesizedTrangSinh, tier: 'trang-sinh', prio: 20 });
    }
  }

  // Structured tiered ordering (Tier 1 -> Tier 2 -> Tier 3 -> Vòng Tràng Sinh) with ZERO silent dropping.
  const orderedMinors = candidateMinors
    .map((entry, idx) => ({ ...entry, idx }))
    .sort((a, b) => b.prio - a.prio || a.idx - b.idx);

  const catAuxItems: EverydayCueItem[] = [];
  const satAuxItems: EverydayCueItem[] = [];
  let trangSinhItem: EverydayCueItem | null = null;

  for (const { star: s, tier } of orderedMinors) {
    const isSat =
      SAT_CUE_STAR_NAMES.has(s.name) ||
      TRANG_SINH_CAUTION_NAMES.has(s.name) ||
      s.sihuaTransform === 'Hóa Kỵ';
    const item: EverydayCueItem = {
      starName: s.name,
      brightness: s.brightness,
      sihua: s.sihuaTransform,
      isMajor: false,
      group: isSat ? 'sat' : 'cat',
      tier,
      cueVi: buildStarCueVi(s, palace, false),
    };
    if (tier === 'trang-sinh' && !trangSinhItem) {
      trangSinhItem = item;
    }
    if (isSat) {
      satAuxItems.push(item);
    } else {
      catAuxItems.push(item);
    }
  }

  const items: EverydayCueItem[] = [...majorItems, ...catAuxItems, ...satAuxItems];
  if (items.length === 0) return null;

  const activeMinorsForCombos = isPhiTinh
    ? palace.minorStars.filter((s) => PHI_TINH_AUX_STARS.has(s.name))
    : [
        ...palace.minorStars,
        ...(synthesizedTrangSinh ? [synthesizedTrangSinh] : []),
      ];
  const allStars = [...activeMajors, ...activeMinorsForCombos];
  const starNames = new Set(
    allStars.map((s) => (s.name === 'Trường Sinh' ? 'Tràng Sinh' : s.name)),
  );
  const hasHoaLoc = allStars.some((s) => s.sihuaTransform === 'Hóa Lộc');
  const combos: string[] = [];

  if (starNames.has('Hồng Loan') && (starNames.has('Đào Hoa') || starNames.has('Thiên Hỷ'))) {
    const mate = starNames.has('Đào Hoa') && starNames.has('Thiên Hỷ')
      ? 'Đào Hoa – Thiên Hỷ'
      : starNames.has('Đào Hoa')
        ? 'Đào Hoa'
        : 'Thiên Hỷ';
    combos.push(`Tổ hợp Hồng Loan + ${mate}: nhân duyên và tin vui giao tiếp vượng sắc, dễ tạo thiện cảm ấm áp.`);
  }
  if (starNames.has('Văn Xương') && starNames.has('Văn Khúc')) {
    combos.push('Tổ hợp Xương – Khúc đồng hội: văn chương, ngôn từ và khả năng diễn đạt tinh tế bổ trợ rõ rệt.');
  }
  if (starNames.has('Tả Phụ') && starNames.has('Hữu Bật')) {
    combos.push('Tổ hợp Tả – Hữu phò tá: dễ có người kề vai hỗ trợ cả mặt công khai lẫn hậu trường.');
  }
  if (starNames.has('Thiên Khôi') && starNames.has('Thiên Việt')) {
    combos.push('Tổ hợp Khôi – Việt lưỡng quý: hay gặp quý nhân nâng đỡ cả trực tiếp lẫn qua mối quen.');
  }
  if (starNames.has('Lộc Tồn') && hasHoaLoc) {
    combos.push('Tổ hợp Song Lộc (Lộc Tồn + Hóa Lộc): tài lộc và nguồn tích lũy song hành, tạo nền vật chất vững.');
  }
  if (starNames.has('Long Trì') && starNames.has('Phượng Các')) {
    combos.push('Tổ hợp Long – Phượng: gu thẩm mỹ, phong thái chỉn chu và nét thanh nhã nâng tầm uy tín.');
  }
  if (starNames.has('Cô Thần') && starNames.has('Quả Tú')) {
    combos.push('Tổ hợp Cô – Quả: đề cao không gian riêng tư và tự lập, nên chủ động mở lòng sẻ chia nhiều hơn.');
  }
  if (starNames.has('Địa Không') && starNames.has('Địa Kiếp')) {
    combos.push('Tổ hợp Không – Kiếp đồng hội: tư duy táo bạo đột phá nhưng biến động nhanh, cần dự phòng chắc chắn.');
  }
  if (starNames.has('Kình Dương') && starNames.has('Đà La')) {
    combos.push('Tổ hợp Kình – Đà giáp/hội: sức ép tranh chấp và trì hoãn đan xen, cần giữ nhịp điềm tĩnh dứt khoát.');
  }
  if (starNames.has('Mộc Dục') && starNames.has('Đà La')) {
    combos.push('Tổ hợp Mộc Dục + Đà La: dễ nấn ná, chăm chút kỹ hoặc kéo dài thời gian cho sinh hoạt cá nhân/chỉnh trang.');
  }
  if (starNames.has('Cự Môn') && allStars.some((s) => s.name === 'Cự Môn' && s.sihuaTransform === 'Hóa Kỵ')) {
    combos.push('Tổ hợp Cự Môn Hóa Kỵ: rất dễ phát sinh khẩu thiệt, cằn nhằn hoặc hiểu lầm nếu tranh luận lúc đang vội.');
  }
  if (starNames.has('Tang Môn') && starNames.has('Bạch Hổ')) {
    combos.push('Tổ hợp Tang Môn + Bạch Hổ: bầu không khí dễ căng thẳng hoặc nặng lo âu nếu dồn nén áp lực quá lâu.');
  }
  if (starNames.has('Thiên Mã') && (starNames.has('Lộc Tồn') || hasHoaLoc)) {
    combos.push('Tổ hợp Lộc Mã giao trì: càng chủ động đi lại, đổi mới môi trường hoặc giao thương càng dễ bật ra cơ hội.');
  }

  return {
    contextVi,
    items,
    majorItems,
    catAuxItems,
    satAuxItems,
    trangSinhItem,
    comboNoteVi: combos.length > 0 ? combos.join(' ') : null,
  };
}
