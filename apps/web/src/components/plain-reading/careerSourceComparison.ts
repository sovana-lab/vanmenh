import type { WebBaziViewModel } from '../../types/viewModels';

/** Observations only. The payload does not establish the classical pattern's full conditions. */
export function careerSourceComparison(bazi: WebBaziViewModel | undefined, hasReviewedCareer: boolean, hasHour: boolean): string | undefined {
  if (!hasHour || !hasReviewedCareer || !bazi?.pillars || bazi.pillars.length !== 4) {
    return undefined;
  }
  const [year, month, , hour] = bazi.pillars;
  const main = month?.hiddenStems?.[0];
  const an = [year, month, hour].find(p => p && (p.tenGodStemVi === 'Chính Ấn' || p.tenGodStemVi === 'Thiên Ấn'));
  if (month?.roleVi !== 'Tháng' || !month.branchVi || !main?.stemVi || main.tenGodVi !== 'Chính Quan' || !an?.stemVi || !an.roleVi) {
    return undefined;
  }
  return `Bát Tự ghi Chính Quan (${main.stemVi}) trong tàng can chính của chi tháng ${month.branchVi}, và ${an.tenGodStemVi} (${an.stemVi}) ở can trụ ${an.roleVi.toLowerCase()}. Theo cách xét nguyệt lệnh trong Tử Bình Chân Thuyên, phần Luận dụng thần và Luận dụng thần thành bại cứu ứng, cần xét phối hợp cả bốn trụ và các điều kiện phá cách. Những dữ kiện này chưa đủ để kết luận cách Quan–Ấn hay đối chiếu đồng thuận hoặc bất đồng với Tử Vi.`;
}

/** When the narrow Quan–Ấn observation does not match, show month facts without inventing a career reading. */
export function careerMonthFacts(bazi: WebBaziViewModel | undefined, hasReviewedCareer: boolean, hasHour: boolean): string | undefined {
  if (!hasHour || !hasReviewedCareer || !bazi?.pillars || bazi.pillars.length !== 4) return undefined;
  const month = bazi.pillars[1];
  const main = month?.hiddenStems?.[0];
  if (month?.roleVi !== 'Tháng' || !month.stemVi || !month.branchVi || !main?.stemVi || !main.tenGodVi ||
      [month.stemVi, month.branchVi, main.stemVi, main.tenGodVi].includes('—')) return undefined;
  return `Bát Tự ghi trụ tháng ${month.stemVi} ${month.branchVi}, với tàng can chính ${main.stemVi} (${main.tenGodVi}). Theo Tử Bình Chân Thuyên, cần xét cả bốn trụ và các điều kiện phá cách; dữ kiện này chưa đủ để luận nghề hay kết luận hai hệ cùng xác nhận.`;
}
