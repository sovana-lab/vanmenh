import type { WebFullBundle } from '../../types/viewModels';

/** Two conservative direct Mệnh placements and the actual Thân location. */
export function menhThanReading(bundle: WebFullBundle) {
  const sheet = bundle.activeSheet;
  if (sheet.silo !== 'nam-phai' || sheet.isInvariantMasked || bundle.effectiveShichenBranch == null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return undefined;
  const menh = sheet.palacesByBranch.find(p => p.isMenh && p.palaceName === 'Mệnh' && p.branchIndex === sheet.menhBranch);
  const than = sheet.palacesByBranch.find(p => p.isThan && p.branchIndex === sheet.thanBranch);
  if (!menh || !than || menh.voChinhDieu || menh.majorStars.length !== 1 || menh.tuanTrung || menh.trietLo ||
      [...menh.majorStars, ...menh.minorStars].some(s => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) return undefined;
  const star = menh.majorStars[0]!;
  if (!['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa'].includes(star.brightness ?? '')) return undefined;
  const rule = star.name === 'Thiên Đồng'
    ? { meaning: 'Theo cách đọc này, sự khoan hòa có thể đi cùng việc cân nhắc và thay đổi ý kiến trước khi quyết định.', section: '4.2.3' }
    : star.name === 'Thiên Cơ'
      ? { meaning: 'Theo cách đọc này, điểm đáng chú ý là khả năng linh hoạt tìm cách ứng phó khi hoàn cảnh thay đổi.', section: '4.2.6' }
      : undefined;
  if (!rule) return undefined;
  const thanText = than.palaceName === 'Mệnh'
    ? 'Thân cùng vị trí với Mệnh: khi đọc giai đoạn từ 30 tuổi trở đi, nguồn vẫn xét ngay tại cung này.'
    : `Thân nằm ở cung ${than.palaceName}: theo nguồn, từ 30 tuổi trở đi cần xem thêm cung này mà vẫn chú ý đến Mệnh.`;
  return { meaning: rule.meaning, thanText,
    source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section} và 4.1.1; vị trí Thân là dữ kiện lá số. Đây là diễn ý, không dự báo cuộc đời.` };
}
