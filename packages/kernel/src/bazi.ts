import {
  BRANCHES_VI,
  STEMS_VI,
  floorDivBig,
  floorMod,
  loadEphemeris,
  type NormalizedBirthTemporal,
  type PillarPair,
} from '@sovana/geo-time';
import { loadBaziAxiom } from './store.js';
import type {
  BaziChartIR,
  BaziDaiVanIR,
  BaziDaiVanStartDetailIR,
  BaziHiddenStemIR,
  BaziPhuUcDungThanIR,
  BaziPillarDetailIR,
  BaziStrengthClass,
  BaziThanSatEntryIR,
  Gender,
} from './types.js';
import { sexagenaryIndex } from './ziwei.js';

export const ELEMENTS_VI = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;

const BRANCH_ELEMENTS_VI = [
  'Thủy',
  'Thổ',
  'Mộc',
  'Mộc',
  'Thổ',
  'Hỏa',
  'Hỏa',
  'Thổ',
  'Kim',
  'Kim',
  'Thổ',
  'Thủy',
] as const;

const CLIMATE_AUDIT_NOTES: Record<string, string> = {
  Cwa: 'Köppen Cwa (Cận nhiệt đới ẩm mùa đông khô lạnh): Có mùa đông lạnh rõ rệt tương đồng lưu vực Hoa Nam/Giang Nam; áp dụng trực tiếp Điều Hầu Cùng Thông Bảo Giám (0% chỉnh số Ngũ Hành).',
  Cwb: 'Köppen Cwb (Cao nguyên cận nhiệt đới ôn hòa): Nền nhiệt mát quanh năm và biên độ ngày đêm lớn; đối chiếu song song Điều Hầu cổ điển với thực địa cao nguyên (0% chỉnh số Ngũ Hành).',
  Am: 'Köppen Am (Nhiệt đới gió mùa ẩm): Mùa thu–đông mưa ẩm thay vì băng tuyết cực đoan; đối chiếu song song Điều Hầu cổ điển với độ ẩm thực địa (0% chỉnh số Ngũ Hành).',
  Aw: 'Köppen Aw (Nhiệt đới xavan hai mùa mưa–khô): Nền nhiệt cao quanh năm không có sương tuyết mùa đông; giữ nguyên cấu trúc Tứ Trụ và ghi nhận độ lệch vĩ độ khi đọc Điều Hầu mùa Đông (0% chỉnh số Ngũ Hành).',
};

const DEFAULT_CLIMATE_AUDIT_NOTE =
  'Đối chiếu song song Điều Hầu Dụng Thần cổ điển với vùng khí hậu thực địa theo tọa độ vĩ độ nơi sinh (0% chỉnh số Ngũ Hành).';

const CHANG_SHENG_OFFSET = [1, 6, 10, 9, 10, 9, 7, 0, 4, 3] as const;

const TRANG_SINH_12_VI = [
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
] as const;

// Classical Bát Tự Thần Sát lookup tables indexed by Day Stem (0=Giáp .. 9=Quý)
const THIEN_AT_BY_STEM: ReadonlyArray<readonly [number, number]> = [
  [1, 7],   // Giáp: Sửu, Mùi
  [0, 8],   // Ất: Tý, Thân
  [11, 9],  // Bính: Hợi, Dậu
  [11, 9],  // Đinh: Hợi, Dậu
  [1, 7],   // Mậu: Sửu, Mùi
  [0, 8],   // Kỷ: Tý, Thân
  [1, 7],   // Canh: Sửu, Mùi
  [6, 2],   // Tân: Ngọ, Dần
  [5, 3],   // Nhâm: Tỵ, Mão
  [5, 3],   // Quý: Tỵ, Mão
];
const VAN_XUONG_BY_STEM = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3] as const;
const HOC_DUONG_BY_STEM = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3] as const;
const LOC_THAN_BY_STEM = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0] as const;
const DUONG_NHAN_BY_STEM = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11] as const;
const QUOC_AN_BY_STEM = [10, 11, 1, 2, 1, 2, 4, 5, 7, 8] as const;
const KIM_DU_BY_STEM = [4, 5, 7, 8, 7, 8, 10, 11, 1, 2] as const;
const KHOI_CUONG_LABELS = new Set(['Canh Thìn', 'Canh Tuất', 'Nhâm Thìn', 'Mậu Tuất']);

function isGregorianLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInGregorianMonth(y: number, m: number): number {
  if (m === 2) return isGregorianLeapYear(y) ? 29 : 28;
  if (m === 4 || m === 6 || m === 9 || m === 11) return 30;
  return 31;
}

function computeTuanKhongBranches(stemIndex: number, branchIndex: number): [number, number] {
  return [
    floorMod(branchIndex + 9 - stemIndex + 1, 12),
    floorMod(branchIndex + 9 - stemIndex + 2, 12),
  ];
}

export function computeBaziTrangSinh(dayMasterStem: number, branchIndex: number): string {
  const offset = CHANG_SHENG_OFFSET[floorMod(dayMasterStem, 10)]!;
  const step = dayMasterStem % 2 === 0 ? branchIndex : -branchIndex;
  return TRANG_SINH_12_VI[floorMod(offset + step, 12)]!;
}

function computeTaiYuan(monthStem: number, monthBranch: number): PillarPair {
  return makePillarPair(monthStem + 1, monthBranch + 3);
}

function computeMingGong(yearStem: number, monthBranch: number, hourBranch: number): PillarPair {
  const mZhi = floorMod(monthBranch - 2, 12) + 1;
  const tZhi = floorMod(hourBranch - 2, 12) + 1;
  const sum = mZhi + tZhi;
  const offset = (sum >= 14 ? 26 : 14) - sum; // 1=Dần .. 12=Sửu
  const mgBranch = floorMod(offset + 1, 12);
  const mgStem = floorMod((yearStem + 1) * 2 + offset - 1, 10);
  return makePillarPair(mgStem, mgBranch);
}

function computeDaiVanStartDetail(
  temporal: NormalizedBirthTemporal,
  secondsToTargetJie: number,
): BaziDaiVanStartDetailIR {
  const totalMinutes = Math.floor(secondsToTargetJie / 60);
  const years = Math.floor(totalMinutes / 4320);
  let rem = totalMinutes - years * 4320;
  const months = Math.floor(rem / 360);
  rem -= months * 360;
  const days = Math.floor(rem / 12);
  rem -= days * 12;
  const hours = rem * 2;

  const base = temporal.trueSolarTime;
  let sy = base.year + years;
  let sm = base.month;
  let sd = base.day;
  if (sm === 2 && sd > 28 && !isGregorianLeapYear(sy)) {
    sd = 28;
  }
  const totalMonths = sy * 12 + (sm - 1) + months;
  sy = Math.floor(totalMonths / 12);
  sm = (totalMonths % 12) + 1;
  const maxD = daysInGregorianMonth(sy, sm);
  if (sd > maxD) {
    sd = maxD;
  }

  const utcMs =
    Date.UTC(sy, sm - 1, sd, base.hour, base.minute, base.second) +
    (days * 24 + hours) * 3_600_000;
  const dt = new Date(utcMs);
  const startSolarYear = dt.getUTCFullYear();
  const startSolarMonth = dt.getUTCMonth() + 1;
  const startSolarDay = dt.getUTCDate();
  const startSolarIso = `${String(startSolarYear).padStart(4, '0')}-${String(startSolarMonth).padStart(2, '0')}-${String(startSolarDay).padStart(2, '0')}`;
  const nominalStartAge = Math.max(1, startSolarYear - base.year + 1);

  return {
    years,
    months,
    days,
    hours,
    startSolarIso,
    startSolarYear,
    nominalStartAge,
  };
}

