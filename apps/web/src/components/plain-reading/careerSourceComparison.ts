import type { WebBaziViewModel } from '../../types/viewModels';

/** Observations only. The payload does not establish the classical pattern's full conditions. */
export function careerSourceComparison(bazi: WebBaziViewModel | undefined, hasReviewedCareer: boolean, hasHour: boolean): string {
  if (!hasHour || !hasReviewedCareer || !bazi?.pillars || bazi.pillars.length !== 4) {
    return 'Chưa đủ căn cứ độc lập để đối chiếu Bát Tự với phần công việc này.';
  }
  const [year, month, , hour] = bazi.pillars;
  const main = month?.hiddenStems?.[0];
  const an = [year, month, hour].find(p => p && (p.tenGodStemVi === 'Chính Ấn' || p.tenGodStemVi === 'Thiên Ấn'));
  if (month?.roleVi !== 'Tháng' || !month.branchVi || !main?.stemVi || main.tenGodVi !== 'Chính Quan' || !an?.stemVi || !an.roleVi) {
    return 'Chưa đủ căn cứ độc lập để đối chiếu Bát Tự với phần công việc này.';
  }
  return `Bát Tự ghi Chính Quan (${main.stemVi}) trong tàng can chính của chi tháng ${month.branchVi}, và ${an.tenGodStemVi} (${an.stemVi}) ở can trụ ${an.roleVi.toLowerCase()}. Theo cách xét nguyệt lệnh trong Tử Bình Chân Thuyên, phần Luận dụng thần và Luận dụng thần thành bại cứu ứng, cần xét phối hợp cả bốn trụ và các điều kiện phá cách. Những dữ kiện này chưa đủ để kết luận cách Quan–Ấn hay đối chiếu đồng thuận hoặc bất đồng với Tử Vi.`;
}
