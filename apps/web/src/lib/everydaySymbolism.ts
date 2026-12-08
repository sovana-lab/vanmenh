import type { WebPalaceViewModel } from '../types/viewModels';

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
    const baseCue =
      palace.palaceName === 'Quan Lộc' || palace.palaceName === 'Tài Bạch'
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
