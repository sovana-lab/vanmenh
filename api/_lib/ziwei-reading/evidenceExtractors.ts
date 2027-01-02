import type {
  EvidenceBlockedRule,
  EvidenceBlockerCode,
  GroundedSystemId,
  ReadingEvidencePacket,
} from '../../../shared/contracts/groundedReadingTypes.js';
import type {
  ReadingBaziDaiVanInput,
  ReadingPalaceAgeMeta,
  ReadingPalaceSnapshot,
  ReadingSihuaTransformInput,
  ReadingTamPhuongSnapshot,
  ReadingTimingContextInput,
} from '../../../shared/contracts/readingDocument.js';
import type { TopicStarInput } from '../../../shared/engine/helpers/palaceHelpers.js';
import type { TopicBaziInput } from '../../../shared/engine/composer/topicEvidenceCore.js';
import { lookupTanBienNapAm } from '../../../shared/engine/rules/tanBienExpandedRules.js';
import {
  resolveEffectiveBaziDungThan,
  type BaziGuardDungThanSynthesisInput,
} from '../../../shared/engine/helpers/baziPolicyGuard.js';
import type {
  BaziFiveElementVi,
  BundleForEvidenceInput,
  BundlePalaceForEvidence,
  NormalizedSilo,
  RawAppliedDefeater,
  RawBundleSihuaItem,
} from './evidenceTypes.js';

export function normalizeBacPhaiStarName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed === 'Tả Phù' ? 'Tả Phụ' : trimmed;
}

const VALID_EVIDENCE_BLOCKER_CODES = new Set<EvidenceBlockerCode>([
  'unknown_hour',
  'non_nam_phai_silo',
  'tuan_trung',
  'triet_lo',
  'vo_chinh_dieu',
  'kinh_duong',
  'hoa_ky',
  'thien_hinh',
  'compound_hoa_ky',
  'hoa_ky_exception',
  'sat_tinh',
  'khoi_hinh',
  'song_hao_or_thien_hinh',
  'that_sat_ham_blocked',
  'missing_annual_summary',
  'no_verified_rule',
  'bazi_undetermined',
]);

