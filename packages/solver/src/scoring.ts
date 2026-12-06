import type { ZiweiChartIR, ZiweiPalaceIR, ZiweiStarIR } from '@sovana/kernel';

export type ExpertScoreTierVi = 'Đại Cát' | 'Thuận Lợi' | 'Trung Hòa' | 'Cần Lưu Tâm' | 'Báo Động';

export interface ExpertPalaceScore {
  branchIndex: number;
  branchVi: string;
  palaceName: string;
  score: number;
  tierVi: ExpertScoreTierVi;
  isVoChinhDieu: boolean;
  effectiveMajorStars: string[];
  catStars: string[];
  satStars: string[];
  externalSupports: string[];
  externalPressures: string[];
  tuanTrietFlags: string[];
  summaryVi: string;
}

export const CAT_AUX_STARS = new Set([
  'Lộc Tồn',
  'Thiên Mã',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Quan',
  'Thiên Phúc',
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Đường Phù',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thai Phụ',
  'Phong Cáo',
  'Thiên Tài',
  'Thiên Thọ',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
]);

export const SAT_AUX_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Thiên Riêu',
  'Đại Hao',
  'Tiểu Hao',
  'Cô Thần',
  'Quả Tú',
  'Phục Binh',
  'Kiếp Sát',
  'Thiên Không',
  'Bạch Hổ',
  'Tang Môn',
  'Thiên Khốc',
  'Thiên Hư',
  'Quan Phù',
  'Điếu Khách',
  'Phá Toái',
  'Hóa Kỵ',
]);

export const STRONG_SAT_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Đại Hao',
]);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function brightnessWeight(brightness: string | null): number {
  switch (brightness) {
    case 'Miếu':
      return 14;
    case 'Vượng':
      return 10;
    case 'Đắc':
      return 6;
    case 'Hãm':
      return -10;
    default:
      return 0;
  }
}

export function getEffectiveMajorStars(palace: ZiweiPalaceIR): ZiweiStarIR[] {
  return palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars;
}

export function scoreTierFromNumber(score: number): ExpertScoreTierVi {
  if (score >= 82) return 'Đại Cát';
  if (score >= 70) return 'Thuận Lợi';
  if (score >= 56) return 'Trung Hòa';
  if (score >= 45) return 'Cần Lưu Tâm';
  return 'Báo Động';
}

function rawPalaceDelta(palace: ZiweiPalaceIR, activeSihuaByBranch: Map<number, string[]>): {
  delta: number;
  catStars: string[];
  satStars: string[];
  hasHamMajor: boolean;
} {
  const effectiveMajors = getEffectiveMajorStars(palace);
  let majorSum = 0;
  let hasHamMajor = false;

  if (effectiveMajors.length > 0) {
    for (const st of effectiveMajors) {
      const bw = brightnessWeight(st.brightness);
      if (st.brightness === 'Hãm') hasHamMajor = true;
      majorSum += bw;
    }
    majorSum = majorSum / effectiveMajors.length;
    if (palace.voChinhDieu) {
      majorSum *= 0.8;
      majorSum += palace.tamKhongTypes.length > 0 ? 3 : -4;
    }
  } else {
    majorSum = -4;
  }

  let auxDelta = 0;
  const catStars: string[] = [];
  const satStars: string[] = [];

  for (const st of [...palace.majorStars, ...palace.minorStars]) {
    if (st.sihuaTransform === 'Hóa Lộc') auxDelta += 9;
    else if (st.sihuaTransform === 'Hóa Khoa') auxDelta += 7;
    else if (st.sihuaTransform === 'Hóa Quyền') auxDelta += 6;
    else if (st.sihuaTransform === 'Hóa Kỵ') auxDelta -= 11;

    if (st.category === 'major') continue;

    if (CAT_AUX_STARS.has(st.name)) {
      catStars.push(st.name);
      if (st.name === 'Lộc Tồn' || st.name === 'Tả Phụ' || st.name === 'Hữu Bật' || st.name === 'Thiên Khôi' || st.name === 'Thiên Việt') {
        auxDelta += 5;
      } else {
        auxDelta += 3;
      }
    } else if (SAT_AUX_STARS.has(st.name)) {
      satStars.push(st.name);
      const mitigated = st.brightness === 'Miếu' || st.brightness === 'Đắc';
      if (STRONG_SAT_STARS.has(st.name)) {
        auxDelta -= mitigated ? 3 : 6.5;
      } else {
        auxDelta -= mitigated ? 1.5 : 3;
      }
    }
  }

  // Cap raw aux swing so one crowded palace doesn't saturate
  auxDelta = Math.max(-22, Math.min(22, auxDelta));

  // Active year Lưu Niên Tứ Hóa
  const lnSihua = activeSihuaByBranch.get(palace.branchIndex) ?? [];
  let transitDelta = 0;
  for (const tr of lnSihua) {
    if (tr === 'Hóa Lộc') transitDelta += 4;
    else if (tr === 'Hóa Khoa') transitDelta += 3;
    else if (tr === 'Hóa Quyền') transitDelta += 2;
    else if (tr === 'Hóa Kỵ') transitDelta -= 6;
  }

  // Tuần / Triệt nuance: rescues Hãm/Sát, delays Miếu/Vượng
  let ttDelta = 0;
  if (palace.tuanTrung || palace.trietLo) {
    if (hasHamMajor || satStars.filter((s) => STRONG_SAT_STARS.has(s)).length >= 2) {
      ttDelta += 4;
    } else if (majorSum >= 8) {
      ttDelta -= 5;
    } else {
      ttDelta -= 2;
    }
  }

  return {
    delta: majorSum + auxDelta + transitDelta + ttDelta,
    catStars: Array.from(new Set(catStars)),
    satStars: Array.from(new Set(satStars)),
    hasHamMajor,
  };
}

