import type { WebBaziViewModel, WebFullBundle } from '../../types/viewModels';
import type { GroundedReadingNote } from './groundedNote';
import type { PlainLifeCard } from './plainVietnameseTranslator';

export type IndependentDirection = 'steady' | 'friction' | 'undetermined';
export type CrossCheckVerdict = 'cung_huong' | 'khac_huong' | 'thieu_can_cu';

export interface IndependentCrossCheck {
  verdict: CrossCheckVerdict;
  verdictLabelVi: string;
  tuviDirection: IndependentDirection;
  baziDirection: IndependentDirection;
  baziSummaryVi: string;
  comparisonSummaryVi: string;
  baziSourceVi: string;
  flipConditionVi: string;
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
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const god = main.tenGodVi;

  // Complex clash + combine or partial tam hình: abstain honestly per L86-94
  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) {
    const detail = mh.definiteHarm
      ? `có cả yếu tố xung/hình (${mh.harmLabels[0]}) lẫn hội hợp (${mh.hopLabels[0]}) cùng chạm chi tháng ${mo.branchVi}`
      : `có yếu tố bán hình hoặc tương tác phức tạp chạm chi tháng ${mo.branchVi}`;
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự (trụ tháng ${mo.stemVi} ${mo.branchVi}, bản khí ${main.stemVi} · ${god}) ${detail}. Theo phép giải xung/hình trong Tử Bình Chân Thuyên, cần xét sâu thứ tự vị trí và sức cứu giải; dữ kiện hiện tại chưa đủ chốt một hướng nghề độc lập.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Kiến Lộc / Nguyệt Kiếp (L104) or Dụng thần biến hóa (L120-128)
  if (god === 'Tỷ Kiên' || god === 'Kiếp Tài') {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự rơi vào nhóm nguyệt lệnh ${god} (${mo.branchVi}, bản khí ${main.stemVi}); theo Tử Bình Chân Thuyên (mục Luận dụng thần), cần tìm dụng thần phối ngoài nguyệt lệnh nên chưa chốt một hướng nghề đơn tuyến.`,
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
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Unresolved definite hình/xung on month command (L94, L110)
  if (mh.definiteHarm && !mh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${mo.branchVi} (${main.stemVi} · ${god}) làm gốc cách cục, nhưng gặp ${mh.harmLabels[0]} mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, hình/xung trực tiếp vào nguyệt lệnh là yếu tố phá cách gây trắc trở và biến động nhịp công việc.`,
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
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (hasGod('Chính Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) gặp Chính Quan lộ can (Quan–Ấn tương sinh), không bị Tài lộ khắc Ấn, không hỗn Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề có nền tảng và trật tự rõ.`,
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
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thiên Ấn', 'Thất Sát')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) phối Tài lộ can (Thực Thần sinh Tài), không gặp Kiêu hay Thất Sát và chi tháng không hình/xung — nghiêng về đường nghề bền nhịp dựa trên năng lực chuyên môn.`,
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
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
    if (bazi.strengthClass !== 'THAN_NHUOC' && hasGod('Thực Thần') && !hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn')) {
      return {
        direction: 'steady',
        summaryVi: `Bát Tự nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Thực Thần chế phục trong thế thân đủ sức, không bị Tài hay Ấn làm loạn cục — nghiêng về năng lực kiểm soát việc khó có kỷ luật.`,
        sourceVi: baseSource,
        flipVi: baseFlip,
      };
    }
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có trụ tháng ${mo.stemVi} ${mo.branchVi} (bản khí ${main.stemVi} · ${god}), nhưng tổ hợp bốn trụ hiện chưa rơi vào nhánh thành cách hay bại cách dứt khoát trong Tử Bình Chân Thuyên.`,
    sourceVi: baseSource,
    flipVi: baseFlip,
  };
}

/** Independent Bát Tự relationship evaluation strictly grounded in Tử Bình Chân Thuyên: Luận thê tử (L294-298). */
function evaluateBaziRelationship(bazi: WebBaziViewModel): {
  direction: IndependentDirection;
  summaryVi: string;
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
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  if ((dh.definiteHarm && dh.hasHop) || dh.partialTamHinh || dh.hasHaiOrPha || mh.definiteHarm || mh.partialTamHinh) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} kèm tương tác phức hợp (hội hợp xen xung/hình hoặc hại/phá); theo Tử Bình Chân Thuyên, chưa đủ cơ sở chốt một chiều thuận hay nghịch cho cung phối ngẫu.`,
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
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  const mainExposed = exposed.some((p) => p.stemVi === moMain.stemVi);
  const secExposed = mo.hiddenStems.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secExposed) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} biến hóa qua tàng can phụ thấu can nên chưa đủ tiền đề trực tiếp để đối chiếu chi ngày ${dy.branchVi} (${dyGod}) theo một cách cố định.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Supportive pairs from L294
  if ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && ['Thực Thần', 'Thương Quan', 'Chính Quan'].includes(dyGod) && !hasGod('Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ sinh/bảo hộ dụng thần và không bị hình/xung/phá/hại; theo Luận thê tử, đây là thế tương trợ thuận nhịp (không gán tốt/xấu cố định cho từng thập thần).`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Chính Quan' && ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(dyGod) && !hasGod('Thương Quan', 'Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ hộ Chính Quan, không hình/xung/phá/hại và không Thương Quan lộ phá — nghiêng về thế tương trợ ổn định.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && dyGod === 'Chính Quan' && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Chính Quan tương sinh Ấn, không bị Tài lộ phá Ấn và không bị hình/xung/phá/hại — theo Luận thê tử, đây là thế cung phối ngẫu trợ lực cho toàn cục.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Thất Sát' && ['Thực Thần', 'Thương Quan'].includes(dyGod) && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Thất Sát (${mo.branchVi}), chi ngày ${dy.branchVi} mang bản khí ${dyGod} có vai trò chế phục Sát và không bị hình/xung/phá/hại; theo Luận thê tử, trường hợp này cung phối ngẫu đứng vai trò hỗ trợ tích cực.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  // Clashing pairs from L294 ("妻宫坐财吉也，而印逢之，反为不美"; "妻宫坐官吉也，而伤官逢之，岂能顺意")
  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && ['Chính Tài', 'Thiên Tài'].includes(dyGod)) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} tương khắc dụng thần Ấn; theo Luận thê tử, thế khắc dụng thần ở chi ngày dễ tạo lệch nhịp cần dung hòa.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }
  if (moGod === 'Chính Quan' && dyGod === 'Thương Quan') {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Thương Quan tương khắc Chính Quan; theo Luận thê tử, đây là điểm dễ sinh bất đồng khi chung sống.`,
      sourceVi: baseSource,
      flipVi: baseFlip,
    };
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} (${moGod}) và chi ngày ${dy.branchVi} (${dyGod}) không hình/xung trực tiếp, nhưng không rơi vào cặp tương trợ hay tương khắc dứt khoát nêu tại mục Luận thê tử; chưa đủ căn cứ chốt hướng riêng về quan hệ.`,
    sourceVi: baseSource,
    flipVi: baseFlip,
  };
}

