import type { NormalizedBirthTemporal } from '@sovana/geo-time';
import {
  detectDinhTapCuc,
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
  type ZiweiPalaceIR,
  type ZiweiStarIR,
  type ZiweiStructuredPatternIR,
} from '@sovana/kernel';
import type { SolverReportIR } from '@sovana/solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
  computePastThreeYears,
  detectTuHuyetAlert,
  getEffectiveMajorStars,
  STRONG_SAT_STARS,
} from './expertScoring.js';
import type {
  ExpertAspectCard,
  ExpertChapter,
  ExpertCitation,
  ExpertDaiHanItem,
  ExpertFocusPalaceProof,
  ExpertPalaceScore,
  ExpertQaPresets,
  ExpertQaTopicId,
  ExpertQaTopicMeta,
  ExpertReportViewModel,
  ExpertSuggestedQuestion,
} from './expertTypes.js';
import type { ValidatedBirthInput } from './validation.js';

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
    healthNote: 'dạ dày, tiêu hóa và căng thẳng thần kinh do ôm trách nhiệm kéo dài',
  },
  'Thiên Cơ': {
    archetypeShort: 'nhạy bén, khéo xoay xở và giàu tư duy phân tích',
    outerBright: 'thông minh, tiếp thu nhanh, giỏi phân tích tình huống và tìm giải pháp linh hoạt',
    outerDim: 'đầu óc luôn xoay chuyển nhiều ý tưởng cùng lúc nên dễ do dự hoặc phân tán nếu thiếu kỷ luật chốt việc',
    innerWorld: 'hay suy tư trước tương lai, giàu lòng trắc ẩn nhưng dễ mất ngủ vì nghĩ nhiều',
    careerFit: 'công nghệ, kỹ thuật, tư vấn, thiết kế hệ thống, nghiên cứu, truyền thông hoặc kinh doanh trí óc',
    careerMode: 'CHUYEN_MON',
    moneyHabit: 'kiếm tiền nhờ chất xám và sự linh hoạt; cần tách riêng quỹ tích lũy để tiền không trôi theo nhiều dự định nhỏ',
    loveStyle: 'hợp người bạn đời hiểu chuyện, nói chuyện ăn ý và biết cùng nhau chia sẻ kế hoạch tương lai',
    healthNote: 'hệ thần kinh, giấc ngủ, vai gáy và gan mật khi thức khuya suy nghĩ nhiều',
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
    healthNote: 'mắt, huyết áp, tim mạch và tình trạng suy nhược do làm việc cường độ cao',
  },
  'Vũ Khúc': {
    archetypeShort: 'thực tế, quyết đoán và kỷ luật cao với mục tiêu',
    outerBright: 'nói đi đôi với làm, bản lĩnh thực thi mạnh, tập trung thẳng vào hiệu quả và con số',
    outerDim: 'cương nghị, tự lập nhưng đôi lúc hơi cứng nhắc hoặc khép lòng nên dễ cảm thấy cô đơn khi gặp áp lực',
    innerWorld: 'trọng sự tự chủ tài chính, ít nói lời hoa mỹ nhưng sống có trách nhiệm',
    careerFit: 'tài chính, ngân hàng, kế toán, kỹ thuật sản xuất, thương mại, bất động sản hoặc kinh doanh thực chất',
    careerMode: 'TU_CHU',
    moneyHabit: 'có tư duy kiếm tiền thực tế và chăm chỉ; hợp tích sản đều đặn hơn là mạo hiểm theo cảm hứng',
    loveStyle: 'yêu bằng hành động thực tế hơn lời nói ngọt; cần chủ động thể hiện sự mềm mỏng để bạn đời không thấy khô khan',
    healthNote: 'hô hấp, phổi, xoang và chấn thương nhẹ do làm việc quá sức',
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
    healthNote: 'hệ tiêu hóa, đường tiết niệu, cân nặng và thói quen vận động chưa đều',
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
    healthNote: 'tim mạch, huyết áp, dị ứng da và căng thẳng do cạnh tranh kéo dài',
  },
  'Thiên Phủ': {
    archetypeShort: 'điềm đạm, chắc chắn và giỏi giữ nền tảng bền vững',
    outerBright: 'khoan thai, đáng tin cậy, quản trị nguồn lực khéo và biết giữ ổn định giữa biến động',
    outerDim: 'thận trọng đến mức đôi khi ngại bứt phá, dễ bỏ lỡ cơ hội mới nếu quá bám vùng an toàn',
    innerWorld: 'trọng sự an toàn gia đạo và tích lũy lâu dài, sống có chừng mực và trọng lễ nghĩa',
    careerFit: 'quản trị tài chính, vận hành doanh nghiệp, bất động sản, hậu cần, hành chính hoặc quản lý tài sản',
    careerMode: 'QUAN_LY',
    moneyHabit: 'khả năng giữ tiền và tích sản rất tốt; hợp chiến lược tích lũy đều vào tài sản bền vững thay vì lướt sóng',
    loveStyle: 'trọng gia đình, tìm kiếm bạn đời ổn định, chân thành và cùng chí hướng xây dựng tổ ấm',
    healthNote: 'dạ dày, tiêu hóa và cần duy trì vận động đều để tránh ì trệ thể chất',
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
    healthNote: 'giấc ngủ, nội tiết, mắt và khí huyết khi làm việc đêm nhiều',
  },
  'Tham Lang': {
    archetypeShort: 'đa tài, giao tiếp khéo và nhạy bén với xu hướng',
    outerBright: 'hoạt bát, học hỏi nhanh nhiều lĩnh vực, giỏi kết nối con người và có sức hút tự nhiên',
    outerDim: 'dễ ôm nhiều sở thích cùng lúc hoặc thiếu kiên nhẫn ở giai đoạn tích lũy thầm lặng',
    innerWorld: 'giàu khát vọng trải nghiệm, thích môi trường mới mẻ và giỏi nắm bắt tâm lý đối phương',
    careerFit: 'marketing, kinh doanh, truyền thông, giải trí, thương mại dịch vụ, đàm phán hoặc khởi nghiệp sáng tạo',
    careerMode: 'TU_CHU',
    moneyHabit: 'kiếm tiền nhanh từ cơ hội và quan hệ, nhưng dễ tiêu thoáng cho trải nghiệm; cần khóa một phần thu nhập vào tài sản cố định',
    loveStyle: 'đào hoa, dễ được chú ý; hạnh phúc bền lâu khi chọn lọc kỹ và giữ sự chung thủy trước cám dỗ xã giao',
    healthNote: 'gan, thận, giấc ngủ và cần tiết chế tiệc tùng hoặc sinh hoạt thất thường',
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
    healthNote: 'họng, hệ hô hấp, tiêu hóa và căng thẳng thần kinh do suy nghĩ kỹ',
  },
  'Thiên Tướng': {
    archetypeShort: 'chỉn chu, trọng chữ tín và giỏi hỗ trợ điều phối',
    outerBright: 'lịch thiệp, công tâm, ăn mặc gọn gàng, luôn giữ đúng hẹn và tạo cảm giác an tâm cho đối tác',
    outerDim: 'dễ cả nể hoặc chịu ảnh hưởng từ môi trường xung quanh nên cần chọn kỹ tập thể và người dẫn dắt',
    innerWorld: 'trọng công bằng, ghét sự mập mờ và sẵn lòng đứng ra dàn xếp khi có mâu thuẫn',
    careerFit: 'quản trị dự án, nhân sự, hành chính cao cấp, đối ngoại, pháp chế, dịch vụ chuyên nghiệp hoặc trợ lý điều hành',
    careerMode: 'QUAN_LY',
    moneyHabit: 'thu nhập ổn định nhờ uy tín nghề nghiệp; tránh đứng tên bảo lãnh hoặc ký giấy tờ hộ người khác',
    loveStyle: 'bạn đời thường có học thức, nho nhã và biết chăm lo hình ảnh gia đình; hợp nền nếp và tôn trọng lẫn nhau',
    healthNote: 'da liễu, đường tiết niệu, mặt và cần giữ nếp sinh hoạt sạch sẽ, điều độ',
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
    healthNote: 'dạ dày, tiêu hóa và khí huyết; càng giữ tâm bình an và vận động nhẹ càng khỏe bền',
  },
  'Thất Sát': {
    archetypeShort: 'quyết liệt, độc lập và sẵn sàng xông pha mở đường',
    outerBright: 'gan dạ, phản ứng nhanh trong hoàn cảnh khó, dám chịu trách nhiệm và làm việc có tốc độ cao',
    outerDim: 'dễ nóng vội, tự tạo áp lực lớn hoặc ít chịu nhượng bộ khi hợp tác, khiến giai đoạn đầu nhiều va vấp',
    innerWorld: 'ghét sự rườm rà, trọng thực lực và càng qua thử thách càng rèn được bản lĩnh sắc bén',
    careerFit: 'kỹ thuật chuyên sâu, quản lý dự án khó, khởi nghiệp, thương mại, sản xuất, logistics hoặc lĩnh vực cạnh tranh cao',
    careerMode: 'TU_CHU',
    moneyHabit: 'có khả năng tạo đột phá thu nhập khi dám làm; nhưng cần quy tắc cắt lỗ và quỹ dự phòng cứng',
    loveStyle: 'tình cảm mạnh mẽ, dứt khoát; nên chọn bạn đời bản lĩnh, hiểu tính độc lập và không ghen tuông vụn vặt',
    healthNote: 'hô hấp, cơ xương khớp, tai nạn va chạm nhỏ khi vội vàng và stress cấp tính',
  },
  'Phá Quân': {
    archetypeShort: 'tiên phong đổi mới, dám phá bỏ lối mòn cũ',
    outerBright: 'sáng tạo đột phá, thích cải tổ những thứ lỗi thời, năng lượng dồi dào khi được giao bài toán mới',
    outerDim: 'dễ chán việc lặp lại và hay đổi hướng sớm nếu chưa thấy kết quả ngay, khiến công sức bị dàn trải',
    innerWorld: 'khát khao tự do, không thích bị đóng khung và học nhanh nhất từ thực chiến',
    careerFit: 'công nghệ mới, sáng tạo sản phẩm, tái cấu trúc kinh doanh, kiến trúc/xây dựng, khởi nghiệp hoặc R&D',
    careerMode: 'TU_CHU',
    moneyHabit: 'dòng tiền lên xuống theo chu kỳ dự án (kiếm được nhưng cũng mạnh tay chi để đầu tư lại); sống còn là khóa lợi nhuận sang tài sản an toàn',
    loveStyle: 'thích sự mới mẻ và tôn trọng cá tính riêng; nên kết hôn khi cả hai đã đủ chín chắn để cùng nhau ổn định',
    healthNote: 'tiêu hóa, thận – tiết niệu và tình trạng kiệt sức do dồn lực quá mạnh theo đợt',
  },
};

