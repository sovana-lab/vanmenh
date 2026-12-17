/**
 * Tier 2 Rule Module — Phu Thê II.14.13 & II.14.14 Direct Relationship Readings.
 * Strict DAG Invariant: imports ONLY Tier 0 + Tier 1 (0 cross-rule imports).
 */

import { formatBrightnessVi } from '../helpers/palaceHelpers.js';

// Phu Thê, II 14.13 and 14.14. Only direct placements establish these cases.
export const relationshipCues: Readonly<Record<string, string>> = {
  'Kình Dương': 'dễ biến bất đồng thành tranh hơn thua khi cả hai muốn quyết ngay',
  'Đà La': 'dễ để một chuyện chưa giải quyết kéo dài qua nhiều lần tranh luận',
  'Hỏa Tinh': 'dễ phản ứng nóng khi kế hoạch chung thay đổi',
  'Linh Tinh': 'dễ giữ bực bội trong lòng rồi nhắc lại chuyện cũ',
  'Địa Không': 'dễ hụt hẫng khi kỳ vọng của hai người khác xa nhau',
  'Địa Kiếp': 'dễ mất bình tĩnh khi một việc bất ngờ làm đảo lộn kế hoạch chung',
};

type Placement = { name: string; brightness?: string | null | undefined };

export function relationshipReading(p: {
  branchIndex: number;
  majorStars: readonly Placement[];
  minorStars: readonly Placement[];
}) {
  const direct = p.minorStars.filter((s) => Object.hasOwn(relationshipCues, s.name));
  const seven = p.majorStars.some((s) => s.name === 'Thất Sát');
  if (!direct.length && !seven) return undefined;
  const partner = p.majorStars.find((s) => s.name !== 'Thất Sát');
  const focus = direct[0];
  const overview = seven
    ? partner?.name === 'Tử Vi'
      ? 'Lúc mới gắn bó, hai người có thể vướng ở chuyện ai có quyền quyết định. Trở ngại ban đầu chưa nói lên kết quả lâu dài.'
      : partner
        ? 'Khi hai người đều giữ ý riêng, một quyết định chung dễ biến thành cuộc tranh luận xem ai đúng.'
        : [0, 6].includes(p.branchIndex)
          ? 'Hai người có thể cùng quyết đoán nhưng dễ bất hòa nếu một người chốt việc trước khi nghe người kia.'
          : [2, 8].includes(p.branchIndex)
            ? 'Bạn có thể bị thu hút bởi người có chính kiến. Khi cả hai đều cứng ý, việc nhường lời cho nhau lại khó hơn.'
            : 'Những bất đồng lặp lại có thể khiến hai người xa cách nếu không tìm được cách giải quyết chung.'
    : 'Khi có chuyện không như ý, hai người ' + relationshipCues[focus!.name] + '.';
  const caution = seven && focus
    ? 'Điều cần để ý thêm là hai người ' + relationshipCues[focus.name] + '.'
    : 'Một lần bất đồng chưa đủ để đánh giá cả mối quan hệ.';
  const source = [
    seven && 'Thất Sát là chính tinh. Mục 14.13 phân biệt đơn thủ với đồng cung, kể cả khi sao sáng.',
    direct.length && 'Sát tinh tại Phu Thê gồm ' + direct.map((s) => {
      const br = formatBrightnessVi(s.brightness);
      return s.name + (br ? ' (' + br + ')' : '');
    }).join(', ') +
      '. Mục 14.14 vẫn lưu ý bất hòa khi có nhiều sao sáng. Đắc địa không biến sát tinh thành cát tinh.',
    'Đối chiếu Tử Vi Đẩu Số Tân Biên, phần II. Ví dụ ứng xử là diễn giải hiện đại.',
  ].filter(Boolean).join(' ');
  return { overview, caution, source };
}
