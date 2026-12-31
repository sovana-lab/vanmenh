import { palaceContext } from '../../shared/palaceContext.js';
import { relationshipReading } from '../../shared/relationship.js';
import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
  type ZiweiMultiLayerSihuaIR,
  type ZiweiPalaceIR,
  type ZiweiStarIR,
  type ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import type { SolverReportIR } from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
  computePastThreeYears,
  detectTuHuyetAlert,
  getEffectiveMajorStars,
  isRuleConsistentWithBaziStrength,
  rankStructuralHierarchy,
  STRONG_SAT_STARS,
  type BaziStrengthAssessment,
  type StructuralHierarchySummary,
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
import { resolveEffectiveBaziDungThan } from '../../shared/engine/helpers/baziPolicyGuard.js';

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

function describeDualStarBlendVi(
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

function describeTaiDrainGuidanceVi(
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

export function cleanClassicalSource(raw: string): string {
  return raw
    .replace(/\s*·\s*zh_[^\s)]+/gi, '')
    .replace(/\s*\(\s*zh_[^)]*\)/gi, '')
    .replace(/(諸星問答論)\s*\([^)]+\)/g, '$1')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function capCitationText(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 3).trimEnd()}...` : text;
}

export interface TechnicalSynthesisNote {
  ruleId: string;
  labelVi: 'Tổng hợp kỹ thuật';
  sourceVi: string;
  noteVi: string;
  domain: string;
}

export interface VerifiedClassicalCitation extends ExpertCitation {
  ruleId?: string;
  classicalStatus: 'verified';
}

export function isVerifiedClassicalRule(
  rule: VanmenhRuleIR & { classicalQuoteVi?: string },
): boolean {
  if (rule.classicalStatus !== 'verified') return false;
  const hasHanzi = typeof rule.hanziOriginal === 'string' && rule.hanziOriginal.trim().length > 0;
  const hasClassicalQuoteVi =
    typeof rule.classicalQuoteVi === 'string' && rule.classicalQuoteVi.trim().length > 0;
  return hasHanzi || hasClassicalQuoteVi;
}

export function isEditorialSynthesisRule(rule: VanmenhRuleIR): boolean {
  return rule.classicalStatus === 'editorial_synthesis';
}

const ORGAN_DISEASE_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đường huyết|dạ dày|tiêu hóa|thận thủy|gan thận|gan mật|phổi|phòng bệnh sớm|ung thư|đột quỵ|tai biến|tiểu đường|viêm loét|xương khớp|hô hấp|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị/i;

const II11_CITATION_RE = /(?:II\.11|\b11\.[12](?:\.\d+)?\b)/i;

function isFilteredZiweiTatAchNode(
  node: {
    domain?: string | null | undefined;
    silo?: string | null | undefined;
    classicalSource?: string | null | undefined;
    claimVi?: string | null | undefined;
    hanziOriginal?: string | null | undefined;
    actionableAdviceVi?: string | null | undefined;
  },
  rule: VanmenhRuleIR,
): boolean {
  const dom = String(node.domain || rule.domain || '');
  const silo = String(node.silo || rule.silo || '');
  if (dom === 'tat_ach' && silo !== 'bazi') return true;
  const src = String(node.classicalSource || rule.classicalSource || '');
  const claim = String(node.claimVi || rule.claimVi || '');
  const hanzi = String(node.hanziOriginal || rule.hanziOriginal || '');
  const advice = String(node.actionableAdviceVi || rule.actionableAdviceVi || '');
  return (
    II11_CITATION_RE.test(src) ||
    II11_CITATION_RE.test(claim) ||
    II11_CITATION_RE.test(hanzi) ||
    ORGAN_DISEASE_CLAIM_RE.test(advice) ||
    ORGAN_DISEASE_CLAIM_RE.test(claim)
  );
}

export interface EffectiveBaziAssessment extends BaziStrengthAssessment {
  isTrueTongCach: boolean;
  wasDowngradedFromFalseTong: boolean;
  wasHyThanReconciled: boolean;
  downgradeCaveatVi: string | null;
}

export function resolveEffectiveBaziAssessment(bazi: BaziChartIR): EffectiveBaziAssessment {
  const rawEval = assessBaziStrengthConsistency(bazi);
  const effective = resolveEffectiveBaziDungThan({
    dayMasterStemVi: bazi.dayMasterStemVi,
    dayMasterElement: bazi.dayMasterElementVi,
    strengthClass: bazi.strengthClass,
    yearPillar: bazi.yearPillar,
    monthPillar: bazi.monthPillar,
    dayPillar: bazi.dayPillar,
    hourPillar: bazi.hourPillar,
    phuUcDungThan: bazi.phuUcDungThan,
    dungThanSynthesis: bazi.dungThanSynthesis,
    strengthBreakdown: bazi.strengthBreakdown as unknown as Record<string, unknown>,
  });
  return {
    ...rawEval,
    priorityMode: effective.priorityMode ?? rawEval.priorityMode,
    specialPattern: effective.specialPattern,
    specialPatternLabelVi: effective.specialPatternLabelVi,
    dungThanElementVi: effective.dungThanElementVi ?? rawEval.dungThanElementVi,
    hyThanElementVi: effective.hyThanElementVi ?? rawEval.hyThanElementVi,
    kyThanElementsVi: [...effective.kyThanElementsVi],
    benhDuocSummaryVi: effective.benhDuocSummaryVi || rawEval.benhDuocSummaryVi,
    isTrueTongCach: effective.isTrueTongCach,
    wasDowngradedFromFalseTong: effective.wasDowngradedFromFalseTong,
    wasHyThanReconciled: effective.wasHyThanReconciled,
    downgradeCaveatVi: effective.downgradeCaveatVi,
  };
}

function isRuleConsistentWithEffectiveBazi(
  rule: { id?: string; silo?: string; claimVi?: string; when?: unknown },
  baziEval: EffectiveBaziAssessment,
): boolean {
  if (!isRuleConsistentWithBaziStrength(rule, baziEval.effectiveStrengthClass)) {
    return false;
  }
  if (baziEval.isTrueTongCach && rule.silo === 'bazi') {
    const claim = rule.claimVi ?? '';
    const explicitlyAddressesTong = /Tòng/i.test(claim) || /TONG/i.test(rule.id ?? '');
    if (!explicitlyAddressesTong) {
      const whenJson = JSON.stringify(rule.when ?? '');
      if (
        whenJson.includes('THAN_NHUOC') ||
        /Thân\s+Nhược|phò\s+Nhật\s+Chủ|Ấn.*Tỷ\s+trợ\s+thân/i.test(claim)
      ) {
        return false;
      }
    }
  }
  return true;
}

export function buildBaziThreePillarBoundaryNoteVi(params: {
  yearPillarLabel: string;
  monthPillarLabel: string;
  dayPillarLabel: string;
  isSolarTermDayAmbiguity?: boolean;
  solarTermNameVi?: string;
}): string {
  const { yearPillarLabel, monthPillarLabel, dayPillarLabel, isSolarTermDayAmbiguity, solarTermNameVi } = params;
  const pillarsChain = `${yearPillarLabel} · ${monthPillarLabel} · ${dayPillarLabel}`;
  if (isSolarTermDayAmbiguity) {
    const termTag = solarTermNameVi ? `${solarTermNameVi} / Lập Xuân` : 'Tiết Khí / Lập Xuân';
    return `Ba trụ Năm – Tháng – Ngày (${pillarsChain}) đang tạm tính tại 12:00: ngày sinh chạm hoặc cách mốc giao tiết ${termTag} trong vòng 24 giờ nên Trụ Năm/Trụ Tháng phụ thuộc giờ sinh thực tế, còn Trụ Ngày chuyển từ 23:00 (Giờ Tý muộn).`;
  }
  return `Ba trụ Năm – Tháng – Ngày (${pillarsChain}) tạm tính tại 12:00 ổn định trong khung 00:00–22:59, riêng khung 23:00–23:59 (Giờ Tý muộn) sẽ chuyển Trụ Ngày sang ngày kế tiếp.`;
}

const PHI_TINH_FORBIDDEN_CROSS_RE =
  /Tuần|Triệt|Không\s+Vong|Miếu|Vượng|Đắc\b|Bình\b|Hãm|Thái\s+Tuế|Tràng\s+Sinh|Bác\s+Sỹ|Cô\s+Thần|Quả\s+Tú|Lộc\s+Tồn|Thiên\s+Mã|Kình\s+Dương|Đà\s+La|Hỏa\s+Tinh|Linh\s+Tinh|Địa\s+Không|Địa\s+Kiếp|Thiên\s+Khôi|Thiên\s+Việt|Hồng\s+Loan|Đào\s+Hoa|Thiên\s+Hình|star_brightness_in|tuanTrung|trietLo/i;

export function isPhiTinhForbiddenCross(
  node: {
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
    matchedFacts?: readonly string[] | undefined;
  },
  activeSilo: string | undefined,
  rule?: VanmenhRuleIR,
): boolean {
  if (activeSilo !== 'bac-phai-phi-tinh' || node.silo !== 'cross') return false;
  const factsStr = (node.matchedFacts ?? []).join(' ');
  const whenStr = rule?.when ? JSON.stringify(rule.when) : '';
  const combined = `${node.claimVi ?? ''} ${node.classicalSource ?? ''} ${factsStr} ${whenStr}`;
  return PHI_TINH_FORBIDDEN_CROSS_RE.test(combined);
}

function isZhongzhouTamHopRule(rule: VanmenhRuleIR & { subTradition?: string }): boolean {
  return rule.id.startsWith('VM-ZZ60-') || rule.subTradition === 'zhongzhou-tam-hop';
}

function isSiloAllowedForNode(
  node: {
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
    matchedFacts?: readonly string[] | undefined;
  },
  activeSilo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined,
  rule?: VanmenhRuleIR,
): boolean {
  if (!activeSilo) return true;
  return (
    node.silo === activeSilo ||
    node.silo === 'bazi' ||
    (node.silo === 'cross' && !isPhiTinhForbiddenCross(node, activeSilo, rule))
  );
}

export function collectTechnicalSynthesisNotes(params: {
  domains: readonly string[];
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  bazi?: BaziChartIR | undefined;
  maxCount?: number | undefined;
}): TechnicalSynthesisNote[] {
  const maxCount = params.maxCount ?? 4;
  const domainSet = new Set(params.domains);
  const baziEval = params.bazi ? resolveEffectiveBaziAssessment(params.bazi) : null;
  const out: TechnicalSynthesisNote[] = [];
  const seen = new Set<string>();

  const candidates = params.solverReport.nodes
    .filter((node) => {
      const rule = params.kbRuleMap.get(node.nodeId);
      if (!rule || !isEditorialSynthesisRule(rule)) return false;
      if (!isSiloAllowedForNode(node, params.activeSilo, rule)) return false;
      const dom = String(node.domain || rule.domain || '');
      if (!domainSet.has(dom)) return false;
      if (isFilteredZiweiTatAchNode(node, rule)) return false;
      if (baziEval && !isRuleConsistentWithEffectiveBazi(rule, baziEval)) {
        return false;
      }
      const rawNote = node.claimVi || rule.claimVi;
      if (ORGAN_DISEASE_CLAIM_RE.test(rawNote)) return false;
      return true;
    })
    .sort((a, b) => {
      const ra = params.kbRuleMap.get(a.nodeId);
      const rb = params.kbRuleMap.get(b.nodeId);
      const za = params.activeSilo === 'nam-phai' && ra && isZhongzhouTamHopRule(ra) ? 0 : 1;
      const zb = params.activeSilo === 'nam-phai' && rb && isZhongzhouTamHopRule(rb) ? 0 : 1;
      return za - zb;
    });

  for (const node of candidates) {
    if (out.length >= maxCount) break;
    const rule = params.kbRuleMap.get(node.nodeId)!;
    const dom = String(node.domain || rule.domain || '');
    const rawNote = node.claimVi || rule.claimVi;
    const noteVi = capCitationText(rawNote, 90);
    if (!noteVi || seen.has(noteVi)) continue;
    seen.add(noteVi);
    out.push({
      ruleId: rule.id,
      labelVi: 'Tổng hợp kỹ thuật',
      sourceVi: isZhongzhouTamHopRule(rule)
        ? 'Trung Châu Phái · Vương Đình Chi (60 Tinh Hệ — Tổng hợp kỹ thuật)'
        : 'Tổng hợp kỹ thuật Vận Mệnh (không phải trích dẫn cổ thư)',
      noteVi,
      domain: dom,
    });
  }

  return out;
}

export function collectClassicalCitations(params: {
  domains: readonly string[];
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  patterns: readonly ZiweiStructuredPatternIR[];
  palaceNames: readonly string[];
  fallbackAxioms: readonly ExpertCitation[];
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  bazi?: BaziChartIR | undefined;
  maxCount?: number | undefined;
}): ExpertCitation[] {
  const maxCount = params.maxCount ?? 2;
  const maxPatterns = maxCount >= 2 ? 1 : maxCount;
  const domainSet = new Set(params.domains);
  const palaceSet = new Set(params.palaceNames);
  const baziEval = params.bazi ? resolveEffectiveBaziAssessment(params.bazi) : null;
  const out: ExpertCitation[] = [];
  const seenQuotes = new Set<string>();

  const isHealthOnly = params.domains.length === 1 && params.domains[0] === 'tat_ach';

  let patternCount = 0;
  if (!isHealthOnly) {
    for (const pat of params.patterns) {
      if (out.length >= maxCount || patternCount >= maxPatterns) break;
      if (pat.palaces.some((p) => palaceSet.has(p))) {
        const desc = capCitationText(pat.descriptionVi, 34);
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
  }

  const siloRank = (node: SolverReportIR['nodes'][number]): number => {
    if (isHealthOnly && node.silo === 'bazi') return 0;
    if (params.activeSilo && node.silo === params.activeSilo) {
      if (params.activeSilo === 'toan-thu' && node.nodeId.startsWith('VM-TT-')) return 0;
      if (params.activeSilo === 'nam-phai' && node.nodeId.startsWith('VM-CT-')) return 0;
      if (params.activeSilo === 'nam-phai' && node.nodeId.startsWith('VM-ZZ60-')) return 1;
      return 2;
    }
    if (node.silo === 'cross') return 3;
    if (node.silo === 'bazi') return 4;
    return 5;
  };
  const eligibleNodes = params.solverReport.nodes
    .filter((node) => {
      const rule = params.kbRuleMap.get(node.nodeId);
      if (!rule) return false;
      if (!isSiloAllowedForNode(node, params.activeSilo, rule)) return false;
      // Strict citation separation: verified classical rules with hanziOriginal/classicalQuoteVi,
      // plus the 60 Trung Châu Tinh Hệ rules (VM-ZZ60-*) surfaced under nam-phai.
      const isZhongzhouUnderNamPhai =
        params.activeSilo === 'nam-phai' &&
        rule.silo === 'nam-phai' &&
        isZhongzhouTamHopRule(rule);
      if (!isVerifiedClassicalRule(rule) && !isZhongzhouUnderNamPhai) return false;
      if (baziEval && !isRuleConsistentWithEffectiveBazi(rule, baziEval)) {
        return false;
      }
      const dom = String(node.domain || (rule as unknown as Record<string, unknown>).domain || '');
      if (!domainSet.has(dom)) return false;
      if (isFilteredZiweiTatAchNode(node, rule)) return false;
      const rawQuote = node.claimVi || rule.claimVi || '';
      if (ORGAN_DISEASE_CLAIM_RE.test(rawQuote)) return false;
      return true;
    })
    .sort((a, b) => siloRank(a) - siloRank(b));

  for (const node of eligibleNodes) {
    if (out.length >= maxCount) break;
    const rule = params.kbRuleMap.get(node.nodeId);
    if (!rule) continue;
    const rawQuote = node.claimVi || rule.claimVi;
    const quoteVi = capCitationText(rawQuote, 64);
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
    const quoteVi = capCitationText(ax.quoteVi, 54);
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

export interface CombinatorialSynthesisBrief {
  hierarchy: StructuralHierarchySummary;
  baziAssessment: BaziStrengthAssessment;
  verifiedRuleCitations: Array<{
    ruleId: string;
    sourceVi: string;
    quoteVi: string;
    hanziOriginal: string;
    classicalStatus: 'verified';
  }>;
  technicalSynthesisNotes: TechnicalSynthesisNote[];
}

export function buildCombinatorialSynthesisBrief(params: {
  chart: ChartIR;
  activeSheet: ZiweiChartIR;
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
  domains: readonly string[];
  focusPalace?: ZiweiPalaceIR;
  multiSihua?: ZiweiMultiLayerSihuaIR | undefined;
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  maxCitations?: number | undefined;
}): CombinatorialSynthesisBrief {
  const scores = computeExpertPalaceScores(params.activeSheet, {
    multiSihua: params.multiSihua,
  });
  const patterns = detectStructuredPatterns(params.activeSheet);
  const hierarchy = rankStructuralHierarchy(
    params.activeSheet,
    scores,
    patterns,
    params.focusPalace,
    params.multiSihua,
  );
  const baziAssessment = resolveEffectiveBaziAssessment(params.chart.bazi);
  const domainSet = new Set(params.domains);

  const verifiedRuleCitations: CombinatorialSynthesisBrief['verifiedRuleCitations'] = [];
  const seenIds = new Set<string>();
  const maxCitations = params.maxCitations ?? 6;

  for (const node of params.solverReport.nodes) {
    if (verifiedRuleCitations.length >= maxCitations) break;
    const rule = params.kbRuleMap.get(node.nodeId);
    if (!rule || seenIds.has(rule.id)) continue;
    if (!isSiloAllowedForNode(node, params.activeSilo, rule)) continue;
    if (!isVerifiedClassicalRule(rule)) continue;
    if (!isRuleConsistentWithEffectiveBazi(rule, baziAssessment)) continue;
    const dom = String(node.domain || rule.domain || '');
    if (domainSet.size > 0 && !domainSet.has(dom)) continue;
    if (isFilteredZiweiTatAchNode(node, rule)) continue;
    const quoteVi = node.claimVi || rule.claimVi;
    if (ORGAN_DISEASE_CLAIM_RE.test(quoteVi)) continue;
    seenIds.add(rule.id);
    verifiedRuleCitations.push({
      ruleId: rule.id,
      sourceVi: cleanClassicalSource(rule.classicalSource || 'Tử Vi Đẩu Số Toàn Thư'),
      quoteVi,
      hanziOriginal: (rule.hanziOriginal ?? '').trim(),
      classicalStatus: 'verified',
    });
  }

  const technicalSynthesisNotes = collectTechnicalSynthesisNotes({
    domains: params.domains,
    solverReport: params.solverReport,
    kbRuleMap: params.kbRuleMap,
    activeSilo: params.activeSilo,
    bazi: params.chart.bazi,
    maxCount: 4,
  });

  return {
    hierarchy,
    baziAssessment,
    verifiedRuleCitations,
    technicalSynthesisNotes,
  };
}

const PALACE_PLAIN_LABEL: Record<string, string> = {
  Mệnh: 'bản thân và định hướng sống',
  'Phụ Mẫu': 'gia đình gốc và cấp trên',
  'Phúc Đức': 'đời sống tinh thần và gia đạo',
  'Điền Trạch': 'nhà cửa và tài sản tích lũy',
  'Quan Lộc': 'công việc và vị thế nghề nghiệp',
  'Nô Bộc': 'bạn bè, đồng nghiệp và đối tác',
  'Thiên Di': 'môi trường bên ngoài và cơ hội đi xa',
  'Tật Ách': 'sức khỏe và nhịp sinh hoạt',
  'Tài Bạch': 'dòng tiền và thu nhập',
  'Tử Tức': 'con cái và dự án tâm huyết',
  'Phu Thê': 'hôn nhân và người bạn đời',
  'Huynh Đệ': 'anh em và cộng sự thân cận',
};

export function formatPalaceLabelVi(palaceName: string): string {
  return PALACE_PLAIN_LABEL[palaceName] ?? palaceName.toLowerCase();
}

export interface CareerContextLens {
  key: string;
  labelVi: string;
  roleByMode: Record<'QUAN_LY' | 'CHUYEN_MON' | 'TU_CHU', string>;
  cashflowNoteVi: string;
  guardrailVi: string;
}

const CAREER_CONTEXT_LENS: Record<string, CareerContextLens> = {
  engineering_tech: {
    key: 'engineering_tech',
    labelVi: 'Kỹ thuật · Công nghệ',
    roleByMode: {
      QUAN_LY: 'trưởng nhóm kỹ thuật, kiến trúc hệ thống hoặc điều phối sản phẩm công nghệ',
      TU_CHU: 'xây sản phẩm số ngách, nhận thầu giải pháp kỹ thuật hoặc khởi nghiệp có đầu ra rõ',
      CHUYEN_MON: 'chuyên gia kỹ thuật sâu, kiến trúc hệ thống, dữ liệu hoặc R&D khó thay thế',
    },
    cashflowNoteVi: 'thu nhập bền hơn khi gắn với giá trị sản phẩm hoặc hệ thống làm ra thay vì chỉ tính theo giờ công, đồng thời luôn để sẵn khoảng 6 tháng sinh hoạt phí phòng khi đổi dự án',
    guardrailVi: 'tránh làm kỹ thuật thuần túy mà thiếu ghi nhận đóng góp hoặc nhận sửa lỗi ngoài phạm vi cam kết',
  },
  finance_business: {
    key: 'finance_business',
    labelVi: 'Tài chính · Kinh doanh',
    roleByMode: {
      QUAN_LY: 'điều hành kinh doanh, quản trị dòng vốn hoặc phát triển thị trường',
      TU_CHU: 'tự chủ thương mại, dịch vụ doanh nghiệp hoặc mô hình tinh gọn có dòng tiền dương sớm',
      CHUYEN_MON: 'phân tích tài chính, thẩm định rủi ro hoặc cố vấn chiến lược thương mại',
    },
    cashflowNoteVi: 'nên tách rạch ròi tiền xoay vòng làm ăn với tiền để dành gia đình, mỗi khi có lãi nên cất riêng khoảng 25–30% vào kênh an toàn',
    guardrailVi: 'tránh dùng nợ ngắn hạn mở rộng quá nhanh, đứng tên bảo lãnh hoặc hùn vốn miệng thiếu điều khoản rút lui',
  },
  medicine_research: {
    key: 'medicine_research',
    labelVi: 'Y dược · Nghiên cứu',
    roleByMode: {
      QUAN_LY: 'quản lý chuyên môn phòng khám, khoa phòng hoặc điều phối đề tài nghiên cứu',
      TU_CHU: 'phòng chuyên môn độc lập hoặc tư vấn chuyên sâu có kiểm chứng thực tế',
      CHUYEN_MON: 'chuyên gia lâm sàng, y dược chuyên khoa hoặc nghiên cứu sâu tích uy tín theo thâm niên',
    },
    cashflowNoteVi: 'thu nhập tăng đều theo tay nghề và uy tín lâu năm; không nên bỏ vốn vào kênh đầu cơ cần canh bảng liên tục gây phân tán tâm sức',
    guardrailVi: 'tránh dồn ca trực hoặc đề tài quá tải kéo dài và giữ chặt chuẩn mực hồ sơ chuyên môn',
  },
  law_governance: {
    key: 'law_governance',
    labelVi: 'Quản trị · Pháp chế',
    roleByMode: {
      QUAN_LY: 'quản trị vận hành, pháp chế doanh nghiệp hoặc kiểm soát tuân thủ – nhân sự',
      TU_CHU: 'văn phòng tư vấn pháp lý/quản trị độc lập hoặc cố vấn tái cấu trúc',
      CHUYEN_MON: 'luật sư tư vấn/tranh tụng, kiểm toán tuân thủ hoặc hoạch định quy chế',
    },
    cashflowNoteVi: 'nguồn thu vững nhất đến từ uy tín tư vấn lâu dài và giấy tờ chặt chẽ; tránh hợp tác mập mờ làm ảnh hưởng danh tiếng',
    guardrailVi: 'tránh đối đầu cảm tính nơi tổ chức; mọi phản biện đều neo bằng chứng từ và quy trình',
  },
  arts_education: {
    key: 'arts_education',
    labelVi: 'Giáo dục · Sáng tạo',
    roleByMode: {
      QUAN_LY: 'quản lý đào tạo, giám đốc sáng tạo hoặc điều phối học viện – xuất bản',
      TU_CHU: 'thương hiệu giảng dạy/sáng tạo cá nhân hoặc xưởng nội dung – thiết kế tinh gọn',
      CHUYEN_MON: 'giảng dạy chuyên sâu, sáng tạo nội dung hoặc thiết kế ứng dụng mang dấu ấn riêng',
    },
    cashflowNoteVi: 'thu nhập hay lên xuống theo mùa dự án; nên đóng gói kiến thức thành khóa học hoặc gói dịch vụ lặp lại và dự trù trước các khoản chi cố định hằng tháng',
    guardrailVi: 'tránh nhận việc theo nể nang thiếu thỏa thuận bản quyền hoặc định giá thấp công sức sáng tạo',
  },
};

export function getCareerContextLens(careerCategory: string): CareerContextLens {
  return (
    CAREER_CONTEXT_LENS[careerCategory] ?? {
      key: 'general',
      labelVi: 'công việc nói chung',
      roleByMode: {
        QUAN_LY: 'đi từ chuyên môn vững lên quản lý, điều phối dự án hoặc dẫn dắt đội ngũ',
        TU_CHU: 'tự chủ điều hành mảng riêng khi đã có đầu ra khách hàng và quỹ đệm ổn định',
        CHUYEN_MON: 'tập trung giải quyết các vấn đề chuyên môn hoặc hướng dẫn đồng nghiệp',
      },
      cashflowNoteVi: 'nên chia rõ tiền chi tiêu – làm ăn hằng ngày, khoản dự phòng 6 tháng sinh hoạt và phần để dành lâu dài',
      guardrailVi: 'chốt rõ phạm vi trách nhiệm và quyền lợi bằng văn bản trước khi nhận việc mới hoặc hợp tác',
    }
  );
}

function summarizePalaceBrief(palace: ZiweiPalaceIR): string {
  if (palace.voChinhDieu || palace.majorStars.length === 0) return 'Vô Chính Diệu';
  return palace.majorStars
    .slice(0, 2)
    .map((s) => `${s.name}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
    .join(', ');
}