export function isBrightStar(brightness: string | null): boolean {
  return brightness === 'Miếu' || brightness === 'Vượng' || brightness === 'Đắc';
}

export function formatStarsWithBrightness(stars: readonly ZiweiStarIR[]): string {
  if (stars.length === 0) return 'Vô Chính Diệu';
  return stars
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
    .join(', ');
}

export function getPalaceMajorProfile(palace: ZiweiPalaceIR): {
  primaryStar: ZiweiStarIR | null;
  secondaryStar: ZiweiStarIR | null;
  profile: StarPlainProfile;
  isBright: boolean;
  starPhraseVi: string;
} {
  const majors = getEffectiveMajorStars(palace);
  const primaryStar = majors[0] ?? null;
  const secondaryStar = majors[1] ?? null;
  const profile =
    (primaryStar && STAR_PLAIN_PROFILE[primaryStar.name]) || STAR_PLAIN_PROFILE['Thiên Phủ']!;
  const isBright = primaryStar ? isBrightStar(primaryStar.brightness) : false;
  const rawList = formatStarsWithBrightness(majors);
  const starPhraseVi = palace.voChinhDieu
    ? `Vô Chính Diệu (mượn ${rawList} từ đối cung)`
    : rawList;
  return { primaryStar, secondaryStar, profile, isBright, starPhraseVi };
}

export function buildFocusPalaceProof(
  palace: ZiweiPalaceIR,
  relationVi: string,
): ExpertFocusPalaceProof {
  const effectiveMajors = getEffectiveMajorStars(palace);
  const keyAux = palace.minorStars
    .filter((s) => s.category === 'auxiliary' || s.category === 'sha' || s.sihuaTransform !== null)
    .slice(0, 4);
  const keyStars = Array.from(
    new Set([...effectiveMajors.map((s) => s.name), ...keyAux.map((s) => s.name)]),
  ).slice(0, 5);
  const tuanTriet: string[] = [];
  if (palace.tuanTrung) tuanTriet.push('Tuần Trung');
  if (palace.trietLo) tuanTriet.push('Triệt Lộ');

  const sihuaTags = [...palace.majorStars, ...palace.minorStars]
    .filter((s) => s.sihuaTransform !== null)
    .map((s) => `${s.name} ${s.sihuaTransform}`);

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

export function cleanClassicalSource(raw: string): string {
  return raw
    .replace(/\s*·\s*zh_[^\s)]+/gi, '')
    .replace(/\s*\(\s*zh_[^)]*\)/gi, '')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function capCitationText(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 3).trimEnd()}...` : text;
}

export function collectClassicalCitations(params: {
  domains: readonly string[];
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  patterns: readonly ZiweiStructuredPatternIR[];
  palaceNames: readonly string[];
  fallbackAxioms: readonly ExpertCitation[];
  activeSilo?: 'nam-phai' | 'toan-thu';
  maxCount?: number;
}): ExpertCitation[] {
  const maxCount = params.maxCount ?? 2;
  const maxPatterns = maxCount >= 2 ? 1 : maxCount;
  const domainSet = new Set(params.domains);
  const palaceSet = new Set(params.palaceNames);
  const out: ExpertCitation[] = [];
  const seenQuotes = new Set<string>();

  let patternCount = 0;
  for (const pat of params.patterns) {
    if (out.length >= maxCount || patternCount >= maxPatterns) break;
    if (pat.palaces.some((p) => palaceSet.has(p))) {
      const desc = capCitationText(pat.descriptionVi, 92);
      const q = `${pat.nameVi}: ${desc}`;
      if (!seenQuotes.has(q)) {
        seenQuotes.add(q);
        patternCount += 1;
        out.push({
          kind: 'pattern',
          sourceVi: cleanClassicalSource(pat.classicalSource) || pat.classicalSource,
          quoteVi: q,
          ...(pat.hanziOriginal ? { hanziOriginal: pat.hanziOriginal } : {}),
        });
      }
    }
  }

  const excludedSilo =
    params.activeSilo === 'nam-phai'
      ? 'toan-thu'
      : params.activeSilo === 'toan-thu'
        ? 'nam-phai'
        : null;
  const isHealthOnly = params.domains.length === 1 && params.domains[0] === 'tat_ach';
  const siloRank = (node: SolverReportIR['nodes'][number]): number => {
    if (isHealthOnly && node.silo === 'bazi') return 0;
    if (params.activeSilo && node.silo === params.activeSilo) {
      if (params.activeSilo === 'toan-thu' && node.nodeId.startsWith('VM-TT-')) return 0;
      if (params.activeSilo === 'nam-phai' && node.nodeId.startsWith('VM-CT-')) return 0;
      return 1;
    }
    if (node.silo === 'cross') return 2;
    if (node.silo === 'bazi') return 3;
    return 4;
  };
  const eligibleNodes = params.solverReport.nodes
    .filter((node) => {
      if (excludedSilo && node.silo === excludedSilo) return false;
      const rule = params.kbRuleMap.get(node.nodeId);
      if (!rule) return false;
      const dom = String(node.domain || (rule as unknown as Record<string, unknown>).domain || '');
      return domainSet.has(dom);
    })
    .sort((a, b) => siloRank(a) - siloRank(b));

  for (const node of eligibleNodes) {
    if (out.length >= maxCount) break;
    const rule = params.kbRuleMap.get(node.nodeId);
    if (!rule) continue;
    const rawQuote = node.claimVi || rule.claimVi;
    const quoteVi = capCitationText(rawQuote, 96);
    if (!quoteVi || seenQuotes.has(quoteVi)) continue;
    seenQuotes.add(quoteVi);
    const rarityRaw = rule.rarityPct;
    const hanziRaw = rule.hanziOriginal;
    const cleanSource = cleanClassicalSource(rule.classicalSource || 'Tử Vi Đẩu Số Toàn Thư');
    out.push({
      kind: 'kb_rule',
      sourceVi: cleanSource || 'Tử Vi Đẩu Số Toàn Thư',
      quoteVi,
      ...(typeof hanziRaw === 'string' && hanziRaw.trim() ? { hanziOriginal: hanziRaw.trim() } : {}),
      ...(typeof rarityRaw === 'number' && Number.isFinite(rarityRaw) ? { rarityPct: rarityRaw } : {}),
    });
  }

  for (const ax of params.fallbackAxioms) {
    if (out.length >= maxCount) break;
    const quoteVi = capCitationText(ax.quoteVi, 96);
    if (!seenQuotes.has(quoteVi)) {
      seenQuotes.add(quoteVi);
      out.push({
        ...ax,
        sourceVi: cleanClassicalSource(ax.sourceVi) || ax.sourceVi,
        quoteVi,
      });
    }
  }

  return out;
}

function translateCucMenhPlain(menhCucRelationVi: string, cucNameVi: string, napAmVi: string): string {
  const lower = menhCucRelationVi.toLowerCase();
  if (lower.includes('cục sinh') || lower.includes('cục dưỡng')) {
    return `${cucNameVi} sinh Bản Mệnh (${napAmVi}) — hoàn cảnh bên ngoài và thời vận thường tạo lực nâng đỡ, dễ gặp quý nhân khi cần.`;
  }
  if (lower.includes('tỷ hòa') || lower.includes('bình hòa')) {
    return `${cucNameVi} và Bản Mệnh (${napAmVi}) hòa hợp — nhịp sống tương đối thuận, càng bền chí đi đúng đường càng vững.`;
  }
  if (lower.includes('mệnh sinh cục')) {
    return `Bản Mệnh (${napAmVi}) sinh ${cucNameVi} — bạn hay phải chủ động bỏ công sức chăm lo cho tập thể/hoàn cảnh trước rồi mới gặt thành quả về sau.`;
  }
  if (lower.includes('mệnh khắc cục')) {
    return `Bản Mệnh (${napAmVi}) khắc ${cucNameVi} — bạn có ý chí tự lập mạnh, có thể tự xoay chuyển hoàn cảnh bằng thực lực nhưng giai đoạn đầu hơi tốn sức.`;
  }
  return `Cục (${cucNameVi}) và Bản Mệnh (${napAmVi}) tạo áp lực rèn luyện — thành công đến bền vững nhất khi bạn kiên nhẫn tích lũy và tránh nóng vội.`;
}

function findPalaceByName(sheet: ZiweiChartIR, name: string): ZiweiPalaceIR {
  return sheet.palaces.find((p) => p.palaceName === name) ?? sheet.palaces[sheet.menhBranch]!;
}

function getAdjacentPalaces(sheet: ZiweiChartIR, branchIndex: number): [ZiweiPalaceIR, ZiweiPalaceIR] {
  return [sheet.palaces[(branchIndex + 11) % 12]!, sheet.palaces[(branchIndex + 1) % 12]!];
}

export function buildDaiHanRoadmap(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  birthYear: number,
  nominalAge: number,
): ExpertDaiHanItem[] {
  const scoreMap = new Map(scores.map((s) => [s.branchIndex, s]));
  const ordered = [...sheet.palaces]
    .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
    .slice(0, 8);

  return ordered.map((p, idx) => {
    const sc = scoreMap.get(p.branchIndex)!;
    const startYear = birthYear + p.daiHanStartAge - 1;
    const endYear = birthYear + p.daiHanEndAge - 1;
    const isCurrent = nominalAge >= p.daiHanStartAge && nominalAge <= p.daiHanEndAge;

    const tone: 'BUT_PHA' | 'TICH_LUY' | 'THU_THACH' =
      sc.score >= 73 ? 'BUT_PHA' : sc.score <= 55 ? 'THU_THACH' : 'TICH_LUY';
    const verdictVi =
      tone === 'BUT_PHA'
        ? 'Vận bứt phá & mở rộng'
        : tone === 'THU_THACH'
          ? 'Vận thử thách & rèn bản lĩnh'
          : 'Vận tích lũy & củng cố';

    const { starPhraseVi } = getPalaceMajorProfile(p);
    const ttNote = p.tuanTrung || p.trietLo ? ' Gặp Tuần/Triệt: đầu chậm, sau sáng.' : '';
    const summaryVi =
      tone === 'BUT_PHA'
        ? `Cung ${p.palaceName} (${p.branchVi}, ${starPhraseVi}): thuận đẩy mạnh sự nghiệp, mở rộng quy mô.${ttNote}`
        : tone === 'THU_THACH'
          ? `Cung ${p.palaceName} (${p.branchVi}, ${starPhraseVi}): nhiều thử thách đổi nhịp, nên phòng thủ chắc và rèn kỹ năng.${ttNote}`
          : `Cung ${p.palaceName} (${p.branchVi}, ${starPhraseVi}): nhịp tiến ổn định, hợp tích lũy chuyên môn và tài sản.${ttNote}`;

    return {
      index: idx + 1,
      startAge: p.daiHanStartAge,
      endAge: p.daiHanEndAge,
      startYear,
      endYear,
      palaceName: p.palaceName,
      branchVi: p.branchVi,
      branchIndex: p.branchIndex,
      score: sc.score,
      verdictVi,
      tone,
      isCurrent,
      summaryVi,
    };
  });
}

function buildQaPresets(
  sheet: ZiweiChartIR,
  nominalAge: number,
  targetYear: number,
  daiHanRoadmap: readonly ExpertDaiHanItem[],
): ExpertQaPresets {
  const quan = findPalaceByName(sheet, 'Quan Lộc');
  const tai = findPalaceByName(sheet, 'Tài Bạch');
  const phuThe = findPalaceByName(sheet, 'Phu Thê');
  const dien = findPalaceByName(sheet, 'Điền Trạch');
  const tat = findPalaceByName(sheet, 'Tật Ách');
  const tuTuc = findPalaceByName(sheet, 'Tử Tức');
  const lnPalace = sheet.luuNien
    ? sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!
    : sheet.palaces[sheet.menhBranch]!;

  const describeHint = (p: ZiweiPalaceIR) => {
    const { starPhraseVi } = getPalaceMajorProfile(p);
    const tt = [p.tuanTrung ? 'Tuần' : '', p.trietLo ? 'Triệt' : ''].filter(Boolean).join('/');
    return `cung ${p.palaceName} (${p.branchVi}): ${starPhraseVi}${tt ? `, gặp ${tt}` : ''}`;
  };

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Quan Lộc',
      focusBranchVi: quan.branchVi,
      hintVi: `Xét ${describeHint(quan)} cùng tam hợp Mệnh–Tài–Quan.`,
      defaultQuestionVi: `Tuổi ${nominalAge} hợp hướng sự nghiệp nào?`,
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Tài Bạch',
      focusBranchVi: tai.branchVi,
      hintVi: `Xét ${describeHint(tai)} và cách giữ tiền bền.`,
      defaultQuestionVi: 'Cách kiếm tiền và giữ tiền bền nhất của lá số này?',
    },
    {
      id: 'tinh-duyen',
      labelVi: 'Tình duyên',
      hanSeal: '夫',
      focusPalaceName: 'Phu Thê',
      focusBranchVi: phuThe.branchVi,
      hintVi: `Xét ${describeHint(phuThe)}, Mệnh và lưu niên 12 năm tới.`,
      defaultQuestionVi: 'Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?',
    },
    {
      id: 'nha-dat',
      labelVi: 'Nhà đất',
      hanSeal: '田',
      focusPalaceName: 'Điền Trạch',
      focusBranchVi: dien.branchVi,
      hintVi: `Xét ${describeHint(dien)} cùng Tài Bạch và đại vận.`,
      defaultQuestionVi: 'Giai đoạn nào thuận lợi để mua nhà đất?',
    },
    {
      id: 'suc-khoe',
      labelVi: 'Sức khỏe',
      hanSeal: '疾',
      focusPalaceName: 'Tật Ách',
      focusBranchVi: tat.branchVi,
      hintVi: `Xét ${describeHint(tat)} cùng Ngũ Hành Bát Tự.`,
      defaultQuestionVi: 'Cần giữ sức khỏe bộ phận nào và chỉnh thói quen gì?',
    },
    {
      id: 'con-cai',
      labelVi: 'Con cái',
      hanSeal: '子',
      focusPalaceName: 'Tử Tức',
      focusBranchVi: tuTuc.branchVi,
      hintVi: `Xét ${describeHint(tuTuc)} cùng trục Điền–Phu.`,
      defaultQuestionVi: 'Đường con cái và cách đồng hành gia đình cần lưu ý gì?',
    },
    {
      id: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}`,
      hanSeal: '年',
      focusPalaceName: lnPalace.palaceName,
      focusBranchVi: lnPalace.branchVi,
      hintVi: `Xét Lưu Niên ${targetYear} tại ${describeHint(lnPalace)} và 12 tháng.`,
      defaultQuestionVi: `Năm ${targetYear} (tuổi ${nominalAge}) có cơ hội và rủi ro nào nổi bật?`,
    },
  ];

  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const suggestedQuestions: ExpertSuggestedQuestion[] = [
    {
      topicId: 'tinh-duyen',
      labelVi: `Tuổi ${nominalAge} · Hôn nhân & năm thuận duyên`,
      questionVi: `Ở tuổi ${nominalAge} với cung Phu Thê (${phuThe.branchVi}), khoảng tuổi nào phù hợp lập gia đình và cần lưu ý gì về bạn đời?`,
    },
    {
      topicId: 'cong-danh',
      labelVi: 'Làm chuyên môn, quản lý hay tự làm chủ?',
      questionVi: `Cung Quan Lộc (${quan.branchVi}) trên lá số này hợp đi làm chuyên môn sâu, lên quản lý hay tách ra kinh doanh riêng?`,
    },
    {
      topicId: 'nam-hien-tai',
      labelVi: `Chiến lược năm ${targetYear}${activeDh ? ` (ĐH ${activeDh.startAge}–${activeDh.endAge})` : ''}`,
      questionVi: `Trong năm ${targetYear}, mảng nào sáng nhất để tôi tập trung và tháng nào cần đề phòng rủi ro?`,
    },
    {
      topicId: 'tien-bac',
      labelVi: 'Cách giữ tiền & tránh hao tài',
      questionVi: `Tài chính lá số này dễ thất thoát ở điểm nào và chiến lược tích sản nào hợp nhất?`,
    },
  ];

  return { topics, suggestedQuestions };
}

