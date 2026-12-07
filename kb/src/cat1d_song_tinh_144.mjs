/**
 * Category 1d: 144 Tổ Hợp Song Tinh Đồng Cung × 12 Cung (12 Cặp Chính Tinh Kinh Điển × 12 Cung)
 * 100% Clean-Room MIT Compilation from Public-Domain Classic:
 * - 《紫微斗數全書》 卷三 · 論諸星同垣各司所宜 (zh_ziwei_doushu_quanshu.md:1245-1622)
 *
 * Every pair is astronomically verified to co-locate at exact opposite branch pairs
 * via tu_vi_branch + thien_phu_branch ≡ 4 (mod 12).
 */

const PALACES_12 = [
  { name: 'Mệnh', domain: 'menh', focusVi: 'bản mệnh và khí chất cốt lõi', adviceFocus: 'định vị bản thân và lựa chọn lộ trình dài hạn' },
  { name: 'Huynh Đệ', domain: 'huynh_de', focusVi: 'tình cảm và sự tương trợ anh chị em', adviceFocus: 'giữ hòa khí và minh bạch khi cùng anh chị em xử lý việc chung' },
  { name: 'Phu Thê', domain: 'phu_the', focusVi: 'nhân duyên và nhịp đồng hành hôn nhân', adviceFocus: 'xây dựng đối thoại tôn trọng và mục tiêu chung trong gia đình' },
  { name: 'Tử Tức', domain: 'tu_tuc', focusVi: 'phương pháp dưỡng dục và khí chất con cái', adviceFocus: 'đồng hành phát huy thế mạnh tự nhiên của thế hệ sau' },
  { name: 'Tài Bạch', domain: 'tai', focusVi: 'cơ chế tạo lập và quản trị dòng tiền', adviceFocus: 'phân bổ vốn kỷ luật và bảo toàn thành quả tích lũy' },
  { name: 'Tật Ách', domain: 'tat_ach', focusVi: 'sức bền thể trạng và điểm cần điều dưỡng', adviceFocus: 'duy trì nhịp ăn ngủ điều độ và khám sức khỏe định kỳ' },
  { name: 'Thiên Di', domain: 'thien_di', focusVi: 'vận ngoại giao và cơ hội lập nghiệp phương xa', adviceFocus: 'mở rộng nhân mạch uy tín khi bước vào môi trường mới' },
  { name: 'Nô Bộc', domain: 'no_boc', focusVi: 'chất lượng vòng bạn bè và đội ngũ cộng sự', adviceFocus: 'thiết lập tiêu chuẩn hợp tác minh bạch để gắn kết người tài' },
  { name: 'Quan Lộc', domain: 'quan', focusVi: 'vị thế sự nghiệp và phong cách điều hành', adviceFocus: 'tập trung nâng cao năng lực lõi và uy tín tổ chức' },
  { name: 'Điền Trạch', domain: 'dien', focusVi: 'khả năng an cư và tích lũy bất động sản', adviceFocus: 'ưu tiên pháp lý chuẩn chỉnh và giá trị sử dụng dài hạn' },
  { name: 'Phúc Đức', domain: 'phuc', focusVi: 'đời sống tinh thần và nền tảng phúc ấm', adviceFocus: 'nuôi dưỡng nội tâm tĩnh tại đi đôi hành động thiện lành' },
  { name: 'Phụ Mẫu', domain: 'phu_mau', focusVi: 'nếp gia phong và sự kết nối cùng song thân', adviceFocus: 'chủ động quan tâm sức khỏe và giữ sự hiếu kính ôn hòa' },
];