export function mapAppliedDefeatersToBlockedRules(
  rawDefeaters: readonly RawAppliedDefeater[] | undefined,
  packet: ReadingEvidencePacket,
): readonly EvidenceBlockedRule[] {
  if (!Array.isArray(rawDefeaters) || rawDefeaters.length === 0) {
    return packet.blockedOrAbstained;
  }
  const matchedById = new Map(packet.matchedRules.map((r) => [r.ruleId, r]));
  const seen = new Set(
    packet.blockedOrAbstained.map((b) => `${b.ruleId}::${b.blockerCode}::${b.reasonVi}`),
  );
  const next: EvidenceBlockedRule[] = [...packet.blockedOrAbstained];

  for (const d of rawDefeaters) {
    if (!d || typeof d !== 'object') continue;
    const targetRuleId =
      typeof d.targetRuleId === 'string' && d.targetRuleId.trim()
        ? d.targetRuleId.trim()
        : typeof d.target_rule_id === 'string' && d.target_rule_id.trim()
          ? d.target_rule_id.trim()
          : '';
    const defeaterRuleId =
      typeof d.defeaterRuleId === 'string' && d.defeaterRuleId.trim()
        ? d.defeaterRuleId.trim()
        : typeof d.defeater_rule_id === 'string' && d.defeater_rule_id.trim()
          ? d.defeater_rule_id.trim()
          : '';
    const ruleId = targetRuleId || defeaterRuleId;
    if (!ruleId) continue;

    const matched = matchedById.get(ruleId);
    const rawSystem = typeof d.system === 'string' ? d.system.trim() : '';
    const system: GroundedSystemId =
      rawSystem === 'tuvi-nam-phai' || rawSystem === 'bazi-zbzq'
        ? rawSystem
        : matched
          ? matched.system
          : /^(?:BZ|ZBZQ|DTS)-/i.test(ruleId)
            ? 'bazi-zbzq'
            : 'tuvi-nam-phai';

    const palace =
      typeof d.palace === 'string' && d.palace.trim()
        ? d.palace.trim()
        : matched
          ? matched.palace
          : packet.palaceName;

    const rawBlocker =
      typeof d.blockerCode === 'string' && d.blockerCode.trim()
        ? d.blockerCode.trim()
        : typeof d.blocker_code === 'string' && d.blocker_code.trim()
          ? d.blocker_code.trim()
          : '';
    const blockerCode: EvidenceBlockerCode = VALID_EVIDENCE_BLOCKER_CODES.has(
      rawBlocker as EvidenceBlockerCode,
    )
      ? (rawBlocker as EvidenceBlockerCode)
      : 'sat_tinh';

    const reasonVi =
      typeof d.reasonVi === 'string' && d.reasonVi.trim()
        ? d.reasonVi.trim()
        : typeof d.reason_vi === 'string' && d.reason_vi.trim()
          ? d.reason_vi.trim()
          : defeaterRuleId
            ? `Bị chế ước bởi quy tắc ${defeaterRuleId}.`
            : 'Bị chế ước bởi quy tắc ngoại lệ.';

    const dedupeKey = `${ruleId}::${blockerCode}::${reasonVi}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    next.push({
      ruleId,
      system,
      palace,
      blockerCode,
      reasonVi,
      status: 'blocked',
    });
  }

  return next;
}

export const VALID_HEAVENLY_STEMS = new Set([
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
]);

export const SHICHEN_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

const VALID_EARTHLY_BRANCHES: ReadonlySet<string> = new Set(SHICHEN_BRANCHES);

const FIVE_ELEMENTS_CYCLE = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;

const STEM_TO_ELEMENT_VI: Readonly<Record<string, BaziFiveElementVi>> = {
  Giáp: 'Mộc', Ất: 'Mộc',
  Bính: 'Hỏa', Đinh: 'Hỏa',
  Mậu: 'Thổ', Kỷ: 'Thổ',
  Canh: 'Kim', Tân: 'Kim',
  Nhâm: 'Thủy', Quý: 'Thủy',
};

function normalizeFiveElementVi(raw: unknown): BaziFiveElementVi | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return FIVE_ELEMENTS_CYCLE.find((el) => el === trimmed);
}

function describePhuUcRoleVi(
  dmEl: BaziFiveElementVi | undefined,
  dungEl: BaziFiveElementVi,
  method?: string,
  strengthClass?: string | undefined,
  kyList: readonly BaziFiveElementVi[] = [],
): string {
  const dmIdx = dmEl ? FIVE_ELEMENTS_CYCLE.indexOf(dmEl) : -1;
  const dIdx = FIVE_ELEMENTS_CYCLE.indexOf(dungEl);
  const isChild = dmIdx >= 0 && (dmIdx + 1) % 5 === dIdx;
  const isParent = dmIdx >= 0 && (dIdx + 1) % 5 === dmIdx;
  const isSame = dmIdx >= 0 && dmIdx === dIdx;
  const isController = dmIdx >= 0 && (dIdx + 2) % 5 === dmIdx;
  const isControlled = dmIdx >= 0 && (dmIdx + 2) % 5 === dIdx;
  const isStrong = strengthClass === 'THAN_VUONG';

  if (method === 'THONG_QUAN') {
    const pair =
      dIdx >= 0
        ? ([FIVE_ELEMENTS_CYCLE[(dIdx + 4) % 5]!, FIVE_ELEMENTS_CYCLE[(dIdx + 1) % 5]!] as const)
        : null;
    const bridgeVi = pair
      ? `làm Dụng Thần thông quan giữa ${pair[0]} và ${pair[1]}`
      : 'làm Dụng Thần thông quan';
    if (isChild) {
      if (pair && kyList.includes(pair[1])) {
        return isStrong
          ? `chọn ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng và làm cầu thông quan dẫn truyền giữa ${pair[0]} và ${pair[1]} (hóa giải xung lực ${pair[0]}–${pair[1]} phản khắc khi thiếu ${dungEl}, đồng thời giữ tiết chế trước ${pair[1].toLowerCase()} khí quá vượng)`
          : `chọn ${dungEl} ${bridgeVi}, theo chiều ${dmEl} sinh ${dungEl} để dẫn truyền và hóa giải xung lực phản khắc mà vẫn tiết chế ${pair[1].toLowerCase()} khí`;
      }
      return isStrong
        ? `chọn ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng, đồng thời làm cầu thông quan giữa ${pair?.[0] ?? ''} và ${pair?.[1] ?? ''}`.replace(
            ', đồng thời làm cầu thông quan giữa  và ',
            ' và thông quan',
          )
        : `chọn ${dungEl} ${bridgeVi}, theo chiều ${dmEl} sinh ${dungEl} để điều hòa dòng khí`;
    }
    if (isParent) {
      return `chọn ${dungEl} ${bridgeVi}, theo chiều ${dungEl} sinh ${dmEl} để sinh trợ Nhật Chủ`;
    }
    return `chọn ${dungEl} ${bridgeVi} để điều hòa ngũ hành`;
  }
  if (isParent) return `chọn ${dungEl} theo chiều ${dungEl} sinh ${dmEl} làm Dụng Thần sinh trợ Nhật Chủ`;
  if (isSame) return `chọn ${dungEl} đồng hành làm Dụng Thần trợ lực cho Nhật Chủ`;
  if (isChild) {
    return isStrong
      ? `chọn ${dungEl} theo chiều ${dmEl} sinh ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng`
      : `chọn ${dungEl} theo chiều ${dmEl} sinh ${dungEl} làm Dụng Thần dẫn tiết và điều hòa khí cục`;
  }
  if (isController) return `chọn ${dungEl} làm Dụng Thần điều hòa và chế ${dmEl} khí`;
  if (isControlled) {
    return `chọn ${dungEl} hành Tài làm Dụng Thần hao tiết khí ${dmEl}${isStrong ? ' vượng' : ''}`;
  }
  return `chọn ${dungEl} làm Dụng Thần điều hòa Nhật Chủ`;
}

/**
 * Canonical 14 Chính tinh (Major Stars).
 * Strict taxonomy invariant: NO Chính tinh may EVER be classified into
 * Phụ tinh / Cát tinh (`catTinhVi`) or Sát/bại tinh (`satBaiTinhVi`), even
 * when carrying a Tứ Hóa transform (`Hóa Lộc/Quyền/Khoa/Kỵ`).
 */
const MAJOR_STAR_SET: ReadonlySet<string> = new Set([
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
]);

export const SIHUA_ORDER = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'] as const;

/**
 * Verified Nam Phái Tứ Hóa table (matches `sovana-kernel` 1-to-1).
 * Used ONLY as a last-resort fallback for synthetic Nam Phái fixtures that
 * supply `palace.stemVi` without `activeSheet.daiHanSihua` or `daiHanCycles`.
 */
const NAM_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  Giáp: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  Ất: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  Bính: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  Đinh: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  Mậu: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  Kỷ: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  Canh: ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
  Tân: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  Nhâm: ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'],
  Quý: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

/**
 * Canonical Bắc Phái Phi Tinh 10-stem Tứ Hóa table (matches `sovana-kernel/data/bac-phai-phi-tinh.json`).
 */
const BAC_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  Giáp: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  Ất: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  Bính: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  Đinh: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  Mậu: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  Kỷ: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  Canh: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  Tân: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  Nhâm: ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  Quý: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

const BAC_PHAI_CANH_VARIANTS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  'duong-vu-am-dong': ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  'duong-vu-dong-am': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
  'duong-vu-phu-dong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Đồng'],
  'duong-vu-phu-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Tướng'],
  'duong-vu-dong-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thiên Tướng'],
};

export function getBacPhaiSihuaTuple(
  stemVi: string | undefined,
  gengVariant?: string | null,
): readonly [string, string, string, string] | undefined {
  if (!stemVi) return undefined;
  const trimmed = stemVi.trim();
  if (trimmed === 'Canh' && typeof gengVariant === 'string' && gengVariant !== 'default') {
    const variantTuple = BAC_PHAI_CANH_VARIANTS[gengVariant.trim()];
    if (variantTuple) return variantTuple;
  }
  return BAC_PHAI_SIHUA_BY_STEM[trimmed];
}

export const BAC_PHAI_LUC_NOI_CUNG = new Set([
  'Mệnh',
  'Tài Bạch',
  'Tật Ách',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
]);

export const BAC_PHAI_TU_MO_BRANCHES = new Set([1, 4, 7, 10]);

export function deriveLunarSeasonVi(rawMonth: unknown): 'Xuân' | 'Hạ' | 'Thu' | 'Đông' | undefined {
  if (typeof rawMonth !== 'number' || !Number.isInteger(rawMonth) || rawMonth < 1 || rawMonth > 12) {
    return undefined;
  }
  if (rawMonth <= 3) return 'Xuân';
  if (rawMonth <= 6) return 'Hạ';
  if (rawMonth <= 9) return 'Thu';
  return 'Đông';
}

export const FORBIDDEN_PII_KEYS = new Set([
  'fullName',
  'name',
  'birthDate',
  'solarDate',
  'lunarDate',
  'birthYear',
  'birthMonth',
  'birthDay',
  'birthHour',
  'birthMinute',
  'isoWallClock',
  'birthLocation',
  'currentLocation',
  'location',
  'profileId',
  'userId',
  'email',
  'phone',
  'lat',
  'lon',
  'latMicroDeg',
  'lonMicroDeg',
]);

export function normalizeSilo(raw: unknown): 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' {
  if (raw === 'toan-thu' || raw === 'bac-phai-phi-tinh') return raw;
  return 'nam-phai';
}

const NOTABLE_CAT_TINH = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Đường Phù',
  'Thanh Long',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Hỉ',
  'Đào Hoa',
  'Hoa Cái',
  'Thai Phụ',
  'Phong Cáo',
]);

const NOTABLE_SAT_BAI_TINH = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Đẩu Quân',
  'Cô Thần',
  'Quả Tú',
  'Phá Toái',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Đại Hao',
  'Tiểu Hao',
  'Kiếp Sát',
  'Phục Binh',
  'Lưu Hà',
  'Thiên Không',
  'Tuế Phá',
  'Thiên Riêu',
  'Thiên Diêu',
]);

/**
 * The 4 auxiliary stars belonging to the 18-core-star set of Bắc Phái Phi Tinh
 * (14 Chính tinh + Tả Phù/Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc).
 */
const BAC_PHAI_CORE_MINOR_STARS = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

/**
 * Stars that must never display `(Miếu)` or brightness labels in Toàn Thư prose.
 */
const NO_BRIGHTNESS_TOAN_THU_STARS = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Lộc Tồn',
]);


function localizeBrightnessForSilo(
  raw: string | null | undefined,
  starName: string,
  silo: NormalizedSilo,
): string | undefined {
  if (silo === 'bac-phai-phi-tinh') return undefined;
  if (silo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(starName)) return undefined;
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  switch (trimmed) {
    case 'M':
    case 'Miếu':
    case 'Miếu địa':
      return 'Miếu';
    case 'V':
    case 'Vượng':
    case 'Vượng địa':
      return 'Vượng';
    case 'D':
    case 'Đắc':
    case 'Đắc địa':
      return 'Đắc';
    case 'B':
    case 'Bình':
    case 'Bình hòa':
      return 'Bình';
    case 'H':
    case 'Hãm':
    case 'Hãm địa':
      return 'Hãm';
    case 'Bất':
    case 'Bất đắc':
    case 'Bất đắc địa':
      return 'Bất đắc địa';
    case 'Lợi':
    case 'Lợi địa':
      return 'Lợi địa';
    default:
      return trimmed;
  }
}

function formatStarLabelForSilo(star: TopicStarInput, silo: NormalizedSilo): string {
  const br = localizeBrightnessForSilo(star.brightness, star.name, silo);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

export function normalizeSihuaTransformName(raw: string | null | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const t = raw.trim();
  if (!t) return undefined;
  if (t === 'Lộc' || t === 'Hóa Lộc') return 'Hóa Lộc';
  if (t === 'Quyền' || t === 'Hóa Quyền') return 'Hóa Quyền';
  if (t === 'Khoa' || t === 'Hóa Khoa') return 'Hóa Khoa';
  if (t === 'Kỵ' || t === 'Hóa Kỵ') return 'Hóa Kỵ';
  return t;
}

export function extractLunarYearBranchVi(b: BundleForEvidenceInput): string | undefined {
  const pillar = b.temporal?.pillars?.lunarYearPillar;
  if (!pillar) return undefined;
  const parsed = parseCanChiLabel(pillar.labelVi, pillar.stemVi, pillar.branchVi);
  if (parsed.branchVi) return parsed.branchVi;
  if (isValidBranchIndex(pillar.branchIndex)) return SHICHEN_BRANCHES[pillar.branchIndex];
  return undefined;
}

/**
 * Tân Biên §8.29 canonical Phá Toái placement from lunar birth year branch:
 * - Tý(0)/Mão(3)/Ngọ(6)/Dậu(9) -> Tỵ (5)
 * - Sửu(1)/Thìn(4)/Mùi(7)/Tuất(10) -> Sửu (1)
 * - Dần(2)/Tỵ(5)/Thân(8)/Hợi(11) -> Dậu (9)
 */
function normalizeNamPhaiPhaToaiPalaces(
  palaces: readonly BundlePalaceForEvidence[],
  lunarYearBranchVi: string | undefined,
): readonly BundlePalaceForEvidence[] {
  if (!lunarYearBranchVi) return palaces;
  const yrIdx = SHICHEN_BRANCHES.indexOf(lunarYearBranchVi as (typeof SHICHEN_BRANCHES)[number]);
  if (yrIdx < 0) return palaces;
  const expectedIdx = ([5, 1, 9] as const)[yrIdx % 3];
  let existingStar: TopicStarInput | undefined;
  let alreadyCorrect = false;
  let hasMisplaced = false;
  for (const p of palaces) {
    const found = p.minorStars.find((s) => s.name === 'Phá Toái');
    if (found) {
      existingStar = found;
      if (p.branchIndex === expectedIdx) alreadyCorrect = true;
      else hasMisplaced = true;
    }
  }
  if (!existingStar || (alreadyCorrect && !hasMisplaced)) return palaces;
  return palaces.map((p) => {
    const filtered = p.minorStars.filter((s) => s.name !== 'Phá Toái');
    if (p.branchIndex === expectedIdx) {
      return { ...p, minorStars: [...filtered, existingStar!] };
    }
    return filtered.length !== p.minorStars.length ? { ...p, minorStars: filtered } : p;
  });
}

export function sanitizePalacesForSilo(
  palaces: readonly BundlePalaceForEvidence[],
  silo: NormalizedSilo,
  lunarYearBranchVi: string | undefined,
): readonly BundlePalaceForEvidence[] {
  const basePalaces =
    silo === 'nam-phai' ? normalizeNamPhaiPhaToaiPalaces(palaces, lunarYearBranchVi) : palaces;

  const mapStar = (s: TopicStarInput): TopicStarInput => {
    const br = localizeBrightnessForSilo(s.brightness, s.name, silo);
    if (silo === 'bac-phai-phi-tinh' || (silo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(s.name))) {
      return { ...s, brightness: null };
    }
    if (br !== s.brightness) {
      return { ...s, brightness: br ?? null };
    }
    return s;
  };

  if (silo === 'bac-phai-phi-tinh') {
    const mapBacPhaiStar = (s: TopicStarInput): TopicStarInput => ({
      ...s,
      name: s.name === 'Tả Phù' ? 'Tả Phụ' : s.name,
      brightness: null,
    });
    return basePalaces.map((p) => ({
      ...p,
      tuanTrung: false,
      trietLo: false,
      trangSinhLabel: null,
      thaiTueLabel: null,
      bacSyLabel: null,
      tamKhongTypes: [],
      tuLinhPresent: [],
      luuDongTinh: [],
      majorStars: p.majorStars.map(mapBacPhaiStar),
      minorStars: p.minorStars
        .filter((s) => BAC_PHAI_CORE_MINOR_STARS.has(s.name) || Boolean(s.sihuaTransform))
        .map(mapBacPhaiStar),
      borrowedMajorStars: p.borrowedMajorStars.map(mapBacPhaiStar),
    }));
  }

  return basePalaces.map((p) => ({
    ...p,
    majorStars: p.majorStars.map(mapStar),
    minorStars: p.minorStars.map(mapStar),
    borrowedMajorStars: p.borrowedMajorStars.map(mapStar),
  }));
}

function pushUnique(list: string[], value: string): void {
  if (value && !list.includes(value)) list.push(value);
}

export function isValidBranchIndex(idx: unknown): idx is number {
  return typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < 12;
}

export function isValidAge(age: unknown): age is number {
  return typeof age === 'number' && Number.isInteger(age) && age >= 0 && age <= 130;
}

export function hasConfirmedAnnualTargetYear(
  rawAnnual: NonNullable<BundleForEvidenceInput['activeSheet']>['luuNienSummary'],
  expectedTargetYear: number,
): boolean {
  return (
    rawAnnual !== undefined &&
    typeof rawAnnual.targetYear === 'number' &&
    Number.isInteger(rawAnnual.targetYear) &&
    rawAnnual.targetYear === expectedTargetYear
  );
}

function parseCanChiLabel(
  labelVi?: string,
  explicitStem?: string,
  explicitBranch?: string,
): { readonly stemVi?: string; readonly branchVi?: string } {
  const tokens = typeof labelVi === 'string' ? labelVi.trim().split(/\s+/) : [];
  const rawStem = (explicitStem ?? tokens[0] ?? '').trim();
  const rawBranch = (explicitBranch ?? tokens[1] ?? '').trim();
  const stemVi = VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const branchVi = VALID_EARTHLY_BRANCHES.has(rawBranch) ? rawBranch : undefined;
  return {
    ...(stemVi ? { stemVi } : {}),
    ...(branchVi ? { branchVi } : {}),
  };
}

interface RawDaiVanCandidate {
  readonly labelVi?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly startYear?: number | undefined;
  readonly endYear?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly napAmVi?: string | undefined;
}

/**
 * CR #11 guard: if a Đại Vận cycle carries an explicit calendar year bound (`startYear` and/or
 * `endYear`) that excludes `expectedTargetYear`, never select it via `nominalAge` fallback.
 */
function isExcludedByExplicitYearRange(
  dv: { readonly startYear?: number | undefined; readonly endYear?: number | undefined } | null | undefined,
  expectedTargetYear?: number,
): boolean {
  if (!dv || expectedTargetYear === undefined) return false;
  const hasStart = typeof dv.startYear === 'number' && Number.isFinite(dv.startYear);
  const hasEnd = typeof dv.endYear === 'number' && Number.isFinite(dv.endYear);
  if (hasStart && expectedTargetYear < dv.startYear!) return true;
  if (hasEnd && expectedTargetYear > dv.endYear!) return true;
  return false;
}

interface ValidatedPhuUcProfile {
  readonly method?: string | undefined;
  readonly dungThanElementVi?: BaziFiveElementVi | undefined;
  readonly hyThanElementVi?: BaziFiveElementVi | undefined;
  readonly kyThanElementsVi?: readonly BaziFiveElementVi[] | undefined;
}

function extractActiveBaziDaiVan(
  rawBazi: BundleForEvidenceInput['bazi'],
  expectedTargetYear?: number,
  nominalAge?: number,
): { readonly activeDaiVan: ReadingBaziDaiVanInput; readonly activeBaziDaiVanVi: string } | undefined {
  if (!rawBazi) return undefined;
  const daiVanList = Array.isArray(rawBazi.daiVanList) ? rawBazi.daiVanList : [];
  // Prefer explicit calendar year range across the entire list before falling back to nominalAge.
  const matchedByYear =
    expectedTargetYear !== undefined
      ? daiVanList.find(
          (dv) =>
            typeof dv.startYear === 'number' &&
            typeof dv.endYear === 'number' &&
            expectedTargetYear >= dv.startYear &&
            expectedTargetYear <= dv.endYear,
        )
      : undefined;
  const matchedFromList =
    matchedByYear ??
    (isValidAge(nominalAge)
      ? daiVanList.find(
          (dv) =>
            !isExcludedByExplicitYearRange(dv, expectedTargetYear) &&
            isValidAge(dv.startAge) &&
            isValidAge(dv.endAge) &&
            nominalAge >= dv.startAge &&
            nominalAge <= dv.endAge,
        )
      : undefined);

  const lnMatchesYear =
    expectedTargetYear === undefined ||
    (typeof rawBazi.luuNien?.targetYear === 'number' &&
      Number.isInteger(rawBazi.luuNien.targetYear) &&
      rawBazi.luuNien.targetYear === expectedTargetYear);
  const rawLnActivePillar: RawDaiVanCandidate | undefined = lnMatchesYear
    ? (
        rawBazi.luuNien as
          | { readonly activeDaiVanPillar?: RawDaiVanCandidate }
          | null
          | undefined
      )?.activeDaiVanPillar
    : undefined;
  const lnActivePillar: RawDaiVanCandidate | undefined =
    rawLnActivePillar && !isExcludedByExplicitYearRange(rawLnActivePillar, expectedTargetYear)
      ? rawLnActivePillar
      : undefined;
  const rawYearAlignedActiveDaiVan: RawDaiVanCandidate | undefined = lnMatchesYear
    ? (rawBazi.activeDaiVan ?? undefined)
    : undefined;
  const yearAlignedActiveDaiVan: RawDaiVanCandidate | undefined =
    rawYearAlignedActiveDaiVan && !isExcludedByExplicitYearRange(rawYearAlignedActiveDaiVan, expectedTargetYear)
      ? rawYearAlignedActiveDaiVan
      : undefined;
  const source: RawDaiVanCandidate | undefined =
    matchedFromList ?? yearAlignedActiveDaiVan ?? lnActivePillar ?? undefined;
  const rawLabel = typeof source?.labelVi === 'string' ? source.labelVi.trim() : '';
  const { stemVi, branchVi } = parseCanChiLabel(rawLabel, source?.stemVi, source?.branchVi);
  const labelVi = rawLabel || (stemVi && branchVi ? `${stemVi} ${branchVi}` : '');
  if (!labelVi) return undefined;

  const startAge = isValidAge(source?.startAge) ? source.startAge : undefined;
  const endAge = isValidAge(source?.endAge) ? source.endAge : undefined;
  const tenGodVi = typeof source?.tenGodVi === 'string' && source.tenGodVi.trim() ? source.tenGodVi.trim() : undefined;
  const napAmVi = typeof source?.napAmVi === 'string' && source.napAmVi.trim() ? source.napAmVi.trim() : undefined;

  const activeDaiVan: ReadingBaziDaiVanInput = {
    labelVi,
    ...(stemVi ? { stemVi } : {}),
    ...(branchVi ? { branchVi } : {}),
    ...(startAge !== undefined ? { startAge } : {}),
    ...(endAge !== undefined ? { endAge } : {}),
    ...(tenGodVi ? { tenGodVi } : {}),
    ...(napAmVi ? { napAmVi } : {}),
  };

  const parts = [labelVi];
  if (tenGodVi) parts.push(tenGodVi);
  const ageTag = startAge !== undefined && endAge !== undefined ? ` (${startAge}–${endAge} tuổi)` : '';
  return {
    activeDaiVan,
    activeBaziDaiVanVi: `${parts.join(' · ')}${ageTag}`,
  };
}

function extractValidatedPhuUcProfile(
  rawBazi: BundleForEvidenceInput['bazi'],
): ValidatedPhuUcProfile | undefined {
  if (!rawBazi) return undefined;
  const effective = resolveEffectiveBaziDungThan(rawBazi);
  const dungThanElementVi = normalizeFiveElementVi(effective.dungThanElementVi);
  const hyThanElementVi = normalizeFiveElementVi(effective.hyThanElementVi);
  const kyThanElementsVi = effective.kyThanElementsVi
    .map((x) => normalizeFiveElementVi(x))
    .filter((x): x is BaziFiveElementVi => Boolean(x));
  const method = effective.method ?? undefined;
  if (!dungThanElementVi && !hyThanElementVi && kyThanElementsVi.length === 0) return undefined;
  return {
    ...(method ? { method } : {}),
    ...(dungThanElementVi ? { dungThanElementVi } : {}),
    ...(hyThanElementVi ? { hyThanElementVi } : {}),
    ...(kyThanElementsVi.length > 0 ? { kyThanElementsVi } : {}),
  };
}

function extractBaziPhuUcDungThanVi(rawBazi: BundleForEvidenceInput['bazi']): string | undefined {
  if (!rawBazi) return undefined;
  const dmEl =
    normalizeFiveElementVi(rawBazi.dayMasterElement) ??
    (typeof rawBazi.dayMasterStemVi === 'string' ? STEM_TO_ELEMENT_VI[rawBazi.dayMasterStemVi.trim()] : undefined);

  const effective = resolveEffectiveBaziDungThan(rawBazi);
  const validated = extractValidatedPhuUcProfile(rawBazi);
  const dung = validated?.dungThanElementVi;
  const hy = validated?.hyThanElementVi;
  const kyList = validated?.kyThanElementsVi ?? [];
  if (effective.isTrueTongCach && dung) {
    const hyTail = hy ? `, Hỷ Thần ${hy}` : '';
    const kyTail = kyList.length > 0 ? `; Kỵ Thần là ${kyList.join(', ')}` : '';
    return effective.benhDuocSummaryVi || `Cách Chân Tòng (${effective.specialPattern}): thuận thế theo ${dung}${hyTail}${kyTail}.`;
  }
  if (dung) {
    const method = validated?.method;
    const roleVi = describePhuUcRoleVi(dmEl, dung, method, rawBazi.strengthClass, kyList);
    const strengthTag =
      rawBazi.strengthClass === 'THAN_VUONG'
        ? ' (Thân Vượng)'
        : rawBazi.strengthClass === 'THAN_NHUOC'
          ? ' (Thân Nhược)'
          : '';
    const prefix = method === 'THONG_QUAN' ? 'Thông Quan Phù Ức' : `Phù Ức${strengthTag}`;
    const hyTail = hy ? `, Hỷ Thần ${hy}` : '';
    const kyTail = kyList.length > 0 ? `; Kỵ Thần là ${kyList.join(', ')}` : '';
    const caveatPrefix =
      effective.wasDowngradedFromFalseTong && effective.downgradeCaveatVi
        ? `${effective.downgradeCaveatVi} `
        : '';
    return `${caveatPrefix}${prefix}: ${roleVi}${hyTail}${kyTail}.`;
  }

  const rawFallback =
    typeof rawBazi.phuUcDungThan?.summaryVi === 'string' && rawBazi.phuUcDungThan.summaryVi.trim().length > 0
      ? rawBazi.phuUcDungThan.summaryVi.trim()
      : typeof rawBazi.phuUcDungThanVi === 'string' && rawBazi.phuUcDungThanVi.trim().length > 0
        ? rawBazi.phuUcDungThanVi.trim()
        : undefined;
  if (!rawFallback) {
    if (!hy && kyList.length === 0) return undefined;
    const parts: string[] = [];
    if (hy) parts.push(`Hỷ Thần ${hy}`);
    if (kyList.length > 0) parts.push(`Kỵ Thần là ${kyList.join(', ')}`);
    return `Phù Ức: ${parts.join('; ')}.`;
  }

  // Sanitize any legacy raw summary whose element physics mislabels non-child elements as `tiết tú`
  let sanitized = rawFallback;
  if (dmEl) {
    const dmIdx = FIVE_ELEMENTS_CYCLE.indexOf(dmEl);
    const isStrong = rawBazi.strengthClass === 'THAN_VUONG';
    sanitized = rawFallback.replace(
      /(Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:để\s+|làm\s+)?tiết\s+tú(?:\/hòa\s+khí\s+Nhật\s+Chủ)?/gi,
      (match, elRaw: string) => {
        const el = normalizeFiveElementVi(elRaw);
        if (!el) return match;
        const eIdx = FIVE_ELEMENTS_CYCLE.indexOf(el);
        if ((dmIdx + 1) % 5 === eIdx) {
          return isStrong ? match : `${el} để dẫn tiết và điều hòa dòng khí`;
        }
        if ((eIdx + 1) % 5 === dmIdx) return `${el} theo chiều ${el} sinh ${dmEl} để sinh trợ Nhật Chủ`;
        if (eIdx === dmIdx) return `${el} để trợ lực Nhật Chủ`;
        if ((eIdx + 2) % 5 === dmIdx) return `${el} để điều hòa và chế ${dmEl} khí`;
        if ((dmIdx + 2) % 5 === eIdx) return `${el} hành Tài để hao tiết khí ${dmEl}`;
        return `${el} để điều hòa Nhật Chủ`;
      },
    );
  }
  if (kyList.length > 0 && !/Kỵ\s+[Tt]hần/i.test(sanitized)) {
    sanitized = `${sanitized.replace(/\.+$/, '')}; Kỵ Thần là ${kyList.join(', ')}.`;
  }
  return sanitized;
}

export function extractSafeBazi(
  rawBazi: BundleForEvidenceInput['bazi'],
  hourKnown: boolean,
  expectedTargetYear?: number,
  nominalAge?: number,
): TopicBaziInput | undefined {
  if (!rawBazi) return undefined;
  const luuNienMatchesYear =
    rawBazi.luuNien !== null &&
    rawBazi.luuNien !== undefined &&
    (expectedTargetYear === undefined ||
      (typeof rawBazi.luuNien.targetYear === 'number' &&
        Number.isInteger(rawBazi.luuNien.targetYear) &&
        rawBazi.luuNien.targetYear === expectedTargetYear));
  const allowBaziAgeFallback = expectedTargetYear === undefined || luuNienMatchesYear;
  const safeAge = isValidAge(nominalAge)
    ? nominalAge
    : allowBaziAgeFallback && isValidAge(rawBazi.nominalAge)
      ? rawBazi.nominalAge
      : undefined;
  const daiVanResult = hourKnown ? extractActiveBaziDaiVan(rawBazi, expectedTargetYear, safeAge) : undefined;
  const effective = hourKnown ? resolveEffectiveBaziDungThan(rawBazi) : undefined;
  const phuUcDungThanVi = hourKnown ? extractBaziPhuUcDungThanVi(rawBazi) : undefined;
  const phuUcDungThan = hourKnown ? extractValidatedPhuUcProfile(rawBazi) : undefined;
  const normalizedDungThanSynthesis: BaziGuardDungThanSynthesisInput | undefined =
    hourKnown && effective && rawBazi.dungThanSynthesis
      ? {
          ...rawBazi.dungThanSynthesis,
          ...(effective.priorityMode ? { priorityMode: effective.priorityMode } : {}),
          specialPattern: effective.specialPattern,
          specialPatternLabelVi: effective.specialPatternLabelVi,
          ...(effective.dungThanElementVi ? { dungThanElementVi: effective.dungThanElementVi } : {}),
          ...(effective.hyThanElementVi ? { hyThanElementVi: effective.hyThanElementVi } : {}),
          kyThanElementsVi: [...effective.kyThanElementsVi],
          ...(effective.method ? { method: effective.method } : {}),
          ...(effective.benhDuocSummaryVi ? { benhDuocSummaryVi: effective.benhDuocSummaryVi } : {}),
        }
      : undefined;
  const normalizedStrengthBreakdown: Record<string, unknown> | undefined =
    hourKnown && effective && rawBazi.strengthBreakdown
      ? effective.wasDowngradedFromFalseTong
        ? {
            ...rawBazi.strengthBreakdown,
            specialPattern: 'NONE',
            specialPatternLabelVi: 'Bình thường (Chính Cách)',
          }
        : rawBazi.strengthBreakdown
      : undefined;

  const safeBazi: TopicBaziInput & {
    readonly phuUcDungThan?: ValidatedPhuUcProfile;
    readonly dungThanSynthesis?: BaziGuardDungThanSynthesisInput;
    readonly strengthBreakdown?: Record<string, unknown>;
  } = {
    dayMasterStemVi: rawBazi.dayMasterStemVi,
    dayMasterElement: rawBazi.dayMasterElement,
    strengthClass: rawBazi.strengthClass,
    strengthLabelVi: rawBazi.strengthLabelVi,
    pillars: rawBazi.pillars,
    ...(Array.isArray(rawBazi.dieuHauGodsVi)
      ? {
          dieuHauGodsVi: rawBazi.dieuHauGodsVi.filter(
            (s): s is string => typeof s === 'string' && s.trim().length > 0,
          ),
        }
      : {}),
    ...(typeof rawBazi.dieuHauSummaryVi === 'string' && rawBazi.dieuHauSummaryVi.trim()
      ? { dieuHauSummaryVi: rawBazi.dieuHauSummaryVi.trim() }
      : {}),
    ...(daiVanResult ? { activeDaiVan: daiVanResult.activeDaiVan } : {}),
    ...(phuUcDungThanVi ? { phuUcDungThanVi } : {}),
    ...(phuUcDungThan ? { phuUcDungThan } : {}),
    ...(normalizedDungThanSynthesis ? { dungThanSynthesis: normalizedDungThanSynthesis } : {}),
    ...(normalizedStrengthBreakdown ? { strengthBreakdown: normalizedStrengthBreakdown } : {}),
    ...(safeAge !== undefined ? { nominalAge: safeAge } : {}),
    ...(hourKnown && luuNienMatchesYear && rawBazi.luuNien
      ? {
          luuNien: {
            targetYear: rawBazi.luuNien.targetYear,
            stemVi: rawBazi.luuNien.stemVi ?? rawBazi.luuNien.pillar?.stemVi,
            branchVi: rawBazi.luuNien.branchVi ?? rawBazi.luuNien.pillar?.branchVi,
            stemTenGod: rawBazi.luuNien.stemTenGod,
            hiddenStems: rawBazi.luuNien.hiddenStems,
          },
        }
      : {}),
  };
  return safeBazi;
}

export function normalizeSihuaList(
  items: readonly RawBundleSihuaItem[] | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out: ReadingSihuaTransformInput[] = [];
  for (const item of items) {
    const rawTransform = (item.transformVi ?? item.transform ?? '').trim();
    const transformVi = normalizeSihuaTransformName(rawTransform) ?? rawTransform;
    const rawStarName = (item.starName ?? '').trim();
    const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(rawStarName) : rawStarName;
    if (!transformVi || !starName) continue;
    const branchIndex = isValidBranchIndex(item.branchIndex) ? item.branchIndex : undefined;
    const palace =
      branchIndex !== undefined
        ? palacesByBranch.find((p) => p.branchIndex === branchIndex)
        : undefined;
    const branchVi =
      (typeof item.branchVi === 'string' && item.branchVi.trim()) ||
      palace?.branchVi ||
      (branchIndex !== undefined ? SHICHEN_BRANCHES[branchIndex] : undefined);
    const palaceName =
      (typeof item.palaceName === 'string' && item.palaceName.trim()) ||
      palace?.palaceName;
    out.push({
      transformVi,
      starName,
      ...(branchIndex !== undefined ? { branchIndex } : {}),
      ...(branchVi ? { branchVi } : {}),
      ...(palaceName ? { palaceName } : {}),
    });
  }
  return out;
}

export function extractBanMenhSihua(
  palacesByBranch: readonly BundlePalaceForEvidence[],
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  const out: ReadingSihuaTransformInput[] = [];
  const seen = new Set<string>();
  for (const palace of palacesByBranch) {
    // Scan resident major & minor stars ONLY — never borrowedMajorStars.
    for (const star of [...palace.majorStars, ...palace.minorStars]) {
      const rawTransform = typeof star.sihuaTransform === 'string' ? star.sihuaTransform.trim() : '';
      const transformVi = normalizeSihuaTransformName(rawTransform) ?? rawTransform;
      if (!transformVi) continue;
      const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(star.name) : star.name;
      const key = `${transformVi}|${starName}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        transformVi,
        starName,
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
      });
    }
  }
  const orderIndex = (t: string) => {
    const idx = SIHUA_ORDER.indexOf(t as (typeof SIHUA_ORDER)[number]);
    return idx === -1 ? 99 : idx;
  };
  return out.sort((a, b) => orderIndex(a.transformVi) - orderIndex(b.transformVi));
}

