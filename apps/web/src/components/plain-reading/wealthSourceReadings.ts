import type { WebFullBundle } from '../../types/viewModels';

/** Reviewed placements use only stars resident in the named palace. */
export function wealthSourceReadings(bundle: WebFullBundle) {
  const sheet = bundle.activeSheet;
  if (sheet.silo !== 'nam-phai' || sheet.isInvariantMasked || bundle.effectiveShichenBranch == null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return [];
  const rules = [
    { palace: 'Điền Trạch', star: 'Lộc Tồn', section: '7.22',
      reading: 'Về nhà đất, cách đọc này chú ý phần tự gây dựng nhiều hơn phần được thừa kế.' },
    { palace: 'Tài Bạch', star: 'Thiên Mã', section: '12.24',
      reading: 'Về tiền bạc, cách đọc này liên hệ việc tạo thu nhập với phương xa; điều đó không bảo đảm thu nhập.' },
  ];
  const reviewed = rules.flatMap(rule => {
    const palace = sheet.palacesByBranch.find(p => p.palaceName === rule.palace);
    if (!palace || palace.tuanTrung || palace.trietLo ||
        !palace.minorStars.some(s => s.name === rule.star) ||
        [...palace.majorStars, ...palace.minorStars].some(s => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) return [];
    return [{ ...rule, source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}: ${rule.star} cư ${rule.palace}. Đây là diễn ý.` }];
  });
  const property = sheet.palacesByBranch.find(p => p.palaceName === 'Điền Trạch');
  if (property?.tuanTrung && property.trietLo) {
    reviewed.push({
      palace: 'Điền Trạch', star: 'Tuần và Triệt', section: '7.33',
      reading: 'Ở Điền Trạch, cách đọc này nhấn vào phần chỗ ở tự gây dựng, không mặc định có sẵn nền nhà đất từ gia đình. Đây không phải dự đoán sở hữu nhà đất.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.33: Tuần và Triệt cùng án Điền Trạch. Đây là diễn ý.',
    });
  }
  return reviewed;
}
