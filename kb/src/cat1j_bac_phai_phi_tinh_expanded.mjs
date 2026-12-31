/**
 * Category 1j (Expanded): Bắc Phái Phi Tinh Tứ Hóa & Trung Châu Tứ Hóa (`silo: "bac-phai-phi-tinh"`, 125 Rules)
 * Combined with `cat1j_bac_phai_phi_tinh.mjs` (40 rules) -> 165 rules total.
 *
 * Strict Bắc Phái Purity Invariants:
 * - ONLY the 18 core Bắc Phái stars (14 Chính tinh + Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc) + Tứ Hóa.
 * - NEVER Miếu/Vượng/Đắc/Hãm (`star_brightness_in`), NEVER Tuần/Triệt (`palace_has_flag`),
 *   NEVER Vòng Thái Tuế / Tràng Sinh / Bác Sỹ, NEVER `Tả Phù`, NEVER `Đại Hạn` / `Đại vận` (use `Đại Vận`).
 * - Clean-room 100% original Vietnamese synthesis (`editorial_synthesis`).
 */

const DOMAIN_MAP = {
  'Mệnh': 'menh',
  'Huynh Đệ': 'huynh_de',
  'Phu Thê': 'phu_the',
  'Tử Tức': 'tu_tuc',
  'Tài Bạch': 'tai',
  'Tật Ách': 'tat_ach',
  'Thiên Di': 'thien_di',
  'Nô Bộc': 'no_boc',
  'Quan Lộc': 'quan',
  'Điền Trạch': 'dien',
  'Phúc Đức': 'phuc',
  'Phụ Mẫu': 'phu_mau',
};

const NGA_CUNG = new Set(['Mệnh', 'Tài Bạch', 'Quan Lộc', 'Điền Trạch', 'Phúc Đức', 'Tật Ách']);