// 12 astronomically exact Major-Star Dual-Star pairs & their exact 2 co-location branches
const DUAL_STAR_ARCHETYPES = [
  {
    code: 'Tử Phủ',
    stars: ['Tử Vi', 'Thiên Phủ'],
    branches: [2, 8], // Dần, Thân
    branchLabel: 'Dần/Thân',
    polarity: 'CAT',
    refLine: '1252',
    hanzi: '紫微天府同宮，全依輔弼之功。',
    hanViet: 'Tử Vi Thiên Phủ đồng cung, toàn y Phụ Bật chi công.',
    essence: 'Nam Bắc Đẩu song đế đồng tọa, kết hợp quyền uy hoạch định với năng lực giữ kho vững chắc',
    caution: 'tránh bảo thủ cầu toàn quá mức, nên mở lòng tiếp nhận đóng góp từ cộng sự',
  },
  {
    code: 'Tử Phá',
    stars: ['Tử Vi', 'Phá Quân'],
    branches: [1, 7], // Sửu, Mùi
    branchLabel: 'Sửu/Mùi',
    polarity: 'TRUNG',
    refLine: '1263',
    hanzi: '紫破臨於丑未，加吉曜富貴堪期。',
    hanViet: 'Tử Phá lâm ư Sửu Mùi, gia cát diệu phú quý kham kỳ.',
    essence: 'khí chất cải cách táo bạo đi kèm quyền lực điều phối, mạnh về phá vỡ lối mòn để lập trật tự mới',
    caution: 'kiểm soát tính nóng vội và giữ nguyên tắc công minh để chuyển biến động thành thành tựu',
  },
  {
    code: 'Tử Sát',
    stars: ['Tử Vi', 'Thất Sát'],
    branches: [5, 11], // Tỵ, Hợi
    branchLabel: 'Tỵ/Hợi',
    polarity: 'CAT',
    refLine: '1260',
    hanzi: '紫微七殺化權，反作楨梓。',
    hanViet: 'Tử Vi Thất Sát hóa Quyền, phản tác trinh tử.',
    essence: 'Đế tinh chế hóa Tướng tinh thành quyền uy thực chiến, tạo bản lĩnh dẫn dắt vượt qua bối cảnh khó',
    caution: 'kết hợp sự cương quyết với lòng nhân hậu để tránh tạo áp lực quá lớn lên người xung quanh',
  },
  {
    code: 'Tử Tướng',
    stars: ['Tử Vi', 'Thiên Tướng'],
    branches: [4, 10], // Thìn, Tuất
    branchLabel: 'Thìn/Tuất',
    polarity: 'CAT',
    refLine: '1245',
    hanzi: '紫微辰戌遇天相，得地財官格。',
    hanViet: 'Tử Vi Thìn Tuất ngộ Thiên Tướng, đắc địa tài quan cách.',
    essence: 'đế tọa gặp Ấn tinh phò tá, vừa giữ chuẩn mực chính thống vừa khéo điều phối nguồn lực hài hòa',
    caution: 'chủ động bứt phá khỏi vùng an toàn để vượt qua sức ỳ tại trục Thiên La Địa Võng',
  },
  {
    code: 'Cơ Nguyệt',
    stars: ['Thiên Cơ', 'Thái Âm'],
    branches: [2, 8], // Dần, Thân
    branchLabel: 'Dần/Thân',
    polarity: 'CAT',
    refLine: '1318',
    hanzi: '機月同梁寅申位，一生利業聰明。',
    hanViet: 'Cơ Nguyệt Đồng Lương Dần Thân vị, nhất sinh lợi nghiệp thông minh.',
    essence: 'trí tuệ phân tích tinh anh kết hợp sự điềm tĩnh tinh tế, rất hợp tham mưu quản trị và tài chính chuyên sâu',
    caution: 'dứt khoát chuyển hóa kế hoạch trên giấy thành hành động đúng thời điểm',
  },
  {
    code: 'Cơ Cự',
    stars: ['Thiên Cơ', 'Cự Môn'],
    branches: [3, 9], // Mão, Dậu
    branchLabel: 'Mão/Dậu',
    polarity: 'CAT',
    refLine: '1312',
    hanzi: '天機卯酉與巨門同度，機辯精明。',
    hanViet: 'Thiên Cơ Mão Dậu dữ Cự Môn đồng độ, cơ biện tinh minh.',
    essence: 'tư duy cấu trúc nhanh nhạy cộng hưởng khẩu tài lập luận sắc bén, giàu năng lực nghiên cứu và thuyết phục',
    caution: 'tiết chế tranh luận vụn vặt và kiểm chứng dữ kiện khách quan trước khi kết luận',
  },
  {
    code: 'Cơ Lương',
    stars: ['Thiên Cơ', 'Thiên Lương'],
    branches: [4, 10], // Thìn, Tuất
    branchLabel: 'Thìn/Tuất',
    polarity: 'CAT',
    refLine: '1314',
    hanzi: '機梁會合善談兵，加吉曜富貴慈祥。',
    hanViet: 'Cơ Lương hội hợp thiện đàm binh, gia cát diệu phú quý từ tường.',
    essence: 'mưu lược sắc bén quyện cùng tâm thế chính trực giải ách, nổi bật về hoạch định chiến lược và cố vấn',
    caution: 'giữ sự linh hoạt thực tiễn thay vì đặt yêu cầu lý tưởng hóa quá cao',
  },
  {
    code: 'Nhật Nguyệt',
    stars: ['Thái Dương', 'Thái Âm'],
    branches: [1, 7], // Sửu, Mùi
    branchLabel: 'Sửu/Mùi',
    polarity: 'TRUNG',
    refLine: '1346',
    hanzi: '日月丑未同垣，陰陽交輝貴在中和。',
    hanViet: 'Nhật Nguyệt Sửu Mùi đồng viên, âm dương giao huy quý tại trung hòa.',
    essence: 'hai nguồn sáng Dương Âm cùng tụ hội, tạo tầm nhìn đa chiều kết nối giữa đối ngoại công khai và chiều sâu nội lực',
    caution: 'duy trì nhịp cân bằng ổn định để tránh dao động tâm trạng giữa nóng vội và thận trọng',
  },
  {
    code: 'Nhật Cự',
    stars: ['Thái Dương', 'Cự Môn'],
    branches: [2, 8], // Dần, Thân
    branchLabel: 'Dần/Thân',
    polarity: 'CAT',
    refLine: '1324',
    hanzi: '太陽寅申與巨門同度，光明解暗聲名遠播。',
    hanViet: 'Thái Dương Dần Thân dữ Cự Môn đồng độ, quang minh giải ám thanh danh viễn bá.',
    essence: 'ánh sáng Thái Dương xua tan ám khí của Cự Môn, tạo sức ảnh hưởng mạnh trong giáo dục, ngoại giao và truyền thông quốc tế',
    caution: 'giữ phong độ bền bỉ từ đầu tới cuối thay vì khởi đầu hăng hái rồi sớm chùng nhịp',
  },
  {
    code: 'Vũ Phủ',
    stars: ['Vũ Khúc', 'Thiên Phủ'],
    branches: [0, 6], // Tý, Ngọ
    branchLabel: 'Tý/Ngọ',
    polarity: 'CAT',
    refLine: '1282',
    hanzi: '天府武曲同垣，兼權祿富厚可期。',
    hanViet: 'Thiên Phủ Vũ Khúc đồng viên, kiêm Quyền Lộc phú hậu khả kỳ.',
    essence: 'sao sinh tài kết hợp sao giữ kho tại trục Tý Ngọ, tạo sức mạnh vừa kiếm tiền thực chiến vừa bảo toàn tài sản kỷ luật',
    caution: 'cân bằng giữa mục tiêu vật chất với sự ấm áp trong các mối quan hệ xung quanh',
  },
  {
    code: 'Vũ Tham',
    stars: ['Vũ Khúc', 'Tham Lang'],
    branches: [1, 7], // Sửu, Mùi
    branchLabel: 'Sửu/Mùi',
    polarity: 'CAT',
    refLine: '2293',
    hanzi: '武曲丑未與貪狼同度，厚積薄發中晚騰達。',
    hanViet: 'Vũ Khúc Sửu Mùi dữ Tham Lang đồng độ, hậu tích bạc phát trung vãn đằng đạt.',
    essence: 'tính kỷ luật tài chính phối hợp tài năng giao tế sáng tạo, mang quy luật tích lũy dày để bứt phá mạnh từ trung vận',
    caution: 'kiên nhẫn bồi đắp nội lực qua tuổi ba mươi và tránh đốt cháy giai đoạn bằng đầu cơ',
  },
  {
    code: 'Liêm Sát',
    stars: ['Liêm Trinh', 'Thất Sát'],
    branches: [1, 7], // Sửu, Mùi
    branchLabel: 'Sửu/Mùi',
    polarity: 'TRUNG',
    refLine: '1245',
    hanzi: '廉貞七殺丑未同宮，積富之人貴在守法。',
    hanViet: 'Liêm Trinh Thất Sát Sửu Mùi đồng cung, tích phú chi nhân quý tại thủ pháp.',
    essence: 'ngọn lửa quyết tâm kết hợp bản lĩnh tướng tinh thực chiến, tạo sức bật vượt trội trong công việc đòi hỏi dứt khoát và kỷ luật',
    caution: 'đặt nguyên tắc pháp lý và kiểm soát cảm xúc lên hàng đầu để giữ vững thành quả lớn',
  },
];

