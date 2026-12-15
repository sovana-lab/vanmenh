import type { WebBaziViewModel } from '../../types/viewModels';

const positions: Record<string, string> = { year: 'năm', month: 'tháng', day: 'ngày', hour: 'giờ' };
const branchKinds: Record<string, string> = {
  LUC_HAI: 'lục hại', LUC_XUNG: 'lục xung', TAM_HINH: 'tam hình', LUC_HOP: 'lục hợp',
  BAN_TAM_HOP: 'bán tam hợp', TAM_HOP: 'tam hợp', LUC_PHA: 'lục phá',
};

/** Report only mapped, recorded day-branch interactions; absence is not proof of none. */
export function relationshipSourceComparison(bazi: WebBaziViewModel | undefined, hasReviewedRelationship: boolean, hasHour: boolean): string | undefined {
  if (!hasHour || !hasReviewedRelationship || !bazi?.pillars || bazi.pillars.length !== 4) return undefined;
  const month = bazi.pillars[1];
  const day = bazi.pillars[2];
  if (month?.roleVi !== 'Tháng' || day?.roleVi !== 'Ngày' || !month.stemVi || !month.branchVi || !day.branchVi ||
      [month.stemVi, month.branchVi, day.branchVi].includes('—')) return undefined;
  const interactions = bazi.interactions?.branchInteractions?.flatMap(i => {
    const kind = branchKinds[i.kind];
    if (!kind || !i.positions.includes('day') || i.positions.length !== 2 ||
        i.branchesVi.length !== 2 || i.positions.some(p => !positions[p]) || i.branchesVi.some(b => !b || b === '—')) return [];
    return [`${kind} giữa chi ${positions[i.positions[0]!]} ${i.branchesVi[0]} và chi ${positions[i.positions[1]!]} ${i.branchesVi[1]}`];
  }) ?? [];
  const detail = interactions.length ? ` Theo tên gọi của Bát Tự, dữ liệu ghi nhận ${interactions.join('; ')}.` : '';
  return `Bát Tự có chi ngày ${day.branchVi} và trụ tháng ${month.stemVi} ${month.branchVi}.${detail} Cần xét cả bốn trụ và các tương tác; những dữ kiện này chưa đủ để luận riêng về quan hệ.`;
}
