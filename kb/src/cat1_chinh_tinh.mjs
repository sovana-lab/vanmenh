/**
 * Category 1: 14 Chính Tinh × 8 Cung Trọng Yếu × Miếu/Vượng vs Hãm/Bình (168 Rules)
 * 100% Clean-Room Scholarly Synthesis from Public-Domain Classics:
 * - Tử Vi Đẩu Số Toàn Thư (Chư Tinh Vấn Đáp Luận)
 * - Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang)
 * - Tử Vi Nghiệm Lý (Cụ Thiên Lương)
 */

const PALACE_META = {
  'Mệnh': { domain: 'menh', sourceSection: 'Luận Cung Mệnh' },
  'Quan Lộc': { domain: 'quan', sourceSection: 'Luận Cung Quan Lộc' },
  'Tài Bạch': { domain: 'tai', sourceSection: 'Luận Cung Tài Bạch' },
  'Phu Thê': { domain: 'phu_the', sourceSection: 'Luận Cung Phu Thê' },
  'Điền Trạch': { domain: 'dien', sourceSection: 'Luận Cung Điền Trạch' },
  'Phúc Đức': { domain: 'phuc', sourceSection: 'Luận Cung Phúc Đức' },
  'Thiên Di': { domain: 'thien_di', sourceSection: 'Luận Cung Thiên Di' },
  'Tật Ách': { domain: 'tat_ach', sourceSection: 'Luận Cung Tật Ách' },
};

/**
 * Note on astronomical reachability in Nam Phái & Toàn Thư:
 * - Tử Vi and Thiên Phủ never fall into "Hãm" in classical tables (lowest is "Bình" / "Đắc" or meeting Tuần/Triệt).
 * - All other 12 major stars possess true "Hãm" placements in Nam Phái.
 */
