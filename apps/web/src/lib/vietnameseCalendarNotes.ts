import type { LunarDateViewModel } from '../types/viewModels';

export interface LunarFestivalNote {
  id: string;
  titleVi: string;
  subtitleVi: string;
  educationalNoteVi: string;
}

export interface SolarTermNote {
  termNameVi: string;
  longitudeDeg: number;
  seasonVi: string;
  educationalNoteVi: string;
}

const FIXED_NON_LEAP_FESTIVALS: Readonly<Record<string, LunarFestivalNote>> = {
  '1-1': {
    id: 'tet-nguyen-dan-1',
    titleVi: 'Tết Nguyên Đán (Mùng 1 Tết)',
    subtitleVi: 'Ngày đầu năm mới Âm lịch Việt Nam',
    educationalNoteVi:
      'Ngày đầu năm mới Âm lịch Việt Nam, được ấn định theo điểm Sóc (Trăng Mới) đầu tiên của tháng Giêng Dần sau tiết Đông Chí. Trong văn hóa Việt Nam, đây là dịp sum họp gia đình, tri ân tổ tiên và khởi đầu chu kỳ sinh hoạt mới đầu xuân.',
  },
  '1-2': {
    id: 'tet-nguyen-dan-2',
    titleVi: 'Mùng 2 Tết Nguyên Đán',
    subtitleVi: 'Chuỗi ngày đầu xuân truyền thống Việt Nam',
    educationalNoteVi:
      'Ngày thứ hai trong chuỗi Tết Nguyên Đán truyền thống Việt Nam, thường gắn với phong tục thăm hỏi họ hàng hai bên nội ngoại và chúc tết đầu năm.',
  },
  '1-3': {
    id: 'tet-nguyen-dan-3',
    titleVi: 'Mùng 3 Tết Nguyên Đán',
    subtitleVi: 'Chuỗi ngày đầu xuân truyền thống Việt Nam',
    educationalNoteVi:
      'Ngày thứ ba trong chuỗi ngày đầu xuân truyền thống Việt Nam, gắn với truyền thống tôn sư trọng đạo ("Mùng 3 tết Thầy") và chuẩn bị trở lại nhịp sinh hoạt thường nhật.',
  },
  '1-15': {
    id: 'ram-thang-gieng',
    titleVi: 'Rằm Tháng Giêng (Tết Nguyên Tiêu / Thượng Nguyên)',
    subtitleVi: 'Kỳ Trăng Tròn (Vọng) đầu tiên của năm Âm lịch',
    educationalNoteVi:
      'Kỳ Trăng Tròn (Vọng) đầu tiên sau Tết Nguyên Đán, còn gọi là Tết Thượng Nguyên hoặc Tết Nguyên Tiêu. Trong văn hóa Việt Nam, đây là mốc khép lại mùa lễ hội đầu xuân với sinh hoạt cộng đồng, thơ ca và sum họp gia đình.',
  },
  '3-3': {
    id: 'tet-han-thuc',
    titleVi: 'Tết Hàn Thực (Mùng 3/3 ÂL)',
    subtitleVi: 'Ngày văn hóa ẩm thực truyền thống (bánh trôi, bánh chay)',
    educationalNoteVi:
      'Ngày văn hóa ẩm thực truyền thống vào mùng 3 tháng 3 Âm lịch. Ở Việt Nam, dịp này mang bản sắc riêng với phong tục làm bánh trôi, bánh chay dâng lên tổ tiên vào tiết cuối xuân.',
  },
  '3-10': {
    id: 'gio-to-hung-vuong',
    titleVi: 'Giỗ Tổ Hùng Vương (Mùng 10/3 ÂL)',
    subtitleVi: 'Ngày lễ văn hóa – lịch sử tưởng niệm Quốc Tổ Việt Nam',
    educationalNoteVi:
      'Ngày lễ văn hóa – lịch sử trọng đại tưởng niệm các Vua Hùng dựng nước, gắn với truyền thống "Uống nước nhớ nguồn" và Di sản văn hóa phi vật thể Tín ngưỡng thờ cúng Hùng Vương.',
  },
  '4-15': {
    id: 'le-phat-dan',
    titleVi: 'Lễ Phật Đản (Vesak / Rằm tháng Tư)',
    subtitleVi: 'Kỳ Trăng Tròn tháng Tư Âm lịch',
    educationalNoteVi:
      'Kỳ Trăng Tròn tháng Tư Âm lịch gắn với Đại lễ Phật Đản (Vesak) trong đời sống văn hóa – tinh thần Việt Nam và nhiều nước châu Á, đề cao tinh thần từ bi, tỉnh thức và hướng thiện.',
  },
  '5-5': {
    id: 'tet-doan-ngo',
    titleVi: 'Tết Đoan Ngọ (Mùng 5/5 ÂL)',
    subtitleVi: 'Tiết giữa hạ · Ngày chuyển mùa giao tiết nắng nóng',
    educationalNoteVi:
      'Diễn ra vào mùng 5 tháng 5 Âm lịch (tháng Ngọ, cận kề tiết Hạ Chí). Dân gian Việt Nam còn gọi đây là ngày chuyển mùa giao tiết nắng nóng, gắn với thức ăn giải nhiệt đầu hạ như cơm rượu nếp, bánh tro và trái cây mùa hè.',
  },
  '7-15': {
    id: 'le-vu-lan',
    titleVi: 'Lễ Vu Lan (Rằm tháng Bảy / Trung Nguyên)',
    subtitleVi: 'Truyền thống báo hiếu và tưởng nhớ tổ tiên',
    educationalNoteVi:
      'Kỳ Trăng Tròn giữa mùa thu (Tiết Trung Nguyên) gắn với truyền thống Lễ Vu Lan báo hiếu cha mẹ, tưởng nhớ ông bà tổ tiên và thực hành lòng biết ơn trong văn hóa Việt Nam.',
  },
  '8-15': {
    id: 'tet-trung-thu',
    titleVi: 'Tết Trung Thu (Rằm tháng Tám)',
    subtitleVi: 'Kỳ Trăng Tròn giữa mùa thu (Thu Phân cận kề) · Tết thiếu nhi và đoàn viên',
    educationalNoteVi:
      'Kỳ Trăng Tròn giữa mùa thu, diễn ra cận kề tiết Thu Phân khi bầu trời thường quang đãng. Tại Việt Nam, Tết Trung Thu là dịp đoàn viên gia đình và ngày hội rước đèn, phá cỗ truyền thống dành cho thiếu nhi.',
  },
  '9-9': {
    id: 'tet-trung-cuu',
    titleVi: 'Tết Trùng Cửu (Mùng 9/9 ÂL)',
    subtitleVi: 'Tiết cuối thu theo lịch cổ Đông Á',
    educationalNoteVi:
      'Ngày mùng 9 tháng 9 Âm lịch đánh dấu tiết cuối thu theo lịch truyền thống Đông Á, xưa thường gắn với thú vui thưởng hoa cúc, leo cao ngắm cảnh thu và giữ ấm cơ thể khi giao mùa.',
  },
  '10-10': {
    id: 'tet-com-moi',
    titleVi: 'Tết Cơm Mới (Tết Trùng Thập · 10/10 ÂL)',
    subtitleVi: 'Dịp mừng vụ mùa thu hoạch lúa mới',
    educationalNoteVi:
      'Ngày 10 tháng 10 Âm lịch trong văn hóa nông nghiệp lúa nước Việt Nam là Tết Cơm Mới (Tết Trùng Thập), dịp thưởng thức cơm gạo mới đầu vụ thu hoạch và trân trọng thành quả lao động.',
  },
  '12-23': {
    id: 'ong-cong-ong-tao',
    titleVi: 'Lễ Ông Công, Ông Táo (23 tháng Chạp)',
    subtitleVi: 'Mốc chuẩn bị khép lại năm cũ Âm lịch',
    educationalNoteVi:
      'Ngày 23 tháng Chạp theo phong tục Việt Nam là mốc mở đầu tuần chuẩn bị Tết: dọn dẹp gian bếp, thu xếp nhà cửa và tổng kết công việc để chuẩn bị khép lại năm cũ Âm lịch.',
  },
};