function computeSihuaForTuple(
  tuple: readonly [string, string, string, string] | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  if (!tuple) return [];
  const out: ReadingSihuaTransformInput[] = [];
  tuple.forEach((rawStarName, idx) => {
    const transformVi = SIHUA_ORDER[idx]!;
    const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(rawStarName) : rawStarName;
    const hostPalace = palacesByBranch.find(
      (p) =>
        p.majorStars.some((s) =>
          normalizeBacPhaiStars ? normalizeBacPhaiStarName(s.name) === starName : s.name === starName,
        ) ||
        p.minorStars.some((s) =>
          normalizeBacPhaiStars ? normalizeBacPhaiStarName(s.name) === starName : s.name === starName,
        ),
    );
    out.push({
      transformVi,
      starName,
      ...(hostPalace
        ? {
            branchIndex: hostPalace.branchIndex,
            branchVi: hostPalace.branchVi,
            palaceName: hostPalace.palaceName,
          }
        : {}),
    });
  });
  return out;
}

function computeNamPhaiSihuaForStem(
  stemVi: string | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingSihuaTransformInput[] {
  if (!stemVi) return [];
  return computeSihuaForTuple(NAM_PHAI_SIHUA_BY_STEM[stemVi], palacesByBranch, false);
}

export function computeBacPhaiSihuaForStem(
  stemVi: string | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  gengVariant?: string | null,
): ReadingSihuaTransformInput[] {
  return computeSihuaForTuple(getBacPhaiSihuaTuple(stemVi, gengVariant), palacesByBranch, true);
}

interface PalaceLayerSihuaIndex {
  readonly daiHanByBranch: ReadonlyMap<number, readonly string[]>;
  readonly luuNienByBranch: ReadonlyMap<number, readonly string[]>;
}

export function indexLayerSihuaByBranch(
  daiHanSihua?: readonly ReadingSihuaTransformInput[],
  luuNienSihua?: readonly ReadingSihuaTransformInput[],
): PalaceLayerSihuaIndex {
  const buildMap = (items?: readonly ReadingSihuaTransformInput[]) => {
    const map = new Map<number, string[]>();
    if (!items) return map;
    for (const item of items) {
      if (!isValidBranchIndex(item.branchIndex)) continue;
      const list = map.get(item.branchIndex) ?? [];
      pushUnique(list, `${item.starName} (${item.transformVi})`);
      map.set(item.branchIndex, list);
    }
    return map;
  };
  return {
    daiHanByBranch: buildMap(daiHanSihua),
    luuNienByBranch: buildMap(luuNienSihua),
  };
}

export function extractPalaceSnapshot(
  palace: BundlePalaceForEvidence,
  layerSihua?: PalaceLayerSihuaIndex,
  silo: NormalizedSilo = 'nam-phai',
): ReadingPalaceSnapshot {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const isVcd = Boolean(palace.voChinhDieu || palace.majorStars.length === 0);
  // Strictly distinguish direct resident major stars vs Vô Chính Diệu borrowed stars.
  // NEVER promote borrowedMajorStars into directMajorStarsVi.
  const directMajorStarsVi = isVcd
    ? []
    : palace.majorStars.map((s) => formatStarLabelForSilo(s, silo));
  const borrowedMajorStarsVi = isVcd
    ? palace.borrowedMajorStars.map((s) => formatStarLabelForSilo(s, silo))
    : [];

  const catTinhVi: string[] = [];
  const satBaiTinhVi: string[] = [];
  const sihuaStarsVi: string[] = [];

  for (const star of [...palace.majorStars, ...palace.minorStars]) {
    // Preserve host star + transform pairing strictly inside `sihuaStarsVi`.
    // NEVER classify a Tứ Hóa transform or any of the 14 Chính tinh into
    // `catTinhVi` or `satBaiTinhVi`.
    if (star.sihuaTransform) {
      pushUnique(sihuaStarsVi, `${star.name} (${star.sihuaTransform})`);
    }
    if (MAJOR_STAR_SET.has(star.name)) {
      continue;
    }
    if (isBacPhai) {
      if (BAC_PHAI_CORE_MINOR_STARS.has(star.name)) {
        pushUnique(catTinhVi, formatStarLabelForSilo(star, silo));
      }
      continue;
    }
    const label = formatStarLabelForSilo(star, silo);
    if (NOTABLE_CAT_TINH.has(star.name) && star.sihuaTransform !== 'Hóa Kỵ') {
      pushUnique(catTinhVi, label);
    }
    if (NOTABLE_SAT_BAI_TINH.has(star.name)) {
      pushUnique(satBaiTinhVi, label);
    }
  }

  const stemVi = typeof palace.stemVi === 'string' && palace.stemVi.trim() ? palace.stemVi.trim() : undefined;
  const daiHanSihuaVi = layerSihua?.daiHanByBranch.get(palace.branchIndex);
  const luuNienSihuaVi = layerSihua?.luuNienByBranch.get(palace.branchIndex);

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    ...(stemVi ? { stemVi } : {}),
    palaceName: palace.palaceName,
    ...(palace.isMenh ? { isMenh: true } : {}),
    ...(palace.isThan ? { isThan: true } : {}),
    voChinhDieu: isVcd,
    tuanTrung: isBacPhai ? false : Boolean(palace.tuanTrung),
    trietLo: isBacPhai ? false : Boolean(palace.trietLo),
    directMajorStarsVi,
    borrowedMajorStarsVi,
    catTinhVi,
    satBaiTinhVi,
    sihuaStarsVi,
    ...(daiHanSihuaVi && daiHanSihuaVi.length > 0 ? { daiHanSihuaVi } : {}),
    ...(luuNienSihuaVi && luuNienSihuaVi.length > 0 ? { luuNienSihuaVi } : {}),
    ...(!isBacPhai && palace.trangSinhLabel ? { trangSinhLabel: palace.trangSinhLabel } : {}),
    ...(!isBacPhai && palace.thaiTueLabel ? { thaiTueLabel: palace.thaiTueLabel } : {}),
    ...(isValidAge(palace.daiHanStartAge) ? { daiHanStartAge: palace.daiHanStartAge } : {}),
    ...(isValidAge(palace.daiHanEndAge) ? { daiHanEndAge: palace.daiHanEndAge } : {}),
  };
}

