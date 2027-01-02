import type { ZiweiPalaceIR, ZiweiStarIR } from 'sovana-kernel';
import {
  getEffectiveMajorStars,
  STRONG_SAT_STARS,
} from '../expertScoring.js';
import type {
  ExpertFocusPalaceProof,
  ExpertPalaceScore,
} from '../expertTypes.js';

export interface StarPlainProfile {
  archetypeShort: string;
  outerBright: string;
  outerDim: string;
  innerWorld: string;
  careerFit: string;
  careerMode: 'QUAN_LY' | 'CHUYEN_MON' | 'TU_CHU';
  moneyHabit: string;
  loveStyle: string;
  healthNote: string;
}

export const STAR_PLAIN_PROFILE: Record<string, StarPlainProfile> = {
  'Tử Vi': {
    archetypeShort: 'vững vàng, có khí chất dẫn dắt và trọng danh dự',
    outerBright: 'phong thái chững chạc, thích bao quát bức tranh lớn và có sức hút tự nhiên khiến người khác nể trọng',
    outerDim: 'có tố chất tự chủ cao nhưng dễ phải tự gánh nhiều việc vì khó yên tâm giao phó cho người khác',
    innerWorld: 'trọng thể diện, thích kiểm soát chuẩn mực và hay tự đặt tiêu chuẩn cao cho bản thân',
    careerFit: 'quản trị vận hành, điều phối dự án, cố vấn chiến lược, giáo dục hoặc vị trí đầu tàu tổ chức',
    careerMode: 'QUAN_LY',
    moneyHabit: 'kiếm tiền bằng uy tín và vị thế, song dễ chi thoáng vì thể diện hoặc nâng tầm hình ảnh',
    loveStyle: 'khuynh hướng chọn bạn đời đĩnh đạc, có năng lực và biết tôn trọng không gian lẫn danh dự của nhau',
    healthNote: 'nhịp nghỉ ngơi dễ bị nén khi ôm trách nhiệm kéo dài; cần chủ động phân bổ lịch xả tải',
  },
  'Thiên Cơ': {
    archetypeShort: 'nhạy bén, khéo xoay xở và giàu tư duy phân tích',
    outerBright: 'thông minh, tiếp thu nhanh, giỏi phân tích tình huống và tìm giải pháp linh hoạt',
    outerDim: 'đầu óc luôn xoay chuyển nhiều ý tưởng cùng lúc nên dễ do dự hoặc phân tán nếu thiếu kỷ luật chốt việc',
    innerWorld: 'nghĩ xa và để ý đến người khác, đôi khi cân nhắc quá lâu trước khi quyết định',
    careerFit: 'công nghệ, kỹ thuật, tư vấn, thiết kế hệ thống, nghiên cứu, truyền thông hoặc kinh doanh trí óc',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'kiếm tiền nhờ chất xám và sự linh hoạt; cần tách riêng quỹ tích lũy để tiền không trôi theo nhiều dự định nhỏ',
    loveStyle: 'hợp người bạn đời hiểu chuyện, nói chuyện ăn ý và biết cùng nhau chia sẻ kế hoạch tương lai',
    healthNote: 'nhịp nghỉ và giấc ngủ dễ bị cắt ngắn khi suy nghĩ quá nhiều về đêm',
  },
  'Thái Dương': {
    archetypeShort: 'nhiệt huyết, thẳng thắn và giàu tinh thần cống hiến',
    outerBright: 'cởi mở, quang minh chính đại, hào phóng và dễ tạo niềm tin nơi tập thể',
    outerDim: 'tận tâm, hay lo cho người xung quanh nhưng dễ vất vả vì ôm việc và ít khi chia sẻ mệt mỏi ra ngoài',
    innerWorld: 'trọng chữ tín, thích làm việc có ích cho xã hội và sợ nhất cảm giác bị hiểu lầm',
    careerFit: 'lãnh đạo đội nhóm, đối ngoại, giáo dục, truyền thông, dịch vụ công, luật hoặc kinh doanh thương hiệu',
    careerMode: 'QUAN_LY',
    moneyHabit: 'dòng tiền gắn với danh tiếng và mức độ cống hiến; dễ hào phóng giúp người khác nên cần giữ kỷ luật tiết kiệm',
    loveStyle: 'thích mối quan hệ rõ ràng, ấm áp; cần học cách hạ bớt cái tôi khi tranh luận trong gia đình',
    healthNote: 'dễ hụt năng lượng nếu duy trì cường độ làm việc cao mà thiếu khoảng nghỉ giữa ngày',
  },
  'Vũ Khúc': {
    archetypeShort: 'thực tế, quyết đoán và kỷ luật cao với mục tiêu',
    outerBright: 'nói đi đôi với làm, bản lĩnh thực thi mạnh, tập trung thẳng vào hiệu quả và con số',
    outerDim: 'cương nghị, tự lập nhưng đôi lúc hơi cứng nhắc hoặc khép lòng nên dễ cảm thấy cô đơn khi gặp áp lực',
    innerWorld: 'trọng sự tự chủ tài chính, ít nói lời hoa mỹ nhưng sống có trách nhiệm',
    careerFit: 'tài chính, ngân hàng, kế toán, kỹ thuật sản xuất, thương mại, bất động sản hoặc kinh doanh thực chất',
    careerMode: 'TU_CHU',
    moneyHabit: 'kiếm tiền thực tế, chịu khó và biết tính toán; hợp dành dụm đều đặn vào tài sản bền vững hơn là đầu tư theo cảm hứng',
    loveStyle: 'yêu bằng hành động thực tế hơn lời nói ngọt; cần chủ động thể hiện sự mềm mỏng để bạn đời không thấy khô khan',
    healthNote: 'dễ ép nhịp bản thân làm việc quá sức; nên xen kẽ vận động nhẹ và giờ nghỉ cố định',
  },
  'Thiên Đồng': {
    archetypeShort: 'ôn hòa, giàu cảm xúc và dễ tạo thiện cảm',
    outerBright: 'hiền hòa, dễ gần, giàu tinh thần nhân văn và biết tận hưởng giá trị cuộc sống',
    outerDim: 'tâm hồn nhạy cảm, dễ đổi hướng theo cảm xúc nên cần môi trường kỷ luật hoặc mục tiêu rõ ràng để bật lên',
    innerWorld: 'thích sự bình yên, sợ mâu thuẫn gay gắt và thường có năng khiếu nghệ thuật hoặc kết nối con người',
    careerFit: 'dịch vụ khách hàng, giáo dục, sáng tạo nội dung, du lịch, F&B, chăm sóc sức khỏe hoặc nhân sự',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'thu nhập ổn dần theo độ trưởng thành; cần tránh chi tiêu theo tâm trạng hoặc đầu tư quá tin người',
    loveStyle: 'trọng sự đồng điệu cảm xúc và quan tâm nhỏ mỗi ngày; hợp bạn đời chín chắn, biết định hướng chung',
    healthNote: 'nhịp ăn ngủ và vận động dễ trôi theo cảm xúc; cần giữ lịch sinh hoạt đều đặn',
  },
  'Liêm Trinh': {
    archetypeShort: 'sắc sảo, cá tính mạnh và giàu sức hút xã giao',
    outerBright: 'năng động, giỏi đối ngoại, xử lý tình huống phức tạp tốt và có chuẩn mực nguyên tắc rõ ràng',
    outerDim: 'nội tâm sắc bén nhưng dễ nóng nảy hoặc căng thẳng khi cảm thấy bị ràng buộc, cần giữ vững ranh giới pháp lý',
    innerWorld: 'yêu ghét phân minh, giàu hoài bão và nhạy bén với cơ hội trong môi trường cạnh tranh',
    careerFit: 'kinh doanh, luật, kiểm soát tuân thủ, quản trị quan hệ khách hàng, công nghệ hoặc thiết kế sáng tạo',
    careerMode: 'QUAN_LY',
    moneyHabit: 'có duyên kiếm tiền từ quan hệ và dự án; tuyệt đối ưu tiên kênh minh bạch, rõ giấy tờ pháp lý',
    loveStyle: 'tình cảm nồng nhiệt, có sức hút với người khác giới; cần rõ ràng ranh giới để duyên không thành rắc rối',
    healthNote: 'dễ căng thẳng khi ở lâu trong môi trường cạnh tranh cao; nên giữ khoảng lặng tái tạo năng lượng',
  },
  'Thiên Phủ': {
    archetypeShort: 'điềm đạm, chắc chắn và giỏi giữ nền tảng bền vững',
    outerBright: 'khoan thai, đáng tin cậy, quản trị nguồn lực khéo và biết giữ ổn định giữa biến động',
    outerDim: 'thận trọng đến mức đôi khi ngại bứt phá, dễ bỏ lỡ cơ hội mới nếu quá bám vùng an toàn',
    innerWorld: 'trọng sự an toàn gia đạo và tích lũy lâu dài, sống có chừng mực và trọng lễ nghĩa',
    careerFit: 'quản trị tài chính, vận hành doanh nghiệp, bất động sản, hậu cần, hành chính hoặc quản lý tài sản',
    careerMode: 'QUAN_LY',
    moneyHabit: 'giữ tiền chắc tay, biết lo xa; hợp tích góp đều vào tài sản an toàn, lâu dài thay vì lướt sóng ngắn hạn',
    loveStyle: 'trọng gia đình, tìm kiếm bạn đời ổn định, chân thành và cùng chí hướng xây dựng tổ ấm',
    healthNote: 'nên duy trì vận động nhẹ đều đặn và giữ giờ ăn nghỉ ổn định mỗi ngày',
  },
  'Thái Âm': {
    archetypeShort: 'tinh tế, điềm tĩnh và giàu chiều sâu nội tâm',
    outerBright: 'nhã nhặn, chu đáo, có gu thẩm mỹ tốt và giỏi tích lũy âm thầm mà bền bỉ',
    outerDim: 'dễ nhạy cảm trước lời nhận xét, đôi khi tự giấu nỗi lo trong lòng khiến tinh thần mệt mỏi',
    innerWorld: 'sâu sắc, yêu sự yên tĩnh, giàu trực giác và rất gắn bó với mái ấm gia đình',
    careerFit: 'tài chính – kế toán, thiết kế, viết lách, giáo dục, bất động sản, nghiên cứu hoặc chăm sóc sức khỏe',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'có duyên tích lũy dài hạn và nhà đất; tránh vì nể nang người thân mà cho vay quá khả năng',
    loveStyle: 'chung thủy, tinh tế và cần cảm giác an toàn; dễ hạnh phúc khi hai người chủ động chia sẻ thay vì im lặng',
    healthNote: 'dễ lệch nhịp nghỉ ngơi khi thức khuya làm việc; nên giữ giờ ngủ đều và không gian yên tĩnh',
  },
  'Tham Lang': {
    archetypeShort: 'đa tài, giao tiếp khéo và nhạy bén với xu hướng',
    outerBright: 'hoạt bát, học hỏi nhanh nhiều lĩnh vực, giỏi kết nối con người và có sức hút tự nhiên',
    outerDim: 'dễ ôm nhiều sở thích cùng lúc hoặc thiếu kiên nhẫn ở giai đoạn tích lũy thầm lặng',
    innerWorld: 'giàu khát vọng trải nghiệm, thích môi trường mới mẻ và giỏi nắm bắt tâm lý đối phương',
    careerFit: 'marketing, kinh doanh, truyền thông, giải trí, thương mại dịch vụ, đàm phán hoặc khởi nghiệp sáng tạo',
    careerMode: 'TU_CHU',
    moneyHabit: 'nhạy bén kiếm tiền từ cơ hội và quan hệ, nhưng dễ tiêu thoáng cho trải nghiệm; có tiền về nên cất sẵn một phần riêng để giữ của',
    loveStyle: 'đào hoa, dễ được chú ý; hạnh phúc bền lâu khi chọn lọc kỹ và giữ sự chung thủy trước cám dỗ xã giao',
    healthNote: 'nhịp sinh hoạt dễ xáo trộn khi lịch giao lưu dày đặc; cần giữ thời gian nghỉ ngơi điều độ',
  },
  'Cự Môn': {
    archetypeShort: 'sắc bén về ngôn từ, sâu sắc và giỏi nhìn ra bản chất vấn đề',
    outerBright: 'ăn nói thuyết phục, tư duy phản biện sắc sảo, điều tra – nghiên cứu đến nơi đến chốn',
    outerDim: 'dễ đa nghi hoặc nói thẳng quá mức khiến người nghe tự ái, dễ vướng thị phi nếu thiếu mềm mỏng',
    innerWorld: 'tỉ mỉ, không dễ tin lời hứa suông và thường trưởng thành mạnh qua trải nghiệm thực tế',
    careerFit: 'luật, giảng dạy, tư vấn, phân tích dữ liệu, truyền thông, nghiên cứu, kiểm toán hoặc thương thuyết',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'kiếm tiền bằng chuyên môn và lời nói thuyết phục; mọi thỏa thuận tiền bạc nên lập văn bản rõ ràng để tránh hiểu lầm',
    loveStyle: 'trọng sự chân thật và minh bạch; cần tiết chế tranh luận đúng – sai trong chuyện nhỏ để giữ êm ấm',
    healthNote: 'dễ mỏi tinh thần khi suy nghĩ phân tích kéo dài; cần xen kẽ khoảng nghỉ ngắn giữa giờ làm việc',
  },
  'Thiên Tướng': {
    archetypeShort: 'chỉn chu, trọng chữ tín và giỏi hỗ trợ điều phối',
    outerBright: 'lịch thiệp, công tâm, ăn mặc gọn gàng, luôn giữ đúng hẹn và tạo cảm giác an tâm cho đối tác',
    outerDim: 'dễ cả nể hoặc chịu ảnh hưởng từ môi trường xung quanh nên cần chọn kỹ tập thể và người dẫn dắt',
    innerWorld: 'trọng công bằng, ghét sự mập mờ và sẵn lòng đứng ra dàn xếp khi có mâu thuẫn',
    careerFit: 'quản trị dự án, nhân sự, hành chính cao cấp, đối ngoại, pháp chế, dịch vụ chuyên nghiệp hoặc trợ lý điều hành',
    careerMode: 'QUAN_LY',
    moneyHabit: 'thu nhập ổn định nhờ uy tín nghề nghiệp; tránh đứng tên bảo lãnh hoặc ký giấy tờ hộ người khác',
    loveStyle: 'có xu hướng gắn bó với người bạn đời học thức, nho nhã và biết chăm lo nền nếp gia đình',
    healthNote: 'hợp với nếp sinh hoạt gọn gàng, điều độ và môi trường làm việc cân bằng',
  },
  'Thiên Lương': {
    archetypeShort: 'điềm tĩnh, giàu lòng bao dung và thiên về chuyên môn – cố vấn',
    outerBright: 'chín chắn hơn tuổi, nói chuyện có trọng lượng, hay giúp người và có khả năng hóa giải rắc rối tốt',
    outerDim: 'đôi lúc hơi nguyên tắc hoặc hay lo nghĩ thay người khác nên tự gánh thêm áp lực tinh thần',
    innerWorld: 'coi trọng đạo đức, giá trị bền vững hơn lợi ích chớp nhoáng, hợp công việc có chiều sâu nhân văn',
    careerFit: 'y tế, giáo dục, cố vấn, kiểm tra chất lượng, luật, nghiên cứu, kỹ thuật chuẩn mực hoặc công tác xã hội',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'tiền bạc đến từ uy tín chuyên môn và sự tin cậy lâu dài; không hợp đầu cơ rủi ro cao',
    loveStyle: 'yêu chín chắn, bao dung, thường hợp bạn đời trưởng thành hoặc có độ chênh nhẹ về trải nghiệm sống',
    healthNote: 'càng giữ tâm thế bình ổn, ngủ đủ giấc và vận động nhẹ đều đặn thì sinh lực càng bền',
  },
  'Thất Sát': {
    archetypeShort: 'quyết liệt, độc lập và sẵn sàng xông pha mở đường',
    outerBright: 'gan dạ, phản ứng nhanh trong hoàn cảnh khó, dám chịu trách nhiệm và làm việc có tốc độ cao',
    outerDim: 'dễ nóng vội, tự tạo áp lực lớn hoặc ít chịu nhượng bộ khi hợp tác, khiến giai đoạn đầu nhiều va vấp',
    innerWorld: 'ghét sự rườm rà, trọng thực lực và càng qua thử thách càng rèn được bản lĩnh sắc bén',
    careerFit: 'kỹ thuật chuyên sâu, quản lý dự án khó, khởi nghiệp, thương mại, sản xuất, logistics hoặc lĩnh vực cạnh tranh cao',
    careerMode: 'TU_CHU',
    moneyHabit: 'dám làm dám chịu nên dễ tạo bước nhảy về thu nhập, nhưng tiền cũng hay biến động mạnh; cần biết dừng đúng lúc khi thấy rủi ro và luôn giữ sẵn một khoản phòng thân',
    loveStyle: 'tình cảm mạnh mẽ, dứt khoát; nên chọn bạn đời bản lĩnh, hiểu tính độc lập và không ghen tuông vụn vặt',
    healthNote: 'dễ đẩy tốc độ sinh hoạt lên cao khi gặp áp lực gấp; nên chủ động giảm nhịp và nghỉ đúng cữ',
  },
  'Phá Quân': {
    archetypeShort: 'tiên phong đổi mới, dám phá bỏ lối mòn cũ',
    outerBright: 'sáng tạo đột phá, thích cải tổ những thứ lỗi thời, năng lượng dồi dào khi được giao bài toán mới',
    outerDim: 'dễ chán việc lặp lại và hay đổi hướng sớm nếu chưa thấy kết quả ngay, khiến công sức bị dàn trải',
    innerWorld: 'khát khao tự do, không thích bị đóng khung và học nhanh nhất từ thực chiến',
    careerFit: 'công nghệ mới, sáng tạo sản phẩm, tái cấu trúc kinh doanh, kiến trúc/xây dựng, khởi nghiệp hoặc R&D',
    careerMode: 'TU_CHU',
    moneyHabit: 'tiền bạc hay lên xuống theo từng đợt làm ăn — kiếm được nhưng cũng mạnh tay chi để xoay vòng; mỗi khi có lãi nên cất bớt sang tiết kiệm hoặc tài sản giữ lâu dài',
    loveStyle: 'thích sự mới mẻ và tôn trọng cá tính riêng; nên kết hôn khi cả hai đã đủ chín chắn để cùng nhau ổn định',
    healthNote: 'dễ kiệt sức khi dồn lực quá mạnh theo từng đợt; nên chia nhỏ nhịp làm việc và nghỉ phục hồi',
  },
};