// 1. 48 Phi Hóa Nhập Cung & Xung Chiếu across 12 Palaces (all distinct from VM-BP-001..040)
const PHI_HOA_MATRIX = [
  // Mệnh phi hóa (excluding Mệnh->Tài Lộc/Kỵ & Mệnh->Quan Lộc/Quyền/Khoa/Kỵ already in BP-001..006)
  ['Mệnh', 'Điền Trạch', 'Hóa Lộc', 'NHAP_CUNG', 'dien', 'CAT', 'bản thân chủ tâm vun đắp gia sản, tích lũy nhà đất và xây dựng tổ ấm sung túc', 'ưu tiên đầu tư tích sản thực chất và giữ gìn nề nếp gia đình bền vững'],
  ['Mệnh', 'Điền Trạch', 'Hóa Quyền', 'NHAP_CUNG', 'dien', 'CAT', 'đương số có ý chí làm chủ cơ ngơi, quyết đoán trong quản trị bất động sản và giữ vai trò trụ cột gia đình', 'phân định rạch ròi quyền hạn và trách nhiệm tài chính trong gia đạo'],
  ['Mệnh', 'Điền Trạch', 'Hóa Kỵ', 'NHAP_CUNG', 'dien', 'CAT', 'Mệnh phi Kỵ nhập Điền khố thu tàng — giữ gìn tài sản chặt chẽ, coi trọng nơi an cư nhưng xung chiếu cung Tử Tức', 'cân bằng giữa việc tích lũy giữ của và sự cởi mở trong cách đồng hành cùng con cái'],
  ['Mệnh', 'Phúc Đức', 'Hóa Lộc', 'NHAP_CUNG', 'phuc', 'CAT', 'tâm thế lạc quan, biết tận hưởng giá trị tinh thần và chủ động gieo duyên thiện lành nuôi dưỡng phúc phần', 'duy trì thói quen bồi đắp đời sống tinh thần song hành với kỷ luật tài chính'],
  ['Mệnh', 'Phúc Đức', 'Hóa Kỵ', 'NHAP_CUNG', 'phuc', 'TRUNG', 'hay tự suy ngẫm sâu, dễ đặt nặng tâm tư nội tâm và vô tình xung chiếu cung Tài Bạch', 'rèn thói quen buông bỏ lo âu vụn vặt và giữ sổ sách chi tiêu minh bạch'],
  ['Mệnh', 'Thiên Di', 'Hóa Lộc', 'NHAP_CUNG', 'thien_di', 'CAT', 'năng lượng hướng ngoại mạnh mẽ, ra ngoài dễ tạo thiện cảm, gặp quý nhân và mở rộng thị trường thuận lợi', 'chủ động kết nối đối ngoại, công tác liên vùng hoặc phát triển thương hiệu công chúng'],
  ['Mệnh', 'Thiên Di', 'Hóa Kỵ', 'XUNG_CHIEU', 'thien_di', 'TRUNG', 'khi dịch chuyển ra ngoài dễ gặp áp lực cạnh tranh hoặc tự tạo rào cản phòng thủ trước môi trường lạ', 'chuẩn bị kỹ hồ sơ và kế hoạch dự phòng trước mỗi bước chuyển môi trường sống hay làm việc'],
  ['Mệnh', 'Phu Thê', 'Hóa Lộc', 'NHAP_CUNG', 'phu_the', 'CAT', 'bản thân chủ động dành nhiều tình cảm, sự chăm lo và thiện chí nâng đỡ cho người bạn đời', 'giữ sự trân trọng và giao tiếp ấm áp để tình cảm đôi bên luôn tươi mới'],
  ['Mệnh', 'Phu Thê', 'Hóa Kỵ', 'NHAP_CUNG', 'phu_the', 'TRUNG', 'quan tâm sâu sắc tới hôn nhân nhưng dễ mang tâm lý gắn chặt kỳ vọng hoặc kiểm soát quá mức lên bạn đời', 'trao không gian tự chủ cho đối phương và đối thoại thẳng thắn thay vì giữ suy nghĩ trong lòng'],
  ['Mệnh', 'Huynh Đệ', 'Hóa Lộc', 'NHAP_CUNG', 'huynh_de', 'CAT', 'có duyên gắn bó, sẵn sàng chia sẻ cơ hội và hỗ trợ anh chị em hoặc bạn đồng môn thiết thực', 'giữ nguyên tắc minh bạch tài chính khi hợp tác cùng người thân cận'],
  ['Mệnh', 'Tử Tức', 'Hóa Lộc', 'NHAP_CUNG', 'tu_tuc', 'CAT', 'giàu tình thương với con cái, có duyên hợp tác cổ phần hoặc mở rộng đội ngũ kế cận', 'đồng hành cùng con trên cơ sở lắng nghe và phân công minh bạch khi hợp tác đối ngoại'],
  ['Mệnh', 'Nô Bộc', 'Hóa Kỵ', 'XUNG_CHIEU', 'no_boc', 'TRUNG', 'trong giao kết bạn bè dễ nặng lòng nghĩa khí nhưng lại gặp sự bất đồng quan điểm hoặc khó đồng điệu lâu dài', 'chọn lọc bạn đồng hành cùng hệ giá trị và tách bạch tình cảm với cam kết công việc'],
  ['Mệnh', 'Phụ Mẫu', 'Hóa Khoa', 'NHAP_CUNG', 'phu_mau', 'CAT', 'trọng lễ nghĩa gia phong, dễ tiếp thu tri thức chuẩn mực và giữ hình ảnh chỉn chu trước bậc trưởng bối', 'phát huy nền tảng học thuật, chứng chỉ chính thống và lòng hiếu kính ôn hòa'],
  ['Mệnh', 'Tật Ách', 'Hóa Khoa', 'NHAP_CUNG', 'tat_ach', 'CAT', 'lối sống thiên về điều độ, biết giữ nhịp tự chăm sóc bản thân và giải tỏa căng thẳng bằng tri thức', 'duy trì thói quen sinh hoạt đều đặn và khám định kỳ theo lịch cá nhân'],

  // Tài Bạch phi hóa (excluding Tài->Mệnh Lộc & Tài->Điền Lộc/Kỵ)
  ['Tài Bạch', 'Quan Lộc', 'Hóa Lộc', 'NHAP_CUNG', 'tai', 'CAT', 'dòng tiền sinh ra được tái đầu tư hiệu quả vào mở rộng sự nghiệp, càng đầu tư cho năng lực nghề càng vượng', 'tập trung tái đầu tư vào kỹ năng lõi và hạ tầng nghề nghiệp thay vì tiêu dùng dàn trải'],
  ['Tài Bạch', 'Quan Lộc', 'Hóa Quyền', 'NHAP_CUNG', 'quan', 'CAT', 'dùng nguồn lực tài chính để gia tăng vị thế điều hành và quyền chủ động trong công việc', 'đảm bảo tỷ lệ vốn an toàn trước khi mở rộng quy mô dự án hoặc nhân sự'],
  ['Tài Bạch', 'Quan Lộc', 'Hóa Kỵ', 'NHAP_CUNG', 'tai', 'TRUNG', 'vốn liếng thường xoay vào công việc kinh doanh hoặc chi phí vận hành, cần quản trị vòng quay vốn chặt chẽ', 'tách bạch tài khoản vận hành doanh nghiệp và quỹ dự phòng gia đình'],
  ['Tài Bạch', 'Phúc Đức', 'Hóa Kỵ', 'XUNG_CHIEU', 'phuc', 'TRUNG', 'cách kiếm tiền và chi tiêu dễ tạo áp lực tinh thần hoặc làm hao hụt phần tích lũy nếu chạy theo mong muốn nhất thời', 'thiết lập ngưỡng cắt lỗ và ngân sách chi tiêu định kỳ để giữ tâm thế an ổn'],
  ['Tài Bạch', 'Phu Thê', 'Hóa Lộc', 'NHAP_CUNG', 'phu_the', 'CAT', 'tài chính cá nhân góp phần nuôi dưỡng đời sống hôn nhân sung túc, dễ có sự chia sẻ lợi ích hài hòa với bạn đời', 'thống nhất mục tiêu tài chính gia đình và minh bạch các khoản đầu tư chung'],
  ['Tài Bạch', 'Nô Bộc', 'Hóa Kỵ', 'NHAP_CUNG', 'no_boc', 'HUNG', 'tiền bạc dễ thất thoát qua vay mượn bạn bè, hùn hạp thiếu kiểm soát hoặc chi phí giao tế quá tay', 'hạn chế đứng tên bảo lãnh tín dụng và mọi hợp tác góp vốn phải có hợp đồng rõ ràng'],
  ['Tài Bạch', 'Huynh Đệ', 'Hóa Lộc', 'NHAP_CUNG', 'huynh_de', 'CAT', 'cung Tài phi Lộc nhập Huynh Đệ (Điền Trạch chi Quan — kho lưu động): dòng tiền lưu thông thuận và dễ hỗ trợ người nhà', 'duy trì quỹ thanh khoản hợp lý để đón cơ hội luân chuyển vốn kịp thời'],
  ['Tài Bạch', 'Tử Tức', 'Hóa Kỵ', 'XUNG_CHIEU', 'tu_tuc', 'TRUNG', 'dễ phát sinh khoản chi lớn cho con cái, đối tác hợp tác hoặc hoạt động đối ngoại ngoài dự kiến', 'lập quỹ giáo dục và quỹ hợp tác độc lập để không ảnh hưởng nền tảng Điền Trạch'],

  // Quan Lộc phi hóa (excluding Quan->Tài Lộc & Quan->Phu Thê Kỵ xung)
  ['Quan Lộc', 'Mệnh', 'Hóa Lộc', 'NHAP_CUNG', 'quan', 'CAT', 'công việc thuận tay, thành quả sự nghiệp trực tiếp mang lại phúc lợi, uy tín và niềm vui cho bản thân', 'chọn môi trường nghề nghiệp phát huy đúng sở trường tự nhiên để đi đường dài'],
  ['Quan Lộc', 'Mệnh', 'Hóa Quyền', 'NHAP_CUNG', 'quan', 'CAT', 'nghề nghiệp rèn luyện cho đương số bản lĩnh cầm trịch, trách nhiệm cao và năng lực dẫn dắt tập thể', 'giữ sự điềm tĩnh trong điều phối nhân sự để quyền uy gắn liền với sự nể trọng'],
  ['Quan Lộc', 'Điền Trạch', 'Hóa Lộc', 'NHAP_CUNG', 'dien', 'CAT', 'thành tựu nghề nghiệp chuyển hóa trực tiếp thành gia sản bền vững, cơ ngơi khang trang và ổn định gia đạo', 'gắn thu nhập sự nghiệp với kế hoạch tích lũy bất động sản hoặc tài sản cố định an toàn'],
  ['Quan Lộc', 'Thiên Di', 'Hóa Lộc', 'NHAP_CUNG', 'thien_di', 'CAT', 'công việc mở ra cơ hội giao thương rộng, hợp tác liên vùng hoặc phát triển uy tín thương hiệu bên ngoài', 'mạnh dạn đón các dự án đối ngoại và mở rộng kênh khách hàng ngoài địa bàn quen thuộc'],
  ['Quan Lộc', 'Phụ Mẫu', 'Hóa Khoa', 'NHAP_CUNG', 'phu_mau', 'CAT', 'sự nghiệp mang lại thanh danh cho gia đình, được cấp trên và người dẫn dắt ghi nhận năng lực chuẩn mực', 'giữ đạo đức nghề nghiệp và chuẩn hóa văn bằng, hồ sơ chuyên môn'],
  ['Quan Lộc', 'Nô Bộc', 'Hóa Kỵ', 'NHAP_CUNG', 'no_boc', 'TRUNG', 'áp lực công việc dễ kéo theo va chạm với đồng nghiệp hoặc nhân sự dưới quyền khi tiêu chuẩn quá cao', 'xây dựng quy trình giao việc rõ KPI và đối thoại mang tính xây dựng với đội ngũ'],

  // Điền Trạch phi hóa
  ['Điền Trạch', 'Mệnh', 'Hóa Lộc', 'NHAP_CUNG', 'dien', 'CAT', 'gia đình và nền tảng tài sản hậu phương là bệ phóng vững chắc mang lại sự an tâm và phúc lợi trực tiếp', 'trân trọng nền tảng hậu phương và chăm lo không gian sống hài hòa'],
  ['Điền Trạch', 'Tài Bạch', 'Hóa Lộc', 'NHAP_CUNG', 'tai', 'CAT', 'tài sản cố định và gia đạo sinh dòng tiền thụ động ổn định, hỗ trợ tích cực cho nguồn vốn kinh doanh', 'khai thác hiệu quả tài sản sẵn có theo hướng an toàn pháp lý và dòng tiền bền'],
  ['Điền Trạch', 'Quan Lộc', 'Hóa Quyền', 'NHAP_CUNG', 'quan', 'CAT', 'hậu phương gia đình ủng hộ mạnh mẽ cho vị thế sự nghiệp và cơ sở kinh doanh của đương số', 'tận dụng sự ổn định của gia đình để tập trung phát triển dự án sự nghiệp trọng tâm'],
  ['Điền Trạch', 'Tử Tức', 'Hóa Kỵ', 'XUNG_CHIEU', 'dien', 'TRUNG', 'chuyện nhà cửa, tài sản gia đình dễ phát sinh biến động do chi phí cho con cái hoặc thay đổi nơi ở', 'kiểm tra kỹ quy hoạch và dự phòng ngân sách trước khi mua bán hay cải tạo nhà đất'],
  ['Điền Trạch', 'Phúc Đức', 'Hóa Khoa', 'NHAP_CUNG', 'phuc', 'CAT', 'nếp nhà văn nhã, gia phong ôn hòa góp phần nuôi dưỡng sự bình an tinh thần cho mọi thành viên', 'duy trì truyền thống học hỏi và sinh hoạt gia đình ấm áp, có trật tự'],

  // Phu Thê phi hóa (excluding Phu Thê->Mệnh Lộc/Kỵ)
  ['Phu Thê', 'Quan Lộc', 'Hóa Lộc', 'NHAP_CUNG', 'phu_the', 'CAT', 'người bạn đời hỗ trợ thiết thực cho sự nghiệp, mang lại động lực hoặc nhân duyên tốt trong công việc', 'chia sẻ định hướng nghề nghiệp với bạn đời để cùng đồng lòng xây dựng tương lai'],
  ['Phu Thê', 'Tài Bạch', 'Hóa Lộc', 'NHAP_CUNG', 'tai', 'CAT', 'hôn nhân góp phần gia tăng năng lực tài chính, dễ cùng nhau tạo dựng thu nhập ổn định hơn sau kết hôn', 'quản trị tài chính gia đình minh bạch và thống nhất nguyên tắc đầu tư chung'],
  ['Phu Thê', 'Điền Trạch', 'Hóa Lộc', 'NHAP_CUNG', 'dien', 'CAT', 'bạn đời chung tay xây dựng tổ ấm, tích lũy nhà đất và vun vén gia sản vững chắc', 'cùng bạn đời lập kế hoạch an cư và tích sản từng bước rõ ràng'],
  ['Phu Thê', 'Thiên Di', 'Hóa Kỵ', 'XUNG_CHIEU', 'phu_the', 'TRUNG', 'người phối ngẫu có xu hướng gắn bó nội bộ hoặc dễ nảy sinh lo lắng khi một trong hai người thường xuyên đi xa', 'duy trì kết nối đều đặn khi công tác xa và tạo sự tin cậy minh bạch'],

  // Phúc Đức phi hóa (excluding Phúc->Tài Lộc & Phúc->Tài Kỵ xung)
  ['Phúc Đức', 'Mệnh', 'Hóa Lộc', 'NHAP_CUNG', 'phuc', 'CAT', 'phúc khí tự nhiên nâng đỡ bản mệnh, tâm tính khoan hòa dễ thu hút cơ hội thuận lợi nhẹ nhàng', 'giữ nếp sống thiện lương và chia sẻ giá trị tích cực để bồi đắp phúc nguyên dài lâu'],
  ['Phúc Đức', 'Quan Lộc', 'Hóa Khoa', 'NHAP_CUNG', 'quan', 'CAT', 'tư duy sáng suốt và sự an tịnh nội tâm giúp giải quyết các bài toán nghề nghiệp phức tạp một cách điềm tĩnh', 'rèn luyện tư duy phản biện tỉnh táo và giữ đạo lý chuẩn mực trong sự nghiệp'],
  ['Phúc Đức', 'Phu Thê', 'Hóa Kỵ', 'NHAP_CUNG', 'phu_the', 'TRUNG', 'kỳ vọng tinh thần cao dễ tạo cảm giác khắt khe hoặc khó hài lòng hoàn toàn trong đời sống vợ chồng', 'học cách trân trọng điểm tốt của bạn đời thay vì đòi hỏi sự hoàn hảo tuyệt đối'],

  // Thiên Di, Tử Tức, Huynh Đệ, Nô Bộc, Phụ Mẫu, Tật Ách phi hóa bổ sung
  ['Thiên Di', 'Tài Bạch', 'Hóa Lộc', 'NHAP_CUNG', 'tai', 'CAT', 'cơ hội tài chính đến từ thị trường bên ngoài, giao thương liên vùng hoặc khách hàng phương xa', 'mở rộng kênh phân phối và xây dựng uy tín giao dịch với đối tác bên ngoài'],
  ['Thiên Di', 'Quan Lộc', 'Hóa Quyền', 'NHAP_CUNG', 'quan', 'CAT', 'môi trường xã hội tạo sức bật và trao cho đương số vị thế hành động mạnh mẽ trong sự nghiệp', 'chủ động nhận nhiệm vụ thử thách ở môi trường lớn để khẳng định bản lĩnh'],
  ['Tử Tức', 'Mệnh', 'Hóa Lộc', 'NHAP_CUNG', 'tu_tuc', 'CAT', 'con cái hoặc cộng sự trẻ mang lại niềm vui, sinh khí mới và nguồn trợ lực tự nhiên cho bản thân', 'khích lệ tinh thần tự chủ và sáng tạo của thế hệ kế cận'],
  ['Tử Tức', 'Tài Bạch', 'Hóa Lộc', 'NHAP_CUNG', 'tai', 'CAT', 'hợp tác cổ phần hoặc phát triển sản phẩm mới dễ mang lại nguồn lợi tài chính tích cực', 'lựa chọn đối tác cùng tầm nhìn và quy định rõ tỷ lệ chia sẻ lợi nhuận'],
  ['Huynh Đệ', 'Mệnh', 'Hóa Lộc', 'NHAP_CUNG', 'huynh_de', 'CAT', 'anh chị em hoặc bạn bè thân tình mang lại sự quan tâm chân thành và hỗ trợ thuận lợi', 'trân trọng tình thân và hồi đáp sự giúp đỡ bằng thái độ chân thành, công minh'],
  ['Nô Bộc', 'Tài Bạch', 'Hóa Lộc', 'NHAP_CUNG', 'no_boc', 'CAT', 'khách hàng, đối tác và cộng sự mang lại dòng doanh thu tích cực cho đương số', 'chăm sóc chất lượng dịch vụ và giữ chữ tín với khách hàng lâu năm'],
  ['Phụ Mẫu', 'Quan Lộc', 'Hóa Lộc', 'NHAP_CUNG', 'phu_mau', 'CAT', 'sự dạy dỗ, nền tảng gia đình hoặc cấp trên tạo thuận lợi lớn cho bước tiến nghề nghiệp', 'phát huy nền tảng giáo dục sẵn có kết hợp năng lực tự thân bền bỉ'],
  ['Tật Ách', 'Mệnh', 'Hóa Khoa', 'NHAP_CUNG', 'tat_ach', 'TRUNG', 'cách điều tiết nhịp sinh hoạt và ý thức giữ gìn nề nếp giúp bản thân giữ phong độ ổn định', 'duy trì lịch nghỉ ngơi, vận động đều đặn và tránh làm việc quá sức kéo dài'],
];

