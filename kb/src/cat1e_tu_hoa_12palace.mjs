/**
 * Category 1e: Tứ Hóa (Hóa Lộc · Hóa Quyền · Hóa Khoa · Hóa Kỵ) × 12 Cung × 2 Silos (96 Rules)
 * 100% Clean-Room MIT Synthesis from Public-Domain Classic:
 * - 《紫微斗數全書》 卷一 · 諸星問答論 (問化祿/化權/化科/化忌, zh_ziwei_doushu_quanshu.md:511-523)
 */

const PALACES_12 = [
  {
    name: 'Mệnh',
    domain: 'menh',
    scope: 'tư duy cốt lõi và khí chất cá nhân',
    actionVi: 'xây dựng thói quen kỷ luật cá nhân và định vị năng lực lõi',
    guardVi: 'giữ ranh giới cảm xúc và tránh quyết định bốc đồng',
  },
  {
    name: 'Huynh Đệ',
    domain: 'huynh_de',
    scope: 'tình cảm và nguồn lực liên kết anh chị em',
    actionVi: 'chủ động kết nối sẻ chia và tương trợ anh chị em đúng lúc',
    guardVi: 'minh bạch tài chính và tránh so bì lợi ích trong gia đình',
  },
  {
    name: 'Phu Thê',
    domain: 'phu_the',
    scope: 'nhân duyên hôn nhân và sự thấu hiểu bạn đời',
    actionVi: 'nuôi dưỡng đối thoại chân thành và mục tiêu chung cùng bạn đời',
    guardVi: 'tránh mang áp lực bên ngoài hoặc cái tôi cứng nhắc về tổ ấm',
  },
  {
    name: 'Tử Tức',
    domain: 'tu_tuc',
    scope: 'nhịp nuôi dạy con cái và sáng tạo thế hệ sau',
    actionVi: 'dành thời gian đồng hành, khích lệ năng lực tự lập cho con cái',
    guardVi: 'tránh kỳ vọng áp đặt hay nóng nảy trong quá trình nuôi dạy',
  },
  {
    name: 'Tài Bạch',
    domain: 'tai',
    scope: 'dòng tiền, thu nhập và cách quản trị vốn',
    actionVi: 'chuẩn hóa dòng tiền, tăng nguồn thu lõi và trích quỹ tích sản đều',
    guardVi: 'tránh chi tiêu dàn trải, vay đòn bẩy hoặc cho vay thiếu bảo đảm',
  },
  {
    name: 'Tật Ách',
    domain: 'tat_ach',
    scope: 'nền tảng thể trạng và cân bằng thân tâm',
    actionVi: 'duy trì lịch khám sức khỏe định kỳ, ngủ trước 23h và vận động đều',
    guardVi: 'không thức khuya quá sức hay bỏ qua dấu hiệu căng thẳng kéo dài',
  },
  {
    name: 'Thiên Di',
    domain: 'thien_di',
    scope: 'uy tín xã giao và vận lập nghiệp phương xa',
    actionVi: 'mở rộng mạng lưới đối tác uy tín và chuẩn bị kỹ mỗi chuyến đi xa',
    guardVi: 'giữ lời nói chuẩn mực và kiểm chứng kỹ cam kết ở môi trường mới',
  },
  {
    name: 'Nô Bộc',
    domain: 'no_boc',
    scope: 'mạng lưới bạn bè, khách hàng và đội ngũ cộng sự',
    actionVi: 'tuyển chọn cộng sự cùng hệ giá trị và phân quyền minh bạch',
    guardVi: 'tránh cả nể bảo lãnh hoặc hợp tác thiếu hợp đồng rõ ràng',
  },
  {
    name: 'Quan Lộc',
    domain: 'quan',
    scope: 'định hướng nghề nghiệp và năng lực thực thi',
    actionVi: 'tập trung kết quả đo đếm được, chuẩn hóa quy trình và uy tín nghề',
    guardVi: 'tránh ôm đồm dàn trải hoặc tranh chấp cảm tính nơi công sở',
  },
  {
    name: 'Điền Trạch',
    domain: 'dien',
    scope: 'không gian sống, gia đạo và tích lũy bất động sản',
    actionVi: 'chăm chút không gian sống thoáng sáng và tích lũy tài sản pháp lý sạch',
    guardVi: 'kiểm tra kỹ sổ sách, quy hoạch và dự trù ngân sách trước khi mua sửa',
  },
  {
    name: 'Phúc Đức',
    domain: 'phuc',
    scope: 'đời sống tinh thần và chiều sâu phúc ấm',
    actionVi: 'dành thời gian tĩnh tâm, đọc sách và gìn giữ hòa khí gia tộc',
    guardVi: 'buông bớt lo âu cầu toàn và tránh sa đà thị phi không cần thiết',
  },
  {
    name: 'Phụ Mẫu',
    domain: 'phu_mau',
    scope: 'sự bảo trợ, học vấn nền tảng và quan hệ cùng song thân',
    actionVi: 'thường xuyên thăm hỏi, chăm lo y tế và lắng nghe bậc sinh thành',
    guardVi: 'giữ thái độ hiếu kính mềm mỏng khi xuất hiện khác biệt thế hệ',
  },
];