function computePhuUcDungThan(
  dmElemIdx: number,
  strengthClass: BaziStrengthClass,
  elementScoresBps: Record<string, number>,
): BaziPhuUcDungThanIR {
  const scoreOf = (idx: number): number => elementScoresBps[ELEMENTS_VI[floorMod(idx, 5)]!] ?? 0;

  const selfIdx = dmElemIdx;
  const resourceIdx = floorMod(dmElemIdx - 1, 5);
  const outputIdx = floorMod(dmElemIdx + 1, 5);
  const wealthIdx = floorMod(dmElemIdx + 2, 5);
  const officerIdx = floorMod(dmElemIdx + 3, 5);

  const thieuHanhElementsVi = ELEMENTS_VI.map((el, idx) => ({ el, score: scoreOf(idx) }))
    .filter((x) => x.score < 800)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.el);

  const favoredRoles =
    strengthClass === 'THAN_VUONG'
      ? new Set([outputIdx, wealthIdx, officerIdx])
      : strengthClass === 'THAN_NHUOC'
        ? new Set([resourceIdx, selfIdx])
        : new Set([0, 1, 2, 3, 4]);

  // 1. Check Thông Quan (bridging two clashing strong elements A -> M -> B)
  let bestBridge: { source: number; mediator: number; target: number; clashSum: number } | null =
    null;
  for (let a = 0; a < 5; a++) {
    const b = floorMod(a + 2, 5);
    const m = floorMod(a + 1, 5);
    const sa = scoreOf(a);
    const sb = scoreOf(b);
    const sm = scoreOf(m);
    if (sa >= 2000 && sb >= 2000 && sm < 1200 && favoredRoles.has(m)) {
      const clashSum = sa + sb - sm;
      if (!bestBridge || clashSum > bestBridge.clashSum) {
        bestBridge = { source: a, mediator: m, target: b, clashSum };
      }
    }
  }

  if (bestBridge) {
    const dungIdx = bestBridge.mediator;
    let hyIdx: number;
    let kyIndices: number[];

    if (strengthClass === 'THAN_VUONG') {
      const unfavorable = new Set([resourceIdx, selfIdx]);
      const candidates = [
        bestBridge.target,
        bestBridge.source,
        outputIdx,
        wealthIdx,
        officerIdx,
      ];
      hyIdx = candidates.find((idx) => idx !== dungIdx && !unfavorable.has(idx))!;
      kyIndices = [resourceIdx, selfIdx];
    } else if (strengthClass === 'THAN_NHUOC') {
      const unfavorable = new Set([officerIdx, wealthIdx, outputIdx]);
      const candidates = [bestBridge.target, bestBridge.source, resourceIdx, selfIdx];
      hyIdx = candidates.find((idx) => idx !== dungIdx && !unfavorable.has(idx))!;
      const kyRanked = [officerIdx, wealthIdx, outputIdx].sort((a, b) => scoreOf(b) - scoreOf(a));
      kyIndices = [kyRanked[0]!, kyRanked[1]!];
    } else {
      // CAN_BANG: stronger/excessive side of clash is unfavorable; mediated weaker side + mediator are favorable
      const sa = scoreOf(bestBridge.source);
      const sb = scoreOf(bestBridge.target);
      const strongerSideIdx = sa >= sb ? bestBridge.source : bestBridge.target;
      const weakerSideIdx = sa >= sb ? bestBridge.target : bestBridge.source;
      hyIdx = weakerSideIdx;
      const remaining = [0, 1, 2, 3, 4]
        .filter((idx) => idx !== dungIdx && idx !== hyIdx && idx !== strongerSideIdx)
        .sort((a, b) => scoreOf(b) - scoreOf(a));
      kyIndices =
        remaining.length > 0 && scoreOf(remaining[0]!) >= 2000
          ? [strongerSideIdx, remaining[0]!]
          : [strongerSideIdx];
    }

    const dungThan = ELEMENTS_VI[dungIdx]!;
    const hyThan = ELEMENTS_VI[hyIdx]!;
    const kyThan = kyIndices.map((idx) => ELEMENTS_VI[idx]!);
    return {
      method: 'THONG_QUAN',
      dungThanElementVi: dungThan,
      hyThanElementVi: hyThan,
      kyThanElementsVi: kyThan,
      thieuHanhElementsVi,
      summaryVi: `Thông Quan Phù Ức: chọn ${dungThan} làm Dụng Thần thông quan và tiết khí vượng, ${hyThan} làm Hỷ Thần; Kỵ Thần: ${kyThan.join(', ')}.`,
    };
  }

  // 2. Phù Ức for Thân Vượng
  if (strengthClass === 'THAN_VUONG') {
    const candidates = [outputIdx, wealthIdx, officerIdx];
    let dungIdx = outputIdx;
    if (scoreOf(resourceIdx) >= 2500 && scoreOf(outputIdx) < 1200) {
      dungIdx = outputIdx;
    } else {
      // Pick the healthiest draining/controlling path, or output if severely deficient
      dungIdx =
        scoreOf(outputIdx) < 800
          ? outputIdx
          : candidates.reduce((best, idx) => (scoreOf(idx) > scoreOf(best) ? idx : best), outputIdx);
    }
    const hyIdx = dungIdx === outputIdx ? wealthIdx : dungIdx === wealthIdx ? outputIdx : wealthIdx;
    const kyThan = [ELEMENTS_VI[resourceIdx]!, ELEMENTS_VI[selfIdx]!];
    const dungThan = ELEMENTS_VI[dungIdx]!;
    const hyThan = ELEMENTS_VI[hyIdx]!;
    return {
      method: 'PHU_UC',
      dungThanElementVi: dungThan,
      hyThanElementVi: hyThan,
      kyThanElementsVi: kyThan,
      thieuHanhElementsVi,
      summaryVi: `Phù Ức (Thân Vượng): ưu tiên ${dungThan} để tiết tú/hòa khí Nhật Chủ, Hỷ Thần ${hyThan}; Kỵ Thần: ${kyThan.join(', ')}.`,
    };
  }

  // 3. Phù Ức for Thân Nhược
  if (strengthClass === 'THAN_NHUOC') {
    const preferSelf = scoreOf(wealthIdx) >= 2600 && scoreOf(selfIdx) <= scoreOf(resourceIdx);
    const dungIdx = preferSelf ? selfIdx : resourceIdx;
    const hyIdx = dungIdx === resourceIdx ? selfIdx : resourceIdx;
    const kyRanked = [officerIdx, wealthIdx, outputIdx].sort((a, b) => scoreOf(b) - scoreOf(a));
    const kyThan = [ELEMENTS_VI[kyRanked[0]!]!, ELEMENTS_VI[kyRanked[1]!]!];
    const dungThan = ELEMENTS_VI[dungIdx]!;
    const hyThan = ELEMENTS_VI[hyIdx]!;
    return {
      method: 'PHU_UC',
      dungThanElementVi: dungThan,
      hyThanElementVi: hyThan,
      kyThanElementsVi: kyThan,
      thieuHanhElementsVi,
      summaryVi: `Phù Ức (Thân Nhược): ưu tiên ${dungThan} để sinh trợ/phò Nhật Chủ, Hỷ Thần ${hyThan}; Kỵ Thần: ${kyThan.join(', ')}.`,
    };
  }

  // 4. Cân Bằng Điều Tiết
  const rankedWeak = [outputIdx, wealthIdx, resourceIdx, officerIdx].sort(
    (a, b) => scoreOf(a) - scoreOf(b),
  );
  const dungIdx = rankedWeak[0]!;
  const hyIdx = rankedWeak[1]!;
  const maxElemIdx = [0, 1, 2, 3, 4]
    .filter((idx) => idx !== dungIdx && idx !== hyIdx)
    .reduce((best, idx) => (scoreOf(idx) > scoreOf(best) ? idx : best));
  const kyThan = [ELEMENTS_VI[maxElemIdx]!];
  const dungThan = ELEMENTS_VI[dungIdx]!;
  const hyThan = ELEMENTS_VI[hyIdx]!;
  return {
    method: 'CAN_BANG_DIEU_TIET',
    dungThanElementVi: dungThan,
    hyThanElementVi: hyThan,
    kyThanElementsVi: kyThan,
    thieuHanhElementsVi,
    summaryVi: `Trung Hòa Điều Tiết: bổ khuyết ${dungThan} (Dụng Thần) và ${hyThan} (Hỷ Thần) để giữ thế lưu thông Ngũ Hành; tiết chế ${kyThan[0]}.`,
  };
}