// 2. 24 Song Tượng & Tam Tượng Tứ Hóa (stratum 2: Natal Sihua + Phi Hóa / Multi-Flight convergence)
const MULTI_TU_HOA_RULES = [
  {
    domain: 'tai',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Tài Bạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Song Lộc Tụ Tài] Sinh Niên Hóa Lộc tọa Tài Bạch lại thêm Mệnh phi Hóa Lộc nhập Tài: lực sinh tài tự thân cộng hưởng thời cơ tự nhiên giúp dòng thu nhập tăng trưởng rõ nét.',
    actionableAdviceVi: 'Tập trung tối ưu hiệu suất kênh thu nhập chính và tích lũy phần dư vào tài sản bền vững.',
    source: 'Khâm Thiên Tứ Hóa · Song Lộc Giao Hội Tài Bạch Luận',
  },
  {
    domain: 'tai',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Điền Trạch', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tài Bạch', toPalace: 'Điền Trạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Song Lộc Nhập Điền Khố] Sinh Niên Lộc thủ Điền Trạch gặp Tài Bạch phi Lộc nhập Điền: hai dòng tài khí quy tụ về kho tàng, rất thuận cho tích sản dài hạn.',
    actionableAdviceVi: 'Ưu tiên giữ tài sản cố định minh bạch pháp lý và tránh lạm dụng đòn bẩy ngắn hạn.',
    source: 'Khâm Thiên Tứ Hóa · Song Lộc Quy Khố Quyết',
  },
  {
    domain: 'quan',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Quan Lộc', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Quyền Lộc Tụ Quan] Sinh Niên Quyền trấn Quan Lộc phối Mệnh phi Lộc nhập Quan: vừa có uy lực thực thi vừa có duyên nghề nghiệp hanh thông.',
    actionableAdviceVi: 'Kết hợp sự quyết đoán trong điều hành với chính sách khích lệ đội ngũ hài hòa.',
    source: 'Khâm Thiên Tứ Hóa · Quyền Lộc Phùng Quan Luận',
  },
  {
    domain: 'menh',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Mệnh', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Quan Lộc', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Khoa Lộc Tương Tùy] Sinh Niên Khoa thủ Mệnh gặp Quan Lộc phi Lộc nhập Mệnh: tri thức chuẩn mực chuyển hóa trực tiếp thành giá trị nghề nghiệp và thanh danh.',
    actionableAdviceVi: 'Kiên trì con đường chuyên môn sâu và chia sẻ tri thức để mở rộng ảnh hưởng bền vững.',
    source: 'Khâm Thiên Tứ Hóa · Khoa Lộc Tương Phùng Quyết',
  },
  {
    domain: 'tai',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Tài Bạch', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lộc Kỵ Song Phùng Tại Tài] Sinh Niên Lộc tại Tài gặp Mệnh phi Kỵ nhập Tài: cơ hội tiền bạc đi kèm sự chắt chiu và lo âu giữ của, dòng tiền có nhịp lên xuống rõ.',
    actionableAdviceVi: 'Lập quỹ dự phòng rõ ràng và kiểm soát cảm xúc trước các biến động doanh thu ngắn hạn.',
    source: 'Khâm Thiên Tứ Hóa · Lộc Kỵ Đồng Cung Chuyển Hóa Luận',
  },
  {
    domain: 'quan',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Quan Lộc', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Quyền Kỵ Giao Hội Quan Lộc] Quyền và Kỵ cùng tập trung tại Quan Lộc: tinh thần trách nhiệm và áp lực công việc đều cao, làm việc dốc sức nhưng dễ căng thẳng.',
    actionableAdviceVi: 'Phân chia mục tiêu theo từng chặng và giữ ranh giới thời gian nghỉ ngơi rõ ràng.',
    source: 'Khâm Thiên Tứ Hóa · Quyền Kỵ Giao Hội Luận',
  },
  {
    domain: 'phu_the',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Phu Thê', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phu Thê', toPalace: 'Mệnh', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Phu Thê Lộc Kỵ Tương Tác] Phu Thê có Sinh Niên Lộc nhưng phi Kỵ nhập Mệnh: tình cảm sâu đậm giàu sự quan tâm song dễ nảy sinh gắn bó kèm tâm lý giữ chặt.',
    actionableAdviceVi: 'Duy trì đối thoại cởi mở và tôn trọng nhịp riêng của mỗi người trong hôn nhân.',
    source: 'Khâm Thiên Tứ Hóa · Phu Mệnh Lộc Kỵ Giao Thoa Luận',
  },
  {
    domain: 'phuc',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Phúc Đức', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phúc Đức', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Phúc Đức Khoa Lộc Hộ Mệnh] Sinh Niên Khoa tại Phúc Đức phối Phúc phi Lộc nhập Mệnh: tư duy điềm đạm, lạc quan và có khả năng tự điều chỉnh tâm thế vững vàng.',
    actionableAdviceVi: 'Phát huy lối sống cân bằng, đọc sách suy ngẫm và duy trì kết nối lành mạnh với gia tộc.',
    source: 'Khâm Thiên Tứ Hóa · Phúc Mệnh Khoa Lộc Tương Sinh',
  },
  {
    domain: 'thien_di',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Thiên Di', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Thiên Di', transform: 'Hóa Quyền', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Xuất Ngoại Quyền Lộc] Sinh Niên Lộc tại Thiên Di gặp Mệnh phi Quyền ra Thiên Di: năng lực giao tế xã hội mạnh mẽ, dễ tạo dấu ấn lãnh đạo ở môi trường rộng.',
    actionableAdviceVi: 'Chủ động tham gia các diễn đàn chuyên ngành và mở rộng hợp tác ngoài phạm vi quen thuộc.',
    source: 'Khâm Thiên Tứ Hóa · Di Cung Quyền Lộc Xuất Ngoại Cách',
  },
  {
    domain: 'menh',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Quan Lộc', toPalace: 'Tài Bạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tam Hợp Truyền Lộc Mệnh–Quan–Tài] Mệnh phi Lộc nhập Quan, Quan phi Lộc nhập Tài: chuỗi phi hóa liên hoàn tạo cơ chế đam mê nghề nghiệp sinh lợi nhuận thực tế.',
    actionableAdviceVi: 'Giữ mạch tập trung xuyên suốt từ năng lực cá nhân đến sản phẩm và dòng thu nhập.',
    source: 'Khâm Thiên Tứ Hóa · Tam Hợp Phi Lộc Liên Châu Quyết',
  },
  {
    domain: 'tai',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Tài Bạch', toPalace: 'Điền Trạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Điền Trạch', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tài Quy Điền Khố Hồi Mệnh] Tài phi Lộc nhập Điền, Điền phi Lộc hồi Mệnh: chu trình tích sản khép kín trong Lục Nội Cung giúp tiền bạc sinh sôi bền vững.',
    actionableAdviceVi: 'Ưu tiên tích lũy tài sản dài hạn và tái đầu tư từ dòng tiền ổn định thay vì mạo hiểm ngắn hạn.',
    source: 'Khâm Thiên Tứ Hóa · Nội Cung Phi Lộc Tuần Hoàn Luận',
  },
  {
    domain: 'quan',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Quyền', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Quan Lộc', toPalace: 'Mệnh', transform: 'Hóa Khoa', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Quyền Khoa Giao Tế Mệnh–Quan] Mệnh phi Quyền sang Quan, Quan phi Khoa hồi Mệnh: hành động quyết liệt được cân bằng bởi uy tín tri thức và chuẩn mực chuyên môn.',
    actionableAdviceVi: 'Phát huy vai trò điều hành gắn liền đào tạo, chuẩn hóa quy trình và xây dựng uy tín học thuật.',
    source: 'Khâm Thiên Tứ Hóa · Mệnh Quan Quyền Khoa Tương Giao',
  },
  {
    domain: 'menh',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Thiên Di', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Tài Bạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Ngoại Kỵ Xung Mệnh Hữu Tài Lộc Hộ] Sinh Niên Kỵ ở Thiên Di xung Mệnh nhưng Mệnh phi Lộc nhập Tài: bên ngoài nhiều cạnh tranh áp lực, song năng lực kiếm tiền tự thân vẫn vững.',
    actionableAdviceVi: 'Giữ kỷ luật chuyên môn tại thị trường cốt lõi và tránh va chạm xã giao không cần thiết.',
    source: 'Khâm Thiên Tứ Hóa · Ngoại Xung Nội Thu Luận',
  },
  {
    domain: 'phu_the',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Phu Thê', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Quan Lộc', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Phu Quan Truyền Lộc Hồi Mệnh] Phu Thê phi Lộc nhập Quan, Quan phi Lộc hồi Mệnh: hôn nhân hòa hợp tạo hậu thuẫn rõ rệt cho đà thăng tiến sự nghiệp.',
    actionableAdviceVi: 'Cùng bạn đời chia sẻ kế hoạch phát triển và ghi nhận sự đóng góp thầm lặng của đối phương.',
    source: 'Khâm Thiên Tứ Hóa · Phu Quan Mệnh Tam Cung Liên Lộc',
  },
  {
    domain: 'dien',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Điền Trạch', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tài Bạch', toPalace: 'Điền Trạch', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Quyền Kỵ Quy Điền Khố] Sinh Niên Quyền tại Điền Trạch đón Tài Bạch phi Kỵ nhập khố: ý chí tích lũy nhà đất mạnh mẽ và giữ chặt tài sản cố định.',
    actionableAdviceVi: 'Đảm bảo cân đối giữa tài sản cố định và dự trữ tiền mặt để vận hành linh hoạt.',
    source: 'Khâm Thiên Tứ Hóa · Quyền Kỵ Thủ Khố Luận',
  },
  {
    domain: 'no_boc',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Nô Bộc', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Nô Bộc', toPalace: 'Mệnh', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Giao Hữu Lộc Kỵ Giao Thoa] Nô Bộc có Sinh Niên Lộc nhưng phi Kỵ nhập Mệnh: quan hệ xã giao rộng mở bề ngoài song dễ mang lại phiền toái hoặc vướng bận liên đới.',
    actionableAdviceVi: 'Duy trì giao lưu thân thiện nhưng giữ ranh giới chặt chẽ về tài chính và bảo lãnh pháp lý.',
    source: 'Khâm Thiên Tứ Hóa · Tha Cung Lộc Kỵ Nhập Ngã Luận',
  },
  {
    domain: 'phu_mau',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Phụ Mẫu', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phụ Mẫu', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Phụ Mệnh Khoa Lộc Tương Trợ] Sinh Niên Khoa tại Phụ Mẫu phối Phụ phi Lộc nhập Mệnh: được trưởng bối, thầy cô hoặc cấp trên dìu dắt tận tình cả về tri thức lẫn cơ hội.',
    actionableAdviceVi: 'Giữ lễ nghĩa tri ân người dẫn đường và tận dụng cơ hội học tập chuẩn mực.',
    source: 'Khâm Thiên Tứ Hóa · Phụ Mẫu Khoa Lộc Hộ Mệnh',
  },
  {
    domain: 'tu_tuc',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Tử Tức', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tử Tức', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tử Tức Khoa Lộc Hồi Mệnh] Sinh Niên Khoa tại Tử Tức cùng Tử phi Lộc nhập Mệnh: thế hệ sau thanh nhã, hiếu học và việc hợp tác đội nhóm mang lại kết quả hài hòa.',
    actionableAdviceVi: 'Đầu tư giáo dục bài bản cho thế hệ sau và giữ chuẩn mực minh bạch khi hợp tác.',
    source: 'Khâm Thiên Tứ Hóa · Tử Tức Khoa Lộc Hồi Quy',
  },
  {
    domain: 'huynh_de',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Huynh Đệ', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Huynh Đệ', toPalace: 'Tài Bạch', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Huynh Đệ Lộc Xuất Tài Kỵ] Huynh Đệ có Sinh Niên Lộc nhưng phi Kỵ nhập Tài Bạch: tình cảm gia đình tốt nhưng cần rạch ròi tiền bạc khi cùng làm ăn.',
    actionableAdviceVi: 'Giữ hòa khí gia đình bằng cách tách bạch tài chính cá nhân và quy ước góp vốn rõ ràng.',
    source: 'Khâm Thiên Tứ Hóa · Huynh Tài Lộc Kỵ Phản Chiếu',
  },
  {
    domain: 'tat_ach',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Tật Ách', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phúc Đức', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tật Khoa Phúc Lộc Hộ Trì] Sinh Niên Khoa tại Tật Ách phối Phúc Đức phi Lộc nhập Mệnh: tâm thế điềm hòa và nhịp sinh hoạt điều độ giúp duy trì sức bền ổn định.',
    actionableAdviceVi: 'Duy trì thói quen sinh hoạt điều độ, nghỉ ngơi hợp lý và cân bằng thời gian làm việc.',
    source: 'Khâm Thiên Tứ Hóa · Tật Ách Hóa Khoa Điều Hòa Luận',
  },
  {
    domain: 'tai',
    polarity: 'HUNG',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Thiên Di', transform: 'Hóa Kỵ', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phúc Đức', toPalace: 'Tài Bạch', transform: 'Hóa Kỵ', mode: 'XUNG_CHIEU', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Song Kỵ Xung Tuyến Tài Di] Mệnh phi Kỵ ra Thiên Di kết hợp Phúc Đức phi Kỵ xung Tài: dễ hao tâm lực khi bôn ba bên ngoài hoặc chi tiêu thiếu tính toán.',
    actionableAdviceVi: 'Tránh thay đổi môi trường vội vàng và kiểm soát chặt mọi khoản giải ngân đầu tư.',
    source: 'Khâm Thiên Tứ Hóa · Song Kỵ Xung Phá Tuyến Luận',
  },
  {
    domain: 'quan',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Mệnh', silo: 'bac-phai-phi-tinh' },
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Quan Lộc', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Mệnh Lộc Quan Quyền Song Tượng] Sinh Niên Lộc tại Mệnh phối Sinh Niên Quyền tại Quan Lộc: nội lực tự tin kết hợp uy quyền điều hành tạo bước tiến sự nghiệp vững vàng.',
    actionableAdviceVi: 'Chủ động đảm nhận vai trò dẫn dắt dự án trọng điểm và giữ kỷ luật phối hợp tập thể.',
    source: 'Khâm Thiên Tứ Hóa · Sinh Niên Tam Kỳ Phối Hợp Luận',
  },
  {
    domain: 'tai',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Lộc', palace: 'Tài Bạch', silo: 'bac-phai-phi-tinh' },
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Quan Lộc', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tài Lộc Quan Khoa Tương Phụ] Sinh Niên Lộc tại Tài Bạch đi cùng Sinh Niên Khoa tại Quan Lộc: nguồn thu ổn định nhờ uy tín chuyên môn và quy trình làm việc chuẩn mực.',
    actionableAdviceVi: 'Xây dựng thương hiệu chuyên gia bền vững để dòng tiền tăng trưởng ổn định theo năm tháng.',
    source: 'Khâm Thiên Tứ Hóa · Tài Quan Lộc Khoa Song Tượng',
  },
  {
    domain: 'menh',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tài Bạch', toPalace: 'Mệnh', transform: 'Hóa Khoa', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tam Phương Lộc Khoa Hồi Quy] Mệnh gửi Lộc sang Quan và Tài gửi Khoa về Mệnh: sự nghiệp mở rộng đi đôi danh dự minh bạch và quản trị tài chính chừng mực.',
    actionableAdviceVi: 'Giữ vững chuẩn mực minh bạch tài chính để mở rộng quy mô nghề nghiệp an toàn.',
    source: 'Khâm Thiên Tứ Hóa · Mệnh Tài Quan Phi Hóa Hồi Quy',
  },
];

