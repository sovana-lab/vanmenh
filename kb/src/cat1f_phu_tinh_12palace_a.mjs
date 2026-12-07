/**
 * Category 1f: 10 Cát Phụ Tinh (Lục Cát · Lộc Mã · Hồng Đào) × 12 Cung (120 Rules, silo: "nam-phai")
 * 100% Clean-Room MIT Synthesis from Public-Domain Classic:
 * - 《紫微斗數全書》 卷一 諸星問答論 (L452-510) & 卷二 十二宮論 (L2941-3280)
 */

const PALACES_12 = [
  { name: 'Mệnh', domain: 'menh', area: 'bản mệnh và khí chất tự thân', act: 'phát huy thế mạnh nền tảng của bản thân' },
  { name: 'Huynh Đệ', domain: 'huynh_de', area: 'tình cảm và sự nâng đỡ giữa anh chị em', act: 'gắn kết và phối hợp hài hòa cùng anh chị em' },
  { name: 'Phu Thê', domain: 'phu_the', area: 'nhân duyên và nhịp đồng hành vợ chồng', act: 'bồi đắp sự thấu hiểu và gắn bó hôn nhân' },
  { name: 'Tử Tức', domain: 'tu_tuc', area: 'định hướng giáo dục và năng khiếu con cái', act: 'đồng hành nuôi dưỡng tố chất tốt đẹp cho con' },
  { name: 'Tài Bạch', domain: 'tai', area: 'nguồn thu, dòng vốn và uy tín tài chính', act: 'phát triển dòng tiền bền vững và quản trị vốn' },
  { name: 'Tật Ách', domain: 'tat_ach', area: 'sức đề kháng và khả năng hóa giải bệnh tật', act: 'chủ động dưỡng sinh và chăm sóc y tế định kỳ' },
  { name: 'Thiên Di', domain: 'thien_di', area: 'vận ngoại giao và nhân duyên lập nghiệp xa nhà', act: 'mở rộng nhân mạch khi bước ra môi trường mới' },
  { name: 'Nô Bộc', domain: 'no_boc', area: 'chất lượng vòng bạn bè và cộng sự đồng hành', act: 'thu hút và giữ chân cộng sự đáng tin cậy' },
  { name: 'Quan Lộc', domain: 'quan', area: 'con đường công danh và vị thế nghề nghiệp', act: 'xây dựng uy tín chuyên môn và thăng tiến bền vững' },
  { name: 'Điền Trạch', domain: 'dien', area: 'cơ ngơi an cư và tiềm lực bất động sản', act: 'chọn lọc không gian sống văn minh và tích lũy nhà đất' },
  { name: 'Phúc Đức', domain: 'phuc', area: 'đời sống tinh thần và chiều sâu phúc ấm gia tộc', act: 'nuôi dưỡng nội tâm an hòa và gieo thiện duyên' },
  { name: 'Phụ Mẫu', domain: 'phu_mau', area: 'sự che chở, gia phong và kết nối cùng song thân', act: 'trân trọng phúc ấm gia đình và chăm lo bậc sinh thành' },
];