const STAR_PROFILES = [
  {
    star: 'Tử Vi',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'BINH_OR_KHONG',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Đế Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Tử Vi miếu vượng tọa Mệnh biểu trưng khí chất điềm đạm, tư duy hệ thống và năng lực cầm trịch tổ chức tự nhiên.',
        brightAdvice: 'Phát huy vai trò điều phối chiến lược, song cần lắng nghe phản biện từ cấp dưới để tránh chủ quan duy ý chí.',
        dimClaim: 'Tử Vi ở thế bình hòa tại Mệnh khiến tâm thế lãnh đạo thiếu lực nâng đỡ đồng bộ, dễ rơi vào cảnh tự lực gánh vác nhiều việc.',
        dimAdvice: 'Chủ động xây dựng liên minh chuyên môn vững chắc thay vì ôm đồm quyết định đơn độc.',
      },
      'Quan Lộc': {
        brightClaim: 'Đế tinh đắc vị tại Quan Lộc chủ về lộ trình sự nghiệp gắn liền với vị trí quản trị, hoạch định chính sách hoặc điều hành độc lập.',
        brightAdvice: 'Tập trung chuẩn hóa quy trình và đào tạo đội ngũ kế cận để mở rộng quy mô ảnh hưởng bền vững.',
        dimClaim: 'Tử Vi bình hòa cư Quan Lộc cho thấy danh vị bề ngoài ổn định nhưng quyền thực thi dễ bị phân tán hoặc thiếu trợ lực đầu ngành.',
        dimAdvice: 'Nên chọn một lĩnh vực chuyên sâu làm mũi nhọn thay vì dàn trải sang nhiều mảng quản lý cùng lúc.',
      },
      'Tài Bạch': {
        brightClaim: 'Tử Vi miếu vượng thủ Tài Bạch mang lại nguồn tài chính chính thống, tích lũy nhờ uy tín thương hiệu và vị thế điều hành.',
        brightAdvice: 'Ưu tiên phân bổ vốn vào tài sản dài hạn và các kênh đầu tư minh bạch có dòng tiền ổn định.',
        dimClaim: 'Tử Vi bình hòa tại Tài Bạch phản ánh thói quen chi tiêu trọng thể diện, dòng tiền vào đều nhưng khó kết dư lớn nếu thiếu kỷ luật.',
        dimAdvice: 'Thiết lập ngân sách dự phòng tách biệt hoàn toàn giữa chi phí đại diện xã giao và quỹ tích sản cá nhân.',
      },
      'Phu Thê': {
        brightClaim: 'Tử Vi sáng sủa tại Phu Thê cho thấy người phối ngẫu có tự trọng cao, bản lĩnh vững vàng và có xu hướng quán xuyến đại cục gia đình.',
        brightAdvice: 'Duy trì sự tôn trọng không gian quyết định riêng của nhau, tránh biến đối thoại gia đình thành sự phân định thắng thua.',
        dimClaim: 'Tử Vi bình hòa cư Phu Thê báo hiệu cả hai đều giữ cái tôi nguyên tắc, dễ phát sinh khoảng cách ngầm nếu thiếu sự mềm mỏng.',
        dimAdvice: 'Thực hành chia sẻ vai trò theo thế mạnh từng người và chủ động nhường nhịn trong sinh hoạt thường nhật.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Tử Vi miếu vượng nhập Điền Trạch chủ về cơ ngơi khang trang, ưa chọn nơi ở cao ráo, an ninh và giữ giá trị bền vững theo thời gian.',
        advice: 'Khi đầu tư bất động sản nên ưu tiên pháp lý chuẩn chỉnh và hạ tầng quy hoạch trung tâm hơn là chạy theo sóng đầu cơ vùng ven.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Tử Vi đắc địa tại Phúc Đức biểu thị nền tảng gia phong nề nếp, nội tâm có điểm tựa đạo lý vững vàng trước biến động.',
        advice: 'Duy trì kết nối truyền thống gia tộc và bồi đắp uy tín cộng đồng để củng cố phúc ấm lâu dài.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Tử Vi sáng tại Thiên Di giúp đương số ra ngoài dễ tiếp xúc giới chuyên gia, người có vị thế xã hội và mở rộng tầm nhìn lớn.',
        advice: 'Mạnh dạn bước vào các môi trường cạnh tranh chuẩn mực cao để kích hoạt tối đa mạng lưới quý nhân.',
      },
      'Tật Ách': {
        polarity: 'TRUNG',
        mode: 'DIM_TAT',
        claim: 'Tử Vi bình hòa tại Tật Ách thuộc hành Thổ, nhắc nhở cơ địa dễ chịu áp lực lên hệ tiêu hóa, dạ dày và căng thẳng thần kinh do lo nghĩ đại cục.',
        advice: 'Giữ nhịp ăn uống đúng giờ, giảm tải áp lực kiểm soát và duy trì vận động nhẹ nhàng sau bữa ăn.',
      },
    },
  },
  {
    star: 'Thiên Cơ',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Thiện Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Thiên Cơ miếu vượng thủ Mệnh phú cho trí tuệ mẫn tiệp, khả năng phân tích cấu trúc sắc bén và thích ứng nhanh với biến chuyển thời cuộc.',
        brightAdvice: 'Neo giữ các ý tưởng sáng tạo vào lộ trình thực thi cụ thể để biến tư duy chiến lược thành thành quả hữu hình.',
        dimClaim: 'Thiên Cơ hãm địa tại Mệnh khiến tâm trí vận hành quá tải, dễ phân tâm giữa nhiều phương án và thay đổi định hướng sớm.',
        dimAdvice: 'Áp dụng nguyên tắc hoàn tất từng mục tiêu cốt lõi trước khi mở dự án mới và duy trì thói quen ghi chép quyết định.',
      },
      'Quan Lộc': {
        brightClaim: 'Thiên Cơ đắc vị ở Quan Lộc rất hợp với công việc tham mưu, kỹ thuật, công nghệ, hoạch định kế hoạch và tối ưu hóa vận hành.',
        brightAdvice: 'Xây dựng vị thế chuyên gia giải quyết bài toán phức tạp hoặc cố vấn chiến lược cho tổ chức.',
        dimClaim: 'Thiên Cơ hãm địa cư Quan Lộc báo hiệu đường nghề dễ dịch chuyển nhiều lần, làm việc trí óc cường độ cao nhưng dễ thiếu tính kế thừa.',
        dimAdvice: 'Tích lũy chứng chỉ hoặc kỹ năng lõi có tính liên thông cao để mỗi lần chuyển đổi đều nâng bậc giá trị.',
      },
      'Tài Bạch': {
        brightClaim: 'Thiên Cơ miếu vượng tại Tài Bạch tạo dòng tiền linh hoạt từ tri thức, giải pháp chuyên môn và khả năng nắm bắt nhịp thị trường.',
        brightAdvice: 'Tái đầu tư lợi nhuận từ hoạt động chuyên môn vào các tài sản ít biến động để giữ thành quả.',
        dimClaim: 'Thiên Cơ hãm tại Tài Bạch chủ về dòng vốn luân chuyển nhanh, dễ hao hụt do xoay vòng ngắn hạn hoặc tính toán quá chi tiết mà lỡ nhịp lớn.',
        dimAdvice: 'Tránh giao dịch đòn bẩy ngắn hạn theo cảm xúc; nên tự động hóa tỷ lệ tiết kiệm cố định hàng tháng.',
      },
      'Phu Thê': {
        brightClaim: 'Thiên Cơ sáng tại Phu Thê biểu trưng bạn đời thông tuệ, giàu lòng thấu cảm và biết linh hoạt tháo gỡ vướng mắc trong đời sống chung.',
        brightAdvice: 'Nuôi dưỡng đời sống tinh thần qua các cuộc trò chuyện chiều sâu và học hỏi tri thức mới cùng nhau.',
        dimClaim: 'Thiên Cơ hãm cư Phu Thê dễ làm nảy sinh tâm lý suy diễn, nhạy cảm quá mức trước lời nói vô tình của người bạn đời.',
        dimAdvice: 'Trao đổi thẳng thắn bằng nhu cầu cụ thể thay vì giữ suy nghĩ trong lòng rồi tự tạo áp lực.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Cơ miếu vượng tại Điền Trạch cho thấy tư duy sắp xếp không gian sống thông minh, thường cải tạo hoặc nâng cấp nơi ở hợp công năng.',
        advice: 'Phù hợp đầu tư bất động sản gắn với tiện ích công nghệ, giao thông kết nối hoặc khai thác cho thuê linh hoạt.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Cơ miếu vượng cư Phúc Đức biểu hiện đời sống nội tâm hiếu học, trọng nhân nghĩa và luôn tìm kiếm sự tiến bộ tinh thần.',
        advice: 'Dành thời gian tĩnh tâm đọc sách, thiền định để cân bằng tốc độ vận động không ngừng của trí não.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thiên Cơ đắc địa ở Thiên Di chủ về càng đi xa, thay đổi môi trường hoặc giao lưu liên ngành càng nảy sinh nhiều cơ hội phát triển.',
        advice: 'Tận dụng các chuyến công tác, hội thảo chuyên môn và môi trường số hóa để mở rộng biên độ sự nghiệp.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Thiên Cơ hãm tại Tật Ách thuộc Âm Mộc, cảnh báo cơ địa dễ mất ngủ, mỏi cơ gân cổ vai gáy và suy nhược thần kinh khi làm việc trí óc kéo dài.',
        advice: 'Ngắt thiết bị điện tử tối thiểu một giờ trước giấc ngủ và duy trì các bài tập giãn cơ, dưỡng khí cho tạng Can.',
      },
    },
  },
  {
    star: 'Thái Dương',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Nhật Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Thái Dương miếu vượng tọa Mệnh tỏa khí chất quang minh, chính trực, giàu nhiệt huyết cống hiến và có sức lan tỏa mạnh trước công chúng.',
        brightAdvice: 'Biến tinh thần trách nhiệm xã hội thành uy tín cá nhân dài hạn, đồng thời học cách phân quyền để bảo toàn năng lượng.',
        dimClaim: 'Thái Dương hãm địa tại Mệnh phản ánh nội lực âm thầm nỗ lực nhiều nhưng giai đoạn đầu ít được ghi nhận tương xứng, dễ hao tâm vì việc chung.',
        dimAdvice: 'Kiên định xây dựng thực lực chuyên môn bền bỉ, chọn môi trường đánh giá bằng kết quả định lượng thay vì hình thức.',
      },
      'Quan Lộc': {
        brightClaim: 'Nhật tinh rực sáng ở Quan Lộc chủ về danh tiếng nghề nghiệp vươn xa, thuận lợi trong ngoại giao, truyền thông, học thuật và quản trị công.',
        brightAdvice: 'Ưu tiên minh bạch hóa tiêu chuẩn công việc và xây dựng thương hiệu nghề nghiệp gắn với giá trị cộng đồng.',
        dimClaim: 'Thái Dương hãm cư Quan Lộc báo hiệu công việc hay phải gánh phần khó ở hậu trường, dễ đổi hướng hoặc vất vả buổi đầu lập nghiệp.',
        dimAdvice: 'Hợp tác cùng đối tác có thế mạnh vận hành chi tiết và kiên nhẫn tích lũy uy tín qua từng cột mốc trung hạn.',
      },
      'Tài Bạch': {
        brightClaim: 'Thái Dương miếu vượng tại Tài Bạch cho thấy tài lộc đến sau danh tiếng; càng tạo dựng giá trị rộng rãi thì nguồn thu càng dồi dào.',
        brightAdvice: 'Đầu tư vào uy tín sản phẩm và mạng lưới khách hàng dài hạn hơn là tối ưu lợi nhuận ngắn hạn.',
        dimClaim: 'Thái Dương hãm địa thủ Tài Bạch cảnh báo xu hướng hào phóng quá mức vì nghĩa tình, dễ chi hộ hoặc gánh chi phí cho tập thể.',
        dimAdvice: 'Rạch ròi nguyên tắc tài chính trong hợp tác với người quen và lập quỹ từ thiện/hỗ trợ trong hạn mức cố định.',
      },
      'Phu Thê': {
        brightClaim: 'Thái Dương sáng tại Phu Thê biểu trưng người bạn đời rộng lượng, thẳng thắn, có trách nhiệm xã hội và là chỗ dựa minh bạch cho gia đình.',
        brightAdvice: 'Trân trọng và khích lệ đóng góp của bạn đời, tránh để công việc bên ngoài cuốn trôi thời gian gắn kết riêng tư.',
        dimClaim: 'Thái Dương hãm tại Phu Thê dễ tạo cảm giác một bên gồng gánh nhiều mà ít lời chia sẻ, làm giảm sự ấm áp trong giao tiếp vợ chồng.',
        dimAdvice: 'Chủ động bày tỏ sự ghi nhận bằng lời nói rõ ràng và thống nhất lịch sinh hoạt chung hàng tuần.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thái Dương miếu vượng cư Điền Trạch hợp không gian sống thoáng đãng, đón ánh sáng tự nhiên tốt, gia đạo cởi mở hiếu khách.',
        advice: 'Ưu tiên hướng nhà thông gió, đủ nắng sớm để kích hoạt sinh khí và sức khỏe tinh thần cho cả gia đình.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Nhật tinh đắc địa tại Phúc Đức chủ về tâm tính độ lượng, hay giúp người nên thường gặp quý nhân hóa giải lúc ngặt nghèo.',
        advice: 'Tiếp tục gieo giá trị tri thức và sự tử tế minh bạch, xem đó là tài sản tinh thần bền vững nhất.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thái Dương sáng ở Thiên Di là dấu hiệu phát triển mạnh khi vươn ra thị trường rộng, làm việc quốc tế hoặc xuất hiện trước công luận.',
        advice: 'Chủ động đại diện tổ chức đối ngoại hoặc mở rộng hoạt động sang các trung tâm kinh tế lớn.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Thái Dương hãm tại Tật Ách thuộc Dương Hỏa suy, cần lưu tâm thị lực, huyết áp, hệ tim mạch và chứng đau nửa đầu khi thiếu ngủ.',
        advice: 'Khám mắt và tim mạch định kỳ, bảo vệ mắt trước ánh sáng xanh và duy trì giấc ngủ trưa ngắn để hồi phục dương khí.',
      },
    },
  },
  {
    star: 'Vũ Khúc',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Chính Tài Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Vũ Khúc miếu vượng tọa Mệnh rèn đúc bản lĩnh quyết đoán, thực tế, kỷ luật cao và năng lực tổ chức thực thi đến cùng.',
        brightAdvice: 'Bổ sung nghệ thuật lắng nghe mềm mỏng và tư duy nhân văn để cân bằng nét cứng cỏi của hành Kim.',
        dimClaim: 'Vũ Khúc hãm địa tại Mệnh khiến tính cách dễ khắt khe với bản thân và người xung quanh, tự chịu áp lực cô đơn trên đường lập thân.',
        dimAdvice: 'Giảm tâm lý cầu toàn cực đoan, cho phép bản thân nghỉ ngơi và mở lòng đón nhận sự hỗ trợ tinh thần.',
      },
      'Quan Lộc': {
        brightClaim: 'Vũ Khúc đắc vị ở Quan Lộc đặc biệt đắc lực trong tài chính, ngân hàng, kiểm toán, kỹ thuật cơ khí, vận hành chuỗi cung ứng và quản trị hiệu suất.',
        brightAdvice: 'Thiết lập hệ thống chỉ số đo lường minh bạch để phát huy trọn vẹn sở trường thực thi chuẩn xác.',
        dimClaim: 'Vũ Khúc hãm cư Quan Lộc cảnh báo công việc nhiều áp lực chỉ tiêu nặng nề, dễ va chạm quy tắc nếu thiếu khéo léo trong phối hợp.',
        dimAdvice: 'Rèn kỹ năng đàm phán hài hòa lợi ích và tuân thủ chặt chẽ quy chuẩn pháp lý nghề nghiệp.',
      },
      'Tài Bạch': {
        brightClaim: 'Chính Tài tinh Vũ Khúc miếu vượng nhập Tài Bạch chủ về năng lực tạo dòng tiền thực chất, quản trị vốn sắc bén và tích sản vững chắc.',
        brightAdvice: 'Phối hợp giữa tích lũy tài sản cốt lõi và tái đầu tư vào hoạt động sản xuất kinh doanh tạo giá trị thực.',
        dimClaim: 'Vũ Khúc hãm tại Tài Bạch báo hiệu chu kỳ vốn thăng trầm mạnh nếu nôn nóng mở rộng quy mô khi thanh khoản chưa dày.',
        dimAdvice: 'Tuyệt đối kiểm soát tỷ lệ nợ vay và luôn giữ quỹ dự phòng thanh khoản tối thiểu sáu tháng vận hành.',
      },
      'Phu Thê': {
        brightClaim: 'Vũ Khúc sáng ở Phu Thê cho thấy bạn đời thực tế, sòng phẳng, có năng lực kinh tế độc lập và cùng chung sức gây dựng cơ nghiệp.',
        brightAdvice: 'Thêm sự lãng mạn và lời hỏi thăm dịu dàng để hôn nhân không bị khô khan bởi nhịp công việc bận rộn.',
        dimClaim: 'Vũ Khúc hãm cư Phu Thê dễ mang sự rạch ròi lý tính vào đời sống tình cảm, khiến hai người khó mở lời khi có tổn thương.',
        dimAdvice: 'Ưu tiên kết hôn khi cả hai đã trưởng thành về cảm xúc và thống nhất rõ nguyên tắc tài chính chung - riêng từ đầu.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Vũ Khúc miếu vượng thủ Điền Trạch biểu trưng khả năng nắm giữ bất động sản thương mại, kho bãi hoặc tài sản tạo dòng tiền đều đặn.',
        advice: 'Đánh giá tài sản dựa trên tỷ suất khai thác thực tế và kết cấu công trình bền vững.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Vũ Khúc đắc địa tại Phúc Đức phản ánh tinh thần tự lập cao, tìm thấy sự an tâm khi tự chủ được kinh tế và trách nhiệm gia đình.',
        advice: 'Học cách buông bớt toan tính công việc trong giờ nghỉ để nuôi dưỡng sự thư thái nội tâm.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Vũ Khúc sáng tại Thiên Di giúp đương số nhạy bén nắm bắt cơ hội thương mại và khẳng định năng lực thực chiến ở thị trường bên ngoài.',
        advice: 'Phát triển mạng lưới đối tác dựa trên chữ tín thực thi và cam kết đúng hạn.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Vũ Khúc hãm tại Tật Ách thuộc Âm Kim, lưu ý hệ hô hấp, phổi, xoang mũi họng và nguy cơ va chạm xương khớp khi vận động mạnh.',
        advice: 'Giữ ấm đường hô hấp khi giao mùa, tập hít thở sâu và chú trọng khởi động kỹ trước khi rèn luyện thể lực.',
      },
    },
  },
  {
    star: 'Thiên Đồng',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Phúc Tinh Thiên Đồng',
    core: {
      'Mệnh': {
        brightClaim: 'Thiên Đồng miếu vượng tọa Mệnh mang tâm hồn nhân hậu, ôn hòa, giàu thẩm mỹ văn hóa và khả năng tái tạo năng lượng sau thử thách.',
        brightAdvice: 'Đặt ra các cột mốc kỷ luật rõ ràng để biến sự linh hoạt dễ mến thành đà tiến sự nghiệp bền bỉ.',
        dimClaim: 'Thiên Đồng hãm địa tại Mệnh dễ sinh tâm lý ngại va chạm, hay trì hoãn quyết định khó hoặc thay đổi sở thích theo cảm hứng.',
        dimAdvice: 'Chọn môi trường làm việc có nhịp kỷ luật ngoại vi rõ ràng để khắc phục sức ỳ ban đầu.',
      },
      'Quan Lộc': {
        brightClaim: 'Thiên Đồng sáng ở Quan Lộc thuận lợi cho dịch vụ chăm sóc khách hàng, giáo dục, văn hóa nghệ thuật, ẩm thực, du lịch và điều phối nhân sự.',
        brightAdvice: 'Khởi dựng sự nghiệp từ những lĩnh vực nâng cao chất lượng sống và gắn kết con người.',
        dimClaim: 'Thiên Đồng hãm cư Quan Lộc báo hiệu giai đoạn đầu sự nghiệp thường tự tay làm lại từ đầu hoặc đổi nghề mới tìm thấy chỗ đứng.',
        dimAdvice: 'Chấp nhận giai đoạn rèn giũa thực tế như bước tích lũy kinh nghiệm đa ngành quý giá.',
      },
      'Tài Bạch': {
        brightClaim: 'Thiên Đồng miếu vượng nhập Tài Bạch chủ về tay trắng dựng nên tích lũy nhờ uy tín thân thiện và lộc tự nhiên từ dịch vụ giá trị.',
        brightAdvice: 'Xây dựng nguồn thu định kỳ (recurring revenue) thay vì phụ thuộc vào các thương vụ ngẫu hứng.',
        dimClaim: 'Thiên Đồng hãm tại Tài Bạch phản ánh thói quen chi tiêu theo cảm xúc tận hưởng, tiền đến rồi đi nhanh nếu thiếu kế hoạch tích sản.',
        dimAdvice: 'Chuyển ngay một phần thu nhập sang kênh tiết kiệm kỳ hạn ngay khi nhận lương hoặc doanh thu.',
      },
      'Phu Thê': {
        brightClaim: 'Thiên Đồng miếu vượng ở Phu Thê đem lại không khí gia đình ấm áp, bạn đời trẻ trung, bao dung và biết nhường nhịn giữ hòa khí.',
        brightAdvice: 'Cùng nhau chia sẻ trách nhiệm thực tế về tài chính và con cái để tổ ấm vừa vui vẻ vừa vững chãi.',
        dimClaim: 'Thiên Đồng hãm cư Phu Thê cảnh báo cảm xúc tình cảm dễ dao động, thiếu sự dứt khoát khi cần giải quyết bất đồng căn bản.',
        dimAdvice: 'Thiết lập các thỏa thuận gia đình rõ ràng thay vì né tránh vấn đề vì sợ mất lòng tạm thời.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Đồng miếu vượng tại Điền Trạch chủ về tự tay gây dựng nhà cửa từ nhỏ đến lớn, không gian sống yên bình gần gũi thiên nhiên.',
        advice: 'Tích lũy bất động sản từng bước vững chắc theo khả năng tài chính thực, tránh vay quá sức.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Phúc tinh Thiên Đồng đắc vị ở Phúc Đức là dấu hiệu nội tâm biết đủ, giàu lòng vị tha và được hưởng phúc lành tinh thần.',
        advice: 'Duy trì lối sống điều độ và lan tỏa năng lượng tích cực đến người thân quanh mình.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thiên Đồng đắc địa cư Thiên Di giúp ra ngoài dễ tạo thiện cảm, đi đâu cũng kết giao được bằng hữu chân thành nâng đỡ.',
        advice: 'Mở rộng hợp tác cộng đồng nhưng vẫn giữ ranh giới cam kết bằng văn bản chuyên nghiệp.',
      },
      'Tật Ách': {
        polarity: 'TRUNG',
        mode: 'DIM_TAT',
        claim: 'Thiên Đồng hãm tại Tật Ách thuộc Dương Thủy + Phúc tinh ăn uống, cần chú ý hệ tiết niệu, thận - bàng quang và rối loạn chuyển hóa do thừa dinh dưỡng.',
        advice: 'Kiểm soát lượng đường và muối trong khẩu phần, uống đủ nước ấm và duy trì vận động hiếu khí đều đặn.',
      },
    },
  },
  {
    star: 'Liêm Trinh',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Thanh Liêm Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Liêm Trinh miếu vượng tọa Mệnh thể hiện phong thái chính trực, nguyên tắc kỷ cương nghiêm cẩn kết hợp sức hút cá tính sắc sảo.',
        brightAdvice: 'Phát huy bản lĩnh giữ chuẩn mực đạo đức nghề nghiệp, đồng thời tiết chế sự nóng nảy khi đối diện sai sót của người khác.',
        dimClaim: 'Liêm Trinh hãm địa tại Mệnh tạo xung lực cảm xúc mãnh liệt bên trong vẻ ngoài cứng rắn, dễ căng thẳng vì tự đặt rào cản khắt khe.',
        dimAdvice: 'Thực hành quản trị cảm xúc và chuyển hóa năng lượng cạnh tranh sang sáng tạo nghệ thuật hoặc kỷ luật thể thao.',
      },
      'Quan Lộc': {
        brightClaim: 'Liêm Trinh đắc vị tại Quan Lộc rất mạnh về pháp chế, kiểm soát nội bộ, hành chính công, quản trị rủi ro và công nghệ chính xác.',
        brightAdvice: 'Đảm nhận những vị trí đòi hỏi tính liêm chính, bảo mật cao và quy trình kiểm chuẩn chặt chẽ.',
        dimClaim: 'Liêm Trinh hãm cư Quan Lộc nhắc nhở cẩn trọng thủ tục giấy tờ, hợp đồng và quy định hành chính để tránh vướng tranh chấp nghề nghiệp.',
        dimAdvice: 'Mọi giao kết công việc đều phải rà soát điều khoản pháp lý kỹ lưỡng và lưu trữ hồ sơ minh bạch.',
      },
      'Tài Bạch': {
        brightClaim: 'Liêm Trinh miếu vượng ở Tài Bạch giúp kiếm tiền bằng năng lực chuyên môn sắc bén, thương thảo rõ ràng và giữ kỷ luật hợp đồng.',
        brightAdvice: 'Tập trung vào các mô hình kinh doanh tuân thủ pháp luật chặt chẽ để bảo vệ thành quả tài chính lâu dài.',
        dimClaim: 'Liêm Trinh hãm tại Tài Bạch cảnh báo rủi ro hao tài do tranh chấp điều khoản hoặc quyết định đầu tư trong lúc tâm lý bức bối.',
        dimAdvice: 'Tránh hùn hạp mập mờ công nợ và tuyệt đối không tham gia các kênh đầu tư có vùng xám pháp lý.',
      },
      'Phu Thê': {
        brightClaim: 'Liêm Trinh sáng tại Phu Thê cho thấy tình cảm vợ chồng sâu sắc, trọng sự chung thủy và tôn trọng phẩm giá của nhau.',
        brightAdvice: 'Giảm bớt tâm lý kiểm soát chi tiết, thay bằng sự tin cậy và đối thoại cởi mở.',
        dimClaim: 'Liêm Trinh hãm cư Phu Thê dễ nảy sinh ghen tuông hoặc xung đột do yêu cầu tiêu chuẩn quá cao ở người đồng hành.',
        dimAdvice: 'Học cách chấp nhận sự khác biệt cá tính và giải quyết mâu thuẫn bằng thái độ ôn tồn, tôn trọng.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Liêm Trinh miếu vượng tại Điền Trạch chủ về giữ gìn kỷ cương gia đạo, nơi ở gọn gàng ngăn nắp và ranh giới pháp lý nhà đất rõ ràng.',
        advice: 'Kiểm tra kỹ hệ thống điện - phòng cháy và hồ sơ địa chính mỗi khi mua bán hoặc cải tạo nhà.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Liêm Trinh đắc địa cư Phúc Đức cho thấy lương tâm ngay thẳng, trọng danh dự và biết tự răn mình trước cám dỗ.',
        advice: 'Cân bằng giữa kỷ luật tự thân và lòng bao dung nhẹ nhàng để tâm hồn thanh thản hơn.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Liêm Trinh sáng ở Thiên Di mang lại phong thái giao tiếp cuốn hút, nhạy bén quy tắc xã giao và dễ gây ấn tượng chuyên nghiệp.',
        advice: 'Giữ nguyên tắc minh bạch trong quan hệ đối tác để biến sức hút xã giao thành hợp tác bền lâu.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Liêm Trinh hãm tại Tật Ách thuộc Âm Hỏa đới huyết khí, lưu ý tình trạng nóng trong, viêm nhiễm da, dị ứng hoặc huyết áp dao động khi căng thẳng.',
        advice: 'Hạn chế chất kích thích và thức ăn cay nóng, ngủ đúng giờ và kiểm tra các chỉ số máu định kỳ.',
      },
    },
  },
  {
    star: 'Thiên Phủ',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'BINH_OR_KHONG',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Nam Đẩu Lệnh Tinh & Tài Khố)',
    core: {
      'Mệnh': {
        brightClaim: 'Thiên Phủ miếu vượng tọa Mệnh biểu trưng phong thái khoan hòa, chín chắn, giỏi tích lũy nguồn lực và giữ ổn định cho tập thể.',
        brightAdvice: 'Kết hợp thế mạnh bảo toàn nền tảng với tinh thần đổi mới có kiểm soát để không bỏ lỡ cơ hội chuyển mình.',
        dimClaim: 'Thiên Phủ kém sáng hoặc phùng Tuần Triệt tại Mệnh ("kho lộ") khiến bề ngoài điềm tĩnh nhưng bên trong dễ thiếu nguồn lực dự trữ thực chất.',
        dimAdvice: 'Chú trọng bồi đắp kỹ năng tạo dòng tiền mới thay vì chỉ dựa vào kinh nghiệm hoặc vị thế sẵn có.',
      },
      'Quan Lộc': {
        brightClaim: 'Thiên Phủ đắc vị ở Quan Lộc rất hợp điều hành tài vụ, quản lý quỹ, ngân khố, nhân sự hậu cần và vận hành doanh nghiệp bền vững.',
        brightAdvice: 'Định vị bản thân như người giữ nhịp an toàn và tối ưu hóa hiệu quả sử dụng nguồn lực của tổ chức.',
        dimClaim: 'Thiên Phủ gặp Tuần Triệt hoặc bình hòa tại Quan Lộc báo hiệu sự nghiệp ổn định vừa phải nhưng dễ rơi vào vùng an toàn trì trệ.',
        dimAdvice: 'Chủ động cập nhật công cụ công nghệ mới mỗi năm để làm mới phương pháp quản trị.',
      },
      'Tài Bạch': {
        brightClaim: 'Tài khố Thiên Phủ miếu vượng thủ Tài Bạch là dấu hiệu quản lý tài sản chặt chẽ, tích tiểu thành đại và có năng lực giữ của bền lâu.',
        brightAdvice: 'Đa dạng hóa danh mục giữa tài sản phòng thủ và kênh tăng trưởng dài hạn để vốn sinh lời tối ưu.',
        dimClaim: 'Thiên Phủ phùng Không hoặc kém sáng tại Tài Bạch cảnh báo hiện tượng "kho trống": doanh thu nhìn lớn nhưng chi phí vận hành bào mòn lợi nhuận ròng.',
        dimAdvice: 'Kiểm toán kỹ dòng tiền thực (free cash flow) và cắt giảm các khoản chi cố định kém hiệu quả.',
      },
      'Phu Thê': {
        brightClaim: 'Thiên Phủ sáng ở Phu Thê chủ về người bạn đời đôn hậu, chu đáo, giỏi thu vén kinh tế gia đình và trọng sự bền vững.',
        brightAdvice: 'Cùng nhau tạo thêm những trải nghiệm mới mẻ để đời sống hôn nhân luôn tươi mới bên cạnh sự ổn định.',
        dimClaim: 'Thiên Phủ gặp Tuần Triệt hoặc bình hòa tại Phu Thê dễ tạo nếp sống gia đình an toàn nhưng thiếu sự sẻ chia cảm xúc sâu sắc.',
        dimAdvice: 'Dành thời gian trò chuyện tâm tình ngoài các chủ đề trách nhiệm tài chính và sinh hoạt hàng ngày.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Phủ miếu vượng nhập Điền Trạch là cách cục đắc địa bậc nhất về tích lũy điền sản, nhà cửa bề thế và gia trạch vững vàng.',
        advice: 'Phù hợp nắm giữ bất động sản tích sản dài hạn qua nhiều chu kỳ kinh tế.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Phủ đắc địa tại Phúc Đức biểu thị tâm thế ung dung, hậu thuẫn gia tộc dày dặn và biết trân quý giá trị truyền thống.',
        advice: 'Thực hành chia sẻ nguồn lực nâng đỡ thế hệ trẻ để phúc khố luôn lưu thông sinh sôi.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thiên Phủ sáng ở Thiên Di giúp ra ngoài được người trọng nể vì sự đĩnh đạc, dễ kết nối với các tổ chức lớn và môi trường sung túc.',
        advice: 'Giữ phong thái điềm tĩnh, đáng tin cậy làm lợi thế cạnh tranh cốt lõi khi đàm phán đối ngoại.',
      },
      'Tật Ách': {
        polarity: 'TRUNG',
        mode: 'DIM_TAT',
        claim: 'Thiên Phủ thuộc Dương Thổ cư Tật Ách khi gặp Tuần Triệt hoặc bình hòa nhắc nhở lưu tâm chức năng tỳ vị, đầy hơi, tích nước hoặc tăng cân do ít vận động.',
        advice: 'Ăn thanh đạm vừa đủ no, tăng cường chất xơ và duy trì đi bộ nhanh hàng ngày để kiện toàn tỳ vị.',
      },
    },
  },
  {
    star: 'Thái Âm',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Nguyệt Tinh & Phú Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Thái Âm miếu vượng tọa Mệnh toát lên vẻ thanh nhã, tinh tế, giàu trực giác nội tâm và khả năng tích lũy bền bỉ trong tĩnh lặng.',
        brightAdvice: 'Tin tưởng vào chiều sâu thẩm định của bản thân, đồng thời rèn tính quyết đoán khi cơ hội chín muồi.',
        dimClaim: 'Thái Âm hãm địa tại Mệnh khiến cảm xúc dễ chùng xuống trước áp lực, hay hoài niệm hoặc lo âu thái quá về những điều chưa xảy ra.',
        dimAdvice: 'Tiếp xúc nhiều ánh nắng ban ngày, sinh hoạt trong môi trường năng động và chia sẻ tâm tư thay vì tự giam mình trong suy nghĩ.',
      },
      'Quan Lộc': {
        brightClaim: 'Nguyệt tinh đắc vị ở Quan Lộc rất thuận cho nghiên cứu, tài chính đầu tư dài hạn, kiến trúc nội thất, giáo dục, nghệ thuật và quản trị hậu phương.',
        brightAdvice: 'Phát triển sự nghiệp theo chiều sâu chất lượng và sự tinh xảo thay vì chạy đua ồn ào bề nổi.',
        dimClaim: 'Thái Âm hãm cư Quan Lộc báo hiệu công việc dễ chịu tác động từ biến động nhân sự ngầm hoặc phải làm trái sở trường giai đoạn đầu.',
        dimAdvice: 'Xây dựng kỹ năng độc lập có giá trị đo lường rõ ràng để không phụ thuộc vào cảm tính của môi trường.',
      },
      'Tài Bạch': {
        brightClaim: 'Phú tinh Thái Âm miếu vượng nhập Tài Bạch chủ về tài lộc tích tụ êm ả nhưng sâu dày, đặc biệt có duyên với bất động sản và đầu tư giá trị.',
        brightAdvice: 'Tận dụng sức mạnh lãi kép và tầm nhìn chu kỳ dài hạn để nhân rộng khối tài sản an toàn.',
        dimClaim: 'Thái Âm hãm tại Tài Bạch cảnh báo nguy cơ thất thoát ngầm qua các khoản đầu tư cảm tính hoặc bảo lãnh tài chính thiếu cơ sở.',
        dimAdvice: 'Chỉ giải ngân khi đã thẩm định số liệu độc lập và tránh đầu tư theo lời rỉ tai đám đông.',
      },
      'Phu Thê': {
        brightClaim: 'Thái Âm sáng ở Phu Thê biểu trưng người bạn đời dịu dàng, giàu tình cảm, chu toàn tổ ấm và đem lại cảm giác bình yên sâu lắng.',
        brightAdvice: 'Bồi đắp sự thấu hiểu tinh tế và bảo vệ không gian bình yên của gia đình trước áp lực xã hội.',
        dimClaim: 'Thái Âm hãm cư Phu Thê dễ sinh tâm lý tủi thân ngầm hoặc lệch nhịp kỳ vọng tình cảm giữa hai người.',
        dimAdvice: 'Tập thói quen nói rõ mong muốn của mình một cách nhẹ nhàng thay vì chờ đối phương tự đoán ý.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thái Âm miếu vượng thủ Điền Trạch là thượng cách về điền sản tĩnh lặng, không gian sống thanh tịnh, mát mẻ và sinh lời bền vững.',
        advice: 'Ưu tiên bất động sản khu dân cư văn minh, gần mặt nước sạch hoặc công viên cây xanh.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thái Âm đắc địa tại Phúc Đức mang lại đời sống tâm hồn phong phú, được hưởng âm đức từ dòng bên ngoại hoặc các bậc nữ trưởng bối.',
        advice: 'Nuôi dưỡng lòng biết ơn gia đình và duy trì những khoảng lặng tái tạo năng lượng tinh thần.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thái Âm sáng ở Thiên Di giúp đương số ra ngoài gặp sự nâng đỡ mềm mại, thuận lợi khi lập nghiệp xa hoặc làm việc xuyên múi giờ.',
        advice: 'Phát huy phong cách ngoại giao nhã nhặn, kiên trì tạo dựng niềm tin lâu dài nơi đất khách.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Thái Âm hãm tại Tật Ách thuộc Âm Thủy suy, cần lưu tâm nội tiết, giấc ngủ, thận khí, thị lực mắt trái/ban đêm và cơ địa nhiễm lạnh ẩm.',
        advice: 'Giữ ấm bàn chân và vùng thắt lưng vào buổi tối, hạn chế đồ uống lạnh và duy trì nhịp sinh học đều đặn.',
      },
    },
  },
  {
    star: 'Tham Lang',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Đào Hoa & Biến Thông Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Tham Lang miếu vượng tọa Mệnh phú cho khát vọng vươn lên mạnh mẽ, tài giao tế sắc sảo, đa tài nghệ và nhạy bén với xu hướng mới.',
        brightAdvice: 'Quy tụ nguồn năng lượng dồi dào vào một mục tiêu chuyên sâu dài hạn để biến khát vọng thành đỉnh cao thành tựu.',
        dimClaim: 'Tham Lang hãm địa tại Mệnh dễ bị cuốn theo quá nhiều mối quan tâm cùng lúc, tâm lý chóng chán khi công việc bước vào giai đoạn lặp lại.',
        dimAdvice: 'Rèn kỷ luật tiết chế ham muốn ngắn hạn và chọn môi trường có cơ chế phản hồi thành quả rõ ràng.',
      },
      'Quan Lộc': {
        brightClaim: 'Tham Lang đắc vị ở Quan Lộc phát huy xuất sắc trong kinh doanh thương mại, ngoại giao, giải trí, marketing, giải pháp sáng tạo và đàm phán.',
        brightAdvice: 'Khai thác lợi thế kết nối liên ngành nhưng luôn đặt nền tảng đạo đức và quy chuẩn chất lượng lên hàng đầu.',
        dimClaim: 'Tham Lang hãm cư Quan Lộc cảnh báo cám dỗ lợi ích nhanh hoặc môi trường cạnh tranh phức tạp dễ làm lệch hướng nghề nghiệp.',
        dimAdvice: 'Thiết lập ranh giới nguyên tắc nghề nghiệp rõ ràng và tránh đánh đổi uy tín dài hạn lấy lợi ích tức thời.',
      },
      'Tài Bạch': {
        brightClaim: 'Tham Lang miếu vượng nhập Tài Bạch chủ về nhạy bén chớp thời cơ thị trường, có khả năng bứt phá thu nhập mạnh khi gặp đúng chu kỳ.',
        brightAdvice: 'Mỗi khi đạt khoản lợi nhuận đột biến, hãy khóa ngay một phần lớn vào tài sản an toàn không thanh khoản nhanh.',
        dimClaim: 'Tham Lang hãm tại Tài Bạch dễ hao tán vì chi tiêu giao tế hào nhoáng hoặc đầu cơ rủi ro cao theo tâm lý đám đông.',
        dimAdvice: 'Tuyệt đối tránh các trò chơi may rủi và áp dụng quy tắc chờ 48 giờ trước mọi quyết định chi tiêu hay giải ngân lớn.',
      },
      'Phu Thê': {
        brightClaim: 'Tham Lang sáng tại Phu Thê cho thấy bạn đời cá tính, cuốn hút, năng động xã hội và mang lại sinh khí sôi nổi cho gia đình.',
        brightAdvice: 'Xây dựng niềm tin bằng sự minh bạch lịch trình và cùng nhau chia sẻ các sở thích văn hóa lành mạnh.',
        dimClaim: 'Tham Lang hãm cư Phu Thê báo hiệu đời sống tình cảm dễ chịu thử thách từ yếu tố ngoại cảnh nếu kết hôn quá sớm khi chưa chín chắn.',
        dimAdvice: 'Nên lập gia đình muộn hơn mặt bằng chung và giữ ranh giới chuẩn mực trong các mối quan hệ xã giao.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Tham Lang miếu vượng tại Điền Trạch hợp không gian sống hiện đại, giàu tính thẩm mỹ giải trí hoặc bất động sản kinh doanh dịch vụ.',
        advice: 'Chú trọng hoàn thiện pháp lý và công năng thực tế thay vì chi quá tay cho trang trí hào nhoáng.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Tham Lang đắc địa ở Phúc Đức biểu hiện tinh thần yêu đời, thích học hỏi triết lý nhân sinh và càng trưởng thành càng hướng về chiều sâu tâm thức.',
        advice: 'Nuôi dưỡng sở thích nghệ thuật, nghiên cứu văn hóa để làm giàu đời sống tinh thần bền vững.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Tham Lang sáng cư Thiên Di giúp đương số thích nghi cực nhanh ở môi trường mới, quảng giao rộng và giỏi khai mở thị trường.',
        advice: 'Chọn lọc kỹ vòng tròn bạn bè cốt lõi giữa mạng lưới xã giao rộng lớn.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Tham Lang hãm tại Tật Ách thuộc Mộc đới Thủy căn, cần lưu tâm chức năng gan mật, giải độc, axit uric và hệ nội tiết - sinh dục do tiệc tùng quá độ.',
        advice: 'Tiết chế rượu bia và thực phẩm giàu đạm béo, khám chức năng gan định kỳ và duy trì lối sống thanh lọc cơ thể.',
      },
    },
  },
  {
    star: 'Cự Môn',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Ám Tinh Ngôn Biện)',
    core: {
      'Mệnh': {
        brightClaim: 'Cự Môn miếu vượng tọa Mệnh ban cho tư duy phản biện sắc sảo, năng lực nghiên cứu truy tận gốc rễ và tài hùng biện thuyết phục.',
        brightAdvice: 'Sử dụng sức mạnh ngôn từ để làm sáng tỏ tri thức và giải quyết tranh chấp thay vì tranh biện hơn thua.',
        dimClaim: 'Cự Môn hãm địa tại Mệnh khiến tâm tính hay hoài nghi, lời nói thẳng dễ gây hiểu lầm thị phi dù động cơ ban đầu không xấu.',
        dimAdvice: 'Thực hành nguyên tắc "uốn lưỡi chọn lời", kiểm chứng thông tin đa chiều và ưu tiên chứng minh bằng kết quả thực tế.',
      },
      'Quan Lộc': {
        brightClaim: 'Cự Môn đắc vị ở Quan Lộc cực kỳ hợp với luật sư, giảng viên, nhà nghiên cứu khoa học, kiểm định, tư vấn chiến lược và truyền thông chuyên sâu.',
        brightAdvice: 'Biến khả năng đặt câu hỏi đúng và lập luận chặt chẽ thành thương hiệu chuyên gia độc bản.',
        dimClaim: 'Cự Môn hãm cư Quan Lộc cảnh báo môi trường làm việc dễ phát sinh bất đồng quan điểm, cạnh tranh lời nói hoặc vướng rắc rối văn bản.',
        dimAdvice: 'Ghi nhận mọi thống nhất công việc bằng văn bản rõ ràng và giữ thái độ trung lập trước chuyện thị phi công sở.',
      },
      'Tài Bạch': {
        brightClaim: 'Cự Môn miếu vượng nhập Tài Bạch chủ về "khẩu thiệt sinh tài": tạo thu nhập tốt nhờ tư vấn, đào tạo, thương lượng hợp đồng và chuyên môn sâu.',
        brightAdvice: 'Đóng gói tri thức chuyên sâu thành dịch vụ tư vấn hoặc sản phẩm giáo dục có bản quyền.',
        dimClaim: 'Cự Môn hãm tại Tài Bạch báo hiệu tiền bạc dễ kèm tranh cãi phân chia nếu cơ chế ăn chia không được ký kết tường minh ngay từ đầu.',
        dimAdvice: 'Minh bạch hóa sổ sách kế toán và điều khoản chia lợi nhuận trước khi bắt đầu bất kỳ thương vụ chung nào.',
      },
      'Phu Thê': {
        brightClaim: 'Cự Môn sáng ở Phu Thê cho thấy hai vợ chồng có thể đối thoại thẳng thắn về các chủ đề học thuật, công việc và cùng phản biện để tiến bộ.',
        brightAdvice: 'Phân biệt rạch ròi giữa tư duy phản biện công việc và ngôn ngữ yêu thương trong mái ấm.',
        dimClaim: 'Cự Môn hãm cư Phu Thê dễ gây khắc khẩu vì những chuyện nhỏ nhặt hoặc cách diễn đạt sắc lạnh làm tổn thương cảm xúc nhau.',
        dimAdvice: 'Áp dụng khoảng nghỉ bình tĩnh khi căng thẳng và chọn lời góp ý xây dựng thay cho lời trách móc.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Cự Môn miếu vượng tại Điền Trạch giúp đương số thẩm định pháp lý nhà đất kỹ lưỡng, thích không gian yên tĩnh kín đáo để làm việc sâu.',
        advice: 'Kiểm tra kỹ ranh giới thửa đất và quy chế chung cư để tránh phiền hà với láng giềng.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Cự Môn đắc địa cư Phúc Đức biểu thị óc quán chiếu sâu sắc, không mù quáng tin theo trào lưu mà tự chiêm nghiệm chân lý thực chứng.',
        advice: 'Hướng năng lực phân tích vào nghiên cứu học thuật thay vì tự chất vấn quá khứ của bản thân.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Cự Môn sáng ở Thiên Di giúp lời nói có trọng lượng trước đám đông, dễ tạo dấu ấn trong hội thảo, đàm phán và diễn đàn chuyên môn.',
        advice: 'Luôn chuẩn bị dẫn chứng xác thực trước mỗi phát ngôn quan trọng ở môi trường bên ngoài.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Cự Môn hãm tại Tật Ách liên hệ mật thiết đến hầu họng, thanh quản, thực quản và hệ tiêu hóa nhạy cảm khi tâm lý bức bối.',
        advice: 'Bảo vệ dây thanh quản, ăn chậm nhai kỹ và hạn chế vừa làm việc căng thẳng vừa dùng bữa.',
      },
    },
  },
  {
    star: 'Thiên Tướng',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Ấn Tinh Phò Tá)',
    core: {
      'Mệnh': {
        brightClaim: 'Thiên Tướng miếu vượng tọa Mệnh khắc họa phong thái đĩnh đạc, trọng chữ tín, giàu tinh thần công bằng và năng lực phò tá điều hành chuẩn mực.',
        brightAdvice: 'Phát huy vai trò người giữ ấn tín và quy chuẩn tổ chức, đồng thời rèn thêm bản lĩnh tự quyết khi đứng mũi chịu sào.',
        dimClaim: 'Thiên Tướng hãm hoặc bình hòa gặp sát tại Mệnh dễ bị giằng co giữa nghĩa tình và nguyên tắc, chịu thiệt thòi vì gánh trách nhiệm thay người khác.',
        dimAdvice: 'Xác lập tiêu chí nhận việc rõ ràng, chỉ bảo lãnh cho những cam kết nằm trong tầm kiểm soát thực tế của mình.',
      },
      'Quan Lộc': {
        brightClaim: 'Ấn tinh Thiên Tướng đắc vị ở Quan Lộc chủ về vị trí phó tướng, giám đốc vận hành, hành chính nhân sự cấp cao hoặc cơ quan bảo trợ pháp lý.',
        brightAdvice: 'Gắn bó với các tổ chức có nền tảng quản trị minh bạch để uy tín cá nhân được phát huy tối đa.',
        dimClaim: 'Thiên Tướng hãm cư Quan Lộc cảnh báo quyền hạn đi kèm trách nhiệm giấy tờ dễ bị phụ thuộc vào quyết sách thượng tầng thiếu nhất quán.',
        dimAdvice: 'Thiết lập quy trình phê duyệt nhiều lớp và lưu vết ủy quyền đầy đủ trong mọi văn bản ký duyệt.',
      },
      'Tài Bạch': {
        brightClaim: 'Thiên Tướng miếu vượng nhập Tài Bạch đem lại thu nhập xứng đáng từ vị thế chuyên nghiệp, lương thưởng cấp cao và uy tín lâu năm.',
        brightAdvice: 'Duy trì phong cách tài chính chuẩn mực, ưu tiên các kênh tích sản an toàn có bảo chứng pháp lý cao.',
        dimClaim: 'Thiên Tướng hãm tại Tài Bạch dễ hao hụt tiền bạc vì giữ thể diện xã giao hoặc đứng tên hỗ trợ tài chính cho người thân quen.',
        dimAdvice: 'Nguyên tắc bất di bất dịch: không ký bảo lãnh vay nợ vượt quá số tiền sẵn sàng cho tặng.',
      },
      'Phu Thê': {
        brightClaim: 'Thiên Tướng sáng ở Phu Thê biểu trưng người bạn đời đoan chính, biết chăm lo lễ nghĩa hai bên gia đình và đồng hành bền bỉ.',
        brightAdvice: 'Cùng gìn giữ sự tôn trọng lịch thiệp ngay cả khi đã gắn bó lâu năm.',
        dimClaim: 'Thiên Tướng hãm cư Phu Thê dễ gặp áp lực từ kỳ vọng lễ nghi gia tộc hoặc sự cả nể bên ngoài ảnh hưởng đến quyết định nội bộ.',
        dimAdvice: 'Đặt sự đồng thuận của hai vợ chồng làm trọng tâm trước khi đáp ứng mong muốn của người ngoài.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Tướng miếu vượng tại Điền Trạch chủ về nơi ở chỉnh tề, mặt tiền sáng sủa, môi trường láng giềng văn minh lịch sự.',
        advice: 'Chú trọng chất lượng quản lý vận hành tòa nhà/khu phố khi lựa chọn nơi an cư.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Ấn tinh đắc địa cư Phúc Đức phản ánh lòng ngay thẳng, trọng công đạo nên tâm lý vững vàng, ít điều hổ thẹn.',
        advice: 'Tiếp tục nâng đỡ người yếu thế một cách có nguyên tắc để nuôi dưỡng phúc khí bền lâu.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thiên Tướng sáng ở Thiên Di tạo ấn tượng trang nhã, đáng tin cậy ngay lần đầu gặp gỡ, dễ được giao phó trọng trách đại diện.',
        advice: 'Chăm chút tác phong chuyên nghiệp và sự nhất quán giữa lời hứa với hành động.',
      },
      'Tật Ách': {
        polarity: 'TRUNG',
        mode: 'DIM_TAT',
        claim: 'Thiên Tướng hãm tại Tật Ách thuộc Dương Thủy đối ứng bàng quang, bài tiết, da mặt và hệ bạch huyết khi chế độ sinh hoạt thất thường.',
        advice: 'Uống đủ nước tinh khiết trong ngày, hạn chế nhịn tiểu và kiểm tra chức năng thận - tiết niệu định kỳ.',
      },
    },
  },
  {
    star: 'Thiên Lương',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Tân Biên — Thái Thứ Lang · Luận Ấm Tinh Thiên Lương',
    core: {
      'Mệnh': {
        brightClaim: 'Thiên Lương miếu vượng tọa Mệnh toát khí chất thanh cao, điềm đạm, giàu lòng trắc ẩn và có năng lực che chở, hóa giải nguy nan.',
        brightAdvice: 'Dùng kinh nghiệm và đạo lý để dẫn dắt nhẹ nhàng, tránh biến sự quan tâm thành thái độ giáo điều bề trên.',
        dimClaim: 'Thiên Lương hãm địa tại Mệnh khiến tính cách dễ phiêu bạt cảm xúc, hay lo chuyện bao đồng mà quên chăm lo nền tảng thực tế của riêng mình.',
        dimAdvice: 'Tập trung củng cố chuyên môn cốt lõi và học cách giúp người đúng lúc, đúng giới hạn.',
      },
      'Quan Lộc': {
        brightClaim: 'Ấm tinh Thiên Lương đắc vị ở Quan Lộc là thượng cách cho ngành y dược, giáo dục, thanh tra, giám sát chất lượng, công tác xã hội và cố vấn cao cấp.',
        brightAdvice: 'Xây dựng sự nghiệp dựa trên đạo đức nghề nghiệp không tì vết và uy tín chuyên gia thâm niên.',
        dimClaim: 'Thiên Lương hãm cư Quan Lộc báo hiệu công việc hay thay đổi nơi chốn hoặc làm nghề tự do thiếu quy trình tích lũy dài hạn.',
        dimAdvice: 'Gắn chuyên môn với một tổ chức uy tín hoặc hệ thống tiêu chuẩn ngành để neo giữ đà thăng tiến.',
      },
      'Tài Bạch': {
        brightClaim: 'Thiên Lương miếu vượng nhập Tài Bạch chủ về đồng tiền thanh sạch từ uy tín chuyên môn, bổng lộc ổn định và không màng lợi bất chính.',
        brightAdvice: 'Phù hợp ủy thác đầu tư dài hạn hoặc tích sản an toàn hơn là trực tiếp lướt sóng thương trường khốc liệt.',
        dimClaim: 'Thiên Lương hãm tại Tài Bạch phản ánh tâm lý coi nhẹ quản lý tiền bạc chi tiết, dễ tán tài vì lòng thương người thiếu kiểm chứng.',
        dimAdvice: 'Thiết lập quy tắc quản trị tài chính tự động để bảo vệ quỹ hưu trí và an sinh gia đình.',
      },
      'Phu Thê': {
        brightClaim: 'Thiên Lương sáng ở Phu Thê biểu trưng duyên nợ bền lành, bạn đời chín chắn, nhân hậu và biết che chở nhau qua thăng trầm.',
        brightAdvice: 'Duy trì sự bình đẳng trong đối thoại để sự chăm sóc dành cho nhau luôn ấm áp, tự nhiên.',
        dimClaim: 'Thiên Lương hãm cư Phu Thê thường trải qua trắc trở duyên đầu hoặc khoảng cách tuổi tác/quan điểm sống cần thời gian dung hòa.',
        dimAdvice: 'Kiên nhẫn thấu hiểu bối cảnh trưởng thành của nhau và lấy lòng bao dung làm sợi dây gắn kết.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thiên Lương miếu vượng tại Điền Trạch chủ về dễ thừa hưởng tổ nghiệp hoặc sở hữu ngôi nhà cổ kính, an lành, hàng xóm hiền hòa.',
        advice: 'Gìn giữ và tôn tạo giá trị bất động sản gia truyền với hồ sơ thừa kế rõ ràng.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thọ tinh Thiên Lương đắc địa cư Phúc Đức là phúc ấm lớn về tuổi thọ, gia đạo trọng nhân nghĩa và thường gặp may mắn thoát hiểm.',
        advice: 'Bồi đắp truyền thống hiếu học và thiện nguyện thực chất trong gia đình.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thiên Lương sáng ở Thiên Di giúp đi xa luôn gặp bậc trưởng thượng chỉ dẫn và được cộng đồng tin cậy kính trọng.',
        advice: 'Lắng nghe lời khuyên từ những người đi trước giàu kinh nghiệm khi bước vào vùng đất mới.',
      },
      'Tật Ách': {
        polarity: 'TRUNG',
        mode: 'DIM_TAT',
        claim: 'Thiên Lương cư Tật Ách vốn có lực giải bệnh tốt, song khi hãm địa thuộc Mộc khắc Thổ cần lưu ý tỳ vị yếu, dị ứng thời tiết hoặc mệt mỏi mãn tính.',
        advice: 'Chú trọng dưỡng sinh điều độ, khám sức khỏe tổng quát định kỳ để phát hiện và xử lý sớm từ gốc.',
      },
    },
  },
  {
    star: 'Thất Sát',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'BINH_OR_HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Tướng Tinh Quyền Sát)',
    core: {
      'Mệnh': {
        brightClaim: 'Thất Sát miếu vượng tọa Mệnh hun đúc ý chí sắt đá, bản lĩnh độc lập tác chiến trước khủng hoảng và tốc độ ra quyết định dứt khoát.',
        brightAdvice: 'Tu dưỡng sự điềm tĩnh và tầm nhìn nhân sự dài hạn để sau giai đoạn xung phong có thể giữ vững giang sơn.',
        dimClaim: 'Thất Sát hãm/bình tại Mệnh báo hiệu cuộc đời nhiều khúc cua gắt, tính cách cương liệt dễ tự đẩy mình vào thế đối đầu trực diện không cần thiết.',
        dimAdvice: 'Học nghệ thuật "lấy nhu thắng cương", chuẩn bị phương án dự phòng trước mỗi quyết định bước ngoặt.',
      },
      'Quan Lộc': {
        brightClaim: 'Tướng tinh Thất Sát đắc vị ở Quan Lộc xuất sắc trong quản trị khủng hoảng, kỹ thuật công nghiệp, phẫu thuật ngoại khoa, an ninh và mở thị trường mới.',
        brightAdvice: 'Nhận các bài toán tái cấu trúc hoặc dự án tiên phong có quyền tự chủ thực thi rõ ràng.',
        dimClaim: 'Thất Sát hãm/bình cư Quan Lộc cảnh báo áp lực cạnh tranh gay gắt, dễ đứt gãy lộ trình nghề nghiệp nếu hành động nóng vội.',
        dimAdvice: 'Trang bị tay nghề kỹ thuật độc sâu khó thay thế và xây dựng quan hệ đồng nghiệp hài hòa.',
      },
      'Tài Bạch': {
        brightClaim: 'Thất Sát miếu vượng nhập Tài Bạch chủ về năng lực tạo bước ngoặt tài chính quyết liệt, dám nắm bắt cơ hội lớn trong biến động.',
        brightAdvice: 'Tách bạch tuyệt đối giữa vốn mạo hiểm có giới hạn cắt lỗ và kho tài sản tích lũy an toàn cho gia đình.',
        dimClaim: 'Thất Sát hãm/bình tại Tài Bạch cảnh báo biên độ được - mất lớn nếu tất tay vào một thương vụ đơn lẻ.',
        dimAdvice: 'Không bao giờ dùng vốn vay ngắn hạn cho đầu tư rủi ro cao; luôn kỷ luật quản trị rủi ro trước khi tính lợi nhuận.',
      },
      'Phu Thê': {
        brightClaim: 'Thất Sát sáng ở Phu Thê cho thấy bạn đời mạnh mẽ, quyết đoán, độc lập cao và ghét sự ủy mị vòng vo.',
        brightAdvice: 'Tôn trọng khoảng trời tự chủ nghề nghiệp của nhau và giao tiếp ngắn gọn, chân thành.',
        dimClaim: 'Thất Sát hãm/bình cư Phu Thê dễ dẫn đến va chạm nóng nảy nếu hai bên cùng cương quyết bảo vệ ý riêng.',
        dimAdvice: 'Nên kết hôn muộn sau khi đã ổn định sự nghiệp và thống nhất nguyên tắc không nói lời tổn thương lúc nóng giận.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thất Sát miếu vượng tại Điền Trạch chủ về tự lực gây dựng cơ ngơi từ hai bàn tay trắng, quyết đoán khi mua tài sản tiềm năng.',
        advice: 'Thẩm định kỹ kết cấu kỹ thuật và quy hoạch hạ tầng trước khi xuống tiền nhanh.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Thất Sát đắc địa cư Phúc Đức phản ánh tinh thần tự cường mạnh mẽ, tâm trí không ngừng vận động hướng tới mục tiêu thực chất.',
        advice: 'Bố trí những kỳ nghỉ tĩnh dưỡng định kỳ để hạ nhịp căng thẳng của hệ thần kinh giao cảm.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Thất Sát sáng ở Thiên Di là mẫu người bản lĩnh nơi đất khách, càng vào môi trường thử thách cao càng bộc lộ uy lực dẫn đầu.',
        advice: 'Chú ý an toàn giao thông khi di chuyển cường độ cao và giữ thái độ khiêm cung khi đã thắng thế.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Thất Sát hãm/bình tại Tật Ách thuộc Dương Kim đới Hỏa, lưu ý hệ hô hấp, đại tràng, răng xương và chấn thương phần mềm khi lao lực.',
        advice: 'Tuân thủ bảo hộ an toàn khi vận động/lái xe, bổ sung rau xanh và kiểm tra đường tiêu hóa dưới định kỳ.',
      },
    },
  },
  {
    star: 'Phá Quân',
    brightLevels: ['Miếu', 'Vượng', 'Đắc'],
    dimMode: 'HAM',
    source: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Tiên Phong Hao Tinh)',
    core: {
      'Mệnh': {
        brightClaim: 'Phá Quân miếu vượng tọa Mệnh mang tinh thần khai phá táo bạo, dám đập bỏ lối mòn lỗi thời để kiến tạo mô hình hoàn toàn mới.',
        brightAdvice: 'Ghép cặp cùng người cộng sự giỏi vận hành hậu cần để giữ gìn và nhân rộng thành quả sau mỗi cuộc cách tân.',
        dimClaim: 'Phá Quân hãm địa tại Mệnh dễ dẫn tới xu hướng phủ định cái cũ quá sớm khi phương án thay thế chưa đủ độ chín, gây hao tổn sức lực.',
        dimAdvice: 'Áp dụng thử nghiệm quy mô nhỏ (pilot) trước khi thay đổi toàn diện công việc hay cuộc sống.',
      },
      'Quan Lộc': {
        brightClaim: 'Phá Quân đắc vị ở Quan Lộc tỏa sáng trong R&D đổi mới sản phẩm, chuyển đổi số, logistics, xây dựng hạ tầng và khởi nghiệp đột phá.',
        brightAdvice: 'Chọn vai trò kiến trúc sư đổi mới hoặc giám đốc dự án mở đường thay vì vị trí hành chính tĩnh tại.',
        dimClaim: 'Phá Quân hãm cư Quan Lộc báo hiệu sự nghiệp nhiều phen đập đi xây lại nếu thiếu định hướng chiến lược xuyên suốt.',
        dimAdvice: 'Giữ vững một trục chuyên môn cốt lõi dù thay đổi công cụ hay mô hình kinh doanh.',
      },
      'Tài Bạch': {
        brightClaim: 'Phá Quân miếu vượng nhập Tài Bạch chủ về "tiền phá hậu thành": dám đầu tư đi trước đón đầu công nghệ/thị trường mới để thu thành quả lớn.',
        brightAdvice: 'Lập cơ chế trích lập quỹ bảo toàn tài sản tự động sau mỗi chu kỳ thu hoạch dự án.',
        dimClaim: 'Phá Quân hãm tại Tài Bạch là dấu hiệu hao tán mạnh do đầu tư dàn trải hoặc chi tiêu bốc đồng không dự toán.',
        dimAdvice: 'Quản lý dòng tiền qua tài khoản khóa kỳ hạn và tham vấn chuyên gia tài chính độc lập trước các khoản chi lớn.',
      },
      'Phu Thê': {
        brightClaim: 'Phá Quân sáng ở Phu Thê hợp mô hình hôn nhân hiện đại, hai người độc lập, thẳng thắn và cùng đồng hành qua những hành trình mới mẻ.',
        brightAdvice: 'Chủ động làm mới đời sống chung bằng những dự án gia đình, chuyến đi hoặc mục tiêu học tập mới.',
        dimClaim: 'Phá Quân hãm cư Phu Thê cảnh báo xung đột gay gắt nếu thiếu sự kiên nhẫn vượt qua giai đoạn mài giũa tính cách ban đầu.',
        dimAdvice: 'Tránh quyết định chia ly hay trách cứ trong lúc cảm xúc cao trào; ưu tiên kết hôn khi tâm tính đã đằm chín.',
      },
    },
    context: {
      'Điền Trạch': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Phá Quân miếu vượng tại Điền Trạch có duyên mua bất động sản cũ cải tạo nâng giá trị hoàn toàn mới hoặc thay đổi lên nơi ở rộng đẹp hơn.',
        advice: 'Dự trù thêm 20% ngân sách dự phòng cải tạo xây dựng để chủ động tài chính.',
      },
      'Phúc Đức': {
        polarity: 'CAT',
        mode: 'BRIGHT',
        claim: 'Phá Quân đắc địa cư Phúc Đức cho thấy tinh thần dấn thân không ngại khó, tìm thấy niềm vui trong hành trình sáng tạo và hành động thực tiễn.',
        advice: 'Rèn thói quen tĩnh lặng cuối ngày để hồi phục năng lượng bền bỉ đường dài.',
      },
      'Thiên Di': {
        polarity: 'CAT',
        mode: 'BRIGHT_DAC',
        claim: 'Phá Quân sáng ở Thiên Di chủ về lập nghiệp phương xa đầy năng lượng tiên phong, dám bước vào thị trường mới chưa ai khai phá.',
        advice: 'Khảo sát kỹ tập quán địa phương và hành lang pháp lý trước khi mở rộng quy mô tại vùng đất mới.',
      },
      'Tật Ách': {
        polarity: 'HUNG',
        mode: 'DIM_TAT',
        claim: 'Phá Quân hãm tại Tật Ách thuộc Âm Thủy hao tinh, cần chú ý suy giảm miễn dịch do thức khuya lao lực, vấn đề răng lợi, da liễu hoặc điện giải.',
        advice: 'Bù đủ nước và khoáng chất, giữ kỷ luật giấc ngủ đêm và tránh làm việc kiệt sức kéo dài.',
      },
    },
  },
];

