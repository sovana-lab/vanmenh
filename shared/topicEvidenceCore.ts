/**
 * Pure deterministic topic evidence extractor (Zero-PII, zero Node/DOM deps).
 * Mirrors the exact verified Tân Biên Nam Phái rules and Tử Bình Chân Thuyên
 * Bát Tự cross-check rules from plain-reading with 1-to-1 parity.
 */
import {
  MISSING_CLASSICAL_SOURCE_IDS,
  type CrossCheckVerdict,
  type EvidenceBlockedRule,
  type EvidenceCrossCheck,
  type EvidenceFact,
  type EvidenceMatchedRule,
  type GroundedReadingTopic,
  type HourCertaintyMode,
  type IndependentDirection,
  type ReadingEvidencePacket,
} from './groundedReadingTypes.js';
import { matchDirectPairReading } from './pairReadings.js';

export interface TopicStarInput {
  readonly name: string;
  readonly brightness?: string | null | undefined;
  readonly sihuaTransform?: string | null | undefined;
}

export interface TopicPalaceInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly voChinhDieu: boolean;
  readonly tuanTrung: boolean;
  readonly trietLo: boolean;
  readonly majorStars: readonly TopicStarInput[];
  readonly minorStars: readonly TopicStarInput[];
  readonly borrowedMajorStars: readonly TopicStarInput[];
}

export interface TopicBaziHiddenStemInput {
  readonly stemVi: string;
  readonly elementVi?: string | undefined;
  readonly tenGodVi: string;
  readonly weightPct?: number | undefined;
}

export interface TopicBaziPillarInput {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemElement?: string | undefined;
  readonly branchElement?: string | undefined;
  readonly tenGodStemVi: string;
  readonly hiddenStems: readonly TopicBaziHiddenStemInput[];
}

export interface TopicBaziInput {
  readonly dayMasterStemVi?: string | undefined;
  readonly dayMasterElement?: string | undefined;
  readonly strengthClass?: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG' | string | undefined;
  readonly strengthLabelVi?: string | undefined;
  readonly pillars: readonly TopicBaziPillarInput[];
}

export interface TopicChartInput {
  readonly silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly bazi?: TopicBaziInput | undefined;
}

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const LUC_HOP = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const HAI_PAIRS = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
const PHA_PAIRS = new Set(['0-9', '3-6', '2-11', '5-8', '1-4', '7-10']);
const SELF_HINH = new Set([4, 6, 9, 11]);
const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const DAC_BRANCH_INDICES = new Set([1, 5, 7, 11]);
const DAC_LABELS = new Set(['D', 'Đắc', 'Đắc địa']);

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

function slugifyId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatBrightnessVi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return BRIGHTNESS_VI[raw.trim()] ?? raw.trim();
}

function formatStarLabel(star: TopicStarInput): string {
  const br = formatBrightnessVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

function describePalacePlacement(palace: TopicPalaceInput, focusStars: readonly string[]): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const focusSet = new Set(focusStars);

  const matchedStars = focusStars.flatMap((name) => {
    if (name === 'Hóa Kỵ') {
      const kyHost = residents.find((s) => s.sihuaTransform === 'Hóa Kỵ' || s.name === 'Hóa Kỵ');
      if (!kyHost) return [];
      if (kyHost.name === 'Hóa Kỵ') return ['Hóa Kỵ'];
      const br = formatBrightnessVi(kyHost.brightness);
      return [`Hóa Kỵ (gắn với ${kyHost.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    return found ? [formatStarLabel(found)] : [];
  });

  const otherMajors = palace.majorStars
    .filter((s) => !focusSet.has(s.name) && !(focusSet.has('Hóa Kỵ') && s.sihuaTransform === 'Hóa Kỵ'))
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

function buildFlipCondition(specificFlip?: string): string {
  const tail = 'nếu cung gặp Tuần, Triệt, Kình Dương hoặc Hóa Kỵ, sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.';
  return specificFlip
    ? `Điều kiện làm đổi lời luận: ${specificFlip}; ngoài ra, ${tail}`
    : `Điều kiện làm đổi lời luận: ${tail}`;
}

function isPalaceClear(palace: TopicPalaceInput): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
    );
}

function branchIdx(branchVi: string): number {
  return BRANCHES.indexOf(branchVi as (typeof BRANCHES)[number]);
}

function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

interface BranchHitAnalysis {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly hasHaiOrPha: boolean;
  readonly harmLabels: readonly string[];
  readonly hopLabels: readonly string[];
}

function analyzeBranchHits(pillars: readonly TopicBaziPillarInput[], targetIdx: 1 | 2): BranchHitAnalysis {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[targetIdx] ?? '';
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
    const other = all[i] ?? '';
    const oIdx = branchIdx(other);
    if (oIdx < 0) continue;
    const pk = pairKey(tIdx, oIdx);
    if (Math.abs(tIdx - oIdx) === 6) {
      harmLabels.push(`lục xung giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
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

function hasValidFourPillars(bazi: TopicBaziInput | undefined): bazi is TopicBaziInput {
  if (!bazi?.pillars || bazi.pillars.length !== 4) return false;
  return bazi.pillars.every(
    (p) => Boolean(p && p.stemVi && p.branchVi && p.stemVi !== '—' && p.branchVi !== '—' && branchIdx(p.branchVi) >= 0),
  );
}

function collectBaziFacts(
  bazi: TopicBaziInput | undefined,
  hourKnown: boolean,
  targetBranchIndex?: 1 | 2,
): { facts: EvidenceFact[]; pillarFactIds: string[]; interactionFactIds: string[] } {
  const facts: EvidenceFact[] = [];
  const pillarFactIds: string[] = [];
  const interactionFactIds: string[] = [];
  if (!bazi?.pillars || bazi.pillars.length === 0) {
    return { facts, pillarFactIds, interactionFactIds };
  }

  const maxPillars = hourKnown ? Math.min(4, bazi.pillars.length) : Math.min(3, bazi.pillars.length);
  const roleKeys = ['year', 'month', 'day', 'hour'] as const;

  for (let i = 0; i < maxPillars; i++) {
    const p = bazi.pillars[i];
    if (!p || !p.stemVi || !p.branchVi || p.stemVi === '—' || p.branchVi === '—') continue;
    const roleKey = roleKeys[i]!;
    const pFactId = `bazi:pillar:${roleKey}`;
    pillarFactIds.push(pFactId);
    facts.push({
      factId: pFactId,
      system: 'bazi-zbzq',
      kind: 'bazi_pillar',
      pillarRoleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      tenGodVi: p.tenGodStemVi,
      summaryVi: `Trụ ${p.roleVi}: ${p.stemVi} ${p.branchVi}${p.tenGodStemVi ? ` (${p.tenGodStemVi})` : ''}.`,
    });

    const mainHidden = p.hiddenStems?.[0];
    if (mainHidden?.stemVi && mainHidden.tenGodVi) {
      const hFactId = `bazi:hidden:${roleKey}:main`;
      pillarFactIds.push(hFactId);
      facts.push({
        factId: hFactId,
        system: 'bazi-zbzq',
        kind: 'bazi_hidden_stem',
        pillarRoleVi: p.roleVi,
        branchVi: p.branchVi,
        stemVi: mainHidden.stemVi,
        tenGodVi: mainHidden.tenGodVi,
        summaryVi: `Tàng can chính chi ${p.roleVi.toLowerCase()} ${p.branchVi}: ${mainHidden.stemVi} (${mainHidden.tenGodVi}).`,
      });
    }
  }

  if (hourKnown && bazi.strengthClass) {
    const sFactId = 'bazi:strength';
    facts.push({
      factId: sFactId,
      system: 'bazi-zbzq',
      kind: 'bazi_strength',
      summaryVi: `Thân vượng/nhược Bát Tự: ${bazi.strengthLabelVi ?? bazi.strengthClass}.`,
    });
  }

  if (hourKnown && targetBranchIndex !== undefined && hasValidFourPillars(bazi)) {
    const hits = analyzeBranchHits(bazi.pillars, targetBranchIndex);
    hits.harmLabels.forEach((label, idx) => {
      const id = `bazi:interaction:harm:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hình/xung Bát Tự: ${label}.`,
      });
    });
    hits.hopLabels.forEach((label, idx) => {
      const id = `bazi:interaction:hop:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hội hợp Bát Tự: ${label}.`,
      });
    });
  }

  return { facts, pillarFactIds, interactionFactIds };
}

function collectPalaceFacts(palace: TopicPalaceInput): {
  facts: EvidenceFact[];
  palaceFactId: string;
  factIdByStarName: Map<string, string>;
  hoaKyFactId?: string;
} {
  const palaceSlug = slugifyId(palace.palaceName);
  const facts: EvidenceFact[] = [];
  const factIdByStarName = new Map<string, string>();
  let hoaKyFactId: string | undefined;

  const palaceFactId = `tuvi:palace:${palaceSlug}`;
  facts.push({
    factId: palaceFactId,
    system: 'tuvi-nam-phai',
    kind: 'palace_placement',
    palace: palace.palaceName,
    branchVi: palace.branchVi,
    summaryVi: `Cung ${palace.palaceName} đóng tại chi ${palace.branchVi}${palace.voChinhDieu ? ' (Vô Chính Diệu)' : ''}.`,
  });

  for (const star of palace.majorStars) {
    const fid = `tuvi:major:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    factIdByStarName.set(star.name, fid);
    if (star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Chính tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  for (const star of palace.minorStars) {
    const fid = `tuvi:minor:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    if (!factIdByStarName.has(star.name)) factIdByStarName.set(star.name, fid);
    if (star.name === 'Hóa Kỵ' || star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Phụ tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  for (const star of palace.borrowedMajorStars) {
    const fid = `tuvi:borrowed:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'borrowed_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Sao mượn từ cung đối chiếu sang ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)} (chỉ tham khảo chiếu, không tính như sao cư trực tiếp).`,
    });
  }

  if (palace.tuanTrung) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:tuan-trung`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Tuần Trung án ngữ.`,
    });
  }

  if (palace.trietLo) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:triet-lo`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Triệt Lộ án ngữ.`,
    });
  }

  return {
    facts,
    palaceFactId,
    factIdByStarName,
    ...(hoaKyFactId ? { hoaKyFactId } : {}),
  };
}

