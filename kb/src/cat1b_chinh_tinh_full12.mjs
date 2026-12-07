/**
 * Category 1b: Hoàn Thiện Ma Trận 14 Chính Tinh × 12 Cung × 2 Trạng Thái + 24 Vô Chính Diệu (192 Rules)
 * 100% Clean-Room MIT Synthesis from Public-Domain Classic:
 * - Tử Vi Đẩu Số Toàn Thư (《紫微斗數全書》 Q.1 Chư Tinh Vấn Đáp Luận & Q.2 Thập Nhị Cung Luận)
 *
 * Covers:
 * - 42 dim rules for Điền Trạch, Phúc Đức, Thiên Di (complementing bright rules in cat1_chinh_tinh.mjs)
 * - 14 bright rules for Tật Ách (complementing dim rules in cat1_chinh_tinh.mjs)
 * - 112 bright/dim rules for the 4 newly expanded palaces: Huynh Đệ, Tử Tức, Nô Bộc, Phụ Mẫu
 * - 24 Vô Chính Diệu rules across all 12 palaces (12 thuần VCD + 12 VCD hội Tuần/Triệt)
 */

const BRIGHT_LEVELS = ['Miếu', 'Vượng', 'Đắc'];

function buildDimCondition(star, dimMode, palace) {
  if (dimMode === 'BINH_OR_KHONG') {
    return {
      op: 'and',
      args: [
        { op: 'star_in_palace', star, palace },
        {
          op: 'or',
          args: [
            { op: 'star_brightness_in', star, palace, levels: ['Bình', 'Hãm'] },
            { op: 'palace_has_flag', palace, flag: 'tuanTrung' },
            { op: 'palace_has_flag', palace, flag: 'trietLo' },
          ],
        },
      ],
    };
  }
  return {
    op: 'star_brightness_in',
    star,
    palace,
    levels: ['Hãm'],
  };
}