export function isBrightStar(brightness: string | null): boolean {
  return brightness === 'Miếu' || brightness === 'Vượng' || brightness === 'Đắc';
}

export function formatStarsWithBrightness(stars: readonly ZiweiStarIR[], includeBrightness = true): string {
  if (stars.length === 0) return 'Vô Chính Diệu';
  return stars
    .map((s) => `${s.name}${includeBrightness && s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
    .join(', ');
}

export function getPalaceMajorProfile(palace: ZiweiPalaceIR, isPhiTinh = false): {
  primaryStar: ZiweiStarIR | null;
  secondaryStar: ZiweiStarIR | null;
  profile: StarPlainProfile;
  secondaryProfile: StarPlainProfile | null;
  isBright: boolean;
  secondaryBright: boolean;
  starPhraseVi: string;
} {
  const majors = getEffectiveMajorStars(palace);
  const primaryStar = majors[0] ?? null;
  const secondaryStar = majors[1] ?? null;
  // Missing stars must never inherit the traits of Thiên Phủ.
  const profile: StarPlainProfile = (primaryStar && STAR_PLAIN_PROFILE[primaryStar.name]) || {
    archetypeShort: 'chưa xác định do thiếu dữ liệu chính tinh',
    outerBright: 'chưa đủ dữ liệu', outerDim: 'chưa đủ dữ liệu',
    innerWorld: 'chưa đủ dữ liệu', careerFit: 'cần đối chiếu kinh nghiệm thực tế',
    careerMode: 'CHUYEN_MON', moneyHabit: 'chưa đủ dữ liệu để nhận xét',
    loveStyle: 'chưa đủ dữ liệu để nhận xét', healthNote: 'không xác định',
  };
  const secondaryProfile =
    (secondaryStar && STAR_PLAIN_PROFILE[secondaryStar.name]) || null;
  const isBright = isPhiTinh ? true : primaryStar ? isBrightStar(primaryStar.brightness) : false;
  const secondaryBright = isPhiTinh ? true : secondaryStar ? isBrightStar(secondaryStar.brightness) : false;
  const rawList = formatStarsWithBrightness(majors, !isPhiTinh);
  const starPhraseVi = !majors.length ? 'Chưa có dữ liệu chính tinh tại cung và đối cung' : palace.voChinhDieu
    ? `Vô Chính Diệu (mượn ${rawList} từ đối cung)`
    : rawList;
  return {
    primaryStar,
    secondaryStar,
    profile,
    secondaryProfile,
    isBright,
    secondaryBright,
    starPhraseVi,
  };
}

export function describeDualStarBlendVi(
  info: ReturnType<typeof getPalaceMajorProfile>,
  mode: 'personality' | 'money',
): string {
  if (!info.secondaryStar || !info.secondaryProfile) return '';
  if (mode === 'personality') {
    return `, pha thêm nét ${info.secondaryProfile.archetypeShort} của ${info.secondaryStar.name}`;
  }
  if (!info.isBright && info.secondaryBright) {
    return `; bù lại có ${info.secondaryStar.name} (${info.secondaryStar.brightness}) đi cùng giúp giữ nét ${info.secondaryProfile.archetypeShort} hơn`;
  }
  return `, kết hợp thêm nét ${info.secondaryProfile.archetypeShort} của ${info.secondaryStar.name}`;
}

export function describeTaiDrainGuidanceVi(
  palace: ZiweiPalaceIR,
  taiScore: ExpertPalaceScore,
  drainStars: readonly string[],
): string {
  if (drainStars.length === 0) return '';
  const hasRescueCue =
    [...palace.majorStars, ...palace.minorStars].some(
      (s) => s.sihuaTransform === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Lộc',
    ) || taiScore.catStars.includes('Lộc Tồn');
  if (hasRescueCue) {
    return 'Dù đôi lúc dễ phát sinh khoản chi bất ngờ, vẫn có nguồn đỡ đúng lúc khi giữ nếp kỷ luật: cứ có tiền về là trích sẵn một phần cất riêng trước khi chi tiêu thì nền tài chính vẫn vững.';
  }
  return 'Dễ phát sinh những khoản chi bất ngờ ngoài dự tính; cách giữ tiền hiệu quả nhất là có thu nhập về thì trích sẵn một phần cất riêng trước khi chi tiêu.';
}

export function buildFocusPalaceProof(
  palace: ZiweiPalaceIR,
  relationVi: string,
  isPhiTinh = false,
): ExpertFocusPalaceProof {
  const effectiveMajors = getEffectiveMajorStars(palace);
  const keyAux = palace.minorStars
    .filter((s) => s.category === 'auxiliary' || s.category === 'sha' || s.sihuaTransform !== null)
    .slice(0, 1);
  const keyStars = Array.from(
    new Set([...effectiveMajors.map((s) => s.name), ...keyAux.map((s) => s.name)]),
  ).slice(0, 2);
  const tuanTriet: string[] = [];
  if (!isPhiTinh) {
    if (palace.tuanTrung) tuanTriet.push('Tuần Trung');
    if (palace.trietLo) tuanTriet.push('Triệt Lộ');
  }

  const sihuaTags = [...palace.majorStars, ...palace.minorStars]
    .filter((s) => s.sihuaTransform !== null)
    .map((s) => `${s.name} ${s.sihuaTransform}`)
    .slice(0, 2);

  return {
    palaceName: palace.palaceName,
    branchVi: palace.branchVi,
    branchIndex: palace.branchIndex,
    relationVi,
    keyStars,
    tuanTriet,
    sihuaTags,
  };
}
