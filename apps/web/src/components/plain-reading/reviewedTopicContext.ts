import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebPalaceViewModel } from '../../types/viewModels';

type ContextReading = {
  summary: string;
  reading: string;
  sourceNoteVi: string;
};

const dacBranches = new Set([1, 5, 7, 11]);
const dacLabels = new Set(['D', 'Đắc', 'Đắc địa']);

/** The reviewed slice is deliberately limited to the four Đắc placements. */
export function hasPrimarySatPlacement(palace: WebPalaceViewModel): boolean {
  return (palace.branchIndex === 1 || palace.branchIndex === 7) &&
    [...palace.majorStars, ...palace.borrowedMajorStars].some((star) => star.name === 'Thất Sát');
}

export function hasReviewedTopicPlacement(palace: WebPalaceViewModel): boolean {
  return hasPrimarySatPlacement(palace) || (dacBranches.has(palace.branchIndex) &&
    [...palace.majorStars, ...palace.borrowedMajorStars].some((star) => star.name === 'Thiên Tướng'));
}

export function reviewedTopicContext(
  palace: WebPalaceViewModel,
  useTanBien: boolean,
): ContextReading | undefined {
  if (!hasPrimarySatPlacement(palace)) return thienTuongContext(palace, useTanBien);
  if (!useTanBien || palace.voChinhDieu || palace.tuanTrung || palace.trietLo ||
    palace.majorStars.some((star) => star.sihuaTransform) ||
    palace.minorStars.some((star) => star.sihuaTransform === 'Hóa Kỵ' || star.name === 'Hóa Kỵ' || star.name === 'Kình Dương')) return undefined;
  const sat = palace.majorStars.find((star) => star.name === 'Thất Sát');
  if (!dacLabels.has(sat?.brightness ?? '')) return undefined;

  // Đắc + Sửu/Mùi alone is not a sourced interpretation here:
  // use the catalogued exact Liêm Trinh–Thất Sát pairing only.
  const pair = matchDirectPairReading(palace);
  if (!pair || pair[1] !== 'Liêm Trinh' || pair[2] !== 'Thất Sát') return undefined;
  const career = palace.palaceName === 'Quan Lộc';
  if (!career && palace.palaceName !== 'Phu Thê') return undefined;
  return {
    summary: career
      ? 'Tiến nhanh trong nghề có thể đi cùng những lần đổi vai trò.'
      : 'Cam kết quá sớm có thể làm khác biệt khó dung hòa.',
    reading: pair[5],
    sourceNoteVi: 'Tử Vi Đẩu Số Tân Biên, phần II, mục ' + pair[4] +
      ': Liêm Trinh và Thất Sát cùng cung tại Sửu/Mùi. Đây là diễn ý, không phải lời sách.',
  };
}

function thienTuongContext(
  palace: WebPalaceViewModel,
  useTanBien: boolean,
): ContextReading | undefined {
  const [resident] = palace.majorStars;
  if (!useTanBien || !dacBranches.has(palace.branchIndex) || palace.majorStars.length !== 1 ||
    resident?.name !== 'Thiên Tướng' || !dacLabels.has(resident.brightness ?? '') ||
    palace.voChinhDieu || palace.tuanTrung || palace.trietLo || resident.sihuaTransform ||
    palace.minorStars.some((star) => star.sihuaTransform === 'Hóa Kỵ' ||
      star.name === 'Hóa Kỵ' || star.name === 'Kình Dương')) return undefined;

  // Tân Biên, phần II mục 3.11 (Đắc); phần II mục 8.11 & 14.11 (đơn thủ).
  // The prose below is a modern paraphrase, not a claim about life outcomes.
  if (palace.palaceName === 'Quan Lộc') {
    const suuMui = palace.branchIndex === 1 || palace.branchIndex === 7;
    return {
      summary: suuMui
        ? 'Công việc có thể thuận khi cần đảm nhiệm nhiều mặt.'
        : 'Thế mạnh nghề nghiệp nghiêng về kỹ thuật hoặc mỹ thuật.',
      reading: suuMui
        ? 'Cách đọc này nhấn vào khả năng đảm nhiệm nhiều mặt công việc và đường tiến thân có thể bớt trở ngại. Nó không bảo đảm chức vụ hay thăng tiến.'
        : 'Cách đọc này đặt trọng tâm vào công việc cần tay nghề kỹ thuật hoặc mỹ thuật, không xem mức độ nổi bật là thước đo duy nhất. Đó không phải một lời chọn nghề thay bạn.',
      sourceNoteVi: 'Tử Vi Đẩu Số Tân Biên, phần II, mục 8.11: Thiên Tướng đơn thủ tại ' +
        (suuMui ? 'Sửu/Mùi' : 'Tỵ/Hợi') + '. Độ Đắc đối chiếu phần II, mục 3.11. Đây là diễn ý, không phải lời sách.',
    };
  }
  if (palace.palaceName === 'Phu Thê') {
    return {
      summary: 'Điểm cần xem là khả năng hòa hợp trước khi cam kết.',
      reading: 'Ở chuyện gắn bó lâu dài, cách đọc này chú ý khả năng hòa hợp khi sống chung và nhịp cam kết. Không dùng nó để ấn định tuổi kết hôn hay tiên đoán xa cách.',
      sourceNoteVi: 'Tử Vi Đẩu Số Tân Biên, phần II, mục 14.11: Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi. Độ Đắc đối chiếu phần II, mục 3.11. Đây là diễn ý, không phải lời sách.',
    };
  }
  return undefined;
}
