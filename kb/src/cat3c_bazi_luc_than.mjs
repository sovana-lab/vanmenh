/**
 * Category 3c: Bát Tự Lục Thân & Thập Thần × Vượng Nhược × Tứ Quý (120 Rules, silo: "bazi")
 * 100% Clean-Room MIT Synthesis from Public-Domain Classics:
 * - 《淵海子平》 六親總篇 (論父, 論母, 論兄弟姊妹, 論妻妾, 論子息 · zh_bazi_yuan_hai_zi_ping.md:887-1017)
 * - 《滴天髓》 衰旺論 · 寒暖論 (zh_bazi_di_tian_sui.md)
 *
 * 10 Thập Thần × 3 Strength classes × 4 Seasons = 120 rules (`VM-BZ-169..288`),
 * explicitly enriching all kinship & life domains (`phu_mau`, `huynh_de`, `tu_tuc`, `no_boc`,
 * `phu_the`, `tai`, `quan`, `menh`, `phuc`, `dien`, `tat_ach`, `thien_di`).
 */

const SEASONS = [
  {
    key: 'XUAN',
    labelVi: 'Mùa Xuân (Dần–Mão–Thìn)',
    branches: [2, 3, 4],
    climateNote: 'Mộc khí đương lệnh sinh phát, cần cân bằng Hỏa ấm và Kim tỉa gọt',
    seasonAdvice: 'trong tiết Xuân Mộc vượng, nên tiết chế nóng vội và triển khai theo lộ trình rõ ràng',
  },
  {
    key: 'HA',
    labelVi: 'Mùa Hạ (Tỵ–Ngọ–Mùi)',
    branches: [5, 6, 7],
    climateNote: 'Hỏa khí viêm táo mạnh mẽ, cần Thủy nhuận điều hậu để giữ tỉnh táo',
    seasonAdvice: 'trong tiết Hạ Hỏa vượng, chú ý giữ bình tĩnh, nghỉ ngơi giải nhiệt và tránh quyết định bốc đồng',
  },
  {
    key: 'THU',
    labelVi: 'Mùa Thu (Thân–Dậu–Tuất)',
    branches: [8, 9, 10],
    climateNote: 'Kim khí thu liễm sắc bén, cần Hỏa luyện hoặc Thủy thông mạch để mềm hóa',
    seasonAdvice: 'trong tiết Thu Kim sắc, ưu tiên giao tiếp ôn hòa và giữ độ linh hoạt để tránh cứng nhắc',
  },
  {
    key: 'DONG',
    labelVi: 'Mùa Đông (Hợi–Tý–Sửu)',
    branches: [11, 0, 1],
    climateNote: 'Thủy khí hàn lạnh trầm tĩnh, cần Hỏa chiếu ấm để kích hoạt sinh khí',
    seasonAdvice: 'trong tiết Đông Thủy hàn, tăng cường kết nối ấm áp và giữ nhịp hành động đều để tránh trì trệ',
  },
];