export function extractTamPhuongSnapshot(
  focusPalace: BundlePalaceForEvidence,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  layerSihua?: PalaceLayerSihuaIndex,
  silo: NormalizedSilo = 'nam-phai',
): ReadingTamPhuongSnapshot {
  const b = ((focusPalace.branchIndex % 12) + 12) % 12;
  const oppositeBranchIndex = (b + 6) % 12;
  const triadBranchIndices: readonly [number, number] = [(b + 4) % 12, (b + 8) % 12];

  const byBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of palacesByBranch) {
    byBranch.set(((p.branchIndex % 12) + 12) % 12, p);
  }

  const oppPalace = byBranch.get(oppositeBranchIndex);
  const opposite = oppPalace ? extractPalaceSnapshot(oppPalace, layerSihua, silo) : undefined;
  const triads: ReadingPalaceSnapshot[] = [];
  for (const tb of triadBranchIndices) {
    const tp = byBranch.get(tb);
    if (tp) triads.push(extractPalaceSnapshot(tp, layerSihua, silo));
  }

  const catTinhVi: string[] = [];
  const satBaiTinhVi: string[] = [];
  const sihuaStarsVi: string[] = [];
  for (const snap of [opposite, ...triads].filter((x): x is ReadingPalaceSnapshot => Boolean(x))) {
    for (const s of snap.catTinhVi) pushUnique(catTinhVi, `${s} [${snap.palaceName}]`);
    for (const s of snap.satBaiTinhVi) pushUnique(satBaiTinhVi, `${s} [${snap.palaceName}]`);
    for (const s of snap.sihuaStarsVi) pushUnique(sihuaStarsVi, `${s} [${snap.palaceName}]`);
  }

  return {
    focusBranchIndex: b,
    oppositeBranchIndex,
    triadBranchIndices,
    ...(opposite ? { opposite } : {}),
    triads,
    catTinhVi,
    satBaiTinhVi,
    sihuaStarsVi,
  };
}

