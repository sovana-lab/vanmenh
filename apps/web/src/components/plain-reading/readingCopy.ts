import type { WebPalaceViewModel } from '../../types/viewModels';

// Short editorial equivalents of the 14 major stars in everydaySymbolism.
// Each clause is read only in its own palace. Free-form report prose stays in evidence.
type Approach = 'lead' | 'plan' | 'listen' | 'check' | 'explore' | 'protect';
interface ReadingCue {
  approach: Approach;
  portrait: string;
  action: string;
  work: string;
  money: string;
  love: string;
}

const cues: Readonly<Record<string, ReadingCue>> = {
  'Tử Vi': {
    approach: 'lead',
    portrait: 'Bạn thường đứng ra quyết định khi mọi người còn phân vân.',
    action: 'Trước khi chốt việc chung, hỏi ý người ít lên tiếng nhất.',
    work: 'Khi làm việc, bạn thích điều phối cả nhóm.',
    money: 'Về tiền bạc, bạn muốn tự quyết các khoản chi lớn.',
    love: 'Trong tình cảm, sự tôn trọng có ý nghĩa lớn với bạn.',
  },
  'Thiên Cơ': {
    approach: 'plan',
    portrait: 'Bạn thường nghĩ ra vài cách giải quyết trước khi bắt tay làm.',
    action: 'Chọn hai cách làm và thử cách ít tốn công hơn trước.',
    work: 'Khi làm việc, bạn hay tìm cách bớt một bước thừa.',
    money: 'Về tiền bạc, bạn thường tính trước các khoản phát sinh.',
    love: 'Trong tình cảm, bạn dễ nghĩ xa khi hai người bất đồng.',
  },
  'Thái Dương': {
    approach: 'lead',
    portrait: 'Bạn thích chia sẻ điều mình biết để người khác cùng làm được.',
    action: 'Chỉ cho một đồng nghiệp cách bạn xử lý việc khó.',
    work: 'Khi làm việc, bạn thích trình bày ý tưởng trước nhóm.',
    money: 'Về tiền bạc, bạn coi trọng sự minh bạch.',
    love: 'Trong tình cảm, bạn thích nói rõ lòng mình.',
  },
  'Vũ Khúc': {
    approach: 'check',
    portrait: 'Bạn thường chọn cách làm thiết thực và để kết quả lên tiếng.',
    action: 'Ghi một con số giúp bạn biết việc đã tiến đến đâu.',
    work: 'Khi làm việc, bạn thích đo kết quả bằng con số.',
    money: 'Về tiền bạc, bạn muốn phân rõ từng khoản thu chi.',
    love: 'Trong tình cảm, bạn hay thể hiện sự quan tâm bằng việc làm.',
  },
  'Thiên Đồng': {
    approach: 'listen',
    portrait: 'Bạn dễ tìm thấy niềm vui trong những chuyện nhỏ hằng ngày.',
    action: 'Rủ một người bạn cùng làm điều cả hai yêu thích.',
    work: 'Khi làm việc, bạn thích tạo không khí thoải mái.',
    money: 'Về tiền bạc, bạn thích dành tiền cho những niềm vui nhỏ.',
    love: 'Trong tình cảm, bạn quý những phút ở bên nhau thật tự nhiên.',
  },
  'Liêm Trinh': {
    approach: 'check',
    portrait: 'Bạn thường biết rõ điều mình chấp nhận và điều mình muốn từ chối.',
    action: 'Nói rõ một giới hạn trước khi nhận thêm việc.',
    work: 'Khi làm việc, bạn để ý cách mọi người giữ cam kết.',
    money: 'Về tiền bạc, bạn muốn thống nhất cách chi tiêu chung.',
    love: 'Trong tình cảm, bạn coi trọng ranh giới riêng của mỗi người.',
  },
  'Thiên Phủ': {
    approach: 'protect',
    portrait: 'Bạn thấy yên tâm khi đã chuẩn bị sẵn cho điều bất ngờ.',
    action: 'Chừa một khoảng trống trong lịch tuần này cho việc phát sinh.',
    work: 'Khi làm việc, bạn hay chuẩn bị đủ thứ cần dùng.',
    money: 'Về tiền bạc, bạn thích để dành một khoản phòng thân.',
    love: 'Trong tình cảm, bạn trân trọng người luôn giữ lời hẹn.',
  },
  'Thái Âm': {
    approach: 'listen',
    portrait: 'Bạn thường nhận ra những thay đổi nhỏ trong cảm xúc của người khác.',
    action: 'Hỏi thăm một người bạn thấy ít nói hơn gần đây.',
    work: 'Khi làm việc, bạn chăm chút cả những chi tiết ít ai thấy.',
    money: 'Về tiền bạc, bạn thích tích góp cho mục tiêu dài hạn.',
    love: 'Trong tình cảm, bạn hay để ý những cử chỉ nhỏ.',
  },
  'Tham Lang': {
    approach: 'explore',
    portrait: 'Bạn thích thử điều mới và làm quen với nhiều kiểu người.',
    action: 'Hẹn trò chuyện với một người làm nghề bạn tò mò.',
    work: 'Khi làm việc, bạn hay tìm cơ hội qua những cuộc gặp.',
    money: 'Về tiền bạc, bạn thích chi cho trải nghiệm mới.',
    love: 'Trong tình cảm, bạn thích cùng nhau khám phá nơi mới.',
  },
  'Cự Môn': {
    approach: 'check',
    portrait: 'Bạn hay đặt câu hỏi đến khi hiểu rõ điều còn vướng.',
    action: 'Nhắc lại ý bạn vừa nghe trước khi nêu điểm bất đồng.',
    work: 'Khi làm việc, bạn dễ nhận ra chỗ lập luận chưa chặt.',
    money: 'Về tiền bạc, bạn hay hỏi kỹ về những khoản phụ phí.',
    love: 'Trong tình cảm, bạn để tâm đến cách người ấy chọn lời.',
  },
  'Thiên Tướng': {
    approach: 'listen',
    portrait: 'Bạn thường lắng nghe cả hai phía khi có chuyện bất đồng.',
    action: 'Tìm một điều hai bên đã đồng ý rồi mới bàn tiếp.',
    work: 'Khi làm việc, bạn hay giúp mọi người phối hợp với nhau.',
    money: 'Về tiền bạc, bạn muốn chia chi phí sao cho công bằng.',
    love: 'Trong tình cảm, bạn thường chủ động làm hòa.',
  },
  'Thiên Lương': {
    approach: 'protect',
    portrait: 'Bạn thường nghĩ xa và thích chia sẻ kinh nghiệm với người khác.',
    action: 'Hỏi xem người kia cần lời khuyên hay chỉ cần bạn nghe.',
    work: 'Khi làm việc, bạn thích hướng dẫn người mới.',
    money: 'Về tiền bạc, bạn thường cân nhắc chi phí về lâu dài.',
    love: 'Trong tình cảm, bạn hay lo trước cho người mình thương.',
  },
  'Thất Sát': {
    approach: 'lead',
    portrait: 'Bạn thường quyết nhanh khi công việc đòi hỏi người đứng ra xử lý.',
    action: 'Kiểm tra một điều còn chưa chắc trước khi quyết định.',
    work: 'Khi làm việc, bạn thích tự xử lý việc gấp.',
    money: 'Về tiền bạc, bạn muốn quyết nhanh khi đã đủ thông tin.',
    love: 'Trong tình cảm, bạn thích trao đổi thẳng khi có khúc mắc.',
  },
  'Phá Quân': {
    approach: 'explore',
    portrait: 'Bạn thích thử một lối khác khi cách cũ không còn hiệu quả.',
    action: 'Thử đổi một bước nhỏ trước khi làm lại từ đầu.',
    work: 'Khi làm việc, bạn sẵn lòng thay cách làm đã quen.',
    money: 'Về tiền bạc, bạn hay điều chỉnh cách chia ngân sách.',
    love: 'Trong tình cảm, bạn thích đổi mới những thói quen chung.',
  },
};

