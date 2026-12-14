// Reading notes for the local editions. A passage about a named star does not
// authenticate the machine's brightness band, and a rule on Mệnh is not a rule
// for the opposite palace or for the other eleven palaces.
const contextNotes = {
  'VM-CT-108': ['Tân Biên · Tật Ách, mục 11.2.7 (dòng 11509–11515); Toàn Thư chỉ đối chiếu tổ hợp, dòng 3066–3068'],
  'VM-CT-153': [
    'Tân Biên · Điền Trạch, mục 7.13 (dòng 9446–9455); đối chiếu Thất Sát đồng cung trong Toàn Thư, dòng 3196, 3198',
    'Thất Sát tại Điền Trạch ở thế miếu, vượng hoặc đắc theo cách xếp của ứng dụng. Tân Biên phân biệt Dần/Thân với Tý/Ngọ khi sao đơn thủ, không luận chung cả nhóm độ sáng.',
    'Không dùng riêng dấu hiệu này để dự báo tài sản hoặc quyết định mua nhà.',
  ],
  'VM-CT-268': ['Tân Biên · Tật Ách, mục 11.2.7 (dòng 11509–11515); Toàn Thư chỉ đối chiếu tổ hợp, dòng 3066–3068'],
  'VM-CT-302': [
    'Tân Biên · Phúc Đức, mục 6.1.12 (dòng 8301–8315); đối chiếu Thiên Lương đồng cung trong Toàn Thư, dòng 3219–3224',
    'Thiên Lương tại Phúc Đức ở thế hãm theo cách xếp của ứng dụng. Tân Biên phân biệt vị trí và đồng cung; các đoạn dẫn không xác lập nhận định rằng người này khắt khe.',
  ],
  'VM-CT-304': ['Tân Biên · Tật Ách, mục 11.2.10 (dòng 11561–11565); Toàn Thư chỉ đối chiếu tổ hợp, dòng 3064, 3067'],
  'VM-CT-313': [
    'Tân Biên · Điền Trạch, mục 7.13 (dòng 9446–9465); đối chiếu Thất Sát đồng cung trong Toàn Thư, dòng 3196, 3198',
    'Thất Sát tại Điền Trạch ở thế hãm theo cách xếp của ứng dụng. Tân Biên xét các vị trí cụ thể như Thìn/Tuất và nêu riêng trường hợp đồng cung. Điều kiện của máy chưa phân biệt các trường hợp này.',
    'Không dùng riêng dấu hiệu này để suy ra việc mua bán, mất tài sản hay xa tổ nghiệp.',
  ],
};

const vcdContext = {
  'Phu Thê': ['Phu Thê, dòng 2966–2973', 'Đoạn Phu Thê xét từng sao và tổ hợp, không xác định tuổi cưới hay độ bền hôn nhân từ hai dấu hiệu này.'],
  'Tử Tức': ['Tử Tức, dòng 2995–2996', 'Toàn Thư xét đối cung khi bản cung không có sao; điều đó rộng hơn việc chỉ không có chính tinh. Không suy ra số con hay việc sinh con từ cờ này.'],
  'Tài Bạch': ['Tài Bạch, dòng 3028–3035', 'Đoạn Tài Bạch xét từng sao và tổ hợp, không xác định nguồn thu, mức tiền hay tuổi phát tài từ cờ này.'],
  'Tật Ách': ['Tật Ách, dòng 3060–3062', 'Đoạn Tật Ách là cách luận cổ; hai dấu hiệu trên không xác định bệnh, di truyền hoặc mức độ rủi ro sức khỏe.'],
  'Thiên Di': ['Thiên Di, dòng 3086–3090', 'Đoạn Thiên Di xét từng tổ hợp sao; không chuyển điều kiện về Mệnh thành dự báo đi xa hay thành công.'],
  'Nô Bộc': ['Nô Bộc, dòng 3113–3120', 'Đoạn Nô Bộc xét sao và tổ hợp cụ thể, không suy ra phẩm chất, số lượng bạn bè hoặc mức độ thị phi từ cờ này.'],
  'Quan Lộc': ['Quan Lộc, dòng 3140–3148', 'Đoạn Quan Lộc xét sao, độ sáng và các tổ hợp riêng; không dự báo nghề nghiệp hay thời điểm ổn định từ dấu hiệu này.'],
  'Điền Trạch': ['Điền Trạch, dòng 3190–3198', 'Đoạn Điền Trạch xét sao và tổ hợp riêng; không đủ để suy thời điểm có nhà, tài sản hoặc mức độ bền vững.'],
  'Phúc Đức': ['Phúc Đức, dòng 3216–3222', 'Đoạn Phúc Đức xét sao và tổ hợp riêng, không xác định đời sống tinh thần hay mức độc lập tài chính.'],
  'Phụ Mẫu': ['Phụ Mẫu, dòng 3246–3252', 'Đoạn Phụ Mẫu xét riêng Nhật–Nguyệt, thời điểm sinh và các sao đi kèm; không suy khoảng cách gia đình hay cách ứng xử từ cờ này.'],
};
const vcdPalaces = new Set(['Mệnh', 'Huynh Đệ', ...Object.keys(vcdContext)]);

export function applyNamPhaiContextReview(rule) {
  const context = contextNotes[rule.id];
  if (context) {
    const [source, claim, advice] = context;
    rule.classicalSource = 'Đối chiếu ngữ cảnh · ' + source;
    if (claim) {
      rule.claimVi = claim;
      rule.actionableAdviceVi = advice ?? 'Đọc đúng vị trí và tổ hợp sao trong đoạn nguồn trước khi đối chiếu.';
    }
  } else {
    if (!rule.id.startsWith('VM-CT-') || Number(rule.id.slice(6)) < 337) return false;
    const [placement, flags] = rule.when.args ?? [];
    if (placement?.op !== 'vo_chinh_dieu' || !vcdPalaces.has(placement.palace)) return false;
    const palace = placement.palace;
    const blocking = flags.op !== 'not';
    const flagText = blocking ? 'có Tuần Trung hoặc Triệt Lộ tại cung' : 'không có Tuần Trung hoặc Triệt Lộ tại cung';
    const context = vcdContext[palace];
    rule.claimVi = 'Cung ' + palace + ' không có chính tinh tọa thủ và ' + flagText + '. '
      + (context?.[1] ?? (palace === 'Mệnh'
        ? 'Toàn Thư xét thêm các cung tam phương; đoạn dẫn không xác lập cách mượn đối cung hay tác động riêng của dấu hiệu này lên tính cách.'
        : 'Đoạn Toàn Thư đang đối chiếu nói về Mệnh, không dùng làm căn cứ suy số lượng, nơi ở hoặc quan hệ anh chị em.'));
    rule.classicalSource = 'Đối chiếu ngữ cảnh · Quy ước ứng dụng; Toàn Thư mục ' +
      (context?.[0] ?? 'luận Mệnh và tam phương, dòng 967, 970');
    rule.actionableAdviceVi = 'Phân biệt cờ Tuần/Triệt trong ứng dụng với điều kiện của sách trước khi liên hệ đời sống.';
  }
  rule.polarity = 'TRUNG';
  rule.classicalStatus = 'editorial_synthesis';
  return true;
}
