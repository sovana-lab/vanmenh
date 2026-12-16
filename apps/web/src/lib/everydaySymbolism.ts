import type { WebPalaceViewModel } from '../types/viewModels';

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

export interface EverydayCueItem {
  readonly starName: string;
  readonly sihua?: string | null;
  readonly cueVi: string;
}

export interface PalaceEverydaySummary {
  readonly contextVi: string;
  readonly items: readonly EverydayCueItem[];
  readonly comboNoteVi: string | null;
}

export function buildPalaceEverydayCues(palace: WebPalaceViewModel): PalaceEverydaySummary | null {
  const contextVi = PALACE_CONTEXT_VI[palace.palaceName] ?? `ở cung ${palace.palaceName}`;
  const activeMajors = palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;
  const allStars = [...activeMajors, ...palace.minorStars];

  const seen = new Set<string>();
  const items: EverydayCueItem[] = [];

  for (const s of allStars) {
    if (seen.has(s.name)) continue;
    const lex = STAR_EVERYDAY_SYMBOLISM[s.name];
    if (!lex) continue;
    seen.add(s.name);

    const sihuaNote = s.sihuaTransform ? SIHUA_MODIFIER_VI[s.sihuaTransform] : null;
    const baseCue = palace.palaceName === 'Phu Thê' && PHU_THE_SHA_CUES[s.name]
      ? PHU_THE_SHA_CUES[s.name]
      : palace.palaceName === 'Quan Lộc' || palace.palaceName === 'Tài Bạch'
        ? `${lex.workHabitVi} (${lex.everydayVi})`
        : lex.everydayVi;
    const cueVi = sihuaNote ? `${baseCue} — gặp ${s.sihuaTransform} nên ${sihuaNote}.` : `${baseCue}.`;

    items.push({
      starName: s.name,
      sihua: s.sihuaTransform,
      cueVi,
    });
    if (items.length >= 4) break;
  }

  if (items.length === 0) return null;

  const starNames = new Set(allStars.map((s) => s.name));
  let comboNoteVi: string | null = null;
  if (starNames.has('Mộc Dục') && starNames.has('Đà La')) {
    comboNoteVi = 'Tổ hợp Mộc Dục + Đà La: dễ nấn ná, chăm chút kỹ hoặc kéo dài thời gian cho sinh hoạt cá nhân/chỉnh trang.';
  } else if (starNames.has('Cự Môn') && allStars.some((s) => s.name === 'Cự Môn' && s.sihuaTransform === 'Hóa Kỵ')) {
    comboNoteVi = 'Tổ hợp Cự Môn Hóa Kỵ: rất dễ phát sinh khẩu thiệt, cằn nhằn hoặc hiểu lầm nếu tranh luận lúc đang vội.';
  } else if (starNames.has('Tang Môn') && starNames.has('Bạch Hổ')) {
    comboNoteVi = 'Tổ hợp Tang Môn + Bạch Hổ: bầu không khí dễ căng thẳng hoặc nặng lo âu nếu dồn nén áp lực quá lâu.';
  } else if (starNames.has('Thiên Mã') && (starNames.has('Lộc Tồn') || allStars.some((s) => s.sihuaTransform === 'Hóa Lộc'))) {
    comboNoteVi = 'Tổ hợp Lộc Mã giao trì: càng chủ động đi lại, đổi mới môi trường hoặc giao thương càng dễ bật ra cơ hội.';
  }

  return { contextVi, items, comboNoteVi };
}