function stripRestrictedMedicalCitations(text: string): string {
  return text
    .replace(/\s*\([^)]*(?:II\.11|\b11\.[12](?:\.\d+)?\b)[^)]*\)/gi, '')
    .replace(/\s*(?:Tân Biên\s*II[,\s]*)?(?:mục\s*)?(?:II\.11|\b11\.[12](?:\.\d+)?\b)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .trim();
}

function formatPalaceContextExplanation(
  silo: ZiweiChartIR['silo'],
  context: ReturnType<typeof palaceContext>,
): string {
  const raw =
    silo === 'nam-phai' || !context.references
      ? context.explanation
      : context.explanation === context.references
        ? ''
        : context.explanation.startsWith(`${context.references}. `)
          ? context.explanation.slice(context.references.length + 2)
          : context.explanation;
  return II11_CITATION_RE.test(raw) ? stripRestrictedMedicalCitations(raw) : raw;
}

export function describeCrossPalaceCausality(
  sheet: ZiweiChartIR,
  _scoreMap: Map<number, ExpertPalaceScore>,
  palace: ZiweiPalaceIR,
): string {
  const context = palaceContext(palace, sheet.palaces, {
    includeNamPhaiExceptions: sheet.silo === 'nam-phai',
  });
  const explanation = formatPalaceContextExplanation(sheet.silo, context);
  const opposite = sheet.palaces.find(p => p.branchIndex === (palace.branchIndex + 6) % 12);
  const anchor = opposite && !opposite.majorStars.length
    ? 'Cần lưu ý đối cung ' + opposite.palaceName + ' (' + opposite.branchVi + ') Vô Chính Diệu.'
    : '';
  const combined = [anchor, explanation].filter(Boolean).join(' ') || 'Cần xét riêng các sao tại cung, tam hợp và đối cung.';
  return palace.palaceName === 'Nô Bộc' ? capCitationText(combined, 200) : combined;
}