const STAR_TRAITS = [
  {
    star: 'Tử Vi',
    dimMode: 'BINH_OR_KHONG',
    epithet: 'Đế tinh hành Thổ',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Tử Vi bình hòa hoặc gặp Tuần Triệt tại Điền Trạch cho thấy cơ ngơi tuy vẫn trang nhã nhưng quá trình giữ nhà đất dễ vướng thủ tục hoặc phải tự gánh chi phí tu bổ.',
      advice: 'Ưu tiên mua nhà ở phân khúc vừa tầm khả năng chi trả và kiểm tra kỹ hồ sơ quy hoạch trước khi đặt cọc.',
    },
    phucDim: {
      claim: 'Tử Vi ở thế bình hòa hay bị Tuần Triệt án ngữ tại Phúc Đức khiến nội tâm dễ nặng gánh trách nhiệm gia tộc, ít khi thực sự buông lỏng nghỉ ngơi.',
      advice: 'Học cách ủy quyền công việc gia đình và duy trì thói quen tĩnh tâm điều độ mỗi tuần.',
    },
    diDim: {
      claim: 'Tử Vi bình hòa hoặc gặp Không vong tại Thiên Di phản ánh việc giao tế bên ngoài tuy giữ được phong thái đứng đắn song quý nhân nâng đỡ chậm phát lực.',
      advice: 'Chủ động kết nối bằng giá trị chuyên môn thực chất thay vì kỳ vọng danh tiếng mở đường trước.',
    },
    tatBright: {
      claim: 'Tử Vi miếu vượng nhập Tật Ách là sao giải ách hàng đầu, giúp thể trạng có sức đề kháng nền tảng tốt và gặp biến cố sức khỏe dễ tìm đúng thầy thuốc.',
      advice: 'Duy trì chế độ dinh dưỡng ấm bụng và kiểm tra sức khỏe tiêu hóa định kỳ để bảo toàn ưu thế nền tảng.',
    },
    huynhDe: {
      brightClaim: 'Tử Vi miếu vượng cư Huynh Đệ cho thấy anh chị em có cốt cách chững chạc, nhiều người có vị thế xã hội vững vàng và sẵn sàng làm chỗ dựa lớn.',
      brightAdvice: 'Giữ lễ nghĩa tôn trọng lẫn nhau và minh bạch tài chính khi cùng anh chị em hợp tác việc chung.',
      dimClaim: 'Tử Vi bình hòa hoặc gặp Tuần Triệt tại Huynh Đệ biểu hiện anh chị em mỗi người tự lập một phương, tự trọng cao nên ít chia sẻ sâu về chuyện riêng.',
      dimAdvice: 'Chủ động thăm hỏi bằng sự chân thành nhẹ nhàng, tránh áp đặt quan điểm cá nhân lên người thân.',
    },
    tuTuc: {
      brightClaim: 'Tử Vi sáng sủa nhập Tử Tức chủ về con cái có khí chất độc lập, giàu lòng tự tôn, tư duy tổ chức sớm định hình và có khả năng gánh vác lớn.',
      brightAdvice: 'Khuyến khích con tự lập ra quyết định trong khuôn khổ nguyên tắc thay vì kiểm soát chi tiết từng bước.',
      dimClaim: 'Tử Vi bình hòa hay ngộ Tuần Triệt tại Tử Tức cho thấy cha mẹ thường đặt kỳ vọng cao khiến thế hệ sau dễ cảm thấy áp lực khi thể hiện bản thân.',
      dimAdvice: 'Lắng nghe năng khiếu tự nhiên của con và ghi nhận tiến bộ nhỏ thay vì chỉ chấm điểm theo tiêu chuẩn tuyệt đối.',
    },
    noBoc: {
      brightClaim: 'Tử Vi miếu vượng tại Nô Bộc đem lại duyên kết giao với cộng sự bản lĩnh, chuyên gia đầu ngành hoặc đối tác có tầm vóc giúp nâng chuẩn công việc.',
      brightAdvice: 'Đối đãi công bằng, trao quyền rõ ràng và ghi nhận công lao xứng đáng để giữ chân người tài lâu dài.',
      dimClaim: 'Tử Vi bình hòa hoặc gặp Không vong ở Nô Bộc báo hiệu cộng sự có cái tôi mạnh, khó thuần phục bằng mệnh lệnh hành chính đơn thuần.',
      dimAdvice: 'Thiết lập cơ chế hợp tác dựa trên mục tiêu chung và hợp đồng minh bạch thay vì dựa vào cảm tính.',
    },
    phuMau: {
      brightClaim: 'Tử Vi miếu vượng thủ Phụ Mẫu biểu trưng cha mẹ uy nghiêm, có nền nếp gia phong chuẩn mực và để lại điểm tựa đạo lý, nhân mạch quý giá.',
      brightAdvice: 'Trân trọng kinh nghiệm quản trị đời sống của bậc sinh thành đồng thời trao đổi ôn hòa khi khác biệt thế hệ.',
      dimClaim: 'Tử Vi bình hòa hay ngộ Tuần Triệt tại Phụ Mẫu cho thấy song thân giữ nguyên tắc nghiêm khắc, tình thương sâu nhưng ít bộc lộ bằng lời nói mềm mỏng.',
      dimAdvice: 'Chủ động bày tỏ sự quan tâm cụ thể bằng hành động chăm sóc sức khỏe để rút ngắn khoảng cách tâm lý.',
    },
  },
  {
    star: 'Thiên Cơ',
    dimMode: 'HAM',
    epithet: 'Thiện tinh hành Mộc',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thiên Cơ hãm địa tại Điền Trạch báo hiệu nơi ở dễ thay đổi, sửa sang nhiều lần hoặc hay di chuyển chỗ cư trú do biến động công việc.',
      advice: 'Chỉ nên nâng cấp nhà ở theo kế hoạch dài hạn tối thiểu ba đến năm năm, tránh đổi chỗ ở liên tục gây hao vốn.',
    },
    phucDim: {
      claim: 'Thiên Cơ hãm cư Phúc Đức khiến dòng suy nghĩ xoay vòng liên tục, dễ lo xa về chuyện chưa xảy ra làm tiêu hao năng lượng tinh thần.',
      advice: 'Viết ra giấy các đầu việc cần xử lý trước khi ngủ và tập trung vào những yếu tố nằm trong tầm kiểm soát.',
    },
    diDim: {
      claim: 'Thiên Cơ hãm địa ở Thiên Di cho thấy khi đi xa hay giao dịch ngoài xã hội dễ gặp thay đổi lịch trình đột xuất hoặc thông tin nhiễu loạn.',
      advice: 'Luôn chuẩn bị phương án dự phòng và xác nhận lại cam kết đối tác bằng văn bản trước mỗi chuyến đi.',
    },
    tatBright: {
      claim: 'Thiên Cơ miếu vượng tại Tật Ách cho thấy phản xạ thần kinh nhanh nhạy và khả năng thích nghi phục hồi thể lực tốt khi biết điều hòa nhịp sinh học.',
      advice: 'Duy trì vận động nhịp nhàng như đi bộ nhanh, bơi lội để giải tỏa năng lượng trí óc mỗi ngày.',
    },
    huynhDe: {
      brightClaim: 'Thiên Cơ miếu vượng cư Huynh Đệ chủ về anh chị em lanh lợi, giàu ý tưởng thực tế, dễ trao đổi học thuật và hỗ trợ nhau tháo gỡ bài toán khó.',
      brightAdvice: 'Tận dụng thế mạnh tư duy bổ trợ giữa các anh chị em để bàn bạc chiến lược dài hạn cho gia đình.',
      dimClaim: 'Thiên Cơ hãm địa tại Huynh Đệ cho thấy anh chị em mỗi người một hướng suy nghĩ khác biệt, dễ phát sinh hiểu lầm nếu bàn chuyện tiền bạc vội vàng.',
      dimAdvice: 'Giữ trao đổi ngắn gọn, rõ ràng và tách bạch tài chính cá nhân để tình cảm gia đình luôn êm ấm.',
    },
    tuTuc: {
      brightClaim: 'Thiên Cơ sáng sủa tại Tử Tức biểu trưng con cái thông minh, ham học hỏi, nhạy bén với khoa học kỹ thuật, ngoại ngữ và tư duy phân tích.',
      brightAdvice: 'Tạo môi trường học tập đa dạng trải nghiệm thực hành giúp con chuyển hóa trí thông minh thành năng lực bền.',
      dimClaim: 'Thiên Cơ hãm tại Tử Tức báo hiệu con cái có nhịp phát triển tâm lý nhạy cảm, dễ phân tâm khi phải chạy theo quá nhiều mục tiêu cùng lúc.',
      dimAdvice: 'Đồng hành cùng con xây dựng thời gian biểu gọn gàng và rèn sức tập trung sâu từng kỹ năng một.',
    },
    noBoc: {
      brightClaim: 'Thiên Cơ đắc địa cư Nô Bộc giúp kết nối mạng lưới bạn bè, đồng nghiệp năng động trong giới tri thức, công nghệ và tư vấn sáng tạo.',
      brightAdvice: 'Duy trì các nhóm trao đổi chuyên môn định kỳ để cùng nhau cập nhật xu hướng mới.',
      dimClaim: 'Thiên Cơ hãm tại Nô Bộc cảnh báo quan hệ bạn bè, cộng sự thay đổi nhanh, dễ gặp người hứa hẹn linh hoạt nhưng thiếu bền bỉ theo đuổi đến cùng.',
      dimAdvice: 'Kiểm chứng năng lực thực thi của đối tác qua giai đoạn thử việc ngắn trước khi giao dự án trọng yếu.',
    },
    phuMau: {
      brightClaim: 'Thiên Cơ miếu vượng nhập Phụ Mẫu cho thấy cha mẹ sắc sảo, coi trọng giáo dục tri thức và biết định hướng thực tế cho con cái từ sớm.',
      brightAdvice: 'Thường xuyên chia sẻ kiến thức công nghệ, đời sống hiện đại để tăng sợi dây đồng điệu với song thân.',
      dimClaim: 'Thiên Cơ hãm địa tại Phụ Mẫu phản ánh cha mẹ vất vả lo toan mưu sinh từ sớm, suy nghĩ nhiều nên dễ bất đồng quan điểm sống với con cái.',
      dimAdvice: 'Chủ động lắng nghe nỗi lo đằng sau lời nhắc nhở của cha mẹ để đối thoại ôn hòa hơn.',
    },
  },
  {
    star: 'Thái Dương',
    dimMode: 'HAM',
    epithet: 'Quý tinh hành Hỏa',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thái Dương hãm địa cư Điền Trạch báo hiệu nhà ở có thể thiếu ánh sáng tự nhiên hoặc việc duy trì cơ ngơi đòi hỏi nhiều công sức chăm lo thầm lặng.',
      advice: 'Chú trọng tối ưu ánh sáng, thông gió trong không gian sống và giữ quỹ bảo trì nhà cửa đều đặn.',
    },
    phucDim: {
      claim: 'Thái Dương hãm tại Phúc Đức biểu trưng tâm thế hay tự trách nhiệm và lao tâm vì người khác, dễ thấy mệt mỏi khi sự cống hiến chưa được nhìn nhận ngay.',
      advice: 'Phân bổ lại năng lượng hợp lý, học cách nói không với những yêu cầu vượt quá nguồn lực cá nhân.',
    },
    diDim: {
      claim: 'Thái Dương hãm ở Thiên Di cho thấy khi đi xa lập nghiệp buổi đầu thường gặp đường vòng, phải tự chứng minh năng lực bền bỉ trước khi gây dựng uy tín.',
      advice: 'Kiên nhẫn tích lũy uy tín từng việc nhỏ ở môi trường mới và tránh phô trương trước khi kết quả chín muồi.',
    },
    tatBright: {
      claim: 'Thái Dương miếu vượng tại Tật Ách đem lại dương khí dồi dào, sức sống mạnh mẽ và khả năng hồi phục thể lực nhanh khi giữ nhịp sinh hoạt khoa học.',
      advice: 'Duy trì vận động ngoài trời buổi sáng và uống đủ nước để điều hòa Hỏa khí ổn định.',
    },
    huynhDe: {
      brightClaim: 'Thái Dương miếu vượng nhập Huynh Đệ cho thấy anh chị em quang minh, hào sảng, có tinh thần tương trợ công khai và dễ tạo danh tiếng tốt cho gia đình.',
      brightAdvice: 'Phát huy tinh thần gắn kết minh bạch, cùng chia sẻ cơ hội học tập và kết nối xã hội lành mạnh.',
      dimClaim: 'Thái Dương hãm cư Huynh Đệ cho thấy anh chị em có xu hướng sống tách biệt hoặc gánh nặng gia đình phân bổ chưa thật sự đồng đều.',
      dimAdvice: 'Trao đổi rõ ràng về trách nhiệm chung của gia đình để tránh tích tụ cảm giác thiệt thòi âm ỉ.',
    },
    tuTuc: {
      brightClaim: 'Thái Dương sáng sủa thủ Tử Tức biểu thị con cái hoạt bát, chính trực, giàu năng lượng sáng tạo và sớm bộc lộ năng lực dẫn dắt tập thể.',
      brightAdvice: 'Tạo sân chơi thể thao, hoạt động xã hội để con rèn bản lĩnh và tinh thần trách nhiệm cộng đồng.',
      dimClaim: 'Thái Dương hãm tại Tử Tức nhắc nhở cha mẹ bận rộn công việc ngoài xã hội dễ thiếu thời gian hiện diện chất lượng bên con cái.',
      dimAdvice: 'Dành khung giờ cố định mỗi ngày trò chuyện trực tiếp cùng con, ưu tiên chất lượng lắng nghe hơn vật chất.',
    },
    noBoc: {
      brightClaim: 'Thái Dương miếu vượng ở Nô Bộc đem lại mối quan hệ rộng mở với bạn bè nhiệt thành, đồng nghiệp thẳng thắn và quý nhân công tâm.',
      brightAdvice: 'Nuôi dưỡng văn hóa cho đi trước và giữ lời hứa để vòng tròn quan hệ ngày càng vững chắc.',
      dimClaim: 'Thái Dương hãm cư Nô Bộc cảnh báo dễ hao tâm giúp đỡ bạn bè, cấp dưới nhưng khi cần hỗ trợ ngược lại thì ít người gánh vác kịp thời.',
      dimAdvice: 'Thiết lập ranh giới rõ ràng giữa thiện chí hỗ trợ và nghĩa vụ tài chính trong quan hệ xã giao.',
    },
    phuMau: {
      brightClaim: 'Thái Dương miếu vượng thủ Phụ Mẫu chủ về cha mẹ quang minh, giàu trách nhiệm, đặc biệt người cha có tầm ảnh hưởng tích cực đến nhân sinh quan đương số.',
      brightAdvice: 'Kế thừa tinh thần chính trực của gia đình và chủ động ghi lại những bài học quý từ song thân.',
      dimClaim: 'Thái Dương hãm địa tại Phụ Mẫu cho thấy song thân phải bôn ba vất vả, sức khỏe thị lực hoặc tim mạch của bậc sinh thành cần được quan tâm từ sớm.',
      dimAdvice: 'Sắp xếp khám sức khỏe định kỳ cho cha mẹ và san sẻ bớt gánh lo thường nhật sớm nhất có thể.',
    },
  },
  {
    star: 'Vũ Khúc',
    dimMode: 'HAM',
    epithet: 'Tài tinh hành Kim',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Vũ Khúc hãm địa tại Điền Trạch cho thấy việc tích lũy nhà đất buổi đầu dễ gặp trắc trở vốn liếng, có thể phải mua bán xoay vòng mới ổn định cơ ngơi.',
      advice: 'Tránh dùng đòn bẩy tín dụng quá cao khi mua bất động sản; tích đủ tỷ lệ vốn tự có an toàn hãy xuống tiền.',
    },
    phucDim: {
      claim: 'Vũ Khúc hãm cư Phúc Đức phản ánh tâm lý nặng về hiệu suất và con số, dễ cảm thấy thiếu an tâm nếu chưa có khoản dự phòng vật chất lớn.',
      advice: 'Đặt ra ngưỡng đủ tài chính rõ ràng và dành thời gian thưởng thức nghệ thuật, thiên nhiên để mềm hóa nội tâm.',
    },
    diDim: {
      claim: 'Vũ Khúc hãm ở Thiên Di báo hiệu ra ngoài làm ăn vất vả bằng thực lực, dễ gặp cạnh tranh sòng phẳng gay gắt về giá cả và lợi ích.',
      advice: 'Rèn kỹ năng đàm phán mềm dẻo và chuẩn hóa chất lượng dịch vụ để đứng vững trong môi trường cạnh tranh.',
    },
    tatBright: {
      claim: 'Vũ Khúc miếu vượng tại Tật Ách biểu trưng sức bền cơ bắp và ý chí chịu đựng tốt, ít khi gục ngã trước áp lực thể chất vừa phải.',
      advice: 'Chú ý khởi động kỹ khớp xương và giữ ấm đường hô hấp khi thời tiết chuyển mùa để duy trì phong độ.',
    },
    huynhDe: {
      brightClaim: 'Vũ Khúc miếu vượng cư Huynh Đệ cho thấy anh chị em có năng lực thực thi mạnh, giỏi quản lý tài chính và sống thực tế, rõ ràng.',
      brightAdvice: 'Nếu cùng đầu tư làm ăn với anh chị em, hãy lập thỏa thuận góp vốn và chia lợi nhuận rành mạch ngay từ đầu.',
      dimClaim: 'Vũ Khúc hãm tại Huynh Đệ biểu thị anh chị em tính cách cương trực ít lời, dễ nảy sinh khoảng cách vì quan điểm thực dụng khác nhau.',
      dimAdvice: 'Tránh tranh luận thắng thua về tiền bạc trong các dịp sum họp, giữ sự tôn trọng độc lập tài chính cho nhau.',
    },
    tuTuc: {
      brightClaim: 'Vũ Khúc sáng sủa nhập Tử Tức cho thấy con cái có ý chí kiên cường, sớm biết quý trọng giá trị lao động và có tố chất quản trị tài chính tốt.',
      brightAdvice: 'Dạy con tư duy quản lý chi tiêu và kết hợp nuôi dưỡng trí tuệ cảm xúc để tính cách thêm hài hòa.',
      dimClaim: 'Vũ Khúc hãm tại Tử Tức phản ánh phong cách dạy dỗ có phần nghiêm khắc hoặc ít biểu đạt ấm áp khiến con cái dễ thu mình.',
      dimAdvice: 'Tăng cường đối thoại khích lệ và dành thời gian vui chơi nhẹ nhàng giúp con cởi mở chia sẻ hơn.',
    },
    noBoc: {
      brightClaim: 'Vũ Khúc miếu vượng cư Nô Bộc thuận lợi kết nối với cộng sự sòng phẳng, trọng hiệu quả và đối tác trong lĩnh vực tài chính, sản xuất, kỹ thuật.',
      brightAdvice: 'Xây dựng quy chế thưởng phạt gắn với kết quả đo lường rõ ràng để cộng sự phát huy hết năng lực.',
      dimClaim: 'Vũ Khúc hãm địa tại Nô Bộc cảnh báo quan hệ đối tác dễ rạn nứt khi lợi ích tài chính co hẹp hoặc thiếu điều khoản phân chia rủi ro.',
      dimAdvice: 'Không vay mượn hay đứng tên bảo lãnh tín dụng cho bạn bè dù thân thiết đến đâu.',
    },
    phuMau: {
      brightClaim: 'Vũ Khúc miếu vượng thủ Phụ Mẫu chủ về cha mẹ cần cù, giỏi xoay xở kinh tế gia đình và rèn cho con cái tính tự lập thực tế từ nhỏ.',
      brightAdvice: 'Trân trọng nếp sống tiết kiệm kỷ luật của cha mẹ và chủ động chăm lo tiện nghi tuổi già cho song thân.',
      dimClaim: 'Vũ Khúc hãm tại Phụ Mẫu cho thấy cha mẹ tính cách cứng rắn, đôi khi giao tiếp thẳng thắn quá mức khiến không khí gia đình thiếu phần dịu nhẹ.',
      dimAdvice: 'Giữ thái độ điềm tĩnh, đáp lại bằng hành động chu đáo thay vì phản ứng gay gắt trước lời góp ý.',
    },
  },
  {
    star: 'Thiên Đồng',
    dimMode: 'HAM',
    epithet: 'Phúc tinh hành Thủy',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thiên Đồng hãm địa cư Điền Trạch cho thấy hành trình lập cơ ngơi thường theo nhịp "tiền thiểu hậu đa", buổi đầu ở thuê hoặc chuyển chỗ vài lần mới an cư.',
      advice: 'Tích lũy quỹ mua nhà đều đặn theo mục tiêu từng năm thay vì chờ nguồn thu đột biến.',
    },
    phucDim: {
      claim: 'Thiên Đồng hãm tại Phúc Đức biểu hiện tâm trạng dễ chùng xuống trước áp lực kéo dài, đôi lúc sinh tâm lý trì hoãn để tìm sự thoải mái ngắn hạn.',
      advice: 'Thiết lập thói quen vận động nhẹ và chia nhỏ nhiệm vụ khó để giữ tinh thần phấn chấn mỗi ngày.',
    },
    diDim: {
      claim: 'Thiên Đồng hãm ở Thiên Di cho thấy khi bước ra môi trường mới thường cần thời gian làm quen, buổi đầu dễ bị cuốn theo nhịp của người xung quanh.',
      advice: 'Xác định rõ mục tiêu cá nhân trước khi nhận lời tham gia hội nhóm hay hợp tác ngoài xã hội.',
    },
    tatBright: {
      claim: 'Thiên Đồng miếu vượng tại Tật Ách mang khí Phúc tinh ôn hòa, giúp tinh thần lạc quan và thể trạng ít gặp biến chứng nặng nếu biết điều tiết ăn ngủ.',
      advice: 'Kiểm soát lượng đường, đồ ngọt và duy trì vận động vừa sức để tránh tích tụ mỡ thừa do sinh hoạt quá thư thái.',
    },
    huynhDe: {
      brightClaim: 'Thiên Đồng miếu vượng cư Huynh Đệ chủ về anh chị em hòa thuận, giàu tình cảm, dễ sẻ chia niềm vui đời sống và hỗ trợ nhau bằng sự ấm áp.',
      brightAdvice: 'Duy trì các buổi sum họp gia đình định kỳ để giữ gìn nguồn phúc ấm lâu bền giữa anh chị em.',
      dimClaim: 'Thiên Đồng hãm tại Huynh Đệ phản ánh anh chị em tuy không ác ý nhưng dễ ỷ lại lẫn nhau hoặc mỗi người chọn lối sống khác nhịp.',
      dimAdvice: 'Khuyến khích tinh thần tự chủ của từng thành viên song vẫn giữ thái độ bao dung khi cần giúp đỡ.',
    },
    tuTuc: {
      brightClaim: 'Thiên Đồng sáng sủa thủ Tử Tức cho thấy con cái hiền hòa, giàu lòng trắc ẩn, có khiếu thẩm mỹ, nghệ thuật và đem lại bầu không khí vui tươi cho gia đình.',
      brightAdvice: 'Nuôi dưỡng lòng nhân hậu của con đi đôi với rèn luyện kỷ luật hoàn thành mục tiêu đến nơi đến chốn.',
      dimClaim: 'Thiên Đồng hãm tại Tử Tức nhắc nhở không nên quá nuông chiều khiến con cái thiếu sức bền trước thử thách học tập hay cuộc sống.',
      dimAdvice: 'Giao cho con những trách nhiệm nhỏ vừa sức trong gia đình để rèn bản lĩnh tự lập sớm.',
    },
    noBoc: {
      brightClaim: 'Thiên Đồng miếu vượng cư Nô Bộc đem lại nhiều bạn bè thân thiện, dễ mến, phù hợp xây dựng cộng đồng dịch vụ, giáo dục và chăm sóc khách hàng.',
      brightAdvice: 'Biến mạng lưới quan hệ ấm áp thành cộng đồng chia sẻ giá trị thực thay vì chỉ dừng ở giao lưu xã giao.',
      dimClaim: 'Thiên Đồng hãm tại Nô Bộc cho thấy vòng bạn bè dễ có người thiên về hưởng thụ hoặc thiếu quyết đoán khi công việc gặp khó khăn.',
      dimAdvice: 'Phân biệt rõ bạn tâm giao đời thường với đối tác đồng hành trong những dự án đòi hỏi kỷ luật cao.',
    },
    phuMau: {
      brightClaim: 'Thiên Đồng miếu vượng tại Phụ Mẫu biểu trưng cha mẹ hiền hậu, giàu tình thương, tạo dựng tuổi thơ êm đềm và nền tảng cảm xúc lành mạnh.',
      brightAdvice: 'Duy trì sự gắn bó ấm áp và thường xuyên đưa cha mẹ tham gia các hoạt động thư giãn nhẹ nhàng.',
      dimClaim: 'Thiên Đồng hãm cư Phụ Mẫu cho thấy cha mẹ tuy thương con nhưng sức khỏe dễ mệt mỏi hoặc gia cảnh buổi đầu có nhiều thăng trầm phải tự vươn lên.',
      dimAdvice: 'Chủ động gánh vác công việc gia đình sớm để cha mẹ an tâm nghỉ ngơi ở tuổi trung niên trở đi.',
    },
  },
  {
    star: 'Liêm Trinh',
    dimMode: 'HAM',
    epithet: 'Thứ Đào Hoa tinh hành Hỏa',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Liêm Trinh hãm địa tại Điền Trạch cảnh báo dễ vướng tranh chấp giấy tờ, ranh giới hoặc phát sinh mâu thuẫn nội bộ liên quan đến tài sản chung.',
      advice: 'Mọi giao dịch chuyển nhượng hay cải tạo nhà đất phải có hợp đồng công chứng và hồ sơ pháp lý chặt chẽ.',
    },
    phucDim: {
      claim: 'Liêm Trinh hãm cư Phúc Đức khiến nội tâm dễ căng thẳng, tự tạo áp lực cạnh tranh ngầm và khó buông bỏ những va chạm cũ.',
      advice: 'Thực hành giải tỏa cảm xúc qua thể thao, viết nhật ký phản tư và tránh để sự tự ái dẫn dắt quyết định.',
    },
    diDim: {
      claim: 'Liêm Trinh hãm ở Thiên Di báo hiệu khi đi xa hay giao tiếp xã hội dễ gặp thị phi, thủ tục rườm rà hoặc va chạm nguyên tắc nơi công sở.',
      advice: 'Tuân thủ nghiêm quy định địa phương, giữ thái độ chuyên nghiệp điềm tĩnh và tránh tranh cãi nơi công cộng.',
    },
    tatBright: {
      claim: 'Liêm Trinh miếu vượng tại Tật Ách cho thấy tuần hoàn năng lượng mạnh, thể lực dẻo dai nếu biết tiết chế cảm xúc và giữ sinh hoạt điều độ.',
      advice: 'Chú ý thanh lọc cơ thể, hạn chế đồ cay nóng chất kích thích và khám định kỳ huyết áp, chức năng gan.',
    },
    huynhDe: {
      brightClaim: 'Liêm Trinh miếu vượng cư Huynh Đệ cho thấy anh chị em có cá tính mạnh, giàu nhiệt huyết, sống có nguyên tắc và dám đứng ra bảo vệ người nhà.',
      brightAdvice: 'Tôn trọng ranh giới cá nhân và dùng lời nói xây dựng để biến cá tính mạnh thành sức mạnh đồng lòng.',
      dimClaim: 'Liêm Trinh hãm địa tại Huynh Đệ cảnh báo dễ phát sinh bất hòa do cố chấp hoặc tranh cãi chuyện phải trái kéo dài.',
      dimAdvice: 'Hạ nhiệt ngay khi bất đồng nảy sinh, không đào sâu lỗi cũ và tránh để người ngoài can dự chuyện nội bộ.',
    },
    tuTuc: {
      brightClaim: 'Liêm Trinh sáng sủa nhập Tử Tức biểu trưng con cái thông minh, cá tính nổi bật, có khiếu nghệ thuật, ngoại giao và khát vọng khẳng định bản thân.',
      brightAdvice: 'Định hướng cho con vào các bộ môn cần cả kỷ luật lẫn sáng tạo như thiết kế, luật, quản trị dự án.',
      dimClaim: 'Liêm Trinh hãm cư Tử Tức cho thấy mối quan hệ cha mẹ và con cái dễ căng thẳng ở tuổi trưởng thành nếu thiếu sự lắng nghe bình đẳng.',
      dimAdvice: 'Chuyển từ phong cách mệnh lệnh sang đối thoại tôn trọng để giữ kết nối tin cậy với con.',
    },
    noBoc: {
      brightClaim: 'Liêm Trinh miếu vượng tại Nô Bộc tạo duyên giao tiếp rộng, dễ kết nối với cộng sự năng động, nhạy bén thị trường và biết xử lý tình huống linh hoạt.',
      brightAdvice: 'Duy trì chuẩn mực đạo đức nghề nghiệp và minh bạch quyền lợi để tập thể vận hành bền vững.',
      dimClaim: 'Liêm Trinh hãm ở Nô Bộc nhắc nhở đề phòng thị phi nơi công sở, bất đồng lợi ích hoặc đối tác phá vỡ cam kết khi áp lực tăng cao.',
      dimAdvice: 'Lưu trữ biên bản trao đổi công việc rõ ràng và không chia sẻ bí mật kinh doanh khi chưa đủ tin cậy.',
    },
    phuMau: {
      brightClaim: 'Liêm Trinh miếu vượng thủ Phụ Mẫu cho thấy cha mẹ sắc bén, giàu nghị lực, sống có khí phách và truyền cho con tinh thần cầu tiến mạnh mẽ.',
      brightAdvice: 'Thể hiện sự tôn trọng bằng tính minh bạch và trách nhiệm trong công việc lẫn gia đình.',
      dimClaim: 'Liêm Trinh hãm tại Phụ Mẫu báo hiệu không khí giao tiếp với song thân đôi khi căng thẳng vì cả hai phía đều kiên định quan điểm riêng.',
      dimAdvice: 'Chọn thời điểm bình tĩnh để trao đổi việc quan trọng và quan tâm thiết thực đến sức khỏe tim mạch của cha mẹ.',
    },
  },
  {
    star: 'Thiên Phủ',
    dimMode: 'BINH_OR_KHONG',
    epithet: 'Tài Khố tinh hành Thổ',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thiên Phủ bình hòa hoặc gặp Tuần Triệt tại Điền Trạch cho thấy nền tảng nhà đất vẫn có sức giữ nhưng dòng tiền tích lũy bị phân tán qua nhiều khoản chi.',
      advice: 'Rà soát lại tài sản đang nắm giữ để cơ cấu gọn gàng, ưu tiên thanh khoản và pháp lý vững chắc.',
    },
    phucDim: {
      claim: 'Thiên Phủ bình hòa hay ngộ Không vong tại Phúc Đức phản ánh nhu cầu an toàn cao nhưng đôi lúc thiếu cảm giác trọn vẹn vì hay lo giữ thành quả.',
      advice: 'Thực hành chia sẻ tri thức, đóng góp cộng đồng để mở rộng dòng chảy phúc đức thay vì chỉ phòng thủ.',
    },
    diDim: {
      claim: 'Thiên Phủ bình hòa hoặc gặp Tuần Triệt ở Thiên Di cho thấy phong thái đi ra ngoài điềm đạm song dễ thận trọng quá mức khiến lỡ một số cơ hội mở rộng.',
      advice: 'Mạnh dạn tham gia các diễn đàn chuyên ngành mới trong phạm vi rủi ro đã tính toán trước.',
    },
    tatBright: {
      claim: 'Thiên Phủ miếu vượng tại Tật Ách là sao dưỡng thọ và chế giải tai ương rất tốt, giúp thể trạng ổn định và khả năng phục hồi bền bỉ.',
      advice: 'Giữ nhịp ăn uống thanh đạm, tránh ăn khuya quá no để bảo vệ tỳ vị luôn khỏe mạnh.',
    },
    huynhDe: {
      brightClaim: 'Thiên Phủ miếu vượng cư Huynh Đệ biểu trưng gia đình đông đúc hoặc tình cảm anh chị em đôn hậu, có khả năng tương trợ kinh tế và giữ nề nếp gia phong.',
      brightAdvice: 'Xây dựng quỹ gia đình minh bạch cho các dịp hiếu hỉ, thăm hỏi để tăng cường sự gắn bó bền lâu.',
      dimClaim: 'Thiên Phủ bình hòa hay ngộ Tuần Triệt ở Huynh Đệ cho thấy anh chị em có xu hướng giữ kín kế hoạch riêng, ít nhờ cậy trực tiếp dù vẫn quan tâm nhau.',
      dimAdvice: 'Chủ động mở lời chia sẻ chân thành và tôn trọng phong cách quản lý cuộc sống riêng của từng người.',
    },
    tuTuc: {
      brightClaim: 'Thiên Phủ sáng sủa nhập Tử Tức chủ về con cái hiền lành, đĩnh đạc, có tư duy quản lý tài sản sớm và biết giữ gìn uy tín gia đình.',
      brightAdvice: 'Khuyến khích con tham gia các dự án thực tế cần sự kiên trì và tinh thần phục vụ cộng đồng.',
      dimClaim: 'Thiên Phủ bình hòa hoặc gặp Không vong tại Tử Tức cho thấy cha mẹ có khuynh hướng bao bọc an toàn, vô tình hạn chế trải nghiệm tự xoay xở của con.',
      dimAdvice: 'Cho phép con thử nghiệm và rút kinh nghiệm từ những vấp váp nhỏ trong môi trường an toàn.',
    },
    noBoc: {
      brightClaim: 'Thiên Phủ miếu vượng cư Nô Bộc giúp quy tụ đội ngũ cộng sự trung thành, điềm đạm, giỏi hậu cần quản trị và đáng tin cậy đường dài.',
      brightAdvice: 'Tạo lộ trình thăng tiến và chính sách phúc lợi ổn định để nhân sự cốt cán gắn bó bền bỉ.',
      dimClaim: 'Thiên Phủ bình hòa hay ngộ Tuần Triệt tại Nô Bộc báo hiệu cộng sự làm việc cẩn trọng nhưng thiếu đột phá nếu không có cơ chế khích lệ rõ ràng.',
      dimAdvice: 'Đặt mục tiêu tăng trưởng từng quý rõ ràng đi kèm hướng dẫn cụ thể để nâng cao năng suất tập thể.',
    },
    phuMau: {
      brightClaim: 'Thiên Phủ miếu vượng thủ Phụ Mẫu chủ về cha mẹ phúc hậu, nền kinh tế gia đình có sự tích lũy chu đáo và tạo điểm tựa bình yên cho con cháu.',
      brightAdvice: 'Gìn giữ truyền thống hiếu nghĩa và tiếp nối phong cách sống điềm đạm, chuẩn mực của song thân.',
      dimClaim: 'Thiên Phủ bình hòa hoặc gặp Tuần Triệt tại Phụ Mẫu phản ánh cha mẹ sống kín đáo, chịu khó tích cóp nhưng ít chia sẻ những lo toan sức khỏe với con.',
      dimAdvice: 'Chủ động hỏi thăm sát sao tình hình sinh hoạt và hỗ trợ song thân đơn giản hóa các công việc hàng ngày.',
    },
  },
  {
    star: 'Thái Âm',
    dimMode: 'HAM',
    epithet: 'Phú tinh hành Thủy',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thái Âm hãm địa tại Điền Trạch nhắc nhở việc mua bán, giữ gìn bất động sản cần kiên trì tích tiểu thành đại, dễ vướng ẩm thấp hoặc sửa chữa nhỏ.',
      advice: 'Chú ý hệ thống thoát nước, chống thấm khi chọn nhà và tránh đầu tư lướt sóng nhà đất theo tin đồn.',
    },
    phucDim: {
      claim: 'Thái Âm hãm cư Phúc Đức cho thấy nội tâm tinh tế nhưng dễ đa sầu, hay lưu giữ ký ức cũ làm ảnh hưởng đến chất lượng giấc ngủ và tinh thần.',
      advice: 'Thiết lập không gian nghỉ ngơi ấm áp, đủ sáng và trò chuyện cùng người tin cậy khi thấy tâm trạng nặng nề.',
    },
    diDim: {
      claim: 'Thái Âm hãm ở Thiên Di báo hiệu khi đi xa buổi đầu dễ cảm thấy lẻ loi hoặc gặp hiểu lầm nhỏ từ những chi tiết giao tiếp tinh tế.',
      advice: 'Chủ động xác nhận thông tin rõ ràng thay vì suy đoán ý đối phương khi làm việc tại môi trường mới.',
    },
    tatBright: {
      claim: 'Thái Âm miếu vượng tại Tật Ách chủ về âm khí điều hòa, giấc ngủ sâu và sức phục hồi nội tiết, thận thủy ổn định khi giữ sinh hoạt chừng mực.',
      advice: 'Duy trì thói quen ngủ trước 23 giờ và uống đủ nước ấm ban ngày để dưỡng âm khí bền lâu.',
    },
    huynhDe: {
      brightClaim: 'Thái Âm miếu vượng cư Huynh Đệ cho thấy tình cảm anh chị em mềm mỏng, biết quan tâm chăm sóc lẫn nhau, đặc biệt dễ có sự trợ lực tinh tế từ chị em gái.',
      brightAdvice: 'Nuôi dưỡng sự sẻ chia chân thành và giữ nếp hỏi thăm đều đặn ngay cả khi bận rộn.',
      dimClaim: 'Thái Âm hãm tại Huynh Đệ phản ánh anh chị em nhạy cảm, dễ giữ nỗi buồn trong lòng khiến những khúc mắc nhỏ kéo dài nếu không nói ra.',
      dimAdvice: 'Chủ động lắng nghe nhẹ nhàng và làm rõ hiểu lầm sớm bằng sự tôn trọng lẫn nhau.',
    },
    tuTuc: {
      brightClaim: 'Thái Âm sáng sủa thủ Tử Tức biểu thị con cái dịu dàng, hiếu thuận, giàu cảm xúc thẩm mỹ, chăm chỉ và có năng lực quản trị tài chính cẩn trọng.',
      brightAdvice: 'Khích lệ sự tự tin của con qua các hoạt động nghệ thuật, viết lách hoặc trình bày trước nhóm nhỏ.',
      dimClaim: 'Thái Âm hãm tại Tử Tức cho thấy con cái nhạy cảm với bầu không khí gia đình, dễ lo âu nếu cha mẹ thể hiện sự bất an quá mức.',
      dimAdvice: 'Xây dựng không gian gia đình bình yên, nhất quán và khuyến khích con bày tỏ cảm xúc lành mạnh.',
    },
    noBoc: {
      brightClaim: 'Thiên tính Thái Âm miếu vượng cư Nô Bộc đem lại cộng sự tận tụy, chu đáo, giỏi quản lý chi tiết và bạn bè tri kỷ biết giữ chữ tín.',
      brightAdvice: 'Trao sự tin tưởng đi kèm chăm lo đời sống tinh thần giúp đội ngũ gắn bó lâu dài.',
      dimClaim: 'Thái Âm hãm ở Nô Bộc cảnh báo dễ gặp hiểu lầm ngầm trong tập thể hoặc cộng sự làm việc thiếu minh bạch nếu thiếu quy trình kiểm tra chéo.',
      dimAdvice: 'Công khai tiêu chí đánh giá và sổ sách tài chính định kỳ để tránh mọi nghi kỵ không đáng có.',
    },
    phuMau: {
      brightClaim: 'Thái Âm miếu vượng thủ Phụ Mẫu chủ về mẹ hiền đảm đang, gia đình giàu tình cảm ấm áp và để lại nền tảng giáo dục tinh tế cho đương số.',
      brightAdvice: 'Trân trọng công lao dưỡng dục của song thân, đặc biệt dành thời gian chăm sóc sức khỏe và tinh thần cho mẹ.',
      dimClaim: 'Thái Âm hãm địa tại Phụ Mẫu nhắc nhở cần đặc biệt quan tâm sức khỏe, giấc ngủ và gánh nặng tâm lý âm thầm của người mẹ trong gia đình.',
      dimAdvice: 'Chủ động san sẻ việc nhà và thường xuyên trò chuyện ấm áp giúp song thân bớt cảm giác cô đơn.',
    },
  },
  {
    star: 'Tham Lang',
    dimMode: 'HAM',
    epithet: 'Đào Hoa Tài Nghệ tinh',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Tham Lang hãm địa cư Điền Trạch cho thấy mong muốn đổi mới nơi ở lớn nhưng dễ phân tán vốn vào nhiều thú vui khiến quá trình an cư chậm lại.',
      advice: 'Tách riêng quỹ tích sản mua nhà khỏi ngân sách trải nghiệm cá nhân và kiên trì giữ kỷ luật tiết kiệm.',
    },
    phucDim: {
      claim: 'Tham Lang hãm tại Phúc Đức biểu hiện nội tâm nhiều khát khao đa dạng, dễ bồn chồn tìm kích thích mới nếu thiếu mục tiêu tinh thần sâu sắc.',
      advice: 'Chuyển hóa năng lượng sáng tạo vào một bộ môn nghệ thuật, học thuật hoặc thiền định giúp tâm trí lắng dịu.',
    },
    diDim: {
      claim: 'Tham Lang hãm ở Thiên Di cảnh báo ra ngoài giao tiếp rộng nhưng dễ bị cuốn vào những cuộc vui xã giao tốn kém hoặc mối quan hệ thiếu chiều sâu.',
      advice: 'Chọn lọc môi trường giao lưu có giá trị học hỏi và giữ giới hạn rõ ràng về thời gian, tài chính.',
    },
    tatBright: {
      claim: 'Tham Lang miếu vượng tại Tật Ách cho thấy sinh lực dồi dào, năng lượng thích nghi cao nếu giữ lối sống lành mạnh và điều độ ăn uống.',
      advice: 'Cân bằng giữa làm việc, vận động và nghỉ ngơi; hạn chế tiệc tùng khuya để bảo vệ gan thận lâu dài.',
    },
    huynhDe: {
      brightClaim: 'Tham Lang miếu vượng cư Huynh Đệ cho thấy anh chị em đa tài, giao tiếp khéo léo, dễ hỗ trợ nhau mở rộng nhân mạch và cơ hội kinh doanh.',
      brightAdvice: 'Phát huy thế mạnh đối ngoại chung đồng thời thống nhất nguyên tắc chia sẻ trách nhiệm rành mạch.',
      dimClaim: 'Tham Lang hãm tại Huynh Đệ cho thấy anh chị em có nhiều sở thích và lối sống rất khác nhau, dễ tranh cạnh nếu chung đụng lợi ích.',
      dimAdvice: 'Giữ sự độc lập trong công việc và trân trọng cá tính riêng của từng thành viên gia đình.',
    },
    tuTuc: {
      brightClaim: 'Tham Lang sáng sủa nhập Tử Tức chủ về con cái lanh lợi, giàu khiếu nghệ thuật, giao tiếp duyên dáng và nhạy bén với xu hướng xã hội.',
      brightAdvice: 'Định hướng năng khiếu sáng tạo của con gắn liền với kỷ luật luyện tập và giá trị đóng góp thực tiễn.',
      dimClaim: 'Tham Lang hãm cư Tử Tức nhắc nhở con cái dễ bị phân tâm bởi nhiều sở thích nhất thời, cần sự dẫn dắt kiên nhẫn để không bỏ dở giữa chừng.',
      dimAdvice: 'Cùng con chọn một đến hai mục tiêu trọng tâm mỗi học kỳ và theo sát khích lệ tiến trình thực hiện.',
    },
    noBoc: {
      brightClaim: 'Tham Lang miếu vượng ở Nô Bộc giúp kết giao mạng lưới bạn bè phong phú, đa ngành, đặc biệt thuận lợi trong lĩnh vực truyền thông, thương mại và dịch vụ.',
      brightAdvice: 'Đầu tư thời gian vun đắp những mối quan hệ cốt lõi có cùng hệ giá trị thay vì chỉ mở rộng bề mặt.',
      dimClaim: 'Tham Lang hãm tại Nô Bộc cảnh báo dễ bị bạn bè rủ rê vào khoản đầu tư rủi ro cao hoặc giao du tốn kém không mang lại giá trị bền.',
      dimAdvice: 'Giữ nguyên tắc tự thẩm định độc lập trước mọi lời mời hợp tác tài chính từ mạng lưới xã giao.',
    },
    phuMau: {
      brightClaim: 'Tham Lang miếu vượng thủ Phụ Mẫu cho thấy cha mẹ linh hoạt, quảng giao, có vốn sống phong phú và truyền cảm hứng thích nghi xã hội cho con.',
      brightAdvice: 'Học hỏi kỹ năng giao tế thực tiễn từ song thân đồng thời chú trọng giữ gìn nếp sống điều độ cho cả nhà.',
      dimClaim: 'Tham Lang hãm tại Phụ Mẫu phản ánh gia cảnh buổi đầu có thể nhiều biến động hoặc cha mẹ phải xoay xở nhiều nghề khác nhau để mưu sinh.',
      dimAdvice: 'Trân trọng nỗ lực vượt khó của bậc sinh thành và chủ động xây dựng nếp tài chính vững chắc cho gia đình.',
    },
  },
  {
    star: 'Cự Môn',
    dimMode: 'HAM',
    epithet: 'Ám tinh chủ Ngôn Ngữ',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Cự Môn hãm địa tại Điền Trạch cảnh báo dễ phát sinh tranh cãi về ranh giới nhà đất, tiếng ồn láng giềng hoặc bất đồng nội bộ khi mua bán tài sản.',
      advice: 'Kiểm tra kỹ sổ đỏ, hàng xóm xung quanh và lập văn bản thỏa thuận minh bạch mọi chi phí sửa chữa.',
    },
    phucDim: {
      claim: 'Cự Môn hãm cư Phúc Đức dễ tạo xu hướng hoài nghi, phân tích quá sâu những điều tiêu cực khiến tâm trí khó đạt trạng thái an nhiên.',
      advice: 'Kiểm chứng giả định bằng dữ kiện thực tế và thực hành giao tiếp trực diện thay vì tự suy diễn.',
    },
    diDim: {
      claim: 'Cự Môn hãm ở Thiên Di báo hiệu khi ra ngoài giao dịch dễ vướng hiểu lầm ngôn từ, khẩu thiệt hoặc bất đồng quan điểm nơi công cộng.',
      advice: 'Nói chậm, trình bày bằng số liệu khách quan và tránh bình phẩm chuyện riêng của người khác.',
    },
    tatBright: {
      claim: 'Cự Môn miếu vượng tại Tật Ách cho thấy hệ tiêu hóa và hô hấp vận hành khá ổn định khi giữ thói quen ăn uống sạch sẽ, nói năng điều độ.',
      advice: 'Giữ ấm vùng cổ họng, uống đủ nước và duy trì thói quen nhai kỹ ăn chậm mỗi bữa.',
    },
    huynhDe: {
      brightClaim: 'Cự Môn miếu vượng cư Huynh Đệ cho thấy anh chị em sắc sảo, thẳng thắn, giỏi tranh luận phân tích và dễ hỗ trợ nhau về pháp lý, giáo dục, truyền thông.',
      brightAdvice: 'Giữ thái độ cầu thị trong mọi cuộc trao đổi để sự thẳng thắn trở thành điểm tựa tin cậy.',
      dimClaim: 'Cự Môn hãm địa tại Huynh Đệ báo hiệu anh chị em dễ khắc khẩu, bất đồng quan điểm hoặc giữ khoảng cách vì lời nói vô tình thiếu mềm mỏng.',
      dimAdvice: 'Ưu tiên lắng nghe hết ý trước khi phản hồi và tránh mang chuyện gia đình ra phân xử nặng lời.',
    },
    tuTuc: {
      brightClaim: 'Cự Môn sáng sủa nhập Tử Tức biểu trưng con cái có năng khiếu hùng biện, tư duy phản biện sắc bén, hợp ngành luật, giảng dạy, nghiên cứu và truyền thông.',
      brightAdvice: 'Khuyến khích con đặt câu hỏi khoa học đi đôi với rèn luyện phép lịch sự và sự thấu cảm khi phản biện.',
      dimClaim: 'Cự Môn hãm địa cư Tử Tức cho thấy cha mẹ và con cái dễ nảy sinh tranh luận gay gắt hoặc hiểu nhầm ý tốt của nhau do cách diễn đạt cứng nhắc.',
      dimAdvice: 'Dùng câu hỏi mở gợi ý thay vì phê bình trực diện để tạo không gian đối thoại an toàn cho con.',
    },
    noBoc: {
      brightClaim: 'Cự Môn miếu vượng cư Nô Bộc đem lại duyên hợp tác với những người bạn có chiều sâu học thuật, khả năng phản biện thẳng thắn giúp mình nhìn rõ góc khuất.',
      brightAdvice: 'Trân trọng lời góp ý trung thực từ cộng sự giỏi chuyên môn và phản hồi dựa trên bằng chứng.',
      dimClaim: 'Cự Môn hãm tại Nô Bộc cảnh báo thị phi, đồn đoán sau lưng hoặc tranh chấp điều khoản nếu hợp tác thiếu văn bản rõ ràng.',
      dimAdvice: 'Mọi phân công nhiệm vụ và quyền lợi với cộng sự cần ghi nhận rõ bằng văn bản, tránh hứa miệng.',
    },
    phuMau: {
      brightClaim: 'Cự Môn miếu vượng thủ Phụ Mẫu cho thấy cha mẹ giỏi lập luận, nghiêm túc trong việc dạy bảo lẽ phải và truyền nền tảng tư duy sắc sảo.',
      brightAdvice: 'Trân trọng sự minh bạch của cha mẹ và duy trì các cuộc trò chuyện chiều sâu giàu lễ độ.',
      dimClaim: 'Cự Môn hãm địa tại Phụ Mẫu cho thấy dễ có khác biệt thế hệ dẫn tới tranh luận kéo dài hoặc hiểu lầm tích tụ nếu thiếu sự nhẫn nại.',
      dimAdvice: 'Chọn lời nói ấm áp, tránh tranh cãi đúng sai trong lúc nóng giận để giữ hòa khí với song thân.',
    },
  },
  {
    star: 'Thiên Tướng',
    dimMode: 'HAM',
    epithet: 'Ấn tinh hành Thủy',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thiên Tướng hãm địa tại Điền Trạch nhắc nhở khi mua bán hoặc đứng tên nhà đất cần đặc biệt kiểm tra chữ ký, giấy tờ pháp lý và nghĩa vụ đồng sở hữu.',
      advice: 'Tránh đứng tên hộ tài sản cho người khác và luôn kiểm tra quy hoạch chính thức tại cơ quan có thẩm quyền.',
    },
    phucDim: {
      claim: 'Thiên Tướng hãm cư Phúc Đức phản ánh tâm lý hay bận lòng vì sự đánh giá của tập thể, đôi lúc chiều lòng người xung quanh mà quên chăm sóc bản thân.',
      advice: 'Xây dựng hệ giá trị tự chủ và cho phép bản thân ưu tiên nhu cầu phục hồi tinh thần chính đáng.',
    },
    diDim: {
      claim: 'Thiên Tướng hãm ở Thiên Di báo hiệu khi giao tế bên ngoài dễ vướng tình huống đứng giữa hòa giải hoặc gánh trách nhiệm thay người khác.',
      advice: 'Xác định rõ vai trò đại diện của mình trong mỗi giao dịch và tránh ký cam kết bảo lãnh vượt thẩm quyền.',
    },
    tatBright: {
      claim: 'Thiên Tướng miếu vượng tại Tật Ách mang khí Ấn tinh điều hòa, giúp thể trạng tương đối bền vững và ít gặp rối loạn đột ngột khi giữ kỷ luật ăn ngủ.',
      advice: 'Chăm sóc da liễu, hệ tiết niệu và giữ chế độ uống đủ nước sạch mỗi ngày.',
    },
    huynhDe: {
      brightClaim: 'Thiên Tướng miếu vượng cư Huynh Đệ cho thấy anh chị em lịch thiệp, trọng tình nghĩa, biết giữ chữ tín và sẵn sàng hỗ trợ nhau lúc cần.',
      brightAdvice: 'Duy trì sự công bằng và tôn trọng vai trò của từng anh chị em trong mọi việc lớn của gia đình.',
      dimClaim: 'Thiên Tướng hãm tại Huynh Đệ cho thấy anh chị em đôi lúc ngại nói thẳng khó khăn thực tế hoặc dễ vướng rắc rối vì nể nang khi cho vay mượn.',
      dimAdvice: 'Giữ nguyên tắc giúp đỡ trong khả năng cho phép thay vì nể nang ký nhận cam kết ngoài sức mình.',
    },
    tuTuc: {
      brightClaim: 'Thiên Tướng sáng sủa nhập Tử Tức biểu trưng con cái đoan trang, lễ độ, có trách nhiệm, dễ thành công trong các vai trò quản trị, ngoại giao và dịch vụ chuẩn mực.',
      brightAdvice: 'Khuyến khích con giữ vững chính kiến độc lập bên cạnh sự lịch thiệp và tinh thần hợp tác.',
      dimClaim: 'Thiên Tướng hãm cư Tử Tức nhắc nhở cần giúp con rèn bản lĩnh quyết đoán, tránh tâm lý do dự phụ thuộc quá nhiều vào nhận xét bên ngoài.',
      dimAdvice: 'Tạo cơ hội cho con tự lập kế hoạch học tập và chịu trách nhiệm với lựa chọn của chính mình.',
    },
    noBoc: {
      brightClaim: 'Thiên Tướng miếu vượng cư Nô Bộc giúp xây dựng đội ngũ trợ lý, đối tác lịch thiệp, tận tâm, biết giữ thể diện và hỗ trợ vận hành trơn tru.',
      brightAdvice: 'Giao quyền điều phối đi kèm chuẩn mực đạo đức rõ ràng để xây dựng tập thể chuyên nghiệp.',
      dimClaim: 'Thiên Tướng hãm tại Nô Bộc cảnh báo dễ bị lợi dụng lòng tin hoặc cộng sự thiếu trung thực trong khâu giấy tờ, chứng từ nếu buông lỏng kiểm soát.',
      dimAdvice: 'Áp dụng quy trình phê duyệt hai lớp cho hợp đồng và thanh toán tài chính.',
    },
    phuMau: {
      brightClaim: 'Thiên Tướng miếu vượng thủ Phụ Mẫu chủ về cha mẹ nhã nhặn, trọng lễ nghĩa, giữ gìn thanh danh gia đình và là tấm gương về cách đối nhân xử thế.',
      brightAdvice: 'Tiếp nối nếp sống đàng hoàng, trọng chữ tín của gia đình và bày tỏ lòng biết ơn bằng hành động đều đặn.',
      dimClaim: 'Thiên Tướng hãm tại Phụ Mẫu cho thấy song thân phải lo giữ thể diện gia đình giữa nhiều áp lực đời sống, ít khi chia sẻ khó khăn riêng với con.',
      dimAdvice: 'Quan tâm tinh tế đến sức khỏe và gánh nặng tài chính của cha mẹ để kịp thời san sẻ.',
    },
  },
  {
    star: 'Thiên Lương',
    dimMode: 'HAM',
    epithet: 'Ấm tinh hành Mộc',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thiên Lương hãm địa tại Điền Trạch phản ánh chuyện nhà cửa dễ liên quan tới tài sản cũ cần tu sửa nhiều lần hoặc phải tự gây dựng xa quê hương.',
      advice: 'Đánh giá kỹ chi phí cải tạo thực tế trước khi nhận hoặc mua nhà cũ để tránh đội ngân sách.',
    },
    phucDim: {
      claim: 'Thiên Lương hãm cư Phúc Đức cho thấy nội tâm nặng nguyên tắc đạo đức nhưng đôi khi quá khắt khe với bản thân và người xung quanh.',
      advice: 'Thực hành lòng bao dung linh hoạt, phân biệt giữa chuẩn mực cốt lõi và tiểu tiết đời thường.',
    },
    diDim: {
      claim: 'Thiên Lương hãm ở Thiên Di báo hiệu khi đi xa làm việc dễ gặp hoàn cảnh phải tự thân xoay xở, hay thay đổi chỗ ở hoặc môi trường công tác.',
      advice: 'Xây dựng kỹ năng chuyên môn di động cao và giữ mạng lưới cố vấn đáng tin cậy ở nhiều nơi.',
    },
    tatBright: {
      claim: 'Thiên Lương miếu vượng tại Tật Ách là Ấm tinh giải ách và kéo dài tuổi thọ nổi bật, giúp cơ thể có khả năng vượt qua bệnh vặt bền bỉ.',
      advice: 'Duy trì lối sống dưỡng sinh thanh đạm, ưu tiên thực phẩm tự nhiên và giấc ngủ đúng giờ.',
    },
    huynhDe: {
      brightClaim: 'Thiên Lương miếu vượng cư Huynh Đệ chủ về anh chị em nhân hậu, sống có trước có sau, thường có người trưởng thành chín chắn đứng ra che chở gia đình.',
      brightAdvice: 'Trân trọng lời khuyên kinh nghiệm của anh chị lớn và duy trì tình cảm gia tộc bền chặt.',
      dimClaim: 'Thiên Lương hãm tại Huynh Đệ cho thấy anh chị em có thể sống xa nhau hoặc mỗi người mang một chuẩn mực nguyên tắc khác nhau nên khó sống chung.',
      dimAdvice: 'Giữ khoảng cách sinh hoạt hợp lý đi đôi với sự thăm hỏi ân cần để tình thân luôn bền đẹp.',
    },
    tuTuc: {
      brightClaim: 'Thiên Lương sáng sủa nhập Tử Tức biểu trưng con cái nhân ái, chín chắn sớm, có năng khiếu sư phạm, y dược, nghiên cứu và sống giàu lòng hiếu thảo.',
      brightAdvice: 'Khích lệ con phát triển tư duy phản biện hiện đại song hành cùng nền tảng đạo đức vững vàng.',
      dimClaim: 'Thiên Lương hãm cư Tử Tức nhắc nhở không nên áp đặt kinh nghiệm cũ quá cứng nhắc khiến con cái thấy gò bó khi bước vào thời đại mới.',
      dimAdvice: 'Đóng vai người cố vấn lắng nghe thay vì người giám sát để con tự tin trưởng thành.',
    },
    noBoc: {
      brightClaim: 'Thiên Lương miếu vượng cư Nô Bộc đem lại duyên gặp bậc tiền bối, thầy giỏi và bạn bè chính trực sẵn sàng chỉ dẫn bằng kinh nghiệm thực tế.',
      brightAdvice: 'Giữ thái độ khiêm tốn học hỏi và tri ân những người từng nâng đỡ mình trên đường nghề.',
      dimClaim: 'Thiên Lương hãm tại Nô Bộc cho thấy cộng sự đôi khi bảo thủ, chậm thích ứng với đổi mới hoặc hay góp ý theo lối giáo điều.',
      dimAdvice: 'Đặt tiêu chuẩn đầu ra cụ thể và minh họa thay đổi bằng số liệu thực nghiệm dễ thuyết phục.',
    },
    phuMau: {
      brightClaim: 'Thiên Lương miếu vượng thủ Phụ Mẫu chủ về cha mẹ nhân từ, trường thọ, giàu vốn sống đạo lý và là mái ấm che chở tinh thần vững bền cho con cái.',
      brightAdvice: 'Chăm lo sức khỏe tuổi già cho song thân và lưu giữ những giá trị gia phong tốt đẹp cho thế hệ sau.',
      dimClaim: 'Thiên Lương hãm tại Phụ Mẫu phản ánh cha mẹ cả đời lo toan nghiêm cẩn, dễ có khoảng cách địa lý hoặc khác biệt quan điểm sống truyền thống với con.',
      dimAdvice: 'Thể hiện sự hiếu kính bằng hành động nhẹ nhàng, kiên nhẫn lắng nghe câu chuyện của cha mẹ.',
    },
  },
  {
    star: 'Thất Sát',
    dimMode: 'HAM',
    epithet: 'Tướng tinh hành Kim',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Thất Sát hãm địa tại Điền Trạch báo hiệu hành trình tạo dựng cơ ngơi nhiều sóng gió, dễ phải mua đi bán lại hoặc tự lập hoàn toàn xa tổ nghiệp.',
      advice: 'Chỉ đầu tư bất động sản đã hoàn thiện pháp lý và tránh quyết định mua bán vội vàng theo cảm xúc.',
    },
    phucDim: {
      claim: 'Thất Sát hãm cư Phúc Đức khiến tinh thần luôn trong trạng thái cảnh giác cao, dễ căng thẳng nội tâm và khó tìm được phút giây thư thái trọn vẹn.',
      advice: 'Rèn các bài tập thở sâu, thể thao sức bền để xả áp lực và học cách tin tưởng cộng sự.',
    },
    diDim: {
      claim: 'Thất Sát hãm ở Thiên Di cảnh báo khi đi xa hay giao dịch ngoài xã hội dễ gặp đối thủ cạnh tranh quyết liệt hoặc biến cố thay đổi kế hoạch đột ngột.',
      advice: 'Chuẩn bị kỹ phương án an toàn đi lại, bảo hiểm rủi ro và giữ sự điềm tĩnh trong mọi va chạm.',
    },
    tatBright: {
      claim: 'Thất Sát miếu vượng tại Tật Ách biểu trưng sức chịu đựng dẻo dai và nghị lực hồi phục thể chất mạnh mẽ khi tuân thủ kỷ luật rèn luyện.',
      advice: 'Chú ý bảo vệ phế khí, khớp vai và tránh lao lực quá ngưỡng trong những giai đoạn nước rút.',
    },
    huynhDe: {
      brightClaim: 'Thất Sát miếu vượng cư Huynh Đệ cho thấy anh chị em có bản lĩnh độc lập cao, quyết đoán, tự thân lập nghiệp mạnh mẽ không ỷ lại gia đình.',
      brightAdvice: 'Tôn trọng sự tự chủ của nhau và hỗ trợ nhau bằng thông tin, nguồn lực chiến lược khi cần.',
      dimClaim: 'Thất Sát hãm địa tại Huynh Đệ phản ánh anh chị em cá tính mạnh, dễ khắc khẩu hoặc sống tách biệt sớm để tránh va chạm quan điểm.',
      dimAdvice: 'Giữ giao tiếp ngắn gọn, thẳng thắn trên tinh thần tôn trọng và tránh can thiệp sâu đời tư của nhau.',
    },
    tuTuc: {
      brightClaim: 'Thất Sát sáng sủa nhập Tử Tức cho thấy con cái có khí phách độc lập, bản lĩnh vượt khó cao và sớm định hình ý chí tự chủ mạnh mẽ.',
      brightAdvice: 'Rèn cho con kênh thể thao, kỷ luật tích cực và đồng hành bằng sự tôn trọng thay vì áp chế.',
      dimClaim: 'Thất Sát hãm cư Tử Tức cảnh báo tính cách thế hệ sau khá cứng cỏi, dễ phản kháng nếu cha mẹ giáo dục bằng mệnh lệnh cứng nhắc.',
      dimAdvice: 'Thiết lập thỏa thuận rõ ràng về quyền lợi đi đôi trách nhiệm và khen ngợi kịp thời nỗ lực của con.',
    },
    noBoc: {
      brightClaim: 'Thất Sát miếu vượng cư Nô Bộc thuận lợi chiêu mộ nhân sự thực chiến, dám xông pha mở thị trường và xử lý khủng hoảng quyết liệt.',
      brightAdvice: 'Giao quyền hạn rành mạch đi kèm cơ chế kiểm soát rủi ro và chia thưởng xứng đáng theo chiến công.',
      dimClaim: 'Thất Sát hãm tại Nô Bộc cảnh báo dễ gặp cộng sự nóng nảy, cạnh tranh ngầm hoặc bất đồng gay gắt khi chia quyền lợi dự án.',
      dimAdvice: 'Ký hợp đồng bảo mật, phân định thẩm quyền dứt khoát và kiểm soát chặt khâu tài chính cốt lõi.',
    },
    phuMau: {
      brightClaim: 'Thất Sát miếu vượng thủ Phụ Mẫu chủ về cha mẹ có ý chí thép, vượt qua nhiều thử thách thời cuộc và rèn cho con bản lĩnh đứng vững trước sóng gió.',
      brightAdvice: 'Học hỏi sự kiên cường của song thân đồng thời mang thêm sự mềm mại ấm áp vào không khí gia đình.',
      dimClaim: 'Thất Sát hãm địa tại Phụ Mẫu cho thấy gia đình buổi đầu nhiều gian khó hoặc cha mẹ nghiêm khắc, ít biểu đạt dịu dàng khiến con sớm phải tự lập.',
      dimAdvice: 'Chủ động quan tâm sức khỏe xương khớp, hô hấp của cha mẹ và hóa giải khoảng cách bằng sự chân thành.',
    },
  },
  {
    star: 'Phá Quân',
    dimMode: 'HAM',
    epithet: 'Hao tinh Tiên Phong hành Thủy',
    sourceBase: '紫微斗數全書 · 卷二 (zh_ziwei_doushu_quanshu.md)',
    dienDim: {
      claim: 'Phá Quân hãm địa tại Điền Trạch báo hiệu cơ ngơi dễ phải đập đi sửa lại nhiều lần, thay đổi nơi cư trú hoặc hao tổn tiền của vì cải tạo thiếu dự toán.',
      advice: 'Lập dự toán xây sửa chi tiết cộng thêm quỹ dự phòng và ưu tiên mua nhà hoàn thiện sẵn chất lượng tốt.',
    },
    phucDim: {
      claim: 'Phá Quân hãm cư Phúc Đức phản ánh nội tâm luôn thôi thúc thay đổi, khó ngồi yên tận hưởng thành quả sẵn có khiến tinh thần hay lao lực.',
      advice: 'Dành thời gian ghi nhận thành quả đã đạt được trước khi mở ra mục tiêu mới và giữ nhịp nghỉ ngơi đều.',
    },
    diDim: {
      claim: 'Phá Quân hãm ở Thiên Di báo hiệu khi đi xa lập nghiệp buổi đầu nhiều vất vả, phải trải qua giai đoạn thử sai trước khi định hình được vị thế.',
      advice: 'Nghiên cứu kỹ thị trường bản địa và dự phòng tài chính tối thiểu sáu tháng sinh hoạt khi chuyển vùng.',
    },
    tatBright: {
      claim: 'Phá Quân miếu vượng tại Tật Ách cho thấy năng lượng tái tạo cơ thể mạnh mẽ, chịu áp lực tốt nếu giữ kỷ luật ngủ nghỉ và dinh dưỡng.',
      advice: 'Chú trọng bù nước khoáng, chăm sóc răng miệng và tập luyện đều độ để giải tỏa năng lượng dư thừa.',
    },
    huynhDe: {
      brightClaim: 'Phá Quân miếu vượng cư Huynh Đệ cho thấy anh chị em giàu tinh thần tiên phong, năng động, dám đổi mới và có khả năng tự mở lối đi riêng.',
      brightAdvice: 'Khích lệ sáng kiến của nhau song giữ tài chính độc lập để mỗi người tự chịu trách nhiệm với rủi ro của mình.',
      dimClaim: 'Phá Quân hãm tại Huynh Đệ biểu thị anh chị em khó ở chung lâu dài, quan điểm sống khác biệt lớn và dễ hao tổn nếu hùn vốn thiếu kế hoạch.',
      dimAdvice: 'Giữ tình thân bằng sự tôn trọng không gian sống riêng và tránh đứng ra vay vốn chung.',
    },
    tuTuc: {
      brightClaim: 'Phá Quân sáng sủa nhập Tử Tức chủ về con cái hiếu động, sáng tạo táo bạo, thích khám phá công nghệ mới và không ngại bước ra khỏi khuôn mẫu cũ.',
      brightAdvice: 'Tạo môi trường học tập thực nghiệm, kỹ thuật sáng tạo và dạy con cách quản trị rủi ro từ sớm.',
      dimClaim: 'Phá Quân hãm cư Tử Tức nhắc nhở con cái có cá tính bốc đồng, dễ thay đổi sở thích đột ngột nếu không được hướng dẫn kỷ luật mềm dẻo.',
      dimAdvice: 'Kiên nhẫn định hướng từng bước, tránh la mắng gay gắt và khuyến khích con hoàn thành dự án nhỏ đến cuối.',
    },
    noBoc: {
      brightClaim: 'Phá Quân miếu vượng cư Nô Bộc thuận lợi xây dựng đội ngũ sáng tạo đột phá, giỏi triển khai dự án mới và xoay chuyển cục diện thị trường.',
      brightAdvice: 'Kết hợp nhân sự tiên phong với bộ phận vận hành chuẩn quy trình để giữ thành quả sau mỗi đợt bứt phá.',
      dimClaim: 'Phá Quân hãm tại Nô Bộc cảnh báo nhân sự hay biến động, dễ phát sinh cộng sự phá vỡ thỏa thuận cũ hoặc làm hao hụt tài nguyên dự án.',
      dimAdvice: 'Phân quyền rõ ràng, bảo lưu dữ liệu hệ thống tập trung và kiểm tra tiến độ theo từng mốc ngắn.',
    },
    phuMau: {
      brightClaim: 'Phá Quân miếu vượng thủ Phụ Mẫu cho thấy cha mẹ năng động, dám thay đổi hoàn cảnh sống và sớm mở mang tư duy hiện đại cho con cái.',
      brightAdvice: 'Trân trọng tinh thần dấn thân của song thân và hỗ trợ cha mẹ duy trì nếp sinh hoạt an tĩnh hơn khi về già.',
      dimClaim: 'Phá Quân hãm địa tại Phụ Mẫu phản ánh gia cảnh thuở nhỏ có nhiều dịch chuyển hoặc cha mẹ vất vả bôn ba nên đương số sớm rèn tính tự lập.',
      dimAdvice: 'Chủ động xây dựng nền tảng ổn định cho gia đình hiện tại và chăm lo sức khỏe thận thủy, giấc ngủ cho cha mẹ.',
    },
  },
];