function tamHopGroupCode(branch: number): 0 | 1 | 2 | 3 {
  if (branch === 2 || branch === 6 || branch === 10) return 0; // Dần Ngọ Tuất
  if (branch === 8 || branch === 0 || branch === 4) return 1;  // Thân Tý Thìn
  if (branch === 5 || branch === 9 || branch === 1) return 2;  // Tỵ Dậu Sửu
  return 3;                                                    // Hợi Mão Mùi
}

const DICH_MA_BY_GROUP = [8, 2, 11, 5] as const;
const DAO_HOA_BY_GROUP = [3, 9, 6, 0] as const;
const HOA_CAI_BY_GROUP = [10, 4, 1, 7] as const;
const TUONG_TINH_BY_GROUP = [6, 0, 9, 3] as const;

function computeBaziThanSat(
  fourPillars: readonly BaziPillarDetailIR[],
  dmStem: number,
  yearBranch: number,
  monthBranch: number,
  dayBranch: number,
): BaziThanSatEntryIR[] {
  const out: BaziThanSatEntryIR[] = [];

  const collectMatchingPillars = (
    targetBranches: ReadonlySet<number>,
  ): { positions: Array<'year' | 'month' | 'day' | 'hour'>; branchesVi: string[] } => {
    const positions: Array<'year' | 'month' | 'day' | 'hour'> = [];
    const branchesVi: string[] = [];
    for (const p of fourPillars) {
      if (targetBranches.has(p.pillar.branchIndex)) {
        positions.push(p.position);
        if (!branchesVi.includes(p.pillar.branchVi)) {
          branchesVi.push(p.pillar.branchVi);
        }
      }
    }
    return { positions, branchesVi };
  };

  const addIfPresent = (
    nameVi: string,
    targetBranches: readonly number[],
    category: 'cat' | 'hung' | 'trung',
    meaningVi: string,
  ): void => {
    const { positions, branchesVi } = collectMatchingPillars(new Set(targetBranches));
    if (positions.length > 0) {
      out.push({ nameVi, pillarPositions: positions, branchesVi, category, meaningVi });
    }
  };

  // 1. Khôi Cương (Day Pillar check)
  const dayPillar = fourPillars[2]!;
  if (KHOI_CUONG_LABELS.has(dayPillar.pillar.labelVi)) {
    out.push({
      nameVi: 'Khôi Cương',
      pillarPositions: ['day'],
      branchesVi: [dayPillar.pillar.branchVi],
      category: 'trung',
      meaningVi:
        'Nhật trụ Khôi Cương: khí chất cương nghị, quyết đoán, hợp xử lý việc lớn nhưng cần giữ ôn hòa để tránh cực đoan.',
    });
  }

  // 2. Thiên Ất Quý Nhân
  addIfPresent(
    'Thiên Ất Quý Nhân',
    THIEN_AT_BY_STEM[dmStem]!,
    'cat',
    'Đại cát tinh hóa hung thành cát, gặp khó thường có quý nhân dẫn dắt và trợ lực.',
  );

  // 3. Văn Xương Quý Nhân
  addIfPresent(
    'Văn Xương',
    [VAN_XUONG_BY_STEM[dmStem]!],
    'cat',
    'Chủ về thông tuệ, năng lực học thuật, văn chương, khảo thí và tư duy sáng suốt.',
  );

  // 4. Học Đường
  addIfPresent(
    'Học Đường',
    [HOC_DUONG_BY_STEM[dmStem]!],
    'cat',
    'Chủ về nền tảng học vấn bài bản, tiếp thu nhanh, có duyên giảng dạy và nghiên cứu chuyên sâu.',
  );

  // 5. Lộc Thần
  addIfPresent(
    'Lộc Thần',
    [LOC_THAN_BY_STEM[dmStem]!],
    'cat',
    'Chuyên lộc của Nhật Chủ: tự lực tạo bổng lộc, tài nguyên thực chất và vị thế ổn định.',
  );

  // 6. Dương Nhận
  addIfPresent(
    'Dương Nhận',
    [DUONG_NHAN_BY_STEM[dmStem]!],
    'hung',
    'Khí cương liệt cực vượng: tăng bản lĩnh cạnh tranh nhưng cần Quan/Sát hoặc Thực/Thương chế hóa tránh va chạm.',
  );

  // 7. Quốc Ấn Quý Nhân
  addIfPresent(
    'Quốc Ấn',
    [QUOC_AN_BY_STEM[dmStem]!],
    'cat',
    'Chủ về ấn tín, chứng chỉ, quyền ký duyệt, công danh và uy tín hành chính.',
  );

  // 8. Kim Dư
  addIfPresent(
    'Kim Dư',
    [KIM_DU_BY_STEM[dmStem]!],
    'cat',
    'Xe vàng lộc phụ trợ, gia đạo êm ấm, vật chất sung túc và đi lại hanh thông.',
  );

  // 9. Thiên Y (month branch - 1)
  addIfPresent(
    'Thiên Y',
    [floorMod(monthBranch - 1, 12)],
    'cat',
    'Có duyên với y dược, dưỡng sinh, tâm lý trị liệu hoặc khả năng hồi phục sức khỏe.',
  );

  // 10. Dịch Mã, Đào Hoa, Hoa Cái, Tướng Tinh (by Year & Day Tam Hợp)
  const yGrp = tamHopGroupCode(yearBranch);
  const dGrp = tamHopGroupCode(dayBranch);
  addIfPresent(
    'Dịch Mã',
    [DICH_MA_BY_GROUP[yGrp]!, DICH_MA_BY_GROUP[dGrp]!],
    'trung',
    'Chủ về dịch chuyển, công tác xa, mở rộng thị trường ngoài bản quán hoặc thay đổi môi trường.',
  );
  addIfPresent(
    'Đào Hoa',
    [DAO_HOA_BY_GROUP[yGrp]!, DAO_HOA_BY_GROUP[dGrp]!],
    'trung',
    'Chủ về nhân duyên, sức hút giao tế và năng khiếu thẩm mỹ nghệ thuật.',
  );
  addIfPresent(
    'Hoa Cái',
    [HOA_CAI_BY_GROUP[yGrp]!, HOA_CAI_BY_GROUP[dGrp]!],
    'trung',
    'Chủ về chiều sâu triết lý, nghệ thuật, độc lập tư duy và phong thái thanh cao.',
  );
  addIfPresent(
    'Tướng Tinh',
    [TUONG_TINH_BY_GROUP[yGrp]!, TUONG_TINH_BY_GROUP[dGrp]!],
    'cat',
    'Chủ về năng lực chỉ huy, tổ chức đội ngũ và uy tín dẫn dắt tập thể.',
  );

  return out;
}