export function cueFor(palace: WebPalaceViewModel) {
  const stars = palace.majorStars.length ? palace.majorStars : palace.borrowedMajorStars;
  return stars.map((star) => cues[star.name]).find(Boolean);
}

interface Suggestions {
  work: string;
  money: string;
  love: string;
  rest: string;
}

// Apply the same underlying habit to a specific, optional everyday experiment.
export const suggestions: Record<Approach, Suggestions> = {
  lead: {
    work: 'Trước buổi họp, ghi rõ việc nào cần người quyết định.',
    money: 'Khi mua đồ dùng chung, hỏi mọi người muốn chi tối đa bao nhiêu.',
    love: 'Mời người ấy chọn cách hai bạn sẽ dành thời gian bên nhau.',
    rest: 'Tự chọn giờ dừng việc và báo trước cho người làm cùng.',
  },
  plan: {
    work: 'Vẽ lại các bước của một việc lặp đi lặp lại và thử bỏ một bước.',
    money: 'Thử tính xem kế hoạch tháng này thay đổi thế nào nếu có thêm một khoản chi.',
    love: 'Hỏi người ấy đang nghĩ gì trước khi tự đoán câu trả lời.',
    rest: 'Đặt một khoảng nghỉ giữa hai cuộc hẹn liên tiếp.',
  },
  listen: {
    work: 'Hỏi một đồng nghiệp xem phần nào của công việc đang gây khó cho họ.',
    money: 'Nhìn lại tuần qua, khoản chi nhỏ nào khiến bạn vui nhất?',
    love: 'Kể cho người ấy nghe một cử chỉ nhỏ khiến bạn thấy được quan tâm.',
    rest: 'Để ý lúc nào trong ngày bạn muốn có vài phút yên tĩnh.',
  },
  check: {
    work: 'Trước khi bàn giao, đối chiếu kết quả với điều hai bên đã thống nhất.',
    money: 'Đọc lại hóa đơn gần nhất và đánh dấu khoản bạn chưa hiểu.',
    love: 'Khi bất đồng, hỏi xem cả hai có đang hiểu cùng một ý không.',
    rest: 'Nhìn lại hôm qua, việc gì đã lấn vào giờ nghỉ của bạn?',
  },
  explore: {
    work: 'Chọn một việc quen và thử cách làm mới trong một buổi.',
    money: 'Trước khi mua món đồ mới, thử xem bạn có thể mượn dùng một lần không.',
    love: 'Rủ người ấy thử một hoạt động cả hai chưa từng làm cùng nhau.',
    rest: 'Thử đổi chỗ nghỉ trưa và để ý xem bạn thích nơi nào hơn.',
  },
  protect: {
    work: 'Ghi lại cách xử lý một việc khó để lần sau cả nhóm cùng dùng.',
    money: 'Liệt kê những khoản chỉ đến hạn mỗi năm một lần.',
    love: 'Hỏi người ấy muốn được giúp điều gì trước khi làm thay.',
    rest: 'Giữ riêng một buổi trống trong tuần trước khi nhận thêm lời hẹn.',
  },
};