export function extractTimingContext(
  b: BundleForEvidenceInput,
  hourKnown: boolean,
  targetYear: number,
  palaces: readonly BundlePalaceForEvidence[],
): ReadingTimingContextInput | undefined {
  if (!hourKnown || palaces.length !== 12) return undefined;
  const sheet = b.activeSheet;
  const rawAnnual = sheet?.luuNienSummary;
  // Require a confirmed matching annual targetYear so undated or mismatched
  // annual/Đại Hạn placements are never mislabeled as targetYear.
  if (!hasConfirmedAnnualTargetYear(rawAnnual, targetYear)) {
    return undefined;
  }

  const rawDhSihua = sheet?.daiHanSihua;
  const cycles = Array.isArray(sheet?.daiHanCycles) ? sheet.daiHanCycles : [];
  const currentCycle = cycles.find((c) => c.isCurrent);

  // Resolve ONE canonical active Đại Hạn branch first, then derive age/name/sihua strictly from it.
  const daiHanPalaceBranch = isValidBranchIndex(rawAnnual?.activeDaiHanPalaceBranch)
    ? rawAnnual.activeDaiHanPalaceBranch
    : isValidBranchIndex(rawDhSihua?.palaceBranchIndex)
      ? rawDhSihua.palaceBranchIndex
      : isValidBranchIndex(currentCycle?.branchIndex)
        ? currentCycle.branchIndex
        : null;

  const dhPalace =
    daiHanPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === daiHanPalaceBranch)
      : undefined;
  const dhPalaceStem =
    typeof dhPalace?.stemVi === 'string' && VALID_HEAVENLY_STEMS.has(dhPalace.stemVi.trim())
      ? dhPalace.stemVi.trim()
      : undefined;
  const alignedDhSihua = (() => {
    if (daiHanPalaceBranch === null || !rawDhSihua) return undefined;
    if (isValidBranchIndex(rawDhSihua.palaceBranchIndex)) {
      if (rawDhSihua.palaceBranchIndex !== daiHanPalaceBranch) return undefined;
    } else {
      if (!dhPalace) return undefined;
      const name = typeof rawDhSihua.palaceName === 'string' ? rawDhSihua.palaceName.trim() : '';
      const branchVi =
        typeof rawDhSihua.palaceBranchVi === 'string' ? rawDhSihua.palaceBranchVi.trim() : '';
      if (!name && !branchVi) return undefined;
      if (name && name !== dhPalace.palaceName) return undefined;
      if (branchVi && branchVi !== dhPalace.branchVi) return undefined;
    }
    const rawStem = typeof rawDhSihua.stemVi === 'string' ? rawDhSihua.stemVi.trim() : '';
    if (rawStem && dhPalaceStem && rawStem !== dhPalaceStem) {
      return undefined;
    }
    return rawDhSihua;
  })();
  const alignedCycle =
    daiHanPalaceBranch !== null
      ? cycles.find((c) => {
          if (c.branchIndex !== daiHanPalaceBranch) return false;
          const cStem = typeof c.stemVi === 'string' ? c.stemVi.trim() : '';
          if (cStem && dhPalaceStem && cStem !== dhPalaceStem) return false;
          return true;
        })
      : undefined;

  const daiHanStartAge = isValidAge(alignedDhSihua?.startAge)
    ? alignedDhSihua.startAge
    : isValidAge(alignedCycle?.startAge)
      ? alignedCycle.startAge
      : isValidAge(dhPalace?.daiHanStartAge)
        ? dhPalace.daiHanStartAge
        : undefined;

  const daiHanEndAge = isValidAge(alignedDhSihua?.endAge)
    ? alignedDhSihua.endAge
    : isValidAge(alignedCycle?.endAge)
      ? alignedCycle.endAge
      : isValidAge(dhPalace?.daiHanEndAge)
        ? dhPalace.daiHanEndAge
        : undefined;

  const daiHanStemVi =
    (typeof alignedDhSihua?.stemVi === 'string' && alignedDhSihua.stemVi.trim()) ||
    dhPalaceStem ||
    (typeof alignedCycle?.stemVi === 'string' && alignedCycle.stemVi.trim()) ||
    undefined;

  // Strictly separate Bản Mệnh, Đại Hạn, and Lưu Niên Tứ Hóa.
  // NEVER fall back to natal or Lưu Niên Tứ Hóa when building `daiHanSihua`.
  const banMenhSihua = extractBanMenhSihua(palaces);
  const rawDaiHanSihua = normalizeSihuaList(
    alignedDhSihua?.transforms ?? alignedCycle?.transforms,
    palaces,
    normalizeSilo(sheet?.silo) === 'bac-phai-phi-tinh',
  );
  const activeSilo = normalizeSilo(sheet?.silo);
  const daiHanSihua =
    rawDaiHanSihua.length > 0
      ? rawDaiHanSihua
      : activeSilo === 'nam-phai' && daiHanStemVi
        ? computeNamPhaiSihuaForStem(daiHanStemVi, palaces)
        : activeSilo === 'bac-phai-phi-tinh' && daiHanStemVi
          ? computeBacPhaiSihuaForStem(daiHanStemVi, palaces, sheet?.gengSihuaVariant)
          : [];
  const luuNienSihua = normalizeSihuaList(
    sheet?.luuNienSihua,
    palaces,
    activeSilo === 'bac-phai-phi-tinh',
  );

  const nominalAge = isValidAge(rawAnnual?.nominalAge) ? rawAnnual.nominalAge : undefined;
  const daiHanPalaceName =
    (typeof alignedDhSihua?.palaceName === 'string' && alignedDhSihua.palaceName.trim()) ||
    dhPalace?.palaceName ||
    (typeof alignedCycle?.palaceName === 'string' ? alignedCycle.palaceName.trim() : undefined);
  const daiHanBranchVi =
    (typeof alignedDhSihua?.palaceBranchVi === 'string' && alignedDhSihua.palaceBranchVi.trim()) ||
    dhPalace?.branchVi ||
    (daiHanPalaceBranch !== null ? SHICHEN_BRANCHES[daiHanPalaceBranch] : undefined);

  const baziDaiVan = extractActiveBaziDaiVan(b.bazi, targetYear, nominalAge);
  const baziPhuUcDungThanVi = extractBaziPhuUcDungThanVi(b.bazi);

  const luuNienPalaceBranch = isValidBranchIndex(rawAnnual?.luuNienPalaceBranch)
    ? rawAnnual.luuNienPalaceBranch
    : null;
  const lnPalace =
    luuNienPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === luuNienPalaceBranch)
      : undefined;
  const isBacPhai = normalizeSilo(sheet?.silo) === 'bac-phai-phi-tinh';
  const tieuHanPalaceBranch =
    !isBacPhai && isValidBranchIndex(rawAnnual?.tieuHanPalaceBranch)
      ? rawAnnual.tieuHanPalaceBranch
      : null;
  const thPalace =
    tieuHanPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === tieuHanPalaceBranch)
      : undefined;

  return {
    targetYear,
    ...(typeof rawAnnual?.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    ...(banMenhSihua.length > 0 ? { banMenhSihua } : {}),
    ...(daiHanStartAge !== undefined ? { daiHanStartAge } : {}),
    ...(daiHanEndAge !== undefined ? { daiHanEndAge } : {}),
    daiHanPalaceBranch,
    ...(daiHanPalaceName ? { daiHanPalaceName } : {}),
    ...(daiHanBranchVi ? { daiHanBranchVi } : {}),
    ...(daiHanStemVi ? { daiHanStemVi } : {}),
    ...(daiHanSihua.length > 0 ? { daiHanSihua } : {}),
    luuNienPalaceBranch,
    ...(lnPalace?.palaceName ? { luuNienPalaceName: lnPalace.palaceName } : {}),
    ...(lnPalace?.branchVi
      ? { luuNienBranchVi: lnPalace.branchVi }
      : luuNienPalaceBranch !== null
        ? { luuNienBranchVi: SHICHEN_BRANCHES[luuNienPalaceBranch] }
        : {}),
    tieuHanPalaceBranch,
    ...(thPalace?.palaceName ? { tieuHanPalaceName: thPalace.palaceName } : {}),
    ...(thPalace?.branchVi
      ? { tieuHanBranchVi: thPalace.branchVi }
      : tieuHanPalaceBranch !== null
        ? { tieuHanBranchVi: SHICHEN_BRANCHES[tieuHanPalaceBranch] }
        : {}),
    ...(luuNienSihua.length > 0 ? { luuNienSihua } : {}),
    ...(baziDaiVan ? { activeBaziDaiVanVi: baziDaiVan.activeBaziDaiVanVi, activeBaziDaiVan: baziDaiVan.activeDaiVan } : {}),
    ...(baziPhuUcDungThanVi ? { baziPhuUcDungThanVi } : {}),
  };
}

export function extractPalaceAgeByBranch(
  palaces: readonly BundlePalaceForEvidence[],
  hourKnown: boolean,
): Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined {
  if (!hourKnown || palaces.length !== 12) return undefined;
  const out: Record<number, ReadingPalaceAgeMeta> = {};
  for (const p of palaces) {
    const hasAge = isValidAge(p.daiHanStartAge) || isValidAge(p.daiHanEndAge);
    const hasStem = typeof p.stemVi === 'string' && p.stemVi.trim().length > 0;
    if (!hasAge && !hasStem) continue;
    out[p.branchIndex] = {
      branchIndex: p.branchIndex,
      ...(hasStem ? { stemVi: p.stemVi!.trim() } : {}),
      ...(isValidAge(p.daiHanStartAge) ? { daiHanStartAge: p.daiHanStartAge } : {}),
      ...(isValidAge(p.daiHanEndAge) ? { daiHanEndAge: p.daiHanEndAge } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