const AUSPICIOUS_MINORS = [
  {
    star: 'Tả Phụ',
    lineRef: '474',
    polarity: 'CAT',
    hanzi: '左輔屬土，為帝座輔佐之星，主寬厚助益。',
    hanViet: 'Tả Phụ thuộc Thổ, vi Đế tọa phụ tá chi tinh, chủ khoan hậu trợ ích.',
    role: 'trợ tinh khoan hậu giúp tăng sức cộng tác thực tế, thêm người gánh vác công việc trong',
    advice: 'Chủ động xây dựng liên minh làm việc công bằng để nhân rộng lực trợ giúp tự nhiên khi',
  },
  {
    star: 'Hữu Bật',
    lineRef: '477',
    polarity: 'CAT',
    hanzi: '右弼屬水，為機敏輔佐之星，主柔韌協調。',
    hanViet: 'Hữu Bật thuộc Thủy, vi cơ mẫn phụ tá chi tinh, chủ nhu nhận hiệp điều.',
    role: 'trợ tinh linh hoạt mềm dẻo giúp xử lý khéo léo tình huống khó và mở rộng quý nhân âm thầm hỗ trợ',
    advice: 'Giữ sự rõ ràng trong cam kết hợp tác để nét mềm dẻo phát huy hiệu quả bền lâu khi',
  },
  {
    star: 'Văn Xương',
    lineRef: '452',
    polarity: 'CAT',
    hanzi: '文昌屬金，主科甲典章，博學多能。',
    hanViet: 'Văn Xương thuộc Kim, chủ khoa giáp điển chương, bác học đa năng.',
    role: 'văn tinh chính thống biểu trưng học vấn bài bản, tư duy văn bản chuẩn xác và thanh danh học thuật nơi',
    advice: 'Đầu tư nghiêm túc vào chứng chỉ chuẩn mực, viết lách và hồ sơ pháp lý rành mạch khi',
  },
  {
    star: 'Văn Khúc',
    lineRef: '460',
    polarity: 'CAT',
    hanzi: '文曲屬水，主口才詞藝，聰慧多情。',
    hanViet: 'Văn Khúc thuộc Thủy, chủ khẩu tài từ nghệ, thông tuệ đa tình.',
    role: 'văn nghệ tinh mang lại khả năng diễn đạt duyên dáng, tư duy thẩm mỹ và sức thuyết phục tự nhiên cho',
    advice: 'Kết hợp sức cuốn hút ngôn từ với bằng chứng thực tế để tạo niềm tin dài lâu trong việc',
  },
  {
    star: 'Thiên Khôi',
    lineRef: '487',
    polarity: 'CAT',
    hanzi: '天魁陽火，為晝貴人星，主提拔顯達。',
    hanViet: 'Thiên Khôi Dương Hỏa, vi trú quý nhân tinh, chủ đề bạt hiển đạt.',
    role: 'Dương Quý nhân tượng trưng sự dẫn dắt công khai từ người có uy tín, bậc tiền bối hoặc tổ chức chuẩn mực dành cho',
    advice: 'Chủ động tìm kiếm người cố vấn giỏi và giữ phong thái đàng hoàng để đón trọn trợ lực khi',
  },
  {
    star: 'Thiên Việt',
    lineRef: '487',
    polarity: 'CAT',
    hanzi: '天鉞陰火，為夜貴人星，主暗助解圍。',
    hanViet: 'Thiên Việt Âm Hỏa, vi dạ quý nhân tinh, chủ ám trợ giải vi.',
    role: 'Âm Quý nhân mang lại những cơ duyên hỗ trợ tinh tế đúng thời điểm tháo gỡ nút thắt cho',
    advice: 'Gìn giữ chữ tín và lòng biết ơn trong các mối quan hệ để duy trì mạng lưới quý nhân khi',
  },
  {
    star: 'Lộc Tồn',
    lineRef: '495',
    polarity: 'CAT',
    hanzi: '祿存屬土，為爵祿解厄之星，主穩健積聚。',
    hanViet: 'Lộc Tồn thuộc Thổ, vi tước lộc giải ách chi tinh, chủ ổn kiện tích tụ.',
    role: 'tài lộc tinh trầm ổn giúp tích lũy bền bỉ, bảo toàn giá trị và hóa giải hao tổn trong',
    advice: 'Giữ kỷ luật quản trị vững chắc đồng thời tránh khép kín bảo thủ trước cơ hội mới khi',
  },
  {
    star: 'Thiên Mã',
    lineRef: '508',
    polarity: 'CAT',
    hanzi: '天馬屬火，主遷動奔走，遇祿則動中生財。',
    hanViet: 'Thiên Mã thuộc Hỏa, chủ thiên động bôn tẩu, ngộ Lộc tắc động trung sinh tài.',
    role: 'động tinh năng động thúc đẩy dịch chuyển, mở rộng không gian hoạt động và đón bắt cơ hội phương xa cho',
    advice: 'Chuẩn bị kỹ hậu cần và định hướng mục tiêu rõ ràng để mỗi bước dịch chuyển đều sinh giá trị khi',
  },
  {
    star: 'Hồng Loan',
    lineRef: '325',
    polarity: 'CAT',
    hanzi: '紅鸞屬水，主喜慶人緣與審美和氣。',
    hanViet: 'Hồng Loan thuộc Thủy, chủ hỷ khánh nhân duyên dữ thẩm mỹ hòa khí.',
    role: 'hỷ tinh tạo sức hút nhân duyên dễ mến, gu thẩm mỹ thanh lịch và không khí hỷ tín ấm áp cho',
    advice: 'Phát huy thiện cảm giao tiếp lành mạnh song vẫn giữ chuẩn mực ranh giới rõ ràng khi',
  },
  {
    star: 'Đào Hoa',
    lineRef: '325',
    polarity: 'TRUNG',
    hanzi: '桃花屬木，主才華感召與交際之緣。',
    hanViet: 'Đào Hoa thuộc Mộc, chủ tài hoa cảm triệu dữ giao tế chi duyên.',
    role: 'duyên tinh tăng sức cuốn hút cá nhân, sự nhạy cảm nghệ thuật và độ lan tỏa xã giao trong',
    advice: 'Chuyển hóa sức hấp dẫn thành uy tín thương hiệu văn minh và tránh các mối quan hệ mập mờ khi',
  },
];

export function buildCat1fPhuTinh12PalaceARules() {
  const rules = [];
  let idx = 1;

  for (const m of AUSPICIOUS_MINORS) {
    for (const p of PALACES_12) {
      rules.push({
        id: `VM-PA-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 1,
        domain: p.domain,
        polarity: m.polarity,
        when: {
          op: 'star_in_palace',
          star: m.star,
          palace: p.name,
          silo: 'nam-phai',
        },
        claimVi: `[Cát Tinh ${m.star} · ${p.name}] ${m.star} thủ cung ${p.name} là ${m.role} ${p.area}.`,
        actionableAdviceVi: `${m.advice} ${p.act}.`,
        classicalSource: `紫微斗數全書 · 卷一/二 · 諸星問答論 (${m.star} · zh_ziwei_doushu_quanshu.md:${m.lineRef})`,
        hanziOriginal: m.hanzi,
        hanViet: m.hanViet,
        literalMeaningVi: `Cát phụ tinh ${m.star} chiếu ứng vào cung ${p.name}, tăng cường khí lực hỗ trợ ${p.area}.`,
        classicalStatus: 'verified',
      });
    }
  }

  return rules;
}