function buildPalaceBlockers(palace: TopicPalaceInput): {
  blockers: EvidenceBlockedRule[];
  abstentionReasonVi: string;
} {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const hasKinh = residents.some((s) => s.name === 'Kình Dương');
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const majorList = palace.majorStars.map(formatStarLabel).join(', ');
  const borrowedList = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
  const blockers: EvidenceBlockedRule[] = [];
  const reasons: string[] = [];
  const slug = slugifyId(palace.palaceName);

  if (palace.tuanTrung) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TUAN`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'tuan_trung',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Tuần bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.trietLo) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TRIET`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'triet_lo',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Triệt bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.tuanTrung && palace.trietLo) {
    reasons.push('đang có cả Tuần Trung và Triệt Lộ đồng cung nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần/Triệt bị chặn không áp dụng');
  } else if (palace.tuanTrung) {
    reasons.push('đang có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần bị chặn không áp dụng');
  } else if (palace.trietLo) {
    reasons.push('đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng');
  }

  if (isVcd) {
    const vcdReason = borrowedList
      ? `là cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${borrowedList} chỉ mang tính tham khảo chiếu, không tính như sao cư trực tiếp)`
      : 'là cung Vô Chính Diệu (không có chính tinh cư trực tiếp)';
    reasons.push(vcdReason);
    blockers.push({
      ruleId: `BLOCK-${slug}-VCD`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'vo_chinh_dieu',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} ${vcdReason}.`,
      status: 'blocked',
    });
  }

  if (hasKinh) {
    blockers.push({
      ruleId: `BLOCK-${slug}-KINH`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'kinh_duong',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn.`,
      status: 'blocked',
    });
  }
  if (hasKinh && hasKy) {
    reasons.push('có Kình Dương và Hóa Kỵ đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKinh) {
    reasons.push('có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKy) {
    reasons.push('có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao');
  }

  const prefix = `Chưa có quy tắc nguồn đã rà cho ${palace.palaceName} ở lá số này.`;
  if (reasons.length > 0) {
    const starNote = majorList ? ` (chính tinh cư trực tiếp: ${majorList})` : '';
    return {
      blockers,
      abstentionReasonVi: `${prefix} Cung ${palace.palaceName} tại chi ${palace.branchVi}${starNote} ${reasons.join('; ')}.`,
    };
  }

  const fallbackReason = `Cung ${palace.palaceName} tại chi ${palace.branchVi} có chính tinh cư trực tiếp là ${majorList}, nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho ${palace.palaceName}.`;
  blockers.push({
    ruleId: `ABSTAIN-${slug}-NO-RULE`,
    system: 'tuvi-nam-phai',
    palace: palace.palaceName,
    blockerCode: 'no_verified_rule',
    reasonVi: fallbackReason,
    status: 'abstained',
  });
  return {
    blockers,
    abstentionReasonVi: `${prefix} ${fallbackReason}`,
  };
}

function extractPhuTheTuViRules(
  palace: TopicPalaceInput,
  palaceFactId: string,
  factIdByStarName: ReadonlyMap<string, string>,
  hoaKyFactId?: string,
): { rules: EvidenceMatchedRule[]; extraAllowedSourceIds: string[] } {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const seenKeys = new Set<string>();
  const clear = isPalaceClear(palace);
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const minors = palace.minorStars;
  const hasMinor = (name: string) => minors.some((s) => s.name === name);

  const factIdsFor = (starNames: readonly string[]): string[] => {
    const out = [palaceFactId];
    for (const s of starNames) {
      if (s === 'Hóa Kỵ' && hoaKyFactId) {
        if (!out.includes(hoaKyFactId)) out.push(hoaKyFactId);
      } else {
        const fid = factIdByStarName.get(s);
        if (fid && !out.includes(fid)) out.push(fid);
      }
    }
    return out;
  };

  const pushRule = (rule: EvidenceMatchedRule) => {
    if (seenKeys.has(rule.ruleId)) return;
    seenKeys.add(rule.ruleId);
    rules.push(rule);
  };

  // 1. Reviewed direct pair & Thiên Tướng Đắc card rules (matching relationshipAdvice.ts & reviewedTopicContext.ts 1-to-1)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = matchDirectPairReading(palace, 'Phu Thê');
    if (pair) {
      const [, first, second, , section, reading] = pair;
      const isLiemSat = first === 'Liêm Trinh' && second === 'Thất Sát';
      const satStar = isLiemSat ? majors.find((s) => s.name === 'Thất Sát') : undefined;
      const liemSatOk = !isLiemSat || (
        !majors.some((s) => Boolean(s.sihuaTransform)) &&
        DAC_LABELS.has(satStar?.brightness ?? '')
      );
      if (liemSatOk) {
        const pairKeyStr = `${first}|${second}`;
        const direction: IndependentDirection =
          section === '14.7' || (section === '14.6' && second === 'Thiên Lương')
            ? 'steady'
            : section === '14.5'
              ? 'undetermined'
              : 'friction';
        const flipSpecific = isLiemSat
          ? 'chỉ áp dụng khi cả Liêm Trinh và Thất Sát cùng cư trực tiếp tại Sửu/Mùi (độ Đắc); đổi hướng nếu Thất Sát đơn thủ hoặc ở địa chi khác'
          : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${palace.branchVi}; nếu tách thành đơn thủ, đổi chi hoặc đổi tổ hợp thì lời luận thay đổi`;
        const practicalByPair: Readonly<Partial<Record<string, string>>> = {
          'Tử Vi|Phá Quân': `Với Tử Vi – Phá Quân tại Phu Thê ${palace.branchVi}, nên thống nhất rõ phần việc mỗi người được tự quyết để hạn chế va chạm lặp lại.`,
          'Vũ Khúc|Tham Lang': `Với Vũ Khúc – Tham Lang tại Phu Thê ${palace.branchVi}, nên cho các khác biệt quan trọng thêm thời gian đối thoại trước khi chốt cam kết lớn.`,
        };
        const practicalCueVi = practicalByPair[pairKeyStr];
        pushRule({
          ruleId: `TB-II.${section}-${slugifyId(first)}-${slugifyId(second)}`,
          system: 'tuvi-nam-phai',
          section: `II.${section}`,
          sourceId: `TB-II.${section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}`,
          palace: 'Phu Thê',
          term: `${first} – ${second}`,
          conditionVi: `${first} và ${second} đồng cung trực tiếp tại Phu Thê chi ${palace.branchVi}`,
          placementVi: describePalacePlacement(palace, [first, second]),
          flipConditionVi: buildFlipCondition(flipSpecific),
          meaningVi: reading,
          ...(practicalCueVi ? { practicalCueVi } : {}),
          direction,
          status: 'matched',
          factIds: factIdsFor([first, second]),
        });
      }
    }
  }

  // 1b. Thiên Tướng đơn thủ Đắc tại Tỵ/Hợi/Sửu/Mùi (reviewedTopicContext.ts)
  if (
    clear &&
    !palace.voChinhDieu &&
    majors.length === 1 &&
    majors[0]?.name === 'Thiên Tướng' &&
    DAC_BRANCH_INDICES.has(palace.branchIndex) &&
    DAC_LABELS.has(majors[0].brightness ?? '') &&
    !majors[0].sihuaTransform
  ) {
    extraAllowedSourceIds.push('TB-II.3.11');
    pushRule({
      ruleId: `TB-II.14.11-thien-tuong-dac-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.11',
      sourceId: 'TB-II.14.11',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Đắc tại mục 3.11',
      palace: 'Phu Thê',
      term: 'Thiên Tướng',
      conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Đắc`,
      placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
      flipConditionVi: buildFlipCondition(
        'Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
      ),
      meaningVi: 'Ở chuyện gắn bó lâu dài, cách đọc này chú ý khả năng hòa hợp khi sống chung và nhịp cam kết. Không dùng nó để ấn định tuổi kết hôn hay tiên đoán xa cách.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(['Thiên Tướng']),
    });
  }

  // 2. Glossary Phu Thê rules (careerRelationshipSourceReadings.ts + hanVietGlossary.ts)
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const solo = majors[0]!;
    const br = formatBrightnessVi(solo.brightness);

    if (solo.name === 'Thiên Đồng' && palace.branchVi === 'Mão') {
      pushRule({
        ruleId: 'TB-II.14.3-thien-dong-mao',
        system: 'tuvi-nam-phai',
        section: 'II.14.3',
        sourceId: 'TB-II.14.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.3',
        palace: 'Phu Thê',
        term: 'Thiên Đồng',
        conditionVi: 'Thiên Đồng đơn thủ tại Mão',
        placementVi: describePalacePlacement(palace, ['Thiên Đồng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thiên Đồng đơn thủ trực tiếp tại Mão; khác với Tỵ/Hợi ở Quan Lộc và đổi hướng ở chi khác hoặc khi có chính tinh đồng cung',
        ),
        meaningVi: 'Nguồn gắn vị trí này với việc chậm kết hôn thì dễ thuận hơn. Đây là một cách đọc, không dự báo thời điểm hay kết cục, và không dùng câu phân vai giới tính.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Đồng']),
      });
    }

    if (solo.name === 'Thái Âm' && ['Dậu', 'Tuất', 'Hợi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.8-thai-am-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.8',
        sourceId: 'TB-II.14.8',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.8',
        palace: 'Phu Thê',
        term: 'Thái Âm',
        conditionVi: `Thái Âm đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thái Âm']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Thái Âm đơn thủ trực tiếp tại Dậu/Tuất/Hợi; đổi hướng ở các chi khác hoặc khi có chính tinh đồng cung',
        ),
        meaningVi: 'Nguồn gắn vị trí này với sự hòa thuận lâu dài và có câu nhắc lập gia đình sớm. Đây là một cách đọc, không dự báo thời điểm kết hôn hay thuộc tính người phối ngẫu.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Thái Âm']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Dần', 'Thân'].includes(palace.branchVi)) {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-mieu-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát đơn thủ tại Dần/Thân (Miếu) khác sắc thái với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát tại Phu Thê ${palace.branchVi}, khi cả hai đều có chính kiến mạnh, việc thống nhất cách trao đổi khi bất đồng quan trọng hơn việc phân thắng thua.`,
        meaningVi: 'Nguồn bàn đến việc kết hôn muộn và tính cương cường của hai người. Đây không phải kết luận về thời điểm hay tính cách của bạn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Thìn', 'Tuất'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Hãm tại mục 3.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng thử thách hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
        ),
        practicalCueVi: `Với Thất Sát (Hãm) tại Phu Thê ${palace.branchVi}, nên trao đổi sớm về cách xử lý xung đột và tránh quyết định cảm tính lúc căng thẳng.`,
        meaningVi: 'Nguồn lưu ý đời sống chung dễ trải qua nhiều thử thách và xung đột cần xử lý kiên nhẫn. Không dùng câu sách để dự báo số lần kết hôn hay tai họa.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thất Sát' && ['Tý', 'Ngọ'].includes(palace.branchVi) && br === 'Miếu') {
      extraAllowedSourceIds.push('TB-II.3.13');
      pushRule({
        ruleId: `TB-II.14.13-that-sat-ty-ngo-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13; đối chiếu độ Miếu tại mục 3.13',
        palace: 'Phu Thê',
        term: 'Thất Sát',
        conditionVi: `Thất Sát đơn thủ tại ${palace.branchVi}, độ Miếu`,
        placementVi: describePalacePlacement(palace, ['Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'Thất Sát tại Tý/Ngọ (Miếu) khác sắc thái với Dần/Thân (Miếu) và Thìn/Tuất (Hãm), cũng khác khi đồng cung Liêm Trinh/Tử Vi/Vũ Khúc',
        ),
        meaningVi: 'Nguồn lưu ý dễ bất hòa nếu cam kết quá sớm và gợi ý dành đủ thời gian tìm hiểu trước khi gắn bó. Đây là cách đọc để đối chiếu, không dự báo chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thất Sát']),
      });
    }

    if (solo.name === 'Thiên Tướng' && ['Mão', 'Dậu'].includes(palace.branchVi) && br === 'Hãm') {
      extraAllowedSourceIds.push('TB-II.3.11');
      pushRule({
        ruleId: `TB-II.14.11-thien-tuong-ham-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11; đối chiếu độ Hãm tại mục 3.11',
        palace: 'Phu Thê',
        term: 'Thiên Tướng',
        conditionVi: `Thiên Tướng đơn thủ tại ${palace.branchVi}, độ Hãm`,
        placementVi: describePalacePlacement(palace, ['Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) có nhiều trở ngại hơn so với Tỵ/Hợi/Sửu/Mùi (Đắc), và đổi hướng khi có Tử Vi, Liêm Trinh hoặc Vũ Khúc đồng cung',
        ),
        practicalCueVi: `Với Thiên Tướng (Hãm) tại Phu Thê ${palace.branchVi}, nên cho giai đoạn tìm hiểu và thống nhất kỳ vọng thêm thời gian trước khi cam kết lớn.`,
        meaningVi: 'Nguồn lưu ý dễ gặp trở ngại trong giai đoạn tiến tới gắn bó và gợi ý chậm nhịp lập gia đình để giảm va chạm. Đây không phải dự báo chia ly hay định sẵn tuổi kết hôn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thiên Tướng']),
      });
    }
  }

  // 3. Extra 2-star Phu Thê combinations (Liêm–Tướng, Vũ–Tướng, Vũ–Sát, Tử–Sát)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    if (majorNames.has('Thiên Tướng') && majorNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.11-liem-trinh-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11',
        palace: 'Phu Thê',
        term: 'Liêm Trinh – Thiên Tướng',
        conditionVi: `Liêm Trinh và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Liêm Trinh', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với Vũ–Tướng hay đơn thủ Sửu/Mùi/Tỵ/Hợi',
        ),
        practicalCueVi: `Với Liêm Trinh – Thiên Tướng tại Phu Thê ${palace.branchVi}, nên chú ý hạ nhiệt sớm khi bất đồng quan điểm để tránh tranh luận kéo dài.`,
        meaningVi: 'Nguồn lưu ý hai người dễ nảy sinh bất hòa nếu thiếu cách dung hòa trong đời sống chung. Đây là điểm cần chú ý, không phải dự báo chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Liêm Trinh', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thiên Tướng') && majorNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.11-vu-khuc-thien-tuong-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.11',
        sourceId: 'TB-II.14.11',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.11',
        palace: 'Phu Thê',
        term: 'Vũ Khúc – Thiên Tướng',
        conditionVi: `Vũ Khúc và Thiên Tướng đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thiên Tướng']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; bỏ câu phân vai giới tính của sách',
        ),
        practicalCueVi: `Với Vũ Khúc – Thiên Tướng tại Phu Thê ${palace.branchVi}, khi cả hai đều cứng cỏi, việc phân định rõ ranh giới quyết định chung–riêng giúp giảm xích mích về sau.`,
        meaningVi: 'Nguồn mô tả cả hai bên đều có cá tính vững, giai đoạn đầu dễ hòa thuận nhưng về sau dễ phát sinh xích mích khi giữ ý riêng. Không dùng đoạn này để gán vai giới tính hay bảo đảm tài sản.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thiên Tướng']),
      });
    }
    if (majorNames.has('Thất Sát') && majorNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.13-vu-khuc-that-sat-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Vũ Khúc – Thất Sát',
        conditionVi: `Vũ Khúc và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Vũ Khúc', 'Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với Tử–Sát (Tỵ/Hợi) hoặc Liêm–Sát (Sửu/Mùi)',
        ),
        practicalCueVi: `Với Vũ Khúc – Thất Sát tại Phu Thê ${palace.branchVi}, cần sớm gỡ những khác biệt nhỏ trước khi tích tụ thành tranh chấp cứng nhắc giữa hai lập trường mạnh.`,
        meaningVi: 'Nguồn lưu ý mức căng thẳng dễ cao khi cả hai giữ lập trường mạnh và cần ranh giới giao tiếp rõ ràng. Không diễn giải câu sách thành dự báo tai họa hay chia ly.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Vũ Khúc', 'Thất Sát']),
      });
    }
    if (majorNames.has('Thất Sát') && majorNames.has('Tử Vi') && ['Tỵ', 'Hợi'].includes(palace.branchVi)) {
      pushRule({
        ruleId: `TB-II.14.13-tu-vi-that-sat-${slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.13',
        sourceId: 'TB-II.14.13',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.13',
        palace: 'Phu Thê',
        term: 'Tử Vi – Thất Sát',
        conditionVi: `Tử Vi và Thất Sát đồng cung tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Tử Vi', 'Thất Sát']),
        flipConditionVi: buildFlipCondition(
          'chỉ áp dụng khi Tử Vi và Thất Sát cùng cư trực tiếp tại Tỵ/Hợi; đổi hướng nếu đơn thủ hoặc đổi cặp chính tinh',
        ),
        meaningVi: 'Nguồn nêu giai đoạn đầu dễ có trở ngại và gợi ý chậm nhịp cam kết thì dễ ổn định hơn về sau. Đây là cách đọc tham khảo, không định sẵn thời điểm kết hôn.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Tử Vi', 'Thất Sát']),
      });
    }
  }

  // 4. Auxiliary Phu Thê rules (guarded by isPalaceClear)
  if (clear) {
    if (hasMinor('Văn Xương') && hasMinor('Văn Khúc')) {
      pushRule({
        ruleId: 'TB-II.14.16-xuong-khuc',
        system: 'tuvi-nam-phai',
        section: 'II.14.16',
        sourceId: 'TB-II.14.16',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.16',
        palace: 'Phu Thê',
        term: 'Văn Xương – Văn Khúc',
        conditionVi: `Văn Xương và Văn Khúc cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Văn Xương', 'Văn Khúc']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Văn Xương và Văn Khúc cùng cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn đề cập học thức của người bạn đời và sự hòa hợp khi sống chung. Đây không phải bảo đảm về một mối quan hệ.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Văn Xương', 'Văn Khúc']),
      });
    }
    if (hasMinor('Lộc Tồn')) {
      pushRule({
        ruleId: 'TB-II.14.23-loc-ton',
        system: 'tuvi-nam-phai',
        section: 'II.14.23',
        sourceId: 'TB-II.14.23',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.23',
        palace: 'Phu Thê',
        term: 'Lộc Tồn',
        conditionVi: `Lộc Tồn tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Lộc Tồn']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Lộc Tồn cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn nhắc cân nhắc thời điểm kết hôn khi xem sự hòa hợp. Điều này không quy định tuổi kết hôn hay bảo đảm quan hệ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Lộc Tồn']),
      });
    }
    if (hasMinor('Thiên Mã')) {
      pushRule({
        ruleId: 'TB-II.14.24-thien-ma',
        system: 'tuvi-nam-phai',
        section: 'II.14.24',
        sourceId: 'TB-II.14.24',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.24',
        palace: 'Phu Thê',
        term: 'Thiên Mã',
        conditionVi: `Thiên Mã tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thiên Mã']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Thiên Mã cư trực tiếp tại Phu Thê; khác với Thiên Mã ở Quan Lộc hay Tài Bạch'),
        meaningVi: 'Nguồn liên hệ sự gặp gỡ của vợ chồng với nơi xa. Điều này không xác định nơi hay thời điểm gặp gỡ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Thiên Mã']),
      });
    }
    if (hasMinor('Thái Tuế')) {
      pushRule({
        ruleId: 'TB-II.14.25-thai-tue',
        system: 'tuvi-nam-phai',
        section: 'II.14.25',
        sourceId: 'TB-II.14.25',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.25',
        palace: 'Phu Thê',
        term: 'Thái Tuế',
        conditionVi: `Thái Tuế tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Thái Tuế']),
        flipConditionVi: buildFlipCondition(
          'chỉ xét khi Thái Tuế cư trực tiếp tại Phu Thê; một phụ tinh đơn lẻ đổi sắc thái mạnh theo chính tinh và các sao đồng cung',
        ),
        meaningVi: 'Nguồn lưu ý Thái Tuế tại Phu Thê có thể đi cùng xích mích trong gia đình. Một sao riêng không quyết định chất lượng hay kết cục quan hệ.',
        direction: 'friction',
        status: 'matched',
        factIds: factIdsFor(['Thái Tuế']),
      });
    }
    if (hasMinor('Phục Binh')) {
      pushRule({
        ruleId: 'TB-II.14.26-phuc-binh',
        system: 'tuvi-nam-phai',
        section: 'II.14.26',
        sourceId: 'TB-II.14.26',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.26',
        palace: 'Phu Thê',
        term: 'Phục Binh',
        conditionVi: `Phục Binh tọa thủ tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Phục Binh']),
        flipConditionVi: buildFlipCondition('chỉ xét khi Phục Binh cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn xét việc hai người đã quen biết và qua lại trước khi kết hôn. Đây không phải khẳng định về câu chuyện của bạn.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(['Phục Binh']),
      });
    }
    if (hasMinor('Ân Quang') && hasMinor('Thiên Quý')) {
      pushRule({
        ruleId: 'TB-II.14.28-an-quang-thien-quy',
        system: 'tuvi-nam-phai',
        section: 'II.14.28',
        sourceId: 'TB-II.14.28',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.28',
        palace: 'Phu Thê',
        term: 'Ân Quang – Thiên Quý',
        conditionVi: `Ân Quang và Thiên Quý cùng tọa tại ${palace.branchVi}`,
        placementVi: describePalacePlacement(palace, ['Ân Quang', 'Thiên Quý']),
        flipConditionVi: buildFlipCondition('yêu cầu đồng thời cả Ân Quang và Thiên Quý cùng cư trực tiếp tại Phu Thê'),
        meaningVi: 'Nguồn liên hệ tình nghĩa với việc kết đôi. Đây là một cách đọc, không xác định câu chuyện của hai người.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(['Ân Quang', 'Thiên Quý']),
      });
    }
  }

  // 5. Hóa Kỵ at Phu Thê (II.14.22, guarded by !tuanTrung && !trietLo)
  const residents = [...majors, ...minors];
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  if (hasKy && !palace.tuanTrung && !palace.trietLo) {
    const isDac = HOA_KY_DAC_BRANCHES.has(palace.branchVi);
    extraAllowedSourceIds.push('TB-II.3.26');
    pushRule({
      ruleId: `TB-II.14.22-hoa-ky-${slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.22',
      sourceId: 'TB-II.14.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.22',
      palace: 'Phu Thê',
      term: 'Hóa Kỵ',
      conditionVi: `Hóa Kỵ tại cung ${palace.branchVi}`,
      placementVi: describePalacePlacement(palace, ['Hóa Kỵ']),
      flipConditionVi: `Điều kiện làm đổi lời luận: một sao Hóa Kỵ riêng không quyết định kết cục quan hệ; tại chi ${palace.branchVi}${isDac ? ' (mục 3.26 xếp Đắc địa)' : ''}, lời luận còn thay đổi mạnh theo chính tinh đồng cung, Tuần/Triệt và các sao hội hợp; không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.`,
      meaningVi: 'Nguồn lưu ý khả năng bất đồng trong quan hệ vợ chồng. Một yếu tố riêng không quyết định chất lượng hay kết cục của mối quan hệ.',
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(['Hóa Kỵ']),
    });
  }

  return { rules, extraAllowedSourceIds };
}

function aggregateTuViDirection(rules: readonly EvidenceMatchedRule[]): IndependentDirection {
  const dirs = new Set<'steady' | 'friction'>();
  for (const r of rules) {
    if (r.system !== 'tuvi-nam-phai') continue;
    if (r.direction === 'steady' || r.direction === 'friction') {
      dirs.add(r.direction);
    }
  }
  if (dirs.size !== 1) return 'undetermined';
  return [...dirs][0]!;
}

interface BaziTopicEval {
  readonly direction: IndependentDirection;
  readonly summaryVi: string;
  readonly anchorVi: string;
  readonly sourceId: string;
  readonly sourceVi: string;
  readonly flipVi: string;
  readonly ruleId?: string;
  readonly conditionVi?: string;
  readonly term?: string;
  readonly factIds: readonly string[];
}

function evaluateBaziPhuThe(
  bazi: TopicBaziInput,
  pillarFactIds: readonly string[],
  interactionFactIds: readonly string[],
): BaziTopicEval {
  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
    TopicBaziPillarInput,
  ];
  const dh = analyzeBranchHits(bazi.pillars, 2);
  const mh = analyzeBranchHits(bazi.pillars, 1);
  const baseSource = 'Tử Bình Chân Thuyên, mục Luận thê tử (xét cung phối ngẫu ở chi ngày phối với nguyệt lệnh và hình/xung) và mục Luận hình xung hội hợp giải pháp.';
  const baseFlip = 'Điều kiện đổi nhận định Bát Tự: nếu chi ngày có hội hợp giải xung/hình, hoặc tương quan giữa chi ngày và dụng thần nguyệt lệnh thay đổi theo giờ sinh, thì hướng nhận định này sẽ đổi.';
  const dayMonthFacts = pillarFactIds.filter((id) => id.includes(':month') || id.includes(':day') || id.includes(':hour'));

  if (dh.definiteHarm && !dh.hasHop) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự ghi nhận ${dh.harmLabels[0]} tác động trực tiếp vào cung phối ngẫu (chi ngày ${dy.branchVi}) mà không có lục hợp/tam hợp giải trừ; theo Luận thê tử, tọa hạ hình xung là tín hiệu dễ nảy sinh va chạm hoặc trắc trở trong đời sống chung (không dự báo chia ly).`,
      anchorVi: `chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]}`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-TOA-HA-HINH-XUNG',
      term: 'Chi ngày tọa hạ hình xung',
      conditionVi: `Chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]} không có hội hợp giải trừ`,
      factIds: [...dayMonthFacts, ...interactionFactIds].slice(0, 6),
    };
  }

  if ((dh.definiteHarm && dh.hasHop) || dh.partialTamHinh || dh.hasHaiOrPha || mh.definiteHarm || mh.partialTamHinh) {
    return {
      direction: 'undetermined',
      summaryVi: `Bát Tự có chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} kèm tương tác phức hợp (hội hợp xen xung/hình hoặc hại/phá); theo Tử Bình Chân Thuyên, chưa đủ cơ sở chốt một chiều thuận hay nghịch cho cung phối ngẫu.`,
      anchorVi: `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi} có tương tác phức hợp`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
    };
  }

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
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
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
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && ['Thực Thần', 'Thương Quan', 'Chính Quan'].includes(dyGod) && !hasGod('Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ sinh/bảo hộ dụng thần và không bị hình/xung/phá/hại; theo Luận thê tử, đây là thế tương trợ thuận nhịp (không gán tốt/xấu cố định cho từng thập thần).`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu trợ dụng thần nguyệt lệnh',
      conditionVi: `${pairAnchor}, không bị hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Chính Quan' && ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(dyGod) && !hasGod('Thương Quan', 'Thất Sát')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ hộ Chính Quan, không hình/xung/phá/hại và không Thương Quan lộ phá — nghiêng về thế tương trợ ổn định.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu trợ hộ Chính Quan nguyệt lệnh',
      conditionVi: `${pairAnchor}, không hình/xung/phá/hại và không Thương Quan lộ phá`,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && dyGod === 'Chính Quan' && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}), cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Chính Quan tương sinh Ấn, không bị Tài lộ phá Ấn và không bị hình/xung/phá/hại — theo Luận thê tử, đây là thế cung phối ngẫu trợ lực cho toàn cục.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu Quan–Ấn tương sinh',
      conditionVi: `${pairAnchor}, không Tài lộ phá Ấn và không hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Thất Sát' && ['Thực Thần', 'Thương Quan'].includes(dyGod) && !hasGod('Chính Tài', 'Thiên Tài')) {
    return {
      direction: 'steady',
      summaryVi: `Bát Tự lấy nguyệt lệnh Thất Sát (${mo.branchVi}), chi ngày ${dy.branchVi} mang bản khí ${dyGod} có vai trò chế phục Sát và không bị hình/xung/phá/hại; theo Luận thê tử, trường hợp này cung phối ngẫu đứng vai trò hỗ trợ tích cực.`,
      anchorVi: pairAnchor,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      term: 'Cung phối ngẫu chế phục Thất Sát nguyệt lệnh',
      conditionVi: `${pairAnchor}, không Tài lộ và không hình/xung/phá/hại`,
      factIds: dayMonthFacts,
    };
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && ['Chính Tài', 'Thiên Tài'].includes(dyGod)) {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh ${moGod} (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} tương khắc dụng thần Ấn; theo Luận thê tử, thế khắc dụng thần ở chi ngày dễ tạo lệch nhịp cần dung hòa.`,
      anchorVi: `${pairAnchor} (khắc dụng thần Ấn)`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      term: 'Chi ngày khắc dụng thần Ấn nguyệt lệnh',
      conditionVi: `${pairAnchor} tương khắc dụng thần Ấn`,
      factIds: dayMonthFacts,
    };
  }

  if (moGod === 'Chính Quan' && dyGod === 'Thương Quan') {
    return {
      direction: 'friction',
      summaryVi: `Bát Tự lấy nguyệt lệnh Chính Quan (${mo.branchVi}) nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Thương Quan tương khắc Chính Quan; theo Luận thê tử, đây là điểm dễ sinh bất đồng khi chung sống.`,
      anchorVi: `${pairAnchor} (Thương Quan khắc Chính Quan)`,
      sourceId: 'ZBZQ-LUAN-THE-TU',
      sourceVi: baseSource,
      flipVi: baseFlip,
      ruleId: 'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      term: 'Chi ngày Thương Quan khắc Chính Quan',
      conditionVi: `${pairAnchor} tương khắc Chính Quan`,
      factIds: dayMonthFacts,
    };
  }

  return {
    direction: 'undetermined',
    summaryVi: `Bát Tự có nguyệt lệnh ${mo.branchVi} (${moGod}) và chi ngày ${dy.branchVi} (${dyGod}) không hình/xung trực tiếp, nhưng không rơi vào cặp tương trợ hay tương khắc dứt khoát nêu tại mục Luận thê tử; chưa đủ căn cứ chốt hướng riêng về quan hệ.`,
    anchorVi: pairAnchor,
    sourceId: 'ZBZQ-LUAN-THE-TU',
    sourceVi: baseSource,
    flipVi: baseFlip,
    factIds: dayMonthFacts,
  };
}

function synthesizePhuTheCrossCheck(
  tuviDirection: IndependentDirection,
  baziEval: BaziTopicEval,
  tuviAnchor: string,
): EvidenceCrossCheck {
  if (tuviDirection === 'undetermined' || baziEval.direction === 'undetermined') {
    const why = tuviDirection === 'undetermined' && baziEval.direction === 'undetermined'
      ? 'Cả Tử Vi lẫn Bát Tự hiện chưa hội đủ điều kiện đơn chiều trên cùng câu hỏi này.'
      : tuviDirection === 'undetermined'
        ? 'Phần Tử Vi hiện chỉ nêu yếu tố định hướng/nhịp độ hoặc có tín hiệu đan xen, chưa đủ để chốt cùng hướng hay khác hướng với Bát Tự.'
        : 'Phần Bát Tự hiện chưa đủ điều kiện thành cách hay phá cách dứt khoát theo Tử Bình Chân Thuyên để đối chiếu cùng hướng hay khác hướng với Tử Vi.';
    return {
      verdict: 'thieu_can_cu',
      verdictLabelVi: 'Thiếu căn cứ để đối chiếu hai hệ',
      tuviDirection,
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi: `${why} Giữ riêng từng dữ kiện, không tự gán đồng thuận.`,
      practicalShiftVi: `Tác động tới gợi ý thực hành: Bát Tự (${baziEval.anchorVi}) và Tử Vi (${tuviAnchor}) chưa đủ căn cứ chốt cùng hướng hay khác hướng trên câu hỏi tình cảm này, nên giữ nguyên phạm vi gợi ý theo điều kiện cụ thể của Tử Vi và đọc tách biệt dữ kiện Bát Tự, không tự suy ra đồng thuận.`,
      baziSourceId: baziEval.sourceId,
      baziSourceVi: baziEval.sourceVi,
      flipConditionVi: baziEval.flipVi,
    };
  }

  if (tuviDirection === baziEval.direction) {
    const shared = tuviDirection === 'steady'
      ? 'cả Tử Vi (cung Phu Thê) lẫn Bát Tự (cung phối ngẫu – nguyệt lệnh) đều độc lập nghiêng về hướng thuận nhịp và có điểm tương trợ'
      : 'cả Tử Vi (cung Phu Thê) lẫn Bát Tự (cung phối ngẫu – nguyệt lệnh) đều độc lập lưu ý điểm dễ phát sinh va chạm, cần chú ý cách dung hòa';
    const practicalShiftVi = tuviDirection === 'steady'
      ? `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập cùng hướng tương trợ, phần gợi ý tập trung duy trì nhịp trao đổi minh bạch và nuôi dưỡng điểm chung bền vững thay vì dè chừng thái quá; vẫn giữ ranh giới tham khảo, không bảo đảm kết cục quan hệ.`
      : `Tác động tới gợi ý thực hành: vì cả ${tuviAnchor} lẫn Bát Tự (${baziEval.anchorVi}) đều độc lập lưu ý nguy cơ va chạm, phần gợi ý ưu tiên làm chậm nhịp cam kết lớn và thống nhất nguyên tắc xử lý bất đồng từ sớm trước khi gộp quyết định sống chung.`;
    return {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng giữa Tử Vi và Bát Tự',
      tuviDirection,
      baziDirection: baziEval.direction,
      baziSummaryVi: baziEval.summaryVi,
      comparisonSummaryVi: `Đối chiếu độc lập trên cùng câu hỏi cho thấy ${shared}. Đây là sự tương đồng giữa hai khung tham chiếu cổ điển, không phải dự báo chắc chắn hay nhãn tốt/xấu cố định.`,
      practicalShiftVi,
      baziSourceId: baziEval.sourceId,
      baziSourceVi: baziEval.sourceVi,
      flipConditionVi: baziEval.flipVi,
    };
  }

  const diff = tuviDirection === 'steady'
    ? 'Tử Vi tại cung Phu Thê nghiêng về khả năng tìm tiếng nói chung, trong khi Bát Tự lại ghi nhận tương tác hình/xung hoặc khắc dụng thần ở chi ngày cần chú ý dung hòa'
    : 'Tử Vi tại cung Phu Thê lưu ý dễ nảy sinh bất đồng, trong khi Bát Tự lại ghi nhận cung phối ngẫu ở chi ngày yên ổn và trợ lực cho dụng thần nguyệt lệnh';
  const practicalShiftVi = tuviDirection === 'steady'
    ? `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) nghiêng về khả năng tìm tiếng nói chung nhưng Bát Tự (${baziEval.anchorVi}) ghi nhận hình/xung hoặc lệch nhịp tại cung phối ngẫu, nên phần gợi ý không mặc định mọi khâu sinh hoạt đều êm xuôi mà trì hoãn cam kết khó đảo ngược cho tới khi hai bên kiểm chứng cách giải quyết mâu thuẫn thực tế.`
    : `Tác động tới gợi ý thực hành: Tử Vi (${tuviAnchor}) lưu ý dễ bất đồng nhưng Bát Tự (${baziEval.anchorVi}) lại cho thấy cung phối ngẫu yên ổn và trợ dụng thần, nên phần gợi ý tránh kết luận bi quan một chiều mà tách rõ điểm dễ cọ xát để đối thoại có ranh giới thay vì đóng lại khả năng đồng hành.`;

  return {
    verdict: 'khac_huong',
    verdictLabelVi: 'Khác hướng giữa Tử Vi và Bát Tự',
    tuviDirection,
    baziDirection: baziEval.direction,
    baziSummaryVi: baziEval.summaryVi,
    comparisonSummaryVi: `Hai hệ cho hai góc nhìn khác nhau trên cùng câu hỏi: ${diff}. Không gộp thành một điểm trung bình; nên đọc song song cả hai điều kiện nguồn.`,
    practicalShiftVi,
    baziSourceId: baziEval.sourceId,
    baziSourceVi: baziEval.sourceVi,
    flipConditionVi: baziEval.flipVi,
  };
}

function describeTuViAnchor(palace: TopicPalaceInput, rules: readonly EvidenceMatchedRule[]): string {
  const starNames = palace.majorStars.length > 0
    ? palace.majorStars.map((s) => s.name).join(' – ')
    : [...new Set(rules.filter((r) => r.system === 'tuvi-nam-phai').map((r) => r.term))].join(', ');
  return starNames
    ? `cung ${palace.palaceName} tại chi ${palace.branchVi} (${starNames})`
    : `cung ${palace.palaceName} tại chi ${palace.branchVi}`;
}

export function buildTopicEvidencePacketCore(
  chart: TopicChartInput,
  topic: GroundedReadingTopic,
): ReadingEvidencePacket {
  const palaceName: 'Phu Thê' | 'Quan Lộc' = topic === 'phu-the' ? 'Phu Thê' : 'Quan Lộc';
  const topicLabelVi = topic === 'phu-the' ? 'Tình cảm (Phu Thê)' : 'Nghề nghiệp (Quan Lộc)';

  // 1. Unknown hour: strictly date-only 3-pillar Bát Tự, zero 12-palace facts or rules
  if (!chart.hourKnown) {
    const { facts: dateOnlyFacts } = collectBaziFacts(chart.bazi, false);
    const abstentionReasonVi =
      `Chưa có giờ sinh nên hệ thống không an 12 cung Tử Vi và không luận riêng ${topicLabelVi}; chỉ hiển thị dữ kiện ba trụ ngày sinh (Năm, Tháng, Ngày) làm mốc tham khảo.`;
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: false,
      palaceName,
      facts: dateOnlyFacts,
      matchedRules: [],
      blockedOrAbstained: [
        {
          ruleId: `ABSTAIN-UNKNOWN-HOUR-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'unknown_hour',
          reasonVi: abstentionReasonVi,
          status: 'abstained',
        },
      ],
      allowedSourceIds: [],
      allowedSourceBySystem: {
        'tuvi-nam-phai': [],
        'bazi-zbzq': [],
      },
      crossCheck: null,
      uncertainty: {
        hourKnown: false,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: false,
        hasDeterminedBazi: false,
        abstentionReasonVi,
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  const palace = chart.palacesByBranch.find((p) => p.palaceName === palaceName);
  const baziTargetIdx: 1 | 2 = topic === 'phu-the' ? 2 : 1;
  const { facts: baziFacts, pillarFactIds, interactionFactIds } = collectBaziFacts(chart.bazi, true, baziTargetIdx);

  if (!palace) {
    const abstentionReasonVi = `Chưa có dữ kiện cung ${palaceName} trong lá số nên không đủ căn cứ luận ${topicLabelVi}.`;
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: true,
      palaceName,
      facts: baziFacts,
      matchedRules: [],
      blockedOrAbstained: [
        {
          ruleId: `ABSTAIN-MISSING-PALACE-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'no_verified_rule',
          reasonVi: abstentionReasonVi,
          status: 'abstained',
        },
      ],
      allowedSourceIds: [],
      allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
      crossCheck: null,
      uncertainty: {
        hourKnown: true,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: false,
        hasDeterminedBazi: false,
        abstentionReasonVi,
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  const { facts: palaceFacts, palaceFactId, factIdByStarName, hoaKyFactId } = collectPalaceFacts(palace);
  const allFacts: EvidenceFact[] = [...palaceFacts, ...baziFacts];

  // 2. Non-Nam-Phai silo: abstain honestly (Tân Biên verified rules are Nam Phái only)
  if (chart.silo !== 'nam-phai') {
    const abstentionReasonVi = `Chưa có quy tắc nguồn đã rà cho ${palaceName} ở hệ phái ${chart.silo}; tập đối chiếu Tân Biên hiện chỉ áp dụng cho Nam Phái.`;
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: true,
      palaceName,
      facts: allFacts,
      matchedRules: [],
      blockedOrAbstained: [
        {
          ruleId: `BLOCK-SILO-${topic.toUpperCase()}`,
          system: 'tuvi-nam-phai',
          palace: palaceName,
          blockerCode: 'non_nam_phai_silo',
          reasonVi: abstentionReasonVi,
          status: 'blocked',
        },
      ],
      allowedSourceIds: [],
      allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
      crossCheck: null,
      uncertainty: {
        hourKnown: true,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: false,
        hasDeterminedBazi: false,
        abstentionReasonVi,
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  // 3. Slice 1 handles Phu Thê; Slice 2 extends Quan Lộc (nghe-nghiep)
  if (topic === 'phu-the') {
    const { rules: tuviRules, extraAllowedSourceIds } = extractPhuTheTuViRules(
      palace,
      palaceFactId,
      factIdByStarName,
      hoaKyFactId,
    );

    if (tuviRules.length === 0) {
      const { blockers, abstentionReasonVi } = buildPalaceBlockers(palace);
      return {
        schemaVersion: '1.0.0',
        topic,
        topicLabelVi,
        silo: chart.silo,
        hourKnown: true,
        palaceName,
        facts: allFacts,
        matchedRules: [],
        blockedOrAbstained: blockers,
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: {
          hourKnown: true,
          hourCertaintyMode: chart.hourCertaintyMode,
          hasMatchedTuViRule: false,
          hasDeterminedBazi: false,
          abstentionReasonVi,
          missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
        },
      };
    }

    const tuviDirection = aggregateTuViDirection(tuviRules);
    const matchedRules: EvidenceMatchedRule[] = [...tuviRules];
    const blockedOrAbstained: EvidenceBlockedRule[] = [];
    const tuviSources = new Set<string>([
      ...tuviRules.map((r) => r.sourceId),
      ...extraAllowedSourceIds,
    ]);
    const baziSources = new Set<string>();
    let crossCheck: EvidenceCrossCheck | null = null;
    let hasDeterminedBazi = false;

    if (hasValidFourPillars(chart.bazi)) {
      const baziEval = evaluateBaziPhuThe(chart.bazi, pillarFactIds, interactionFactIds);
      const tuviAnchor = describeTuViAnchor(palace, tuviRules);
      crossCheck = synthesizePhuTheCrossCheck(tuviDirection, baziEval, tuviAnchor);
      baziSources.add('ZBZQ-LUAN-THE-TU');
      baziSources.add('ZBZQ-HINH-XUNG');

      if (baziEval.direction !== 'undetermined' && baziEval.ruleId) {
        hasDeterminedBazi = true;
        matchedRules.push({
          ruleId: baziEval.ruleId,
          system: 'bazi-zbzq',
          section: 'ZBZQ-LUAN-THE-TU',
          sourceId: baziEval.sourceId,
          sourceLabelVi: baziEval.sourceVi,
          palace: 'Bát Tự · Chi Ngày',
          term: baziEval.term ?? 'Cung phối ngẫu Bát Tự',
          conditionVi: baziEval.conditionVi ?? baziEval.anchorVi,
          placementVi: `Bát Tự: ${baziEval.anchorVi}.`,
          flipConditionVi: baziEval.flipVi,
          meaningVi: baziEval.summaryVi,
          direction: baziEval.direction,
          status: 'matched',
          factIds: baziEval.factIds.length > 0 ? baziEval.factIds : pillarFactIds,
        });
      } else {
        blockedOrAbstained.push({
          ruleId: 'ABSTAIN-ZBZQ-PT-UNDETERMINED',
          system: 'bazi-zbzq',
          palace: 'Bát Tự · Chi Ngày',
          blockerCode: 'bazi_undetermined',
          reasonVi: baziEval.summaryVi,
          status: 'abstained',
        });
      }
    }

    const allowedTuVi = [...tuviSources];
    const allowedBazi = [...baziSources];
    return {
      schemaVersion: '1.0.0',
      topic,
      topicLabelVi,
      silo: chart.silo,
      hourKnown: true,
      palaceName,
      facts: allFacts,
      matchedRules,
      blockedOrAbstained,
      allowedSourceIds: [...allowedTuVi, ...allowedBazi],
      allowedSourceBySystem: {
        'tuvi-nam-phai': allowedTuVi,
        'bazi-zbzq': allowedBazi,
      },
      crossCheck,
      uncertainty: {
        hourKnown: true,
        hourCertaintyMode: chart.hourCertaintyMode,
        hasMatchedTuViRule: true,
        hasDeterminedBazi,
        missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
      },
    };
  }

  // Fallback for nghe-nghiep before Slice 2 extension
  const abstentionReasonVi = `Chưa có quy tắc nguồn đã rà cho ${palaceName} ở lá số này.`;
  return {
    schemaVersion: '1.0.0',
    topic,
    topicLabelVi,
    silo: chart.silo,
    hourKnown: true,
    palaceName,
    facts: allFacts,
    matchedRules: [],
    blockedOrAbstained: [
      {
        ruleId: 'ABSTAIN-NGHE-PENDING-SLICE2',
        system: 'tuvi-nam-phai',
        palace: palaceName,
        blockerCode: 'no_verified_rule',
        reasonVi: abstentionReasonVi,
        status: 'abstained',
      },
    ],
    allowedSourceIds: [],
    allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
    crossCheck: null,
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: chart.hourCertaintyMode,
      hasMatchedTuViRule: false,
      hasDeterminedBazi: false,
      abstentionReasonVi,
      missingSourceIds: MISSING_CLASSICAL_SOURCE_IDS,
    },
  };
}