const VCD_PALACES = [
  {
    palace: 'Mệnh',
    domain: 'menh',
    opposite: 'Thiên Di',
    pureClaim: 'Cung Mệnh Vô Chính Diệu (không gặp Tuần Triệt) chủ về tâm thế linh hoạt, khả năng thích ứng cao và mượn mạnh khí lực chính tinh từ đối cung Thiên Di.',
    pureAdvice: 'Chọn môi trường sống, thầy dẫn dắt và tập thể chất lượng cao vì hoàn cảnh bên ngoài tác động trực tiếp đến tầm vóc phát triển.',
    ktClaim: 'Cung Mệnh Vô Chính Diệu đắc Tuần Trung hoặc Triệt Lộ án ngữ tạo thế "Vô Chính Diệu đắc Không" giúp nội lực tụ khí, càng qua rèn luyện càng vững bản lĩnh.',
    ktAdvice: 'Kiên định xây dựng một nền tảng chuyên môn sâu trong giai đoạn đầu đời để tạo bước bật vững chắc từ trung vận.',
  },
  {
    palace: 'Huynh Đệ',
    domain: 'huynh_de',
    opposite: 'Nô Bộc',
    pureClaim: 'Cung Huynh Đệ Vô Chính Diệu (thuần cách) cho thấy mối dây anh chị em linh hoạt, thường ít người hoặc sống xa nhau, mượn lực chiếu từ trục Nô Bộc.',
    pureAdvice: 'Chủ động giữ liên lạc định kỳ và mở rộng tình cảm tương trợ với những người bạn thân như anh em kết nghĩa.',
    ktClaim: 'Cung Huynh Đệ Vô Chính Diệu hội Tuần Trung hoặc Triệt Lộ báo hiệu anh chị em mỗi người tự lập phương xa, giữ sự êm đềm nhờ tách bạch công việc.',
    ktAdvice: 'Tôn trọng sự độc lập của từng thành viên và dành sự quan tâm thiết thực trong những cột mốc quan trọng.',
  },
  {
    palace: 'Phu Thê',
    domain: 'phu_the',
    opposite: 'Quan Lộc',
    pureClaim: 'Cung Phu Thê Vô Chính Diệu (thuần cách) mượn trực tiếp hệ chính tinh từ Quan Lộc, cho thấy nhân duyên gắn mật thiết với môi trường học tập và sự nghiệp.',
    pureAdvice: 'Xây dựng sự nghiệp vững vàng và tiêu chí bạn đời rõ ràng để thu hút người đồng hành cùng tần số phát triển.',
    ktClaim: 'Cung Phu Thê Vô Chính Diệu gặp Tuần hoặc Triệt án ngữ khuyên nên kết hôn muộn một nhịp khi tâm tính đã đằm chín để gia đạo bền lâu.',
    ktAdvice: 'Ưu tiên tìm hiểu sâu về hệ giá trị sống chung trước khi tiến tới hôn nhân thay vì quyết định vội vàng.',
  },
  {
    palace: 'Tử Tức',
    domain: 'tu_tuc',
    opposite: 'Điền Trạch',
    pureClaim: 'Cung Tử Tức Vô Chính Diệu (thuần cách) mượn khí chính tinh từ đối cung Điền Trạch, nhấn mạnh môi trường gia đình yên ấm là bệ phóng quyết định cho con cái.',
    pureAdvice: 'Chăm chút nếp sinh hoạt gia đình hài hòa và đầu tư giáo dục nền tảng ngay từ không gian sống hàng ngày.',
    ktClaim: 'Cung Tử Tức Vô Chính Diệu hội Tuần Trung hoặc Triệt Lộ cho thấy kế hoạch sinh dưỡng con cái nên chuẩn bị chu đáo về sức khỏe và tài chính từ sớm.',
    ktAdvice: 'Giữ tâm thế thư thái, kiểm tra sức khỏe sinh sản khoa học và nuôi dạy con theo hướng tự lập sớm.',
  },
  {
    palace: 'Tài Bạch',
    domain: 'tai',
    opposite: 'Phúc Đức',
    pureClaim: 'Cung Tài Bạch Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Phúc Đức, phản ánh dòng tiền gắn chặt với uy tín cá nhân, phúc ấm và dịch vụ tri thức.',
    pureAdvice: 'Xây dựng nguồn thu bền từ chất xám và uy tín dài hạn thay vì chạy theo lợi nhuận chộp giật.',
    ktClaim: 'Cung Tài Bạch Vô Chính Diệu có Tuần hoặc Triệt án ngữ giúp tiết chế thất thoát ngầm, song dòng tiền lớn thường mở khóa rõ nét hơn sau tuổi ba mươi.',
    ktAdvice: 'Thiết lập thói quen trích lập quỹ dự phòng tự động và tích lũy tài sản an toàn ngay từ những khoản thu đầu tiên.',
  },
  {
    palace: 'Tật Ách',
    domain: 'tat_ach',
    opposite: 'Phụ Mẫu',
    pureClaim: 'Cung Tật Ách Vô Chính Diệu (thuần cách) cho thấy thể trạng ít mang bệnh cố hữu nặng nhưng nhạy cảm với nhịp sinh hoạt và yếu tố di truyền từ đối cung Phụ Mẫu.',
    pureAdvice: 'Tầm soát sức khỏe định kỳ theo tiền sử gia đình và duy trì chế độ vận động, giấc ngủ điều độ.',
    ktClaim: 'Cung Tật Ách Vô Chính Diệu đắc Tuần Trung hoặc Triệt Lộ án ngữ là dấu hiệu giảm nhẹ tai ách, giúp nhiều rủi ro sức khỏe chuyển nặng thành nhẹ.',
    ktAdvice: 'Không chủ quan trước các triệu chứng nhỏ kéo dài; giữ thói quen kiểm tra y tế chủ động mỗi năm.',
  },
  {
    palace: 'Thiên Di',
    domain: 'thien_di',
    opposite: 'Mệnh',
    pureClaim: 'Cung Thiên Di Vô Chính Diệu (thuần cách) mượn khí chính tinh từ cung Mệnh chiếu ra, cho thấy thành công bên ngoài phản ánh trực tiếp thực lực nội tại.',
    pureAdvice: 'Củng cố năng lực lõi vững chắc trước khi mở rộng thị trường hoặc chuyển địa bàn lập nghiệp xa quê.',
    ktClaim: 'Cung Thiên Di Vô Chính Diệu gặp Tuần hoặc Triệt án ngữ nhắc nhở bước khởi đầu khi xuất hành xa quê cần thận trọng, chậm mà chắc mới giữ được thành quả.',
    ktAdvice: 'Khảo sát kỹ pháp lý, văn hóa nơi đến và chuẩn bị hậu cần chu đáo cho mọi kế hoạch di chuyển lớn.',
  },
  {
    palace: 'Nô Bộc',
    domain: 'no_boc',
    opposite: 'Huynh Đệ',
    pureClaim: 'Cung Nô Bộc Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Huynh Đệ, cho thấy chất lượng vòng bạn bè phản chiếu phong cách ứng xử gần gũi như người nhà.',
    pureAdvice: 'Chọn lọc nhóm cộng sự tinh gọn, tin cậy và phân định rõ ranh giới công việc với tình cảm cá nhân.',
    ktClaim: 'Cung Nô Bộc Vô Chính Diệu hội Tuần Trung hoặc Triệt Lộ biểu hiện vòng giao du gọn gàng, ít bè phái ồn ào nhưng tránh được nhiều thị phi xã giao.',
    ktAdvice: 'Tự nắm giữ kỹ năng cốt lõi và dữ liệu quan trọng thay vì phụ thuộc hoàn toàn vào nhân sự bên ngoài.',
  },
  {
    palace: 'Quan Lộc',
    domain: 'quan',
    opposite: 'Phu Thê',
    pureClaim: 'Cung Quan Lộc Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Phu Thê, biểu thị sự nghiệp linh hoạt đa ngành và dễ tỏa sáng trong vai trò tham mưu, kết nối.',
    pureAdvice: 'Chọn môi trường tổ chức chuyên nghiệp hoặc đồng sáng lập ăn ý để nhân rộng giá trị năng lực bản thân.',
    ktClaim: 'Cung Quan Lộc Vô Chính Diệu có Tuần hoặc Triệt án ngữ cho thấy đường nghề buổi đầu dễ thử nghiệm vài hướng trước khi chốt đúng lĩnh vực thế mạnh.',
    ktAdvice: 'Tích lũy bộ kỹ năng nền có thể chuyển giao giữa các ngành để mỗi bước chuyển đổi đều nâng cao vị thế.',
  },
  {
    palace: 'Điền Trạch',
    domain: 'dien',
    opposite: 'Tử Tức',
    pureClaim: 'Cung Điền Trạch Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Tử Tức, cho thấy không gian sống gắn liền với sự phát triển của gia đình nhỏ và nhu cầu thực tế.',
    pureAdvice: 'Chọn nơi an cư thuận tiện học tập, sinh hoạt cho cả gia đình và tránh chạy theo diện tích quá sức tài chính.',
    ktClaim: 'Cung Điền Trạch Vô Chính Diệu hội Tuần Trung hoặc Triệt Lộ phản ánh hành trình tự tay tạo dựng nhà cửa tuy đến muộn hơn một nhịp nhưng giữ được bền chắc.',
    ktAdvice: 'Kiên nhẫn tích lũy vốn tự có và kiểm tra kỹ tính pháp lý lâu dài trước khi ký hợp đồng mua nhà.',
  },
  {
    palace: 'Phúc Đức',
    domain: 'phuc',
    opposite: 'Tài Bạch',
    pureClaim: 'Cung Phúc Đức Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Tài Bạch, cho thấy đời sống tinh thần gắn chặt với sự chủ động tài chính và trải nghiệm thực tiễn.',
    pureAdvice: 'Xây dựng sự an tâm từ kỷ luật tài chính minh bạch kết hợp thói quen thiền tĩnh, đọc sách nuôi dưỡng nội tâm.',
    ktClaim: 'Cung Phúc Đức Vô Chính Diệu gặp Tuần hoặc Triệt án ngữ khuyến khích tự xây dựng bình an từ bên trong thay vì dựa vào sự công nhận bên ngoài.',
    ktAdvice: 'Duy trì hoạt động thiện nguyện thầm lặng và giữ nếp sống giản dị để bồi đắp phúc ấm dài lâu.',
  },
  {
    palace: 'Phụ Mẫu',
    domain: 'phu_mau',
    opposite: 'Tật Ách',
    pureClaim: 'Cung Phụ Mẫu Vô Chính Diệu (thuần cách) mượn chính tinh từ đối cung Tật Ách, cho thấy đương số sớm rèn ý thức tự lập và học cách thấu hiểu cha mẹ qua trải nghiệm sống.',
    pureAdvice: 'Chủ động quan tâm sức khỏe song thân và giữ nhịp thăm hỏi ấm áp để gắn kết tình thân qua từng giai đoạn.',
    ktClaim: 'Cung Phụ Mẫu Vô Chính Diệu đắc Tuần Trung hoặc Triệt Lộ án ngữ biểu hiện khoảng cách địa lý hoặc sự tự lập sớm giúp giảm va chạm thế hệ với bậc sinh thành.',
    ktAdvice: 'Gìn giữ hiếu đạo bằng sự chăm lo thiết thực về y tế, tài chính và những cuộc trò chuyện chân thành.',
  },
];

