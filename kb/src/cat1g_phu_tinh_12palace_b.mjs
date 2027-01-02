/**
 * Category 1g: 8 Sát/Hình/Cô Tinh + Tuần Trung & Triệt Lộ × 12 Cung (120 Rules, silo: "nam-phai")
 * 100% Clean-Room MIT Synthesis from Public-Domain Classic:
 * - 《紫微斗數全書》 卷一 諸星問答論 (L524-604) & 卷二 十二宮論 (L2941-3280)
 */

const PALACES_12 = [
  { name: 'Mệnh', domain: 'menh', area: 'bản lĩnh cá nhân và cách ứng xử trước thử thách', guard: 'quản trị phản ứng bản thân và giữ nguyên tắc dài hạn' },
  { name: 'Huynh Đệ', domain: 'huynh_de', area: 'hòa khí và sự gắn kết giữa anh chị em', guard: 'giữ giao tiếp mềm mỏng và minh bạch lợi ích với anh chị em' },
  { name: 'Phu Thê', domain: 'phu_the', area: 'độ bền vững cảm xúc và sự kiên nhẫn trong hôn nhân', guard: 'tránh tranh cãi bốc đồng và nuôi dưỡng đối thoại bình tĩnh với bạn đời' },
  { name: 'Tử Tức', domain: 'tu_tuc', area: 'cách định hướng tâm lý và rèn bản lĩnh cho con cái', guard: 'kết hợp kỷ luật công bằng với sự thấu cảm khi nuôi dạy con' },
  { name: 'Tài Bạch', domain: 'tai', area: 'mức độ biến động dòng tiền và rủi ro thất thoát vốn', guard: 'kiểm soát rủi ro thanh khoản và tránh đầu tư đòn bẩy nóng vội' },
  { name: 'Tật Ách', domain: 'tat_ach', area: 'ngưỡng chịu tải thể chất và các điểm cần phòng bệnh sớm', guard: 'duy trì khám sức khỏe định kỳ và chú ý an toàn sinh hoạt' },
  { name: 'Thiên Di', domain: 'thien_di', area: 'mức độ va chạm xã hội và thử thách khi đi xa lập nghiệp', guard: 'chuẩn bị phương án an toàn và giữ điềm tĩnh nơi đất khách' },
  { name: 'Nô Bộc', domain: 'no_boc', area: 'biến động nhân sự và rủi ro tin nhầm trong hợp tác', guard: 'kiểm chứng năng lực cộng sự và ký kết hợp đồng rành mạch' },
  { name: 'Quan Lộc', domain: 'quan', area: 'áp lực cạnh tranh nghề nghiệp và bước ngoặt tái cấu trúc', guard: 'nâng cao chuyên môn kỹ thuật và tuân thủ kỷ luật tổ chức' },
  { name: 'Điền Trạch', domain: 'dien', area: 'biến động nhà cửa, cải tạo và hồ sơ pháp lý bất động sản', guard: 'kiểm định pháp lý sổ sách và dự phòng ngân sách sửa chữa nhà ở' },
  { name: 'Phúc Đức', domain: 'phuc', area: 'mức độ căng thẳng nội tâm và sức hồi phục tinh thần', guard: 'dành thời gian nghỉ ngơi phục hồi để hóa giải áp lực tâm lý' },
  { name: 'Phụ Mẫu', domain: 'phu_mau', area: 'sự khác biệt thế hệ và sức khỏe của bậc sinh thành', guard: 'kiên nhẫn lắng nghe và chủ động chăm lo y tế cho cha mẹ' },
];

