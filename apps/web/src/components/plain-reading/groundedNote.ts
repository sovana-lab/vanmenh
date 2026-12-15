import type { WebPalaceViewModel, WebStarViewModel } from '../../types/viewModels';

export interface GroundedReadingNote {
  term: string;
  section: string;
  palace: string;
  condition: string;
  placementVi: string;
  flipConditionVi: string;
  practicalCueVi?: string;
  meaning: string;
  source: string;
}

const BRIGHTNESS_VI: Readonly<Record<string, string>> = {
  M: 'Miếu',
  V: 'Vượng',
  D: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
  'Miếu': 'Miếu',
  'Vượng': 'Vượng',
  'Đắc': 'Đắc',
  'Bình': 'Bình',
  'Hãm': 'Hãm',
  'Miếu địa': 'Miếu',
  'Vượng địa': 'Vượng',
  'Đắc địa': 'Đắc',
  'Bình hòa': 'Bình',
  'Hãm địa': 'Hãm',
};

export function formatBrightnessVi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return BRIGHTNESS_VI[raw.trim()] ?? raw.trim();
}

export function formatStarLabel(star: WebStarViewModel): string {
  const br = formatBrightnessVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

/** Describes exact palace, branch, focus star(s) + brightness, co-present stars, and borrowed stars if any. */
export function describePalacePlacement(palace: WebPalaceViewModel, focusStars: readonly string[]): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const focusSet = new Set(focusStars);

  const matchedStars = focusStars.flatMap((name) => {
    if (name === 'Hóa Kỵ') {
      const kyHost = residents.find((s) => s.sihuaTransform === 'Hóa Kỵ' || s.name === 'Hóa Kỵ');
      if (!kyHost) return [];
      if (kyHost.name === 'Hóa Kỵ') return ['Hóa Kỵ'];
      const br = formatBrightnessVi(kyHost.brightness);
      return [`Hóa Kỵ (gắn với ${kyHost.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    return found ? [formatStarLabel(found)] : [];
  });

  const otherMajors = palace.majorStars
    .filter((s) => !focusSet.has(s.name) && !(focusSet.has('Hóa Kỵ') && s.sihuaTransform === 'Hóa Kỵ'))
    .map(formatStarLabel);
  const coNote = otherMajors.length > 0
    ? `đồng cung với ${otherMajors.join(', ')}`
    : palace.majorStars.length > 0
      ? 'không có chính tinh khác đồng cung'
      : palace.borrowedMajorStars.length > 0
        ? `cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${palace.borrowedMajorStars.map(formatStarLabel).join(', ')} — chỉ tham khảo chiếu, không tính như sao cư trực tiếp)`
        : 'cung Vô Chính Diệu';

  const marks = [palace.tuanTrung ? 'có Tuần' : '', palace.trietLo ? 'có Triệt' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  const starPart = matchedStars.length > 0 ? matchedStars.join(' và ') : focusStars.join(', ');

  return `Cung ${palace.palaceName} tại chi ${palace.branchVi}: ${starPart} cư trực tiếp (${coNote}${markSuffix}).`;
}

export function buildFlipCondition(specificFlip?: string): string {
  const tail = 'nếu cung gặp Tuần, Triệt, Kình Dương hoặc Hóa Kỵ, sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.';
  return specificFlip
    ? `Điều kiện làm đổi lời luận: ${specificFlip}; ngoài ra, ${tail}`
    : `Điều kiện làm đổi lời luận: ${tail}`;
}

export function describeReviewedCardContext(
  palace: WebPalaceViewModel,
  cardId: 'su-nghiep' | 'tinh-cam',
): { placementVi: string; flipConditionVi: string } {
  const majors = palace.majorStars.map((s) => s.name);
  const placementVi = describePalacePlacement(palace, majors);
  if (majors.length === 1 && majors[0] === 'Thiên Tướng') {
    const specific = cardId === 'su-nghiep'
      ? 'Thiên Tướng đơn thủ tại Sửu/Mùi (Đắc) khác với Tỵ/Hợi (Đắc), đổi hẳn khi rơi sang Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'
      : 'Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc';
    return { placementVi, flipConditionVi: buildFlipCondition(specific) };
  }
  if (majors.length === 2 && majors.includes('Liêm Trinh') && majors.includes('Thất Sát')) {
    const specific = 'chỉ áp dụng khi cả Liêm Trinh và Thất Sát cùng cư trực tiếp tại Sửu/Mùi (độ Đắc); đổi hướng nếu Thất Sát đơn thủ hoặc ở địa chi khác';
    return { placementVi, flipConditionVi: buildFlipCondition(specific) };
  }
  const specific = majors.length === 2
    ? `chỉ áp dụng khi đúng cặp ${majors.join(' – ')} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ, đổi chi hoặc đổi tổ hợp thì lời luận thay đổi`
    : 'đổi hướng khi thay đổi tổ hợp chính tinh hoặc địa chi tại cung';
  return { placementVi, flipConditionVi: buildFlipCondition(specific) };
}
