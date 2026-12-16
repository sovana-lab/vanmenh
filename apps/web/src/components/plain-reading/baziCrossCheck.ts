import {
  evaluateBaziAnnual,
  evaluateBaziSelf,
  evaluateBaziWealth,
  evaluateCungThongDieuHau,
} from '../../../../../shared/baziZbzqEvaluators';
import type { WebBaziViewModel, WebFullBundle } from '../../types/viewModels';
import type { AnnualFocusNote } from './annualFocusReadings';
import type { GroundedReadingNote } from './groundedNote';
import type { menhThanReading } from './menhThanReading';
import type { PlainLifeCard } from './plainVietnameseTranslator';
import type { selfSourceReading } from './selfSourceReading';
import type { WealthSourceReading } from './wealthSourceReadings';

export type IndependentDirection = 'steady' | 'friction' | 'undetermined';
export type CrossCheckVerdict = 'cung_huong' | 'khac_huong' | 'thieu_can_cu';

export interface IndependentCrossCheck {
  verdict: CrossCheckVerdict;
  verdictLabelVi: string;
  tuviDirection: IndependentDirection;
  baziDirection: IndependentDirection;
  baziSummaryVi: string;
  comparisonSummaryVi: string;
  practicalShiftVi: string;
  baziSourceVi: string;
  flipConditionVi: string;
  dieuHauNoteVi?: string;
  dieuHauSourceVi?: string;
}

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const LUC_HOP = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const HAI_PAIRS = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
const PHA_PAIRS = new Set(['0-9', '3-6', '2-11', '5-8', '1-4', '7-10']);
const SELF_HINH = new Set([4, 6, 9, 11]);
const STEM_HOP = new Set([
  'Giáp-Kỷ', 'Kỷ-Giáp', 'Ất-Canh', 'Canh-Ất', 'Bính-Tân',
  'Tân-Bính', 'Đinh-Nhâm', 'Nhâm-Đinh', 'Mậu-Quý', 'Quý-Mậu',
]);

function branchIdx(branchVi: string): number {
  return BRANCHES.indexOf(branchVi as (typeof BRANCHES)[number]);
}

function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

interface BranchHitAnalysis {
  definiteHarm: boolean;
  partialTamHinh: boolean;
  hasHop: boolean;
  hasHaiOrPha: boolean;
  harmLabels: string[];
  hopLabels: string[];
}

/**
 * Computes branch interactions directly from the 4 pillars without assuming
 * an external interaction catalog is populated.
 */