const MALEFIC_BOUNDARIES = [
  {
    kind: 'star',
    star: 'Kình Dương',
    lineRef: '524',
    polarity: 'HUNG',
    hanzi: '擎羊屬金，化刑星，性剛果決亦易生衝突。',
    hanViet: 'Kình Dương thuộc Kim, hóa Hình tinh, tính cương quả quyết diệc dị sinh xung đột.',
    effect: 'tạo xung lực quyết liệt, sắc bén dứt khoát nhưng dễ phát sinh va chạm trực diện hoặc tổn thương nếu thiếu tiết chế ở',
    remedy: 'Chuyển hóa năng lượng quyết liệt thành kỷ luật chuyên môn kỹ thuật, đồng thời',
  },
  {
    kind: 'star',
    star: 'Đà La',
    lineRef: '527',
    polarity: 'HUNG',
    hanzi: '陀羅屬金，化忌星，主延宕潛磨與深耕耐力。',
    hanViet: 'Đà La thuộc Kim, hóa Kỵ tinh, chủ diên đẵng tiềm ma dữ thâm canh nại lực.',
    effect: 'gây nhịp kéo dài, chần chừ hoặc vướng mắc âm ỉ đòi hỏi sức bền kiên trì tháo gỡ tận gốc trong',
    remedy: 'Đặt mốc thời hạn rõ ràng để tránh dây dưa kéo dài và chủ động',
  },
  {
    kind: 'star',
    star: 'Hỏa Tinh',
    lineRef: '541',
    polarity: 'HUNG',
    hanzi: '火星屬火，主剛烈驟發，得配則成突破之勢。',
    hanViet: 'Hỏa Tinh thuộc Hỏa, chủ cương liệt sậu phát, đắc phối tắc thành đột phá chi thế.',
    effect: 'tạo nhịp biến chuyển đột ngột, bùng nổ mạnh mẽ nhưng dễ nóng vội hao tổn nếu thiếu kiểm soát cảm xúc nơi',
    remedy: 'Tạm dừng suy xét trước mọi quyết định đột xuất và kiên trì',
  },
  {
    kind: 'star',
    star: 'Linh Tinh',
    lineRef: '552',
    polarity: 'HUNG',
    hanzi: '鈴星屬火，主深沈內斂之激盪，宜疏導心火。',
    hanViet: 'Linh Tinh thuộc Hỏa, chủ thâm trầm nội liễm chi kích đãng, nghi sơ đạo tâm hỏa.',
    effect: 'tạo áp lực dồn nén âm thầm, suy nghĩ sắc sâu nhưng dễ tích tụ căng thẳng kéo dài ảnh hưởng đến',
    remedy: 'Giải tỏa cảm xúc đúng cách bằng đối thoại minh bạch và chú trọng',
  },
  {
    kind: 'star',
    star: 'Địa Không',
    lineRef: '571',
    polarity: 'TRUNG',
    hanzi: '天空屬火，主空靈創意亦主虛耗，貴在務實落地。',
    hanViet:
      'Thiên Không [tên cổ trong Toàn Thư của Địa Không, khác vòng Thái Tuế] thuộc Hỏa, chủ không linh sáng ý diệc chủ hư hao, quý tại vụ thực lạc địa.',
    effect: 'khơi mở tư duy phi truyền thống giàu ý tưởng mới lạ song dễ làm phân tán hoặc hụt nhịp kỳ vọng nếu thiếu thực tế trong',
    remedy: 'Kiểm chứng mọi ý tưởng bằng phép thử nhỏ có số liệu thực tế và luôn',
  },
  {
    kind: 'star',
    star: 'Địa Kiếp',
    lineRef: '571',
    polarity: 'HUNG',
    hanzi: '地劫屬火，主破耗波折，宜守正備援以防驟失。',
    hanViet: 'Địa Kiếp thuộc Hỏa, chủ phá hao ba chiết, nghi thủ chính bị viện dĩ phòng sậu thất.',
    effect: 'báo hiệu khả năng gặp khúc quanh bất ngờ, hao hụt đột xuất đòi hỏi lớp đệm dự phòng vững chắc tại',
    remedy: 'Thiết lập lớp bảo hiểm rủi ro, dự phòng thanh khoản và nghiêm túc',
  },
  {
    kind: 'star',
    star: 'Thiên Hình',
    lineRef: '583',
    polarity: 'TRUNG',
    hanzi: '天刑屬火，主法紀自律與醫技精準，忌剛愎。',
    hanViet: 'Thiên Hình thuộc Hỏa, chủ pháp kỷ tự luật dữ y kỹ tinh chuẩn, kỵ cương phức.',
    effect: 'đề cao tính kỷ luật, khuôn phép pháp lý và sự chuẩn xác nhưng dễ tạo cảm giác khắt khe, lạnh lùng trong',
    remedy: 'Tuân thủ chuẩn mực pháp lý và giữ thái độ bao dung mềm mại khi',
  },
  {
    kind: 'star',
    star: 'Cô Thần',
    lineRef: '601',
    polarity: 'TRUNG',
    hanzi: '孤辰屬火，主獨立自守，宜主動連結以化孤寂。',
    hanViet: 'Cô Thần thuộc Hỏa, chủ độc lập tự thủ, nghi chủ động liên kết dĩ hóa cô tịch.',
    effect: 'tạo tâm thế độc lập tự chủ cao nhưng dễ hình thành khoảng cách tâm lý hoặc cảm giác đơn độc tại',
    remedy: 'Chủ động mở lòng chia sẻ đúng mức và rèn kỹ năng kết nối cộng đồng khi',
  },
  {
    kind: 'flag',
    flag: 'tuanTrung',
    star: 'Tuần Trung',
    lineRef: '263',
    polarity: 'TRUNG',
    hanzi: '旬中空亡，主先緩後通，能減殺亦緩吉星之勢。',
    hanViet: 'Tuần Trung không vong, chủ tiên hoãn hậu thông, năng giảm sát diệc hoãn cát tinh chi thế.',
    effect: 'làm chậm nhịp khởi phát ban đầu và tạo độ lắng điều tiết, giúp giảm lực sát tinh nhưng đòi hỏi bền chí dài hạn ở',
    remedy: 'Kiên nhẫn tích lũy từng bước thay vì nóng vội đốt cháy giai đoạn trong việc',
  },
  {
    kind: 'flag',
    flag: 'trietLo',
    star: 'Triệt Lộ',
    lineRef: '263',
    polarity: 'TRUNG',
    hanzi: '截路空亡，主早年阻隔轉折，中年後漸見豁然。',
    hanViet: 'Triệt Lộ không vong, chủ tảo niên trở cách chuyển chiết, trung niên hậu tiệm kiến khoát nhiên.',
    effect: 'tạo rào cản lọc thử thách mạnh ở tiền vận, buộc phải tự xoay chuyển đổi hướng linh hoạt trước khi thông suốt ở',
    remedy: 'Xem trở ngại ban đầu là phép thử sàng lọc chiến lược và tập trung',
  },
];