function buildPalaceShortSummary(
  palace: ZiweiPalaceIR,
  tierVi: ExpertScoreTierVi,
  effectiveMajors: ZiweiStarIR[],
  catStars: string[],
  satStars: string[],
): string {
  const starText =
    effectiveMajors.length > 0
      ? effectiveMajors
          .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
          .join(' – ')
      : 'Vô Chính Diệu';
  const vcdPrefix = palace.voChinhDieu ? `Vô Chính Diệu (mượn ${starText})` : starText;
  const ttNote =
    palace.tuanTrung && palace.trietLo
      ? ', gặp cả Tuần lẫn Triệt nên khởi đầu chậm mà chắc'
      : palace.trietLo
        ? ', có Triệt án ngữ nên cần kiên nhẫn trước tuổi 30'
        : palace.tuanTrung
          ? ', có Tuần điều tiết nên vận tiến từng bước'
          : '';
  const goodNote = catStars.length > 0 ? ` · Cát: ${catStars.slice(0, 2).join(', ')}` : '';
  const riskNote = satStars.length > 0 ? ` · Lưu tâm: ${satStars.slice(0, 2).join(', ')}` : '';

  if (tierVi === 'Đại Cát' || tierVi === 'Thuận Lợi') {
    return `${vcdPrefix}${ttNote}${goodNote}${riskNote} — nền tảng sáng, dễ phát huy.`;
  }
  if (tierVi === 'Báo Động' || tierVi === 'Cần Lưu Tâm') {
    return `${vcdPrefix}${ttNote}${riskNote}${goodNote} — dễ có biến động, cần đi chậm.`;
  }
  return `${vcdPrefix}${ttNote}${goodNote}${riskNote} — vận khí cân bằng.`;
}

export function computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[] {
  const activeSihuaByBranch = new Map<number, string[]>();
  for (const sh of sheet.luuNien?.luuNienSihua ?? []) {
    const prev = activeSihuaByBranch.get(sh.branchIndex) ?? [];
    prev.push(sh.transform);
    activeSihuaByBranch.set(sh.branchIndex, prev);
  }

  const baseRaw = sheet.palaces.map((p) => rawPalaceDelta(p, activeSihuaByBranch));

  return sheet.palaces.map((palace, idx) => {
    const oppIdx = (idx + 6) % 12;
    const tri1Idx = (idx + 4) % 12;
    const tri2Idx = (idx + 8) % 12;

    const selfDelta = baseRaw[idx]!.delta;
    const oppDelta = baseRaw[oppIdx]!.delta;
    const triDelta = (baseRaw[tri1Idx]!.delta + baseRaw[tri2Idx]!.delta) / 2;

    // 64 base + self + 25% opposite + 18% tam hop
    const score = clamp(64 + selfDelta + oppDelta * 0.25 + triDelta * 0.18, 25, 98);
    const tierVi = scoreTierFromNumber(score);

    const externalSupports: string[] = [];
    const externalPressures: string[] = [];

    const checkNeighbor = (neighborIdx: number, relLabel: string) => {
      const np = sheet.palaces[neighborIdx]!;
      const good = baseRaw[neighborIdx]!.catStars.slice(0, 2);
      const bad = baseRaw[neighborIdx]!.satStars.filter((s) => STRONG_SAT_STARS.has(s) || s === 'Hóa Kỵ').slice(0, 2);
      if (good.length > 0) {
        externalSupports.push(`${relLabel} ${np.branchVi}: ${good.join(', ')}`);
      }
      if (bad.length > 0) {
        externalPressures.push(`${relLabel} ${np.branchVi}: ${bad.join(', ')}`);
      }
    };
    checkNeighbor(oppIdx, 'Xung chiếu');
    checkNeighbor(tri1Idx, 'Tam hợp');
    checkNeighbor(tri2Idx, 'Tam hợp');

    const effectiveMajors = getEffectiveMajorStars(palace);
    const tuanTrietFlags: string[] = [];
    if (palace.tuanTrung) tuanTrietFlags.push('Tuần');
    if (palace.trietLo) tuanTrietFlags.push('Triệt');

    return {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      score,
      tierVi,
      isVoChinhDieu: palace.voChinhDieu,
      effectiveMajorStars: effectiveMajors.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`),
      catStars: baseRaw[idx]!.catStars.slice(0, 4),
      satStars: baseRaw[idx]!.satStars.slice(0, 4),
      externalSupports: externalSupports.slice(0, 2),
      externalPressures: externalPressures.slice(0, 2),
      tuanTrietFlags,
      summaryVi: buildPalaceShortSummary(
        palace,
        tierVi,
        effectiveMajors,
        baseRaw[idx]!.catStars,
        baseRaw[idx]!.satStars,
      ),
    };
  });
}