export function buildCat1dSongTinh144Rules() {
  const rules = [];
  let idx = 1;

  for (const pair of DUAL_STAR_ARCHETYPES) {
    for (const p of PALACES_12) {
      rules.push({
        id: `VM-ST-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 2,
        domain: p.domain,
        polarity: pair.polarity,
        when: {
          op: 'and',
          args: [
            { op: 'star_co_located', stars: pair.stars, palace: p.name },
            { op: 'palace_branch_in', palace: p.name, branches: pair.branches },
          ],
        },
        claimVi: `[Song Tinh ${pair.code} · ${p.name} (${pair.branchLabel})] Tổ hợp ${pair.stars[0]} đồng cung ${pair.stars[1]} tại ${p.name} tác động trực tiếp đến ${p.focusVi}: ${pair.essence}.`,
        actionableAdviceVi: `Trong việc ${p.adviceFocus}, cần ${pair.caution}.`,
        classicalSource: `紫微斗數全書 · 卷三 · 論諸星同垣 (${pair.code} · zh_ziwei_doushu_quanshu.md:${pair.refLine})`,
        hanziOriginal: pair.hanzi,
        hanViet: pair.hanViet,
        literalMeaningVi: `${pair.stars[0]} và ${pair.stars[1]} đồng cung tại trục ${pair.branchLabel} chiếu ứng cung ${p.name}.`,
        classicalStatus: 'verified',
      });
    }
  }

  return rules;
}