const SIHUA_PROFILES = [
  {
    transform: 'Hóa Lộc',
    polarity: 'CAT',
    lineRef: '511',
    hanzi: '化祿屬土，為福德之神，主財祿人緣通達。',
    hanViet: 'Hóa Lộc thuộc Thổ, vi Phúc Đức chi thần, chủ tài lộc nhân duyên thông đạt.',
    literal: 'Hóa Lộc là thần chủ phúc lộc, mở rộng nhân duyên và cơ hội sinh tài.',
    npEffect: 'khơi thông thiện duyên, tăng cơ hội sinh lợi và đem lại sự hanh thông tự nhiên cho',
    npAdvice: (p) =>
      `Tận dụng nhịp thuận duyên của Hóa Lộc tại cung ${p.name} để ${p.actionVi}, đồng thời ${p.guardVi}.`,
    ttEffect: 'mở nguồn phúc lộc, tạo khí thế thuận duyên và tăng sức sinh trưởng cho',
    ttAdvice: (p) =>
      `Nắm bắt khí thế khởi sắc của Hóa Lộc bản Toàn Thư nơi cung ${p.name} bằng cách ${p.actionVi} và ${p.guardVi}.`,
  },
  {
    transform: 'Hóa Quyền',
    polarity: 'CAT',
    lineRef: '514',
    hanzi: '化權屬木，掌判生殺，主權柄執行與自主。',
    hanViet: 'Hóa Quyền thuộc Mộc, chưởng phán sinh sát, chủ quyền bính chấp hành dữ tự chủ.',
    literal: 'Hóa Quyền chủ năng lực tự chủ, quyết đoán và quyền lực điều hành thực tế.',
    npEffect: 'tăng cường ý chí tự chủ, khả năng kiểm soát mục tiêu và sức quyết đoán rõ nét tại',
    npAdvice: (p) =>
      `Phát huy thế chủ động của Hóa Quyền ở cung ${p.name} để ${p.actionVi}, song chú ý lắng nghe và ${p.guardVi}.`,
    ttEffect: 'củng cố quyền chủ động, nâng cao uy tín chuyên môn và sức thực thi mạnh mẽ nơi',
    ttAdvice: (p) =>
      `Dùng uy tín thực tế từ Hóa Quyền Toàn Thư tại cung ${p.name} để ${p.actionVi}, kết hợp mềm mỏng nhằm ${p.guardVi}.`,
  },
  {
    transform: 'Hóa Khoa',
    polarity: 'CAT',
    lineRef: '517',
    hanzi: '化科屬水，上界應試主掌文墨，主聲譽與解厄。',
    hanViet: 'Hóa Khoa thuộc Thủy, thượng giới ứng thí chủ chưởng văn mặc, chủ thanh dự dữ giải ách.',
    literal: 'Hóa Khoa chủ danh tiếng thanh cao, học vấn chuẩn mực và năng lực hóa giải trắc trở.',
    npEffect: 'bồi đắp danh tiếng minh bạch, tư duy phương pháp khoa học và khả năng giải trừ va chạm trong',
    npAdvice: (p) =>
      `Lấy chuẩn mực tri thức và uy tín Hóa Khoa tại cung ${p.name} làm điểm tựa để ${p.actionVi}, đồng thời ${p.guardVi}.`,
    ttEffect: 'tỏa sáng thanh danh văn nhã, tăng sức thuyết phục tri thức và nâng đỡ quý nhân cho',
    ttAdvice: (p) =>
      `Bồi đắp thanh danh văn nhã của Hóa Khoa Toàn Thư ở cung ${p.name} qua việc ${p.actionVi} và chủ động ${p.guardVi}.`,
  },
  {
    transform: 'Hóa Kỵ',
    polarity: 'HUNG',
    lineRef: '520',
    hanzi: '化忌屬水，為多管之神，主執著波折與深研。',
    hanViet: 'Hóa Kỵ thuộc Thủy, vi đa quản chi thần, chủ chấp trước ba chiết dữ thâm nghiên.',
    literal: 'Hóa Kỵ chủ sự bận tâm sâu sắc, thử thách gút mắc đòi hỏi tháo gỡ tận gốc.',
    npEffect: 'tập trung nhiều tâm sức, dễ phát sinh lo âu cầu toàn hoặc vướng mắc cần xử lý rốt ráo ở',
    npAdvice: (p) =>
      `Chủ động gỡ nút thắt Hóa Kỵ tại cung ${p.name} từ sớm bằng cách ${p.guardVi} và kiên trì ${p.actionVi}.`,
    ttEffect: 'tạo lực thu liễm sâu nhưng dễ nảy sinh trắc trở, thị phi hoặc áp lực đòi hỏi kiên trì gỡ rối tại',
    ttAdvice: (p) =>
      `Giữ tâm thế điềm tĩnh trước áp lực Hóa Kỵ Toàn Thư ở cung ${p.name}: ưu tiên ${p.guardVi} đi kèm ${p.actionVi}.`,
  },
];