function analyzeBranchHits(pillars: WebBaziViewModel['pillars'], targetIdx: 1 | 2): BranchHitAnalysis {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[targetIdx]!;
  const tIdx = branchIdx(target);
  if (tIdx < 0) {
    return { definiteHarm: false, partialTamHinh: false, hasHop: false, hasHaiOrPha: false, harmLabels: [], hopLabels: [] };
  }
  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  let hasHaiOrPha = false;

  for (let i = 0; i < 4; i++) {
    if (i === targetIdx) continue;
    const other = all[i]!;
    const oIdx = branchIdx(other);
    if (oIdx < 0) continue;
    const pk = pairKey(tIdx, oIdx);
    if (Math.abs(tIdx - oIdx) === 6) harmLabels.push(`lục xung giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    if ((target === 'Tý' && other === 'Mão') || (target === 'Mão' && other === 'Tý')) {
      harmLabels.push(`tương hình Tý–Mão giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if (tIdx === oIdx && SELF_HINH.has(tIdx)) {
      harmLabels.push(`tự hình ${target}–${other} giữa chi ${roles[targetIdx]} và chi ${roles[i]}`);
    }
    if (LUC_HOP.has(pk)) hopLabels.push(`lục hợp ${target}–${other}`);
    else if (tIdx !== oIdx && tIdx % 4 === oIdx % 4) hopLabels.push(`bán tam hợp ${target}–${other}`);
    if (HAI_PAIRS.has(pk) || PHA_PAIRS.has(pk)) hasHaiOrPha = true;
  }

  const fullDanTyThan = ['Dần', 'Tỵ', 'Thân'].includes(target) && ['Dần', 'Tỵ', 'Thân'].every((b) => set.has(b));
  const fullSuuTuatMui = ['Sửu', 'Tuất', 'Mùi'].includes(target) && ['Sửu', 'Tuất', 'Mùi'].every((b) => set.has(b));
  if (fullDanTyThan) harmLabels.push('tam hình đủ bộ Dần–Tỵ–Thân');
  if (fullSuuTuatMui) harmLabels.push('tam hình đủ bộ Sửu–Tuất–Mùi');

  const partialTamHinh = !fullDanTyThan && !fullSuuTuatMui && (
    (target === 'Dần' && set.has('Tỵ')) ||
    (target === 'Tỵ' && (set.has('Dần') || set.has('Thân'))) ||
    (target === 'Thân' && set.has('Tỵ')) ||
    (target === 'Sửu' && set.has('Tuất')) ||
    (target === 'Tuất' && (set.has('Sửu') || set.has('Mùi'))) ||
    (target === 'Mùi' && set.has('Tuất'))
  );

  return {
    definiteHarm: harmLabels.length > 0,
    partialTamHinh,
    hasHop: hopLabels.length > 0,
    hasHaiOrPha,
    harmLabels,
    hopLabels,
  };
}

function validFourPillars(bazi: WebBaziViewModel | undefined): bazi is WebBaziViewModel {
  if (!bazi?.pillars || bazi.pillars.length !== 4) return false;
  return bazi.pillars.every(
    (p) => p && p.stemVi && p.branchVi && p.stemVi !== '—' && p.branchVi !== '—' && branchIdx(p.branchVi) >= 0,
  );
}

/** Independent Bát Tự career evaluation strictly grounded in Tử Bình Chân Thuyên (never Tân Biên). */
function evaluateBaziCareer(bazi: WebBaziViewModel): {
  direction: IndependentDirection;
  summaryVi: string;
  anchorVi: string;
  sourceVi: string;
  flipVi: string;
} {
  const [yr, mo, , hr] = bazi.pillars;
  const main = mo.hiddenStems?.[0];
  const baseSource = 'Tử Bình Chân Thuyên, mục Luận dụng thần, Luận dụng thần thành bại cứu ứng và Luận hình xung hội hợp giải pháp.';
  const baseFlip = 'Điều kiện đổi nhận định Bát Tự: nếu chi tháng chuyển sang gặp hình/xung không có hợp giải, hoặc can lộ xuất hiện thập thần khắc phá/cứu ứng, thì trạng thái thành–bại của cách cục sẽ đổi.';

  if (!main?.stemVi || !main.tenGodVi) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự chưa đủ dữ kiện tàng can nguyệt lệnh tại trụ tháng ${mo.stemVi} ${mo.branchVi} để xác lập cách cục.`,
      anchorVi: `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const god = main.tenGodVi;
  const baseAnchor = `trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god})`;

  // Complex clash + combine or partial tam hình: abstain honestly per L86-94
  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) {
    const hasHarmAndHop = mh.definiteHarm && mh.hasHop && Boolean(mh.hopLabels[0]);
    const detail = hasHarmAndHop
      ? `có cả yếu tố xung/hình (${mh.harmLabels[0]}) lẫn hội hợp (${mh.hopLabels[0]}) cùng chạm chi tháng ${mo.branchVi}`
      : mh.definiteHarm && mh.harmLabels[0]
        ? `có đồng thời xung/hình (${mh.harmLabels[0]}) và bán hình phức tạp cùng chạm chi tháng ${mo.branchVi}`
        : `có yếu tố bán hình hoặc tương tác phức tạp chạm chi tháng ${mo.branchVi}`;
    const anchorSuffix = hasHarmAndHop
      ? `${mh.harmLabels[0]} xen ${mh.hopLabels[0]}`
      : mh.definiteHarm && mh.harmLabels[0]
        ? `${mh.harmLabels[0]} kèm bán hình`
        : 'bán hình chạm chi tháng';
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự (trụ tháng ${mo.stemVi} ${mo.branchVi}, bản khí ${main.stemVi} · ${god}) ${detail}. Theo phép giải xung/hình trong Tử Bình Chân Thuyên, cần xét sâu thứ tự vị trí và sức cứu giải; dữ kiện hiện tại chưa đủ chốt một hướng nghề độc lập.`,
      anchorVi: `${baseAnchor}, ${anchorSuffix}`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Kiến Lộc / Nguyệt Kiếp (L104) or Dụng thần biến hóa (L120-128)
  if (god === 'Tỷ Kiên' || god === 'Kiếp Tài') {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự rơi vào nhóm nguyệt lệnh ${god} (${mo.branchVi}, bản khí ${main.stemVi}); theo Tử Bình Chân Thuyên (mục Luận dụng thần), cần tìm dụng thần phối ngoài nguyệt lệnh nên chưa chốt một hướng nghề đơn tuyến.`,
      anchorVi: baseAnchor,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  const mainExposed = exposed.some((p) => p.stemVi === main.stemVi);
  const secondaryExposed = mo.hiddenStems.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secondaryExposed) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có tàng can phụ của chi tháng ${mo.branchVi} thấu can trong khi bản khí ${main.stemVi} (${god}) không thấu — thuộc diện dụng thần biến hóa, chưa đủ tiền đề đơn giản để chốt một chiều nghề.`,
      anchorVi: `${baseAnchor}, tàng can phụ thấu can`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Unresolved definite hình/xung on month command (L94, L110)
  if (mh.definiteHarm && !mh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${mo.branchVi} (${main.stemVi} · ${god}) làm gốc cách cục, nhưng gặp ${mh.harmLabels[0]} mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, hình/xung trực tiếp vào nguyệt lệnh là yếu tố phá cách gây trắc trở và biến động nhịp công việc.`,
      anchorVi: `${baseAnchor} gặp ${mh.harmLabels[0]}`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Pattern-specific thành / bại checks (L108-114)
  if (god === 'Chính Quan') {
    const quanStems = exposed.filter((p) => p.tenGodStemVi === 'Chính Quan').map((p) => p.stemVi);
    const quanBound = quanStems.some((s) => exposed.some((p) => STEM_HOP.has(`${s}-${p.stemVi}`)));
    if (hasGod('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) gặp Thương Quan lộ can mà thiếu Ấn cứu ứng; theo Luận dụng thần thành bại cứu ứng, đây là thế dễ va chạm trật tự và tạo trắc trở trong đường nghề.`,
        anchorVi: `${baseAnchor} gặp Thương Quan lộ can thiếu Ấn`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (!quanBound && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) {
      const support = exposed.filter((p) => ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(p.tenGodStemVi))
        .map((p) => `${p.tenGodStemVi} (${p.stemVi})`).join(', ');
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) có ${support} trợ hộ trên thiên can, không hỗn Thất Sát, không gặp Thương Quan phá và không bị hình/xung chi tháng — đủ điều kiện thành cách thiên về trật tự, vai trò rõ ràng và ổn định.`,
        anchorVi: `${baseAnchor} có ${support} trợ hộ`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  if (god === 'Chính Ấn' || god === 'Thiên Ấn') {
    if (bazi.strengthClass === 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Tỷ Kiên', 'Kiếp Tài')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) trong thế Thân Nhược lại gặp Tài tinh lộ can mà thiếu Tỷ/Kiếp cứu ứng (Ấn khinh phùng Tài); theo Tử Bình Chân Thuyên, nền nâng đỡ dễ bị phân tán và tạo trắc trở nhịp công việc.`,
        anchorVi: `${baseAnchor} thế Thân Nhược gặp Tài lộ thiếu Tỷ/Kiếp`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (hasGod('Chính Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) gặp Chính Quan lộ can (Quan–Ấn tương sinh), không bị Tài lộ khắc Ấn, không hỗn Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề có nền tảng và trật tự rõ.`,
        anchorVi: `${baseAnchor} phối Chính Quan lộ can`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  if (god === 'Chính Tài' || god === 'Thiên Tài') {
    if (hasGod('Thất Sát') && !hasGod('Thực Thần')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) lộ Thất Sát không có Thực Thần chế phục (Tài thấu Thất Sát); theo Tử Bình Chân Thuyên, cách cục bị phá và công việc dễ chịu áp lực lớn.`,
        anchorVi: `${baseAnchor} lộ Thất Sát thiếu Thực Thần chế`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && !hasGod('Thất Sát') &&
        ((hasGod('Chính Quan') && !hasGod('Thương Quan')) || (hasGod('Thực Thần') && !hasGod('Kiếp Tài')))) {
      const mode = hasGod('Chính Quan') ? 'Tài vượng sinh Quan' : 'Tài phùng Thực sinh';
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) đủ thế ${mode}, không bị Thất Sát phá cách hay hình/xung chi tháng — nghiêng về hướng công việc thực tế, có chỗ dựa ổn định.`,
        anchorVi: `${baseAnchor} đủ thế ${mode}`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  if (god === 'Thực Thần') {
    if (hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) gặp Thiên Ấn lộ can thiếu Tài chế hóa (Thực Thần phùng Kiêu) — nguồn xếp vào thế dễ gặp trở ngại và đứt nhịp công việc.`,
        anchorVi: `${baseAnchor} gặp Thiên Ấn lộ can thiếu Tài`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thiên Ấn', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) phối Tài lộ can (Thực Thần sinh Tài), không gặp Kiêu hay Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề bền nhịp dựa trên năng lực chuyên môn.`,
        anchorVi: `${baseAnchor} phối Tài lộ can`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  if (god === 'Thất Sát') {
    if (hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thực Thần', 'Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'friction',
        summaryVi: `Bát Tự nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Tài tinh lộ can mà không có Thực Thần hay Ấn chế hóa (Thất Sát phùng Tài vô chế) — nghiêng về áp lực và biến động cao trong công việc.`,
        anchorVi: `${baseAnchor} gặp Tài lộ vô chế`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Thực Thần') && !hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Thực Thần chế phục trong thế thân đủ sức, không bị Tài hay Ấn làm loạn cục — nghiêng về năng lực kiểm soát việc khó có kỷ luật.`,
        anchorVi: `${baseAnchor} có Thực Thần chế phục`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có trụ tháng ${mo.stemVi} ${mo.branchVi} (bản khí ${main.stemVi} · ${god}), nhưng tổ hợp bốn trụ hiện chưa rơi vào nhánh thành cách hay bại cách dứt khoát trong Tử Bình Chân Thuyên.`,
    anchorVi: baseAnchor,
    sourceVi: baseSource,
    flipVi: baseFlip,
  };
}

/** Independent Bát Tự relationship evaluation strictly grounded in Tử Bình Chân Thuyên: Luận thê tử (L294-298). */
function evaluateBaziRelationship(bazi: WebBaziViewModel): {
  direction: IndependentDirection;
  summaryVi: string;
  anchorVi: string;
  sourceVi: string;
  flipVi: string;
} {
  const [yr, mo, dy, hr] = bazi.pillars;
  const dh = analyzeBranchHits(bazi.pillars, 2);
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const baseSource = 'Tử Bình Chân Thuyên, mục Luận thê tử (xét cung phối ngẫu ở chi ngày phối với nguyệt lệnh và hình/xung) và mục Luận hình xung hội hợp giải pháp.';
  const baseFlip = 'Điều kiện đổi nhận định Bát Tự: nếu chi ngày có hội hợp giải xung/hình, hoặc tương quan giữa chi ngày và dụng thần nguyệt lệnh thay đổi theo giờ sinh, thì hướng nhận định này sẽ đổi.';

  // 1. Direct unresolved hình/xung hitting spouse palace (day branch) — L298 "坐下刑冲"
  if (dh.definiteHarm && !dh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự ghi nhận ${dh.harmLabels[0]} tác động trực tiếp vào cung phối ngẫu (chi ngày ${dy.branchVi}) mà không có lục hợp/tam hợp giải trừ; theo Luận thê tử, tọa hạ hình xung là tín hiệu dễ nảy sinh va chạm hoặc trắc trở trong đời sống chung (không dự báo chia ly).`,
      anchorVi: `chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]}`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  if ((dh.definiteHarm && dh.hasHop) || dh.partialTamHinh || dh.hasHaiOrPha || mh.definiteHarm || mh.partialTamHinh) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} kèm tương tác phức hợp (hội hợp xen xung/hình hoặc hại/phá); theo Tử Bình Chân Thuyên, chưa đủ cơ sở chốt một chiều thuận hay nghịch cho cung phối ngẫu.`,
      anchorVi: `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} có tương tác phức hợp`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // 2. Calm spouse palace evaluated against nguyệt lệnh dụng thần — L294 "以月令用神配成喜忌"
  const moMain = mo.hiddenStems?.[0];
  const dyMain = dy.hiddenStems?.[0];
  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const moGod = moMain?.tenGodVi;
  const dyGod = dyMain?.tenGodVi;

  if (!moGod || !dyGod) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự thiếu dữ kiện tàng can chính tại chi tháng ${mo.branchVi} hoặc chi ngày ${dy.branchVi} để xét tương quan cung phối ngẫu với nguyệt lệnh.`,
      anchorVi: `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi}`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  const pairAnchor = `chi ngày ${dy.branchVi} (${dyGod}) phối nguyệt lệnh ${mo.branchVi} (${moGod})`;

  const mainExposed = exposed.some((p) => p.stemVi === moMain.stemVi);
  const secExposed = mo.hiddenStems.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secExposed) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} biến hóa qua tàng can phụ thấu can nên chưa đủ tiền đề trực tiếp để đối chiếu chi ngày ${dy.branchVi} (${dyGod}) theo một cách cố định.`,
      anchorVi: `${pairAnchor}, nguyệt lệnh biến hóa`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Supportive pairs from L294
  if ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && ['Thực Thần', 'Thương Quan', 'Chính Quan'].includes(dyGod) && !hasGod('Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ sinh/bảo hộ dụng thần và không bị hình/xung/phá/hại; theo Luận thê tử, đây là thế tương trợ thuận nhịp (không gán tốt/xấu cố định cho từng thập thần).`,
      anchorVi: pairAnchor,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Chính Quan' && ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(dyGod) && !hasGod('Thương Quan', 'Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ hộ Chính Quan, không hình/xung/phá/hại và không Thương Quan lộ phá — nghiêng về thế tương trợ ổn định.`,
      anchorVi: pairAnchor,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && dyGod === 'Chính Quan' && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Chính Quan tương sinh Ấn, không bị Tài lộ phá Ấn và không bị hình/xung/phá/hại — theo Luận thê tử, đây là thế cung phối ngẫu trợ lực cho toàn cục.`,
      anchorVi: pairAnchor,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Thất Sát' && ['Thực Thần', 'Thương Quan'].includes(dyGod) && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Thất Sát (${mo.branchVi}), chi ngày ${dy.branchVi} mang bản khí ${dyGod} có vai trò chế phục Sát và không bị hình/xung/phá/hại; theo Luận thê tử, trường hợp này cung phối ngẫu đứng vai trò hỗ trợ tích cực.`,
      anchorVi: pairAnchor,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Clashing pairs from L294 ("妻宫坐财吉也，而印逢之，反为不美"; "妻宫坐官吉也，而伤官逢之，岂能顺意")
  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && ['Chính Tài', 'Thiên Tài'].includes(dyGod)) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} tương khắc dụng thần Ấn; theo Luận thê tử, thế khắc dụng thần ở chi ngày dễ tạo lệch nhịp cần dung hòa.`,
      anchorVi: `${pairAnchor} (khắc dụng thần Ấn)`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Chính Quan' && dyGod === 'Thương Quan') {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Thương Quan tương khắc Chính Quan; theo Luận thê tử, đây là điểm dễ sinh bất đồng khi chung sống.`,
      anchorVi: `${pairAnchor} (Thương Quan khắc Chính Quan)`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} (${moGod}) và chi ngày ${dy.branchVi} (${dyGod}) không hình/xung trực tiếp, nhưng không rơi vào cặp tương trợ hay tương khắc dứt khoát nêu tại mục Luận thê tử; chưa đủ căn cứ chốt hướng riêng về quan hệ.`,
    anchorVi: pairAnchor,
    sourceVi: baseSource,
    flipVi: baseFlip,
  };
}

function hasSectionRef(sourceText: string, section: string): boolean {
  const escaped = section.replace(/\./g, '\\.');
  return new RegExp(`mục\\s+${escaped}(?!\\d|\\.\\d)`).test(sourceText);
}

function describeTuViAnchor(
  bundle: WebFullBundle,
  palaceName: 'Quan Lộc' | 'Phu Thê',
  notes: readonly GroundedReadingNote[],
): string {
  const palace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName);
  if (!palace) return `cung ${palaceName}`;
  const starNames = palace.majorStars.length > 0
    ? palace.majorStars.map((s) => s.name).join(' – ')
    : [...new Set(notes.filter((n) => n.palace === palaceName).map((n) => n.term))].join(', ');
  return starNames
    ? `cung ${palaceName} tại chi ${palace.branchVi} (${starNames})`
    : `cung ${palaceName} tại chi ${palace.branchVi}`;
}

function classifyTuViCareer(
  reviewedCard: PlainLifeCard | undefined,
  notes: readonly GroundedReadingNote[],
): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  const cardSource = reviewedCard?.scholarlyBasis.sourceNoteVi ?? '';
  if (hasSectionRef(cardSource, '8.11')) dirs.add('steady');
  if (hasSectionRef(cardSource, '8.2')) dirs.add('friction');

  for (const n of notes) {
    if (n.palace !== 'Quan Lộc') continue;
    if (n.direction !== undefined) {
      if (n.direction !== 'undetermined') dirs.add(n.direction);
      continue;
    }
    if (n.section === '8.11') {
      dirs.add(n.condition.includes('Hãm') ? 'friction' : 'steady');
    } else if (n.section === '8.13') {
      dirs.add(n.condition.includes('Dần') || n.condition.includes('Thân') ? 'steady' : 'friction');
    } else if (n.section === '8.19') {
      dirs.add(n.condition.includes('Thái Dương và Thái Âm') ? 'steady' : 'friction');
    } else if (n.section === '8.1') {
      dirs.add(n.term.includes('Phá Quân') ? 'friction' : 'steady');
    } else if (n.section === '8.2') {
      if (n.term === 'Liêm Trinh' || n.term === 'Liêm Trinh – Thiên Phủ') dirs.add('steady');
    } else if (n.section === '8.3') {
      if (
        (n.term === 'Thiên Đồng – Thái Âm' && n.condition.includes('Tý')) ||
        n.term === 'Thiên Đồng – Thiên Lương'
      ) {
        dirs.add('steady');
      } else if (n.term === 'Thiên Đồng – Cự Môn') {
        dirs.add('friction');
      }
    } else if (n.section === '8.4') {
      if (!n.term.includes('Phá Quân') && !n.condition.includes('Hãm')) dirs.add('steady');
    } else if (n.section === '8.5') {
      if (
        (n.term === 'Thái Dương – Cự Môn' && n.condition.includes('Dần')) ||
        (n.term === 'Thái Dương – Thiên Lương' && n.condition.includes('Mão'))
      ) {
        dirs.add('steady');
      } else if (n.term === 'Thái Dương – Thái Âm' && n.condition.includes('không Tuần/Triệt')) {
        dirs.add('friction');
      }
    } else if (n.section === '8.6') {
      if (
        !/Hãm|Dần|Hợi|Tý|Sửu/.test(n.condition) &&
        !n.term.includes('Thái Âm') &&
        !n.term.includes('Cự Môn')
      ) {
        dirs.add('steady');
      }
    } else if (n.section === '8.12') {
      if (!/Hãm|Tỵ|Hợi/.test(n.condition)) dirs.add('steady');
    } else if (['8.7', '8.15', '8.17', '8.18', '8.20', '8.23', '8.30', '8.34'].includes(n.section)) {
      dirs.add('steady');
    } else if (n.section === '8.32') {
      dirs.add('friction');
    }
    // 8.3 solo, 8.22 (Thiên Mã), 8.39 (Bạch Hổ–Tấu Thư) are scope/mobility cues, not steady/friction polarity.
  }

  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

function classifyTuViRelationship(
  reviewedCard: PlainLifeCard | undefined,
  notes: readonly GroundedReadingNote[],
): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  const cardSource = reviewedCard?.scholarlyBasis.sourceNoteVi ?? '';
  const cardStars = reviewedCard?.scholarlyBasis.majorStarsLabel ?? '';
  if (hasSectionRef(cardSource, '14.7') || (hasSectionRef(cardSource, '14.6') && cardStars.includes('Thiên Lương'))) {
    dirs.add('steady');
  } else if (
    hasSectionRef(cardSource, '14.1') ||
    hasSectionRef(cardSource, '14.2') ||
    hasSectionRef(cardSource, '14.4') ||
    (hasSectionRef(cardSource, '14.6') && cardStars.includes('Cự Môn'))
  ) {
    dirs.add('friction');
  }

  for (const n of notes) {
    if (n.palace !== 'Phu Thê') continue;
    if (['14.8', '14.16', '14.28', '14.48'].includes(n.section)) {
      dirs.add('steady');
    } else if (['14.11', '14.13', '14.22', '14.25'].includes(n.section)) {
      dirs.add('friction');
    } else if (n.section === '14.1') {
      if (n.term === 'Tử Vi – Tham Lang') dirs.add('friction');
    } else if (n.section === '14.2') {
      if (n.term === 'Liêm Trinh – Thiên Phủ') dirs.add('steady');
      else if (n.term === 'Liêm Trinh – Phá Quân') dirs.add('friction');
    } else if (n.section === '14.3') {
      if (n.term === 'Thiên Đồng – Thiên Lương' || (n.term === 'Thiên Đồng – Thái Âm' && n.condition.includes('Tý'))) {
        dirs.add('steady');
      } else if (
        (n.term === 'Thiên Đồng' && n.condition.includes('Dậu')) ||
        (n.term === 'Thiên Đồng – Thái Âm' && n.condition.includes('Ngọ')) ||
        n.term === 'Thiên Đồng – Cự Môn'
      ) {
        dirs.add('friction');
      }
    } else if (n.section === '14.5') {
      if (n.term === 'Thái Dương – Cự Môn' && n.condition.includes('Thân')) dirs.add('friction');
    } else if (n.section === '14.6') {
      if (n.term === 'Thiên Cơ – Thái Âm' && n.condition.includes('Thân')) dirs.add('steady');
      else if (n.term === 'Thiên Cơ – Thái Âm' && n.condition.includes('Dần')) dirs.add('friction');
    } else if (n.section === '14.12') {
      if (n.term === 'Thái Dương – Thiên Lương' && n.condition.includes('Mão')) dirs.add('steady');
      else if (n.term === 'Thái Dương – Thiên Lương' && n.condition.includes('Dậu')) dirs.add('friction');
    }
    // 14.3 Mão/Tỵ, 14.23, 14.24, 14.26, 14.36 are pacing/meeting cues rather than pure harmony/friction verdicts.
  }

  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

function buildPracticalShift(
  topic: 'nghe' | 'tinh-cam',
  verdict: CrossCheckVerdict,
  tuviDirection: IndependentDirection,
  tuviAnchor: string,
  baziAnchor: string,
): string {
  if (topic === 'nghe') {
    if (verdict === 'cung_huong') {
      return tuviDirection === 'steady'
        ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập cùng hướng ổn định, phần gợi ý ưu tiên giữ kỷ luật chuyên môn và tích lũy theo cấu trúc dài hạn thay vì tách nhỏ mục tiêu quá sớm; vẫn xem đây là sự đồng quy giữa hai khung tham chiếu, không bảo đảm kết quả.`
        : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập lưu ý tín hiệu trắc trở, phần gợi ý đặt nặng kiểm soát biên độ rủi ro, chia nhỏ cam kết nghề nghiệp và chừa phương án dự phòng trước bước ngoặt thay vì tăng tốc đơn tuyến.`;
    }
    if (verdict === 'khac_huong') {
      return tuviDirection === 'steady'
        ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về nền tổ chức ổn định nhưng Bát Tự (${baziAnchor}) ghi nhận điểm phá cách hoặc hình/xung ở nguyệt lệnh, nên phần gợi ý hạ nhịp các cam kết nghề khó đảo ngược và kiểm chứng độ bền thực tế trước khi mở rộng quy mô thay vì dựa trọn vào chiều thuận của Tử Vi.`
        : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý nhịp lên xuống nhưng Bát Tự (${baziAnchor}) lại cho thấy nguyệt lệnh thành cách có trật tự, nên phần gợi ý không thu hẹp hoàn toàn cơ hội mà thử nghiệm theo từng chặng ngắn có mốc rà soát rõ để dung hòa hai tín hiệu trái chiều.`;
    }
    return `Tác động tới gợi ý thực hành: Bát Tự (${baziAnchor}) và Tử Vi (${tuviAnchor}) chưa hội đủ điều kiện đối chiếu đơn chiều trên câu hỏi nghề này, nên giữ nguyên gợi ý theo đúng điều kiện của phần Tử Vi đã nêu và đọc riêng dữ kiện Bát Tự mà không tự cộng dồn hay triệt tiêu.`;
  }

  if (verdict === 'cung_huong') {
    return tuviDirection === 'steady'
      ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập cùng hướng tương trợ, phần gợi ý tập trung duy trì nhịp trao đổi minh bạch và nuôi dưỡng điểm chung bền vững thay vì dè chừng thái quá; vẫn giữ ranh giới tham khảo, không bảo đảm kết cục quan hệ.`
      : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập lưu ý nguy cơ va chạm, phần gợi ý ưu tiên làm chậm nhịp cam kết lớn và thống nhất nguyên tắc xử lý bất đồng từ sớm trước khi gộp quyết định sống chung.`;
  }
  if (verdict === 'khac_huong') {
    return tuviDirection === 'steady'
      ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về khả năng tìm tiếng nói chung nhưng Bát Tự (${baziAnchor}) ghi nhận hình/xung hoặc lệch nhịp tại cung phối ngẫu, nên phần gợi ý không mặc định mọi khâu sinh hoạt đều êm xuôi mà trì hoãn cam kết khó đảo ngược cho tới khi hai bên kiểm chứng cách giải quyết mâu thuẫn thực tế.`
      : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý dễ bất đồng nhưng Bát Tự (${baziAnchor}) lại cho thấy cung phối ngẫu yên ổn và trợ dụng thần, nên phần gợi ý tránh kết luận bi quan một chiều mà tách rõ điểm dễ cọ xát để đối thoại có ranh giới thay vì đóng lại khả năng đồng hành.`;
  }
  return `Tác động tới gợi ý thực hành: Bát Tự (${baziAnchor}) và Tử Vi (${tuviAnchor}) chưa đủ căn cứ chốt cùng hướng hay khác hướng trên câu hỏi tình cảm này, nên giữ nguyên phạm vi gợi ý theo điều kiện cụ thể của Tử Vi và đọc tách biệt dữ kiện Bát Tự, không tự suy ra đồng thuận.`;
}

function synthesizeVerdict(
  topic: 'nghe' | 'tinh-cam',
  tuviDirection: IndependentDirection,
  baziDirection: IndependentDirection,
  tuviAnchor: string,
  baziAnchor: string,
): { verdict: CrossCheckVerdict; verdictLabelVi: string; comparisonSummaryVi: string; practicalShiftVi: string } {
  if (tuviDirection === 'undetermined' || baziDirection === 'undetermined') {
    const why = tuviDirection === 'undetermined' && baziDirection === 'undetermined'
      ? 'Cả Tử Vi lẫn Bát Tự hiện chưa hội đủ điều kiện đơn chiều trên cùng câu hỏi này.'
      : tuviDirection === 'undetermined'
        ? 'Phần Tử Vi hiện chỉ nêu yếu tố định hướng/nhịp độ hoặc có tín hiệu đan xen, chưa đủ để chốt cùng hướng hay khác hướng với Bát Tự.'
        : 'Phần Bát Tự hiện chưa đủ điều kiện thành cách hay phá cách dứt khoát theo Tử Bình Chân Thuyên để đối chiếu cùng hướng hay khác hướng với Tử Vi.';
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: 'Thiếu căn cứ để đối chiếu hai hệ',
      comparisonSummaryVi: `${why} Giữ riêng từng dữ kiện, không tự gán đồng thuận.`,
      practicalShiftVi: buildPracticalShift(topic, 'thieu_can_cu', tuviDirection, tuviAnchor, baziAnchor),
    };
  }

  if (tuviDirection === baziDirection) {
    const shared = topic === 'nghe'
      ? tuviDirection === 'steady'
        ? 'cả Tử Vi (cung Quan Lộc) lẫn Bát Tự (nguyệt lệnh – bốn trụ) đều độc lập nghiêng về hướng đường nghề có nền tổ chức và điểm tựa rõ ràng'
        : 'cả Tử Vi (cung Quan Lộc) lẫn Bát Tự (nguyệt lệnh – bốn trụ) đều độc lập lưu ý yếu tố trắc trở, biến động hoặc áp lực cần kiểm soát trong đường nghề'
      : tuviDirection === 'steady'
        ? 'cả Tử Vi (cung Phu Thê) lẫn Bát Tự (cung phối ngẫu – nguyệt lệnh) đều độc lập nghiêng về hướng thuận nhịp và có điểm tương trợ'
        : 'cả Tử Vi (cung Phu Thê) lẫn Bát Tự (cung phối ngẫu – nguyệt lệnh) đều độc lập lưu ý điểm dễ phát sinh va chạm, cần chú ý cách dung hòa';
    return {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng giữa Tử Vi và Bát Tự',
      comparisonSummaryVi: `Đối chiếu độc lập trên cùng câu hỏi cho thấy ${shared}. Đây là sự tương đồng giữa hai khung tham chiếu cổ điển, không phải dự báo chắc chắn hay nhãn tốt/xấu cố định.`,
      practicalShiftVi: buildPracticalShift(topic, 'cung_huong', tuviDirection, tuviAnchor, baziAnchor),
    };
  }

  const diff = topic === 'nghe'
    ? tuviDirection === 'steady'
      ? 'Tử Vi tại cung Quan Lộc nghiêng về nền tổ chức/chuyên môn ổn định, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận yếu tố phá cách hoặc hình/xung ở nguyệt lệnh cần dè chừng nhịp biến động'
      : 'Tử Vi tại cung Quan Lộc lưu ý nhịp lên xuống hoặc trắc trở, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy cách cục nguyệt lệnh thành cách có trật tự và chỗ dựa'
    : tuviDirection === 'steady'
      ? 'Tử Vi tại cung Phu Thê nghiêng về khả năng tìm tiếng nói chung, trong khi Bát Tự lại ghi nhận tương tác hình/xung hoặc khắc dụng thần ở chi ngày cần chú ý dung hòa'
      : 'Tử Vi tại cung Phu Thê lưu ý dễ nảy sinh bất đồng, trong khi Bát Tự lại ghi nhận cung phối ngẫu ở chi ngày yên ổn và trợ lực cho dụng thần nguyệt lệnh';
  return {
    verdict: 'khac_huong',
    verdictLabelVi: 'Khác hướng giữa Tử Vi và Bát Tự',
    comparisonSummaryVi: `Hai hệ cho hai góc nhìn khác nhau trên cùng câu hỏi: ${diff}. Không gộp thành một điểm trung bình; nên đọc song song cả hai điều kiện nguồn.`,
    practicalShiftVi: buildPracticalShift(topic, 'khac_huong', tuviDirection, tuviAnchor, baziAnchor),
  };
}

export function evaluateCareerCrossCheck(
  bundle: WebFullBundle,
  reviewedCard: PlainLifeCard | undefined,
  notes: readonly GroundedReadingNote[],
  hasHour: boolean,
): IndependentCrossCheck | undefined {
  if (!hasHour || bundle.effectiveShichenBranch == null || bundle.activeSheet.isInvariantMasked ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return undefined;
  const hasTuVi = Boolean(reviewedCard || notes.some((n) => n.palace === 'Quan Lộc'));
  if (!hasTuVi || !validFourPillars(bundle.bazi)) return undefined;

  const tuviDirection = classifyTuViCareer(reviewedCard, notes);
  const baziEval = evaluateBaziCareer(bundle.bazi);
  const tuviAnchor = describeTuViAnchor(bundle, 'Quan Lộc', notes);
  const synth = synthesizeVerdict('nghe', tuviDirection, baziEval.direction, tuviAnchor, baziEval.anchorVi);
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}

export function evaluateRelationshipCrossCheck(
  bundle: WebFullBundle,
  reviewedCard: PlainLifeCard | undefined,
  notes: readonly GroundedReadingNote[],
  hasHour: boolean,
): IndependentCrossCheck | undefined {
  if (!hasHour || bundle.effectiveShichenBranch == null || bundle.activeSheet.isInvariantMasked ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return undefined;
  const hasTuVi = Boolean(reviewedCard || notes.some((n) => n.palace === 'Phu Thê'));
  if (!hasTuVi || !validFourPillars(bundle.bazi)) return undefined;

  const tuviDirection = classifyTuViRelationship(reviewedCard, notes);
  const baziEval = evaluateBaziRelationship(bundle.bazi);
  const tuviAnchor = describeTuViAnchor(bundle, 'Phu Thê', notes);
  const synth = synthesizeVerdict('tinh-cam', tuviDirection, baziEval.direction, tuviAnchor, baziEval.anchorVi);
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}

// ---------------------------------------------------------------------------
// Slice 4: Independent Tử Bình Chân Thuyên cross-checks for Bản thân, Tài–Điền, Theo năm
// ---------------------------------------------------------------------------

function synthesizeExpandedVerdict(
  topic: 'ban-than' | 'tai-dien' | 'theo-nam',
  tuviDirection: IndependentDirection,
  baziDirection: IndependentDirection,
  tuviAnchor: string,
  baziAnchor: string,
  targetYear?: number,
): { verdict: CrossCheckVerdict; verdictLabelVi: string; comparisonSummaryVi: string; practicalShiftVi: string } {
  const labelByTopic = {
    'ban-than': {
      question: 'chủ đề Bản thân',
      steadyShared: 'cả Tử Vi và Bát Tự đều nghiêng về nền khí chất ổn định, có điểm tựa và nhịp tự chủ rõ',
      frictionShared: 'cả Tử Vi và Bát Tự đều lưu ý điểm dễ căng nhịp, giằng co nội lực hoặc chịu áp lực cần tự điều tiết',
      diffTuViSteady: 'Tử Vi nghiêng về nét điềm ổn hoặc thế đứng sáng, trong khi Bát Tự theo Tử Bình Chân Thuyên lại lưu ý điểm phá cách, thiếu căn hoặc giằng co cần tự điều tiết',
      diffTuViFriction: 'Tử Vi lưu ý nét mạnh mẽ dễ lên xuống hoặc cọ xát, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy nền nguyệt lệnh thành cách có kỷ luật và chỗ tựa',
    },
    'tai-dien': {
      question: 'chủ đề Tài–Điền',
      steadyShared: 'cả Tử Vi và Bát Tự đều nghiêng về khả năng giữ của, tích lũy bền hoặc nền tài chính – chỗ ở có trật tự',
      frictionShared: 'cả Tử Vi và Bát Tự đều lưu ý nguy cơ hao tán, áp lực dòng tiền hoặc phân tán nguồn lực cần kỷ luật giữ quỹ',
      diffTuViSteady: 'Tử Vi nghiêng về nền tích lũy hoặc giữ nhà đất ổn định, trong khi Bát Tự theo Tử Bình Chân Thuyên lại lưu ý yếu tố Tỷ Kiếp đoạt Tài, Thân Nhược Tài đa hoặc xung phá mộ khố',
      diffTuViFriction: 'Tử Vi lưu ý biến động hoặc hao tán dòng tiền, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy mạch Tài vượng sinh Quan / Thực Thương sinh Tài có căn',
    },
    'theo-nam': {
      question: targetYear ? `năm ${targetYear}` : 'chủ đề Theo năm',
      steadyShared: 'cả Tử Vi và Bát Tự đều nghiêng về nhịp năm tương đối thuận cho việc triển khai có trật tự',
      frictionShared: 'cả Tử Vi và Bát Tự đều lưu ý tín hiệu xáo trộn, áp lực hoặc lực cản cần thận trọng trong năm',
      diffTuViSteady: 'Tử Vi nghiêng về nhịp thuận trong phạm vi cung nhập hạn, trong khi Bát Tự theo Tử Bình Chân Thuyên lại ghi nhận tín hiệu bất lợi trong năm (xung/khắc trụ tháng–ngày, hợp khứ dụng thần đơn độc hoặc can năm nghịch cách cục)',
      diffTuViFriction: 'Tử Vi lưu ý điểm cần cẩn trọng trong cung nhập hạn, trong khi Bát Tự theo Tử Bình Chân Thuyên lại cho thấy lưu niên mang Hỷ Thần trợ cách cục và không xung phá',
    },
  } as const;
  const copy = labelByTopic[topic];
  const lapXuanTail = topic === 'theo-nam' ? ' Lưu ý mốc đổi năm Bát Tự tính từ tiết Lập Xuân.' : '';

  if (tuviDirection === 'undetermined' || baziDirection === 'undetermined') {
    const why =
      tuviDirection === 'undetermined' && baziDirection === 'undetermined'
        ? `Cả Tử Vi (${tuviAnchor}) lẫn Bát Tự (${baziAnchor}) trên ${copy.question} hiện chưa hội đủ điều kiện đơn chiều.`
        : tuviDirection === 'undetermined'
          ? `Phần Tử Vi (${tuviAnchor}) hiện chỉ nêu phạm vi hoặc tín hiệu đan xen, chưa đủ chốt cùng hướng hay khác hướng với Bát Tự (${baziAnchor}).`
          : `Phần Bát Tự (${baziAnchor}) hiện chưa rơi vào nhánh thành cách hay phá cách dứt khoát theo Tử Bình Chân Thuyên để đối chiếu đơn chiều với Tử Vi (${tuviAnchor}).`;
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: 'Thiếu căn cứ để đối chiếu hai hệ',
      comparisonSummaryVi: `${why} Giữ riêng từng dữ kiện, không tự gán đồng thuận.${lapXuanTail}`,
      practicalShiftVi: `Tác động tới gợi ý thực hành: vì chưa đủ căn cứ đối chiếu đơn chiều giữa Tử Vi (${tuviAnchor}) và Bát Tự (${baziAnchor}) trên ${copy.question}, giữ nguyên phạm vi tham khảo theo đúng điều kiện của Tử Vi và đọc tách biệt dữ kiện Bát Tự mà không tự cộng dồn.`,
    };
  }

  if (tuviDirection === baziDirection) {
    const shared = tuviDirection === 'steady' ? copy.steadyShared : copy.frictionShared;
    const shift =
      tuviDirection === 'steady'
        ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập cùng hướng ổn định trên ${copy.question}, ưu tiên giữ nhịp tích lũy nhất quán theo kế hoạch dài hạn thay vì đổi hướng vội; vẫn xem đây là sự tương đồng giữa hai khung tham chiếu, không bảo đảm kết quả.${lapXuanTail}`
        : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziAnchor}) đều độc lập lưu ý áp lực hoặc biến động trên ${copy.question}, ưu tiên giữ biên an toàn, chia nhỏ các cam kết khó đảo ngược và rà kỹ dự phòng trước khi tăng tốc.${lapXuanTail}`;
    return {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng giữa Tử Vi và Bát Tự',
      comparisonSummaryVi: `Đối chiếu độc lập trên ${copy.question} cho thấy ${shared}. Đây là sự tương đồng giữa hai khung tham chiếu cổ điển, không phải dự báo chắc chắn hay nhãn tốt/xấu cố định.${lapXuanTail}`,
      practicalShiftVi: shift,
    };
  }

  const diff = tuviDirection === 'steady' ? copy.diffTuViSteady : copy.diffTuViFriction;
  const shift =
    tuviDirection === 'steady'
      ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về chiều thuận nhưng Bát Tự (${baziAnchor}) lưu ý áp lực hoặc xung khắc trên ${copy.question}, nên kiểm chứng điều kiện thực tế theo từng chặng ngắn thay vì dựa trọn vào chiều thuận của một hệ.${lapXuanTail}`
      : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý biến động nhưng Bát Tự (${baziAnchor}) lại có điểm tựa trên ${copy.question}, không cần kết luận bi quan một chiều mà tách rõ hạng mục cần kiểm soát riêng.${lapXuanTail}`;
  return {
    verdict: 'khac_huong',
    verdictLabelVi: 'Khác hướng giữa Tử Vi và Bát Tự',
    comparisonSummaryVi: `Hai hệ cho hai góc nhìn khác nhau trên ${copy.question}: ${diff}. Không gộp thành một điểm trung bình; nên đọc song song điều kiện của từng nguồn.${lapXuanTail}`,
    practicalShiftVi: shift,
  };
}

function classifyTuViSelf(
  menhThan: ReturnType<typeof menhThanReading>,
  selfReading: ReturnType<typeof selfSourceReading>,
  selfFocus: readonly GroundedReadingNote[],
): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  if (menhThan) {
    if (menhThan.source.includes('4.2.6')) dirs.add('steady');
  }
  if (selfReading) {
    if (selfReading.source.includes('Thiên Phủ')) dirs.add('steady');
    else if (selfReading.source.includes('Phá Quân')) dirs.add('friction');
  }
  for (const n of selfFocus) {
    if (n.direction !== undefined) {
      if (n.direction !== 'undetermined') dirs.add(n.direction);
      continue;
    }
    if (n.section === '4.2.1' || n.section === '4.2.4' || n.section === '4.2.7' || n.section === '4.2.8' || n.section === '4.2.12') {
      dirs.add('steady');
    } else if (n.section === '4.2.3' || n.section === '4.2.6') {
      dirs.add('friction');
    } else if (n.section === '4.2.5') {
      if (n.condition.includes('Hãm')) {
        if (!n.meaning.includes('cơ chế phản sáng')) dirs.add('friction');
      } else {
        dirs.add('steady');
      }
    } else if (n.section === '4.2.11') {
      if (n.condition.includes('Hãm')) dirs.add('friction');
      else dirs.add('steady');
    } else if (n.section === '4.2.13') {
      if (n.condition.includes('Hãm') && !n.condition.includes('tuổi can')) dirs.add('friction');
    } else if (n.section === '6.1.1') {
      if (n.term === 'Tử Vi' && n.condition.includes('Ngọ')) dirs.add('steady');
    } else if (n.section === '6.1.3') {
      if (n.term === 'Thiên Đồng – Thiên Lương' || (n.term === 'Thiên Đồng – Thái Âm' && n.condition.includes('Tý'))) {
        dirs.add('steady');
      } else if (n.term === 'Thiên Đồng – Thái Âm' && n.condition.includes('Ngọ')) {
        dirs.add('friction');
      }
    } else if (n.section === '6.1.7') {
      if (n.condition.includes('Tỵ') || n.condition.includes('Hợi')) dirs.add('steady');
    } else if (n.section === '6.1.8' || n.section === '6.1.12' || n.section === '6.1.22') {
      dirs.add('steady');
    } else if (n.section === '6.1.11') {
      if (n.condition.includes('Hãm') || n.term === 'Liêm Trinh – Thiên Tướng') dirs.add('friction');
      else dirs.add('steady');
    } else if (n.section === '6.1.13') {
      if (n.condition.includes('Hãm') || n.term === 'Vũ Khúc – Thất Sát') dirs.add('friction');
    } else if (n.section === '6.1.2') {
      if (n.term === 'Liêm Trinh – Thiên Phủ') dirs.add('steady');
      else if (n.term === 'Liêm Trinh – Phá Quân') dirs.add('friction');
    } else if (n.section === '6.1.4') {
      if (n.term !== 'Vũ Khúc – Phá Quân') dirs.add('steady');
    } else if (n.section === '6.1.5') {
      if (n.term === 'Thái Dương') dirs.add('steady');
      else dirs.add('friction');
    } else if (n.section === '6.1.6') {
      if (n.term.includes('Thiên Lương') || (n.term === 'Thiên Cơ' && /Tỵ|Ngọ|Mùi/.test(n.condition))) dirs.add('steady');
      else if (n.term.includes('Cự Môn')) dirs.add('friction');
    } else if (n.section === '6.1.9') {
      if (n.term !== 'Tham Lang' || /Thìn|Tuất/.test(n.condition)) dirs.add('steady');
    } else if (n.section === '6.1.10') {
      dirs.add('steady');
    } else if (n.section === '6.1.14') {
      if (/Dần|Thân/.test(n.condition)) dirs.add('friction');
    } else if (['6.1.23', '6.1.24', '6.1.34', '6.1.35', '6.1.43'].includes(n.section)) {
      dirs.add('steady');
    } else if (n.section === '6.1.25') {
      dirs.add('friction');
    }
  }
  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

export function evaluateSelfCrossCheck(
  bundle: WebFullBundle,
  menhThan: ReturnType<typeof menhThanReading>,
  selfReading: ReturnType<typeof selfSourceReading>,
  selfFocus: readonly GroundedReadingNote[],
  hasHour: boolean,
): IndependentCrossCheck | undefined {
  if (
    !hasHour ||
    bundle.effectiveShichenBranch == null ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.expertReport?.mode === 'INVARIANT_ONLY'
  ) {
    return undefined;
  }
  const hasTuVi = Boolean(menhThan || selfReading || selfFocus.length > 0);
  if (!hasTuVi || !validFourPillars(bundle.bazi)) return undefined;

  const tuviDirection = classifyTuViSelf(menhThan, selfReading, selfFocus);
  const baziEval = evaluateBaziSelf(bundle.bazi);
  const menh = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Mệnh');
  const than = bundle.activeSheet.palacesByBranch.find((p) => p.isThan);
  const pd = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Phúc Đức');
  const anchorParts = [
    menh && (menhThan || selfFocus.some((n) => n.palace === 'Mệnh')) ? `cung Mệnh (${menh.branchVi})` : '',
    than && selfFocus.some((n) => n.palace === 'Thân') ? `cung Thân (${than.branchVi})` : '',
    pd && (selfReading || selfFocus.some((n) => n.palace === 'Phúc Đức')) ? `cung Phúc Đức (${pd.branchVi})` : '',
  ].filter(Boolean);
  const tuviAnchor = anchorParts.join(' và ') || 'cung Mệnh – Phúc Đức';
  const synth = synthesizeExpandedVerdict('ban-than', tuviDirection, baziEval.direction, tuviAnchor, baziEval.anchorVi);
  const dieuHau = evaluateCungThongDieuHau(bundle.bazi, { hourKnown: true });
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
    ...(dieuHau ? { dieuHauNoteVi: dieuHau.summaryVi, dieuHauSourceVi: dieuHau.sourceVi } : {}),
  };
}

function classifyTuViWealth(wealth: readonly WealthSourceReading[]): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  for (const w of wealth) {
    if (w.direction !== undefined) {
      if (w.direction !== 'undetermined') dirs.add(w.direction);
      continue;
    }
    if (
      w.section === '12.29' ||
      w.section === '12.7' ||
      w.section === '12.19' ||
      w.section === '12.22' ||
      w.section === '12.28' ||
      w.section === '12.39' ||
      w.section === '12.49' ||
      w.section === '7.23' ||
      w.section === '7.24' ||
      w.section === '7.25' ||
      w.section === '7.7' ||
      w.section === '7.29' ||
      w.section === '7.30' ||
      (w.section === '12.4' && w.star !== 'Vũ Khúc – Phá Quân' && !w.placementVi.includes('Hãm'))
    ) {
      dirs.add('steady');
    } else if (w.section === '12.23' || w.section === '12.41' || w.section === '12.43') {
      dirs.add('friction');
    } else if (w.section === '12.9') {
      if (/chi (?:Thìn|Tuất)/.test(w.placementVi)) dirs.add('steady');
      else if (/chi (?:Tý|Ngọ)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '12.10') {
      if (/chi (?:Hợi|Tý|Ngọ)/.test(w.placementVi)) dirs.add('steady');
      else if (/chi (?:Tỵ|Thìn|Tuất)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '12.1') {
      if (w.star === 'Tử Vi – Thiên Phủ' || (w.star === 'Tử Vi' && w.placementVi.includes('chi Ngọ'))) dirs.add('steady');
    } else if (w.section === '12.2') {
      if (w.star === 'Liêm Trinh – Thiên Phủ') dirs.add('steady');
    } else if (w.section === '12.3') {
      if (
        w.star === 'Thiên Đồng – Thiên Lương' ||
        w.star === 'Thiên Đồng – Thái Âm' ||
        (w.star === 'Thiên Đồng' && w.placementVi.includes('chi Mão'))
      ) {
        dirs.add('steady');
      } else if (w.star === 'Thiên Đồng' && /chi (?:Dậu|Thìn|Tuất)/.test(w.placementVi)) {
        dirs.add('friction');
      }
    } else if (w.section === '12.5') {
      if (w.star === 'Thái Dương – Thái Âm' || (w.star === 'Thái Dương' && /chi (?:Dần|Mão|Thìn|Tỵ|Ngọ)/.test(w.placementVi))) {
        dirs.add('steady');
      }
    } else if (w.section === '12.6') {
      if (
        w.star === 'Thiên Cơ – Thiên Lương' ||
        (w.star === 'Thiên Cơ' && /chi (?:Tỵ|Ngọ|Mùi)/.test(w.placementVi)) ||
        (w.star === 'Thiên Cơ – Thái Âm' && w.placementVi.includes('chi Thân'))
      ) {
        dirs.add('steady');
      }
    } else if (w.section === '12.8') {
      if (/chi (?:Dậu|Tuất|Hợi)/.test(w.placementVi)) dirs.add('steady');
    } else if (w.section === '12.11') {
      if (w.star === 'Thiên Tướng' && w.placementVi.includes('Đắc')) dirs.add('steady');
      else if (w.star === 'Vũ Khúc – Thiên Tướng' || w.star === 'Tử Vi – Thiên Tướng') dirs.add('steady');
    } else if (w.section === '12.12') {
      if (/chi (?:Tỵ|Hợi)/.test(w.placementVi)) dirs.add('friction');
      else dirs.add('steady');
    } else if (w.section === '12.13') {
      if (w.star === 'Thất Sát' && w.placementVi.includes('Hãm')) dirs.add('friction');
      else if (w.star === 'Thất Sát' && (w.placementVi.includes('Dần') || w.placementVi.includes('Thân'))) dirs.add('steady');
    } else if (w.section === '12.14') {
      if (/chi (?:Dần|Thân)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '7.1') {
      if (w.star === 'Tử Vi – Thất Sát') dirs.add('friction');
      else if (w.star === 'Tử Vi' && w.placementVi.includes('chi Ngọ')) dirs.add('steady');
    } else if (w.section === '7.3') {
      if (w.placementVi.includes('chi Mão')) dirs.add('steady');
      else if (/chi (?:Thìn|Tuất)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '7.4') {
      if (w.star === 'Vũ Khúc – Thiên Phủ' || (w.star === 'Vũ Khúc' && /chi (?:Thìn|Tuất)/.test(w.placementVi))) {
        dirs.add('steady');
      }
    } else if (w.section === '7.2') {
      if (w.star === 'Liêm Trinh – Thiên Phủ') dirs.add('steady');
    } else if (w.section === '7.6') {
      if (w.star === 'Thiên Cơ' && /chi (?:Tỵ|Ngọ|Mùi)/.test(w.placementVi)) dirs.add('steady');
    } else if (w.section === '7.8') {
      if (
        (w.star === 'Thái Âm' && /chi (?:Dậu|Tuất|Hợi)/.test(w.placementVi)) ||
        (w.star === 'Tham Lang' && /chi (?:Thìn|Tuất)/.test(w.placementVi))
      ) {
        dirs.add('steady');
      }
    } else if (w.section === '7.9') {
      if (/chi (?:Hợi|Tý|Ngọ)/.test(w.placementVi)) dirs.add('steady');
      else if (/chi (?:Tỵ|Thìn|Tuất)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '7.14') {
      if (/chi (?:Dần|Thân)/.test(w.placementVi)) dirs.add('friction');
    } else if (w.section === '7.10') {
      if (w.star === 'Tử Vi – Thiên Tướng' || (w.star === 'Thiên Tướng' && w.placementVi.includes('Đắc'))) dirs.add('steady');
    } else if (w.section === '7.11') {
      if (!/chi (?:Tỵ|Hợi)/.test(w.placementVi)) dirs.add('steady');
    } else if (w.section === '7.13' && w.star === 'Thất Sát' && w.placementVi.includes('Hãm')) {
      dirs.add('friction');
    }
  }
  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

export function evaluateWealthCrossCheck(
  bundle: WebFullBundle,
  wealth: readonly WealthSourceReading[],
  hasHour: boolean,
): IndependentCrossCheck | undefined {
  if (
    !hasHour ||
    bundle.effectiveShichenBranch == null ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.expertReport?.mode === 'INVARIANT_ONLY'
  ) {
    return undefined;
  }
  if (wealth.length === 0 || !validFourPillars(bundle.bazi)) return undefined;

  const tuviDirection = classifyTuViWealth(wealth);
  const baziEval = evaluateBaziWealth(bundle.bazi);
  const tb = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch');
  const dt = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Điền Trạch');
  const anchorParts = [
    tb && wealth.some((w) => w.palace === 'Tài Bạch') ? `cung Tài Bạch (${tb.branchVi})` : '',
    dt && wealth.some((w) => w.palace === 'Điền Trạch') ? `cung Điền Trạch (${dt.branchVi})` : '',
  ].filter(Boolean);
  const tuviAnchor = anchorParts.join(' và ') || 'cung Tài Bạch – Điền Trạch';
  const synth = synthesizeExpandedVerdict('tai-dien', tuviDirection, baziEval.direction, tuviAnchor, baziEval.anchorVi);
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}

function classifyTuViAnnual(annualFocus: readonly AnnualFocusNote[]): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  const STEADY_ANNUAL_SECTIONS = new Set([
    'III.3.2.4',
    'III.3.2.5',
    'III.3.2.6',
    'III.3.2.7',
    'III.3.2.8',
    'III.3.2.9',
    'III.3.2.10',
    'III.3.2.12',
    'III.3.2.13',
    'III.3.2.14',
  ]);
  for (const n of annualFocus) {
    if (n.direction !== undefined) {
      if (n.direction !== 'undetermined') dirs.add(n.direction);
      continue;
    }
    if (n.section === 'III.3.2.1') {
      if (n.term === 'Tử Vi – Khôi Việt') dirs.add('steady');
    } else if (n.section === 'III.3.2.3') {
      dirs.add(n.condition.includes('Hãm') ? 'friction' : 'steady');
    } else if (n.section === 'III.3.2.11') {
      if (!n.condition.includes('Hãm')) dirs.add('steady');
    } else if (STEADY_ANNUAL_SECTIONS.has(n.section)) {
      dirs.add('steady');
    }
  }
  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

export function evaluateAnnualCrossCheck(
  bundle: WebFullBundle,
  annualFocus: readonly AnnualFocusNote[],
  hasHour: boolean,
): IndependentCrossCheck | undefined {
  if (
    !hasHour ||
    bundle.effectiveShichenBranch == null ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.expertReport?.mode === 'INVARIANT_ONLY'
  ) {
    return undefined;
  }
  const year = bundle.activeSheet.luuNienSummary;
  if (!year || !Number.isInteger(year.targetYear) || !validFourPillars(bundle.bazi)) return undefined;

  const tuviDirection = classifyTuViAnnual(annualFocus);
  const baziEval = evaluateBaziAnnual(bundle.bazi, year.targetYear);
  const dec = bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === year.activeDaiHanPalaceBranch);
  const min = bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === year.tieuHanPalaceBranch);
  const tuviAnchor =
    dec && min
      ? dec.branchIndex === min.branchIndex
        ? `Đại hạn và Tiểu hạn năm ${year.targetYear} tại cung ${min.palaceName} (${min.branchVi})`
        : `Đại hạn tại ${dec.palaceName} (${dec.branchVi}) và Tiểu hạn năm ${year.targetYear} tại ${min.palaceName} (${min.branchVi})`
      : `phạm vi năm ${year.targetYear}`;
  const synth = synthesizeExpandedVerdict(
    'theo-nam',
    tuviDirection,
    baziEval.direction,
    tuviAnchor,
    baziEval.anchorVi,
    year.targetYear,
  );
  const dieuHau = evaluateCungThongDieuHau(bundle.bazi, { hourKnown: true, targetYear: year.targetYear });
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
    ...(dieuHau ? { dieuHauNoteVi: dieuHau.summaryVi, dieuHauSourceVi: dieuHau.sourceVi } : {}),
  };
}