export function stemElementIndex(stemIndex: number): number {
  return Math.floor(stemIndex / 2);
}

export function computeTenGodIndex(dayMasterStem: number, targetStem: number): number {
  const dmElem = stemElementIndex(dayMasterStem);
  const tElem = stemElementIndex(targetStem);
  const rel = floorMod(tElem - dmElem, 5);
  const polarityOffset = dayMasterStem % 2 === targetStem % 2 ? 0 : 1;
  return rel * 2 + polarityOffset;
}

function makePillarPair(stemIndex: number, branchIndex: number): PillarPair {
  const s = floorMod(stemIndex, 10);
  const b = floorMod(branchIndex, 12);
  return {
    stemIndex: s,
    branchIndex: b,
    stemVi: STEMS_VI[s]!,
    branchVi: BRANCHES_VI[b]!,
    labelVi: `${STEMS_VI[s]} ${BRANCHES_VI[b]}`,
  };
}

function computeSecondsToTargetJie(temporal: NormalizedBirthTemporal, direction: 1 | -1): number {
  const eph = loadEphemeris();
  const instantMs = temporal.trueSolarTime.instantUnixMs;
  const curIdx = temporal.solarTerm.index;

  // In @sovana/geo-time SOLAR_TERMS_VI:
  // Even termIndex (0=Xuân Phân, 2=Cốc Vũ, ..., 18=Đông Chí, 20=Đại Hàn, 22=Vũ Thủy) = Trung Khí (isMajorTerm: true)
  // Odd termIndex (1=Thanh Minh, 3=Lập Hạ, ..., 19=Tiểu Hàn, 21=Lập Xuân, 23=Kinh Trập) = Tiết / Jie (isMajorTerm: false)
  if (direction === 1) {
    let k = curIdx + 1;
    while (k < eph.solarTerms.length) {
      if ((eph.firstSolarTermIndex + k) % 2 === 1) {
        const diff = BigInt(eph.solarTerms[k]!) - BigInt(instantMs);
        return Math.max(0, Number(floorDivBig(diff, 1000n)));
      }
      k++;
    }
    throw new RangeError(`Next Jie solar term out of ephemeris bounds for ${instantMs}`);
  }

  let k = curIdx;
  while (k >= 0) {
    if ((eph.firstSolarTermIndex + k) % 2 === 1) {
      const diff = BigInt(instantMs) - BigInt(eph.solarTerms[k]!);
      return Math.max(0, Number(floorDivBig(diff, 1000n)));
    }
    k--;
  }
  throw new RangeError(`Previous Jie solar term out of ephemeris bounds for ${instantMs}`);
}