function buildDimCondition(profile, palace) {
  if (profile.dimMode === 'BINH_OR_KHONG') {
    return {
      op: 'and',
      args: [
        { op: 'star_in_palace', star: profile.star, palace },
        {
          op: 'or',
          args: [
            { op: 'star_brightness_in', star: profile.star, palace, levels: ['Bình', 'Hãm'] },
            { op: 'palace_has_flag', palace, flag: 'tuanTrung' },
            { op: 'palace_has_flag', palace, flag: 'trietLo' },
          ],
        },
      ],
    };
  }
  if (profile.dimMode === 'BINH_OR_HAM') {
    return {
      op: 'star_brightness_in',
      star: profile.star,
      palace,
      levels: ['Bình', 'Hãm'],
    };
  }
  return {
    op: 'star_brightness_in',
    star: profile.star,
    palace,
    levels: ['Hãm'],
  };
}

export function buildCat1ChinhTinhRules() {
  const rules = [];
  let idx = 1;

  for (const profile of STAR_PROFILES) {
    // 4 Core Palaces × 2 States (Miếu/Vượng + Hãm/Bình) = 8 rules per star -> 112 rules
    for (const [palace, entry] of Object.entries(profile.core)) {
      const meta = PALACE_META[palace];

      rules.push({
        id: `VM-CT-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 1,
        domain: meta.domain,
        polarity: 'CAT',
        when: {
          op: 'star_brightness_in',
          star: profile.star,
          palace,
          levels: profile.brightLevels,
        },
        claimVi: entry.brightClaim,
        actionableAdviceVi: entry.brightAdvice,
        classicalSource: `${profile.source} · ${meta.sourceSection}`,
      });

      rules.push({
        id: `VM-CT-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 1,
        domain: meta.domain,
        polarity: profile.dimMode === 'BINH_OR_KHONG' ? 'TRUNG' : 'HUNG',
        when: buildDimCondition(profile, palace),
        claimVi: entry.dimClaim,
        actionableAdviceVi: entry.dimAdvice,
        classicalSource: `${profile.source} · ${meta.sourceSection}`,
      });
    }

    // 4 Context Palaces (Điền Trạch, Phúc Đức, Thiên Di, Tật Ách) = 4 rules per star -> 56 rules
    for (const [palace, ctx] of Object.entries(profile.context)) {
      const meta = PALACE_META[palace];
      let when;
      if (ctx.mode === 'BRIGHT') {
        when = {
          op: 'star_brightness_in',
          star: profile.star,
          palace,
          levels: ['Miếu', 'Vượng', 'Đắc'],
        };
      } else if (ctx.mode === 'BRIGHT_DAC') {
        when = {
          op: 'star_brightness_in',
          star: profile.star,
          palace,
          levels: ['Miếu', 'Vượng', 'Đắc'],
        };
      } else {
        when = buildDimCondition(profile, palace);
      }

      rules.push({
        id: `VM-CT-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 1,
        domain: meta.domain,
        polarity: ctx.polarity,
        when,
        claimVi: ctx.claim,
        actionableAdviceVi: ctx.advice,
        classicalSource: `${profile.source} · ${meta.sourceSection}`,
      });
    }
  }

  return rules;
}