export interface BuildExpertReportParams {
  input: ValidatedBirthInput;
  temporal: NormalizedBirthTemporal;
  chart: ChartIR;
  activeSheetIr: ZiweiChartIR;
  menhCucRelationVi: string;
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
}

export function buildExpertReport(params: BuildExpertReportParams): ExpertReportViewModel {
  const { input, temporal, chart, activeSheetIr: sheet, menhCucRelationVi, solverReport, kbRuleMap } = params;
  const targetYear = input.targetYear;
  const birthYear = temporal.lunarActive.lunarYear || input.year;
  const nominalAge = sheet.luuNien?.nominalAge ?? Math.max(1, targetYear - birthYear + 1);

  const palaceScores = computeExpertPalaceScores(sheet);
  const scoreByBranch = new Map(palaceScores.map((s) => [s.branchIndex, s]));
  const tuHuyetAlert = detectTuHuyetAlert(sheet, palaceScores, birthYear);
  const pastYears = computePastThreeYears(temporal, input.gender, birthYear, targetYear, sheet.silo);
  const monthlyWave = computeMonthlyFortuneWave(sheet, temporal, palaceScores, targetYear);
  const patterns = detectStructuredPatterns(sheet);
  const dinhTap = detectDinhTapCuc(sheet, birthYear);
  const daiHanRoadmap = buildDaiHanRoadmap(sheet, palaceScores, birthYear, nominalAge);

  const menh = sheet.palaces[sheet.menhBranch]!;
  const oppMenh = sheet.palaces[(sheet.menhBranch + 6) % 12]!;
  const than = sheet.palaces[sheet.thanBranch]!;
  const phuc = findPalaceByName(sheet, 'Phúc Đức');
  const quan = findPalaceByName(sheet, 'Quan Lộc');
  const tai = findPalaceByName(sheet, 'Tài Bạch');
  const dien = findPalaceByName(sheet, 'Điền Trạch');
  const phuThe = findPalaceByName(sheet, 'Phu Thê');
  const tuTuc = findPalaceByName(sheet, 'Tử Tức');
  const tat = findPalaceByName(sheet, 'Tật Ách');
  const thienDi = findPalaceByName(sheet, 'Thiên Di');

  const menhInfo = getPalaceMajorProfile(menh);
  const thanInfo = getPalaceMajorProfile(than);
  const quanInfo = getPalaceMajorProfile(quan);
  const taiInfo = getPalaceMajorProfile(tai);
  const dienInfo = getPalaceMajorProfile(dien);
  const phuTheInfo = getPalaceMajorProfile(phuThe);
  const tuTucInfo = getPalaceMajorProfile(tuTuc);
  const tatInfo = getPalaceMajorProfile(tat);

  const menhScore = scoreByBranch.get(menh.branchIndex)!;
  const quanScore = scoreByBranch.get(quan.branchIndex)!;
  const taiScore = scoreByBranch.get(tai.branchIndex)!;
  const dienScore = scoreByBranch.get(dien.branchIndex)!;
  const phuTheScore = scoreByBranch.get(phuThe.branchIndex)!;
  const tatScore = scoreByBranch.get(tat.branchIndex)!;

  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const bestDh = [...daiHanRoadmap].filter((d) => d.startAge >= 20 && d.startAge <= 65).sort((a, b) => b.score - a.score)[0];

  const topGoodPattern = patterns.find((p) => p.effectiveLevel === 'THUONG_CACH' || p.effectiveLevel === 'CAT_CACH');
  const archetypeTitleVi = topGoodPattern
    ? `${topGoodPattern.nameVi} · Mẫu người ${menhInfo.profile.archetypeShort}`
    : `Mẫu người ${menhInfo.primaryStar?.name ?? 'Vô Chính Diệu'}: ${menhInfo.profile.archetypeShort}`;

  const cucMenhPlainVi = translateCucMenhPlain(menhCucRelationVi, sheet.cucNameVi, sheet.banMenhNapAmVi);

  const activeDaiHanSummaryVi = activeDh
    ? `Bạn đang ở đại hạn ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) tại cung ${activeDh.palaceName} (${activeDh.branchVi}) — ${activeDh.verdictVi.toLowerCase()} (${activeDh.score}/100).`
    : `Lá số đang trong giai đoạn tích lũy nền tảng đầu đời, trọng tâm là xây thói quen học hỏi và kỷ luật.`;

  const oneMinuteVerdictVi = `Cung Mệnh tại ${menh.branchVi} có ${menhInfo.starPhraseVi}, tạo nên người ${menhInfo.profile.archetypeShort}. Từ sau tuổi 30, trọng tâm cuộc đời chuyển mạnh về cung Thân cư ${than.palaceName} (${than.branchVi}). ${activeDaiHanSummaryVi}`;

  // 6 Aspects — Bắt Mạch Đời Người
  const menhCitations = collectClassicalCitations({
    domains: ['menh', 'phuc'],
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: ['Mệnh', 'Phúc Đức'],
    activeSilo: input.activeSilo,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận',
        quoteVi: `Luận Mệnh xem chính tinh đắc/hãm tại bản cung (${menh.branchVi}), kết hợp tam phương tứ chính và vị trí Cung Thân (${than.palaceName}) để định hậu vận.`,
      },
    ],
    maxCount: 1,
  });

  const taiCitations = collectClassicalCitations({
    domains: ['tai', 'dien'],
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: ['Tài Bạch', 'Điền Trạch'],
    activeSilo: input.activeSilo,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Tài Bạch',
        quoteVi: `Cung Tài Bạch (${tai.branchVi}) biểu thị phương thức tạo lập và giữ gìn tài lộc; gặp Lộc Tồn/Hóa Lộc thì tụ tài, gặp Song Hao/Không Kiếp thì cần kỷ luật tích sản.`,
      },
    ],
    maxCount: 1,
  });

  const bestPalace = [...palaceScores].sort((a, b) => b.score - a.score)[0]!;
  const menhSihuaNames = [...menh.majorStars, ...menh.minorStars]
    .filter((s) => s.sihuaTransform)
    .map((s) => `${s.name} ${s.sihuaTransform}`);

  const sixAspects: ExpertAspectCard[] = [
    {
      id: 'outer-self',
      titleVi: 'Tính cách bên ngoài',
      subtitleVi: `Cung Mệnh (${menh.branchVi}) · ${menhInfo.starPhraseVi}`,
      plainProseVi: `Người tiếp xúc với bạn thường cảm nhận rõ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}.${
        menh.voChinhDieu
          ? ` Vì Mệnh Vô Chính Diệu mượn lực từ đối cung ${oppMenh.palaceName}, bạn thích nghi khá nhanh với môi trường xung quanh nhưng cần giữ vững lập trường gốc.`
          : ''
      }${menh.tuanTrung || menh.trietLo ? ' Có Tuần/Triệt đóng tại Mệnh nên tuổi trẻ thường trầm tĩnh, chín chắn muộn hơn một nhịp nhưng càng về sau càng vững.' : ''}`,
      keyTakeawayVi: `Điểm nhận diện: ${menhInfo.profile.archetypeShort}.`,
      palacesUsed: ['Mệnh', ...(menh.voChinhDieu ? [oppMenh.palaceName] : [])],
      starsUsed: getEffectiveMajorStars(menh).map((s) => s.name),
      citations: menhCitations,
    },
    {
      id: 'inner-world',
      titleVi: 'Nội tâm & cách suy nghĩ',
      subtitleVi: `Phúc Đức (${phuc.branchVi}) & phụ tinh tại Mệnh`,
      plainProseVi: `Bên trong vẻ ngoài, bạn là người ${menhInfo.profile.innerWorld}. Cung Phúc Đức tại ${phuc.branchVi} (${getPalaceMajorProfile(phuc).starPhraseVi}) cho thấy đời sống tinh thần chịu ảnh hưởng mạnh từ ${
        menhScore.satStars.includes('Cô Thần') || menhScore.satStars.includes('Quả Tú')
          ? 'nhu cầu giữ không gian riêng tự do, đôi khi thấy khó có người hiểu trọn vẹn suy nghĩ của mình'
          : 'sự bình yên gia đạo và cảm giác được tôn trọng giá trị cá nhân'
      }.`,
      keyTakeawayVi: 'Cần giữ nhịp nghỉ ngơi tinh thần đều đặn để đầu óc luôn sáng suốt khi ra quyết định lớn.',
      palacesUsed: ['Mệnh', 'Phúc Đức'],
      starsUsed: [...menhScore.catStars.slice(0, 2), ...menhScore.satStars.slice(0, 2)],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Phúc Đức',
          quoteVi: `Phúc Đức (${phuc.branchVi}) chủ về đời sống tinh thần và nội lực ứng phó áp lực.`,
        },
      ],
    },
    {
      id: 'post-30-than',
      titleVi: 'Hậu vận sau tuổi 30 (Cung Thân)',
      subtitleVi: `Thân cư ${than.palaceName} (${than.branchVi})`,
      plainProseVi: `Cung Thân an tại ${than.palaceName} (${than.branchVi}) có ${thanInfo.starPhraseVi}. Điều này nghĩa là bước qua tuổi 30, trọng tâm hành động và thành tựu của bạn gắn chặt với mảng ${than.palaceName.toLowerCase()}. ${
        than.trietLo || menh.trietLo
          ? 'Đặc biệt, tác động cản nhịp ban đầu của Triệt Lộ giảm dần rõ rệt sau tuổi 30, giúp nội lực tích lũy trước đó bắt đầu phát huy.'
          : 'Nếu ngay từ sớm bạn đầu tư nền tảng cho mảng này thì trung vận sẽ mở ra rất vững.'
      }`,
      keyTakeawayVi: `Trục hậu vận nằm ở cung ${than.palaceName} (${than.branchVi}).`,
      palacesUsed: [than.palaceName],
      starsUsed: getEffectiveMajorStars(than).map((s) => s.name),
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi:
            sheet.silo === 'toan-thu'
              ? 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Thân'
              : 'Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang) · Luận Cung Thân',
          quoteVi: `Mệnh chủ tiên thiên (30 năm đầu), Thân chủ hậu thiên (từ sau tuổi 30): Thân cư ${than.palaceName} thì nửa đời sau mọi ưu tiên lớn đều quy về cung này.`,
        },
      ],
    },
    {
      id: 'core-strength',
      titleVi: 'Điểm mạnh nổi bật nhất',
      subtitleVi: `Sáng nhất: Cung ${bestPalace.palaceName} (${bestPalace.score}/100)`,
      plainProseVi: `Mảng sáng giá nhất trên lá số hiện là cung ${bestPalace.palaceName} (${bestPalace.branchVi}, ${bestPalace.score}/100 — ${bestPalace.tierVi})${
        bestPalace.catStars.length > 0 ? ` nhờ trợ lực từ ${bestPalace.catStars.slice(0, 3).join(', ')}` : ''
      }.${menhSihuaNames.length > 0 ? ` Tại Mệnh còn có ${menhSihuaNames.join(', ')} làm điểm tựa tự thân.` : ''} ${
        topGoodPattern ? `Cách cục "${topGoodPattern.nameVi}" xác nhận bạn có lợi thế rõ rệt khi đi đúng sở trường.` : 'Tập trung nguồn lực vào mảng này sẽ tạo đòn bẩy tốt nhất cho cả lá số.'
      }`,
      keyTakeawayVi: `Tận dụng ưu thế tại cung ${bestPalace.palaceName} làm bàn đạp chính.`,
      palacesUsed: [bestPalace.palaceName, 'Mệnh'],
      starsUsed: bestPalace.catStars.slice(0, 3),
      citations: menhCitations,
    },
    {
      id: 'blind-spot',
      titleVi: 'Điểm mù cần tránh',
      subtitleVi: `Cảnh báo: Cung ${tuHuyetAlert.palaceName} (${tuHuyetAlert.score}/100)`,
      plainProseVi: `${tuHuyetAlert.plainReasonVi} ${tuHuyetAlert.remedyVi}`,
      keyTakeawayVi: `Không chủ quan ở mảng ${tuHuyetAlert.palaceName.toLowerCase()} — phòng thủ sớm sẽ giảm hơn nửa rủi ro.`,
      palacesUsed: [tuHuyetAlert.palaceName],
      starsUsed: scoreByBranch.get(tuHuyetAlert.branchIndex)?.satStars.slice(0, 3) ?? [],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: tuHuyetAlert.sourceVi,
          quoteVi: capCitationText(tuHuyetAlert.plainReasonVi, 110),
        },
      ],
    },
    {
      id: 'money-habit',
      titleVi: 'Thói quen & dòng chảy tiền bạc',
      subtitleVi: `Tài Bạch (${tai.branchVi}) · ${taiScore.score}/100`,
      plainProseVi: `Với ${taiInfo.starPhraseVi} tại Tài Bạch, bạn có xu hướng ${taiInfo.profile.moneyHabit}.${
        taiScore.satStars.some((s) => s === 'Đại Hao' || s === 'Tiểu Hao' || s === 'Địa Không' || s === 'Địa Kiếp')
          ? ' Vì có sao hao tán (Song Hao hoặc Không Kiếp) góp mặt, tiền dễ vào nhanh rồi ra nhanh theo các khoản chi đột xuất — kỷ luật trích trước một phần sang tài sản bền vững là bắt buộc.'
          : taiScore.catStars.includes('Lộc Tồn')
            ? ' Có Lộc Tồn trấn thủ nên biết giữ tiền và tích lũy chặt chẽ, càng có tuổi càng dư dả.'
            : ' Dòng tiền đi lên ổn định nhất khi bạn tách rõ tài khoản chi tiêu và quỹ tích sản dài hạn.'
      }`,
      keyTakeawayVi: `Tài Bạch đạt ${taiScore.score}/100 (${taiScore.tierVi}).`,
      palacesUsed: ['Tài Bạch', 'Điền Trạch'],
      starsUsed: [...getEffectiveMajorStars(tai).map((s) => s.name), ...taiScore.catStars.slice(0, 2)],
      citations: taiCitations,
    },
  ];

  // =========================================================================
  // 6 CHAPTERS — 2-LAYER EXPERT HANDBOOK
  // =========================================================================
  const patternSummaryFor = (palaceNames: string[]) =>
    patterns
      .filter((p) => p.palaces.some((pn) => palaceNames.includes(pn)))
      .slice(0, 2)
      .map((p) => ({
        nameVi: p.nameVi,
        hanziOriginal: p.hanziOriginal,
        statusVi: p.isBroken ? 'Có chiết giảm / Phá cách' : p.effectiveLevel === 'THUONG_CACH' ? 'Thượng cách đắc thành' : 'Đắc cách',
        classicalSource: cleanClassicalSource(p.classicalSource) || p.classicalSource,
      }));

  // Chapter 1: Bản Mệnh & Hậu Vận
  const ch1: ExpertChapter = {
    id: 'ban-menh',
    number: 1,
    shortTitleVi: 'Bản Mệnh',
    titleVi: 'Chương 1 · Cốt Cách, Bản Mệnh & Hậu Vận',
    hanSeal: '命',
    palacesLabelVi: `Mệnh (${menh.branchVi}) · Thân (${than.palaceName}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Cốt lõi lá số này là người ${menhInfo.profile.archetypeShort}. ${cucMenhPlainVi}`,
      paragraphsVi: [
        `Cung Mệnh đặt tại ${menh.branchVi} có ${menhInfo.starPhraseVi}, đạt ${menhScore.score}/100 (${menhScore.tierVi}). Trong đời sống thường ngày, bạn bộc lộ rõ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}. Bên trong lại mang tâm thế ${menhInfo.profile.innerWorld}.`,
        `Xét trục Mệnh – Thiên Di (${thienDi.branchVi}), khi bước ra ngoài xã hội bạn ${getPalaceMajorProfile(thienDi).isBright ? 'dễ tạo được thiện cảm, có quý nhân hoặc cơ hội tốt khi đi xa/đổi môi trường' : 'cần chuẩn bị kỹ và giữ phong thái điềm đạm để tránh va chạm ban đầu'}. ${menhScore.catStars.length > 0 ? `Các cát tinh ${menhScore.catStars.slice(0, 4).join(', ')} tại Mệnh là vốn quý giúp bạn gỡ rối lúc khó khăn.` : ''}`,
        `Về chặng đường dài, Cung Thân đóng tại ${than.palaceName} (${than.branchVi}) định hình nửa đời sau từ tuổi 30 trở đi. Thay vì chạy theo tiêu chuẩn của số đông, bạn càng sớm xây dựng nền móng ở mảng ${than.palaceName.toLowerCase()} thì hậu vận càng nhẹ nhàng và chủ động.`,
      ],
      highlightsVi: [
        `Bản mệnh: ${sheet.banMenhNapAmVi} · ${sheet.cucNameVi}`,
        `Hậu vận quy về: Thân cư ${than.palaceName} (${than.branchVi})`,
        `Mệnh đạt ${menhScore.score}/100 (${menhScore.tierVi})`,
      ],
      doListVi: [
        `Phát huy thế mạnh tự nhiên: ${menhInfo.profile.archetypeShort}.`,
        `Đặt mục tiêu trung hạn xoay quanh cung Thân (${than.palaceName}) làm trục phát triển sau tuổi 30.`,
      ],
      dontListVi: [
        menhScore.satStars.length > 0
          ? `Không để năng lượng nóng vội hoặc áp lực từ ${menhScore.satStars.slice(0, 2).join(', ')} kéo mình vào quyết định thiếu kiểm chứng.`
          : 'Không phân tán sức lực vào quá nhiều mục tiêu ngắn hạn cùng lúc.',
        'Tránh so sánh nhịp tiến của mình với người khác, đặc biệt nếu Mệnh/Thân có Tuần hoặc Triệt.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(menh, 'Bản cung Mệnh'),
        buildFocusPalaceProof(than, 'Cung Thân (hậu vận)'),
        buildFocusPalaceProof(phuc, 'Cung Phúc Đức (nội tâm)'),
      ],
      matchedPatterns: patternSummaryFor(['Mệnh', 'Phúc Đức', 'Thiên Di']),
      classicalCitations: collectClassicalCitations({
        domains: ['menh', 'phuc', 'thien_di'],
        solverReport,
        kbRuleMap,
        patterns,
        palaceNames: ['Mệnh', 'Phúc Đức', 'Thiên Di'],
        activeSilo: input.activeSilo,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Mệnh Thân',
            quoteVi: 'Xem Mệnh phải hợp xem Cục, Thân và Tam Phương Tứ Chính; Mệnh vững thì chịu được sóng gió, Phúc dày thì gặp hung hóa cát.',
          },
        ],
      }),
    },
  };

  // Chapter 2: Công Danh & Sự Nghiệp
  const careerModeText =
    quanInfo.profile.careerMode === 'QUAN_LY'
      ? 'Lộ trình thuận nhất là đi từ chuyên môn vững rồi vươn lên vị trí quản lý, điều phối dự án hoặc dẫn dắt đội nhóm.'
      : quanInfo.profile.careerMode === 'TU_CHU'
        ? 'Bạn có tố chất tự chủ cao: sau khi đủ kinh nghiệm thực chiến (thường từ 27–32 tuổi trở lên) hoàn toàn có thể tự điều hành mảng riêng hoặc khởi nghiệp có kiểm soát.'
        : 'Thế mạnh lớn nhất nằm ở chiều sâu chuyên môn, tư vấn, nghiên cứu hoặc nghề dùng trí tuệ sắc bén — càng chuyên sâu càng có giá và ít bị thay thế.';

  const ch2: ExpertChapter = {
    id: 'su-nghiep',
    number: 2,
    shortTitleVi: 'Sự Nghiệp',
    titleVi: 'Chương 2 · Công Danh, Nghề Nghiệp & Lộ Trình Bứt Phá',
    hanSeal: '官',
    palacesLabelVi: `Quan Lộc (${quan.branchVi}) · Mệnh (${menh.branchVi}) · Thiên Di (${thienDi.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Cung Quan Lộc đạt ${quanScore.score}/100 (${quanScore.tierVi}). ${careerModeText}`,
      paragraphsVi: [
        `Cung Quan Lộc đóng tại ${quan.branchVi} có ${quanInfo.starPhraseVi}. Nhóm công việc hợp với cấu trúc sao này nhất là: ${quanInfo.profile.careerFit}. ${quan.tuanTrung || quan.trietLo ? 'Do có Tuần/Triệt án ngữ ở Quan Lộc, giai đoạn đầu đi làm dễ phải thử 1–2 môi trường hoặc học việc vất vả trước khi tìm được đúng bến đỗ bền vững.' : 'Lộ trình nghề nghiệp có đường nét khá rõ, chỉ cần bám sát một trục chuyên môn chính sẽ tích lũy vị thế đều đặn.'}`,
        `Khi chiếu cùng Mệnh (${menh.branchVi}) và Tài Bạch (${tai.branchVi}), bạn ${quanScore.catStars.length > 0 ? `được hỗ trợ tốt từ ${quanScore.catStars.slice(0, 3).join(', ')} nên dễ gặp người nâng đỡ hoặc được giao việc quan trọng khi chứng minh được năng lực` : 'đi lên bằng thực lực tự thân là chính, kết quả đo bằng sản phẩm cụ thể hơn là quan hệ bề nổi'}. ${quanScore.satStars.length > 0 ? `Lưu ý sự có mặt của ${quanScore.satStars.slice(0, 3).join(', ')} dễ tạo áp lực cạnh tranh, giấy tờ hoặc bất đồng quan điểm trong môi trường làm việc.` : ''}`,
        bestDh
          ? `Xét theo đại vận, giai đoạn thuận lực nhất để bứt tốc vị thế rơi vào đại hạn ${bestDh.startAge}–${bestDh.endAge} tuổi (${bestDh.startYear}–${bestDh.endYear}, cung ${bestDh.palaceName}, ${bestDh.score}/100). Hiện tại ở tuổi ${nominalAge}, ưu tiên số một là chuẩn bị đúng năng lực lõi đón sóng đại vận tốt.`
          : `Ở tuổi ${nominalAge}, nên ưu tiên tích lũy năng lực lõi đo đếm được thay vì nhảy việc theo cảm xúc ngắn hạn.`,
      ],
      highlightsVi: [
        `Nhóm ngành hợp: ${quanInfo.profile.careerFit}`,
        `Mô hình làm việc: ${quanInfo.profile.careerMode === 'QUAN_LY' ? 'Quản lý / Điều phối' : quanInfo.profile.careerMode === 'TU_CHU' ? 'Thực chiến / Tự chủ kinh doanh' : 'Chuyên gia / Chuyên môn sâu'}`,
        `Chỉ số Quan Lộc: ${quanScore.score}/100 (${quanScore.tierVi})`,
      ],
      doListVi: [
        'Chọn 1 mũi nhọn chuyên môn sâu để xây uy tín trong ít nhất 2–3 năm liên tục.',
        'Ghi chép rõ quy trình, KPI và cam kết công việc bằng văn bản để bảo vệ thành quả.',
      ],
      dontListVi: [
        'Không nhảy việc hay bỏ ngang chỉ vì một đợt áp lực tạm thời khi chưa có phương án dự phòng.',
        quanScore.satStars.length > 0
          ? 'Tránh tranh cãi gay gắt nơi công sở hoặc tham gia phe phái nội bộ.'
          : 'Không dàn trải quá nhiều dự án phụ làm loãng năng lượng chính.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(quan, 'Chủ quản Công Danh'),
        buildFocusPalaceProof(menh, 'Tam hợp Mệnh'),
        buildFocusPalaceProof(thienDi, 'Xung chiếu / Môi trường ngoài'),
      ],
      matchedPatterns: patternSummaryFor(['Quan Lộc', 'Mệnh']),
      classicalCitations: collectClassicalCitations({
        domains: ['quan', 'menh'],
        solverReport,
        kbRuleMap,
        patterns,
        palaceNames: ['Quan Lộc'],
        activeSilo: input.activeSilo,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Quan Lộc',
            quoteVi: `Cung Quan Lộc (${quan.branchVi}) chủ về hướng nghề và phương thức lập công danh; hợp xem cùng Mệnh và Tài Bạch (Tam Hợp Mệnh–Tài–Quan).`,
          },
        ],
      }),
    },
  };

  // Chapter 3: Tài Lộc & Điền Sản
  const ch3: ExpertChapter = {
    id: 'tai-san',
    number: 3,
    shortTitleVi: 'Tài Sản',
    titleVi: 'Chương 3 · Tài Lộc, Dòng Tiền & Nhà Đất (Điền Trạch)',
    hanSeal: '財',
    palacesLabelVi: `Tài Bạch (${tai.branchVi}) · Điền Trạch (${dien.branchVi}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Tài Bạch đạt ${taiScore.score}/100 (${taiScore.tierVi}) và Điền Trạch đạt ${dienScore.score}/100 (${dienScore.tierVi}) — chiến lược sống còn là ${taiScore.score >= 70 ? 'nhân rộng nguồn thu chính đi kèm tích sản dài hạn' : 'bịt lỗ hổng chi tiêu và giữ kỷ luật phòng thủ vốn'}.`,
      paragraphsVi: [
        `Cung Tài Bạch tại ${tai.branchVi} có ${taiInfo.starPhraseVi}. Bản chất kiếm tiền của bạn là ${taiInfo.profile.moneyHabit}. ${taiScore.catStars.length > 0 ? `Sự góp mặt của ${taiScore.catStars.slice(0, 3).join(', ')} mở ra nguồn thu đáng tin cậy từ công việc chính và uy tín cá nhân.` : 'Tiền bạc không đến từ vận may bất ngờ mà tỷ lệ thuận với công sức và tay nghề tích lũy.'}`,
        `Về nhà cửa và tài sản cố định, cung Điền Trạch tại ${dien.branchVi} có ${dienInfo.starPhraseVi} (${dienScore.score}/100). ${dien.tuanTrung || dien.trietLo ? 'Có Tuần/Triệt tại Điền Trạch nên chuyện ổn định nhà cửa thường đến vào giai đoạn sau hoặc qua một lần đổi chỗ ở rồi mới yên vị.' : dienScore.score >= 70 ? 'Nền tảng Điền Trạch khá sáng, có duyên tích lũy nhà đất hoặc tài sản bền vững về trung vận.' : 'Khi mua bán bất động sản cần kiểm tra pháp lý thật kỹ, tránh mua vội theo sóng thị trường.'}`,
        `Điểm cần cảnh giác nhất về tiền bạc: ${taiScore.satStars.length > 0 ? `sát/hao tinh ${taiScore.satStars.slice(0, 3).join(', ')} ở Tài Bạch cảnh báo rủi ro thất thoát do chi ngoài kế hoạch, cho vay khó đòi hoặc đầu tư thiếu biên an toàn` : 'tránh chủ quan dùng đòn bẩy vay nợ cao hoặc hùn hạp mập mờ với người quen'}. Khi có khoản dư, chuyển đều 30–40% sang tài sản ít biến động (gửi tiết kiệm kỳ hạn, vàng hoặc nhà đất pháp lý sạch) là cách giữ lộc hiệu quả nhất.`,
      ],
      highlightsVi: [
        `Tài Bạch: ${taiScore.score}/100 (${taiScore.tierVi}) · ${taiInfo.starPhraseVi}`,
        `Điền Trạch: ${dienScore.score}/100 (${dienScore.tierVi}) · ${dienInfo.starPhraseVi}`,
        `Nguyên tắc giữ lộc: tách riêng quỹ dự phòng 6 tháng & không vay đầu cơ`,
      ],
      doListVi: [
        'Tự động trích ít nhất 20–30% thu nhập ngay khi nhận lương/lợi nhuận vào kênh tích sản an toàn.',
        'Kiểm tra sổ đỏ, quy hoạch và dòng tiền trả góp an toàn (< 35% thu nhập) trước khi mua nhà đất.',
      ],
      dontListVi: [
        'Không đứng tên vay hộ, bảo lãnh tài chính hoặc hùn hạp không có hợp đồng rõ ràng.',
        'Không bỏ tiền vào kênh cam kết lãi suất bất thường hoặc lướt sóng ngắn hạn bằng tiền vay.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tai, 'Chủ quản Tài Lộc'),
        buildFocusPalaceProof(dien, 'Chủ quản Nhà Đất / Tích Sản'),
        buildFocusPalaceProof(phuc, 'Xung chiếu Tài Bạch'),
      ],
      matchedPatterns: patternSummaryFor(['Tài Bạch', 'Điền Trạch']),
      classicalCitations: collectClassicalCitations({
        domains: ['tai', 'dien'],
        solverReport,
        kbRuleMap,
        patterns,
        palaceNames: ['Tài Bạch', 'Điền Trạch'],
        activeSilo: input.activeSilo,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Tài Bạch & Điền Trạch',
            quoteVi: 'Tài Bạch là dòng chảy tiền vào ra, Điền Trạch là kho chứa giữ của; xem giàu bền phải xem cả hai cung cùng cung Phúc Đức.',
          },
        ],
      }),
    },
  };

  // Chapter 4: Tình Duyên, Hôn Nhân & Con Cái
  const hasLateMarriageSignal =
    phuThe.trietLo ||
    phuThe.tuanTrung ||
    phuTheScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú' || s === 'Kình Dương' || s === 'Đà La' || s === 'Địa Không' || s === 'Địa Kiếp') ||
    menhScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú');

  const [adjLeft, adjRight] = getAdjacentPalaces(sheet, phuThe.branchIndex);
  const adjSat = [...adjLeft.minorStars, ...adjRight.minorStars]
    .filter((s) => s.name === 'Kình Dương' || s.name === 'Đà La' || s.name === 'Hỏa Tinh' || s.name === 'Linh Tinh' || s.name === 'Địa Không' || s.name === 'Địa Kiếp')
    .map((s) => s.name);
  const uniqueAdjSat = Array.from(new Set(adjSat));

  const ch4: ExpertChapter = {
    id: 'tinh-duyen',
    number: 4,
    shortTitleVi: 'Tình Duyên',
    titleVi: 'Chương 4 · Tình Duyên, Hôn Nhân & Đường Con Cái',
    hanSeal: '夫',
    palacesLabelVi: `Phu Thê (${phuThe.branchVi}) · Tử Tức (${tuTuc.branchVi}) · Quan Lộc (${quan.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Cung Phu Thê đạt ${phuTheScore.score}/100 (${phuTheScore.tierVi}). ${
        hasLateMarriageSignal
          ? 'Lá số hợp kết hôn khi đã đủ chín chắn (thường từ khoảng 26–30 tuổi trở đi); cưới sớm dễ va chạm vì còn ham tự do hoặc chưa ổn định nền tảng.'
          : 'Nền tảng tình duyên tương đối sáng và hài hòa, thuận lợi xây dựng tổ ấm bền vững khi hai bên chia sẻ thẳng thắn.'
      }`,
      paragraphsVi: [
        `Cung Phu Thê tại ${phuThe.branchVi} có ${phuTheInfo.starPhraseVi}. Về mẫu người bạn đời, tổ hợp sao này mô tả ${phuTheInfo.profile.loveStyle}. ${
          phuTheScore.catStars.length > 0
            ? `Các cát tinh ${phuTheScore.catStars.slice(0, 4).join(', ')} hội tụ giúp duyên lành dễ đến, bạn đời có nét tử tế và biết nâng đỡ nhau lúc khó khăn.`
            : ''
        }`,
        `${
          phuThe.trietLo || phuThe.tuanTrung
            ? `Điểm quan trọng là cung Phu Thê có ${[phuThe.tuanTrung ? 'Tuần' : '', phuThe.trietLo ? 'Triệt' : ''].filter(Boolean).join('/')} án ngữ: chuyện vợ chồng thường đến chậm một nhịp, hoặc phải trải qua thử thách hiểu nhau kỹ rồi mới yên bề gia thất.`
            : 'Cung Phu Thê không bị Tuần/Triệt ngăn trở nên tiến trình tình cảm tương đối liền mạch.'
        }${
          uniqueAdjSat.length >= 2
            ? ` Ngoài ra, hai cung giáp bên cạnh (${adjLeft.branchVi}, ${adjRight.branchVi}) có ${uniqueAdjSat.slice(0, 3).join(', ')} kẹp lại, nhắc bạn không nên quyết định cưới quá vội trước khi hai bên gia đình tìm hiểu kỹ.`
            : ''
        }`,
        `Về đường con cái, cung Tử Tức tại ${tuTuc.branchVi} có ${tuTucInfo.starPhraseVi}. Con cái thường thừa hưởng nét ${tuTucInfo.profile.archetypeShort}. Cách nuôi dạy tốt nhất cho lá số này là làm bạn đồng hành, khích lệ tính tự lập thay vì áp đặt khuôn mẫu cứng nhắc.`,
      ],
      highlightsVi: [
        `Phu Thê (${phuThe.branchVi}): ${phuTheScore.score}/100 (${phuTheScore.tierVi})`,
        `Nhịp hôn nhân: ${hasLateMarriageSignal ? 'Nên đợi chín muồi (kết hôn muộn sẽ bền hơn sớm)' : 'Thuận theo độ ổn định sự nghiệp'}`,
        `Tử Tức (${tuTuc.branchVi}): ${tuTucInfo.starPhraseVi}`,
      ],
      doListVi: [
        'Tìm hiểu kỹ tính cách khi gặp áp lực và thói quen tài chính của đối phương trước khi kết hôn.',
        'Duy trì thói quen trò chuyện thẳng thắn, chia sẻ việc nhà và dành thời gian riêng cho gia đình.',
      ],
      dontListVi: [
        'Không vội vàng cam kết vì áp lực tuổi tác hay lời thúc giục từ bên ngoài.',
        'Tránh để sự im lặng kéo dài hoặc cái tôi cao làm rạn nứt những chuyện vốn giải quyết được.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(phuThe, 'Chủ quản Hôn Nhân'),
        buildFocusPalaceProof(quan, 'Xung chiếu Phu Thê'),
        buildFocusPalaceProof(tuTuc, 'Chủ quản Con Cái'),
      ],
      matchedPatterns: patternSummaryFor(['Phu Thê', 'Tử Tức']),
      classicalCitations: collectClassicalCitations({
        domains: ['phu_the', 'tu_tuc'],
        solverReport,
        kbRuleMap,
        patterns,
        palaceNames: ['Phu Thê', 'Tử Tức'],
        activeSilo: input.activeSilo,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Chư Tinh Vấn Đáp Luận (Cung Phu Thê & Tử Tức)',
            quoteVi: 'Phu Thê gặp Tuần/Triệt hay Cô Quả nên kết hôn muộn để giảm xung khắc; xem duyên phải xét cả cung Quan Lộc xung chiếu và giáp cung.',
          },
        ],
      }),
    },
  };

  // Chapter 5: Sức Khỏe & Cân Bằng Ngũ Hành (Tật Ách + Bát Tự)
  const bazi = chart.bazi;
  const dungThanVi = bazi.phuUcDungThan.dungThanElementVi || 'hành cân bằng';
  const hyThanVi = bazi.phuUcDungThan.hyThanElementVi || dungThanVi;
  const ch5: ExpertChapter = {
    id: 'suc-khoe',
    number: 5,
    shortTitleVi: 'Sức Khỏe',
    titleVi: 'Chương 5 · Sức Khỏe, Tạng Phủ & Cân Bằng Ngũ Hành',
    hanSeal: '疾',
    palacesLabelVi: `Tật Ách (${tat.branchVi}) · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi})`,
    layer1Practical: {
      bottomLineVi: `Cung Tật Ách đạt ${tatScore.score}/100 (${tatScore.tierVi}). Bộ phận cần ưu tiên chăm sóc nhất là ${tatInfo.profile.healthNote}; kết hợp Bát Tự Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) cần bổ trợ hành ${dungThanVi}.`,
      paragraphsVi: [
        `Cung Tật Ách tại ${tat.branchVi} có ${tatInfo.starPhraseVi}. Về mặt cơ địa, tổ hợp này thường nhạy cảm ở vùng ${tatInfo.profile.healthNote}. ${tatScore.satStars.length > 0 ? `Có thêm ${tatScore.satStars.slice(0, 3).join(', ')} nhắc bạn không được chủ quan khi cơ thể xuất hiện dấu hiệu mệt kéo dài hoặc mất ngủ.` : 'Không có quá nhiều sát tinh nặng tại bản cung nên nền sức khỏe tương đối tốt nếu sinh hoạt điều độ.'}`,
        `Đối chiếu sang Tứ Trụ Bát Tự: Nhật Chủ của bạn là ${bazi.dayMasterStemVi} thuộc hành ${bazi.dayMasterElementVi} (${bazi.strengthClass === 'THAN_VUONG' ? 'Thân Vượng — năng lượng dồi dào, cần vận động giải tỏa đều' : bazi.strengthClass === 'THAN_NHUOC' ? 'Thân Nhược — cần dưỡng sức, tránh thức khuya kiệt lực' : 'Cân Bằng — dễ giữ phong độ nếu ăn ngủ đúng giờ'}). ${bazi.dieuHau.summaryVi}`,
        `Dưỡng sinh thực tế không cần cầu kỳ: giữ giờ ngủ cố định trước 23h, khám tổng quát định kỳ 6 tháng/lần và duy trì vận động nhẹ 30 phút mỗi ngày sẽ hóa giải phần lớn tín hiệu bất lợi trên cung Tật Ách.`,
      ],
      highlightsVi: [
        `Tạng phủ cần giữ: ${tatInfo.profile.healthNote}`,
        `Bát Tự Nhật Chủ: ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) · Dụng Thần: ${dungThanVi}`,
        `Hỷ Thần bổ trợ: ${hyThanVi}`,
      ],
      doListVi: [
        'Khám sức khỏe định kỳ hằng năm, chú ý nhóm cơ quan tương ứng với cung Tật Ách.',
        'Giữ nếp ngủ đúng giờ, uống đủ nước và vận động nhẹ (đi bộ, bơi, giãn cơ) để giải tỏa căng thẳng.',
      ],
      dontListVi: [
        'Không thức khuya triền miên hay dùng cà phê/nước tăng lực để ép cơ thể chạy quá sức.',
        'Không tự ý dùng thuốc hoặc bỏ qua triệu chứng lặp lại nhiều tuần (luôn hỏi bác sĩ chuyên môn).',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tat, 'Chủ quản Sức Khỏe / Tật Ách'),
        buildFocusPalaceProof(menh, 'Nền tảng thể chất bản mệnh'),
      ],
      matchedPatterns: patternSummaryFor(['Tật Ách']),
      classicalCitations: collectClassicalCitations({
        domains: ['tat_ach'],
        solverReport,
        kbRuleMap,
        patterns,
        palaceNames: ['Tật Ách'],
        activeSilo: input.activeSilo,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Cùng Thông Bảo Giám · Nguyên tắc Điều Hầu Bát Tự',
            quoteVi: bazi.dieuHau.summaryVi || `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) lấy ${dungThanVi} làm Dụng Thần để điều hòa hàn – nhiệt, táo – thấp.`,
          },
        ],
      }),
    },
  };

  // Chapter 6: Bản Đồ 8 Đại Vận & Chiến Lược 10 Năm Tới
  const nextDh = activeDh ? daiHanRoadmap.find((d) => d.index === activeDh.index + 1) : daiHanRoadmap[1];
  const dinhTapCitations: ExpertCitation[] = dinhTap.allHits.slice(0, 2).map((h) => ({
    kind: 'dinh_tap',
    sourceVi: `Định Tập · ${h.classicalNote}`,
    quoteVi: capCitationText(`${h.nameVi} (tuổi ${h.startAge}–${h.endAge}, cung ${h.palaceName}): ${h.detailVi}`, 110),
    ...(h.hanziOriginal ? { hanziOriginal: h.hanziOriginal } : {}),
  }));

  const peakMonths = monthlyWave.filter((m) => m.tag === 'DINH_LOC').map((m) => `T${m.lunarMonth}`);
  const troughMonths = monthlyWave.filter((m) => m.tag === 'DAY_HAN').map((m) => `T${m.lunarMonth}`);

  const ch6: ExpertChapter = {
    id: 'van-han',
    number: 6,
    shortTitleVi: 'Đại Vận',
    titleVi: 'Chương 6 · Bản Đồ Đại Vận Trọn Đời & Chiến Lược Thời Vận',
    hanSeal: '運',
    palacesLabelVi: `Đại Hạn hiện tại · Lưu Niên ${targetYear} · 12 Tháng`,
    layer1Practical: {
      bottomLineVi: `${activeDaiHanSummaryVi}${nextDh ? ` Đại hạn kế tiếp (${nextDh.startAge}–${nextDh.endAge} tuổi, cung ${nextDh.palaceName}) là "${nextDh.verdictVi.toLowerCase()}" (${nextDh.score}/100).` : ''}`,
      paragraphsVi: [
        `Trong Tử Vi, Đại Hạn (10 năm một cung) quyết định xu thế lớn giống như thời tiết cả một mùa, còn Lưu Niên từng năm là mưa nắng từng ngày. ${activeDh ? `Hiện ở tuổi âm ${nominalAge}, bạn đang đi qua đại hạn ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) tại cung ${activeDh.palaceName} (${activeDh.branchVi}): ${activeDh.summaryVi}` : ''}`,
        `${bestDh ? `Nhìn toàn bộ bản đồ cuộc đời, một trong những đại hạn sáng lực nhất rơi vào tuổi ${bestDh.startAge}–${bestDh.endAge} (${bestDh.startYear}–${bestDh.endYear}) tại cung ${bestDh.palaceName} (${bestDh.score}/100). ` : ''}${nextDh ? `Chuẩn bị chuyển sang đại hạn ${nextDh.startAge}–${nextDh.endAge} tuổi (${nextDh.startYear}–${nextDh.endYear}) ở cung ${nextDh.palaceName}, bạn nên rèn sẵn chuyên môn và nền tài chính ngay trong 2–3 năm tới để vào vận mới không bị hụt nhịp.` : ''}`,
        `Riêng trong năm ${targetYear} (${sheet.luuNien?.yearCanChiVi ?? targetYear}), các tháng âm lịch sáng nhất để chốt việc quan trọng là ${peakMonths.join(', ')}; ngược lại các tháng cần giữ nhịp thận trọng, hạn chế mạo hiểm là ${troughMonths.join(', ')}.`,
      ],
      highlightsVi: [
        activeDh ? `Đại hạn hiện tại: ${activeDh.startAge}–${activeDh.endAge}t · Cung ${activeDh.palaceName} (${activeDh.score}/100)` : `Độ tuổi xem hạn: ${nominalAge} tuổi âm`,
        `Tháng Đỉnh Lộc năm ${targetYear}: ${peakMonths.join(', ')} ÂL`,
        `Tháng cần thủ năm ${targetYear}: ${troughMonths.join(', ')} ÂL`,
      ],
      doListVi: [
        `Đẩy mạnh các việc quan trọng (ứng tuyển, đàm phán, ra mắt kế hoạch) vào các tháng sáng (${peakMonths.join(', ')} ÂL).`,
        'Lập kế hoạch theo khung 3–5 năm gắn với nhịp Đại Hạn thay vì chạy theo biến động từng tuần.',
      ],
      dontListVi: [
        `Tránh quyết định tài chính hoặc thay đổi lớn bốc đồng vào các tháng đáy hạn (${troughMonths.join(', ')} ÂL).`,
        'Không xem vận hạn theo kiểu định mệnh thụ động — vận khó là lúc xây nội lực để bật mạnh ở vận tốt.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        ...(activeDh ? [buildFocusPalaceProof(sheet.palaces[activeDh.branchIndex]!, `Đại Hạn ${activeDh.startAge}–${activeDh.endAge}t`)] : []),
        ...(sheet.luuNien ? [buildFocusPalaceProof(sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!, `Lưu Niên ${targetYear}`)] : []),
      ],
      matchedPatterns: patternSummaryFor(activeDh ? [activeDh.palaceName, 'Mệnh'] : ['Mệnh']),
      classicalCitations:
        dinhTapCitations.length > 0
          ? dinhTapCitations
          : [
              {
                kind: 'classical_axiom',
                sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Luận Đại Hạn & Lưu Niên',
                quoteVi: 'Đại Hạn chủ 10 năm hưng suy, Lưu Niên chủ 1 năm ứng sự; vận thuận gặp năm cát thì thành công nhanh, vận khó gặp năm hung thì lấy thủ làm thắng.',
              },
            ],
    },
  };

  const chapters: ExpertChapter[] = [ch1, ch2, ch3, ch4, ch5, ch6];
  const qaPresets = buildQaPresets(sheet, nominalAge, targetYear, daiHanRoadmap);

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi,
      oneMinuteVerdictVi,
      cucMenhPlainVi,
      activeDaiHanSummaryVi,
      tuHuyetAlert,
    },
    sixAspects,
    pastYears,
    palaceScores,
    monthlyWave,
    chapters,
    daiHanRoadmap,
    qaPresets,
  };
}