export function getVietnameseLunarFestivalNote(
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth: boolean,
  monthLengthDays?: number,
): LunarFestivalNote | null {
  if (
    !Number.isInteger(lunarMonth) ||
    !Number.isInteger(lunarDay) ||
    lunarMonth < 1 ||
    lunarMonth > 12 ||
    lunarDay < 1 ||
    lunarDay > 30
  ) {
    return null;
  }

  if (isLeapMonth) {
    const leapExplain =
      'Lịch Âm–Dương kết hợp chu kỳ Mặt Trăng (12 tháng khoảng 354 ngày) với chu kỳ Mặt Trời (khoảng 365,24 ngày). Để giữ các tháng Âm lịch không bị trôi lệch khỏi 4 mùa và 24 Tiết Khí, cứ khoảng 2–3 năm lại chèn thêm một tháng nhuận (tháng không chứa Trung Khí).';

    if (lunarDay === 1) {
      return {
        id: 'lunar-leap-soc',
        titleVi: `Ngày Sóc · Tháng ${lunarMonth} Nhuận`,
        subtitleVi: 'Đầu tháng nhuận Âm lịch · Nhịp giữ mùa với 24 Tiết Khí',
        educationalNoteVi: `Ngày Sóc đánh dấu thời điểm Mặt Trăng giao hội cùng phương Mặt Trời mở đầu tháng ${lunarMonth} Nhuận. ${leapExplain}`,
      };
    }

    if (lunarDay === 15) {
      return {
        id: 'lunar-leap-vong',
        titleVi: `Ngày Rằm · Tháng ${lunarMonth} Nhuận`,
        subtitleVi: 'Kỳ Trăng Tròn giữa tháng nhuận Âm lịch',
        educationalNoteVi: `Ngày Vọng (Trăng Tròn) giữa tháng ${lunarMonth} Nhuận. ${leapExplain}`,
      };
    }

    return {
      id: 'lunar-leap-month',
      titleVi: `Tháng ${lunarMonth} Nhuận Âm lịch`,
      subtitleVi: 'Tháng nhuận giữ nhịp mùa với chu kỳ 24 Tiết Khí',
      educationalNoteVi: leapExplain,
    };
  }

  const fixed = FIXED_NON_LEAP_FESTIVALS[`${lunarMonth}-${lunarDay}`];
  if (fixed) {
    return fixed;
  }

  if (lunarMonth === 12 && (lunarDay === 30 || (lunarDay === 29 && monthLengthDays === 29))) {
    return {
      id: 'tat-nien-giao-thua',
      titleVi: 'Tất Niên / Giao Thừa',
      subtitleVi:
        lunarDay === 29
          ? 'Ngày cuối cùng của năm Âm lịch (tháng Chạp thiếu 29 ngày)'
          : 'Ngày cuối cùng của năm Âm lịch trước kỳ Sóc bước sang năm mới',
      educationalNoteVi:
        'Ngày cuối cùng của năm Âm lịch trước thời điểm Sóc mở ra năm mới (tháng Chạp đủ kết thúc vào ngày 30, tháng Chạp thiếu kết thúc vào ngày 29). Đây là thời khắc sum họp bữa cơm Tất Niên và đón Giao Thừa.',
    };
  }

  if (lunarDay === 1) {
    return {
      id: 'lunar-soc',
      titleVi: 'Ngày Sóc (Mùng 1 Âm lịch)',
      subtitleVi: 'Đầu tháng Âm lịch · Mặt Trăng giao hội cùng phương Mặt Trời',
      educationalNoteVi:
        'Ngày Sóc (Trăng Mới) là ngày đầu tháng Âm lịch, được xác định khi thời điểm Mặt Trăng giao hội cùng phương kinh độ Mặt Trời (nhìn từ Trái Đất) rơi vào trong ngày này theo múi giờ quy chiếu.',
    };
  }

  if (lunarDay === 15) {
    return {
      id: 'lunar-vong',
      titleVi: 'Ngày Vọng / Rằm (15 Âm lịch)',
      subtitleVi: 'Kỳ Trăng Tròn giữa tháng Âm lịch',
      educationalNoteVi:
        'Ngày Vọng (Rằm) là kỳ Trăng Tròn giữa tháng Âm lịch, khi Mặt Trăng ở phía đối diện Mặt Trời qua Trái Đất nên toàn bộ bề mặt hướng về Trái Đất nhận trọn ánh sáng.',
    };
  }

  return null;
}