export function describeLaiNhanCungVi(multiSihua: ZiweiMultiLayerSihuaIR): string {
  const ln = multiSihua.laiNhanCung;
  const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
  return `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${
    isNoi ? 'Lục Nội (tự thân chủ động cầm lái)' : 'Lục Ngoại (nhân duyên xã hội, đối tác dẫn dắt)'
  }: ${ln.theDung.noiCungFlightCount} Hóa nhập Lục Nội, ${ln.theDung.ngoaiCungFlightCount} Hóa nhập Lục Ngoại${
    ln.isTuHoaOnLaiNhan ? ', có Tự Hóa trên trục Thể nên vận đời hay tự chuyển nhịp' : ''
  }.`;
}

export function describePhiTinhPalaceCausality(
  multiSihua: ZiweiMultiLayerSihuaIR,
  palace: ZiweiPalaceIR,
): string {
  const out = multiSihua.outboundPhiTinhByBranch[palace.branchIndex] ?? [];
  const inb = multiSihua.incomingPhiTinhByBranch[palace.branchIndex] ?? [];
  const tuHoa = multiSihua.tuHoaByBranch[palace.branchIndex];

  const locOut = out.find((f) => f.transform === 'Hóa Lộc');
  const kyOut = out.find((f) => f.transform === 'Hóa Kỵ');
  const clauses: string[] = [];

  if (locOut) {
    clauses.push(
      locOut.isSelfTransform
        ? `${palace.palaceName} (${palace.stemVi}) Tự Hóa Lộc Ly Tâm (${locOut.starName}) nên lộc tự phát nhưng dễ tán`
        : `${palace.palaceName} (${palace.stemVi}) phi ${locOut.starName} Hóa Lộc nhập ${locOut.targetPalaceName} (${locOut.targetBranchVi})`,
    );
  }
  if (kyOut) {
    if (kyOut.isSelfTransform) {
      clauses.push(`tự hóa Kỵ Ly Tâm (${kyOut.starName}) ngay tại cung`);
    } else {
      const clashNote = kyOut.isXungMenh
        ? ' xung thẳng Mệnh'
        : kyOut.isXungDoiCung
          ? ' xung ngược lại bản cung'
          : ` xung ${kyOut.oppositePalaceName}`;
      const khoNote = kyOut.isNhapKho
        ? kyOut.isKhoLeaking
          ? ' (nhập kho nhưng tự hóa gây rò rỉ)'
          : ' (nhập kho giữ lại)'
        : '';
      clauses.push(`phi ${kyOut.starName} Hóa Kỵ nhập ${kyOut.targetPalaceName}${clashNote}${khoNote}`);
    }
  }

  const inLoc = inb.find((e) => e.transform === 'Hóa Lộc' && e.relation === 'NHAP_CUNG');
  const inKy = inb.find((e) => e.transform === 'Hóa Kỵ' && (e.relation === 'XUNG_CHIEU' || e.relation === 'NHAP_CUNG'));
  const inboundNotes: string[] = [];
  if (inLoc) inboundNotes.push(`được ${inLoc.fromPalaceName} phi Hóa Lộc (${inLoc.starName}) tiếp lực`);
  if (inKy) {
    inboundNotes.push(
      `chịu ${inKy.fromPalaceName} phi Hóa Kỵ (${inKy.starName}) ${inKy.relation === 'XUNG_CHIEU' ? `xung từ ${inKy.landingPalaceName}` : 'nhập trực tiếp'}`,
    );
  }
  if (tuHoa && tuHoa.centripetalTransforms.length > 0) {
    const ct = tuHoa.centripetalTransforms[0]!;
    inboundNotes.push(`Tự Hóa Hướng Tâm kéo ${ct.transform} từ ${ct.sourcePalaceName} về`);
  }

  const head = clauses.length > 0 ? clauses.join(', ') : `Cung ${palace.palaceName} phi hóa bình ổn`;
  const tail = inboundNotes.length > 0 ? `; đồng thời ${inboundNotes.join(' và ')}` : '';
  return `${head}${tail}.`;
}

export function describePhiTinhLuuNguyetTriggers(
  multiSihua: ZiweiMultiLayerSihuaIR,
  focusBranches: readonly number[],
  targetYear: number,
): string {
  const focusSet = new Set(focusBranches);
  const locHits: string[] = [];
  const kyHits: string[] = [];

  for (const m of multiSihua.luuNguyetSihua) {
    const loc = m.transforms.find((t) => t.transform === 'Hóa Lộc');
    const ky = m.transforms.find((t) => t.transform === 'Hóa Kỵ');
    if (loc && focusSet.has(loc.branchIndex) && locHits.length < 2) {
      locHits.push(`T${m.lunarMonth} ÂL (${loc.starName} Hóa Lộc nhập ${loc.palaceName})`);
    }
    if (ky) {
      const opp = (ky.branchIndex + 6) % 12;
      if ((focusSet.has(ky.branchIndex) || focusSet.has(opp)) && kyHits.length < 2) {
        const hitMode = focusSet.has(ky.branchIndex) ? `nhập ${ky.palaceName}` : `xung từ ${ky.palaceName}`;
        kyHits.push(`T${m.lunarMonth} ÂL (${ky.starName} Hóa Kỵ ${hitMode})`);
      }
    }
  }

  const fallbackLoc = multiSihua.luuNguyetSihua[0]?.transforms.find((t) => t.transform === 'Hóa Lộc');
  const fallbackKy = multiSihua.luuNguyetSihua[0]?.transforms.find((t) => t.transform === 'Hóa Kỵ');
  const locStr =
    locHits.length > 0
      ? locHits.join(', ')
      : fallbackLoc
        ? `T1 ÂL (${fallbackLoc.starName} Hóa Lộc nhập ${fallbackLoc.palaceName})`
        : 'bình ổn';
  const kyStr =
    kyHits.length > 0
      ? kyHits.join(', ')
      : fallbackKy
        ? `T1 ÂL (${fallbackKy.starName} Hóa Kỵ tại ${fallbackKy.palaceName})`
        : 'ít xung kích';
  return `Nhịp Lưu Nguyệt năm ${targetYear}: tháng sáng Lộc rơi vào ${locStr}; tháng cần kềm nhịp Kỵ là ${kyStr}.`;
}

export function describeAnnualShiftPlain(palaceScore: ExpertPalaceScore, targetYear: number): string {
  const shift = palaceScore.annualDelta ?? 0;
  if (shift >= 2) {
    return `riêng năm ${targetYear} vận khí khởi sắc hơn nền gốc, thuận đà triển khai dự định`;
  }
  if (shift <= -2) {
    return `riêng năm ${targetYear} có thêm áp lực thử thách, nên ưu tiên làm chắc và giữ nhịp an toàn`;
  }
  return `năm ${targetYear} giữ nhịp tương đối ổn định`;
}

export function describeTimingAnchor(params: {
  palaceScore: ExpertPalaceScore;
  activeDh: ExpertDaiHanItem | undefined;
  nominalAge: number;
  targetYear: number;
  cucNumber: number;
  multiSihua: ZiweiMultiLayerSihuaIR;
}): string {
  const { palaceScore, activeDh, nominalAge, targetYear, cucNumber, multiSihua } = params;
  const annPhrase = describeAnnualShiftPlain(palaceScore, targetYear);
  const dhHints: string[] = [];
  for (const tr of multiSihua.daiHanSihua?.transforms ?? []) {
    const hitsPalace = tr.branchIndex === palaceScore.branchIndex || (tr.branchIndex + 6) % 12 === palaceScore.branchIndex;
    if (!hitsPalace) continue;
    if (tr.transform === 'Hóa Lộc') dhHints.push('dễ mở ra luồng cơ hội mới');
    else if (tr.transform === 'Hóa Quyền') dhHints.push('vai trò chủ động và trách nhiệm tăng lên');
    else if (tr.transform === 'Hóa Khoa') dhHints.push('có quý nhân và uy tín nâng đỡ');
    else if (tr.transform === 'Hóa Kỵ') dhHints.push('cần xử lý khéo áp lực tâm lý hoặc vướng mắc phát sinh');
  }
  const dhHintStr = dhHints.length > 0 ? ` (${dhHints.slice(0, 2).join(', ')})` : '';

  if (activeDh) {
    const phaseVi =
      activeDh.tone === 'BUT_PHA'
        ? 'giai đoạn mở rộng thuận lợi'
        : activeDh.tone === 'THU_THACH'
          ? 'giai đoạn cần đi chậm và chắc'
          : 'giai đoạn tích lũy và củng cố nền tảng';
    return `Chặng 10 năm ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) là ${phaseVi}${dhHintStr}; ${annPhrase}.`;
  }
  if (nominalAge > 70) {
    return `Ở tuổi âm ${nominalAge} (giai đoạn hậu vận dưỡng sinh)${dhHintStr}; ${annPhrase}.`;
  }
  return `Ở tuổi âm ${nominalAge} (đồng hạn đầu đời dưới ${cucNumber} tuổi)${dhHintStr}; ${annPhrase}.`;
}