function classifyTuViCareer(
  reviewedCard: PlainLifeCard | undefined,
  notes: readonly GroundedReadingNote[],
): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  const cardSource = reviewedCard?.scholarlyBasis.sourceNoteVi ?? '';
  if (cardSource.includes('mục 8.11')) dirs.add('steady');
  if (cardSource.includes('mục 8.2')) dirs.add('friction');

  for (const n of notes) {
    if (n.palace !== 'Quan Lộc') continue;
    if (n.section === '8.11') {
      dirs.add(n.condition.includes('Hãm') ? 'friction' : 'steady');
    } else if (n.section === '8.13') {
      dirs.add(n.condition.includes('Dần') || n.condition.includes('Thân') ? 'steady' : 'friction');
    } else if (n.section === '8.19') {
      dirs.add(n.condition.includes('Thái Dương và Thái Âm') ? 'steady' : 'friction');
    } else if (n.section === '8.1') {
      dirs.add(n.term.includes('Phá Quân') ? 'friction' : 'steady');
    } else if (['8.4', '8.6', '8.7', '8.12', '8.15', '8.18'].includes(n.section)) {
      dirs.add('steady');
    }
    // 8.3 (Thiên Đồng Tỵ/Hợi), 8.22 (Thiên Mã), 8.39 (Bạch Hổ–Tấu Thư) are scope/mobility cues, not steady/friction polarity.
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
  if (cardSource.includes('mục 14.7') || (cardSource.includes('mục 14.6') && cardStars.includes('Thiên Lương'))) {
    dirs.add('steady');
  } else if (
    cardSource.includes('mục 14.1') ||
    cardSource.includes('mục 14.2') ||
    cardSource.includes('mục 14.4') ||
    (cardSource.includes('mục 14.6') && cardStars.includes('Cự Môn'))
  ) {
    dirs.add('friction');
  }

  for (const n of notes) {
    if (n.palace !== 'Phu Thê') continue;
    if (['14.8', '14.16', '14.28'].includes(n.section)) {
      dirs.add('steady');
    } else if (['14.11', '14.13', '14.22', '14.25'].includes(n.section)) {
      dirs.add('friction');
    }
    // 14.3, 14.23, 14.24, 14.26 are pacing/meeting cues rather than pure harmony/friction verdicts.
  }

  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

function synthesizeVerdict(
  topic: 'nghe' | 'tinh-cam',
  tuviDirection: IndependentDirection,
  baziDirection: IndependentDirection,
): { verdict: CrossCheckVerdict; verdictLabelVi: string; comparisonSummaryVi: string } {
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
  const synth = synthesizeVerdict('nghe', tuviDirection, baziEval.direction);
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
  const synth = synthesizeVerdict('tinh-cam', tuviDirection, baziEval.direction);
  return {
    ...synth,
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}