const SOLAR_TERM_NOTES: Readonly<Record<string, SolarTermNote>> = {
  'Lập Xuân': {
    termNameVi: 'Lập Xuân',
    longitudeDeg: 315,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 315°, mở đầu chu kỳ 4 mùa trong thiên văn Đông Á. Thời tiết ấm dần lên, độ dài ban ngày tăng rõ ở Bắc bán cầu.',
  },
  'Vũ Thủy': {
    termNameVi: 'Vũ Thủy',
    longitudeDeg: 330,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 330°. Không khí ẩm tăng và xuất hiện những cơn mưa xuân nhẹ, thuận lợi cho cây cối đâm chồi nảy lộc.',
  },
  'Kinh Trập': {
    termNameVi: 'Kinh Trập',
    longitudeDeg: 345,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 345°. Nhiệt độ mặt đất tăng dần kèm sấm đầu mùa, hệ sinh thái bước vào giai đoạn sinh trưởng mạnh.',
  },
  'Xuân Phân': {
    termNameVi: 'Xuân Phân',
    longitudeDeg: 0,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đi qua điểm Xuân Phân (0° hoàng đạo) trên xích đạo trời: độ dài ngày và đêm trên toàn Trái Đất xấp xỉ bằng nhau (khoảng 12 giờ).',
  },
  'Thanh Minh': {
    termNameVi: 'Thanh Minh',
    longitudeDeg: 15,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 15°. Bầu trời cuối xuân quang đãng, nắng ấm dịu; trong văn hóa Việt Nam gắn với dịp tảo mộ và tưởng nhớ tổ tiên.',
  },
  'Cốc Vũ': {
    termNameVi: 'Cốc Vũ',
    longitudeDeg: 30,
    seasonVi: 'Mùa Xuân',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 30°. Mưa rào cuối xuân cung cấp độ ẩm cho hoa màu trước khi bước sang mùa hạ.',
  },
  'Lập Hạ': {
    termNameVi: 'Lập Hạ',
    longitudeDeg: 45,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 45°, đánh dấu thời điểm bước sang mùa hạ ở Bắc bán cầu với nền nhiệt tăng rõ rệt và ngày dài hơn đêm.',
  },
  'Tiểu Mãn': {
    termNameVi: 'Tiểu Mãn',
    longitudeDeg: 60,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 60°. Lượng bức xạ mặt trời tăng cao, lúa vụ xuân bước vào kỳ ngậm sữa, chắc hạt và bắt đầu có mưa đầu mùa.',
  },
  'Mang Chủng': {
    termNameVi: 'Mang Chủng',
    longitudeDeg: 75,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 75°. Thời tiết chuyển nóng ẩm, theo lịch nông nghiệp truyền thống là mốc thu hoạch và gieo cấy vụ hè.',
  },
  'Hạ Chí': {
    termNameVi: 'Hạ Chí',
    longitudeDeg: 90,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt cực bắc tại 90° hoàng đạo (Chí tuyến Bắc): Bắc bán cầu có thời gian ban ngày dài nhất và ban đêm ngắn nhất trong năm.',
  },
  'Tiểu Thử': {
    termNameVi: 'Tiểu Thử',
    longitudeDeg: 105,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 105°. Do tích nhiệt của khí quyển và mặt đất sau Hạ Chí, nền nhiệt mùa hè tăng mạnh hơn.',
  },
  'Đại Thử': {
    termNameVi: 'Đại Thử',
    longitudeDeg: 120,
    seasonVi: 'Mùa Hạ',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 120°, tương ứng giai đoạn cao điểm nắng nóng mùa hè ở Bắc bán cầu kèm mưa rào nhiệt đới.',
  },
  'Lập Thu': {
    termNameVi: 'Lập Thu',
    longitudeDeg: 135,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 135°, mốc chuyển mùa từ hạ sang thu: góc chiếu Mặt Trời giảm dần và độ dài ban ngày bắt đầu rút ngắn.',
  },
  'Xử Thử': {
    termNameVi: 'Xử Thử',
    longitudeDeg: 150,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 150°. Cái nóng gay gắt của mùa hạ dần lắng xuống, biên độ nhiệt ngày–đêm bắt đầu mở rộng.',
  },
  'Bạch Lộ': {
    termNameVi: 'Bạch Lộ',
    longitudeDeg: 165,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 165°. Hơi ẩm ban đêm ngưng tụ thành sương sớm rõ hơn khi không khí về khuya mát dần.',
  },
  'Thu Phân': {
    termNameVi: 'Thu Phân',
    longitudeDeg: 180,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đi qua điểm Thu Phân (180° hoàng đạo) trên xích đạo trời: độ dài ngày và đêm cân bằng trở lại trước khi đêm dài hơn ngày ở Bắc bán cầu.',
  },
  'Hàn Lộ': {
    termNameVi: 'Hàn Lộ',
    longitudeDeg: 195,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 195°. Nhiệt độ ban đêm giảm nhanh, sương đêm lạnh hơn rõ rệt so với tiết Bạch Lộ.',
  },
  'Sương Giáng': {
    termNameVi: 'Sương Giáng',
    longitudeDeg: 210,
    seasonVi: 'Mùa Thu',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 210°, tiết cuối cùng của mùa thu với không khí hanh khô và chênh lệch nhiệt độ ngày–đêm lớn trước khi vào đông.',
  },
  'Lập Đông': {
    termNameVi: 'Lập Đông',
    longitudeDeg: 225,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 225°, đánh dấu sự khởi đầu của mùa đông thiên văn tại Bắc bán cầu khi các đợt gió lạnh xuất hiện thường xuyên hơn.',
  },
  'Tiểu Tuyết': {
    termNameVi: 'Tiểu Tuyết',
    longitudeDeg: 240,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 240°. Tên gọi xuất phát từ khí hậu vùng ôn đới Đông Á có tuyết nhẹ đầu mùa; tại Việt Nam ứng với giai đoạn trời trở rét ở miền Bắc và mát dịu ở miền Nam.',
  },
  'Đại Tuyết': {
    termNameVi: 'Đại Tuyết',
    longitudeDeg: 255,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 255°. Khối không khí lạnh tăng cường mạnh tại Đông Á; ở Việt Nam là giai đoạn rét sâu vào cuối năm.',
  },
  'Đông Chí': {
    termNameVi: 'Đông Chí',
    longitudeDeg: 270,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt cực nam tại 270° hoàng đạo (Chí tuyến Nam): Bắc bán cầu có ban ngày ngắn nhất và ban đêm dài nhất trong năm; đồng thời là mốc căn bản để xác định tháng nhuận Âm lịch.',
  },
  'Tiểu Hàn': {
    termNameVi: 'Tiểu Hàn',
    longitudeDeg: 285,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 285°. Nhiệt lượng mặt đất giảm xuống mức thấp sau Đông Chí, các đợt rét đậm thường xuất hiện vào đầu tháng Chạp.',
  },
  'Đại Hàn': {
    termNameVi: 'Đại Hàn',
    longitudeDeg: 300,
    seasonVi: 'Mùa Đông',
    educationalNoteVi:
      'Mặt Trời đạt kinh độ hoàng đạo 300°, tiết khí thứ 24 và cuối cùng trong chu kỳ năm Mặt Trời trước khi quay lại tiết Lập Xuân.',
  },
};