// 3. 21 Tự Hóa Mở Rộng (LY_TAM, HUONG_TAM, SONG_TU_HOA — avoiding duplicates with BP-017..026)
const TU_HOA_EXPANDED = [
  // SONG_TU_HOA (9 palaces)
  ['Mệnh', 'SONG_TU_HOA', 'menh', 'TRUNG', 'cung Mệnh có Song Tự Hóa: nội tâm và cách phản ứng thay đổi nhanh theo hoàn cảnh, vừa giàu khả năng ứng biến vừa dễ tự mâu thuẫn', 'neo giữ nguyên tắc cốt lõi trước mỗi bước chuyển để tránh dao động mục tiêu'],
  ['Tài Bạch', 'SONG_TU_HOA', 'tai', 'TRUNG', 'cung Tài Bạch có Song Tự Hóa: dòng tiền vào ra biến động mạnh, cần kỷ luật kiểm soát thu chi chặt chẽ', 'tự động trích lập quỹ dự phòng ngay khi có thu nhập và tránh đầu cơ cảm tính'],
  ['Quan Lộc', 'SONG_TU_HOA', 'quan', 'TRUNG', 'cung Quan Lộc có Song Tự Hóa: môi trường nghề nghiệp và vai trò công việc nhiều biến chuyển, đòi hỏi khả năng thích nghi liên tục', 'chuẩn bị kỹ năng chuyển đổi đa dạng và giữ trục chuyên môn cốt lõi'],
  ['Điền Trạch', 'SONG_TU_HOA', 'dien', 'TRUNG', 'cung Điền Trạch có Song Tự Hóa: chuyện nhà cửa và tích lũy gia sản dễ có nhiều lần điều chỉnh, nâng cấp hoặc thay đổi địa điểm', 'chú trọng tính thanh khoản và pháp lý khi giao dịch bất động sản'],
  ['Phu Thê', 'SONG_TU_HOA', 'phu_the', 'HUNG', 'cung Phu Thê có Song Tự Hóa: nhịp cảm xúc hôn nhân dễ biến động theo hoàn cảnh nếu thiếu sự lắng nghe và cam kết bền bỉ', 'duy trì đối thoại định kỳ và thống nhất nguyên tắc giải quyết bất đồng'],
  ['Phúc Đức', 'SONG_TU_HOA', 'phuc', 'TRUNG', 'cung Phúc Đức có Song Tự Hóa: đời sống tinh thần nhiều trăn trở và tự điều chỉnh quan điểm sống theo từng Đại Vận', 'giữ nhịp sinh hoạt điều độ và thực hành thói quen tĩnh tâm mỗi ngày'],
  ['Thiên Di', 'SONG_TU_HOA', 'thien_di', 'TRUNG', 'cung Thiên Di có Song Tự Hóa: môi trường giao tế bên ngoài thường xuyên thay đổi, cơ hội và thử thách đến đan xen nhanh', 'kiểm chứng kỹ thông tin đối tác và giữ kế hoạch dự phòng khi di chuyển'],
  ['Nô Bộc', 'SONG_TU_HOA', 'no_boc', 'TRUNG', 'cung Nô Bộc có Song Tự Hóa: vòng bạn bè và cộng sự luân chuyển nhanh, khó giữ mãi một nhóm hợp tác cố định', 'thiết lập quy trình làm việc chuẩn hóa để không phụ thuộc duy nhất vào một cá nhân'],
  ['Tử Tức', 'SONG_TU_HOA', 'tu_tuc', 'TRUNG', 'cung Tử Tức có Song Tự Hóa: cách đồng hành với con cái và đối tác cổ phần cần linh hoạt điều chỉnh theo từng giai đoạn phát triển', 'lắng nghe nhu cầu thực tế và minh bạch cam kết hợp tác'],

  // HUONG_TAM (7 palaces — Mệnh & Điền Trạch already covered in BP-025..026)
  ['Tài Bạch', 'HUONG_TAM', 'tai', 'TRUNG', 'cung Tài Bạch có Hướng Tâm Tự Hóa hướng sang Phúc Đức: tiền bạc gắn chặt với nhu cầu tinh thần và sự hưởng thụ chất lượng sống', 'cân đối hài hòa giữa chi tiêu trải nghiệm tinh thần và tích lũy dài hạn'],
  ['Quan Lộc', 'HUONG_TAM', 'quan', 'CAT', 'cung Quan Lộc có Hướng Tâm Tự Hóa hướng sang Phu Thê: nỗ lực sự nghiệp hướng tới xây dựng nền tảng vững chắc cho gia đình', 'chia sẻ mục tiêu công việc để người bạn đời đồng hành và thấu hiểu'],
  ['Phu Thê', 'HUONG_TAM', 'phu_the', 'CAT', 'cung Phu Thê có Hướng Tâm Tự Hóa hướng sang Quan Lộc: bạn đời có xu hướng quan tâm và hỗ trợ trực tiếp cho định hướng sự nghiệp', 'trân trọng góc nhìn thực tế của bạn đời trong các bước ngoặt nghề nghiệp'],
  ['Phúc Đức', 'HUONG_TAM', 'phuc', 'CAT', 'cung Phúc Đức có Hướng Tâm Tự Hóa hướng sang Tài Bạch: tư duy tinh thần và triết lý sống hỗ trợ trực tiếp cho việc hoạch định tài chính', 'giữ tâm thế tỉnh táo và đạo đức kinh doanh để tài vận phát triển bền vững'],
  ['Thiên Di', 'HUONG_TAM', 'thien_di', 'CAT', 'cung Thiên Di có Hướng Tâm Tự Hóa hướng về Mệnh: cơ hội và bài học từ môi trường bên ngoài quay trở lại bồi đắp cho bản thân', 'chủ động học hỏi từ thị trường rộng mở để nâng cấp năng lực cốt lõi'],
  ['Nô Bộc', 'HUONG_TAM', 'no_boc', 'TRUNG', 'cung Nô Bộc có Hướng Tâm Tự Hóa hướng sang Huynh Đệ: quan hệ xã hội dễ giao thoa với việc tài chính hoặc người thân cận', 'giữ ranh giới rõ ràng giữa mối quan hệ xã giao và tài sản gia đình'],
  ['Phụ Mẫu', 'HUONG_TAM', 'phu_mau', 'TRUNG', 'cung Phụ Mẫu có Hướng Tâm Tự Hóa hướng sang Tật Ách: nề nếp gia đình và kỳ vọng từ trưởng bối tác động trực tiếp đến nhịp sinh hoạt cá nhân', 'duy trì giao tiếp ôn hòa và giữ nhịp nghỉ ngơi cân bằng cho bản thân'],

  // LY_TAM specific palaces (Điền Trạch, Phúc Đức, Tử Tức, Thiên Di, Nô Bộc)
  ['Điền Trạch', 'LY_TAM', 'dien', 'TRUNG', 'cung Điền Trạch có Ly Tâm Tự Hóa: tài sản gia đình có xu hướng luân chuyển, cải tạo hoặc tái cơ cấu qua các giai đoạn', 'lập dự toán rõ ràng trước khi mua bán hay nâng cấp tài sản cố định'],
  ['Phúc Đức', 'LY_TAM', 'phuc', 'TRUNG', 'cung Phúc Đức có Ly Tâm Tự Hóa: tâm lý dễ tự giải tỏa hoặc buông nhanh những chuyện cũ, song cần tránh thiếu kiên nhẫn', 'rèn luyện sự bền bỉ tâm trí để theo đuổi mục tiêu dài hạn đến cùng'],
  ['Thiên Di', 'LY_TAM', 'thien_di', 'TRUNG', 'cung Thiên Di có Ly Tâm Tự Hóa: khi đi ra ngoài dễ tự thay đổi kế hoạch hoặc dịch chuyển địa bàn linh hoạt', 'xác định rõ mục tiêu trước mỗi chuyến đi để tránh phân tán nguồn lực'],
  ['Nô Bộc', 'LY_TAM', 'no_boc', 'TRUNG', 'cung Nô Bộc có Ly Tâm Tự Hóa: quan hệ bạn bè và cộng sự dễ đến rồi đi tự nhiên, ít giữ được sự ràng buộc dài lâu', 'xây dựng hợp đồng hợp tác minh bạch và không đặt kỳ vọng phụ thuộc'],
  ['Tật Ách', 'LY_TAM', 'tat_ach', 'TRUNG', 'cung Tật Ách có Ly Tâm Tự Hóa: nhịp sinh hoạt cá nhân dễ thay đổi theo cường độ công việc, cần chủ động giữ thói quen điều độ', 'duy trì giờ giấc ăn ngủ ổn định và lịch vận động nhẹ hằng ngày'],
];

