import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebPalaceViewModel } from '../../types/viewModels';

type Advice = {
  summary: string;
  takeaway?: string;
  try?: string;
  avoid?: string;
};

// These are modern summaries and reflection prompts, not quotations or predictions.
// A section can contain several pairs with different meanings: key by the actual pair.
const editorial: Readonly<Partial<Record<string, Advice>>> = {
  'Tử Vi|Thiên Phủ': { summary: 'Hai người có thể tìm được tiếng nói chung khi xây dựng cuộc sống.' },
  'Tử Vi|Phá Quân': {
    summary: 'Khi sống chung, ai quyết việc nhà có thể là chỗ dễ va chạm.',
    takeaway: 'Trong tình cảm, việc nhỏ cũng dễ vướng nếu chưa rõ ai được tự quyết.',
    try: 'Nếu hay phải bàn lại chuyện mua sắm, thử thống nhất khoản nào mỗi người được tự quyết.',
    avoid: 'Tự đổi cách chia việc chung mà chưa bàn với người kia.',
  },
  'Tử Vi|Thiên Tướng': { summary: 'Dù ban đầu hợp nhau, bất đồng dễ nảy sinh khi cả hai giữ ý riêng.' },
  'Thiên Cơ|Cự Môn': { summary: 'Vội cam kết có thể khiến bất đồng khó giải quyết hơn.' },
  'Thiên Cơ|Thiên Lương': { summary: 'Tình cảm có thể nảy nở từ một mối quen biết sẵn có.' },
  'Thái Dương|Thái Âm': { summary: 'Hai người có thể cần tìm hiểu kỹ trước khi quyết định gắn bó.' },
  'Vũ Khúc|Thiên Phủ': { summary: 'Cùng vun vén tiền bạc không có nghĩa sẽ hợp nhau trong sinh hoạt.' },
  'Vũ Khúc|Tham Lang': {
    summary: 'Nên hiểu rõ khác biệt trước khi quyết định gắn bó lâu dài.',
    takeaway: 'Trong tình cảm, nên để những bất đồng chưa rõ có thêm thời gian.',
    try: 'Trước một cam kết chung, chọn một chuyện cả hai chưa thống nhất và nói rõ mỗi người cần gì.',
    avoid: 'Đặt thời hạn cam kết khi cả hai còn hiểu khác nhau về một việc quan trọng.',
  },
  'Liêm Trinh|Thất Sát': { summary: 'Cam kết quá sớm có thể khiến khác biệt khi sống chung khó dung hòa.' },
};

export function relationshipAdvice(palace: WebPalaceViewModel, useTanBien: boolean) {
  if (!useTanBien || palace.tuanTrung || palace.trietLo ||
      [...palace.majorStars, ...palace.minorStars].some(
        (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
      )) {
    return undefined;
  }
  const pair = matchDirectPairReading(palace, 'Phu Thê');
  if (!pair) return undefined;
  const [, first, second, , section, reading] = pair;
  const copy = editorial[first + '|' + second];
  if (!copy) return undefined;
  return {
    ...copy,
    reading,
    sourceNoteVi: 'Tử Vi Đẩu Số Tân Biên, phần II, mục ' + section +
      '. Nhận xét là diễn ý theo tổ hợp tại cung này; gợi ý đời sống không phải lời sách.',
  };
}