function translateCucMenhPlain(menhCucRelationVi: string, cucNameVi: string, napAmVi: string): string {
  const lower = menhCucRelationVi.toLowerCase();
  if (lower.includes('cục sinh') || lower.includes('cục dưỡng')) {
    return `${cucNameVi} sinh Bản Mệnh (${napAmVi}) — hoàn cảnh bên ngoài thường nâng đỡ, dễ gặp quý nhân đúng lúc.`;
  }
  if (lower.includes('tỷ hòa') || lower.includes('bình hòa')) {
    return `${cucNameVi} và Bản Mệnh (${napAmVi}) hòa hợp — nhịp sống thuận đà, càng bền chí càng vững.`;
  }
  if (lower.includes('mệnh sinh cục')) {
    return `Bản Mệnh (${napAmVi}) sinh ${cucNameVi} — hay chủ động lo cho tập thể trước rồi mới gặt quả về sau.`;
  }
  if (lower.includes('mệnh khắc cục')) {
    return `Bản Mệnh (${napAmVi}) khắc ${cucNameVi} — tự lập mạnh, xoay chuyển hoàn cảnh bằng thực lực nhưng đầu đời hơi tốn sức.`;
  }
  return `Cục (${cucNameVi}) và Bản Mệnh (${napAmVi}) tạo áp lực rèn luyện — thành công bền nhất khi đi từng bước chắc.`;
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
    .slice(0, 10);

  return ordered.map((p, idx) => {
    const sc = scoreMap.get(p.branchIndex)!;
    const startYear = birthYear + p.daiHanStartAge - 1;
    const endYear = birthYear + p.daiHanEndAge - 1;
    const isCurrent = nominalAge >= p.daiHanStartAge && nominalAge <= p.daiHanEndAge;

    const tone: 'BUT_PHA' | 'TICH_LUY' | 'THU_THACH' =
      sc.score >= 73 ? 'BUT_PHA' : sc.score <= 55 ? 'THU_THACH' : 'TICH_LUY';
    const verdictVi =
      tone === 'BUT_PHA'
        ? 'Vận bứt phá'
        : tone === 'THU_THACH'
          ? 'Vận thử thách'
          : 'Vận tích lũy';

    const majors = getEffectiveMajorStars(p);
    const majShort = p.voChinhDieu
      ? `VCD (${majors.map((s) => s.name).join('–') || 'trống'})`
      : majors.map((s) => s.name).join('–') || 'Vô Chính Diệu';
    const ttNote = sheet.silo !== 'bac-phai-phi-tinh' && (p.tuanTrung || p.trietLo) ? ' (Tuần/Triệt)' : '';
    const keyCat = sc.catStars[0];
    const keySat = sc.satStars.find((s) => STRONG_SAT_STARS.has(s) || s === 'Hóa Kỵ');
    const detailCue = [
      keyCat ? `có ${keyCat}` : '',
      keySat ? `gặp ${keySat}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const cueSuffix = detailCue ? ` (${detailCue})` : '';
    const summaryVi =
      tone === 'BUT_PHA'
        ? `${majShort}${cueSuffix}: thuận mở rộng.${ttNote}`
        : tone === 'THU_THACH'
          ? `${majShort}${cueSuffix}: thủ chắc nền.${ttNote}`
          : `${majShort}${cueSuffix}: hợp tích lũy.${ttNote}`;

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
    const majors = getEffectiveMajorStars(p).map((s) => s.name).join('–');
    const tt =
      sheet.silo !== 'bac-phai-phi-tinh'
        ? [p.tuanTrung ? 'Tuần' : '', p.trietLo ? 'Triệt' : ''].filter(Boolean).join('/')
        : '';
    return `${p.palaceName} (${p.branchVi}): ${p.voChinhDieu ? `VCD (${majors || 'trống'})` : majors || 'VCD'}${tt ? `, ${tt}` : ''}`;
  };

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Quan Lộc',
      focusBranchVi: quan.branchVi,
      hintVi: describeHint(quan),
      defaultQuestionVi: `Tuổi ${nominalAge} hợp hướng sự nghiệp nào?`,
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Tài Bạch',
      focusBranchVi: tai.branchVi,
      hintVi: describeHint(tai),
      defaultQuestionVi: 'Cách tạo và giữ tiền bền nhất?',
    },
    {
      id: 'tinh-duyen',
      labelVi: 'Tình duyên',
      hanSeal: '夫',
      focusPalaceName: 'Phu Thê',
      focusBranchVi: phuThe.branchVi,
      hintVi: describeHint(phuThe),
      defaultQuestionVi: 'Tuổi nào hợp lập gia đình?',
    },
    {
      id: 'nha-dat',
      labelVi: 'Nhà đất',
      hanSeal: '田',
      focusPalaceName: 'Điền Trạch',
      focusBranchVi: dien.branchVi,
      hintVi: describeHint(dien),
      defaultQuestionVi: 'Khi nào thuận mua nhà đất?',
    },
    {
      id: 'suc-khoe',
      labelVi: 'Sức khỏe',
      hanSeal: '疾',
      focusPalaceName: 'Tật Ách',
      focusBranchVi: tat.branchVi,
      hintVi: describeHint(tat),
      defaultQuestionVi: 'Nhịp sinh hoạt nào nên giữ đều?',
    },
    {
      id: 'con-cai',
      labelVi: 'Con cái',
      hanSeal: '子',
      focusPalaceName: 'Tử Tức',
      focusBranchVi: tuTuc.branchVi,
      hintVi: describeHint(tuTuc),
      defaultQuestionVi: 'Đường con cái cần lưu ý gì?',
    },
    {
      id: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}`,
      hanSeal: '年',
      focusPalaceName: lnPalace.palaceName,
      focusBranchVi: lnPalace.branchVi,
      hintVi: describeHint(lnPalace),
      defaultQuestionVi: `Năm ${targetYear} có cơ hội và lưu ý gì?`,
    },
  ];

  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const suggestedQuestions: ExpertSuggestedQuestion[] = [
    {
      topicId: 'tinh-duyen',
      labelVi: `Tuổi ${nominalAge} · Hôn nhân`,
      questionVi: `Tuổi ${nominalAge}, Phu Thê (${phuThe.branchVi}) hợp kết hôn khi nào?`,
    },
    {
      topicId: 'cong-danh',
      labelVi: 'Hướng sự nghiệp',
      questionVi: `Quan Lộc (${quan.branchVi}) hợp chuyên môn, quản lý hay tự chủ?`,
    },
    {
      topicId: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}${activeDh ? ` (ĐH ${activeDh.startAge}–${activeDh.endAge})` : ''}`,
      questionVi: `Năm ${targetYear} tháng nào sáng và tháng nào cần thủ?`,
    },
    {
      topicId: 'tien-bac',
      labelVi: 'Giữ tiền bền',
      questionVi: 'Tiền bạc dễ hao ở đâu và cách giữ bền nhất?',
    },
  ];

  return { topics, suggestedQuestions };
}

export interface BuildExpertReportParams {
  patterns?: ReturnType<typeof detectStructuredPatterns>;
  dinhTap?: ReturnType<typeof detectDinhTapCuc>;
  input: ValidatedBirthInput;
  temporal: NormalizedBirthTemporal;
  chart: ChartIR;
  activeSheetIr: ZiweiChartIR;
  menhCucRelationVi: string;
  solverReport: SolverReportIR;
  kbRuleMap: Map<string, VanmenhRuleIR>;
}

const NEUTRAL_TAT_ACH_REMEDY_VI =
  'Chủ động điều tiết nhịp làm việc – nghỉ ngơi, giữ giờ ngủ ổn định và phân bổ lịch sinh hoạt điều độ theo thực tế đời sống.';
const NEUTRAL_TAT_ACH_HEADLINE_VI =
  'Cung Tật Ách cần ưu tiên giữ nhịp sinh hoạt điều độ và cân bằng nghỉ ngơi.';
const NEUTRAL_TAT_ACH_REASON_VI =
  'Trục cung Tật Ách có nhiều yếu tố cần lưu tâm về nhịp độ sinh hoạt; chỉ mang ý nghĩa tham chiếu văn hóa về cân bằng làm việc và nghỉ ngơi.';
const NEUTRAL_TAT_ACH_SOURCE_VI =
  'Tổng hợp kỹ thuật Vận Mệnh · Tham chiếu văn hóa nhịp sinh hoạt';

function sanitizeTuHuyetAlert(
  alert: ReturnType<typeof detectTuHuyetAlert>,
): ReturnType<typeof detectTuHuyetAlert> {
  const isTatAch = alert.palaceName === 'Tật Ách';
  const hasClinicalOrII11 = (text: string | undefined): boolean =>
    typeof text === 'string' &&
    (ORGAN_DISEASE_CLAIM_RE.test(text) || II11_CITATION_RE.test(text));

  if (
    !isTatAch &&
    !hasClinicalOrII11(alert.remedyVi) &&
    !hasClinicalOrII11(alert.headlineVi) &&
    !hasClinicalOrII11(alert.plainReasonVi) &&
    !hasClinicalOrII11(alert.sourceVi)
  ) {
    return alert;
  }

  return {
    ...alert,
    headlineVi: hasClinicalOrII11(alert.headlineVi)
      ? NEUTRAL_TAT_ACH_HEADLINE_VI
      : alert.headlineVi,
    plainReasonVi: hasClinicalOrII11(alert.plainReasonVi)
      ? NEUTRAL_TAT_ACH_REASON_VI
      : alert.plainReasonVi,
    remedyVi:
      isTatAch || hasClinicalOrII11(alert.remedyVi)
        ? NEUTRAL_TAT_ACH_REMEDY_VI
        : alert.remedyVi,
    sourceVi: hasClinicalOrII11(alert.sourceVi)
      ? NEUTRAL_TAT_ACH_SOURCE_VI
      : alert.sourceVi,
  };
}

export function buildExpertReport(params: BuildExpertReportParams): ExpertReportViewModel {
  const { input, temporal, chart, activeSheetIr: sheet, menhCucRelationVi, solverReport, kbRuleMap } = params;
  const targetYear = input.targetYear;
  const birthYear = temporal.lunarActive.lunarYear || input.year;
  const nominalAge = sheet.luuNien?.nominalAge ?? Math.max(1, targetYear - birthYear + 1);
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';

  const multiSihua = analyzeZiweiMultiLayerSihua(sheet, temporal, {
    targetYear,
    gengVariant: input.gengSihuaVariant ?? 'default',
  });
  const palaceScores = computeExpertPalaceScores(sheet, {
    multiSihua,
    targetYear,
    nominalAge,
  });
  const scoreByBranch = new Map(palaceScores.map((s) => [s.branchIndex, s]));
  const tuHuyetAlert = sanitizeTuHuyetAlert(detectTuHuyetAlert(sheet, palaceScores, birthYear));
  const pastYears = computePastThreeYears(temporal, input.gender, birthYear, targetYear, sheet.silo);
  const monthlyWave = computeMonthlyFortuneWave(sheet, temporal, palaceScores, targetYear);
  const patterns = params.patterns ?? detectStructuredPatterns(sheet);
  const dinhTap = params.dinhTap ?? detectDinhTapCuc(sheet, birthYear);
  const daiHanRoadmap = buildDaiHanRoadmap(sheet, palaceScores, birthYear, nominalAge);
  const careerLens = getCareerContextLens(input.careerCategory);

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

  const menhInfo = getPalaceMajorProfile(menh, isPhiTinh);
  const thanInfo = getPalaceMajorProfile(than, isPhiTinh);
  const quanInfo = getPalaceMajorProfile(quan, isPhiTinh);
  const taiInfo = getPalaceMajorProfile(tai, isPhiTinh);
  const dienInfo = getPalaceMajorProfile(dien, isPhiTinh);
  const phuTheInfo = getPalaceMajorProfile(phuThe, isPhiTinh);
  const tuTucInfo = getPalaceMajorProfile(tuTuc, isPhiTinh);
  const tatInfo = getPalaceMajorProfile(tat, isPhiTinh);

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
    ? `Bạn đang ở đại hạn ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) tại cung ${activeDh.palaceName} (${activeDh.branchVi}) — ${activeDh.verdictVi.toLowerCase()}.`
    : nominalAge > 70
      ? `Ở tuổi âm ${nominalAge} (giai đoạn hậu vận an nhàn), trọng tâm là dưỡng sinh, giữ tinh thần thư thái và vun đắp phúc đức gia đình.`
      : `Lá số đang trong giai đoạn đồng hạn đầu đời (dưới ${sheet.cucNumber} tuổi âm), trọng tâm là nuôi dưỡng thể chất và nền tảng học hỏi.`;

  const oneMinuteVerdictVi = `Cung Mệnh (${menh.branchVi}) có ${menhInfo.starPhraseVi}, khuynh hướng nền là người ${menhInfo.profile.archetypeShort}; trọng tâm trải nghiệm gắn với Thân cư ${than.palaceName} (${than.branchVi}).${
    isPhiTinh
      ? ` ${describeLaiNhanCungVi(multiSihua)}`
      : ` ${activeDaiHanSummaryVi}`
  }`;

  const sourcePrefix = isPhiTinh
    ? 'Bắc Phái Phi Tinh Tứ Hóa'
    : sheet.silo === 'toan-thu'
      ? 'Tử Vi Đẩu Số Toàn Thư'
      : 'Tử Vi Đẩu Số Tân Biên';

  // 6 Aspects — Bắt Mạch Đời Người (gọn, giàu nhân quả liên cung)
  const menhCitations = collectClassicalCitations({
    domains: ['menh', 'phuc'],
    solverReport,
    kbRuleMap,
    patterns,
    palaceNames: ['Mệnh', 'Phúc Đức'],
    activeSilo: input.activeSilo,
    bazi: chart.bazi,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: `${sourcePrefix} · Luận Mệnh Thân`,
        quoteVi: `Luận Mệnh xem chính tinh tại ${menh.branchVi}, đối chiếu tam phương tứ chính và cung Thân (${than.palaceName}) để định hậu vận.`,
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
    bazi: chart.bazi,
    fallbackAxioms: [
      {
        kind: 'classical_axiom',
        sourceVi: `${sourcePrefix} · Luận Cung Tài Bạch`,
        quoteVi: `Cung Tài Bạch (${tai.branchVi}) cho thấy cách tạo và giữ tài lộc; gặp Lộc thì tụ tài, gặp Hao/Kiếp hay Kỵ xung cần thói quen giữ tiền và để dành đều đặn.`,
      },
    ],
    maxCount: 1,
  });

  const bestPalace = [...palaceScores].sort((a, b) => b.score - a.score)[0]!;
  const menhSihuaNames = [...menh.majorStars, ...menh.minorStars]
    .filter((s) => s.sihuaTransform)
    .map((s) => `${s.name} ${s.sihuaTransform}`);
  const taiDrainStars = taiScore.satStars.filter((s) =>
    s === 'Đại Hao' || s === 'Tiểu Hao' || s === 'Địa Không' || s === 'Địa Kiếp' || s === 'Hóa Kỵ',
  );
  const phucInfo = getPalaceMajorProfile(phuc);

  const sixAspects: ExpertAspectCard[] = [
    {
      id: 'outer-self',
      titleVi: 'Tính cách bên ngoài',
      subtitleVi: `Mệnh (${menh.branchVi}) · ${menhInfo.starPhraseVi}`,
      plainProseVi: `Ấn tượng bên ngoài nổi rõ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}${describeDualStarBlendVi(menhInfo, 'personality')}.${
        menh.voChinhDieu
          ? ` Do Mệnh Vô Chính Diệu mượn lực đối cung ${oppMenh.palaceName} (${oppMenh.branchVi}), bạn thích nghi nhanh nhưng cần giữ chuẩn mực gốc.`
          : ''
      }${!isPhiTinh && (menh.tuanTrung || menh.trietLo) ? ' Có Tuần hoặc Triệt, cần đối chiếu thêm các sao hội hợp.' : ''}`,
      keyTakeawayVi: `Điểm nhận diện: ${menhInfo.profile.archetypeShort}.`,
      palacesUsed: ['Mệnh', ...(menh.voChinhDieu ? [oppMenh.palaceName] : [])],
      starsUsed: getEffectiveMajorStars(menh).map((s) => s.name),
      citations: menhCitations,
    },
    {
      id: 'inner-world',
      titleVi: 'Nội tâm & cách suy nghĩ',
      subtitleVi: `Phúc Đức (${phuc.branchVi}) & Mệnh`,
      plainProseVi: `Bên trong là tâm thế ${menhInfo.profile.innerWorld}. Đời sống tinh thần của bạn chịu tác động rõ từ ${
        !isPhiTinh && (menhScore.satStars.includes('Cô Thần') || menhScore.satStars.includes('Quả Tú'))
          ? 'nhu cầu giữ khoảng riêng tư và tự chủ suy nghĩ'
          : 'sự yên ổn gia đạo và cảm giác công việc đi đúng hướng'
      } — khi tinh thần nhẹ nhõm thì chuyện tiền bạc, quyết định lớn cũng sáng hơn.`,
      keyTakeawayVi: 'Giữ nhịp nghỉ ngơi tinh thần giúp các quyết định lớn luôn sáng.',
      palacesUsed: ['Mệnh', 'Phúc Đức'],
      starsUsed: [...menhScore.catStars.slice(0, 2), ...menhScore.satStars.slice(0, 2)],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: `${sourcePrefix} · Luận Cung Phúc Đức`,
          quoteVi: `Phúc Đức (${phuc.branchVi}) chủ tinh thần, xung chiếu Tài Bạch.`,
        },
      ],
    },
    {
      id: 'post-30-than',
      titleVi: 'Cách bạn hành động (Cung Thân)',
      subtitleVi: `Thân cư ${than.palaceName} (${than.branchVi})`,
      plainProseVi: `Cung Thân gợi ý bạn quan sát cách mình lựa chọn và hành động trong chuyện ${formatPalaceLabelVi(than.palaceName)}. Bạn có thấy điều này phản ánh những quyết định gần đây của mình không?`,
      keyTakeawayVi: `Thân cư ${than.palaceName} (${than.branchVi}).`,
      palacesUsed: [than.palaceName],
      starsUsed: getEffectiveMajorStars(than).map((s) => s.name),
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi:
            sheet.silo === 'bac-phai-phi-tinh'
              ? 'Bắc Phái Phi Tinh Tứ Hóa · Luận Cung Thân'
              : sheet.silo === 'toan-thu'
                ? 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Thân'
                : 'Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang) · phần II, tr. 32, 52–55',
          quoteVi: `Đối chiếu tính cách Mệnh và hành động tại ${than.palaceName}.`,
        },
      ],
    },
    {
      id: 'core-strength',
      titleVi: 'Điểm mạnh nổi bật nhất',
      subtitleVi: `Sáng nhất: ${bestPalace.palaceName} (${bestPalace.classicalProfile?.strengthVi ?? bestPalace.tierVi})`,
      plainProseVi: `Phương diện nổi trội nhất của bạn nằm ở ${formatPalaceLabelVi(bestPalace.palaceName)} (${bestPalace.tierVi.toLowerCase()}).${
        menhSihuaNames.length > 0 ? ' Bản thân có nội lực tự tạo điểm sáng rõ ràng nên càng chủ động càng dễ bật lên.' : ''
      } ${
        isPhiTinh
          ? describePhiTinhPalaceCausality(multiSihua, sheet.palaces[bestPalace.branchIndex]!)
          : topGoodPattern
            ? `Cấu trúc "${topGoodPattern.nameVi}" giúp thế mạnh ở ${formatPalaceLabelVi(bestPalace.palaceName)} phát huy bền bỉ khi gặp việc lớn.`
            : `Nên tận dụng thế mạnh ở ${formatPalaceLabelVi(bestPalace.palaceName)} làm điểm tựa cho các mục tiêu khác.`
      }`,
      keyTakeawayVi: `Điểm tựa sáng: cung ${bestPalace.palaceName} (${bestPalace.tierVi}).`,
      palacesUsed: [bestPalace.palaceName, 'Mệnh'],
      starsUsed: bestPalace.catStars.slice(0, 3),
      citations: menhCitations,
    },
    {
      id: 'blind-spot',
      titleVi: 'Điểm mù cần tránh',
      subtitleVi: `Lưu tâm: ${tuHuyetAlert.palaceName} (${scoreByBranch.get(tuHuyetAlert.branchIndex)?.classicalProfile?.pressureVi ?? 'Cần lưu tâm'})`,
      plainProseVi: `${tuHuyetAlert.plainReasonVi} ${tuHuyetAlert.remedyVi}`,
      keyTakeawayVi: `Giữ kỷ luật phòng ngừa ở ${formatPalaceLabelVi(tuHuyetAlert.palaceName)}.`,
      palacesUsed: [tuHuyetAlert.palaceName],
      starsUsed: scoreByBranch.get(tuHuyetAlert.branchIndex)?.satStars.slice(0, 3) ?? [],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: tuHuyetAlert.sourceVi,
          quoteVi: capCitationText(tuHuyetAlert.plainReasonVi, 66),
        },
      ],
    },
    {
      id: 'money-habit',
      titleVi: 'Thói quen & dòng chảy tiền bạc',
      subtitleVi: `Tài Bạch (${tai.branchVi}) · ${taiScore.classicalProfile?.strengthVi ?? taiScore.tierVi}`,
      plainProseVi: `Xu hướng tài chính chính: ${taiInfo.profile.moneyHabit}${describeDualStarBlendVi(taiInfo, 'money')}. ${
        isPhiTinh
          ? describePhiTinhPalaceCausality(multiSihua, tai)
          : taiDrainStars.length > 0
            ? describeTaiDrainGuidanceVi(tai, taiScore, taiDrainStars)
            : taiScore.catStars.includes('Lộc Tồn')
              ? 'Nền giữ tiền khá chắc, càng về sau tích lũy càng đều đặn.'
              : describeCrossPalaceCausality(sheet, scoreByBranch, tai)
      }`,
      keyTakeawayVi: `Tài Bạch (${taiScore.tierVi}) · ${describeAnnualShiftPlain(taiScore, targetYear)}.`,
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
      .slice(0, 1)
      .map((p) => ({
        nameVi: p.nameVi,
        hanziOriginal: p.hanziOriginal,
        statusVi: p.isBroken ? 'Chiết giảm / Phá cách' : p.effectiveLevel === 'THUONG_CACH' ? 'Thượng cách' : 'Đắc cách',
        classicalSource: capCitationText(cleanClassicalSource(p.classicalSource) || p.classicalSource, 32),
      }));

  const mig = chart.temporal.migration;
  const migrationClause =
    mig && mig.isSignificantMigration
      ? ` Việc lập nghiệp xa nơi sinh (~${Math.round(mig.distanceMeters / 1000)} km) cũng kích hoạt rõ nét hơn cung ${sheet.palaces[mig.palaceBranch]?.palaceName ?? 'Thiên Di'}.`
      : '';

  // Chapter 1: Bản Mệnh & Hậu Vận
  const menhTimingVi = describeTimingAnchor({
    palaceScore: menhScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch1: ExpertChapter = {
    id: 'ban-menh',
    number: 1,
    shortTitleVi: 'Bản Mệnh',
    titleVi: 'Chương 1 · Hiểu về bản thân',
    hanSeal: '命',
    palacesLabelVi: `Mệnh (${menh.branchVi}) · Thân (${than.palaceName}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Bạn có xu hướng ${menhInfo.profile.archetypeShort}.`,
      paragraphsVi: [
        `${isPhiTinh ? describeLaiNhanCungVi(multiSihua) + " " : ""}Khi giao tiếp, bạn có thể bộc lộ nét ${menhInfo.isBright ? menhInfo.profile.outerBright : menhInfo.profile.outerDim}${describeDualStarBlendVi(menhInfo, 'personality')}. ${isPhiTinh ? describePhiTinhPalaceCausality(multiSihua, menh) : describeCrossPalaceCausality(sheet, scoreByBranch, menh)}`,
        `Bên trong, bạn thường ${menhInfo.profile.innerWorld}. Khi chịu áp lực, bạn có thể hiện điều ấy ra ngoài không?`,
        `Mệnh mô tả nét tính cách. Thân gợi ý nơi bạn thể hiện chúng qua hành động. Hãy thử nhìn lại một quyết định liên quan đến ${formatPalaceLabelVi(than.palaceName)}. Khi đó bạn đã phát huy thế mạnh nào?`,
        `Một môi trường đáng thử là nơi bạn có thể ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`,
        `${menhTimingVi} ${migrationClause}`,
        'Ngay cả người sinh đôi cùng giờ vẫn khác trải nghiệm; hãy đối chiếu với hoàn cảnh thực tế.',
      ],
      highlightsVi: [
        `Bản mệnh: ${sheet.banMenhNapAmVi} · ${sheet.cucNameVi}`,
        `Thân cư ${than.palaceName} (${than.branchVi})`,
        isPhiTinh ? `Lai Nhân: ${multiSihua.laiNhanCung.primaryPalaceName}` : `Mệnh: ${menhScore.tierVi} (${menhScore.classicalProfile?.strengthVi ?? menhScore.tierVi})`,
      ],
      doListVi: [
        `Nhìn lại các quyết định liên quan đến ${formatPalaceLabelVi(than.palaceName)} (trục Thân cư ${than.palaceName}) và bối cảnh ${careerLens.labelVi}.`,
        isPhiTinh
          ? `Theo dõi trục Thể – Dụng từ Lai Nhân Cung (${multiSihua.laiNhanCung.primaryPalaceName}) khi chọn bước đi lớn.`
          : `Mượn lực từ tam hợp sáng nhất quanh Mệnh (${menhScore.catStars[0] ?? than.palaceName}) thay vì đi đơn độc.`,
      ],
      dontListVi: [
        menhScore.satStars.length > 0
          ? `Tránh phản ứng bốc đồng dưới sức ép từ ${menhScore.satStars.slice(0, 2).join(', ')}.`
          : 'Không ôm nhiều hướng phân tán cùng lúc làm mỏng nội lực.',
        'Không xem lá số như định mệnh cố định mà bỏ qua rèn luyện thực tế.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(menh, 'Bản cung', isPhiTinh),
        buildFocusPalaceProof(than, 'Cung Thân', isPhiTinh),
        buildFocusPalaceProof(phuc, 'Phúc Đức', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Mệnh', 'Phúc Đức', 'Thiên Di']),
      classicalCitations: (() => {
        const base = collectClassicalCitations({
          domains: ['menh', 'phuc', 'thien_di'],
          solverReport,
          kbRuleMap,
          patterns: [],
          palaceNames: ['Mệnh', 'Phúc Đức', 'Thiên Di'],
          activeSilo: input.activeSilo,
          bazi: chart.bazi,
          maxCount: 1,
          fallbackAxioms: [
            {
              kind: 'classical_axiom',
              sourceVi: `${sourcePrefix} · Luận Mệnh Thân`,
              quoteVi: 'Xem Mệnh hợp Cục, Thân và Tam Phương; Mệnh vững chịu sóng gió, Phúc dày hóa cát.',
            },
          ],
        });
        if (
          input.activeSilo === 'nam-phai' &&
          !base.some((c) => c.kind === 'kb_rule' || c.sourceVi.includes('Trung Châu'))
        ) {
          const zzCite = collectClassicalCitations({
            domains: ['menh'],
            solverReport: {
              ...solverReport,
              nodes: solverReport.nodes.filter((n) => n.nodeId.startsWith('VM-ZZ60-')),
            },
            kbRuleMap,
            patterns: [],
            palaceNames: ['Mệnh'],
            activeSilo: 'nam-phai',
            bazi: chart.bazi,
            maxCount: 1,
            fallbackAxioms: [],
          });
          if (zzCite.length > 0) {
            return [zzCite[0]!];
          }
        }
        return base;
      })(),
    },
  };

  // Chapter 2: Công Danh & Sự Nghiệp
  const roleFitByAge =
    nominalAge < 18
      ? 'Hãy thử một hoạt động ở trường hoặc một dự án nhỏ để tìm ra cách học và làm việc phù hợp.'
      : nominalAge > 55
      ? `Ở tuổi ${nominalAge}, vai trò hiệu quả nhất trong mảng ${careerLens.labelVi} là cố vấn, kiểm soát chất lượng, dẫn dắt lớp kế cận hoặc quản trị đối tác thay vì dồn sức vào việc sự vụ.`
      : nominalAge < 27
        ? `Ở tuổi ${nominalAge}, nên tập trung sâu vào vị trí ${careerLens.roleByMode[quanInfo.profile.careerMode]} để tích lũy thực chiến trước khi nhận vai trò tự chủ hoàn toàn.`
        : `${careerLens.key === 'general' ? 'Dựa trên cách làm việc của bạn' : 'Với ngành bạn chọn (' + careerLens.labelVi + ')'}, bạn có thể cân nhắc ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`;

  const quanTimingVi = describeTimingAnchor({
    palaceScore: quanScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch2: ExpertChapter = {
    id: 'su-nghiep',
    number: 2,
    shortTitleVi: 'Sự Nghiệp',
    titleVi: 'Chương 2 · Công Danh, Nghề Nghiệp & Lộ Trình Bứt Phá',
    hanSeal: '官',
    palacesLabelVi: `Quan Lộc (${quan.branchVi}) · Mệnh (${menh.branchVi}) · Thiên Di (${thienDi.branchVi})`,
    layer1Practical: {
      bottomLineVi: `${roleFitByAge}`,
      paragraphsVi: [
        `Trong công việc, bạn có thể thử nhóm việc: ${quanInfo.profile.careerFit}.${!isPhiTinh && (quan.tuanTrung || quan.trietLo) ? ' Cần xét thêm ảnh hưởng của Tuần hoặc Triệt trước khi nhận xét về độ ổn định.' : ''} ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, quan)
            : describeCrossPalaceCausality(sheet, scoreByBranch, quan)
        }`,
        `${careerLens.key === 'general' ? 'Trong công việc' : 'Trong ngành ' + careerLens.labelVi}, thế mạnh đáng thử là ${
          quanInfo.profile.careerMode === 'QUAN_LY'
            ? 'khả năng điều phối con người và giữ chuẩn hệ thống'
            : quanInfo.profile.careerMode === 'TU_CHU'
              ? 'tính tự chủ, quyết đoán khi trực tiếp chịu trách nhiệm đầu ra'
              : 'chiều sâu chuyên môn và tư duy giải bài toán khó'
        }. Nguyên tắc giữ uy tín dài hạn: ${careerLens.guardrailVi}.`,
        `${quanTimingVi}${
          bestDh ? ` Đại hạn sáng nhất để mở rộng rơi vào ${bestDh.startAge}–${bestDh.endAge} tuổi (${bestDh.startYear}–${bestDh.endYear}, cung ${bestDh.palaceName}).` : ''
        }`,
      ],
      highlightsVi: [
        `Lĩnh vực: ${careerLens.labelVi} · ${quanInfo.profile.careerMode === 'QUAN_LY' ? 'Quản lý / Điều phối' : quanInfo.profile.careerMode === 'TU_CHU' ? 'Thực chiến / Tự chủ' : 'Chuyên gia lõi'}`,
        `Quan Lộc: ${quanScore.tierVi} (${quanScore.classicalProfile?.strengthVi ?? quanScore.tierVi})`,
        `Nhịp ${targetYear}: ${describeAnnualShiftPlain(quanScore, targetYear)}`,
      ],
      doListVi: [
        nominalAge > 55
          ? `Ưu tiên vai trò cố vấn, kiểm soát chất lượng và chuyển giao kinh nghiệm trong mảng ${careerLens.labelVi}.`
          : `Chọn vai trò sát nhất với ${careerLens.roleByMode[quanInfo.profile.careerMode]}.`,
        'Chuẩn hóa đầu việc và thỏa thuận quyền lợi rõ ràng.',
      ],
      dontListVi: [
        `Trong ${careerLens.labelVi}: ${careerLens.guardrailVi}.`,
        quanScore.satStars.length > 0
          ? `Không quyết định chuyển chỗ vội khi bị ${quanScore.satStars.slice(0, 2).join(', ')} tạo áp lực ngắn hạn.`
          : 'Không phân tán sức vào các dự án phụ chưa chứng minh đầu ra.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(quan, 'Công Danh', isPhiTinh),
        buildFocusPalaceProof(menh, 'Tam hợp', isPhiTinh),
        buildFocusPalaceProof(tai, 'Tam hợp', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Quan Lộc', 'Mệnh']),
      classicalCitations: collectClassicalCitations({
        domains: ['quan', 'menh'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Quan Lộc'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Cung Quan Lộc`,
            quoteVi: `Quan Lộc (${quan.branchVi}) chủ công danh, hợp xét cùng Mệnh, Tài và Phu Thê.`,
          },
        ],
      }),
    },
  };

  // Chapter 3: Tài Lộc & Điền Sản
  const taiTimingVi = describeTimingAnchor({
    palaceScore: taiScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch3: ExpertChapter = {
    id: 'tai-san',
    number: 3,
    shortTitleVi: 'Tài Sản',
    titleVi: 'Chương 3 · Tài Lộc, Dòng Tiền & Nhà Đất (Điền Trạch)',
    hanSeal: '財',
    palacesLabelVi: `Tài Bạch (${tai.branchVi}) · Điền Trạch (${dien.branchVi}) · Phúc Đức (${phuc.branchVi})`,
    layer1Practical: {
      bottomLineVi: `Tài Bạch ở mức ${taiScore.tierVi} (${taiScore.classicalProfile?.strengthVi ?? taiScore.tierVi}) và Điền Trạch ở mức ${dienScore.tierVi} (${dienScore.classicalProfile?.strengthVi ?? dienScore.tierVi}) — ưu tiên ${taiScore.score >= 70 ? 'mở rộng nguồn thu chính và đều đặn cất phần dư sang tài sản giữ lâu dài' : 'giảm các khoản chi ngoài kế hoạch và luôn giữ sẵn tiền phòng thân'}.`,
      paragraphsVi: [
        `Thói quen tiền bạc nổi bật: ${taiInfo.profile.moneyHabit}${describeDualStarBlendVi(taiInfo, 'money')}. ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, tai)
            : describeCrossPalaceCausality(sheet, scoreByBranch, tai)
        }`,
        `Về nhà cửa và tài sản tích lũy lâu dài: ${
          !isPhiTinh && (dien.tuanTrung || dien.trietLo)
            ? 'cần phân biệt tài sản gia đình để lại với phần bạn có thể tự duy trì.'
            : dienScore.score >= 70
              ? 'nền tích sản sáng, thuận chuyển hóa dần thu nhập nghề nghiệp sang nhà đất hoặc tài sản bền vững.'
              : 'khi giao dịch nhà đất hay vay mua tài sản cần kiểm tra kỹ giấy tờ pháp lý và tính nhẹ tiền trả góp.'
        } Ở góc độ ${careerLens.labelVi}: ${careerLens.cashflowNoteVi}.`,
        `${taiTimingVi} ${
          taiDrainStars.length > 0
            ? describeTaiDrainGuidanceVi(tai, taiScore, taiDrainStars)
            : 'Nên giữ quỹ dự phòng 6 tháng sinh hoạt và trả góp dưới 1/3 thu nhập.'
        }`,
      ],
      highlightsVi: [
        `Tài Bạch: ${taiScore.tierVi} · ${describeAnnualShiftPlain(taiScore, targetYear)}`,
        `Điền Trạch: ${dienScore.tierVi} (${dienScore.classicalProfile?.strengthVi ?? dienScore.tierVi})`,
        `Cấu trúc tiền: ${careerLens.labelVi}`,
      ],
      doListVi: [
        'Tách riêng chi tiêu hằng ngày, vốn công việc và khoản dự phòng.',
        'Kiểm tra kỹ pháp lý và giữ trả góp dưới 1/3 thu nhập.',
      ],
      dontListVi: [
        taiDrainStars.length > 0
          ? `Tránh đầu cơ ngắn hạn hoặc cho vay lớn khi Tài Bạch vướng ${taiDrainStars.join(', ')}.`
          : 'Không đứng tên vay hộ, bảo lãnh hay hùn vốn thiếu hợp đồng.',
        'Không dồn hết tiền mặt vào một món tài sản khó bán gấp khi cần xoay xở.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tai, 'Tài Lộc', isPhiTinh),
        buildFocusPalaceProof(dien, 'Điền Trạch', isPhiTinh),
        buildFocusPalaceProof(phuc, 'Xung chiếu', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Tài Bạch', 'Điền Trạch']),
      classicalCitations: collectClassicalCitations({
        domains: ['tai', 'dien'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Tài Bạch', 'Điền Trạch'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Tài Bạch & Điền Trạch`,
            quoteVi: 'Tài Bạch là dòng tiền lưu thông, Điền Trạch là kho tích giữ; xem giàu bền phải xét cả hai cung cùng Phúc Đức.',
          },
        ],
      }),
    },
  };

  // Chapter 4: Tình Duyên, Hôn Nhân & Con Cái
  // Tân Biên-grounded relationship/couple/children notes apply only on Nam Phái silo.
  const isNamPhai = sheet.silo === 'nam-phai';
  const relationship = isNamPhai ? relationshipReading(phuThe) : undefined;
  const couple = isNamPhai ? palaceContext(phuThe, sheet.palaces) : undefined;
  const children = isNamPhai ? palaceContext(tuTuc, sheet.palaces) : undefined;
  const hasLateMarriageSignal =
    !isPhiTinh &&
    (!!relationship ||
      phuThe.trietLo ||
      phuThe.tuanTrung ||
      phuTheScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú' || s === 'Kình Dương' || s === 'Đà La' || s === 'Địa Không' || s === 'Địa Kiếp') ||
      menhScore.satStars.some((s) => s === 'Cô Thần' || s === 'Quả Tú'));

  const [adjLeft, adjRight] = getAdjacentPalaces(sheet, phuThe.branchIndex);
  const adjSat = [...adjLeft.minorStars, ...adjRight.minorStars]
    .filter((s) => s.name === 'Kình Dương' || s.name === 'Đà La' || s.name === 'Hỏa Tinh' || s.name === 'Linh Tinh' || s.name === 'Địa Không' || s.name === 'Địa Kiếp')
    .map((s) => s.name);
  const uniqueAdjSat = Array.from(new Set(adjSat));
  const phuTheTimingVi = describeTimingAnchor({
    palaceScore: phuTheScore,
    activeDh,
    nominalAge,
    targetYear,
    cucNumber: sheet.cucNumber,
    multiSihua,
  });

  const ch4: ExpertChapter = {
    id: 'tinh-duyen',
    number: 4,
    shortTitleVi: 'Tình Duyên',
    titleVi: 'Chương 4 · Tình Duyên, Hôn Nhân & Đường Con Cái',
    hanSeal: '夫',
    palacesLabelVi: `Phu Thê (${phuThe.branchVi}) · Tử Tức (${tuTuc.branchVi}) · Quan Lộc (${quan.branchVi})`,
    layer1Practical: {
      bottomLineVi: couple?.overview ?? relationship?.overview ?? (hasLateMarriageSignal
        ? 'Khi chưa đồng thuận về việc chung, hãy dành thời gian làm rõ mong đợi của mỗi người.'
        : 'Hãy xem hai người thống nhất ra sao về tiền bạc, thời gian và cách chia sẻ việc nhà.'),
      paragraphsVi: [
        relationship ? [relationship.source,couple?.explanation].filter(Boolean).join(' ') : `Trong chuyện tình cảm và hôn nhân: ${phuTheInfo.profile.loveStyle}. ${
          isPhiTinh
            ? describePhiTinhPalaceCausality(multiSihua, phuThe)
            : describeCrossPalaceCausality(sheet, scoreByBranch, phuThe)
        }`,
        `${
          relationship ? relationship.caution : couple?.caution ? couple.caution : !isPhiTinh && (phuThe.trietLo || phuThe.tuanTrung)
            ? 'Nhịp gắn bó tình cảm thường chín chậm hơn chút hoặc cần đi qua vài thử thách để hiểu sâu tính nết của nhau rồi mới bền.'
            : 'Tiến trình tình cảm tương đối liền mạch nếu hai người giữ được sự chia sẻ thẳng thắn.'
        }${
          !isPhiTinh && uniqueAdjSat.length >= 2
            ? ' Môi trường bên ngoài và áp lực công việc dễ lấn sang đời sống riêng, nhắc bạn tách rạch ròi việc chung khỏi không khí gia đình.'
            : ''
        } ${phuTheTimingVi}`,
        children?.overview ?? `Về đường con cái: nếu đang chăm sóc trẻ, bạn thường lắng nghe mong muốn của trẻ hay đặt ra mục tiêu trước?`,
      ],
      highlightsVi: [
        `Phu Thê (${phuThe.branchVi}): ${phuTheScore.tierVi} · ${describeAnnualShiftPlain(phuTheScore, targetYear)}`,
        `Nhịp gắn kết: ${hasLateMarriageSignal ? 'Hợp chín muồi & tôn trọng không gian riêng' : 'Hài hòa khi đồng thuận mục tiêu'}`,
        `Tử Tức (${tuTuc.branchVi}): ${tuTucInfo.starPhraseVi}`,
      ],
      doListVi: [
        'Thống nhất rõ chi tiêu, việc nhà và thời gian cho gia đình.',
        'Khuyến khích tính tự lập thay vì áp đặt kỳ vọng một chiều.',
      ],
      dontListVi: [
        nominalAge > 35
          ? 'Không để áp lực công việc hay hiểu lầm nhỏ kéo dài thành khoảng lặng.'
          : 'Không vội quyết định hôn nhân khi chưa đủ hiểu nhau hay chịu thúc giục.',
        'Tránh im lặng dồn nén hay nhắc chuyện cũ lúc đang căng thẳng.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(phuThe, 'Hôn Nhân', isPhiTinh),
        buildFocusPalaceProof(quan, 'Xung chiếu', isPhiTinh),
        buildFocusPalaceProof(tuTuc, 'Con Cái', isPhiTinh),
      ],
      matchedPatterns: patternSummaryFor(['Phu Thê', 'Tử Tức']),
      classicalCitations: collectClassicalCitations({
        domains: ['phu_the', 'tu_tuc'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: ['Phu Thê', 'Tử Tức'],
        activeSilo: input.activeSilo,
        bazi: chart.bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: `${sourcePrefix} · Luận Cung Phu Thê & Tử Tức`,
            quoteVi: isPhiTinh
              ? 'Xem duyên phận theo Bắc Phái xét trục Phu Thê và đường bay Tứ Hóa (Lộc/Quyền/Khoa/Kỵ) phối chiếu cùng Quan Lộc và Mệnh.'
              : 'Xem duyên phận phải hợp xét Phu Thê, Quan Lộc xung chiếu và giáp cung; Tuần/Triệt hay Cô Quả thường hợp kết hôn chín muồi.',
          },
        ],
      }),
    },
  };

  // Chapter 5: Sức Khỏe & Cân Bằng Ngũ Hành (Tật Ách + Bát Tự)
  const bazi = chart.bazi;
  const baziEval = resolveEffectiveBaziAssessment(bazi);
  const dungThanVi = baziEval.dungThanElementVi;
  const hyThanVi = baziEval.hyThanElementVi;
  const baziStrengthClause = baziEval.strengthLabelVi;
  const borderlineSuffix = baziEval.isBorderline ? ` (${baziEval.borderlineNoteVi})` : '';
  const kyThanClause =
    baziEval.kyThanElementsVi.length > 0 ? `; Kỵ Thần: ${baziEval.kyThanElementsVi.join(', ')}` : '';
  const baziPatternTag = baziEval.isTrueTongCach
    ? ` · ${baziEval.specialPatternLabelVi}`
    : baziEval.wasDowngradedFromFalseTong
      ? ' · lấy Phù Ức làm chuẩn'
      : '';

  const baziCh5LineVi =
    baziEval.isTrueTongCach || baziEval.wasDowngradedFromFalseTong
      ? `Bát Tự (${baziStrengthClause}${borderlineSuffix}${baziPatternTag}): Dụng Thần ${dungThanVi}, Hỷ Thần ${hyThanVi}${kyThanClause}.`
      : baziEval.wasHyThanReconciled
        ? `Bát Tự (${baziStrengthClause}${borderlineSuffix}): Dụng Thần ${dungThanVi}, Hỷ Thần ${hyThanVi}.`
        : `Đối chiếu riêng theo Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}, ${baziStrengthClause}${borderlineSuffix}).`;

  const ch5: ExpertChapter = {
    id: 'suc-khoe',
    number: 5,
    shortTitleVi: 'Sức Khỏe',
    titleVi: 'Chương 5 · Sức khỏe và nhịp sinh hoạt',
    hanSeal: '疾',
    palacesLabelVi: `Tật Ách (${tat.branchVi}) · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi})`,
    layer1Practical: {
      bottomLineVi: 'Khi lịch sinh hoạt thay đổi, thói quen nghỉ ngơi nào của bạn dễ bị gián đoạn nhất?',
      paragraphsVi: [
        `Khi xét cung Tật Ách, cần nhìn cả đối cung Phụ Mẫu và tam hợp với Điền Trạch, Huynh Đệ. ${activeDh ? `Trong giai đoạn ${activeDh.startAge}–${activeDh.endAge} tuổi, hãy` : "Hãy"} đối chiếu nhịp sống năm ${targetYear} để nhận ra lúc nào mình dễ bỏ bữa, ngủ muộn hay thiếu giờ nghỉ.`,
        'Cung Tật Ách là một góc nhìn truyền thống. Lá số không xác định bệnh, thời điểm khám hay cách điều trị.',
        baziCh5LineVi,
      ],
      highlightsVi: [`Tật Ách (${tat.branchVi}) · ${tatInfo.starPhraseVi}`],
      doListVi: ['Ghi lại những lúc bạn thấy quá tải để nhận ra hoàn cảnh thường lặp lại.', 'Chọn một khoảng nghỉ thực tế trong lịch hằng ngày.'],
      dontListVi: ['Tránh suy diễn triệu chứng hoặc tự điều trị dựa vào lá số.', 'Không dùng điểm vận hạn để trì hoãn việc khám bệnh.'],
    },
    layer2Evidence: {
      focusPalaces: [
        buildFocusPalaceProof(tat, 'Tật Ách', isPhiTinh),
        buildFocusPalaceProof(menh, 'Bản mệnh', isPhiTinh),
      ],
      matchedPatterns: [],
      classicalCitations: collectClassicalCitations({
        domains: ['tat_ach'],
        solverReport,
        kbRuleMap,
        patterns: [],
        palaceNames: [],
        activeSilo: input.activeSilo,
        bazi,
        maxCount: 1,
        fallbackAxioms: [
          {
            kind: 'classical_axiom',
            sourceVi: 'Cùng Thông Bảo Giám · Nguyên tắc Điều Hầu Bát Tự',
            quoteVi: bazi.dieuHau.summaryVi || `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) lấy ${dungThanVi} làm Dụng Thần điều hòa khí hậu.`,
          },
        ],
      }),
    },
  };

  // Chapter 6: Bản Đồ 10 Đại Vận & Chiến Lược 10 Năm Tới
  const nextDh = activeDh
    ? daiHanRoadmap.find((d) => d.index === activeDh.index + 1)
    : nominalAge > 70
      ? undefined
      : daiHanRoadmap[0];
  const dinhTapCitations: ExpertCitation[] = dinhTap.allHits
    .filter((h) => {
      const fields = [
        h.nameVi,
        h.classicalNote,
        h.detailVi,
        h.adviceVi,
        h.palaceName,
        h.hanziOriginal,
      ];
      return !fields.some(
        (text) =>
          typeof text === 'string' &&
          (ORGAN_DISEASE_CLAIM_RE.test(text) || II11_CITATION_RE.test(text)),
      );
    })
    .slice(0, 1)
    .map((h) => ({
      kind: 'dinh_tap' as const,
      sourceVi: `Định Tập · ${h.classicalNote}`,
      quoteVi: capCitationText(`${h.nameVi} (tuổi ${h.startAge}–${h.endAge}, cung ${h.palaceName}): ${h.detailVi}`, 58),
      ...(h.hanziOriginal ? { hanziOriginal: h.hanziOriginal } : {}),
    }));

  const peakMonths = monthlyWave.filter((m) => m.tag === 'DINH_LOC').map((m) => `T${m.lunarMonth}`);
  const troughMonths = monthlyWave.filter((m) => m.tag === 'DAY_HAN').map((m) => `T${m.lunarMonth}`);
  const lnPalace = sheet.luuNien ? sheet.palaces[sheet.luuNien.luuNienPalaceBranch]! : menh;
  const lnScore = scoreByBranch.get(lnPalace.branchIndex)!;
  const lnShift = lnScore.annualDelta ?? 0;
  const lnShiftLabel =
    lnShift >= 2
      ? 'khá thuận đà và có thêm lực đẩy'
      : lnShift <= -2
        ? 'cần đi chậm và giữ nhịp chắc chắn hơn'
        : 'giữ nhịp tương đối ổn định';
  const lnLoc = sheet.luuNien?.luuNienSihua.find((s) => s.transform === 'Hóa Lộc');
  const lnKy = sheet.luuNien?.luuNienSihua.find((s) => s.transform === 'Hóa Kỵ');
  const dhLoc = multiSihua.daiHanSihua?.transforms.find((s) => s.transform === 'Hóa Lộc');
  const dhKy = multiSihua.daiHanSihua?.transforms.find((s) => s.transform === 'Hóa Kỵ');
  const activeDhPalace = activeDh ? sheet.palaces[activeDh.branchIndex]! : null;

  const ch6: ExpertChapter = {
    id: 'van-han',
    number: 6,
    shortTitleVi: 'Đại Vận',
    titleVi: 'Chương 6 · Bản Đồ 10 Đại Vận & Chiến Lược Thời Vận',
    hanSeal: '運',
    palacesLabelVi: `Đại Hạn hiện tại · Lưu Niên ${targetYear} · 12 Tháng`,
    layer1Practical: {
      bottomLineVi: `${activeDaiHanSummaryVi}${nextDh ? ` Đại hạn kế tiếp (${nextDh.startAge}–${nextDh.endAge} tuổi, cung ${nextDh.palaceName}) thiên về "${nextDh.verdictVi.toLowerCase()}".` : ''}`,
      paragraphsVi: [
        activeDh && activeDhPalace
          ? `Ở tuổi âm ${nominalAge}, bạn đang đi trong chặng ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}), trọng tâm xoay quanh ${formatPalaceLabelVi(activeDh.palaceName)}. ${
              isPhiTinh
                ? `${describePhiTinhPalaceCausality(multiSihua, activeDhPalace)} `
                : `${describeCrossPalaceCausality(sheet, scoreByBranch, activeDhPalace)} `
            }${dhLoc ? `Chặng này mở ra cơ hội thuận ở ${formatPalaceLabelVi(dhLoc.palaceName)}` : ''}${dhKy ? `${dhLoc ? ', đồng thời ' : ''}cần giữ kỷ luật chặt hơn ở ${formatPalaceLabelVi(dhKy.palaceName)}` : ''}.`
          : `Đại Hạn định nhịp 10 năm, Lưu Niên định điểm rơi từng năm. ${
              nominalAge > 70
                ? `Ở tuổi âm ${nominalAge} (hậu vận), mọi quyết định ưu tiên sự an yên và dưỡng sinh hơn mở rộng rủi ro.`
                : `Ở tuổi âm ${nominalAge} (đồng hạn dưới ${sheet.cucNumber} tuổi), trọng tâm là chăm sóc sức khỏe và nền tảng giáo dục.`
            }`,
        `${bestDh ? `Chặng 10 năm sáng lực nổi bật rơi vào ${bestDh.startAge}–${bestDh.endAge} tuổi (${bestDh.startYear}–${bestDh.endYear}), xoay quanh ${formatPalaceLabelVi(bestDh.palaceName)}.` : ''}${nextDh ? `${bestDh ? ' ' : ''}Chuẩn bị bước sang chặng ${nextDh.startAge}–${nextDh.endAge} tuổi (${nextDh.startYear}–${nextDh.endYear}), nên rèn chuyên môn và nền tài chính trước 2–3 năm.` : ''}`,
        `Trong năm ${targetYear}, vận năm nhấn mạnh vào ${formatPalaceLabelVi(lnPalace.palaceName)} (${lnShiftLabel})${
          lnLoc ? `, điểm thuận lợi sáng nhất nằm ở ${formatPalaceLabelVi(lnLoc.palaceName)}` : ''
        }${lnKy ? `, điểm cần thận trọng nằm ở ${formatPalaceLabelVi(lnKy.palaceName)}` : ''}. Tháng sáng nên chốt việc là ${peakMonths.join(', ')}; tháng cần giữ nhịp thủ là ${troughMonths.join(', ')}.${
          isPhiTinh
            ? ` ${describePhiTinhLuuNguyetTriggers(multiSihua, [menh.branchIndex, tai.branchIndex, quan.branchIndex, ...(activeDh ? [activeDh.branchIndex] : [])], targetYear)}`
            : ''
        }`,
      ],
      highlightsVi: [
        activeDh ? `Đại hạn: ${activeDh.startAge}–${activeDh.endAge}t · ${activeDh.palaceName} (${activeDh.verdictVi})` : `Tuổi xem hạn: ${nominalAge} tuổi âm`,
        `Tháng sáng ${targetYear}: ${peakMonths.join(', ')} ÂL`,
        `Tháng cần thủ ${targetYear}: ${troughMonths.join(', ')} ÂL`,
      ],
      doListVi: [
        `Tập trung ký kết, ra mắt hoặc đàm phán vào tháng sáng (${peakMonths.join(', ')} ÂL)${lnLoc ? ` gắn với cung ${lnLoc.palaceName}` : ''}.`,
        activeDh && activeDh.tone === 'THU_THACH'
          ? 'Ưu tiên củng cố chuyên môn, thu gọn nợ và chuẩn bị nội lực cho đại hạn kế.'
          : 'Lập lộ trình 3–5 năm theo trục Đại Hạn thay vì chạy theo tin ngắn hạn.',
      ],
      dontListVi: [
        `Tránh xuống tiền lớn hay tranh chấp vào tháng đáy hạn (${troughMonths.join(', ')} ÂL)${lnKy ? ` hoặc ở mảng ${formatPalaceLabelVi(lnKy.palaceName)}` : ''}.`,
        'Không buông kỷ luật khi đang thuận vận vì chủ quan dễ sinh sai sót.',
      ],
    },
    layer2Evidence: {
      focusPalaces: [
        ...(activeDh ? [buildFocusPalaceProof(sheet.palaces[activeDh.branchIndex]!, `Đại Hạn ${activeDh.startAge}–${activeDh.endAge}t`, isPhiTinh)] : []),
        ...(sheet.luuNien ? [buildFocusPalaceProof(sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!, `Lưu Niên ${targetYear}`, isPhiTinh)] : []),
      ],
      matchedPatterns: patternSummaryFor(activeDh ? [activeDh.palaceName, 'Mệnh'] : ['Mệnh']),
      classicalCitations:
        dinhTapCitations.length > 0
          ? dinhTapCitations
          : [
              {
                kind: 'classical_axiom',
                sourceVi: `${sourcePrefix} · Luận Đại Hạn & Lưu Niên`,
                quoteVi: 'Đại Hạn chủ 10 năm, Lưu Niên chủ từng năm; vận thuận tiến bước, vận khó giữ thủ.',
              },
            ],
    },
  };

  if (!menhInfo.primaryStar) {
    ch1.layer1Practical.bottomLineVi = 'Chưa đủ dữ liệu chính tinh để mô tả tính cách.';
    ch1.layer1Practical.paragraphsVi = ['Cần kiểm tra lại cung Mệnh, đối cung và các sao hội hợp.'];
  }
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
  isSolarTermDayAmbiguity?: boolean;
  solarTermNameVi?: string;
}): ExpertReportViewModel {
  const { targetYear, birthYear, bazi, isSolarTermDayAmbiguity, solarTermNameVi } = params;
  const nominalAge = Math.max(1, targetYear - birthYear + 1);
  const baziEval = resolveEffectiveBaziAssessment(bazi);
  const dungThan = baziEval.dungThanElementVi;
  const hyThan = baziEval.hyThanElementVi;
  const termTag = solarTermNameVi ? `${solarTermNameVi} / Lập Xuân` : 'Tiết Khí / Lập Xuân';

  const baziHighlightsVi = [
    `Nhật Chủ (trụ Ngày): ${bazi.dayMasterStemVi} thuộc hành ${bazi.dayMasterElementVi} — trạng thái ${baziEval.strengthLabelVi}${baziEval.isBorderline ? ` (${baziEval.borderlineNoteVi})` : ''}.`,
    `Dụng Thần ưu tiên bổ trợ: hành ${dungThan} (Hỷ Thần: ${hyThan}).`,
    bazi.dieuHau.summaryVi || 'Cân bằng nếp sinh hoạt theo mùa giúp duy trì sức bền ổn định.',
    buildBaziThreePillarBoundaryNoteVi({
      yearPillarLabel: `${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi}`,
      monthPillarLabel: `${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi}`,
      dayPillarLabel: `${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi}`,
      ...(isSolarTermDayAmbiguity !== undefined ? { isSolarTermDayAmbiguity } : {}),
      ...(solarTermNameVi ? { solarTermNameVi } : {}),
    }),
  ];

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Chưa xác định giờ sinh nên hệ thống chỉ luận theo Nhật Chủ & Bát Tự 3 trụ tạm tính (không đoán bừa 12 cung).',
      defaultQuestionVi: 'Với Nhật Chủ và Dụng Thần Bát Tự của tôi, môi trường làm việc nào phù hợp?',
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Bát Tự 3 Trụ',
      focusBranchVi: 'Chưa khóa giờ',
      hintVi: 'Hệ thống phân tích nguyên tắc tài chính theo Bát Tự 3 trụ ngày sinh (cần khóa giờ sinh để xác định đầy đủ Dụng Thần – Hỷ Thần).',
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
      focusBranchVi: isSolarTermDayAmbiguity ? 'Cận mốc Tiết Khí' : 'Tạm tính theo ngày sinh',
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

  const boundaryVerdictCaveat = isSolarTermDayAmbiguity
    ? ` Lưu ý ngày sinh chạm hoặc cận mốc giao tiết ${termTag} và ranh giới 23:00 Giờ Tý nên Trụ Năm/Tháng/Ngày phụ thuộc giờ sinh thực tế.`
    : ' Lưu ý khung 23:00–23:59 (Giờ Tý muộn) vẫn dịch chuyển Trụ Ngày.';

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'INVARIANT_ONLY',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi: `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElementVi}) · Chế độ bảo toàn chưa khóa giờ sinh`,
      oneMinuteVerdictVi:
        `Vì bạn chưa xác nhận giờ sinh chính xác, hệ thống tạm ẩn 12 cung Tử Vi để tuyệt đối không đoán sai mệnh. Dưới đây là phần luận Bát Tự 3 trụ tạm tính theo ngày sinh (12:00);${boundaryVerdictCaveat} Hãy thực hiện Khảo Giờ Sinh (khoảng 2 phút) để mở khóa đầy đủ 6 chương chuyên gia.`,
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
      headlineVi: isSolarTermDayAmbiguity
        ? 'Đang ở chế độ Bảo toàn 3 trụ · Cận mốc giao Tiết Khí (chưa rõ giờ sinh)'
        : 'Đang ở chế độ Bảo toàn 3 trụ theo ngày sinh (chưa rõ giờ sinh)',
      explanationVi:
        'Để giữ cam kết 0% suy đoán bừa, các phần phụ thuộc giờ sinh (12 cung Tử Vi, 6 chương chuyên gia, sóng 12 tháng) được tạm ẩn cho đến khi bạn khóa giờ sinh.',
      baziHighlightsVi,
      ctaLabelVi: 'Khảo giờ sinh ngay (2 phút) để mở đủ Luận Giải Chuyên Gia',
    },
  };
}