// 4. 16 Đại Vận & Lưu Niên Phi Tinh — Lai Nhân Cung & Tam Tài Ứng Kỳ (stratum 2)
const DAI_VAN_TAM_TAI_RULES = [
  {
    domain: 'huynh_de',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Huynh Đệ'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Huynh Đệ', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Huynh Đệ Phi Lộc Về Mệnh] Lai Nhân Cung đóng ở Huynh Đệ và phi Lộc nhập Mệnh: nhân duyên anh chị em, cộng sự thân thiết kích hoạt cơ hội rõ nhất khi bước qua các kỳ Đại Vận liên quan.',
    actionableAdviceVi: 'Trân trọng hợp tác cùng người đồng hành tin cậy và giữ cam kết minh bạch qua từng chu kỳ Đại Vận.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Huynh Đệ Tam Tài Quyết',
  },
  {
    domain: 'tu_tuc',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Tử Tức'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tử Tức', toPalace: 'Tài Bạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Tử Tức Phi Lộc Nhập Tài] Lai Nhân Cung ở Tử Tức phi Lộc về Tài Bạch: trọng tâm nhân duyên gắn với con cái, học trò hoặc hợp tác cổ phần tạo dòng tài lộc qua các Đại Vận.',
    actionableAdviceVi: 'Đầu tư vào đào tạo thế hệ kế cận và quy chuẩn hóa hợp tác cổ phần khi gặp Đại Vận thuận.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Tử Tức Tam Tài Quyết',
  },
  {
    domain: 'thien_di',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Thiên Di'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Thiên Di', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Thiên Di Phi Lộc Về Mệnh] Lai Nhân Cung đóng tại Thiên Di và phi Lộc nhập Mệnh: bước ngoặt lớn của Đại Vận và Lưu Niên thường ứng nghiệm khi đương số mở rộng tầm hoạt động ra ngoài.',
    actionableAdviceVi: 'Mạnh dạn nắm bắt cơ hội công tác, giao thương liên vùng khi Đại Vận và Lưu Niên hội đủ Tứ Hóa.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Thiên Di Xuất Ngoại Quyết',
  },
  {
    domain: 'no_boc',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Nô Bộc'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Nô Bộc', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Nô Bộc Phi Lộc Nhập Quan] Lai Nhân Cung đóng ở Nô Bộc phi Lộc sang Quan Lộc: cơ hội nghề nghiệp trong từng Đại Vận và Lưu Niên gắn mật thiết với khách hàng, đối tác và mạng lưới xã hội.',
    actionableAdviceVi: 'Xây dựng cộng đồng khách hàng bền vững và giữ uy tín hợp tác lâu dài.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Giao Hữu Quyết',
  },
  {
    domain: 'phu_mau',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Phụ Mẫu'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phụ Mẫu', toPalace: 'Quan Lộc', transform: 'Hóa Khoa', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Phụ Mẫu Phi Khoa Nhập Quan] Lai Nhân Cung ở Phụ Mẫu phi Khoa nhập Quan Lộc: nền tảng gia phong, tri thức và sự nâng đỡ từ cấp trên đóng vai trò định hình sự nghiệp qua các Đại Vận.',
    actionableAdviceVi: 'Phát huy giá trị giáo dục bài bản và duy trì mối quan hệ kính trọng với người dẫn dắt.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Phụ Mẫu Quyết',
  },
  {
    domain: 'tat_ach',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Tật Ách'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tật Ách', toPalace: 'Mệnh', transform: 'Hóa Khoa', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tại Tật Ách Phi Khoa Về Mệnh] Lai Nhân Cung tại Tật Ách (cung Vị Thể Tâm) phi Khoa về Mệnh: ý thức tự rèn luyện kỷ luật bản thân và cân bằng nhịp sống là chìa khóa suốt các chu kỳ Đại Vận.',
    actionableAdviceVi: 'Xây dựng thói quen sinh hoạt điều độ, học hỏi kỹ năng quản trị năng lượng cá nhân.',
    source: 'Khâm Thiên Tứ Hóa · Lai Nhân Cung Tại Tật Ách Thể Tâm Luận',
  },
  {
    domain: 'menh',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NOI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Quan Lộc', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lục Nội Lai Nhân Dụng Sự Tại Quan] Lai Nhân Cung thuộc Lục Nội Cung kết hợp Mệnh phi Lộc nhập Quan: Đại Vận và Lưu Niên thuận lợi phát huy nội lực tự thân để mở rộng sự nghiệp.',
    actionableAdviceVi: 'Chủ động nắm quyền điều phối dự án và tích lũy năng lực chuyên môn bền vững theo từng Đại Vận.',
    source: 'Khâm Thiên Tứ Hóa · Lục Nội Cung Thể Dụng Tam Tài Luận',
  },
  {
    domain: 'tai',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NOI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Tài Bạch', toPalace: 'Điền Trạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lục Nội Lai Nhân Tích Khố] Lai Nhân Cung thuộc Lục Nội Cung kết hợp Tài phi Lộc nhập Điền: định hướng Đại Vận và Lưu Niên ưu tiên tích tụ tài sản thực chất từ công sức tự thân.',
    actionableAdviceVi: 'Duy trì kỷ luật trích lập quỹ tích sản dài hạn qua mỗi chu kỳ Lưu Niên.',
    source: 'Khâm Thiên Tứ Hóa · Lục Nội Cung Tích Khố Quyết',
  },
  {
    domain: 'thien_di',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NGOAI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Thiên Di', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lục Ngoại Lai Nhân Ứng Kỳ Ngoại Duyên] Lai Nhân Cung thuộc Lục Ngoại Cung lại có Thiên Di phi Lộc hồi Mệnh: cơ hội lớn qua Đại Vận và Lưu Niên thường đến từ hợp tác đối ngoại.',
    actionableAdviceVi: 'Mở rộng mạng lưới đối tác uy tín và chuẩn bị sẵn năng lực để đón cơ hội khi Lưu Niên kích hoạt.',
    source: 'Khâm Thiên Tứ Hóa · Lục Ngoại Cung Tha Duyên Tam Tài Luận',
  },
  {
    domain: 'phu_the',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NGOAI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Phu Thê', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lục Ngoại Lai Nhân Phối Ngẫu Trợ Lực] Lai Nhân Cung thuộc Lục Ngoại Cung đi cùng Phu Thê phi Lộc nhập Mệnh: bước chuyển của Đại Vận gắn bó mật thiết với sự đồng hành của bạn đời.',
    actionableAdviceVi: 'Lắng nghe và phối hợp nhịp nhàng cùng bạn đời trước các quyết định chuyển hướng quan trọng.',
    source: 'Khâm Thiên Tứ Hóa · Lục Ngoại Cung Phu Thê Ứng Kỳ Luận',
  },
  {
    domain: 'menh',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NOI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_has_tu_hoa', palace: 'Mệnh', direction: 'LY_TAM', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Nội Lai Nhân Hội Ly Tâm Tự Hóa] Lai Nhân Cung thuộc Lục Nội Cung nhưng cung Mệnh có Ly Tâm Tự Hóa: khi Đại Vận và Lưu Niên đi qua trục Mệnh–Di, dễ nảy sinh nhu cầu tự đổi mới bản thân.',
    actionableAdviceVi: 'Lên kế hoạch chuyển hóa có lộ trình thay vì thay đổi đột ngột theo cảm hứng nhất thời.',
    source: 'Khâm Thiên Tứ Hóa · Tự Hóa Ứng Kỳ Tam Tài Luận',
  },
  {
    domain: 'tai',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaceGroup: 'LUC_NOI_CUNG', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_has_tu_hoa', palace: 'Tài Bạch', direction: 'LY_TAM', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Nội Lai Nhân Hội Tài Tự Hóa] Lai Nhân Cung thuộc Lục Nội Cung gặp Tài Bạch có Ly Tâm Tự Hóa: trong các năm Lưu Niên kích hoạt tuyến Phúc–Tài, cần quản trị chặt dòng tiền chi ra.',
    actionableAdviceVi: 'Đặt hạn mức giải ngân theo từng quý để bảo toàn thành quả tích lũy qua các Đại Vận.',
    source: 'Khâm Thiên Tứ Hóa · Tài Cung Tự Hóa Ứng Kỳ Quyết',
  },
  {
    domain: 'quan',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Quyền', palace: 'Mệnh', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Quan Lộc', toPalace: 'Mệnh', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Tam Tài Mệnh Quyền Đón Quan Lộc] Sinh Niên Quyền trấn Mệnh đón Quan Lộc phi Lộc nhập Mệnh: thể mạnh kết hợp dụng thuận giúp bứt phá mạnh mẽ vào các năm Lưu Niên trùng khớp.',
    actionableAdviceVi: 'Chuẩn bị sẵn nguồn lực và phương án hành động trước khi bước vào các năm Lưu Niên hội Lộc Quyền.',
    source: 'Khâm Thiên Tứ Hóa · Tam Tài Thể Dụng Hội Quyền Lộc',
  },
  {
    domain: 'dien',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Khoa', palace: 'Điền Trạch', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Điền Trạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Điền Trạch Khoa Lộc An Cư] Sinh Niên Khoa thủ Điền Trạch gặp Mệnh phi Lộc nhập Điền: các kỳ Đại Vận đi qua cung Điền thuận lợi ổn định tổ ấm và giá trị tài sản bền vững.',
    actionableAdviceVi: 'Ưu tiên đầu tư nâng cao chất lượng không gian sống và giữ nền tảng gia đạo hài hòa.',
    source: 'Khâm Thiên Tứ Hóa · Điền Trạch Khoa Lộc Tam Tài Luận',
  },
  {
    domain: 'phuc',
    polarity: 'TRUNG',
    when: {
      op: 'and',
      args: [
        { op: 'sihua_in_palace', transform: 'Hóa Kỵ', palace: 'Phúc Đức', silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Phúc Đức', transform: 'Hóa Khoa', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Mệnh Phi Khoa Giải Kỵ Tại Phúc] Sinh Niên Kỵ đóng ở Phúc Đức được Mệnh phi Khoa nhập Phúc điều hòa: tri thức và sự tỉnh táo nội tâm giúp hóa giải áp lực tinh thần qua từng Đại Vận.',
    actionableAdviceVi: 'Duy trì thói quen đọc sách, tự phản tư và chia sẻ cảm xúc lành mạnh khi gặp giai đoạn nhiều suy nghĩ.',
    source: 'Khâm Thiên Tứ Hóa · Hóa Khoa Giải Kỵ Ứng Kỳ Quyết',
  },
  {
    domain: 'menh',
    polarity: 'CAT',
    when: {
      op: 'and',
      args: [
        { op: 'lai_nhan_cung_in', palaces: ['Mệnh'], silo: 'bac-phai-phi-tinh' },
        { op: 'palace_flies_sihua_to', fromPalace: 'Mệnh', toPalace: 'Tài Bạch', transform: 'Hóa Lộc', mode: 'NHAP_CUNG', silo: 'bac-phai-phi-tinh' },
      ],
    },
    claimVi: '[Bắc Phái · Lai Nhân Tự Mệnh Sinh Tài] Lai Nhân Cung tọa Mệnh lại phi Lộc nhập Tài Bạch: toàn bộ chuỗi Thể–Dụng quy về năng lực tự chủ kinh tế suốt các chu kỳ Đại Vận và Lưu Niên.',
    actionableAdviceVi: 'Phát triển nghề nghiệp hoặc mô hình kinh doanh gắn liền năng lực cá nhân và kỷ luật dòng tiền.',
    source: 'Khâm Thiên Tứ Hóa · Mệnh Cung Lai Nhân Sinh Tài Quyết',
  },
];

// 5. 16 Trung Châu Tứ Hóa Rules (`subTradition: 'zhongzhou-tu-hoa'`, 18 core stars + Tứ Hóa only)
const ZHONGZHOU_TU_HOA_RULES = [
  ['Tử Vi', 'Hóa Quyền', 'Mệnh', 'menh', 'CAT', 'Tử Vi Hóa Quyền tại Mệnh: theo Trung Châu Tứ Hóa, Đế tinh đắc Quyền tăng sức tự chủ, khí chất quyết đoán và khả năng cầm trịch hệ thống lớn', 'kết hợp bản lĩnh điều hành với thái độ lắng nghe phản biện từ cộng sự'],
  ['Tử Vi', 'Hóa Khoa', 'Quan Lộc', 'quan', 'CAT', 'Tử Vi Hóa Khoa tại Quan Lộc: tạo thanh danh chuyên môn chuẩn mực, năng lực tổ chức điềm tĩnh và uy tín cố vấn cao', 'phát huy vai trò dẫn dắt chuẩn mực và xây dựng quy trình tổ chức minh bạch'],
  ['Thiên Cơ', 'Hóa Lộc', 'Tài Bạch', 'tai', 'CAT', 'Thiên Cơ Hóa Lộc tại Tài Bạch: theo Trung Châu Tứ Hóa, dòng tiền luân chuyển linh hoạt nhờ tư duy cơ mưu, thương mại và dịch vụ tri thức', 'tập trung vào các mô hình có vòng quay nhanh nhưng vẫn giữ quỹ dự phòng cố định'],
  ['Thiên Cơ', 'Hóa Kỵ', 'Phúc Đức', 'phuc', 'TRUNG', 'Thiên Cơ Hóa Kỵ tại Phúc Đức: tâm trí dễ suy nghĩ nhiều chiều và trăn trở về kế hoạch tương lai, cần tránh tự làm rối phương hướng', 'đơn giản hóa đầu việc ưu tiên và giữ thói quen ghi chép rõ ràng'],
  ['Thái Dương', 'Hóa Lộc', 'Quan Lộc', 'quan', 'CAT', 'Thái Dương Hóa Lộc tại Quan Lộc: danh vọng nghề nghiệp tỏa sáng trước công chúng, thuận lợi phát triển uy tín dẫn dắt và đối ngoại', 'duy trì sự minh bạch và bền bỉ để chuyển hóa danh tiếng thành giá trị thực chất'],
  ['Thái Dương', 'Hóa Kỵ', 'Phụ Mẫu', 'phu_mau', 'TRUNG', 'Thái Dương Hóa Kỵ tại Phụ Mẫu: theo Trung Châu Tứ Hóa cần chú ý hòa khí và sự quan tâm ấm áp với cha hoặc trưởng bối nam trong gia đình', 'giữ đối thoại điềm đạm, lắng nghe và chủ động san sẻ trách nhiệm gia đình'],
  ['Vũ Khúc', 'Hóa Lộc', 'Tài Bạch', 'tai', 'CAT', 'Vũ Khúc Hóa Lộc tại Tài Bạch: tài tinh gặp Lộc tạo năng lực tạo lập và quản trị dòng tiền thực chiến rất mạnh', 'kết hợp kỷ luật đầu tư dài hạn để biến dòng thu nhập thành tài sản bền vững'],
  ['Vũ Khúc', 'Hóa Kỵ', 'Phu Thê', 'phu_the', 'TRUNG', 'Vũ Khúc Hóa Kỵ tại Phu Thê: giao tiếp trong hôn nhân dễ thiên về lý trí, thẳng thắn quá mức hoặc bận tâm chuyện tài chính chung', 'tăng cường sự mềm mỏng trong trao đổi và thống nhất rạch ròi ngân sách gia đình'],
  ['Thiên Đồng', 'Hóa Lộc', 'Phúc Đức', 'phuc', 'CAT', 'Thiên Đồng Hóa Lộc tại Phúc Đức: Phúc tinh hóa Lộc mang lại tâm thế khoan hòa, biết tận hưởng đời sống tinh thần và giữ nội tâm an ổn', 'kết hợp sự thư thái tinh thần với kỷ luật hành động để tránh trì hoãn mục tiêu'],
  ['Thiên Đồng', 'Hóa Kỵ', 'Tật Ách', 'tat_ach', 'TRUNG', 'Thiên Đồng Hóa Kỵ tại Tật Ách: theo Trung Châu Tứ Hóa phản ánh xu hướng dễ mỏi mệt khi nhịp sinh hoạt thiếu điều độ hoặc ôm đồm lo nghĩ', 'duy trì giờ giấc nghỉ ngơi ổn định và vận động nhẹ nhàng mỗi ngày'],
  ['Liêm Trinh', 'Hóa Lộc', 'Mệnh', 'menh', 'CAT', 'Liêm Trinh Hóa Lộc tại Mệnh: tăng sức hút giao tế, sự duyên dáng trong đàm phán và khả năng gắn kết nhân mạch chất lượng', 'giữ chuẩn mực nguyên tắc song hành cùng sự khéo léo trong quan hệ xã hội'],
  ['Liêm Trinh', 'Hóa Kỵ', 'Quan Lộc', 'quan', 'TRUNG', 'Liêm Trinh Hóa Kỵ tại Quan Lộc: công việc đòi hỏi sự cẩn trọng cao về quy trình, giấy tờ và ranh giới đạo đức nghề nghiệp', 'rà soát kỹ hồ sơ pháp lý và tránh xử lý công việc theo cảm xúc nóng vội'],
  ['Thái Âm', 'Hóa Lộc', 'Điền Trạch', 'dien', 'CAT', 'Thái Âm Hóa Lộc tại Điền Trạch: theo Trung Châu Tứ Hóa rất vượng cho tích lũy bất động sản, xây dựng tổ ấm êm đềm và gia sản bền lâu', 'ưu tiên đầu tư bất động sản có giá trị sử dụng thực và pháp lý minh bạch'],
  ['Thái Âm', 'Hóa Kỵ', 'Thiên Di', 'thien_di', 'TRUNG', 'Thái Âm Hóa Kỵ tại Thiên Di: khi ra ngoài lập nghiệp buổi đầu dễ cảm thấy cô đơn hoặc gặp hiểu lầm nhỏ cần kiên nhẫn tháo gỡ', 'giữ giao tiếp rõ ràng bằng văn bản và chủ động xây dựng mạng lưới hỗ trợ tin cậy'],
  ['Tham Lang', 'Hóa Lộc', 'Mệnh', 'menh', 'CAT', 'Tham Lang Hóa Lộc tại Mệnh: kích hoạt tài năng giao tế, óc thẩm mỹ, sức sáng tạo và khả năng nắm bắt xu hướng thị trường nhanh nhạy', 'hướng tài hoa vào một lĩnh vực chuyên môn mũi nhọn và giữ kỷ luật tài chính'],
  ['Cự Môn', 'Hóa Kỵ', 'Mệnh', 'menh', 'TRUNG', 'Cự Môn Hóa Kỵ tại Mệnh: theo Trung Châu Tứ Hóa chủ lời nói thẳng thắn dễ gây hiểu nhầm nếu thiếu chọn lọc ngữ cảnh, song rất sắc bén khi nghiên cứu chuyên sâu', 'rèn luyện nghệ thuật lắng nghe và dùng dữ kiện khách quan làm điểm tựa khi trình bày'],
];

export function buildCat1jBacPhaiPhiTinhExpandedRules() {
  const rules = [];
  let idx = 41;

  for (const [fromPalace, toPalace, transform, mode, domain, polarity, insightVi, adviceVi] of PHI_HOA_MATRIX) {
    const modeVi = mode === 'XUNG_CHIEU' ? 'Xung Chiếu' : 'Nhập';
    const targetKind = NGA_CUNG.has(toPalace) ? 'Ngã Cung' : 'Tha Cung';
    rules.push({
      id: `VM-BP-${String(idx++).padStart(3, '0')}`,
      silo: 'bac-phai-phi-tinh',
      subTradition: 'kham-thien-phi-tinh',
      stratum: 1,
      domain,
      polarity,
      when: {
        op: 'palace_flies_sihua_to',
        fromPalace,
        toPalace,
        transform,
        mode,
        silo: 'bac-phai-phi-tinh',
      },
      claimVi: `[Bắc Phái Phi Tinh · ${fromPalace} Phi ${transform} ${modeVi} ${toPalace}] Cung ${fromPalace} phi ${transform} ${modeVi.toLowerCase()} ${toPalace} (${targetKind}): ${insightVi}.`,
      actionableAdviceVi: `Trong thực tế, hãy ${adviceVi}.`,
      classicalSource: `Khâm Thiên Tứ Hóa · Phi Cung 12 Cung Quyết (${fromPalace} → ${toPalace})`,
      classicalStatus: 'editorial_synthesis',
    });
  }

  for (const r of MULTI_TU_HOA_RULES) {
    rules.push({
      id: `VM-BP-${String(idx++).padStart(3, '0')}`,
      silo: 'bac-phai-phi-tinh',
      subTradition: 'kham-thien-phi-tinh',
      stratum: 2,
      domain: r.domain,
      polarity: r.polarity,
      when: r.when,
      claimVi: r.claimVi,
      actionableAdviceVi: r.actionableAdviceVi,
      classicalSource: r.source,
      classicalStatus: 'editorial_synthesis',
    });
  }

  for (const [palace, direction, domain, polarity, insightVi, adviceVi] of TU_HOA_EXPANDED) {
    const dirLabel =
      direction === 'SONG_TU_HOA'
        ? 'Song Tự Hóa'
        : direction === 'HUONG_TAM'
          ? 'Hướng Tâm Tự Hóa'
          : 'Ly Tâm Tự Hóa';
    rules.push({
      id: `VM-BP-${String(idx++).padStart(3, '0')}`,
      silo: 'bac-phai-phi-tinh',
      subTradition: 'kham-thien-phi-tinh',
      stratum: 1,
      domain,
      polarity,
      when: {
        op: 'palace_has_tu_hoa',
        palace,
        direction,
        silo: 'bac-phai-phi-tinh',
      },
      claimVi: `[Bắc Phái Phi Tinh · ${palace} ${dirLabel}] ${insightVi[0].toUpperCase()}${insightVi.slice(1)}.`,
      actionableAdviceVi: `${adviceVi[0].toUpperCase()}${adviceVi.slice(1)}.`,
      classicalSource: `Khâm Thiên Tứ Hóa · Tự Hóa 12 Cung Pháp (${palace} · ${dirLabel})`,
      classicalStatus: 'editorial_synthesis',
    });
  }

  for (const r of DAI_VAN_TAM_TAI_RULES) {
    rules.push({
      id: `VM-BP-${String(idx++).padStart(3, '0')}`,
      silo: 'bac-phai-phi-tinh',
      subTradition: 'kham-thien-phi-tinh',
      stratum: 2,
      domain: r.domain,
      polarity: r.polarity,
      when: r.when,
      claimVi: r.claimVi,
      actionableAdviceVi: r.actionableAdviceVi,
      classicalSource: r.source,
      classicalStatus: 'editorial_synthesis',
    });
  }

  for (const [star, transform, palace, domain, insightVi, adviceVi] of ZHONGZHOU_TU_HOA_RULES) {
    rules.push({
      id: `VM-BP-${String(idx++).padStart(3, '0')}`,
      silo: 'bac-phai-phi-tinh',
      subTradition: 'zhongzhou-tu-hoa',
      stratum: 2,
      domain,
      polarity: domain === 'tat_ach' ? 'TRUNG' : insightVi.includes('Hóa Kỵ') ? 'TRUNG' : 'CAT',
      when: {
        op: 'and',
        args: [
          { op: 'star_in_palace', star, palace, silo: 'bac-phai-phi-tinh' },
          { op: 'sihua_in_palace', transform, palace, silo: 'bac-phai-phi-tinh' },
        ],
      },
      claimVi: `[Trung Châu Tứ Hóa · ${star} ${transform} tại ${palace}] ${insightVi}.`,
      actionableAdviceVi: `${adviceVi[0].toUpperCase()}${adviceVi.slice(1)}.`,
      classicalSource: `Trung Châu Phái Tứ Hóa · Vương Đình Chi (${star} · ${transform} · Tổng hợp Clean-Room)`,
      classicalStatus: 'editorial_synthesis',
    });
  }

  return rules;
}