export function castBaziChart(temporal: NormalizedBirthTemporal, gender: Gender): BaziChartIR {
  if (gender !== 'male' && gender !== 'female') {
    throw new RangeError(`Invalid gender: ${String(gender)}`);
  }

  const axiom = loadBaziAxiom();
  const dmStem = temporal.pillars.dayPillar.stemIndex;
  const dmElemIdx = stemElementIndex(dmStem);
  const dmElemVi = ELEMENTS_VI[dmElemIdx]!;
  const monthBranch = temporal.pillars.baziMonthPillar.branchIndex;

  const isYangYear = temporal.pillars.baziYearPillar.stemIndex % 2 === 0;
  const direction: 1 | -1 = isYangYear === (gender === 'male') ? 1 : -1;

  const tenGodName = (targetStem: number): string =>
    axiom.tenGodsNamesVi[computeTenGodIndex(dmStem, targetStem)]!;

  const buildPillarDetail = (
    position: 'year' | 'month' | 'day' | 'hour',
    pillar: PillarPair,
  ): BaziPillarDetailIR => {
    const s = pillar.stemIndex;
    const b = pillar.branchIndex;
    const stemElem = ELEMENTS_VI[stemElementIndex(s)]!;
    const branchElem = BRANCH_ELEMENTS_VI[b]!;
    const stemTenGod = position === 'day' ? 'Nhật Chủ' : tenGodName(s);

    const rawHidden = axiom.hiddenStemsByBranch[String(b)]!;
    const hiddenStems: BaziHiddenStemIR[] = rawHidden.map((hs) => ({
      stemIndex: hs.stemIndex,
      stemVi: STEMS_VI[hs.stemIndex]!,
      elementVi: ELEMENTS_VI[stemElementIndex(hs.stemIndex)]!,
      weightBps: hs.weightBps,
      tenGod: tenGodName(hs.stemIndex),
    }));

    const napAmEntry = axiom.napAm60[sexagenaryIndex(s, b)]!;
    const [tk0, tk1] = computeTuanKhongBranches(s, b);

    return {
      position,
      pillar,
      stemElementVi: stemElem,
      branchElementVi: branchElem,
      stemTenGod,
      hiddenStems,
      napAmVi: napAmEntry.napAmVi,
      napAmElementVi: napAmEntry.elementVi,
      trangSinhVi: computeBaziTrangSinh(dmStem, b),
      tuanKhongBranches: [tk0, tk1],
      tuanKhongVi: [BRANCHES_VI[tk0]!, BRANCHES_VI[tk1]!],
    };
  };

  const yearPillar = buildPillarDetail('year', temporal.pillars.baziYearPillar);
  const monthPillar = buildPillarDetail('month', temporal.pillars.baziMonthPillar);
  const dayPillar = buildPillarDetail('day', temporal.pillars.dayPillar);
  const hourPillar = buildPillarDetail('hour', temporal.pillars.hourPillar);

  const fourPillars = [yearPillar, monthPillar, dayPillar, hourPillar];

  // Exact integer micro-basis-points scoring:
  // Each heavenly stem = 1000 bps * 1000 = 1_000_000 raw units
  // Each hidden stem = weightBps * seasonalMultiplierBps[elementVi][monthBranch] raw units
  const elemRaw = [0, 0, 0, 0, 0];
  for (const p of fourPillars) {
    const sElemIdx = stemElementIndex(p.pillar.stemIndex);
    elemRaw[sElemIdx] = elemRaw[sElemIdx]! + 1_000_000;
    for (const hs of p.hiddenStems) {
      const hElemIdx = stemElementIndex(hs.stemIndex);
      const hElemVi = ELEMENTS_VI[hElemIdx]!;
      const seasonalMult = axiom.seasonalMultiplierBps[hElemVi]![monthBranch]!;
      elemRaw[hElemIdx] = elemRaw[hElemIdx]! + hs.weightBps * seasonalMult;
    }
  }

  const totalRaw = elemRaw.reduce((acc, v) => acc + v, 0);
  const resourceElemIdx = floorMod(dmElemIdx - 1, 5);
  const supportRaw = elemRaw[dmElemIdx]! + elemRaw[resourceElemIdx]!;
  const dayMasterScoreBps = Math.round((supportRaw * 10_000) / totalRaw);

  const strengthClass: BaziStrengthClass =
    dayMasterScoreBps >= 5200
      ? 'THAN_VUONG'
      : dayMasterScoreBps <= 4400
        ? 'THAN_NHUOC'
        : 'CAN_BANG';

  const elementScoresBps: Record<string, number> = {};
  for (let i = 0; i < ELEMENTS_VI.length; i++) {
    elementScoresBps[ELEMENTS_VI[i]!] = Math.round((elemRaw[i]! * 10_000) / totalRaw);
  }

  const secondsToTargetJie = computeSecondsToTargetJie(temporal, direction);
  const daiVanStartAgeMonths = Math.floor(secondsToTargetJie / 21_600);
  const daiVanStartDetail = computeDaiVanStartDetail(temporal, secondsToTargetJie);
  const daiVanStartAgeYears = daiVanStartDetail.nominalStartAge;

  const daiVan: BaziDaiVanIR[] = [];
  for (let k = 1; k <= 8; k++) {
    const dvPillar = makePillarPair(
      temporal.pillars.baziMonthPillar.stemIndex + direction * k,
      temporal.pillars.baziMonthPillar.branchIndex + direction * k,
    );
    const startAge = daiVanStartAgeYears + (k - 1) * 10;
    const startYear = daiVanStartDetail.startSolarYear + (k - 1) * 10;
    const napAm = axiom.napAm60[sexagenaryIndex(dvPillar.stemIndex, dvPillar.branchIndex)]!;
    const [dvTk0, dvTk1] = computeTuanKhongBranches(dvPillar.stemIndex, dvPillar.branchIndex);
    daiVan.push({
      index: k,
      pillar: dvPillar,
      startAge,
      endAge: startAge + 9,
      startYear,
      endYear: startYear + 9,
      stemTenGod: tenGodName(dvPillar.stemIndex),
      napAmVi: napAm.napAmVi,
      tuanKhongVi: [BRANCHES_VI[dvTk0]!, BRANCHES_VI[dvTk1]!],
    });
  }

  const rawDieuHau = axiom.cungThongBaoGiamDieuHau[String(dmStem)]![String(monthBranch)]!;
  const dieuHau = {
    primaryGodStemIndices: [...rawDieuHau.primaryGodStemIndices],
    primaryGodStemsVi: rawDieuHau.primaryGodStemIndices.map((idx) => STEMS_VI[idx]!),
    summaryVi: rawDieuHau.summaryVi,
  };

  const phuUcDungThan = computePhuUcDungThan(dmElemIdx, strengthClass, elementScoresBps);
  const taiYuan = computeTaiYuan(
    temporal.pillars.baziMonthPillar.stemIndex,
    monthBranch,
  );
  const mingGong = computeMingGong(
    temporal.pillars.baziYearPillar.stemIndex,
    monthBranch,
    temporal.pillars.hourPillar.branchIndex,
  );
  const thanSat = computeBaziThanSat(
    fourPillars,
    dmStem,
    temporal.pillars.baziYearPillar.branchIndex,
    monthBranch,
    temporal.pillars.dayPillar.branchIndex,
  );

  const koppen = temporal.location.koppenZone;
  const climateAuditNote =
    (koppen ? CLIMATE_AUDIT_NOTES[koppen] : undefined) ?? DEFAULT_CLIMATE_AUDIT_NOTE;

  return {
    gender,
    direction,
    dayMasterStemIndex: dmStem,
    dayMasterStemVi: STEMS_VI[dmStem]!,
    dayMasterElementVi: dmElemVi,
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    dayMasterScoreBps,
    strengthClass,
    elementScoresBps,
    secondsToTargetJie,
    daiVanStartAgeMonths,
    daiVanStartAgeYears,
    daiVanStartDetail,
    daiVan,
    dieuHau,
    phuUcDungThan,
    taiYuan,
    mingGong,
    thanSat,
    climateAuditNote,
  };
}