const TEN_GOD_PROFILES = [
  {
    tenGod: 'Chính Ấn',
    domainBySeason: ['phu_mau', 'phuc', 'phu_mau', 'menh'],
    refLine: '922',
    hanzi: '正印者，乃生我之身也，母慈淑壽長。',
    hanViet: 'Chính Ấn giả, nãi sinh ngã chi thân dã, mẫu từ thục thọ trường.',
    kinshipVi: 'mẫu thân, nền tảng giáo dục và chỗ dựa học thuật',
    vuong: {
      pol: 'TRUNG',
      claim: 'Chính Ấn hiện trong mệnh Thân Vượng dễ sinh tâm lý dựa dẫm kinh nghiệm cũ hoặc được gia đình bao bọc quá mức, làm giảm tính bứt phá thực chiến',
      advice: 'Chủ động bước ra thực nghiệm bằng hành động cụ thể và chuyển hóa tri thức thành giá trị thương mại.',
    },
    nhuoc: {
      pol: 'CAT',
      claim: 'Chính Ấn trợ lực cho mệnh Thân Nhược là cát thần đắc lực, biểu thị được mẹ hiền, bậc thầy và nền học vấn nâng đỡ vững vàng vượt qua áp lực',
      advice: 'Khai thác tối đa thế mạnh học thuật, bằng cấp chuẩn mực và sự cố vấn từ bậc tiền bối tin cậy.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Chính Ấn gặp mệnh Cân Bằng tạo phẩm chất điềm đạm, hiếu nghĩa với song thân và khả năng học hỏi tích lũy tri thức bền bỉ đường dài',
      advice: 'Giữ nhịp cân bằng giữa nghiên cứu chuyên sâu và ứng dụng thực tiễn để nâng tầm uy tín.',
    },
  },
  {
    tenGod: 'Thiên Ấn',
    domainBySeason: ['phu_mau', 'tat_ach', 'phuc', 'phu_mau'],
    refLine: '890',
    hanzi: '偏印為偏母及祖蔭，機敏深思喜獨闢蹊徑。',
    hanViet: 'Thiên Ấn vi thiên mẫu cập tổ ấm, cơ mẫn thâm tư hỷ độc tịch hề kính.',
    kinshipVi: 'tư duy trực giác sâu, chuyên môn dị biệt và nền tảng tổ ấm',
    vuong: {
      pol: 'TRUNG',
      claim: 'Thiên Ấn xuất hiện ở mệnh Thân Vượng dễ tạo xu hướng suy tư khép kín, hoài nghi hoặc kìm hãm năng lượng sáng tạo cởi mở với người xung quanh',
      advice: 'Thực hành giao tiếp trực diện, tránh tự suy diễn và chia sẻ sáng kiến vào các dự án tập thể.',
    },
    nhuoc: {
      pol: 'CAT',
      claim: 'Thiên Ấn trợ thân trong mệnh Thân Nhược đem lại trực giác sắc bén, năng lực tự học chuyên môn ngách sâu và sức xoay xở linh hoạt khi gặp khó',
      advice: 'Đào sâu một lĩnh vực chuyên biệt ít cạnh tranh như nghiên cứu, phân tích dữ liệu hoặc y học.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Thiên Ấn kết hợp mệnh Cân Bằng nuôi dưỡng óc quan sát tinh tường, khả năng tổng hợp đa ngành và chiều sâu tinh thần độc lập',
      advice: 'Định kỳ đối chiếu góc nhìn độc lập với phản hồi thực địa để giữ giải pháp sát đời sống.',
    },
  },
  {
    tenGod: 'Thiên Tài',
    domainBySeason: ['phu_mau', 'tai', 'phu_mau', 'thien_di'],
    refLine: '908',
    hanzi: '偏財是父，臨生旺得父福蔭亦主商貿靈活。',
    hanViet: 'Thiên Tài thị phụ, lâm sinh vượng đắc phụ phúc ấm diệc chủ thương mậu linh hoạt.',
    kinshipVi: 'phụ thân, tầm nhìn thương mại rộng và dòng tiền lưu động',
    vuong: {
      pol: 'CAT',
      claim: 'Thiên Tài gặp mệnh Thân Vượng đủ nội lực gánh tài lớn, biểu trưng sự hào phóng thực tế, duyên hỗ trợ từ cha và nhạy bén nắm bắt cơ hội thương mại',
      advice: 'Mở rộng kênh đầu tư kinh doanh có kiểm soát rủi ro và giữ thói quen trích lập tài sản bền.',
    },
    nhuoc: {
      pol: 'TRUNG',
      claim: 'Thiên Tài xuất hiện trên nền Thân Nhược báo hiệu nhiều cơ hội tài chính lướt qua nhưng dễ quá sức gánh vác nếu đầu tư dàn trải một mình',
      advice: 'Hợp tác cùng đồng đội vững tay nghề, tránh đầu cơ đòn bẩy và quan tâm sức khỏe người cha nhiều hơn.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Thiên Tài điều hòa trong mệnh Cân Bằng giúp cân đối tốt giữa cơ hội kinh doanh năng động, quan hệ thân tình với cha và kỷ luật tài chính',
      advice: 'Phân bổ ngân sách rõ giữa dòng vốn kinh doanh linh hoạt và quỹ dự phòng an toàn.',
    },
  },
  {
    tenGod: 'Chính Tài',
    domainBySeason: ['phu_the', 'tai', 'dien', 'phu_the'],
    refLine: '956',
    hanzi: '正財為妻財，財命有氣則妻賢家安積蓄穩固。',
    hanViet: 'Chính Tài vi thê tài, tài mệnh hữu khí tắc thê hiền gia an tích súc ổn cố.',
    kinshipVi: 'tài chính chính thống, gia đạo và sự đảm đang của phối ngẫu',
    vuong: {
      pol: 'CAT',
      claim: 'Chính Tài gặp mệnh Thân Vượng tạo nền tảng tài chính thực chất, biết tích tiểu thành đại và duy trì sinh kế gia đình vững chắc đáng tin cậy',
      advice: 'Tích lũy tài sản sinh dòng tiền đều đặn và cùng bạn đời hoạch định mục tiêu tài chính dài hạn.',
    },
    nhuoc: {
      pol: 'TRUNG',
      claim: 'Chính Tài hiện rõ ở mệnh Thân Nhược dễ tạo áp lực gánh nặng cơm áo và trách nhiệm gia đình vượt sức nếu thiếu sự chia sẻ đồng hành',
      advice: 'Giảm gánh nợ cố định, xây dựng thu nhập theo kỹ năng lõi và phân chia việc nhà công bằng.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Chính Tài phối hợp mệnh Cân Bằng biểu trưng lối sống chừng mực, thu chi minh bạch và hòa khí gia đình ổn định qua nhiều giai đoạn',
      advice: 'Duy trì kỷ luật ngân sách định kỳ và đầu tư nâng cấp chất lượng không gian sống gia đình.',
    },
  },
  {
    tenGod: 'Tỷ Kiên',
    domainBySeason: ['huynh_de', 'no_boc', 'huynh_de', 'menh'],
    refLine: '937',
    hanzi: '比肩者，兄弟也，和順則相助，重疊則防分財。',
    hanViet: 'Tỷ Kiên giả, huynh đệ dã, hòa thuận tắc tương trợ, trùng điệp tắc phòng phân tài.',
    kinshipVi: 'anh chị em đồng trang lứa, bạn bè ngang hàng và tinh thần tự chủ',
    vuong: {
      pol: 'TRUNG',
      claim: 'Tỷ Kiên gặp mệnh Thân Vượng làm tăng tính tự tôn cạnh tranh ngang hàng, dễ bất đồng hoặc phân tán lợi ích khi hùn vốn chung cùng anh em bạn bè',
      advice: 'Giữ tài chính minh bạch độc lập, cạnh tranh lành mạnh bằng năng lực thay vì so bì hơn thua.',
    },
    nhuoc: {
      pol: 'CAT',
      claim: 'Tỷ Kiên trợ lực cho mệnh Thân Nhược là tín hiệu quý về sự đồng hành của anh chị em, đồng nghiệp và bạn bè giúp đương số vững tâm vượt thử thách',
      advice: 'Phát huy mô hình liên doanh hợp tác cùng người đồng chí hướng để nhân đôi sức mạnh thực thi.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Tỷ Kiên hiện trong mệnh Cân Bằng tạo phong thái bình đẳng, trọng tình bạn bè anh em và khả năng phối hợp nhóm hiệu quả không áp đặt',
      advice: 'Nuôi dưỡng mạng lưới bạn bè cùng hệ giá trị và giữ sự sòng phẳng trong hợp tác.',
    },
  },
  {
    tenGod: 'Kiếp Tài',
    domainBySeason: ['huynh_de', 'no_boc', 'tai', 'huynh_de'],
    refLine: '898',
    hanzi: '比劫助弱則為援，過旺見財則防爭奪損耗。',
    hanViet: 'Tỷ Kiếp trợ nhược tắc vi viện, quá vượng kiến Tài tắc phòng tranh đoạt tổn hao.',
    kinshipVi: 'độ nhạy bén xã giao, cạnh tranh thị trường và quan hệ anh em đồng nghiệp',
    vuong: {
      pol: 'HUNG',
      claim: 'Kiếp Tài xuất hiện ở mệnh Thân Vượng cảnh báo dòng tiền dễ bị chia sẻ bất ngờ, chi phí xã giao cao hoặc tranh chấp lợi ích với cộng sự ngang hàng',
      advice: 'Tuyệt đối tránh bảo lãnh vay mượn, ký hợp đồng chặt chẽ và khóa nguồn tích lũy vào tài sản dài hạn.',
    },
    nhuoc: {
      pol: 'CAT',
      claim: 'Kiếp Tài phò trợ mệnh Thân Nhược tiếp thêm dũng khí hành động, tinh thần tương trợ trong nghịch cảnh từ anh em và mạng lưới đồng nghiệp năng động',
      advice: 'Kết nối cộng sự có thế mạnh bổ sung để cùng chinh phục mục tiêu lớn thay vì làm đơn độc.',
    },
    canBang: {
      pol: 'TRUNG',
      claim: 'Kiếp Tài đi cùng mệnh Cân Bằng đem lại sức bật thích nghi nhanh trong thương trường nhưng vẫn cần ranh giới rõ giữa thiện chí xã giao và tài sản riêng',
      advice: 'Kiểm soát chi tiêu cảm tính và thẩm định kỹ mọi lời mời đầu tư từ vòng quan hệ quen biết.',
    },
  },
  {
    tenGod: 'Thực Thần',
    domainBySeason: ['tu_tuc', 'phuc', 'tu_tuc', 'tai'],
    refLine: '906',
    hanzi: '食神有壽主秀氣，吐秀生財且利子息和順。',
    hanViet: 'Thực Thần hữu thọ chủ tú khí, thổ tú sinh tài thả lợi tử tức hòa thuận.',
    kinshipVi: 'phúc thọ, sức sáng tạo ôn hòa và duyên con cái hiền lành',
    vuong: {
      pol: 'CAT',
      claim: 'Thực Thần tiết tú cho mệnh Thân Vượng là cách cục rất đẹp: biến năng lượng dồi dào thành sáng tạo nghệ thuật, chuyên môn tinh tế và phúc khí con cái',
      advice: 'Đầu tư phát triển sản phẩm trí tuệ, dịch vụ chất lượng cao và tận hưởng đời sống văn hóa lành mạnh.',
    },
    nhuoc: {
      pol: 'TRUNG',
      claim: 'Thực Thần hiện trong mệnh Thân Nhược khiến năng lượng dễ tiêu hao vì làm việc cầu toàn hoặc chăm lo cho con cái, người thân quá sức bản thân',
      advice: 'Giữ nhịp nghỉ ngơi điều độ, ưu tiên chất lượng hơn số lượng đầu việc để bảo toàn thể lực.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Thực Thần kết hợp mệnh Cân Bằng đem lại tính khí điềm đạm, gu thưởng thức tinh tế, tài lộc êm đềm và mối quan hệ ấm áp cùng thế hệ sau',
      advice: 'Duy trì thói quen sáng tạo bền bỉ và nuôi dưỡng môi trường gia đình giàu cảm hứng học hỏi.',
    },
  },
  {
    tenGod: 'Thương Quan',
    domainBySeason: ['tu_tuc', 'quan', 'tu_tuc', 'no_boc'],
    refLine: '997',
    hanzi: '傷官聰慧多藝，佩印生財則秀發，忌無制爭鋒。',
    hanViet: 'Thương Quan thông tuệ đa nghệ, bội Ấn sinh Tài tắc tú phát, kỵ vô chế tranh phong.',
    kinshipVi: 'tài hoa đột phá, năng lực phản biện và sự cá tính của thế hệ sau',
    vuong: {
      pol: 'CAT',
      claim: 'Thương Quan phát tiết trên nền Thân Vượng biểu trưng trí tuệ sắc sảo, tài năng độc đáo dám phá bỏ lối mòn cũ và năng lực sáng tạo sản phẩm dẫn đầu',
      advice: 'Hướng năng lượng phản biện vào sáng tạo kỹ thuật, thiết kế sản phẩm và giữ thái độ khiêm tốn nơi công sở.',
    },
    nhuoc: {
      pol: 'HUNG',
      claim: 'Thương Quan tiết khí mệnh Thân Nhược dễ khiến tinh thần căng thẳng, nhạy cảm trước phê bình hoặc nảy sinh lời nói sắc cạnh làm khó quan hệ xung quanh',
      advice: 'Bồi dưỡng sức bền nội tâm, lắng nghe chậm rãi và chọn môi trường chuyên môn tôn trọng chuyên gia.',
    },
    canBang: {
      pol: 'TRUNG',
      claim: 'Thương Quan gặp mệnh Cân Bằng tạo sức hút tư duy mới mẻ và khả năng diễn đạt ấn tượng, rất cần sự mềm mỏng để giữ hòa khí với cấp trên và con cái',
      advice: 'Đưa ra giải pháp thay thế xây dựng mỗi khi phản biện để tài năng được ghi nhận trọn vẹn.',
    },
  },
  {
    tenGod: 'Chính Quan',
    domainBySeason: ['quan', 'tu_tuc', 'phu_the', 'quan'],
    refLine: '1003',
    hanzi: '正官稟中和，主名譽清正、家規嚴明與子息賢良。',
    hanViet: 'Chính Quan bẩm trung hòa, chủ danh dự thanh chính, gia quy nghiêm minh dữ tử tức hiền lương.',
    kinshipVi: 'danh dự công việc, chuẩn mực pháp lý, hôn nhân và nếp giáo dục con cái',
    vuong: {
      pol: 'CAT',
      claim: 'Chính Quan ước thúc mệnh Thân Vượng tạo khuôn phép chuẩn mực cao, giúp năng lực cá nhân chuyển hóa thành uy tín tổ chức, vị thế quản trị và gia phong đàng hoàng',
      advice: 'Tiến thân theo lộ trình minh bạch, giữ trọn chữ tín và xây dựng chuẩn quản trị chuyên nghiệp.',
    },
    nhuoc: {
      pol: 'TRUNG',
      claim: 'Chính Quan hiện trên nền Thân Nhược dễ tạo cảm giác áp lực từ quy định, kỳ vọng xã hội hoặc trách nhiệm công việc đè nặng lên tinh thần',
      advice: 'Tránh ôm đồm quá nhiều vai trò, nhờ sự cố vấn của bậc tiền bối và ưu tiên chăm sóc giấc ngủ.',
    },
    canBang: {
      pol: 'CAT',
      claim: 'Chính Quan phối hợp mệnh Cân Bằng là cấu trúc thanh quý ôn hòa, biểu trưng sự công tâm, đời sống gia đình nề nếp và sự nghiệp tăng tiến vững vàng',
      advice: 'Kiên định chuẩn mực đạo đức nghề nghiệp và bồi đắp kỹ năng lãnh đạo nhân văn.',
    },
  },
  {
    tenGod: 'Thất Sát',
    domainBySeason: ['tu_tuc', 'quan', 'tat_ach', 'thien_di'],
    refLine: '991',
    hanzi: '七殺有制化為權，主果敢擔當與嗣息剛毅。',
    hanViet: 'Thất Sát hữu chế hóa vi quyền, chủ quả cảm đảm đương dữ tự tức cương nghị.',
    kinshipVi: 'ý chí vượt nghịch cảnh, quyền thực thi và bản lĩnh độc lập của con cái',
    vuong: {
      pol: 'CAT',
      claim: 'Thất Sát gặp mệnh Thân Vượng đủ lực gánh áp lực cao ("Thân Sát lưỡng đình"), tạo bản lĩnh xông pha giải quyết khủng hoảng và khẳng định uy quyền thực chiến',
      advice: 'Chọn những bài toán khó có giá trị chiến lược cao và kết hợp tư duy hệ thống để dẫn dắt bền lâu.',
    },
    nhuoc: {
      pol: 'HUNG',
      claim: 'Thất Sát khắc áp mệnh Thân Nhược dễ gây cảm giác căng thẳng kéo dài, mệt mỏi thể chất hoặc gặp môi trường cạnh tranh quá gắt vượt ngưỡng sức bền',
      advice: 'Giảm tải xung đột không cần thiết, tìm quý nhân và tri thức làm điểm tựa chế hóa áp lực từ từ.',
    },
    canBang: {
      pol: 'TRUNG',
      claim: 'Thất Sát đi cùng mệnh Cân Bằng đem lại tinh thần cảnh giác sắc bén và quyết tâm đổi mới, sẽ phát huy tốt nhất khi có phương pháp rèn luyện thể lực và kỷ luật đều',
      advice: 'Giữ lịch vận động xả áp lực định kỳ và biến thách thức thành mục tiêu nâng bậc kỹ năng.',
    },
  },
];