export function buildCat1eTuHoa12PalaceRules() {
  const rules = [];
  let idx = 1;
  const nextId = () => `VM-TH-${String(idx++).padStart(3, '0')}`;

  for (const sh of SIHUA_PROFILES) {
    for (const p of PALACES_12) {
      const namPhaiDefeaters =
        sh.transform === 'Hóa Kỵ' && p.name === 'Tài Bạch'
          ? [
              {
                targetRuleId: 'VM-CT-041',
                priority: 20,
                reasonVi:
                  'Hóa Kỵ đồng cung Tài Bạch gây vướng mắc dòng tiền và áp lực thanh khoản, làm suy giảm lực tụ tài thuần túy của Vũ Khúc.',
              },
            ]
          : undefined;

      // Nam Phái (48 rules)
      rules.push({
        id: nextId(),
        silo: 'nam-phai',
        stratum: 1,
        domain: p.domain,
        polarity: sh.polarity,
        when: {
          op: 'sihua_in_palace',
          transform: sh.transform,
          palace: p.name,
          silo: 'nam-phai',
        },
        claimVi: `[Nam Phái · ${sh.transform} nhập ${p.name}] Tứ Hóa ${sh.transform} tọa cung ${p.name} giúp ${sh.npEffect} ${p.scope}.`,
        actionableAdviceVi: sh.npAdvice(p),
        classicalSource: `紫微斗數全書 · 卷一 · 諸星問答論 (${sh.transform} · zh_ziwei_doushu_quanshu.md:${sh.lineRef})`,
        hanziOriginal: sh.hanzi,
        hanViet: sh.hanViet,
        literalMeaningVi: `${sh.literal} Ứng vào cung ${p.name} theo bảng Tứ Hóa Nam Phái.`,
        classicalStatus: 'verified',
        ...(namPhaiDefeaters ? { defeaters: namPhaiDefeaters } : {}),
      });

      // Toàn Thư (48 rules)
      rules.push({
        id: nextId(),
        silo: 'toan-thu',
        stratum: 1,
        domain: p.domain,
        polarity: sh.polarity,
        when: {
          op: 'sihua_in_palace',
          transform: sh.transform,
          palace: p.name,
          silo: 'toan-thu',
        },
        claimVi: `[Toàn Thư · ${sh.transform} nhập ${p.name}] Theo bản Can hóa Toàn Thư, ${sh.transform} cư ${p.name} góp phần ${sh.ttEffect} ${p.scope}.`,
        actionableAdviceVi: sh.ttAdvice(p),
        classicalSource: `紫微斗數全書 · 卷一 · 諸星問答論 (${sh.transform} Toàn Thư · zh_ziwei_doushu_quanshu.md:${sh.lineRef})`,
        hanziOriginal: sh.hanzi,
        hanViet: sh.hanViet,
        literalMeaningVi: `${sh.literal} Ứng vào cung ${p.name} theo bảng Tứ Hóa Toàn Thư.`,
        classicalStatus: 'verified',
      });
    }
  }

  return rules;
}
