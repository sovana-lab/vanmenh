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
  direction?: 'steady' | 'friction' | 'undetermined';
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
  const resolvedTransformHosts = new Set<string>();

  const matchedStars = focusStars.flatMap((name) => {
    if (name === 'Hóa Kỵ' || name === 'Hóa Quyền' || name === 'Hóa Lộc' || name === 'Hóa Khoa') {
      const host = residents.find((s) => s.sihuaTransform === name || s.name === name);
      if (!host) return [];
      resolvedTransformHosts.add(host.name);
      if (host.name === name) return [name];
      const br = formatBrightnessVi(host.brightness);
      return [`${name} (gắn với ${host.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    if (found) return [formatStarLabel(found)];
    if (palace.trangSinhLabel === name || palace.thaiTueLabel === name) return [name];
    return [];
  });

  const otherMajors = palace.majorStars
    .filter((s) => !focusSet.has(s.name) && !resolvedTransformHosts.has(s.name))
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

export type StandardFlipBlocker = 'Tuần' | 'Triệt' | 'Kình Dương' | 'Hóa Kỵ';

const DEFAULT_FLIP_BLOCKERS: readonly StandardFlipBlocker[] = ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'];

function formatRemainingBlockersTail(excludeBlockers?: readonly StandardFlipBlocker[]): string {
  const excluded = new Set(excludeBlockers ?? []);
  const active = DEFAULT_FLIP_BLOCKERS.filter((b) => !excluded.has(b));
  const blockerClause = active.length > 0
    ? `nếu cung gặp ${active.length === 1 ? active[0] : `${active.slice(0, -1).join(', ')} hoặc ${active[active.length - 1]}`}, `
    : 'nếu ';
  return `${blockerClause}sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`;
}

export function buildFlipCondition(
  specificFlip?: string,
  excludeBlockers?: readonly StandardFlipBlocker[],
): string {
  const tail = formatRemainingBlockersTail(excludeBlockers);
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

export function describePalaceAbstentionReason(palace: WebPalaceViewModel): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const hasKinh = residents.some((s) => s.name === 'Kình Dương');
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const majorList = palace.majorStars.map(formatStarLabel).join(', ');
  const borrowedList = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
  const reasons: string[] = [];

  if (palace.tuanTrung && palace.trietLo) {
    reasons.push('đang có cả Tuần Trung và Triệt Lộ đồng cung nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần/Triệt bị chặn không áp dụng');
  } else if (palace.tuanTrung) {
    reasons.push('đang có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần bị chặn không áp dụng');
  } else if (palace.trietLo) {
    reasons.push('đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng');
  }

  if (isVcd) {
    reasons.push(
      borrowedList
        ? `là cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${borrowedList} chỉ mang tính tham khảo chiếu, không tính như sao cư trực tiếp)`
        : 'là cung Vô Chính Diệu (không có chính tinh cư trực tiếp)',
    );
  }

  if (hasKinh && hasKy) {
    reasons.push('có Kình Dương và Hóa Kỵ đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKinh) {
    reasons.push('có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKy) {
    reasons.push('có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao');
  }

  if (reasons.length > 0) {
    const starNote = majorList ? ` (chính tinh cư trực tiếp: ${majorList})` : '';
    return `Cung ${palace.palaceName} tại chi ${palace.branchVi}${starNote} ${reasons.join('; ')}.`;
  }

  return `Cung ${palace.palaceName} tại chi ${palace.branchVi} có chính tinh cư trực tiếp là ${majorList}, nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho ${palace.palaceName}.`;
}

/** Keeps the exact leading abstention prefix and appends the concrete factual palace cause. */
export function describePalaceAbstention(
  palace: WebPalaceViewModel | undefined,
  topicLabel: string,
): string {
  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabel} ở lá số này.`;
  if (!palace) return prefix;
  return `${prefix} ${describePalaceAbstentionReason(palace)}`;
}

export function describePalacesAbstention(
  palaces: readonly (WebPalaceViewModel | undefined)[],
  topicLabel: string,
): string {
  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabel} ở lá số này.`;
  const details = palaces
    .filter((p): p is WebPalaceViewModel => Boolean(p))
    .map(describePalaceAbstentionReason);
  return details.length > 0 ? `${prefix} ${details.join(' ')}` : prefix;
}

/** Purely factual chart placement for Tật Ách — zero organ, symptom, disease, or medical claims. */
export function describeHealthCulturalFacts(palace: WebPalaceViewModel | undefined): string | undefined {
  if (!palace) return undefined;
  const marks = [palace.tuanTrung ? 'có Tuần Trung' : '', palace.trietLo ? 'có Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  if (palace.majorStars.length > 0) {
    const majors = palace.majorStars.map(formatStarLabel).join(', ');
    return `Cung Tật Ách nằm tại chi ${palace.branchVi}; chính tinh cư trực tiếp: ${majors}${markSuffix}. Đây chỉ là vị trí và tên sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
    return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu; sao mượn tham khảo từ cung đối chiếu: ${borrowed}${markSuffix}). Đây chỉ là vị trí dữ kiện trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu${markSuffix}). Đây chỉ là vị trí dữ kiện trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
}