export function buildCat1bChinhTinhFull12Rules() {
  const rules = [];
  let idx = 169;
  const nextId = () => `VM-CT-${String(idx++).padStart(3, '0')}`;

  for (const t of STAR_TRAITS) {
    const dimPol = t.dimMode === 'BINH_OR_KHONG' ? 'TRUNG' : 'HUNG';

    // 1. Remaining 42 dim rules for Điền Trạch, Phúc Đức, Thiên Di
    const dimContexts = [
      { palace: 'Điền Trạch', domain: 'dien', section: '十田宅', data: t.dienDim },
      { palace: 'Phúc Đức', domain: 'phuc', section: '十一福德', data: t.phucDim },
      { palace: 'Thiên Di', domain: 'thien_di', section: '七遷移', data: t.diDim },
    ];
    for (const c of dimContexts) {
      rules.push({
        id: nextId(),
        silo: 'nam-phai',
        stratum: 1,
        domain: c.domain,
        polarity: dimPol,
        when: buildDimCondition(t.star, t.dimMode, c.palace),
        claimVi: c.data.claim,
        actionableAdviceVi: c.data.advice,
        classicalSource: `${t.sourceBase} · ${c.section} (${t.star})`,
      });
    }

    // 2. Remaining 14 bright rules for Tật Ách
    rules.push({
      id: nextId(),
      silo: 'nam-phai',
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: {
        op: 'star_brightness_in',
        star: t.star,
        palace: 'Tật Ách',
        levels: BRIGHT_LEVELS,
      },
      claimVi: t.tatBright.claim,
      actionableAdviceVi: t.tatBright.advice,
      classicalSource: `${t.sourceBase} · 六疾厄 (${t.star})`,
    });

    // 3. Complete 112 Bright/Dim rules for Huynh Đệ, Tử Tức, Nô Bộc, Phụ Mẫu
    const newPalaces = [
      { palace: 'Huynh Đệ', domain: 'huynh_de', section: '二兄弟', data: t.huynhDe },
      { palace: 'Tử Tức', domain: 'tu_tuc', section: '四子女', data: t.tuTuc },
      { palace: 'Nô Bộc', domain: 'no_boc', section: '八奴僕', data: t.noBoc },
      { palace: 'Phụ Mẫu', domain: 'phu_mau', section: '十二父母', data: t.phuMau },
    ];
    for (const p of newPalaces) {
      rules.push({
        id: nextId(),
        silo: 'nam-phai',
        stratum: 1,
        domain: p.domain,
        polarity: 'CAT',
        when: {
          op: 'star_brightness_in',
          star: t.star,
          palace: p.palace,
          levels: BRIGHT_LEVELS,
        },
        claimVi: p.data.brightClaim,
        actionableAdviceVi: p.data.brightAdvice,
        classicalSource: `${t.sourceBase} · ${p.section} (${t.star})`,
      });
      rules.push({
        id: nextId(),
        silo: 'nam-phai',
        stratum: 1,
        domain: p.domain,
        polarity: dimPol,
        when: buildDimCondition(t.star, t.dimMode, p.palace),
        claimVi: p.data.dimClaim,
        actionableAdviceVi: p.data.dimAdvice,
        classicalSource: `${t.sourceBase} · ${p.section} (${t.star})`,
      });
    }
  }

  // 4. 24 Vô Chính Diệu rules across all 12 palaces (12 pure + 12 with Tuần/Triệt)
  for (const v of VCD_PALACES) {
    const hasTuanOrTriet = {
      op: 'or',
      args: [
        { op: 'palace_has_flag', palace: v.palace, flag: 'tuanTrung' },
        { op: 'palace_has_flag', palace: v.palace, flag: 'trietLo' },
      ],
    };

    rules.push({
      id: nextId(),
      silo: 'nam-phai',
      stratum: 1,
      domain: v.domain,
      polarity: 'TRUNG',
      when: {
        op: 'and',
        args: [
          { op: 'vo_chinh_dieu', palace: v.palace, value: true },
          { op: 'not', arg: hasTuanOrTriet },
        ],
      },
      claimVi: v.pureClaim,
      actionableAdviceVi: v.pureAdvice,
      classicalSource: `紫微斗數全書 · 卷二 · 無正曜借對宮論 (${v.palace} ↔ ${v.opposite})`,
    });

    rules.push({
      id: nextId(),
      silo: 'nam-phai',
      stratum: 1,
      domain: v.domain,
      polarity: 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'vo_chinh_dieu', palace: v.palace, value: true },
          hasTuanOrTriet,
        ],
      },
      claimVi: v.ktClaim,
      actionableAdviceVi: v.ktAdvice,
      classicalSource: `紫微斗數全書 · 卷一/二 · 無正曜遇空亡論 (${v.palace})`,
    });
  }

  return rules;
}
