import type { WebFullBundle } from '../../types/viewModels';

/** Source-bounded comparison of the active decade and annual minor period. */
export function annualScopeReading(bundle: WebFullBundle) {
  const sheet = bundle.activeSheet;
  const year = sheet.luuNienSummary;
  if (sheet.silo !== 'nam-phai' || sheet.isInvariantMasked || bundle.effectiveShichenBranch == null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY' || !year ||
      !Number.isInteger(year.targetYear) || year.activeDaiHanPalaceBranch == null) return undefined;
  const palaces = sheet.palacesByBranch;
  const decade = palaces.find(p => p.branchIndex === year.activeDaiHanPalaceBranch);
  const annual = palaces.find(p => p.branchIndex === year.tieuHanPalaceBranch);
  if (!decade?.palaceName || !annual?.palaceName) return undefined;
  const topic = (name: string) => name === 'Quan Lộc' ? 'công việc (cung Quan Lộc)' : `chủ đề cung ${name}`;
  const reading = decade.branchIndex === annual.branchIndex
    ? `Năm ${year.targetYear}, đại hạn và tiểu hạn cùng ở cung ${annual.palaceName}: ${topic(annual.palaceName)} được xem ở cả tầng dài hạn và tầng của năm.`
    : `Năm ${year.targetYear}, đại hạn đặt nền dài hạn ở ${topic(decade.palaceName)}; tiểu hạn năm hướng việc xem vào ${topic(annual.palaceName)}.`;
  return { reading: `${reading} Đây là phạm vi cần xem, chưa kết luận sự việc sẽ xảy ra.`,
    source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 1.1–1.2: xét hạn trong phạm vi cung nhập hạn. Đây là diễn ý.' };
}