export function buildInvariantExpertReport(params: {
  targetYear: number;
  birthYear: number;
  bazi: BaziChartIR;
}): ExpertReportViewModel {
  const { targetYear, birthYear, bazi } = params;
  const nominalAge = Math.max(1, targetYear - birthYear + 1);
  const dungThan = bazi.phuUcDungThan.dungThanElementVi || 'hành cân bằng';
  const hyThan = bazi.phuUcDungThan.hyThanElementVi || dungThan;

  const baziHighlightsVi = [
    `Nhật Chủ (trụ Ngày): ${bazi.dayMasterStemVi} thuộc hành ${bazi.dayMasterElementVi} — trạng thái ${bazi.strengthClass === 'THAN_VUONG' ? 'Thân Vượng' : bazi.strengthClass === 'THAN_NHUOC' ? 'Thân Nhược' : 'Cân Bằng'}.`,
    `Dụng Thần ưu tiên bổ trợ: hành ${dungThan} (Hỷ Thần: ${hyThan}).`,
    bazi.dieuHau.summaryVi || 'Cân bằng nếp sinh hoạt theo mùa giúp duy trì sức bền ổn định.',
    `Ba trụ Năm – Tháng – Ngày (${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi} · ${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi} · ${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi}) hoàn toàn bất biến, không phụ thuộc giờ sinh.`,
  ];

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Chưa xác định giờ sinh nên hệ thống chỉ luận theo Nhật Chủ & Dụng Thần Bát Tự (không đoán bừa 12 cung).',
      defaultQuestionVi: 'Với Nhật Chủ và Dụng Thần Bát Tự của tôi, môi trường làm việc nào phù hợp?',
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Hệ thống phân tích nguyên tắc tài chính dựa trên hành Dụng Thần – Hỷ Thần bất biến.',
      defaultQuestionVi: 'Chiến lược tích lũy tài chính nào hợp với ngũ hành Bát Tự của tôi?',
    },
    {
      id: 'tinh-duyen',
      labelVi: 'Tình duyên',
      hanSeal: '夫',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh (Khảo giờ sinh 2 phút) để xem chính xác cung Phu Thê và mốc năm cưới.',
      defaultQuestionVi: 'Làm sao để xem chính xác tình duyên khi tôi chưa rõ giờ sinh?',
    },
    {
      id: 'nha-dat',
      labelVi: 'Nhà đất',
      hanSeal: '田',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh để định cung Điền Trạch chính xác.',
      defaultQuestionVi: 'Ngũ hành Bát Tự của tôi hợp hướng và cách tích sản nào?',
    },
    {
      id: 'suc-khoe',
      labelVi: 'Sức khỏe',
      hanSeal: '疾',
      focusPalaceName: 'Bát Tự Điều Hầu',
      focusBranchVi: 'Bất biến ngày sinh',
      hintVi: 'Luận sức khỏe theo Điều Hầu & cân bằng Ngũ Hành Bát Tự (không cần giờ sinh vẫn xem được nền tảng).',
      defaultQuestionVi: 'Theo ngũ hành Bát Tự, tôi cần giữ sức khỏe và điều chỉnh thói quen gì?',
    },
    {
      id: 'con-cai',
      labelVi: 'Con cái',
      hanSeal: '子',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Cần khóa giờ sinh để định cung Tử Tức chính xác.',
      defaultQuestionVi: 'Tôi cần làm gì để mở luận giải chi tiết đường con cái?',
    },
    {
      id: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}`,
      hanSeal: '年',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Chưa khóa giờ sinh nên tạm ẩn Lưu Niên 12 cung để bảo đảm không sai lệch.',
      defaultQuestionVi: `Năm ${targetYear} tôi nên ưu tiên điều gì theo ngũ hành Dụng Thần?`,
    },
  ];

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'INVARIANT_ONLY',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi: `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) · Chế độ bảo toàn chưa khóa giờ sinh`,
      oneMinuteVerdictVi:
        'Vì bạn chưa xác nhận giờ sinh chính xác, hệ thống tạm ẩn 12 cung Tử Vi để tuyệt đối không đoán sai mệnh. Dưới đây là phần luận Bát Tự 3 trụ bất biến theo ngày – tháng – năm sinh; hãy thực hiện Khảo Giờ Sinh (khoảng 2 phút) để mở khóa đầy đủ 6 chương chuyên gia.',
      cucMenhPlainVi: `Dụng Thần Bát Tự ưu tiên hành ${dungThan}, Hỷ Thần là ${hyThan}.`,
      activeDaiHanSummaryVi: 'Đang chờ xác nhận giờ sinh để định khung vận hạn chính xác.',
      tuHuyetAlert: {
        palaceName: 'Chưa khóa giờ sinh',
        branchVi: '—',
        branchIndex: -1,
        score: 0,
        riskPercent: 0,
        headlineVi: 'Cần xác nhận giờ sinh để mở phân tích 12 cung',
        plainReasonVi: 'Sai lệch 1 khung giờ (2 tiếng) sẽ dịch chuyển toàn bộ 12 cung Tử Vi.',
        remedyVi: 'Vào mục Khảo Giờ Sinh (Định Bàn 96 câu) hoặc nhập giờ sinh từ giấy khai sinh để mở đủ 6 chương chuyên gia.',
        sourceVi: 'Nguyên tắc Định Bàn Tử Vi Đẩu Số',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [],
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics,
      suggestedQuestions: [
        {
          topicId: 'suc-khoe',
          labelVi: 'Cân bằng sức khỏe theo Ngũ Hành Bát Tự',
          questionVi: 'Theo Nhật Chủ và Điều Hầu Bát Tự, tôi cần giữ sức khỏe thế nào?',
        },
        {
          topicId: 'cong-danh',
          labelVi: 'Môi trường phù hợp với Dụng Thần',
          questionVi: 'Môi trường và phong cách làm việc nào hợp với Dụng Thần Bát Tự của tôi?',
        },
      ],
    },
    invariantFallback: {
      headlineVi: 'Đang ở chế độ Bất Biến (chưa rõ giờ sinh)',
      explanationVi:
        'Để giữ cam kết 0% suy đoán bừa, các phần phụ thuộc giờ sinh (12 cung Tử Vi, 6 chương chuyên gia, sóng 12 tháng) được tạm ẩn cho đến khi bạn khóa giờ sinh.',
      baziHighlightsVi,
      ctaLabelVi: 'Khảo giờ sinh ngay (2 phút) để mở đủ Luận Giải Chuyên Gia',
    },
  };
}