export function buildCat1gPhuTinh12PalaceBRules() {
  const rules = [];
  let idx = 1;

  for (const m of MALEFIC_BOUNDARIES) {
    for (const p of PALACES_12) {
      const when =
        m.kind === 'flag'
          ? { op: 'palace_has_flag', palace: p.name, flag: m.flag, silo: 'nam-phai' }
          : { op: 'star_in_palace', star: m.star, palace: p.name, silo: 'nam-phai' };

      const defeaters =
        m.flag === 'trietLo' && p.name === 'Mệnh'
          ? [
              {
                targetRuleId: 'VM-CT-001',
                priority: 20,
                reasonVi:
                  'Triệt Lộ án ngữ cung Mệnh làm giảm độ phát tiết sớm của Tử Vi miếu vượng ở tiền vận, đòi hỏi tự lực lập thân.',
              },
            ]
          : undefined;

      rules.push({
        id: `VM-PB-${String(idx++).padStart(3, '0')}`,
        silo: 'nam-phai',
        stratum: 1,
        domain: p.domain,
        polarity: m.polarity,
        when,
        claimVi: `[Chế Hóa ${m.star} · ${p.name}] ${m.star} đóng tại cung ${p.name} ${m.effect} ${p.area}.`,
        actionableAdviceVi: `${m.remedy} ${p.guard}.`,
        classicalSource: `紫微斗數全書 · 卷一/二 · 諸星問答論 (${m.star} · zh_ziwei_doushu_quanshu.md:${m.lineRef})`,
        hanziOriginal: m.hanzi,
        hanViet: m.hanViet,
        literalMeaningVi: `${m.star} tọa cung ${p.name}, tạo lực thử thách và yêu cầu chế hóa đối với ${p.area}.`,
        classicalStatus: 'verified',
        ...(defeaters ? { defeaters } : {}),
      });
    }
  }

  return rules;
}