export function buildCat3cBaziLucThanRules() {
  const rules = [];
  let idx = 169;

  for (const tg of TEN_GOD_PROFILES) {
    const strengths = [
      { key: 'THAN_VUONG', labelVi: 'Thân Vượng', data: tg.vuong },
      { key: 'THAN_NHUOC', labelVi: 'Thân Nhược', data: tg.nhuoc },
      { key: 'CAN_BANG', labelVi: 'Cân Bằng', data: tg.canBang },
    ];

    for (const st of strengths) {
      for (let sIdx = 0; sIdx < SEASONS.length; sIdx++) {
        const season = SEASONS[sIdx];
        const domain = tg.domainBySeason[sIdx];
        rules.push({
          id: `VM-BZ-${String(idx++).padStart(3, '0')}`,
          silo: 'bazi',
          stratum: 2,
          domain,
          polarity: st.data.pol,
          when: {
            op: 'and',
            args: [
              { op: 'bazi_has_ten_god', tenGod: tg.tenGod },
              { op: 'bazi_strength_is', value: st.key },
              { op: 'month_branch_in', branches: season.branches },
            ],
          },
          claimVi: `[Tử Bình Lục Thân · ${tg.tenGod} · ${st.labelVi} · ${season.labelVi}] ${st.data.claim}; khí lệnh ${season.climateNote} ảnh hưởng trực tiếp tới ${tg.kinshipVi}.`,
          actionableAdviceVi: `${st.data.advice.replace(/\.$/, '')}; ${season.seasonAdvice}.`,
          classicalSource: `淵海子平 · 六親總篇 & 滴天髓 (${tg.tenGod} · zh_bazi_yuan_hai_zi_ping.md:${tg.refLine})`,
          hanziOriginal: tg.hanzi,
          hanViet: tg.hanViet,
          literalMeaningVi: `Luận Thập Thần ${tg.tenGod} kết hợp thế ${st.labelVi} sinh vào tiết ${season.labelVi} đối với ${tg.kinshipVi}.`,
          classicalStatus: 'verified',
        });
      }
    }
  }

  return rules;
}