export function getSolarTermNote(termNameVi: string): SolarTermNote | null {
  const normalized = termNameVi.trim();
  if (!normalized) {
    return null;
  }
  const canonical = normalized === 'Vũ Thuỷ' ? 'Vũ Thủy' : normalized;
  return SOLAR_TERM_NOTES[canonical] ?? null;
}

export function getVnCnCalendarDivergenceNote(
  lunarVn: LunarDateViewModel,
  lunarCn: LunarDateViewModel,
): string | null {
  if (
    lunarVn.lunarDay === lunarCn.lunarDay &&
    lunarVn.lunarMonth === lunarCn.lunarMonth &&
    lunarVn.lunarYear === lunarCn.lunarYear &&
    lunarVn.isLeapMonth === lunarCn.isLeapMonth
  ) {
    return null;
  }

  return 'Theo Quyết định 121-CP (ban hành năm 1967), Việt Nam tính Âm lịch chính thức theo múi giờ chuẩn UTC+7 (kinh tuyến 105°Đ), trong khi Bắc Kinh tính theo UTC+8 (kinh tuyến 120°Đ). Khi thời điểm Sóc (Trăng Mới) rơi vào khoảng 23:00–23:59 giờ Việt Nam (tức 00:00–00:59 ngày hôm sau tại Bắc Kinh), ngày mùng 1 hoặc vị trí tháng nhuận giữa hai lịch sẽ lệch nhau 1 ngày hoặc 1 tháng — điển hình như Tết Mậu Thân 1968 (29/01/1968 ở Việt Nam là Mùng 1 Tết, còn ở Bắc Kinh là 30 tháng Chạp) hay năm 1985 (Việt Nam đón Tết ngày 21/01/1985 và nhuận tháng 2, sớm hơn Bắc Kinh 1 tháng).';
}
