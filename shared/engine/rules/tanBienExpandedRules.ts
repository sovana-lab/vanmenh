/**
 * Pure deterministic mirror of the 100 newly verified Tân Biên Nam Phái rules
 * (commit 8b5b024 / manifest rules_ui_integrated_ids.json):
 * - Mệnh (II.4.2.1–10, 4.2.12, 4.2.14): 14 rules
 * - Phúc Đức (II.6.1.1, 6.1.3×2, 6.1.7, 6.1.8, 6.1.12, 6.1.22): 7 rules
 * - Điền Trạch (II.7.1, 7.3, 7.4, 7.5, 7.8, 7.11, 7.26, 7.29): 8 rules (II.7.31 strictly blocked)
 * - Tài Bạch (II.12.1–8, 12.12, 12.14, 12.39): 11 rules
 * - Quan Lộc (II.8.2–6, 8.12, 8.23, 8.32): 21 rules
 * - Phu Thê (II.14.1–3, 14.5–6, 14.12, 14.36, 14.48): 17 rules
 * - Theo năm (III.3.2.1, 3.2.3–10, 3.2.12, 3.2.14, 3.2.20, 3.2.22, 3.2.25, 3.2.27,
 *   3.2.34, 3.2.38, 3.2.43–45): 22 rules (III.3.2.16–18 strictly absent; II.11 strictly blocked)
 *
 * Hard invariants:
 * - Zero PII, zero Node/DOM deps.
 * - Strict direct-resident vs borrowed-star separation (`trangSinhLabel` ring fallback only).
 * - Meaning/cue prose NEVER mentions ungrounded major stars (counterfactual star names live in flipConditionVi).
 */
import type {
  EvidenceFact,
  EvidenceMatchedRule,
  GroundedReadingTopic,
  GroundedSystemId,
  IndependentDirection,
} from '../../contracts/groundedReadingTypes.js';
import {
  hasPalaceResident,
  type ExpandedExtractorOutput,
  type ExpandedTopicHelperKit,
  type PalaceFactsBundle,
  type TopicAnnualInput,
  type TopicPalaceInput,
} from '../helpers/palaceHelpers.js';
export { hasPalaceResident, type ExpandedExtractorOutput };

function stripTrailingPeriod(text: string): string {
  return text.replace(/\.$/, '');
}

const BRIGHT_RAW = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM_RAW = new Set(['H', 'Hãm', 'Hãm địa']);
const TAM_PHUONG_SAT_STARS = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Kình Dương',
  'Đà La',
]);

// ExpandedExtractorOutput & hasPalaceResident imported/re-exported from Tier 1 palaceHelpers.js

function isPalaceClear(palace: TopicPalaceInput, extraBlockers: readonly string[] = []): boolean {
  return (
    !palace.tuanTrung &&
    !palace.trietLo &&
    !hasPalaceResident(palace, 'Kình Dương') &&
    !hasPalaceResident(palace, 'Hóa Kỵ') &&
    !extraBlockers.some((b) => hasPalaceResident(palace, b))
  );
}

/**
 * Verifies Tam Phương Tứ Chính (Bản cung + Đối cung + 2 Tam Hợp) is genuinely
 * clear of Tuần, Triệt, Tam Không, and Lục Sát Tinh before any rule claims
 * "sạch Tam Không và sát tinh" or "sạch sát tinh và Tuần/Triệt".
 */
function isTamPhuongClearOfSatAndKhong(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  extraStars: readonly string[] = [],
): boolean {
  const idx = palace.branchIndex;
  const indices = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  for (const targetIdx of indices) {
    const p = palacesByBranch.find((x) => x.branchIndex === targetIdx);
    if (!p) continue;
    if (p.tuanTrung || p.trietLo) return false;
    if ((p.tamKhongTypes?.length ?? 0) > 0) return false;
    const allStars = [...p.majorStars, ...p.minorStars];
    if (allStars.some((s) => TAM_PHUONG_SAT_STARS.has(s.name))) return false;
    if (extraStars.some((name) => hasPalaceResident(p, name))) return false;
  }
  return true;
}

function markFactIds(palace: TopicPalaceInput, slugifyId: (s: string) => string): string[] {
  const slug = slugifyId(palace.palaceName);
  const out: string[] = [];
  if (palace.tuanTrung) out.push(`tuvi:mark:${slug}:tuan-trung`);
  if (palace.trietLo) out.push(`tuvi:mark:${slug}:triet-lo`);
  return out;
}

function factIdsFor(
  pf: PalaceFactsBundle,
  starNames: readonly string[],
  extraIds: readonly string[] = [],
): string[] {
  const out = [pf.palaceFactId];
  for (const s of starNames) {
    if (s === 'Hóa Kỵ' && pf.hoaKyFactId) {
      if (!out.includes(pf.hoaKyFactId)) out.push(pf.hoaKyFactId);
    } else {
      const fid = pf.factIdByStarName.get(s);
      if (fid && !out.includes(fid)) out.push(fid);
    }
  }
  for (const id of extraIds) {
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

function findStarInIndices(
  palaces: readonly TopicPalaceInput[],
  indices: readonly number[],
  starName: string,
): TopicPalaceInput | undefined {
  for (const idx of indices) {
    const p = palaces.find((x) => x.branchIndex === idx);
    if (p && hasPalaceResident(p, starName)) return p;
  }
  return undefined;
}

function ensureIlluminatingFact(
  target: TopicPalaceInput,
  starName: string,
  slugifyId: (s: string) => string,
  extraFacts: EvidenceFact[],
  seenFactIds: Set<string>,
): string {
  const fid = `tuvi:illum:${slugifyId(target.palaceName)}:${slugifyId(starName)}`;
  if (!seenFactIds.has(fid)) {
    seenFactIds.add(fid);
    extraFacts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: target.palaceName,
      branchVi: target.branchVi,
      starName,
      summaryVi: `Sao hội chiếu từ cung ${target.palaceName} (${target.branchVi}): ${starName}.`,
    });
  }
  return fid;
}

const ANNUAL_PALACE_DOMAIN_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'định hướng cá nhân và cách tự điều phối nhịp sống',
  'Phụ Mẫu': 'việc học hỏi từ bề trên, cố vấn, thủ tục giấy tờ và nếp kỷ luật gia đình',
  'Phúc Đức': 'nền tảng tinh thần, nhịp nghỉ ngơi và sự gắn kết họ hàng',
  'Điền Trạch': 'chỗ ở, không gian sinh hoạt và kế hoạch tích lũy tài sản nhà đất',
  'Quan Lộc': 'công việc, chuyên môn và lộ trình trách nhiệm nghề nghiệp',
  'Nô Bộc': 'quan hệ cộng sự, phối hợp nhóm và đối tác xung quanh',
  'Thiên Di': 'dịch chuyển, đối ngoại và sự thích nghi ở môi trường bên ngoài',
  'Tật Ách': 'nhịp sinh hoạt điều độ, nghỉ ngơi và cân bằng áp lực hằng ngày',
  'Tài Bạch': 'dòng tiền, kỷ luật ngân sách và định giá công sức',
  'Tử Tức': 'việc chăm lo thế hệ sau, kế hoạch chung gia đình và sáng tạo cá nhân',
  'Phu Thê': 'sự đồng hành, phân chia trách nhiệm và giao tiếp trong quan hệ gắn bó',
  'Huynh Đệ': 'sự phối hợp, chia sẻ việc chung với anh chị em và người đồng trang lứa',
};

function annualPalaceDomainVi(palaceName: string): string {
  return ANNUAL_PALACE_DOMAIN_VI[palaceName] ?? `mảng việc gắn với cung ${palaceName}`;
}

function buildLuuMaPracticalCue(palaceName: string, branchVi: string, isCombo: boolean): string {
  switch (palaceName) {
    case 'Phụ Mẫu':
      return isCombo
        ? `Chủ động tận dụng nhịp chuyển động tại Phụ Mẫu (${branchVi}) để tìm cố vấn giàu kinh nghiệm, hoàn thiện hồ sơ học tập hoặc thủ tục giấy tờ gia đình.`
        : `Giữ lịch trình linh hoạt cho việc thăm hỏi bề trên, trao đổi chuyện gia đình hoặc sắp xếp giấy tờ gắn với cung Phụ Mẫu (${branchVi}).`;
    case 'Quan Lộc':
      return isCombo
        ? `Tận dụng nhịp chuyển động tại Quan Lộc (${branchVi}) để đảm nhận đầu việc mới, đi công tác hoặc nâng chuẩn chuyên môn theo lộ trình rõ ràng.`
        : `Chủ động lên phương án linh hoạt cho khả năng điều chỉnh quy trình, thay đổi lịch trình công tác hoặc sắp xếp lại đầu việc tại Quan Lộc (${branchVi}).`;
    case 'Tài Bạch':
      return isCombo
        ? `Tận dụng đà xoay vòng dòng tiền tại Tài Bạch (${branchVi}) để chuẩn hóa nguồn thu và giữ quỹ dự phòng song song với chi phí phát sinh.`
        : `Sắp xếp sẵn phương án ngân sách linh hoạt khi dòng tiền tại Tài Bạch (${branchVi}) có nhịp dịch chuyển hoặc phát sinh khoản chi đột xuất.`;
    case 'Điền Trạch':
      return isCombo
        ? `Tận dụng nhịp thay đổi tại Điền Trạch (${branchVi}) để rà soát chỗ ở, cải thiện không gian sống hoặc chuẩn bị hồ sơ nhà đất minh bạch.`
        : `Lên trước phương án dự phòng cho việc sửa sang, sắp xếp lại chỗ ở hoặc điều chỉnh không gian sinh hoạt tại Điền Trạch (${branchVi}).`;
    case 'Thiên Di':
      return isCombo
        ? `Chủ động tận dụng nhịp dịch chuyển tại Thiên Di (${branchVi}) cho các chuyến đi xa, giao lưu đối ngoại và mở rộng kết nối mới có chọn lọc.`
        : `Chuẩn bị lịch trình và hậu cần gọn gàng cho các chuyến đi xa hoặc thay đổi môi trường bên ngoài tại Thiên Di (${branchVi}).`;
    case 'Phúc Đức':
      return isCombo
        ? `Tận dụng nhịp chuyển động tại Phúc Đức (${branchVi}) để làm mới đời sống tinh thần, đi xa tái tạo năng lượng và giữ kết nối ấm áp với họ hàng.`
        : `Chủ động sắp xếp khoảng nghỉ hợp lý và giữ liên lạc đều đặn với người thân khi cung Phúc Đức (${branchVi}) có tín hiệu dịch chuyển.`;
    default:
      return isCombo
        ? `Tận dụng nhịp chuyển động tại cung ${palaceName} (${branchVi}) để chủ động sắp xếp lại ${annualPalaceDomainVi(palaceName)} theo kế hoạch rõ bước.`
        : `Lên trước phương án linh hoạt cho những điều chỉnh về lịch trình và ${annualPalaceDomainVi(palaceName)} tại cung ${palaceName} (${branchVi}).`;
  }
}

function collectTamPhuongKhongKiep(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
): { local: string[]; remote: string[] } {
  const local = (['Địa Không', 'Địa Kiếp'] as const).filter((s) => hasPalaceResident(palace, s));
  const idx = palace.branchIndex;
  const remoteIndices = [(idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  const remoteSet = new Set<string>();
  for (const rIdx of remoteIndices) {
    const p = palacesByBranch.find((x) => x.branchIndex === rIdx);
    if (!p) continue;
    if (hasPalaceResident(p, 'Địa Không')) remoteSet.add('Địa Không');
    if (hasPalaceResident(p, 'Địa Kiếp')) remoteSet.add('Địa Kiếp');
  }
  return { local, remote: [...remoteSet] };
}

function ensureMarkFact(
  palace: TopicPalaceInput,
  markKind: 'tuan-trung' | 'triet-lo',
  pf: PalaceFactsBundle,
  slugifyId: (s: string) => string,
  extraFacts: EvidenceFact[],
  seenFactIds: Set<string>,
): string {
  const fid = `tuvi:mark:${slugifyId(palace.palaceName)}:${markKind}`;
  if (pf.facts.some((f) => f.factId === fid)) return fid;
  if (!seenFactIds.has(fid)) {
    seenFactIds.add(fid);
    const label = markKind === 'tuan-trung' ? 'Tuần Trung' : 'Triệt Lộ';
    extraFacts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `${label} án ngữ tại ${palace.palaceName} (${palace.branchVi}).`,
    });
  }
  return fid;
}

function ensureBorrowedStarFact(
  palace: TopicPalaceInput,
  starName: string,
  pf: PalaceFactsBundle,
  slugifyId: (s: string) => string,
  extraFacts: EvidenceFact[],
  seenFactIds: Set<string>,
): string {
  const fid = `tuvi:borrowed:${slugifyId(palace.palaceName)}:${slugifyId(starName)}`;
  if (pf.facts.some((f) => f.factId === fid)) return fid;
  if (!seenFactIds.has(fid)) {
    seenFactIds.add(fid);
    extraFacts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'borrowed_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName,
      summaryVi: `Sao mượn chiếu vào ${palace.palaceName} (${palace.branchVi}): ${starName} (không tính như chính tinh tọa thủ).`,
    });
  }
  return fid;
}

function findBrightSunMoonIlluminating(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
): { sunPalace: TopicPalaceInput; moonPalace: TopicPalaceInput } | null {
  const idx = palace.branchIndex;
  const viewIndices = [(idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
  let sunPalace: TopicPalaceInput | undefined;
  let moonPalace: TopicPalaceInput | undefined;
  for (const vIdx of viewIndices) {
    const p = palacesByBranch.find((x) => x.branchIndex === vIdx);
    if (!p || p.voChinhDieu) continue;
    if (
      !sunPalace &&
      p.majorStars.some((s) => s.name === 'Thái Dương' && BRIGHT_RAW.has(s.brightness ?? ''))
    ) {
      sunPalace = p;
    }
    if (
      !moonPalace &&
      p.majorStars.some((s) => s.name === 'Thái Âm' && BRIGHT_RAW.has(s.brightness ?? ''))
    ) {
      moonPalace = p;
    }
  }
  return sunPalace && moonPalace ? { sunPalace, moonPalace } : null;
}

export const PART_C_CLEAN_SOURCE_IDS = [
  'TB-II.6.1.61',
  'TB-II.7.32',
  'TB-II.7.63',
  'TB-II.12.56',
] as const;

export type PartCCleanSourceId = (typeof PART_C_CLEAN_SOURCE_IDS)[number];

export interface PartCCuratedExcerpt {
  readonly excerptId: string;
  readonly system: GroundedSystemId;
  readonly sourceId: PartCCleanSourceId;
  readonly section: 'II.6.1.61' | 'II.7.32' | 'II.7.63' | 'II.12.56';
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topics: readonly GroundedReadingTopic[];
  readonly excerptVi: string;
}

/**
 * CR #44 curated excerpt registry for the 4 Part C Tân Biên (1956) Nam Phái sections,
 * aligned 1-to-1 with `PART_C_CLEAN_SOURCE_IDS`, `section`, and `sourceLabelVi`.
 * Ready for zero-conflict spread wiring into `api/_lib/readingSourceRetriever.ts`;
 * runtime rules keep parent curated IDs (`TB-II.4.1.1` / `TB-II.20.3`) until wired so
 * `retrieveVerifiedSupportingExcerptsSync` maintains 100% excerpt coverage.
 */
export const PART_C_CURATED_EXCERPTS: readonly PartCCuratedExcerpt[] = [
  {
    excerptId: 'EX-TB-II.6.1.61',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.6.1.61',
    section: 'II.6.1.61',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.61: Vô Chính Diệu tại Phúc Đức',
    locatorVi: 'Phần II, mục 6.1.61 (II.6.1.61 — Vô Chính Diệu tại Phúc Đức)',
    topics: ['ban-than'],
    excerptVi:
      'Mục II.6.1.61 luận Phúc Đức Vô Chính Diệu phân biệt giữa thế không có Tuần/Triệt/Tam Không án ngữ với thế có Tuần–Triệt–Tam Không che chắn, Nhật Nguyệt sáng chiếu hư không hoặc Đà La độc thủ tại Dần/Thân; sao đối cung chỉ đọc theo diện sao mượn chiếu và không suy diễn tuổi thọ.',
  },
  {
    excerptId: 'EX-TB-II.7.32',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.32',
    section: 'II.7.32',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.32: Tuần Trung hoặc Triệt Lộ án ngữ đơn lẻ tại Điền Trạch',
    locatorVi: 'Phần II, mục 7.32 (II.7.32 — Tuần/Triệt án ngữ đơn lẻ tại Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục II.7.32 xét Điền Trạch có duy nhất Tuần Trung hoặc duy nhất Triệt Lộ án ngữ lên sao tọa thủ (tách riêng nhánh đồng cung Tuần–Triệt ở II.7.33 và cung Vô Chính Diệu ở II.7.63): làm tiết giảm độ sáng của cát tinh sáng hoặc kìm bớt sức kéo của sao hãm/sát, nghiêng về tự gây dựng chỗ ở.',
  },
  {
    excerptId: 'EX-TB-II.7.63',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.7.63',
    section: 'II.7.63',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.63: Vô Chính Diệu tại Điền Trạch',
    locatorVi: 'Phần II, mục 7.63 (II.7.63 — Vô Chính Diệu tại Điền Trạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục II.7.63 luận Điền Trạch Vô Chính Diệu nghiêng về hành trình tự gây dựng cơ nghiệp nhà đất từng bước; sắc thái ổn định tăng lên khi có Tuần/Triệt đơn lẻ án ngữ hoặc Nhật Nguyệt sáng hội chiếu theo diện sao mượn chiếu, không bảo đảm sở hữu tài sản.',
  },
  {
    excerptId: 'EX-TB-II.12.56',
    system: 'tuvi-nam-phai',
    sourceId: 'TB-II.12.56',
    section: 'II.12.56',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.56: Vô Chính Diệu tại Tài Bạch',
    locatorVi: 'Phần II, mục 12.56 (II.12.56 — Vô Chính Diệu tại Tài Bạch)',
    topics: ['tai-dien'],
    excerptVi:
      'Mục II.12.56 luận Tài Bạch Vô Chính Diệu thiên về tích lũy bền từ công sức và chuyên môn đều đặn; khi có Tuần/Triệt án ngữ mang nhịp trước khó sau vững, hoặc có Nhật Nguyệt sáng chiếu mở nguồn thu minh bạch theo diện sao mượn chiếu, không bảo đảm mức tài sản.',
  },
];

// ===========================================================================
// 1. MỆNH (14 rules, II.4.2.1–10, 4.2.12, 4.2.14)
// ===========================================================================

interface MenhMajorSpec {
  readonly id: string;
  readonly star: string;
  readonly section: string;
  readonly brRef: string;
  readonly branches: readonly string[];
  readonly brightnesses: readonly string[];
  readonly extraBlockers?: readonly string[];
  readonly allowTuanTriet?: 'always' | 'ty-ngo';
  readonly direction: (hasTuanTriet: boolean) => IndependentDirection;
  readonly meaning: string | ((branchVi: string) => string);
  readonly cue: string;
  readonly flip: string;
}

const MENH_EXPANSION_SPECS: readonly MenhMajorSpec[] = [
  {
    id: 'TB-MENH-4.2.1-BRIGHT',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tỵ', 'Ngọ', 'Dần', 'Thân', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Địa Không', 'Địa Kiếp'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất có chủ kiến, khả năng bao quát và ý thức tự chủ cao; ở vị trí Miếu địa nổi bật sự đĩnh đạc, thẳng thắn, còn ở Vượng/Đắc địa nghiêng nhiều hơn về tính toán chiến lược. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay tuổi thọ.',
    cue: 'Khi đứng vai trò điều phối, nên giữ cân bằng giữa quyết đoán và lắng nghe để tránh cảm giác áp đặt.',
    flip: 'Tử Vi ở Miếu địa (Tỵ/Ngọ/Dần/Thân) thiên về nhân hậu, thẳng thắn; ở Vượng/Đắc (Thìn/Tuất/Sửu/Mùi) thiên về mưu lược, quyết đoán hơn; khác với Bình hòa (Hợi/Tý/Mão/Dậu); bị chặn nếu gặp Địa Không hoặc Địa Kiếp',
  },
  {
    id: 'TB-MENH-4.2.1-BINH',
    star: 'Tử Vi',
    section: '4.2.1',
    brRef: '3.1',
    branches: ['Tý', 'Hợi', 'Mão', 'Dậu'],
    brightnesses: ['Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Tham Lang'],
    direction: () => 'steady',
    meaning:
      'Thế sao cho thấy Tử Vi ở thế Bình hòa thiên về sự ôn hòa, thẳng thắn và coi trọng ổn định hơn là phô trương quyền lực; nhịp tiến triển thường đều đặn khi có môi trường phù hợp. Đây là diễn ý tham khảo, không gán nhãn trí tuệ hay tuổi thọ.',
    cue: 'Nên xây thế mạnh chuyên sâu từng bước và chọn tập thể rõ quy trình thay vì chạy theo cạnh tranh ồn ào.',
    flip: 'chỉ áp dụng khi Tử Vi ở Bình hòa (Tý/Hợi hoặc tách riêng nhánh Tử–Tham Mão/Dậu); khác với Miếu/Vượng/Đắc và bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Tham Lang đồng cung',
  },
  {
    id: 'TB-MENH-4.2.2-BRIGHT',
    star: 'Liêm Trinh',
    section: '4.2.2',
    brRef: '3.2',
    branches: ['Thìn', 'Tuất', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'undetermined',
    meaning:
      'Thế sao khắc họa khí chất thẳng thắn, coi trọng nguyên tắc, dám xông xáo và có tinh thần kỷ luật cao nhưng dễ nóng nảy khi gặp chuyện trái ý. Đây là diễn ý tính cách tham khảo, không dự báo phú quý hay biến cố.',
    cue: 'Tận dụng sự quyết liệt cho mục tiêu rõ ràng, đồng thời đặt khoảng dừng trước khi phản hồi lúc căng thẳng.',
    flip: 'Liêm Trinh Miếu/Vượng/Đắc khác hẳn thế Hãm tại Tỵ/Hợi/Mão/Dậu; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.3-DIM',
    star: 'Thiên Đồng',
    section: '4.2.3',
    brRef: '3.3',
    branches: ['Ngọ', 'Dậu', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'friction',
    meaning:
      'Thế sao khắc họa tâm tính vẫn có nét hiền hòa nhưng dễ chóng chán, hay đổi mục tiêu giữa chừng và cần rèn sự nhất quán; về sinh kế thế sao gợi mở hướng kinh doanh hoặc giao thương linh hoạt. Đây là diễn ý tính cách tham khảo.',
    cue: 'Nên chia mục tiêu dài hạn thành chặng ngắn có mốc hoàn thành rõ ràng để giữ nhịp đều.',
    flip: 'Thiên Đồng Hãm khác với nhánh Miếu/Vượng/Đắc; riêng tại Tuất/Ngọ với tuổi can Đinh thế sao mở ra có yếu tố ứng hợp thuận hơn; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.4-BRIGHT',
    star: 'Vũ Khúc',
    section: '4.2.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Dần', 'Thân', 'Tý', 'Ngọ', 'Mão', 'Dậu'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất quyết đoán, cương nghị, có tinh thần tổ chức và thiên hướng thực tế về tài chính, kinh doanh; đi kèm nét độc lập mạnh và đôi khi cứng rắn trong giao tiếp. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Kết hợp tính dứt khoát với sự mềm mỏng trong phối hợp để tránh tạo khoảng cách với người thân và đồng đội.',
    flip: 'Vũ Khúc Miếu/Vượng/Đắc khác với Hãm địa tại Tỵ/Hợi (Vũ–Phá); riêng tại Sửu/Mùi (đồng cung Tham Lang) cần lưu ý giai đoạn đầu còn nhiều trắc trở, từ sau 30 tuổi mới dần vững nền',
  },
  {
    id: 'TB-MENH-4.2.5-BRIGHT',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất cởi mở, thẳng thắn, giàu tinh thần trách nhiệm và sẵn lòng giúp đỡ người khác, tuy đôi lúc nóng tính hoặc ôm nhiều việc. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay thể trạng.',
    cue: 'Giữ sự nhiệt huyết nhưng biết phân bổ năng lượng và giới hạn cam kết để tránh quá tải.',
    flip: 'Thái Dương sáng tại Dần–Ngọ (Miếu/Vượng) và Sửu/Mùi (Đắc, đồng cung Thái Âm) khác với Hãm địa tại Thân–Tý; nguồn cũng lưu ý sinh ban đêm giảm độ thuận và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.5-DIM',
    star: 'Thái Dương',
    section: '4.2.5',
    brRef: '3.5',
    branches: ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình', 'Thiên Riêu', 'Địa Không', 'Địa Kiếp'],
    allowTuanTriet: 'always',
    direction: (hasTT) => (hasTT ? 'undetermined' : 'friction'),
    meaning: (b) =>
      ['Hợi', 'Tý'].includes(b)
        ? `Thế sao khắc họa bản tính vẫn giữ nét nhân hậu nhưng dễ thiếu sự bền bỉ khi gặp trở ngại ban đầu, thường phải tự xoay xở nhiều trước khi dần ổn về sau; tại ${b} có xu hướng thiên về suy tư, học thuật và đạo lý. Không suy diễn vấn đề thể chất hay tuổi thọ.`
        : 'Thế sao khắc họa bản tính vẫn giữ nét nhân hậu nhưng dễ thiếu sự bền bỉ khi gặp trở ngại ban đầu, thường phải tự xoay xở nhiều trước khi dần ổn về sau. Không suy diễn vấn đề thể chất hay tuổi thọ.',
    cue: 'Chú trọng rèn tính kiên trì theo kế hoạch dài hạn và tận dụng thế mạnh phân tích, nghiên cứu.',
    flip: 'Thái Dương Hãm tại Thân–Tý khác hẳn Miếu/Vượng/Đắc; tại Hợi/Tý nhấn nét chuộng văn chương, đạo lý và nếu gặp Tuần/Triệt án ngữ vị thế sao xếp cơ chế phản sáng; bị chặn nếu gặp Thiên Hình, Thiên Riêu, Địa Không, Địa Kiếp, Kình Dương hoặc Hóa Kỵ',
  },
  {
    id: 'TB-MENH-4.2.6-DIM',
    star: 'Thiên Cơ',
    section: '4.2.6',
    brRef: '3.6',
    branches: ['Dần', 'Hợi'],
    brightnesses: ['Hãm'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'friction',
    meaning:
      'Bố cục sao cho thấy vẫn có óc xoay xở thương mại hoặc khéo tay làm nghề thủ công, nhưng dễ suy tính ngắn hạn và nóng vội nếu thiếu nguyên tắc rõ ràng. Đây là diễn ý tính cách tham khảo, không gán nhãn đạo đức.',
    cue: 'Tập trung trau dồi tay nghề chuyên môn và kiểm chứng kỹ cam kết trước khi quyết định nhanh.',
    flip: 'Thiên Cơ Hãm (Dần đồng cung Thái Âm, Hợi đơn thủ) khác với nhánh Miếu/Vượng/Đắc; bị chặn nếu gặp Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.7-CORE',
    star: 'Thiên Phủ',
    section: '4.2.7',
    brRef: '3.7',
    branches: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất ôn hòa, điềm đạm, biết cân nhắc thiệt hơn và có năng lực sắp xếp giải quyết việc khó theo hướng vững vàng, bền bỉ. Đây là diễn ý tính cách tham khảo, không bảo đảm giàu sang hay tuổi thọ.',
    cue: 'Phát huy khả năng quản trị nguồn lực và lập kế hoạch dự phòng, tránh rơi vào tâm lý quá cầu toàn hoặc ngại đổi mới.',
    flip: 'Thiên Phủ không có Hãm địa nhưng rất kỵ Tuần Trung, Triệt Lộ, Địa Không, Địa Kiếp và Thiên Không làm đổi hẳn chiều ổn định',
  },
  {
    id: 'TB-MENH-4.2.8-BRIGHT',
    star: 'Thái Âm',
    section: '4.2.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Thân', 'Tý', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất nhẹ nhàng, khoan hòa, tinh tế và có thiên hướng yêu thích văn chương, nghệ thuật hoặc công việc đòi hỏi sự chỉn chu, kiên nhẫn. Đây là diễn ý tính cách tham khảo, không dự báo tài sản hay tuổi thọ.',
    cue: 'Tạo môi trường làm việc yên ổn, có chiều sâu thẩm mỹ và tránh để sự nhạy cảm kéo dài thành do dự.',
    flip: 'Thái Âm sáng (Dậu/Tuất/Hợi/Thân/Tý/Sửu/Mùi) khác với Hãm địa tại Dần–Ngọ; cần lưu ý hợp sinh ban đêm hơn ban ngày và bị chặn nếu có Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.9-BRIGHT',
    star: 'Tham Lang',
    section: '4.2.9',
    brRef: '3.9',
    branches: ['Sửu', 'Mùi', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Riêu'],
    direction: () => 'undetermined',
    meaning:
      'Thế sao khắc họa tính cách năng động, thích giao tiếp, có óc tổ chức và tham vọng lớn, nhưng thường hăng hái lúc khởi đầu và dễ chán nản bỏ dở nếu thiếu kỷ luật duy trì. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tập trung hoàn tất từng việc trọng tâm đến nơi đến chốn thay vì mở quá nhiều đầu việc cùng lúc.',
    flip: 'Tham Lang Miếu/Vượng/Đắc khác với Hãm địa tại Tý/Ngọ/Tỵ/Hợi/Mão/Dậu; riêng Sửu/Mùi (đồng cung Vũ Khúc) thường vất vả sớm và vững dần từ sau 30 tuổi; bị chặn nếu gặp Thiên Riêu đồng cung',
  },
  {
    id: 'TB-MENH-4.2.10-BRIGHT',
    star: 'Cự Môn',
    section: '4.2.10',
    brRef: '3.10',
    branches: ['Mão', 'Dậu', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    allowTuanTriet: 'ty-ngo',
    direction: () => 'undetermined',
    meaning: (b) =>
      ['Tý', 'Ngọ'].includes(b)
        ? `Thế sao khắc họa khả năng quan sát, xét đoán sắc sảo và lối diễn đạt mạch lạc, thuyết phục; tại ${b} mang nét tài năng ẩn sâu cần đúng dịp hoặc cơ chế mở khóa mới phát huy hết. Đây là diễn ý tính cách tham khảo.`
        : 'Thế sao khắc họa khả năng quan sát, xét đoán sắc sảo và lối diễn đạt mạch lạc, thuyết phục. Đây là diễn ý tính cách tham khảo.',
    cue: 'Dùng thế mạnh phân tích và ngôn ngữ để làm rõ vấn đề, đồng thời chú ý chọn thời điểm và tông giọng tránh tạo cảm giác tranh cãi.',
    flip: 'Cự Môn sáng khác với Hãm địa (Thìn/Tuất/Sửu/Mùi/Tỵ); riêng tại Tý/Ngọ (cách Thạch trung ẩn ngọc) cần có Hóa Lộc hoặc Tuần/Triệt thì tài năng dễ bộc lộ hơn; đổi chiều nếu gặp Hóa Kỵ, Kình Dương hoặc Thiên Hình đồng cung',
  },
  {
    id: 'TB-MENH-4.2.12-BRIGHT',
    star: 'Thiên Lương',
    section: '4.2.12',
    brRef: '3.12',
    branches: ['Ngọ', 'Thìn', 'Tuất', 'Tý', 'Mão', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    direction: () => 'steady',
    meaning:
      'Thế sao khắc họa khí chất điềm đạm, khoan hòa, coi trọng chữ tín và có khuynh hướng giúp đỡ, che chở người xung quanh. Đây là diễn ý tính cách tham khảo, không dự báo giàu sang hay tuổi thọ.',
    cue: 'Phát huy vai trò cố vấn, giữ chuẩn mực công việc nhưng tránh ôm trách nhiệm thay người khác quá mức.',
    flip: 'Thiên Lương sáng khác hẳn thế Hãm tại Tỵ/Hợi/Dậu và đảo chiều rất mạnh khi gặp Tuần/Triệt',
  },
  {
    id: 'TB-MENH-4.2.14-BRIGHT',
    star: 'Phá Quân',
    section: '4.2.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Thìn', 'Tuất'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    extraBlockers: ['Thiên Hình'],
    direction: () => 'undetermined',
    meaning:
      'Thế sao khắc họa khí chất quyết liệt, dám nghĩ dám làm, ưa hành động và có năng lực xoay chuyển việc lớn nhưng dễ nóng vội, ưa tự khẳng định và trải qua nhiều nhịp lên xuống mạnh. Đây là diễn ý tính cách tham khảo.',
    cue: 'Tận dụng tinh thần khai phá vào giai đoạn cần đổi mới, đồng thời luôn chuẩn bị phương án dự phòng tài chính và lắng nghe góp ý trái chiều.',
    flip: 'Phá Quân Miếu/Vượng/Đắc khác với Hãm địa (Mão/Dậu/Dần/Thân/Tỵ/Hợi); cần lưu ý Miếu địa (Tý/Ngọ) ứng hợp can Đinh/Kỷ/Quý hơn và bị chặn nếu gặp Thiên Hình đồng cung',
  },
];

export function extractExpandedMenhRules(
  menh: TopicPalaceInput,
  menhPf: PalaceFactsBundle,
  thanCue: string | undefined,
  thanExtras: readonly string[],
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];

  if (!menh.voChinhDieu && !hasPalaceResident(menh, 'Kình Dương') && !hasPalaceResident(menh, 'Hóa Kỵ')) {
    for (const rule of MENH_EXPANSION_SPECS) {
      const resident = menh.majorStars.find((s) => s.name === rule.star);
      if (!resident || !rule.branches.includes(menh.branchVi)) continue;
      const brVi = kit.formatBrightnessVi(resident.brightness);
      if (!brVi || !rule.brightnesses.includes(brVi)) continue;
      const hasTuanTriet = Boolean(menh.tuanTrung || menh.trietLo);
      const tuanTrietAllowed =
        rule.allowTuanTriet === 'always' ||
        (rule.allowTuanTriet === 'ty-ngo' && ['Tý', 'Ngọ'].includes(menh.branchVi));
      if (hasTuanTriet && !tuanTrietAllowed) continue;
      if (rule.extraBlockers?.some((b) => hasPalaceResident(menh, b))) continue;

      const prefix =
        rule.id === 'TB-MENH-4.2.5-DIM' && hasTuanTriet
          ? 'Tại vị trí Hãm gặp Tuần/Triệt án ngữ, thế sao kích hoạt cơ chế phản sáng giúp giảm bớt trở ngại ban đầu. '
          : rule.id === 'TB-MENH-4.2.10-BRIGHT' &&
              ['Tý', 'Ngọ'].includes(menh.branchVi) &&
              (hasTuanTriet || hasPalaceResident(menh, 'Hóa Lộc'))
            ? `Tại ${menh.branchVi} (cách Thạch trung ẩn ngọc) có yếu tố mở khóa đồng cung giúp tài năng dễ bộc lộ rõ hơn. `
            : '';
      const resolvedMeaning = typeof rule.meaning === 'function' ? rule.meaning(menh.branchVi) : rule.meaning;

      extraAllowedSourceIds.push('TB-II.4.1.1', `TB-II.${rule.brRef}`);
      rules.push({
        ruleId: `${rule.id}-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: `II.${rule.section}`,
        sourceId: `TB-II.${rule.section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section} và 4.1.1; đối chiếu độ ${brVi} tại mục ${rule.brRef}`,
        palace: 'Mệnh',
        term: rule.star,
        conditionVi: `${rule.star} cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
        placementVi: kit.describePalacePlacement(menh, [rule.star]),
        flipConditionVi: kit.buildFlipCondition(rule.flip, tuanTrietAllowed ? ['Tuần', 'Triệt'] : undefined),
        practicalCueVi: thanCue ? `${rule.cue} ${thanCue}` : rule.cue,
        meaningVi: `${prefix}${resolvedMeaning}`,
        direction: rule.direction(hasTuanTriet),
        status: 'matched',
        factIds: factIdsFor(
          menhPf,
          [rule.star],
          hasTuanTriet ? [...thanExtras, ...markFactIds(menh, kit.slugifyId)] : thanExtras,
        ),
      });
    }
  }

  // Wave 2B Mệnh clean auxiliary rules: II.4.2.15 (Văn Xương / Văn Khúc) & II.4.2.23 (Hóa Lộc / Quyền / Khoa — NO Hóa Kỵ!)
  if (isPalaceClear(menh)) {
    const xkStars = [
      ...(hasPalaceResident(menh, 'Văn Xương') ? ['Văn Xương'] : []),
      ...(hasPalaceResident(menh, 'Văn Khúc') ? ['Văn Khúc'] : []),
    ];
    if (xkStars.length > 0) {
      const isDac = ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(menh.branchVi);
      rules.push({
        ruleId: `TB-4.2.15-xk-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.4.2.15',
        sourceId: 'TB-II.4.2.15',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.15',
        palace: 'Mệnh',
        term: xkStars.join(' – '),
        conditionVi: `${xkStars.join(' và ')} cư trực tiếp tại Mệnh ${menh.branchVi} (${isDac ? 'Đắc địa' : 'vị trí thường/Hãm'})`,
        placementVi: kit.describePalacePlacement(menh, xkStars),
        flipConditionVi: kit.buildFlipCondition(
          'phân biệt vị trí Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) với các chi còn lại; chặn các nhánh ngoại lệ định tính và bị chặn khi gặp Tuần/Triệt/Kình/Kỵ',
        ),
        practicalCueVi: 'Nuôi dưỡng thế mạnh học hỏi, diễn đạt và tính thẩm mỹ như điểm tựa chuyên môn dài hạn.',
        meaningVi: isDac
          ? 'Bố cục sao mở ra nét ham học, tư duy sáng rõ, có khiếu văn chương hoặc nghệ thuật và phong thái lịch thiệp. Đây là diễn ý tính cách tham khảo theo phụ tinh, không bảo đảm khoa bảng.'
          : 'Bố cục sao cho thấy vẫn có óc nhạy bén và sự tinh tế trong diễn đạt, nhưng cần giữ tính tập trung bền bỉ để chuyển ý tưởng thành thành quả rõ nét. Đây là diễn ý tham khảo theo phụ tinh.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, xkStars),
      });
    }

    const catHoa = (['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'] as const).filter((h) => hasPalaceResident(menh, h));
    if (catHoa.length > 0) {
      const hosts = [
        ...new Set(
          catHoa.map((h) => {
            const hit = [...menh.majorStars, ...menh.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
            return hit?.name ?? h;
          }),
        ),
      ];
      const traits: string[] = [];
      if (catHoa.includes('Hóa Lộc')) traits.push('Hóa Lộc gợi nét cởi mở, nhanh nhạy và dễ tạo thiện cảm');
      if (catHoa.includes('Hóa Quyền')) traits.push('Hóa Quyền gợi tinh thần tự chủ, có chủ kiến và trách nhiệm cao');
      if (catHoa.includes('Hóa Khoa')) traits.push('Hóa Khoa gợi nét ôn hòa, ưa học hỏi và cách xử lý vấn đề điềm tĩnh');
      rules.push({
        ruleId: `TB-4.2.23-hoa-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.4.2.23',
        sourceId: 'TB-II.4.2.23',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.23',
        palace: 'Mệnh',
        term: catHoa.join(' – '),
        conditionVi: `${catHoa.join(', ')} cư trực tiếp tại Mệnh ${menh.branchVi}`,
        placementVi: kit.describePalacePlacement(menh, hosts),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ xét các hóa tinh cát (Hóa Lộc, Hóa Quyền, Hóa Khoa) cư trực tiếp tại Mệnh; tách riêng Hóa Kỵ sang nhánh luận độc lập',
        ),
        practicalCueVi: 'Phát huy điểm mạnh sẵn có của hóa tinh đi kèm sự kỷ luật và lắng nghe phản hồi xung quanh.',
        meaningVi: `Bố cục sao mở ra sắc thái bổ trợ tích cực tại Mệnh: ${traits.join('; ')}. Một hóa tinh đơn lẻ chỉ là nét bổ trợ, không ấn định toàn bộ lá số.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, hosts),
      });
    }
  }

  return { rules, extraAllowedSourceIds, extraFacts: [] };
}

// ===========================================================================
// 2. PHÚC ĐỨC (7 rules: II.6.1.1, 6.1.3×2, 6.1.7, 6.1.8, 6.1.12, 6.1.22)
// ===========================================================================

interface PhucDucSpec {
  readonly id: string;
  readonly mode: 'solo' | 'pair';
  readonly stars: readonly string[];
  readonly section: string;
  readonly brRef: string;
  readonly branches: readonly string[];
  readonly brightnesses?: readonly string[];
  readonly extraBlockers?: readonly string[];
  readonly direction: (branchVi: string) => IndependentDirection;
  readonly meaning: (branchVi: string) => string;
  readonly cue: string;
  readonly flip: string;
}

const PHUC_DUC_EXPANSION_SPECS: readonly PhucDucSpec[] = [
  {
    id: 'TB-PHUC-6.1.1-SOLO',
    mode: 'solo',
    stars: ['Tử Vi'],
    section: '6.1.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    direction: (b) => (b === 'Ngọ' ? 'steady' : 'undetermined'),
    meaning: (b) =>
      b === 'Ngọ'
        ? 'Bố cục sao mở ra Tử Vi đơn thủ tại Ngọ (Miếu) tạo nền tinh thần vững vàng và điểm tựa gia đình, dòng họ khá thuận. Đây là diễn ý tham khảo, không dự báo tuổi thọ.'
        : 'Bố cục sao mở ra Tử Vi đơn thủ tại Tý (Bình) mang sắc thái ổn định vừa phải, họ hàng tuy thưa người hơn nhưng vẫn giữ được nền nếp êm ấm. Không dự báo tuổi thọ.',
    cue: 'Duy trì sự gắn kết văn minh với gia đình và phát huy nề nếp tốt đã có.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) mạnh về điểm tựa tinh thần và gia tộc hơn Tý (Bình), và khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGLUONG',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Dần', 'Thân'],
    direction: () => 'steady',
    meaning: () =>
      'Thế sao khắc họa đời sống tinh thần thiên về sự thanh thản, dễ giữ lòng bình an và có nền nếp gia tộc khá tốt. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
    cue: 'Giữ nhịp sinh hoạt điều độ, tránh tự cuốn vào cạnh tranh tiêu hao tinh thần.',
    flip: 'chỉ áp dụng khi Thiên Đồng và Thiên Lương đồng cung trực tiếp tại Dần/Thân; khác hẳn Thiên Đồng đơn thủ hay đồng cung Cự Môn/Thái Âm',
  },
  {
    id: 'TB-PHUC-6.1.3-DONGNGUYET',
    mode: 'pair',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '6.1.3',
    brRef: '3.3',
    branches: ['Tý', 'Ngọ'],
    direction: (b) => (b === 'Tý' ? 'steady' : 'friction'),
    meaning: (b) =>
      b === 'Tý'
        ? 'Bố cục sao mở ra cặp Thiên Đồng – Thái Âm tại Tý (cùng Vượng) cho nền tinh thần thuận lợi và có điểm tựa khi mở rộng môi trường lập nghiệp. Không dự báo tuổi thọ.'
        : 'Bố cục này lưu ý cặp Thiên Đồng – Thái Âm tại Ngọ (cùng Hãm) thường phải tự bươn chải xa nhà để tìm sự yên ổn thay vì dựa sẵn vào họ hàng. Không dự báo tuổi thọ.',
    cue: 'Nếu ở thế Ngọ, chủ động xây dựng mạng lưới hỗ trợ độc lập bên ngoài gia đình.',
    flip: 'tách cực rõ theo chi: tại Tý (cả hai Vượng) thuận nền tinh thần hơn hẳn Ngọ (cả hai Hãm, thiên về tự lập xa gia đình)',
  },
  {
    id: 'TB-PHUC-6.1.7-SOLO',
    mode: 'solo',
    stars: ['Thiên Phủ'],
    section: '6.1.7',
    brRef: '3.7',
    branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    direction: (b) => (['Tỵ', 'Hợi'].includes(b) ? 'steady' : 'undetermined'),
    meaning: (b) =>
      ['Tỵ', 'Hợi'].includes(b)
        ? `Thế sao cho thấy Thiên Phủ đơn thủ tại ${b} mang lại cảm giác yên ổn và nền tảng gia đình khá thuận. Không dự báo tuổi thọ.`
        : `Thế sao cho thấy Thiên Phủ đơn thủ tại ${b} tuy họ hàng có người khá giả nhưng thường phân tán nên hợp hướng tự lập xa quê hơn. Không dự báo tuổi thọ.`,
    cue: 'Xác định rõ phần tự lực và phần gắn kết gia đình để không đặt kỳ vọng lệch thực tế.',
    flip: 'tách rõ Tỵ/Hợi (Đắc) với Sửu/Mùi/Mão/Dậu (họ hàng phân tán, hợp tự lập xa quê); bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    id: 'TB-PHUC-6.1.8-SOLO-MIEU',
    mode: 'solo',
    stars: ['Thái Âm'],
    section: '6.1.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi'],
    brightnesses: ['Miếu'],
    direction: () => 'steady',
    meaning: () =>
      'Thế sao khắc họa đời sống tinh thần êm ấm, ít xáo trộn và nền tảng họ hàng tương đối ổn định, khá giả. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
    cue: 'Trân trọng sự bình ổn tinh thần và duy trì thói quen chăm sóc cảm xúc bền vững.',
    flip: 'chỉ áp dụng khi Thái Âm đơn thủ Miếu địa tại Dậu/Tuất/Hợi; đối lập hoàn toàn với thế Hãm tại Mão/Thìn/Tỵ và tách riêng các cặp Đồng–Nguyệt, Nhật–Nguyệt, Cơ–Nguyệt',
  },
  {
    id: 'TB-PHUC-6.1.12-SOLO-BRIGHT',
    mode: 'solo',
    stars: ['Thiên Lương'],
    section: '6.1.12',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc'],
    direction: () => 'steady',
    meaning: (b) =>
      ['Tý', 'Ngọ'].includes(b)
        ? `Bố cục sao mở ra Thiên Lương đơn thủ tại ${b} tạo nền tinh thần thanh nhàn, dễ giữ bình tĩnh và có điểm tựa gia tộc rõ hơn. Không dự báo tuổi thọ.`
        : `Bố cục sao mở ra Thiên Lương đơn thủ tại ${b} thiên về sự bình ổn vừa phải và đời sống tinh thần điều độ. Không dự báo tuổi thọ.`,
    cue: 'Duy trì lối sống điều độ và nguyên tắc rõ ràng để bảo toàn sự an tâm dài lâu.',
    flip: 'chỉ áp dụng khi Thiên Lương đơn thủ sáng tại Tý/Ngọ (Miếu/Vượng) hoặc Sửu/Mùi (Đắc); đối lập hoàn toàn với thế Hãm tại Tỵ/Hợi',
  },
  // Wave 2B Phúc Đức major-star completions (6.1.2, 6.1.4, 6.1.6, 6.1.9, 6.1.10, 6.1.14)
  {
    id: 'TB-6.1.2-liem',
    mode: 'solo',
    stars: ['Liêm Trinh'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    direction: () => 'undetermined',
    meaning: (b) => `Bố cục sao mở ra Liêm Trinh đơn thủ tại ${b} (Vượng) cho nền tinh thần có bản lĩnh tự chủ, dù thường phải tự lo toan nhiều việc mới yên tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ.`,
    cue: 'Phân bổ rõ công việc và thời gian nghỉ để giảm cảm giác tự gánh quá nhiều áp lực tinh thần.',
    flip: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); khác với Liêm–Phủ Thìn/Tuất, Liêm–Phá Mão/Dậu, Liêm–Tướng Tý/Ngọ và Liêm–Sát Sửu/Mùi',
  },
  {
    id: 'TB-6.1.2-lp',
    mode: 'pair',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Thìn', 'Tuất'],
    direction: () => 'steady',
    meaning: (b) => `Bố cục sao mở ra cặp Liêm Trinh – Thiên Phủ đồng cung tại ${b} tạo nền tinh thần vững chãi, dễ giữ được sự yên ổn và nề nếp gia đình. Đây là diễn ý tham khảo, không dự báo tuổi thọ.`,
    cue: 'Duy trì sự ngăn nắp trong sinh hoạt và kết nối điều độ với người thân.',
    flip: 'chỉ áp dụng khi Liêm Trinh và Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất; khác với Liêm đơn thủ hay các cặp Liêm–Phá, Liêm–Tướng, Liêm–Sát',
  },
  {
    id: 'TB-6.1.2-lph',
    mode: 'pair',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '6.1.2',
    brRef: '3.2',
    branches: ['Mão', 'Dậu'],
    direction: () => 'friction',
    meaning: (b) => `Bố cục này lưu ý cặp Liêm Trinh – Phá Quân đồng cung tại ${b} dễ khiến tâm thế bận rộn, nhiều suy tư và thường hợp hướng tự lập xa quê hơn là dựa sẵn vào họ hàng. Đây là diễn ý tham khảo.`,
    cue: 'Chủ động xây khoảng lặng tái tạo năng lượng và giảm ôm đồm nhiều biến động cùng lúc.',
    flip: 'chỉ áp dụng khi Liêm Trinh và Phá Quân đồng cung trực tiếp tại Mão/Dậu; khác hẳn Liêm–Phủ Thìn/Tuất hay Liêm đơn thủ Dần/Thân',
  },
  {
    id: 'TB-6.1.4-vu',
    mode: 'solo',
    stars: ['Vũ Khúc'],
    section: '6.1.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    direction: () => 'steady',
    meaning: (b) => `Thế sao khắc họa Vũ Khúc đơn thủ tại ${b} (Miếu) tuy họ hàng thưa người nhưng có nền tảng thực tế vững, càng về sau tâm thế càng an ổn. Đây là diễn ý tham khảo, không dự báo tuổi thọ.`,
    cue: 'Giữ nhịp tích lũy kỷ luật để tạo sự yên tâm vững chắc về lâu dài.',
    flip: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); khác với Vũ–Phủ, Vũ–Tham, Vũ–Tướng, Vũ–Sát và Vũ–Phá',
  },
  {
    id: 'TB-6.1.4-vp',
    mode: 'pair',
    stars: ['Vũ Khúc', 'Phá Quân'],
    section: '6.1.4',
    brRef: '3.4',
    branches: ['Tỵ', 'Hợi'],
    direction: () => 'undetermined',
    meaning: (b) => `Bố cục sao mở ra cặp Vũ Khúc – Phá Quân tại ${b} thiên về tự lập xa quê, giai đoạn đầu vất vả xoay xở nhưng về sau tự tạo được chỗ đứng ổn hơn. Đây là diễn ý tham khảo.`,
    cue: 'Ưu tiên lộ trình tự lực rõ mốc và chuẩn bị quỹ dự phòng cho những giai đoạn thay đổi.',
    flip: 'chỉ áp dụng khi Vũ Khúc và Phá Quân đồng cung trực tiếp tại Tỵ/Hợi; khác hẳn Vũ Khúc đơn thủ Thìn/Tuất hay cặp Vũ–Phủ Tý/Ngọ',
  },
  {
    id: 'TB-6.1.6-co',
    mode: 'solo',
    stars: ['Thiên Cơ'],
    section: '6.1.6',
    brRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'],
    direction: (b) => (['Tỵ', 'Ngọ', 'Mùi'].includes(b) ? 'steady' : 'undetermined'),
    meaning: (b) => ['Tỵ', 'Ngọ', 'Mùi'].includes(b)
      ? `Bố cục sao mở ra Thiên Cơ đơn thủ tại ${b} cho đời sống tinh thần khá ổn, họ hàng tuy thưa nhưng có nền tảng tự chủ. Đây là diễn ý tham khảo.`
      : `Bố cục sao mở ra Thiên Cơ đơn thủ tại ${b} thường có xu hướng họ hàng sống phân tán và thiên về tự lập đường xa. Đây là diễn ý tham khảo.`,
    cue: 'Duy trì nhịp suy nghĩ mạch lạc và không để việc tính toán quá nhiều làm mệt mỏi tinh thần.',
    flip: 'phân tách Tỵ/Ngọ/Mùi với Hợi/Tý/Sửu; khác hẳn cặp Cơ–Cự Mão/Dậu, Cơ–Lương Thìn/Tuất và chặn các nhánh định kiến giới',
  },
  {
    id: 'TB-6.1.9-tham',
    mode: 'solo',
    stars: ['Tham Lang'],
    section: '6.1.9',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: (b) => (['Thìn', 'Tuất'].includes(b) ? 'steady' : 'undetermined'),
    meaning: (b) => ['Thìn', 'Tuất'].includes(b)
      ? `Thế sao khắc họa Tham Lang đơn thủ tại ${b} (Vượng) càng về sau tâm thế càng an vui, họ hàng thường có người lập nghiệp xa quê. Đây là diễn ý tham khảo, không dự báo tuổi thọ.`
      : `Thế sao khắc họa Tham Lang đơn thủ tại ${b} (Đắc) cho nền tinh thần ở mức bình ổn vừa phải, có xu hướng chủ động tìm niềm vui từ trải nghiệm bên ngoài. Đây là diễn ý tham khảo.`,
    cue: 'Cân bằng giữa nhu cầu trải nghiệm mới mẻ với nhịp sinh hoạt điều độ để giữ tinh thần bền bỉ.',
    flip: 'chỉ áp dụng cho Tham Lang đơn thủ Thìn/Tuất (Vượng) hoặc Dần/Thân (Đắc); chặn hoàn toàn nhánh Hãm Tý/Ngọ và tách riêng cặp Vũ–Tham',
  },
  {
    id: 'TB-6.1.10-cu',
    mode: 'solo',
    stars: ['Cự Môn'],
    section: '6.1.10',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Đắc'],
    direction: () => 'steady',
    meaning: (b) => `Bố cục sao mở ra Cự Môn đơn thủ sáng tại ${b} tạo nền tinh thần khá ổn, về sau dễ giữ được nhịp sống an nhàn hơn sau khi đã tự lập. Đây là diễn ý tham khảo.`,
    cue: 'Giữ giao tiếp thẳng thắn nhưng mềm mỏng trong gia tộc để hạn chế hiểu lầm lời nói.',
    flip: 'chỉ áp dụng cho Cự Môn đơn thủ tại Hợi/Tý/Ngọ (Vượng/Đắc); các vị trí Hãm được tách riêng',
  },
  {
    id: 'TB-6.1.14-pha',
    mode: 'solo',
    stars: ['Phá Quân'],
    section: '6.1.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    direction: (b) => (['Dần', 'Thân'].includes(b) ? 'friction' : 'undetermined'),
    meaning: (b) => ['Tý', 'Ngọ'].includes(b)
      ? `Thế sao khắc họa Phá Quân đơn thủ tại ${b} (Miếu) hợp hướng lập nghiệp xa quê để tự tạo không gian tinh thần độc lập và chủ động. Đây là diễn ý tham khảo, không dự báo tuổi thọ.`
      : ['Thìn', 'Tuất'].includes(b)
        ? `Thế sao khắc họa Phá Quân đơn thủ tại ${b} (Đắc) thiên về sớm rời nền cũ để tự lập, trải qua rèn luyện rồi ổn dần. Đây là diễn ý tham khảo.`
        : `Bố cục này lưu ý Phá Quân đơn thủ tại ${b} (Hãm) khiến đời sống tinh thần dễ nhiều trăn trở và phải tự xoay xở nhiều hơn so với các chi sáng. Đây là diễn ý tham khảo.`,
    cue: 'Chủ động đặt ranh giới nghỉ ngơi rõ ràng và tránh dồn nhiều thay đổi lớn vào cùng một thời điểm.',
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc) và Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hay Vũ Khúc',
  },
];

/**
 * Part C — II.6.1.61: Vô Chính Diệu tại Phúc Đức (Bản thân).
 * Distinguishes unbuffered VCD Phúc Đức from Tuần/Triệt/Tam Không shielding,
 * bright Nhật–Nguyệt chiếu hư không, and Đà La độc thủ tại Dần/Thân (chưa gặp Tuần/Triệt).
 * Strictly labels opposite stars as `sao mượn chiếu`, never `sao cư`.
 */
export function extractTanBienPhucDucVcdRule(
  pd: TopicPalaceInput,
  pdPf: PalaceFactsBundle,
  palacesByBranch: readonly TopicPalaceInput[],
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  if (!pd.voChinhDieu && pd.majorStars.length > 0) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }

  const opp = palacesByBranch.find((x) => x.branchIndex === (pd.branchIndex + 6) % 12);
  const borrowedNames = pd.borrowedMajorStars.length > 0
    ? pd.borrowedMajorStars.map((s) => s.name)
    : opp && !opp.voChinhDieu
      ? opp.majorStars.map((s) => s.name)
      : [];
  const borrowedFactIds = borrowedNames.map((n) =>
    ensureBorrowedStarFact(pd, n, pdPf, kit.slugifyId, extraFacts, seenFactIds),
  );
  const borrowedClause = borrowedNames.length > 0
    ? `xung chiếu từ đối cung gồm ${borrowedNames.join(' và ')} theo diện sao mượn chiếu, không tính như chính tinh tọa thủ`
    : 'không có chính tinh tọa thủ và phải đọc kết hợp với thế tam phương tứ chính';

  const ttMarks = [
    ...(pd.tuanTrung ? ['Tuần Trung'] : []),
    ...(pd.trietLo ? ['Triệt Lộ'] : []),
  ];
  const khongStars = [
    ...(hasPalaceResident(pd, 'Địa Không') ? ['Địa Không'] : []),
    ...(hasPalaceResident(pd, 'Thiên Không') ? ['Thiên Không'] : []),
  ];
  const hasTuanTriet = ttMarks.length > 0;
  const hasTamKhong = hasTuanTriet || khongStars.length > 0 || (pd.tamKhongTypes?.length ?? 0) > 0;
  const brightSunMoon = findBrightSunMoonIlluminating(pd, palacesByBranch);
  const hasDaLaDanThan =
    !hasTuanTriet &&
    ['Dần', 'Thân'].includes(pd.branchVi) &&
    hasPalaceResident(pd, 'Đà La');

  const shieldParts = [...ttMarks, ...khongStars];
  const shieldLabel = shieldParts.length > 0 ? shieldParts.join(' và ') : 'Tam Không';
  const extraIds: string[] = [...borrowedFactIds];
  if (pd.tuanTrung) extraIds.push(ensureMarkFact(pd, 'tuan-trung', pdPf, kit.slugifyId, extraFacts, seenFactIds));
  if (pd.trietLo) extraIds.push(ensureMarkFact(pd, 'triet-lo', pdPf, kit.slugifyId, extraFacts, seenFactIds));

  let variant: 'tuan-triet-khong' | 'nhat-nguyet-chieu' | 'da-la' | 'co-ban' = 'co-ban';
  const direction: IndependentDirection = 'undetermined';
  let meaningVi: string;
  let practicalCueVi: string;
  let residentFocus: string[] = [...khongStars];

  if (hasTamKhong) {
    variant = 'tuan-triet-khong';
    meaningVi = `Phúc Đức tại ${pd.branchVi} thuộc thế Vô Chính Diệu nhưng được ${shieldLabel} án ngữ che chắn nên nền tinh thần vẫn giữ được độ vững và khả năng tự điều tiết — các sao ${borrowedClause}. Không dùng quy tắc này để suy diễn tuổi thọ.`;
    practicalCueVi = `Giữ nhịp sống điềm tĩnh và chủ động vun đắp giá trị tinh thần bền vững để phát huy lực che chắn của ${shieldLabel} tại Phúc Đức (${pd.branchVi}).`;
  } else if (brightSunMoon) {
    variant = 'nhat-nguyet-chieu';
    const sunFid = ensureIlluminatingFact(brightSunMoon.sunPalace, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds);
    const moonFid = ensureIlluminatingFact(brightSunMoon.moonPalace, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds);
    extraIds.push(sunFid, moonFid);
    meaningVi = `Phúc Đức tại ${pd.branchVi} thuộc thế Vô Chính Diệu được Thái Dương sáng và Thái Âm sáng hội chiếu theo diện sao mượn chiếu — nhờ thế Nhật Nguyệt chiếu hư không nên đời sống tinh thần vẫn thông thoáng và có chỗ dựa, không tính như chính tinh tọa thủ. Không suy diễn tuổi thọ.`;
    practicalCueVi = 'Chủ động kết nối với môi trường học hỏi rộng mở và duy trì sinh hoạt gia đình ấm áp để nâng đỡ đời sống tinh thần.';
  } else if (hasDaLaDanThan) {
    variant = 'da-la';
    residentFocus = ['Đà La'];
    meaningVi = `Phúc Đức Vô Chính Diệu tại ${pd.branchVi} có Đà La độc thủ chưa gặp Tuần hay Triệt án ngữ — theo ngoại lệ riêng của Tân Biên tại chi ${pd.branchVi}, nền phúc ấm vẫn giữ được độ bền nhất định sau chặng đầu phải tự xoay xở nhiều, với ${borrowedClause}. Không suy diễn tuổi thọ.`;
    practicalCueVi = 'Kiên trì bồi đắp nội lực tinh thần theo nhịp chậm mà chắc thay vì vội tìm sự hậu thuẫn sẵn có từ bên ngoài.';
  } else {
    meaningVi = `Phúc Đức tại ${pd.branchVi} thuộc thế Vô Chính Diệu không có Tuần Triệt hay Tam Không án ngữ và không có Nhật Nguyệt sáng chiếu — nền phúc ấm sẵn từ họ hàng thường mỏng hơn, đời sống tinh thần nhạy với hoàn cảnh bên ngoài và phải đọc ${borrowedClause}. Không suy diễn tuổi thọ.`;
    practicalCueVi = 'Chủ động tự xây nếp sống yên ổn, giữ khoảng nghỉ tái tạo năng lượng và trân trọng từng điểm tựa tinh thần tự tay gây dựng.';
  }

  extraAllowedSourceIds.push('TB-II.4.1.1');
  rules.push({
    ruleId: `TB-II.6.1.61-vcd-phuc-duc-${variant}-${kit.slugifyId(pd.branchVi)}`,
    system: 'tuvi-nam-phai',
    section: 'II.6.1.61',
    sourceId: 'TB-II.4.1.1',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.61: Vô Chính Diệu tại Phúc Đức',
    palace: 'Phúc Đức',
    term: 'Vô Chính Diệu tại Phúc Đức',
    conditionVi: `Cung Phúc Đức (${pd.branchVi}) thuộc thế Vô Chính Diệu${hasTamKhong ? ` có ${shieldLabel} án ngữ` : brightSunMoon ? ' được Thái Dương – Thái Âm sáng hội chiếu' : hasDaLaDanThan ? ` có Đà La độc thủ tại ${pd.branchVi}` : ' không có Tuần/Triệt/Tam Không án ngữ'}`,
    placementVi: `Cung Phúc Đức (${pd.branchVi}) Vô Chính Diệu — ${borrowedClause}.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: Phúc Đức Vô Chính Diệu đổi sắc thái rõ khi có Tuần, Triệt, Tam Không án ngữ, khi có Thái Dương và Thái Âm đều sáng hội chiếu hoặc có Đà La độc thủ tại Dần/Thân chưa gặp Tuần/Triệt; sao đối cung chỉ là sao mượn chiếu, tuyệt đối không tính như chính tinh tọa thủ; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
    practicalCueVi,
    meaningVi,
    direction,
    status: 'matched',
    factIds: factIdsFor(pdPf, residentFocus, extraIds),
  });

  return { rules, extraAllowedSourceIds, extraFacts };
}

export function extractExpandedPhucDucRules(
  pd: TopicPalaceInput,
  pdPf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
  palacesByBranch?: readonly TopicPalaceInput[],
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];

  // Part C — II.6.1.61: Vô Chính Diệu tại Phúc Đức (evaluates Tuần/Triệt/Tam Không & Đà La before isPalaceClear gate)
  if (pd.voChinhDieu || pd.majorStars.length === 0) {
    const vcdOut = extractTanBienPhucDucVcdRule(pd, pdPf, palacesByBranch ?? [pd], kit);
    rules.push(...vcdOut.rules);
    extraAllowedSourceIds.push(...vcdOut.extraAllowedSourceIds);
    extraFacts.push(...vcdOut.extraFacts);
  }

  if (!isPalaceClear(pd)) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }

  const pdMajors = pd.majorStars;
  const pdNames = new Set(pdMajors.map((s) => s.name));

  if (!pd.voChinhDieu) {
    for (const rule of PHUC_DUC_EXPANSION_SPECS) {
      if (!rule.branches.includes(pd.branchVi)) continue;
      if (rule.extraBlockers?.some((b) => hasPalaceResident(pd, b))) continue;
      if (rule.mode === 'solo') {
        const soloStar = pdMajors[0];
        if (pdMajors.length !== 1 || !soloStar || soloStar.name !== rule.stars[0]) continue;
        const brVi = kit.formatBrightnessVi(soloStar.brightness);
        if (rule.brightnesses && (!brVi || !rule.brightnesses.includes(brVi))) continue;
        extraAllowedSourceIds.push(`TB-II.${rule.brRef}`);
        rules.push({
          ruleId: `${rule.id}-${kit.slugifyId(pd.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: `II.${rule.section}`,
          sourceId: `TB-II.${rule.section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}; đối chiếu độ sáng tại mục ${rule.brRef}`,
          palace: 'Phúc Đức',
          term: rule.stars[0]!,
          conditionVi: `${rule.stars[0]} đơn thủ tại Phúc Đức ${pd.branchVi}${brVi ? `, độ ${brVi}` : ''}`,
          placementVi: kit.describePalacePlacement(pd, rule.stars),
          flipConditionVi: kit.buildFlipCondition(rule.flip),
          practicalCueVi: rule.cue,
          meaningVi: rule.meaning(pd.branchVi),
          direction: rule.direction(pd.branchVi),
          status: 'matched',
          factIds: factIdsFor(pdPf, rule.stars),
        });
      } else {
        if (pdMajors.length !== 2 || !rule.stars.every((s) => pdNames.has(s))) continue;
        rules.push({
          ruleId: `${rule.id}-${kit.slugifyId(pd.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: `II.${rule.section}`,
          sourceId: `TB-II.${rule.section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${rule.section}`,
          palace: 'Phúc Đức',
          term: `${rule.stars[0]} – ${rule.stars[1]}`,
          conditionVi: `${rule.stars[0]} và ${rule.stars[1]} đồng cung tại Phúc Đức ${pd.branchVi}`,
          placementVi: kit.describePalacePlacement(pd, rule.stars),
          flipConditionVi: kit.buildFlipCondition(rule.flip),
          practicalCueVi: rule.cue,
          meaningVi: rule.meaning(pd.branchVi),
          direction: rule.direction(pd.branchVi),
          status: 'matched',
          factIds: factIdsFor(pdPf, rule.stars),
        });
      }
    }

    // Wave 2B: II.6.1.5 Thái Dương sáng (Dần–Ngọ; skipping Nhật–Nguyệt Sửu/Mùi pair & blocking Hãm L8110–8126)
    if (
      ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ'].includes(pd.branchVi) &&
      pdMajors.some((s) => s.name === 'Thái Dương' && BRIGHT_RAW.has(s.brightness ?? ''))
    ) {
      const sunStar = pdMajors.find((s) => s.name === 'Thái Dương')!;
      const brVi = kit.formatBrightnessVi(sunStar.brightness);
      extraAllowedSourceIds.push('TB-II.3.5');
      rules.push({
        ruleId: `TB-6.1.5-sun-${kit.slugifyId(pd.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.6.1.5',
        sourceId: 'TB-II.6.1.5',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.5; đối chiếu độ ${brVi ?? 'sáng'} tại mục 3.5`,
        palace: 'Phúc Đức',
        term: 'Thái Dương',
        conditionVi: `Thái Dương sáng (${brVi ?? 'Miếu/Vượng'}) cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
        placementVi: kit.describePalacePlacement(pd, ['Thái Dương']),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Thái Dương ở vị trí sáng (Dần/Mão/Thìn/Tỵ/Ngọ); khác với cặp Nhật–Nguyệt Sửu/Mùi và tách riêng các vị trí Hãm',
        ),
        practicalCueVi: 'Duy trì tinh thần cởi mở, minh bạch và gắn kết tích cực với truyền thống gia đình.',
        meaningVi:
          'Bố cục sao mở ra Thái Dương ở vị trí sáng tại Phúc Đức tạo nền tinh thần quang minh, gia tộc dễ có uy tín và nhiều điểm tựa tích cực. Đây là diễn ý tham khảo, không dự báo tuổi thọ.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(pdPf, ['Thái Dương']),
      });
    }
  }

  // II.6.1.22 Hóa Lộc & Wave 2B Phúc Đức clean auxiliary rules (6.1.21, 6.1.23, 6.1.24, 6.1.29, 6.1.34, 6.1.35)
  if (hasPalaceResident(pd, 'Hóa Lộc')) {
    const locHost = [...pd.majorStars, ...pd.minorStars].find(
      (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
    );
    const focusName = locHost?.name ?? 'Hóa Lộc';
    rules.push({
      ruleId: `TB-II.6.1.22-hoa-loc-phuc-duc-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.22',
      sourceId: 'TB-II.6.1.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.22',
      palace: 'Phúc Đức',
      term: 'Hóa Lộc',
      conditionVi: `Hóa Lộc cư trực tiếp tại Phúc Đức ${pd.branchVi}${locHost && locHost.name !== 'Hóa Lộc' ? ` (gắn với ${locHost.name})` : ''}`,
      placementVi: kit.describePalacePlacement(pd, [focusName]),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Hóa Lộc cư trực tiếp tại Phúc Đức; không tính sao mượn hoặc chiếu từ cung đối',
      ),
      practicalCueVi: 'Dùng sự thuận lợi về tâm thế để xây kế hoạch dài hạn thay vì chủ quan.',
      meaningVi:
        'Bố cục sao mở ra một tín hiệu thuận về sự yên tâm trong sinh kế và nền tảng đời sống tinh thần, giảm cảm giác lo âu thường trực về thiếu hụt. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pdPf, [focusName]),
    });
  }

  if (hasPalaceResident(pd, 'Lộc Tồn')) {
    rules.push({
      ruleId: `TB-6.1.21-lt-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.21',
      sourceId: 'TB-II.6.1.21',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.21',
      palace: 'Phúc Đức',
      term: 'Lộc Tồn',
      conditionVi: `Lộc Tồn cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
      placementVi: kit.describePalacePlacement(pd, ['Lộc Tồn']),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Lộc Tồn cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Hóa Kỵ'),
      practicalCueVi: 'Giữ nhịp sống chừng mực, chủ động kết nối với người thân dù mỗi người sống ở một nơi khác nhau.',
      meaningVi:
        'Bố cục sao mở ra nền tinh thần khá yên ổn và có sự tự chủ nhất định, nhưng trong họ thường thưa người hoặc sống phân tán. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pdPf, ['Lộc Tồn']),
    });
  }

  if (hasPalaceResident(pd, 'Hóa Quyền')) {
    const qHost = [...pd.majorStars, ...pd.minorStars].find(
      (s) => s.name === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Quyền',
    );
    const focusName = qHost?.name ?? 'Hóa Quyền';
    rules.push({
      ruleId: `TB-6.1.23-hq-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.23',
      sourceId: 'TB-II.6.1.23',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.23',
      palace: 'Phúc Đức',
      term: 'Hóa Quyền',
      conditionVi: `Hóa Quyền cư trực tiếp tại Phúc Đức ${pd.branchVi}${qHost && qHost.name !== 'Hóa Quyền' ? ` (gắn với ${qHost.name})` : ''}`,
      placementVi: kit.describePalacePlacement(pd, [focusName]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Hóa Quyền cư trực tiếp tại Phúc Đức; không tính sao chiếu từ cung đối'),
      practicalCueVi: 'Dùng uy tín cá nhân để giữ sự hài hòa chung trong gia đình thay vì áp đặt quan điểm.',
      meaningVi:
        'Bố cục sao mở ra tín hiệu thuận về vị thế tinh thần, dễ được người xung quanh nể trọng và nền nếp gia tộc có uy tín nhất định. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pdPf, [focusName]),
    });
  }

  if (hasPalaceResident(pd, 'Hóa Khoa')) {
    const kHost = [...pd.majorStars, ...pd.minorStars].find(
      (s) => s.name === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Khoa',
    );
    const focusName = kHost?.name ?? 'Hóa Khoa';
    rules.push({
      ruleId: `TB-6.1.24-hk-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.24',
      sourceId: 'TB-II.6.1.24',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.24',
      palace: 'Phúc Đức',
      term: 'Hóa Khoa',
      conditionVi: `Hóa Khoa cư trực tiếp tại Phúc Đức ${pd.branchVi}${kHost && kHost.name !== 'Hóa Khoa' ? ` (gắn với ${kHost.name})` : ''}`,
      placementVi: kit.describePalacePlacement(pd, [focusName]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Hóa Khoa cư trực tiếp tại Phúc Đức; không tính sao chiếu từ cung đối'),
      practicalCueVi: 'Duy trì thói quen học hỏi, đọc sách và giữ tư duy sáng suốt làm điểm tựa tinh thần.',
      meaningVi:
        'Bố cục sao mở ra nền tinh thần sáng suốt, ưa học hỏi và gia tộc có nét coi trọng học vấn, chữ tín. Đây là diễn ý tham khảo theo một hóa tinh, không dự báo tuổi thọ.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pdPf, [focusName]),
    });
  }

  if (['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(pd.branchVi) && hasPalaceResident(pd, 'Thiên Mã')) {
    rules.push({
      ruleId: `TB-6.1.29-ma-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.29',
      sourceId: 'TB-II.6.1.29',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.29',
      palace: 'Phúc Đức',
      term: 'Thiên Mã',
      conditionVi: `Thiên Mã cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
      placementVi: kit.describePalacePlacement(pd, ['Thiên Mã']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Phúc Đức (Tứ Sinh Dần/Thân/Tỵ/Hợi); đổi chủ đề nếu ở Tài Bạch (12.24) hay Điền Trạch (7.26)',
      ),
      practicalCueVi: 'Cởi mở với cơ hội học tập, lập nghiệp xa quê và chủ động giữ liên lạc đều đặn với gia đình.',
      meaningVi:
        'Nguồn liên hệ Thiên Mã tại Phúc Đức với khuynh hướng lập nghiệp xa quê, họ hàng tuy sống phân tán nhưng có người năng động, tiến đạt. Đây là diễn ý tham khảo theo một phụ tinh.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pdPf, ['Thiên Mã']),
    });
  }

  const qqStar = hasPalaceResident(pd, 'Ân Quang') ? 'Ân Quang' : hasPalaceResident(pd, 'Thiên Quý') ? 'Thiên Quý' : null;
  if (qqStar) {
    rules.push({
      ruleId: `TB-6.1.34-qq-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.34',
      sourceId: 'TB-II.6.1.34',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.34',
      palace: 'Phúc Đức',
      term: qqStar,
      conditionVi: `${qqStar} cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
      placementVi: kit.describePalacePlacement(pd, [qqStar]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Kình/Kỵ'),
      practicalCueVi: 'Trân trọng và đáp lại thiện chí từ gia đình, người thân cũng như những người sẵn lòng giúp đỡ.',
      meaningVi:
        'Bố cục sao mở ra tín hiệu thuận về sự nâng đỡ, không khí gia đình ôn hòa và nền tảng tinh thần tương đối yên ổn. Một phụ tinh đơn lẻ không quyết định toàn bộ lá số.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pdPf, [qqStar]),
    });
  }

  const qpStar = hasPalaceResident(pd, 'Thiên Quan') ? 'Thiên Quan' : hasPalaceResident(pd, 'Thiên Phúc') ? 'Thiên Phúc' : null;
  if (qpStar) {
    rules.push({
      ruleId: `TB-6.1.35-qp-${kit.slugifyId(pd.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.6.1.35',
      sourceId: 'TB-II.6.1.35',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.35',
      palace: 'Phúc Đức',
      term: qpStar,
      conditionVi: `${qpStar} cư trực tiếp tại Phúc Đức ${pd.branchVi}`,
      placementVi: kit.describePalacePlacement(pd, [qpStar]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Thiên Quan hoặc Thiên Phúc cư trực tiếp tại Phúc Đức và sạch Tuần/Triệt/Kình/Kỵ'),
      practicalCueVi: 'Giữ lối sống thiện chí, chừng mực và nuôi dưỡng các thói quen giúp tâm thế an bình.',
      meaningVi:
        'Bố cục sao mở ra nền tinh thần lành mạnh, đề cao sự tử tế và trong họ hàng có người nhân hậu, biết giữ nề nếp. Đây là diễn ý tham khảo theo một phụ tinh.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pdPf, [qpStar]),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

// ===========================================================================
// 3. TÀI BẠCH (11 rules) & ĐIỀN TRẠCH (8 rules) — II.7.31 strictly blocked!
// ===========================================================================

interface WealthSoloSpec {
  readonly palace: 'Điền Trạch' | 'Tài Bạch';
  readonly star: string;
  readonly section: string;
  readonly brRef: string;
  readonly branches: readonly string[];
  readonly brightnesses: readonly string[];
  readonly extraBlockers?: readonly string[];
  readonly direction: (branchVi: string) => IndependentDirection;
  readonly reading: (branchVi: string) => string;
  readonly flip: string;
}

const WEALTH_SOLO_SPECS: readonly WealthSoloSpec[] = [
  // Điền Trạch (6 solo)
  {
    palace: 'Điền Trạch',
    star: 'Tử Vi',
    section: '7.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    direction: (b) => (b === 'Ngọ' ? 'steady' : 'undetermined'),
    reading: (b) =>
      b === 'Ngọ'
        ? 'Thế sao khắc họa nền tảng chỗ ở tương đối vững vàng, tại Ngọ (Miếu) thiên về cơ hội mở rộng và vun đắp nhà đất lâu dài. Đây là diễn ý tham khảo, không bảo đảm sở hữu bất động sản.'
        : 'Thế sao khắc họa Tử Vi đơn thủ tại Tý (Bình) ở mức bình thường, thiên về giữ ổn định chỗ ở vừa phải. Đây là diễn ý tham khảo, không bảo đảm sở hữu bất động sản.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) nhấn khả năng mở rộng cơ nghiệp nhà đất tốt hơn tại Tý (Bình); khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Đồng',
    section: '7.3',
    brRef: '3.3',
    branches: ['Mão', 'Dậu', 'Tỵ', 'Hợi', 'Thìn', 'Tuất'],
    brightnesses: ['Đắc', 'Hãm'],
    direction: (b) => (b === 'Mão' ? 'steady' : ['Thìn', 'Tuất'].includes(b) ? 'friction' : 'undetermined'),
    reading: (b) =>
      b === 'Mão'
        ? 'Điểm nhấn của thế sao là sắc thái tự tay gây dựng chỗ ở thuận lợi theo tiến trình trước khó sau dễ tại Mão (Đắc). Đây là diễn ý tham khảo, không bảo đảm sở hữu nhà đất.'
        : b === 'Dậu'
          ? 'Cấu trúc sao cho thấy nhịp tạo dựng chỗ ở tại Dậu (Hãm) ban đầu dễ thất thường nhưng về sau dần ổn định hơn. Đây là diễn ý tham khảo.'
          : ['Tỵ', 'Hợi'].includes(b)
            ? `Cấu trúc sao cho thấy tại ${b} (Đắc) dễ có nhiều lần thay đổi chỗ ở hoặc giao dịch mua bán nhà đất. Đây là diễn ý tham khảo.`
            : `Bố cục này lưu ý tại ${b} (Hãm) dễ gặp tranh chấp giấy tờ hoặc khó giữ nền sẵn, cần đặc biệt minh bạch pháp lý trước khi giao dịch. Không bảo đảm sở hữu nhà đất.`,
    flip: 'phân 4 nhánh theo chi đơn thủ: Mão (Đắc), Dậu (Hãm), Tỵ/Hợi (Đắc), Thìn/Tuất (Hãm); khác hẳn khi đồng cung Thiên Lương, Thái Âm hoặc Cự Môn',
  },
  {
    palace: 'Điền Trạch',
    star: 'Vũ Khúc',
    section: '7.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Miếu'],
    direction: () => 'steady',
    reading: (b) =>
      `Cấu trúc sao cho thấy Vũ Khúc đơn thủ tại ${b} (Miếu) là thế thuận cho việc kế thừa hoặc tích lũy tài sản nhà đất theo hướng bền vững, càng về sau càng có cơ sở củng cố. Đây là diễn ý tham khảo, không bảo đảm sở hữu.`,
    flip: 'chỉ áp dụng khi Vũ Khúc đơn thủ tại Thìn/Tuất (Miếu); khác với các cặp Vũ–Phủ, Vũ–Tướng, Vũ–Tham, Vũ–Phá, Vũ–Sát',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thái Dương',
    section: '7.5',
    brRef: '3.5',
    branches: ['Thìn', 'Tỵ', 'Ngọ', 'Tuất', 'Hợi', 'Tý'],
    brightnesses: ['Miếu', 'Vượng', 'Hãm'],
    direction: () => 'undetermined',
    reading: (b) =>
      ['Thìn', 'Tỵ', 'Ngọ'].includes(b)
        ? `Thế sao khắc họa Thái Dương đơn thủ ở ${b} thường thuận ở giai đoạn đầu hoặc nền gia đình nhưng cần kế hoạch bảo toàn để không hao dần về sau. Không dự báo tài sản.`
        : `Thế sao khắc họa Thái Dương đơn thủ ở ${b} (Hãm) có nền nhà đất ban đầu thường mỏng và thiên về tự gây dựng từng bước về sau. Không dự báo tài sản.`,
    flip: 'phân cực theo chi đơn thủ: Thìn/Tỵ/Ngọ (Miếu/Vượng) khác với Tuất/Hợi/Tý (Hãm), và khác với cặp Cự–Nhật, Nhật–Lương, Nhật–Nguyệt',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thái Âm',
    section: '7.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Mão', 'Thìn', 'Tỵ'],
    brightnesses: ['Miếu', 'Hãm'],
    direction: (b) => (['Dậu', 'Tuất', 'Hợi'].includes(b) ? 'steady' : 'undetermined'),
    reading: (b) =>
      ['Dậu', 'Tuất', 'Hợi'].includes(b)
        ? `Thế sao xem Thái Âm đơn thủ Miếu địa tại ${b} là tín hiệu thuận cho khả năng tự gây dựng và tích lũy chỗ ở lâu dài. Không bảo đảm sở hữu nhà đất.`
        : `Cấu trúc sao cho thấy Thái Âm đơn thủ Hãm địa tại ${b} khiến quá trình an cư giai đoạn đầu thường chậm hơn và đòi hỏi kỷ luật tiết kiệm bền bỉ. Không bảo đảm sở hữu nhà đất.`,
    flip: 'phân cực mạnh theo độ sáng: Dậu/Tuất/Hợi (Miếu) khác với Mão/Thìn/Tỵ (Hãm), và tách riêng các cặp Đồng–Nguyệt, Cơ–Nguyệt, Nhật–Nguyệt',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Lương',
    section: '7.11',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Tỵ', 'Hợi'].includes(b) ? 'undetermined' : 'steady'),
    reading: (b) =>
      ['Tý', 'Ngọ'].includes(b)
        ? `Thế sao cho thấy Thiên Lương đơn thủ tại ${b} có nền sẵn tương đối vững và thuận mở rộng tích lũy chỗ ở. Đây là diễn ý tham khảo.`
        : ['Sửu', 'Mùi'].includes(b)
          ? `Thế sao cho thấy Thiên Lương đơn thủ tại ${b} thiên về an cư vừa đủ, bình ổn và ít phải lo lắng. Đây là diễn ý tham khảo.`
          : `Thế sao cho thấy Thiên Lương đơn thủ tại ${b} (Hãm) dễ có nhiều lần thay đổi chỗ ở hoặc mua bán chuyển đổi. Đây là diễn ý tham khảo.`,
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu/Vượng), Sửu/Mùi (Đắc), Tỵ/Hợi (Hãm); khác với Nhật–Lương, Đồng–Lương, Cơ–Lương',
  },
  // Tài Bạch (5 solo)
  {
    palace: 'Tài Bạch',
    star: 'Tử Vi',
    section: '12.1',
    brRef: '3.1',
    branches: ['Ngọ', 'Tý'],
    brightnesses: ['Miếu', 'Bình'],
    direction: (b) => (b === 'Ngọ' ? 'steady' : 'undetermined'),
    reading: (b) =>
      b === 'Ngọ'
        ? 'Thế sao khắc họa Tử Vi đơn thủ tại Ngọ (Miếu) có nền tảng tài chính tích lũy và giữ của khá dồi dào. Đây là diễn ý tham khảo, không bảo đảm thu nhập.'
        : 'Thế sao khắc họa Tử Vi đơn thủ tại Tý (Bình) nghiêng về mức tài chính ổn định vừa phải, tích lũy đều. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
    flip: 'Tử Vi đơn thủ tại Ngọ (Miếu) trội hơn tại Tý (Bình); khác hẳn khi đồng cung Phủ/Tướng/Sát/Phá/Tham',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thiên Phủ',
    section: '12.7',
    brRef: '3.7',
    branches: ['Tỵ', 'Hợi', 'Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    direction: () => 'steady',
    reading: (b) =>
      ['Tỵ', 'Hợi'].includes(b)
        ? `Thế sao xem Thiên Phủ đơn thủ tại ${b} (Đắc) là điểm thuận nổi bật về tích lũy và giữ của chặt chẽ, bền vững. Đây là diễn ý tham khảo, không bảo đảm tài sản.`
        : `Thế sao xem Thiên Phủ đơn thủ tại ${b} ở mức ổn định trong quản trị và giữ của, nhịp bình hòa hơn nhóm Đắc địa. Đây là diễn ý tham khảo, không bảo đảm tài sản.`,
    flip: 'Thiên Phủ đơn thủ Tỵ/Hợi (Đắc) trội hơn Sửu/Mùi/Mão/Dậu; khác hẳn các cặp Tử–Phủ, Liêm–Phủ, Vũ–Phủ; bị chặn nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thái Âm',
    section: '12.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Mão', 'Thìn', 'Tỵ'],
    brightnesses: ['Miếu', 'Hãm'],
    direction: (b) => (['Dậu', 'Tuất', 'Hợi'].includes(b) ? 'steady' : 'undetermined'),
    reading: (b) =>
      ['Dậu', 'Tuất', 'Hợi'].includes(b)
        ? `Thế sao xem Thái Âm đơn thủ Miếu địa tại ${b} là thế thuận cho khả năng kiếm tiền và tích lũy lâu dài. Không bảo đảm kết quả tài chính.`
        : `Bố cục này lưu ý Thái Âm đơn thủ Hãm địa tại ${b} khiến việc tạo thu nhập giai đoạn đầu thường vất vả hơn và cần tích lũy kiên trì cho giai đoạn sau. Không bảo đảm kết quả tài chính.`,
    flip: 'phân cực rõ giữa Dậu/Tuất/Hợi (Miếu) và Mão/Thìn/Tỵ (Hãm); khác hẳn Đồng–Nguyệt, Cơ–Nguyệt, Nhật–Nguyệt',
  },
  {
    palace: 'Tài Bạch',
    star: 'Thiên Lương',
    section: '12.12',
    brRef: '3.12',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'],
    brightnesses: ['Miếu', 'Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Tỵ', 'Hợi'].includes(b) ? 'friction' : 'steady'),
    reading: (b) =>
      ['Tý', 'Ngọ'].includes(b)
        ? `Thế sao cho thấy Thiên Lương đơn thủ tại ${b} có nền sinh kế vững và tương đối an tâm. Đây là diễn ý tham khảo.`
        : ['Sửu', 'Mùi'].includes(b)
          ? `Thế sao cho thấy Thiên Lương đơn thủ tại ${b} ở mức trung bình ổn định về tài chính. Đây là diễn ý tham khảo.`
          : `Bố cục này lưu ý Thiên Lương đơn thủ tại ${b} (Hãm) dễ phải đi xa kiếm tiền và khó giữ của nếu chi tiêu thoáng, cần siết kỷ luật ngân sách. Đây là diễn ý tham khảo.`,
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu/Vượng), Sửu/Mùi (Đắc), Tỵ/Hợi (Hãm); khác với Nhật–Lương, Đồng–Lương, Cơ–Lương',
  },
  {
    palace: 'Tài Bạch',
    star: 'Phá Quân',
    section: '12.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    direction: (b) => (['Dần', 'Thân'].includes(b) ? 'friction' : 'undetermined'),
    reading: (b) =>
      ['Tý', 'Ngọ'].includes(b)
        ? `Thế sao khắc họa Phá Quân đơn thủ tại ${b} (Miếu) có phong cách tài chính quyết liệt, dám chi lớn để tạo nguồn thu lớn và khả năng thu hồi mạnh. Đây là diễn ý tham khảo.`
        : ['Thìn', 'Tuất'].includes(b)
          ? `Thế sao khắc họa Phá Quân đơn thủ tại ${b} (Đắc) có dòng tiền lên xuống thất thường nhưng vẫn có khả năng xoay vòng và hồi phục. Đây là diễn ý tham khảo.`
          : `Bố cục này lưu ý Phá Quân đơn thủ tại ${b} (Hãm) khiến thu chi dễ mất cân đối, gợi hướng phát triển tay nghề thủ công hoặc mỹ thuật. Đây là diễn ý tham khảo.`,
    flip: 'phân 3 nhánh đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc), Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hoặc Vũ Khúc',
  },
  // Wave 2B Điền Trạch solo completions (7.2, 7.6, 7.7, 7.8 Tham Lang, 7.9, 7.14) — ZERO 7.31!
  {
    palace: 'Điền Trạch',
    star: 'Liêm Trinh',
    section: '7.2',
    brRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    direction: () => 'undetermined',
    reading: (b) => `Bố cục sao mở ra Liêm Trinh đơn thủ tại ${b} (Vượng) thường khó dựa vào nền nhà đất sẵn có mà phải tự lao tâm gây dựng từng bước. Đây là diễn ý tham khảo, không bảo đảm sở hữu.`,
    flip: 'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); khác với Liêm–Phủ Thìn/Tuất, Liêm–Phá Mão/Dậu, Liêm–Tướng Tý/Ngọ và Liêm–Sát Sửu/Mùi',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Cơ',
    section: '7.6',
    brRef: '3.6',
    branches: ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Tỵ', 'Ngọ', 'Mùi'].includes(b) ? 'steady' : 'undetermined'),
    reading: (b) => ['Tỵ', 'Ngọ', 'Mùi'].includes(b)
      ? `Thế sao cho thấy Thiên Cơ đơn thủ tại ${b} thuận cho việc tự tay tính toán và từng bước gây dựng chỗ ở ổn định. Đây là diễn ý tham khảo.`
      : `Thế sao cho thấy Thiên Cơ đơn thủ tại ${b} ở mức bình ổn vừa phải, thiên về tích lũy từ từ và có thể đổi nơi ở vài lần. Đây là diễn ý tham khảo.`,
    flip: 'phân tách Tỵ/Ngọ/Mùi với Hợi/Tý/Sửu; khác hẳn cặp Cơ–Lương Thìn/Tuất, Cơ–Cự Mão/Dậu và Cơ–Nguyệt Dần/Thân',
  },
  {
    palace: 'Điền Trạch',
    star: 'Thiên Phủ',
    section: '7.7',
    brRef: '3.7',
    branches: ['Sửu', 'Mùi', 'Mão', 'Dậu'],
    brightnesses: ['Đắc', 'Bình'],
    extraBlockers: ['Địa Không', 'Địa Kiếp', 'Thiên Không'],
    direction: () => 'steady',
    reading: (b) => `Bố cục sao mở ra Thiên Phủ đơn thủ tại ${b} mang sắc thái bình ổn trong việc giữ gìn và quản lý chỗ ở, hạn chế xáo trộn lớn. Đây là diễn ý tham khảo, không bảo đảm tài sản.`,
    flip: 'chỉ áp dụng cho Thiên Phủ đơn thủ tại Sửu/Mùi/Mão/Dậu (tách riêng với các cặp Tử–Phủ, Liêm–Phủ, Vũ–Phủ); đổi chiều nếu gặp Địa Không, Địa Kiếp hoặc Thiên Không',
  },
  {
    palace: 'Điền Trạch',
    star: 'Tham Lang',
    section: '7.8',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Dần', 'Thân', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Thìn', 'Tuất'].includes(b) ? 'steady' : 'undetermined'),
    reading: (b) => ['Thìn', 'Tuất'].includes(b)
      ? `Thế sao khắc họa Tham Lang đơn thủ tại ${b} (Vượng) tuy thường rời nền cũ nhưng về sau có dư địa tự gây dựng và mở rộng chỗ ở khá thuận. Đây là diễn ý tham khảo.`
      : `Thế sao khắc họa Tham Lang đơn thủ tại ${b} khó trông vào thừa kế sẵn, cần kiên trì tự tích lũy từng bước cho chỗ ở lâu dài. Đây là diễn ý tham khảo.`,
    flip: 'phân biệt Tham Lang đơn thủ Thìn/Tuất (Vượng) với Dần/Thân/Tý/Ngọ; khác hẳn cặp Vũ–Tham Sửu/Mùi và tách riêng nhánh đối chiếu riêng Thái Âm',
  },
  {
    palace: 'Điền Trạch',
    star: 'Cự Môn',
    section: '7.9',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ', 'Tỵ', 'Thìn', 'Tuất'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Hợi', 'Tý', 'Ngọ'].includes(b) ? 'steady' : 'friction'),
    reading: (b) => ['Hợi', 'Tý', 'Ngọ'].includes(b)
      ? `Bố cục sao mở ra Cự Môn đơn thủ sáng tại ${b} thuận cho việc tự lập gây dựng chỗ ở, về sau ổn định dần; vẫn nên minh bạch giấy tờ giao dịch. Đây là diễn ý tham khảo.`
      : `Bố cục này lưu ý Cự Môn đơn thủ Hãm tại ${b} dễ phát sinh vướng mắc giấy tờ hoặc tranh luận chuyện nhà đất, cần đặc biệt cẩn trọng hợp đồng pháp lý. Đây là diễn ý tham khảo.`,
    flip: 'phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (Vượng/Đắc) với Hãm Tỵ/Thìn/Tuất; khác hẳn khi đồng cung Thái Dương, Thiên Cơ hay Thiên Đồng',
  },
  {
    palace: 'Điền Trạch',
    star: 'Phá Quân',
    section: '7.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnesses: ['Miếu', 'Đắc', 'Hãm'],
    direction: (b) => (['Dần', 'Thân'].includes(b) ? 'friction' : 'undetermined'),
    reading: (b) => ['Tý', 'Ngọ'].includes(b)
      ? `Thế sao cho thấy Phá Quân đơn thủ tại ${b} (Miếu) có khả năng mua tậu nhanh nhưng cần giữ kỷ luật quản lý để bảo toàn bền vững về sau. Đây là diễn ý tham khảo.`
      : ['Thìn', 'Tuất'].includes(b)
        ? `Thế sao cho thấy Phá Quân đơn thủ tại ${b} (Đắc) thường có nhịp thay đổi chỗ ở trước khi tự dựng nền ổn định hơn về sau. Đây là diễn ý tham khảo.`
        : `Bố cục này lưu ý Phá Quân đơn thủ tại ${b} (Hãm) khiến nền nhà đất ban đầu mỏng và dễ phải dời đổi nhiều lần nếu chưa có kế hoạch dài hạn. Đây là diễn ý tham khảo.`,
    flip: 'phân 3 cực đơn thủ: Tý/Ngọ (Miếu), Thìn/Tuất (Đắc), Dần/Thân (Hãm); khác hẳn khi đồng cung Tử Vi, Liêm Trinh hay Vũ Khúc',
  },
  // Wave 2B Tài Bạch solo completions (12.9, 12.10)
  {
    palace: 'Tài Bạch',
    star: 'Tham Lang',
    section: '12.9',
    brRef: '3.9',
    branches: ['Thìn', 'Tuất', 'Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Hãm'],
    direction: (b) => (['Thìn', 'Tuất'].includes(b) ? 'steady' : 'friction'),
    reading: (b) => ['Thìn', 'Tuất'].includes(b)
      ? `Cấu trúc sao cho thấy Tham Lang đơn thủ tại ${b} (Vượng) nhạy bén với cơ hội tạo dòng tiền nhanh và càng về sau nền tảng tài chính càng vững hơn. Đây là diễn ý tham khảo, không bảo đảm thu nhập.`
      : `Bố cục này lưu ý Tham Lang đơn thủ tại ${b} (Hãm) dễ chi tiêu phóng tay hoặc biến động nguồn thu nếu thiếu ngân sách cố định. Đây là diễn ý tham khảo.`,
    flip: 'phân cực Tham Lang đơn thủ Thìn/Tuất (Vượng) với Tý/Ngọ (Hãm); tách riêng cặp Liêm–Tham và cặp Vũ–Tham',
  },
  {
    palace: 'Tài Bạch',
    star: 'Cự Môn',
    section: '12.10',
    brRef: '3.10',
    branches: ['Hợi', 'Tý', 'Ngọ', 'Tỵ', 'Thìn', 'Tuất'],
    brightnesses: ['Vượng', 'Đắc', 'Hãm'],
    direction: (b) => (['Hợi', 'Tý', 'Ngọ'].includes(b) ? 'steady' : 'friction'),
    reading: (b) => ['Hợi', 'Tý', 'Ngọ'].includes(b)
      ? `Bố cục sao mở ra Cự Môn đơn thủ sáng tại ${b} có khả năng tự lập tạo nguồn thu nhanh nhờ lập luận và năng lực cạnh tranh. Đây là diễn ý tham khảo.`
      : `Bố cục này lưu ý Cự Môn đơn thủ Hãm tại ${b} khiến dòng tiền dễ gặp trắc trở hoặc tranh cãi quyền lợi, cần rạch ròi chứng từ và thỏa thuận tài chính. Đây là diễn ý tham khảo.`,
    flip: 'phân cực Cự Môn đơn thủ sáng Hợi/Tý/Ngọ (Vượng/Đắc) với Hãm Tỵ/Thìn/Tuất; khác hẳn khi đồng cung Thái Dương, Thiên Cơ hay Thiên Đồng',
  },
];

export function extractExpandedTaiBachRules(
  taiBach: TopicPalaceInput,
  tbPf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const majors = taiBach.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const clear = isPalaceClear(taiBach);

  if (clear && !taiBach.voChinhDieu) {
    // Solo major-star rules (12.1, 12.7, 12.8, 12.12, 12.14)
    if (majors.length === 1) {
      const res = majors[0]!;
      const brVi = kit.formatBrightnessVi(res.brightness);
      if (brVi) {
        const solo = WEALTH_SOLO_SPECS.find(
          (r) =>
            r.palace === 'Tài Bạch' &&
            r.star === res.name &&
            r.branches.includes(taiBach.branchVi) &&
            r.brightnesses.includes(brVi) &&
            !(r.extraBlockers?.some((b) => hasPalaceResident(taiBach, b))),
        );
        if (solo) {
          extraAllowedSourceIds.push(`TB-II.${solo.brRef}`);
          rules.push({
            ruleId: `TB-II.${solo.section}-${kit.slugifyId(solo.star)}-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
            system: 'tuvi-nam-phai',
            section: `II.${solo.section}`,
            sourceId: `TB-II.${solo.section}`,
            sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${solo.section}; đối chiếu độ ${brVi} tại mục ${solo.brRef}`,
            palace: 'Tài Bạch',
            term: solo.star,
            conditionVi: `${solo.star} đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ ${brVi}`,
            placementVi: kit.describePalacePlacement(taiBach, [solo.star]),
            flipConditionVi: kit.buildFlipCondition(solo.flip),
            meaningVi: solo.reading(taiBach.branchVi),
            direction: solo.direction(taiBach.branchVi),
            status: 'matched',
            factIds: factIdsFor(tbPf, [solo.star]),
          });
        }
      }
    }

    // II.12.2 Liêm Trinh: solo Dần/Thân (Vượng) OR Liêm–Phủ Thìn/Tuất
    if (
      (majors.length === 1 &&
        majors[0]?.name === 'Liêm Trinh' &&
        ['Dần', 'Thân'].includes(taiBach.branchVi) &&
        kit.formatBrightnessVi(majors[0].brightness) === 'Vượng') ||
      (majors.length === 2 &&
        majorNames.has('Liêm Trinh') &&
        majorNames.has('Thiên Phủ') &&
        ['Thìn', 'Tuất'].includes(taiBach.branchVi))
    ) {
      const isPair = majors.length === 2;
      const stars = isPair ? ['Liêm Trinh', 'Thiên Phủ'] : ['Liêm Trinh'];
      if (!isPair) extraAllowedSourceIds.push('TB-II.3.2');
      rules.push({
        ruleId: `TB-II.12.2-${isPair ? 'liem-phu' : 'liem-trinh'}-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.2',
        sourceId: 'TB-II.12.2',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.2${isPair ? ': Liêm Trinh và Thiên Phủ đồng cung Tài Bạch' : '; đối chiếu độ Vượng tại mục 3.2'}`,
        palace: 'Tài Bạch',
        term: stars.join(' – '),
        conditionVi: isPair
          ? `Liêm Trinh và Thiên Phủ đồng cung tại Tài Bạch ${taiBach.branchVi}`
          : `Liêm Trinh đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Vượng`,
        placementVi: kit.describePalacePlacement(taiBach, stars),
        flipConditionVi: kit.buildFlipCondition(
          'tách 2 nhánh rõ: độc thủ Dần/Thân (Vượng) và Liêm–Phủ Thìn/Tuất; khác hẳn Liêm–Sát, Liêm–Tướng, Liêm–Phá và Liêm–Tham',
        ),
        meaningVi: isPair
          ? `Thế sao khắc họa cặp Liêm Trinh – Thiên Phủ tại ${taiBach.branchVi} nhấn vào năng lực quản lý tài chính và giữ của bài bản, bền vững. Đây là diễn ý tham khảo.`
          : `Thế sao khắc họa Liêm Trinh độc thủ ở ${taiBach.branchVi} tạo nguồn thu trong môi trường cạnh tranh cao, tiến chậm nhưng vững. Đây là diễn ý tham khảo.`,
        direction: isPair ? 'steady' : 'undetermined',
        status: 'matched',
        factIds: factIdsFor(tbPf, stars),
      });
    }

    // II.12.3 Thiên Đồng: solo Mão/Dậu/Tỵ/Hợi/Thìn/Tuất OR Đồng–Âm Tý OR Đồng–Lương Dần/Thân
    const dongSolo =
      majors.length === 1 &&
      majors[0]?.name === 'Thiên Đồng' &&
      ['Mão', 'Dậu', 'Tỵ', 'Hợi', 'Thìn', 'Tuất'].includes(taiBach.branchVi);
    const dongAmTy =
      majors.length === 2 &&
      majorNames.has('Thiên Đồng') &&
      majorNames.has('Thái Âm') &&
      taiBach.branchVi === 'Tý';
    const dongLuong =
      majors.length === 2 &&
      majorNames.has('Thiên Đồng') &&
      majorNames.has('Thiên Lương') &&
      ['Dần', 'Thân'].includes(taiBach.branchVi);
    if (dongSolo || dongAmTy || dongLuong) {
      const stars = dongAmTy ? ['Thiên Đồng', 'Thái Âm'] : dongLuong ? ['Thiên Đồng', 'Thiên Lương'] : ['Thiên Đồng'];
      const dir: IndependentDirection =
        dongLuong || dongAmTy || taiBach.branchVi === 'Mão'
          ? 'steady'
          : ['Dậu', 'Thìn', 'Tuất'].includes(taiBach.branchVi)
            ? 'friction'
            : 'undetermined';
      const meaning = dongLuong
        ? `Bố cục sao mở ra cặp Thiên Đồng – Thiên Lương tại ${taiBach.branchVi} có nền tự gây dựng và hướng kinh doanh phát triển dần bền vững. Đây là diễn ý tham khảo.`
        : dongAmTy || taiBach.branchVi === 'Mão'
          ? `Bố cục sao mở ra Thiên Đồng tại ${taiBach.branchVi} có cơ sở tự lập tay trắng và tích lũy tài chính bền dần theo thời gian. Đây là diễn ý tham khảo.`
          : taiBach.branchVi === 'Dậu'
            ? 'Bố cục này lưu ý Thiên Đồng đơn thủ tại Dậu (Hãm) khiến dòng tiền dễ tụ tán thất thường nếu thiếu kế hoạch tích lũy. Đây là diễn ý tham khảo.'
            : ['Tỵ', 'Hợi'].includes(taiBach.branchVi)
              ? `Cấu trúc sao cho thấy Thiên Đồng tại ${taiBach.branchVi} gắn với việc di chuyển tạo thu nhập nhưng dễ chi thoáng, cần kỷ luật giữ quỹ dự phòng. Đây là diễn ý tham khảo.`
              : `Bố cục này lưu ý Thiên Đồng tại ${taiBach.branchVi} (Hãm) dễ chịu áp lực căng thẳng tài chính nếu thiếu kế hoạch dự phòng dài hạn. Đây là diễn ý tham khảo.`;
      extraAllowedSourceIds.push('TB-II.3.3');
      rules.push({
        ruleId: `TB-II.12.3-${kit.slugifyId(stars.join('-'))}-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.3',
        sourceId: 'TB-II.12.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.3; đối chiếu độ sáng tại mục 3.3',
        palace: 'Tài Bạch',
        term: stars.join(' – '),
        conditionVi: `${stars.join(' và ')} tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, stars),
        flipConditionVi: kit.buildFlipCondition(
          'tách rõ Mão / Đồng–Nguyệt Tý / Đồng–Lương Dần–Thân khác hẳn Dậu, Tỵ/Hợi, Thìn/Tuất, và tách khỏi Đồng–Cự Sửu/Mùi',
        ),
        meaningVi: meaning,
        direction: dir,
        status: 'matched',
        factIds: factIdsFor(tbPf, stars),
      });
    }

    // II.12.4 Vũ Khúc: solo Thìn/Tuất (Miếu) OR Vũ–Phá Tỵ/Hợi (Hãm)
    const vuSolo =
      majors.length === 1 &&
      majors[0]?.name === 'Vũ Khúc' &&
      ['Thìn', 'Tuất'].includes(taiBach.branchVi) &&
      kit.formatBrightnessVi(majors[0].brightness) === 'Miếu';
    const vuPha =
      majors.length === 2 &&
      majorNames.has('Vũ Khúc') &&
      majorNames.has('Phá Quân') &&
      ['Tỵ', 'Hợi'].includes(taiBach.branchVi);
    if (vuSolo || vuPha) {
      const stars = vuPha ? ['Vũ Khúc', 'Phá Quân'] : ['Vũ Khúc'];
      if (vuSolo) extraAllowedSourceIds.push('TB-II.3.4');
      rules.push({
        ruleId: `TB-II.12.4-${vuPha ? 'vu-pha' : 'vu-khuc'}-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.4',
        sourceId: 'TB-II.12.4',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.4${vuPha ? ': Vũ Khúc và Phá Quân đồng cung Tài Bạch' : '; đối chiếu độ Miếu tại mục 3.4'}`,
        palace: 'Tài Bạch',
        term: stars.join(' – '),
        conditionVi: vuPha
          ? `Vũ Khúc và Phá Quân đồng cung tại Tài Bạch ${taiBach.branchVi}`
          : `Vũ Khúc đơn thủ tại Tài Bạch ${taiBach.branchVi}, độ Miếu`,
        placementVi: kit.describePalacePlacement(taiBach, stars),
        flipConditionVi: kit.buildFlipCondition(
          'tách 2 nhánh ngoài Vũ–Phủ, Vũ–Tham, Vũ–Tướng, Vũ–Sát: đơn thủ Thìn/Tuất (Miếu) và Vũ–Phá Tỵ/Hợi (Hãm)',
        ),
        meaningVi: vuSolo
          ? `Cấu trúc sao cho thấy Vũ Khúc đơn thủ tại ${taiBach.branchVi} (Miếu) là thế rất thuận cho khả năng tạo lập và quản trị tài chính vững mạnh. Đây là diễn ý tham khảo.`
          : `Thế sao khắc họa cặp Vũ Khúc – Phá Quân tại ${taiBach.branchVi} có dòng tiền luân chuyển nhanh, giai đoạn đầu khó đọng tiền nhưng hợp hướng kỹ thuật hoặc thương mại để xây nền về sau. Đây là diễn ý tham khảo.`,
        direction: vuSolo ? 'steady' : 'undetermined',
        status: 'matched',
        factIds: factIdsFor(tbPf, stars),
      });
    }

    // II.12.6 Thiên Cơ: solo Tỵ/Ngọ/Mùi or Hợi/Tý/Sửu OR Cơ–Nguyệt Thân/Dần
    const coSolo =
      majors.length === 1 &&
      majors[0]?.name === 'Thiên Cơ' &&
      ['Tỵ', 'Ngọ', 'Mùi', 'Hợi', 'Tý', 'Sửu'].includes(taiBach.branchVi);
    const coNguyet =
      majors.length === 2 &&
      majorNames.has('Thiên Cơ') &&
      majorNames.has('Thái Âm') &&
      ['Thân', 'Dần'].includes(taiBach.branchVi);
    if (coSolo || coNguyet) {
      const stars = coNguyet ? ['Thiên Cơ', 'Thái Âm'] : ['Thiên Cơ'];
      const favorable =
        (coSolo && ['Tỵ', 'Ngọ', 'Mùi'].includes(taiBach.branchVi)) || (coNguyet && taiBach.branchVi === 'Thân');
      extraAllowedSourceIds.push('TB-II.3.6');
      rules.push({
        ruleId: `TB-II.12.6-${coNguyet ? 'co-nguyet' : 'thien-co'}-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.6',
        sourceId: 'TB-II.12.6',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.6; đối chiếu độ sáng tại mục 3.6',
        palace: 'Tài Bạch',
        term: stars.join(' – '),
        conditionVi: `${stars.join(' và ')} tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, stars),
        flipConditionVi: kit.buildFlipCondition(
          'tách rõ đơn thủ Tỵ/Ngọ/Mùi và Cơ–Nguyệt Thân khác với Hợi/Tý/Sửu và Cơ–Nguyệt Dần, cũng tách khỏi Cơ–Lương và Cơ–Cự',
        ),
        meaningVi: favorable
          ? 'Thế sao khắc họa thế Thiên Cơ này tại Tài Bạch có nền tảng tự gây dựng tài chính khá thuận nhờ tư duy linh hoạt và kế hoạch rõ ràng. Đây là diễn ý tham khảo.'
          : 'Bố cục này lưu ý tại vị trí này tiến độ tạo nguồn thu thường chậm và có nhịp lên xuống thất thường hơn, đòi hỏi kiên trì tích lũy chuyên môn. Đây là diễn ý tham khảo.',
        direction: favorable ? 'steady' : 'undetermined',
        status: 'matched',
        factIds: factIdsFor(tbPf, stars),
      });
    }
  }

  // II.12.5 Thái Dương Tài Bạch (incl. Nhật–Nguyệt Sửu/Mùi Tuần/Triệt/Kỵ exception)
  if (!taiBach.voChinhDieu && !hasPalaceResident(taiBach, 'Kình Dương')) {
    const td = majors.find((s) => s.name === 'Thái Dương');
    if (td) {
      const hasKy = hasPalaceResident(taiBach, 'Hóa Kỵ');
      const hasTT = Boolean(taiBach.tuanTrung || taiBach.trietLo);
      const isNhatNguyet = ['Sửu', 'Mùi'].includes(taiBach.branchVi) && majorNames.has('Thái Âm');
      if (isNhatNguyet) {
        const flipActive = hasKy || hasTT;
        extraAllowedSourceIds.push('TB-II.3.26');
        const stars = flipActive && hasKy ? ['Thái Dương', 'Thái Âm', 'Hóa Kỵ'] : ['Thái Dương', 'Thái Âm'];
        const ttMarks = [
          ...(taiBach.tuanTrung ? ['Tuần Trung'] : []),
          ...(taiBach.trietLo ? ['Triệt Lộ'] : []),
        ];
        const flipTriggers = [...(hasKy ? ['Hóa Kỵ'] : []), ...ttMarks];
        const flipTriggerLabel = flipTriggers.join(' và ');
        const flipMechanismVi = [
          ...(hasKy ? ['Hóa Kỵ đồng cung'] : []),
          ...(ttMarks.length > 0 ? [`${ttMarks.join(' và ')} án ngữ`] : []),
        ].join(' và ');
        rules.push({
          ruleId: `TB-II.12.5-nhat-nguyet-tai-bach-${kit.slugifyId(taiBach.branchVi)}${flipActive ? '-flip' : ''}`,
          system: 'tuvi-nam-phai',
          section: 'II.12.5',
          sourceId: 'TB-II.12.5',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu cơ chế chế hóa mục 3.26',
          palace: 'Tài Bạch',
          term: 'Thái Dương – Thái Âm',
          conditionVi: flipActive
            ? `Thái Dương và Thái Âm tại Tài Bạch ${taiBach.branchVi} có ${flipTriggerLabel}`
            : `Thái Dương và Thái Âm tại Tài Bạch ${taiBach.branchVi}`,
          placementVi: kit.describePalacePlacement(taiBach, stars),
          flipConditionVi:
            'Điều kiện làm đổi lời luận: cặp Nhật–Nguyệt tại Sửu/Mùi có cơ chế đảo chiều riêng khi gặp Hóa Kỵ đồng cung hoặc Tuần/Triệt án ngữ (không rơi vào tán tài nhánh đối chiếu riêng); khác với Thái Dương ở Dần–Ngọ (sáng, bị chặn khi gặp Tuần/Triệt/Kỵ) hoặc Thân–Tý (Hãm); bị chặn nếu có Kình Dương, sao mượn, thiếu giờ sinh hoặc đổi phái.',
          meaningVi: flipActive
            ? `Ngoại lệ đảo chiều tại Tài Bạch: cặp Thái Dương – Thái Âm tại ${taiBach.branchVi} gặp ${flipMechanismVi}, thế sao mở ra nhịp trước ít sau nhiều và có cơ chế chế hóa giúp dễ tích lũy hơn về sau. Đây là diễn ý tham khảo.`
            : `Thế sao khắc họa cặp Thái Dương – Thái Âm tại ${taiBach.branchVi} có nhịp tài chính trước ít sau nhiều, tích lũy bền dần theo chu kỳ dài hạn. Đây là diễn ý tham khảo.`,
          direction: 'steady',
          status: 'matched',
          factIds: factIdsFor(tbPf, stars, hasTT ? markFactIds(taiBach, kit.slugifyId) : []),
        });
      } else if (
        ['Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ'].includes(taiBach.branchVi) &&
        BRIGHT_RAW.has(td.brightness ?? '') &&
        !hasTT &&
        !hasKy
      ) {
        extraAllowedSourceIds.push('TB-II.3.5');
        rules.push({
          ruleId: `TB-II.12.5-thai-duong-sang-${kit.slugifyId(taiBach.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.12.5',
          sourceId: 'TB-II.12.5',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu độ sáng tại mục 3.5',
          palace: 'Tài Bạch',
          term: 'Thái Dương',
          conditionVi: `Thái Dương sáng tại Tài Bạch ${taiBach.branchVi}`,
          placementVi: kit.describePalacePlacement(taiBach, ['Thái Dương']),
          flipConditionVi: kit.buildFlipCondition(
            'Thái Dương sáng tại Dần–Ngọ khác với Hãm địa Thân–Tý và khác cặp Nhật–Nguyệt Sửu/Mùi',
          ),
          meaningVi:
            'Thế sao cho thấy Thái Dương sáng tại Dần–Ngọ ở Tài Bạch thuận cho khả năng tạo nguồn thu minh bạch và rõ ràng. Đây là diễn ý tham khảo, không bảo đảm thu nhập.',
          direction: 'steady',
          status: 'matched',
          factIds: factIdsFor(tbPf, ['Thái Dương']),
        });
      } else if (['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý'].includes(taiBach.branchVi) && !hasKy) {
        extraAllowedSourceIds.push('TB-II.3.5');
        rules.push({
          ruleId: `TB-II.12.5-thai-duong-ham-${kit.slugifyId(taiBach.branchVi)}${hasTT ? '-tt' : ''}`,
          system: 'tuvi-nam-phai',
          section: 'II.12.5',
          sourceId: 'TB-II.12.5',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.5; đối chiếu độ Hãm tại mục 3.5',
          palace: 'Tài Bạch',
          term: 'Thái Dương',
          conditionVi: `Thái Dương Hãm tại Tài Bạch ${taiBach.branchVi}`,
          placementVi: kit.describePalacePlacement(taiBach, ['Thái Dương']),
          flipConditionVi:
            'Điều kiện làm đổi lời luận: Thái Dương Hãm tại Thân–Tý khác hẳn Dần–Ngọ sáng và cặp Nhật–Nguyệt Sửu/Mùi; gặp Tuần/Triệt tạo cơ chế phản sáng, còn gặp Kình Dương hoặc Hóa Kỵ thì bị chặn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          meaningVi: hasTT
            ? 'Thái Dương ở vị trí Hãm tại Thân–Tý gặp Tuần/Triệt án ngữ (cơ chế phản sáng nhánh đối chiếu riêng): thế sao gợi mở rằng dù giai đoạn đầu phải tự xoay xở vất vả nhưng về sau có cơ sở ổn định dần. Đây là diễn ý tham khảo.'
            : 'Bố cục này lưu ý Thái Dương Hãm địa tại Thân–Tý thường phải vất vả xoay xở giai đoạn đầu trước khi dòng tiền ổn định hơn về sau. Đây là diễn ý tham khảo.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsFor(tbPf, ['Thái Dương'], hasTT ? markFactIds(taiBach, kit.slugifyId) : []),
        });
      }
    }
  }

  // II.12.39 Lộc Tồn (hoặc Hóa Lộc) – Thiên Mã đồng cung Tài Bạch
  if (
    clear &&
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(taiBach.branchVi) &&
    hasPalaceResident(taiBach, 'Thiên Mã') &&
    (hasPalaceResident(taiBach, 'Lộc Tồn') || hasPalaceResident(taiBach, 'Hóa Lộc')) &&
    !['Đại Hao', 'Tiểu Hao', 'Địa Không', 'Địa Kiếp'].some((b) => hasPalaceResident(taiBach, b))
  ) {
    const locName = hasPalaceResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    const locHost =
      locName === 'Hóa Lộc'
        ? [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')
        : undefined;
    const focusStars = [locHost?.name ?? locName, 'Thiên Mã'];
    rules.push({
      ruleId: `TB-II.12.39-loc-ma-tai-bach-${kit.slugifyId(taiBach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.12.39',
      sourceId: 'TB-II.12.39',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.39: ${locName} và Thiên Mã đồng cung Tài Bạch`,
      palace: 'Tài Bạch',
      term: `${locName} – Thiên Mã`,
      conditionVi: `${locName} và Thiên Mã đồng cung trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
      placementVi: kit.describePalacePlacement(taiBach, [locName, 'Thiên Mã']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc cùng Thiên Mã cư trực tiếp tại Tứ Sinh (Dần/Thân/Tỵ/Hợi) và không gặp Đại Hao, Tiểu Hao, Địa Không, Địa Kiếp',
      ),
      meaningVi:
        'Thế sao xem tổ hợp Lộc – Mã đồng cung tại Tài Bạch là tín hiệu thuận cho khả năng nắm bắt cơ hội thương mại, giao dịch hoặc dòng tiền gắn với sự di chuyển và mở rộng thị trường. Đây là diễn ý tham khảo, không bảo đảm giàu có.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(tbPf, focusStars),
    });
  }

  // Wave 2B Tài Bạch clean auxiliary & combo rules (12.19, 12.22, 12.25, 12.28, 12.41, 12.43, 12.49)
  if (clear) {
    const kvStar = hasPalaceResident(taiBach, 'Thiên Khôi') ? 'Thiên Khôi' : hasPalaceResident(taiBach, 'Thiên Việt') ? 'Thiên Việt' : null;
    if (kvStar) {
      rules.push({
        ruleId: `TB-12.19-kv-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.19',
        sourceId: 'TB-II.12.19',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.19: ${kvStar} cư Tài Bạch`,
        palace: 'Tài Bạch',
        term: kvStar,
        conditionVi: `${kvStar} cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, [kvStar]),
        flipConditionVi: kit.buildFlipCondition(
          'kích hoạt khi Thiên Khôi hoặc Thiên Việt cư trực tiếp tại Tài Bạch (hai sao không bao giờ đồng cung) và sạch Tuần/Triệt/Kình/Kỵ',
        ),
        meaningVi:
          'Bố cục sao mở ra dấu hiệu thuận trong việc tạo thu nhập và dễ gặp người tin cậy hỗ trợ hoặc giới thiệu cơ hội tài chính. Một phụ tinh đơn lẻ không bảo đảm kết quả.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(tbPf, [kvStar]),
      });
    }

    const kqStars = (['Hóa Khoa', 'Hóa Quyền'] as const).filter((h) => hasPalaceResident(taiBach, h));
    if (kqStars.length > 0) {
      const hosts = [
        ...new Set(
          kqStars.map((h) => {
            const hit = [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
            return hit?.name ?? h;
          }),
        ),
      ];
      rules.push({
        ruleId: `TB-12.22-kq-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.22',
        sourceId: 'TB-II.12.22',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.22: ${kqStars.join(' và ')} cư Tài Bạch`,
        palace: 'Tài Bạch',
        term: kqStars.join(' – '),
        conditionVi: `${kqStars.join(' và ')} cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, hosts),
        flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Hóa Khoa hoặc Hóa Quyền cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ'),
        meaningVi:
          'Bố cục sao mở ra khả năng mở rộng nguồn thu dựa trên uy tín chuyên môn hoặc năng lực quản trị chủ động, dễ nhận thêm sự tin tưởng trong hợp tác. Đây là diễn ý tham khảo theo hóa tinh.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(tbPf, hosts),
      });
    }

    const cqTb = hasPalaceResident(taiBach, 'Cô Thần') ? 'Cô Thần' : hasPalaceResident(taiBach, 'Quả Tú') ? 'Quả Tú' : null;
    if (cqTb) {
      rules.push({
        ruleId: `TB-12.25-cq-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.25',
        sourceId: 'TB-II.12.25',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.25: ${cqTb} cư Tài Bạch`,
        palace: 'Tài Bạch',
        term: cqTb,
        conditionVi: `${cqTb} cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, [cqTb]),
        flipConditionVi: kit.buildFlipCondition(
          'áp dụng khi Cô Thần hoặc Quả Tú cư trực tiếp tại Tài Bạch (hai sao luôn cách nhau 4 cung, không đồng cung) và sạch Tuần/Triệt/Kình/Kỵ',
        ),
        meaningVi:
          'Bố cục sao mở ra khuynh hướng chi tiêu chắt chiu, chặt chẽ và có ý thức giữ gìn khoản tích lũy cá nhân khá cao. Đây là nét tham khảo trung tính theo một phụ tinh.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(tbPf, [cqTb]),
      });
    }

    const qqTb = hasPalaceResident(taiBach, 'Ân Quang') ? 'Ân Quang' : hasPalaceResident(taiBach, 'Thiên Quý') ? 'Thiên Quý' : null;
    if (qqTb) {
      rules.push({
        ruleId: `TB-12.28-qq-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.28',
        sourceId: 'TB-II.12.28',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.28: ${qqTb} cư Tài Bạch`,
        palace: 'Tài Bạch',
        term: qqTb,
        conditionVi: `${qqTb} cư trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, [qqTb]),
        flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ'),
        meaningVi:
          'Bố cục sao mở ra tín hiệu thuận về khả năng nhận hỗ trợ tài chính hoặc sự nâng đỡ từ gia đình và người quen khi cần thiết. Đây là diễn ý tham khảo theo một phụ tinh.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(tbPf, [qqTb]),
      });
    }

    if (hasPalaceResident(taiBach, 'Thái Tuế') && (hasPalaceResident(taiBach, 'Lộc Tồn') || hasPalaceResident(taiBach, 'Hóa Lộc'))) {
      const locStar = hasPalaceResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
      const locHost = locStar === 'Hóa Lộc'
        ? [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
        : 'Lộc Tồn';
      const focus = [...new Set(['Thái Tuế', locHost])];
      rules.push({
        ruleId: `TB-12.49-tl-${kit.slugifyId(taiBach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.12.49',
        sourceId: 'TB-II.12.49',
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.49: Thái Tuế và ${locStar} đồng cung Tài Bạch`,
        palace: 'Tài Bạch',
        term: `Thái Tuế – ${locStar}`,
        conditionVi: `Thái Tuế và ${locStar} đồng cung trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
        placementVi: kit.describePalacePlacement(taiBach, focus),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Thái Tuế đồng cung Lộc Tồn hoặc Hóa Lộc trực tiếp tại Tài Bạch và sạch Tuần/Triệt/Kình/Kỵ (nếu hội Đà La + Hóa Kỵ chuyển sang lưu ý tranh chấp nhánh đối chiếu riêng)',
        ),
        meaningVi:
          'Bố cục sao mở ra tổ hợp Thái Tuế đồng cung Lộc tại Tài Bạch thuận cho khả năng lập luận, giao dịch minh bạch và mở rộng nguồn thu theo đúng nguyên tắc. Đây là diễn ý tham khảo.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(tbPf, focus),
      });
    }
  }

  // II.12.41 Hóa Lộc + Đại Hao / Tiểu Hao đồng cung Tài Bạch
  if (
    !taiBach.tuanTrung &&
    !taiBach.trietLo &&
    hasPalaceResident(taiBach, 'Hóa Lộc') &&
    (hasPalaceResident(taiBach, 'Đại Hao') || hasPalaceResident(taiBach, 'Tiểu Hao'))
  ) {
    const haoStar = hasPalaceResident(taiBach, 'Đại Hao') ? 'Đại Hao' : 'Tiểu Hao';
    const locHost = [...taiBach.majorStars, ...taiBach.minorStars].find(
      (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
    )?.name ?? 'Hóa Lộc';
    const focus = [...new Set([locHost, haoStar])];
    rules.push({
      ruleId: `TB-12.41-lh-${kit.slugifyId(taiBach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.12.41',
      sourceId: 'TB-II.12.41',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.41: Hóa Lộc và ${haoStar} đồng cung Tài Bạch`,
      palace: 'Tài Bạch',
      term: `Hóa Lộc – ${haoStar}`,
      conditionVi: `Hóa Lộc và ${haoStar} đồng cung trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
      placementVi: kit.describePalacePlacement(taiBach, focus),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ khả thi với Hóa Lộc đồng cung Đại Hao hoặc Tiểu Hao trực tiếp tại Tài Bạch (Lộc Tồn không đồng cung Song Hao trong vòng Bác Sỹ); bị chặn khi gặp Tuần/Triệt',
        ['Kình Dương', 'Hóa Kỵ'],
      ),
      meaningVi:
        'Bố cục này lưu ý Hóa Lộc đồng cung sao Hao tại Tài Bạch khiến tiền bạc vào nhanh nhưng cũng dễ ra nhanh theo các khoản chi phát sinh, cần tách quỹ tiết kiệm cố định ngay khi có thu nhập. Đây là điểm nhắc quản trị chi tiêu.',
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(tbPf, focus),
    });
  }

  // II.12.43 Lộc Tồn / Hóa Lộc + Địa Không / Địa Kiếp đồng cung Tài Bạch
  if (
    !taiBach.tuanTrung &&
    !taiBach.trietLo &&
    (hasPalaceResident(taiBach, 'Lộc Tồn') || hasPalaceResident(taiBach, 'Hóa Lộc')) &&
    (hasPalaceResident(taiBach, 'Địa Không') || hasPalaceResident(taiBach, 'Địa Kiếp'))
  ) {
    const locStar = hasPalaceResident(taiBach, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    const locHost = locStar === 'Hóa Lộc'
      ? [...taiBach.majorStars, ...taiBach.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
      : 'Lộc Tồn';
    const kkStars = [
      ...(hasPalaceResident(taiBach, 'Địa Không') ? ['Địa Không'] : []),
      ...(hasPalaceResident(taiBach, 'Địa Kiếp') ? ['Địa Kiếp'] : []),
    ];
    const focus = [...new Set([locHost, ...kkStars])];
    rules.push({
      ruleId: `TB-12.43-lkk-${kit.slugifyId(taiBach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.12.43',
      sourceId: 'TB-II.12.43',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 12.43: ${locStar} đồng cung ${kkStars.join(' và ')} tại Tài Bạch`,
      palace: 'Tài Bạch',
      term: `${locStar} – ${kkStars.join('/')}`,
      conditionVi: `${locStar} đồng cung ${kkStars.join(' và ')} trực tiếp tại Tài Bạch ${taiBach.branchVi}`,
      placementVi: kit.describePalacePlacement(taiBach, focus),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc đồng cung trực tiếp Địa Không hoặc Địa Kiếp tại Tài Bạch; bị chặn khi gặp Tuần/Triệt',
        ['Kình Dương', 'Hóa Kỵ'],
      ),
      meaningVi:
        `Bố cục này lưu ý ${locStar} đồng cung ${kkStars.join(' và ')} tại Tài Bạch dễ gây biến động dòng tiền và hao hụt ngoài dự tính nếu đầu tư mạo hiểm thiếu phòng vệ. Đây là cảnh báo quản trị rủi ro tài chính, không gán nhãn tính cách.`,
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(tbPf, focus),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts: [] };
}

/**
 * Part C — II.7.32: Tuần Trung hoặc Triệt Lộ án ngữ đơn lẻ tại Điền Trạch (Tài–Điền).
 * Strictly distinct from II.7.33 (both Tuần + Triệt together) and II.7.63 (VCD Điền Trạch).
 */
export function extractTanBienDienTrachSingleTuanTrietRule(
  dienTrach: TopicPalaceInput,
  dtPf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  const hasTuan = Boolean(dienTrach.tuanTrung);
  const hasTriet = Boolean(dienTrach.trietLo);
  // Strictly single Tuần OR single Triệt (both together belong to II.7.33; neither -> skip).
  if (hasTuan === hasTriet) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }
  // VCD Điền Trạch is governed separately by II.7.63.
  if (dienTrach.voChinhDieu && dienTrach.majorStars.length === 0) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }

  const markerLabel = hasTuan ? 'Tuần Trung' : 'Triệt Lộ';
  const markKind = hasTuan ? 'tuan-trung' : 'triet-lo';
  const markFid = ensureMarkFact(dienTrach, markKind, dtPf, kit.slugifyId, extraFacts, seenFactIds);
  const majors = dienTrach.majorStars;
  const residentSat = [
    ...dienTrach.minorStars.filter((s) => TAM_PHUONG_SAT_STARS.has(s.name) || s.name === 'Hóa Kỵ'),
  ];
  const brightMajors = majors.filter((s) => BRIGHT_RAW.has(s.brightness ?? ''));
  const dimMajors = majors.filter((s) => DIM_RAW.has(s.brightness ?? ''));
  const allBright = majors.length > 0 && brightMajors.length === majors.length;
  const hasDimOrSat = dimMajors.length > 0 || residentSat.length > 0;
  const starNames = majors.length > 0 ? majors.map((s) => s.name) : residentSat.map((s) => s.name);
  const starText = starNames.length > 0 ? starNames.join(' và ') : 'các sao tọa thủ';

  const direction: IndependentDirection = 'undetermined';
  let meaningVi: string;
  let practicalCueVi: string;

  if (allBright && residentSat.length === 0) {
    meaningVi = `${markerLabel} án ngữ đơn lẻ tại Điền Trạch (${dienTrach.branchVi}) làm tiết giảm độ sáng của ${starText} tọa thủ — nhịp tích lũy nhà đất ở giai đoạn đầu thường chậm hơn dự kiến và ít dựa sẵn vào sản nghiệp cũ trước khi ổn định dần về sau.`;
    practicalCueVi = `Lập lộ trình tích lũy chỗ ở dài hơi và rà soát kỹ dòng tiền thay vì nóng vội chốt giao dịch lớn ngay khi ${markerLabel} đang hãm nhịp tại Điền Trạch (${dienTrach.branchVi}).`;
  } else if (hasDimOrSat) {
    meaningVi = `${markerLabel} án ngữ đơn lẻ tại Điền Trạch (${dienTrach.branchVi}) giúp đảo chiều và kìm bớt sức kéo bất lợi của ${starText} tọa thủ — nhờ lực cản chế này mà mức xáo trộn chỗ ở dịu lại, mở cơ sở tự gây dựng không gian sống bền dần theo thời gian.`;
    practicalCueVi = `Tận dụng nhịp kìm chế của ${markerLabel} tại Điền Trạch (${dienTrach.branchVi}) bằng cách giữ giấy tờ nhà đất minh bạch và tích lũy từng bước vững chắc.`;
  } else {
    meaningVi = `${markerLabel} án ngữ đơn lẻ tại Điền Trạch (${dienTrach.branchVi}) làm đổi cực tác động của ${starText} tọa thủ — cần tách riêng phần chỗ ở tự gây dựng khỏi kỳ vọng thừa hưởng sẵn từ gia đình.`;
    practicalCueVi = `Chủ động lên kế hoạch tài chính độc lập cho mục tiêu an cư và giữ sự linh hoạt trước các đợt sắp xếp lại chỗ ở.`;
  }

  extraAllowedSourceIds.push('TB-II.20.3');
  rules.push({
    ruleId: `TB-II.7.32-${hasTuan ? 'tuan' : 'triet'}-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
    system: 'tuvi-nam-phai',
    section: 'II.7.32',
    sourceId: 'TB-II.20.3',
    sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.32: ${markerLabel} án ngữ đơn lẻ tại Điền Trạch`,
    palace: 'Điền Trạch',
    term: `${markerLabel} án ngữ đơn lẻ`,
    conditionVi: `${markerLabel} án ngữ đơn lẻ tại Điền Trạch ${dienTrach.branchVi}${starNames.length > 0 ? ` (tác động lên ${starText})` : ''}`,
    placementVi: `Cung Điền Trạch (${dienTrach.branchVi}) có ${markerLabel} án ngữ đơn lẻ${starNames.length > 0 ? ` cùng ${starText} tọa thủ` : ''}.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: chỉ áp dụng khi Điền Trạch có duy nhất Tuần Trung hoặc duy nhất Triệt Lộ án ngữ lên sao tọa thủ; nếu có đồng thời cả Tuần và Triệt sẽ chuyển sang nhánh đồng cung riêng, còn nếu là cung Vô Chính Diệu thì đọc theo thế cung trống; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
    practicalCueVi,
    meaningVi,
    direction,
    status: 'matched',
    factIds: factIdsFor(dtPf, starNames, [markFid]),
  });

  return { rules, extraAllowedSourceIds, extraFacts };
}

export function extractExpandedDienTrachRules(
  dienTrach: TopicPalaceInput,
  dtPf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];

  // Part C — II.7.32: single Tuần or single Triệt at Điền Trạch (strictly distinct from II.7.33)
  const singleTt = extractTanBienDienTrachSingleTuanTrietRule(dienTrach, dtPf, kit);
  rules.push(...singleTt.rules);
  extraAllowedSourceIds.push(...singleTt.extraAllowedSourceIds);
  extraFacts.push(...singleTt.extraFacts);

  const clear = isPalaceClear(dienTrach);
  if (!clear) return { rules, extraAllowedSourceIds, extraFacts };

  const majors = dienTrach.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  if (!dienTrach.voChinhDieu && majors.length === 2) {
    if (majorNames.has('Liêm Trinh') && majorNames.has('Thiên Phủ') && ['Thìn', 'Tuất'].includes(dienTrach.branchVi)) {
      rules.push({
        ruleId: `TB-7.2-lp-${kit.slugifyId(dienTrach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.7.2',
        sourceId: 'TB-II.7.2',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2: Liêm Trinh và Thiên Phủ đồng cung Điền Trạch',
        palace: 'Điền Trạch',
        term: 'Liêm Trinh – Thiên Phủ',
        conditionVi: `Liêm Trinh và Thiên Phủ đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
        placementVi: kit.describePalacePlacement(dienTrach, ['Liêm Trinh', 'Thiên Phủ']),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Liêm Trinh và Thiên Phủ cùng cư trực tiếp tại Thìn/Tuất; khác với Liêm đơn thủ, Liêm–Phá, Liêm–Tướng, Liêm–Sát',
        ),
        meaningVi:
          `Bố cục sao mở ra cặp Liêm Trinh – Thiên Phủ đồng cung tại ${dienTrach.branchVi} có cơ sở vững trong việc giữ gìn nền tảng nhà đất và từng bước tích lũy chỗ ở ổn định. Đây là diễn ý tham khảo.`,
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(dtPf, ['Liêm Trinh', 'Thiên Phủ']),
      });
    } else if (majorNames.has('Liêm Trinh') && majorNames.has('Phá Quân') && ['Mão', 'Dậu'].includes(dienTrach.branchVi)) {
      rules.push({
        ruleId: `TB-7.2-lph-${kit.slugifyId(dienTrach.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.7.2',
        sourceId: 'TB-II.7.2',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.2: Liêm Trinh và Phá Quân đồng cung Điền Trạch',
        palace: 'Điền Trạch',
        term: 'Liêm Trinh – Phá Quân',
        conditionVi: `Liêm Trinh và Phá Quân đồng cung tại Điền Trạch ${dienTrach.branchVi}`,
        placementVi: kit.describePalacePlacement(dienTrach, ['Liêm Trinh', 'Phá Quân']),
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Liêm Trinh và Phá Quân cùng cư trực tiếp tại Mão/Dậu; khác với Liêm–Phủ Thìn/Tuất hay Liêm đơn thủ Dần/Thân',
        ),
        meaningVi:
          `Thế sao cho thấy cặp Liêm Trinh – Phá Quân đồng cung tại ${dienTrach.branchVi} thường khó hưởng sẵn nền cũ, có nhịp đổi dời nơi ở trước khi tự ổn định về sau. Đây là diễn ý tham khảo.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(dtPf, ['Liêm Trinh', 'Phá Quân']),
      });
    }
  }
  if (!dienTrach.voChinhDieu && majors.length === 1) {
    const res = majors[0]!;
    const brVi = kit.formatBrightnessVi(res.brightness);
    if (brVi) {
      const solo = WEALTH_SOLO_SPECS.find(
        (r) =>
          r.palace === 'Điền Trạch' &&
          r.star === res.name &&
          r.branches.includes(dienTrach.branchVi) &&
          r.brightnesses.includes(brVi) &&
          !(r.extraBlockers?.some((b) => hasPalaceResident(dienTrach, b))),
      );
      if (solo) {
        extraAllowedSourceIds.push(`TB-II.${solo.brRef}`);
        rules.push({
          ruleId: `TB-II.${solo.section}-${kit.slugifyId(solo.star)}-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: `II.${solo.section}`,
          sourceId: `TB-II.${solo.section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${solo.section}; đối chiếu độ ${brVi} tại mục ${solo.brRef}`,
          palace: 'Điền Trạch',
          term: solo.star,
          conditionVi: `${solo.star} đơn thủ tại Điền Trạch ${dienTrach.branchVi}, độ ${brVi}`,
          placementVi: kit.describePalacePlacement(dienTrach, [solo.star]),
          flipConditionVi: kit.buildFlipCondition(solo.flip),
          meaningVi: solo.reading(dienTrach.branchVi),
          direction: solo.direction(dienTrach.branchVi),
          status: 'matched',
          factIds: factIdsFor(dtPf, [solo.star]),
        });
      }
    }
  }

  // II.7.26 Thiên Mã Điền Trạch
  if (['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(dienTrach.branchVi) && hasPalaceResident(dienTrach, 'Thiên Mã')) {
    rules.push({
      ruleId: `TB-II.7.26-thien-ma-dien-trach-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.26',
      sourceId: 'TB-II.7.26',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.26: Thiên Mã cư Điền Trạch',
      palace: 'Điền Trạch',
      term: 'Thiên Mã',
      conditionVi: `Thiên Mã cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, ['Thiên Mã']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Điền Trạch (Tứ Sinh Dần/Thân/Tỵ/Hợi); đổi sang ý khác nếu ở Tài Bạch (12.24) hay Phúc Đức (6.1.29)',
      ),
      meaningVi:
        'Nguồn liên hệ Thiên Mã tại Điền Trạch với xu hướng tạo lập hoặc mua tậu chỗ ở cách xa quê quán ban đầu. Đây là diễn ý theo một phụ tinh, không bảo đảm sở hữu nhà đất.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(dtPf, ['Thiên Mã']),
    });
  }

  // II.7.29 Cô Thần / Quả Tú Điền Trạch
  const cqStar = hasPalaceResident(dienTrach, 'Cô Thần')
    ? 'Cô Thần'
    : hasPalaceResident(dienTrach, 'Quả Tú')
      ? 'Quả Tú'
      : null;
  if (cqStar) {
    rules.push({
      ruleId: `TB-II.7.29-${kit.slugifyId(cqStar)}-dien-trach`,
      system: 'tuvi-nam-phai',
      section: 'II.7.29',
      sourceId: 'TB-II.7.29',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.29: ${cqStar} cư Điền Trạch`,
      palace: 'Điền Trạch',
      term: cqStar,
      conditionVi: `${cqStar} cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, [cqStar]),
      flipConditionVi: kit.buildFlipCondition(
        'áp dụng khi Cô Thần hoặc Quả Tú cư trực tiếp tại Điền Trạch (hai sao luôn cách nhau 4 cung ở tam hợp, không đồng cung)',
      ),
      meaningVi:
        'Bố cục sao mở ra khuynh hướng giữ chỗ ở bền vững, ít muốn bán đi hoặc xáo trộn nền nhà đất đã gầy dựng. Đây là nét tham khảo theo một phụ tinh, không bảo đảm tài sản.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(dtPf, [cqStar]),
    });
  }

  // Wave 2B Điền Trạch clean auxiliary rules (7.23 Hóa Lộc/Hóa Khoa, 7.24 Hóa Quyền, 7.30 Ân Quang/Thiên Quý — ZERO 7.31!)
  const lkDt = (['Hóa Lộc', 'Hóa Khoa'] as const).filter((h) => hasPalaceResident(dienTrach, h));
  if (lkDt.length > 0) {
    const hosts = [
      ...new Set(
        lkDt.map((h) => {
          const hit = [...dienTrach.majorStars, ...dienTrach.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
          return hit?.name ?? h;
        }),
      ),
    ];
    rules.push({
      ruleId: `TB-7.23-lk-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.23',
      sourceId: 'TB-II.7.23',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.23: ${lkDt.join(' và ')} cư Điền Trạch`,
      palace: 'Điền Trạch',
      term: lkDt.join(' – '),
      conditionVi: `${lkDt.join(' và ')} cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, hosts),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Hóa Lộc hoặc Hóa Khoa cư trực tiếp tại Điền Trạch (tách riêng với Lộc Tồn) và sạch Tuần/Triệt/Kình/Kỵ',
      ),
      meaningVi:
        'Bố cục sao mở ra tín hiệu thuận cho việc cải thiện, mở rộng không gian sống và giữ nền nhà cửa gọn gàng, sáng sủa. Một hóa tinh đơn lẻ không bảo đảm sở hữu bất động sản.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(dtPf, hosts),
    });
  }

  if (hasPalaceResident(dienTrach, 'Hóa Quyền')) {
    const qHost = [...dienTrach.majorStars, ...dienTrach.minorStars].find(
      (s) => s.name === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Quyền',
    )?.name ?? 'Hóa Quyền';
    rules.push({
      ruleId: `TB-7.24-hq-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.24',
      sourceId: 'TB-II.7.24',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.24: Hóa Quyền cư Điền Trạch',
      palace: 'Điền Trạch',
      term: 'Hóa Quyền',
      conditionVi: `Hóa Quyền cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, [qHost]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Hóa Quyền cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình/Kỵ'),
      meaningVi:
        'Bố cục sao mở ra xu hướng chủ động quyết định chuyện nhà cửa và chú trọng không gian sống có quy mô, khang trang. Đây là diễn ý tham khảo theo một hóa tinh.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(dtPf, [qHost]),
    });
  }

  const qqDt = hasPalaceResident(dienTrach, 'Ân Quang') ? 'Ân Quang' : hasPalaceResident(dienTrach, 'Thiên Quý') ? 'Thiên Quý' : null;
  if (qqDt) {
    rules.push({
      ruleId: `TB-7.30-qq-${kit.slugifyId(dienTrach.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.7.30',
      sourceId: 'TB-II.7.30',
      sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục 7.30: ${qqDt} cư Điền Trạch`,
      palace: 'Điền Trạch',
      term: qqDt,
      conditionVi: `${qqDt} cư trực tiếp tại Điền Trạch ${dienTrach.branchVi}`,
      placementVi: kit.describePalacePlacement(dienTrach, [qqDt]),
      flipConditionVi: kit.buildFlipCondition('chỉ áp dụng khi Ân Quang hoặc Thiên Quý cư trực tiếp tại Điền Trạch và sạch Tuần/Triệt/Kình/Kỵ'),
      meaningVi:
        'Bố cục sao mở ra cơ sở thuận lợi để nhận sự hỗ trợ hoặc chia sẻ nguồn lực nhà cửa từ gia đình, người thân. Đây là diễn ý tham khảo theo một phụ tinh.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(dtPf, [qqDt]),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

// ===========================================================================
// 4. QUAN LỘC (21 new rules) & PHU THÊ (17 new rules)
// ===========================================================================

interface ExtraSingleSpec {
  readonly palace: 'Quan Lộc' | 'Phu Thê';
  readonly star: string;
  readonly section: string;
  readonly brightnessRef: string;
  readonly branches: readonly string[];
  readonly brightnesses: readonly string[];
  readonly direction: IndependentDirection;
  readonly flipDetail: string;
  readonly practicalCue: (b: string) => string;
  readonly meaning: string;
}

const EXTRA_SINGLE_SPECS: readonly ExtraSingleSpec[] = [
  // Quan Lộc (+6)
  {
    palace: 'Quan Lộc',
    star: 'Liêm Trinh',
    section: '8.2',
    brightnessRef: '3.2',
    branches: ['Dần', 'Thân'],
    brightnesses: ['Vượng'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi Liêm Trinh đơn thủ tại Dần/Thân (Vượng); đổi hướng hoàn toàn khi đồng cung Thiên Phủ, Thiên Tướng, Thất Sát, Phá Quân hoặc Tham Lang',
    practicalCue: (b) =>
      `Với Liêm Trinh (Vượng) đơn thủ tại Quan Lộc ${b}, có thể phát huy thế mạnh quản trị kỷ cương, điều phối quy trình hoặc vai trò đại diện đòi hỏi nguyên tắc rõ ràng.`,
    meaning:
      'Bố cục sao mở ra thế mạnh về tính kỷ luật, năng lực tổ chức và điều hành công việc đòi hỏi bản lĩnh, dễ tạo uy tín và sự tôn trọng trong tập thể. Đây là góc nhìn tham khảo theo điều kiện sao, không bảo đảm chức vụ hay quyền lực.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Mão'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi Thiên Đồng đơn thủ tại Mão (Đắc); khác hẳn với Dậu (Hãm), Tỵ/Hợi (Đắc), Thìn/Tuất (Hãm) hoặc khi đồng cung Thái Âm, Thiên Lương, Cự Môn',
    practicalCue: (b) =>
      `Với Thiên Đồng (Đắc) đơn thủ tại Quan Lộc ${b}, chủ động tích lũy bộ kỹ năng lõi chuyển đổi cao giúp mỗi lần đổi vai trò đều nối tiếp giá trị trước đó.`,
    meaning:
      'Bố cục sao mở ra năng lực linh hoạt ở nhiều mảng việc khác nhau nhưng nhịp nghề nghiệp dễ có nhiều lần chuyển đổi vị trí hoặc môi trường. Đây là góc nhìn tham khảo, không ấn định kết quả nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Dậu'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi Thiên Đồng đơn thủ tại Dậu (Hãm); khác với Mão (Đắc), Tỵ/Hợi (Đắc) và Thìn/Tuất (Hãm), cũng đổi khi có chính tinh khác đồng cung',
    practicalCue: (b) =>
      `Với Thiên Đồng (Hãm) đơn thủ tại Quan Lộc ${b}, ưu tiên xây dựng năng lực chuyên môn kỹ thuật hoặc thương mại thực tế thay vì đặt trọn kỳ vọng vào lộ trình chức vị cố định.`,
    meaning:
      'Bố cục này lưu ý nhịp công danh hành chính thường đến muộn và dễ thăng giáng, thay đổi nhiều lần, đồng thời gợi hướng thực tế về thương mại hoặc kỹ thuật chuyên môn. Đây không phải giới hạn cố định về thành tựu.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Đồng',
    section: '8.3',
    brightnessRef: '3.3',
    branches: ['Thìn', 'Tuất'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi Thiên Đồng đơn thủ tại Thìn/Tuất (Hãm); khác với Mão, Dậu, Tỵ/Hợi hoặc khi có chính tinh khác đồng cung',
    practicalCue: (b) =>
      `Với Thiên Đồng (Hãm) đơn thủ tại Quan Lộc ${b}, phát huy thế mạnh giao tiếp, tư vấn hoặc lập luận và kiên trì tích lũy từng bậc từ nền tảng nhỏ.`,
    meaning:
      'Cấu trúc sao nêu rõ công việc mang tính di chuyển cao, lộ trình thường đi từ quy mô nhỏ đến lớn về sau và nổi bật thế mạnh diễn đạt, lập luận. Đây là góc nhìn tham khảo, không bảo đảm tiến trình nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Lương',
    section: '8.12',
    brightnessRef: '3.12',
    branches: ['Tý', 'Ngọ'],
    brightnesses: ['Vượng', 'Miếu'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi Thiên Lương đơn thủ tại Tý (Vượng) hoặc Ngọ (Miếu); khác với Sửu/Mùi (Đắc) và Tỵ/Hợi (Hãm), cũng đổi khi đồng cung Thái Dương, Thiên Cơ, Thiên Đồng',
    practicalCue: (b) =>
      `Với Thiên Lương sáng tại Quan Lộc ${b}, ưu tiên các vai trò dựa trên tri thức, chuẩn mực quản trị, giảng dạy hoặc tham mưu chiến lược để phát huy thế mạnh ổn định và uy tín.`,
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận rất rõ cho công danh và uy tín chuyên môn, đặc biệt thiên về mảng tri thức, quản trị và văn chức hơn là vai trò thuần tác chiến. Đây là góc nhìn tham khảo, không bảo đảm danh vị.',
  },
  {
    palace: 'Quan Lộc',
    star: 'Thiên Lương',
    section: '8.12',
    brightnessRef: '3.12',
    branches: ['Tỵ', 'Hợi'],
    brightnesses: ['Hãm'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi Thiên Lương đơn thủ tại Tỵ/Hợi (Hãm); khác hẳn Tý/Ngọ (Vượng/Miếu) và Sửu/Mùi (Đắc), cũng đổi khi đồng cung chính tinh khác',
    practicalCue: (b) =>
      `Với Thiên Lương (Hãm) tại Quan Lộc ${b}, có thể cân nhắc việc ngắn kỳ có hạn định, di chuyển nhiều hoặc có nhịp làm mới thường xuyên để giữ động lực bền lâu.`,
    meaning:
      'Cấu trúc sao nêu rõ tâm thế dễ chóng chán công việc tĩnh tại và ưa dịch chuyển, gợi mở các công việc có tính lưu động hoặc linh hoạt về môi trường làm việc. Đây là gợi ý đối chiếu, không ấn định giới hạn nghề nghiệp.',
  },
  // Phu Thê (+2)
  {
    palace: 'Phu Thê',
    star: 'Thiên Đồng',
    section: '14.3',
    brightnessRef: '3.3',
    branches: ['Dậu'],
    brightnesses: ['Hãm'],
    direction: 'friction',
    flipDetail:
      'chỉ áp dụng khi Thiên Đồng đơn thủ tại Dậu (Hãm); khác với Mão (Đắc), Tỵ (Đắc), và đổi khi đồng cung chính tinh khác',
    practicalCue: (b) =>
      `Với Thiên Đồng (Hãm) tại Phu Thê ${b}, chủ động duy trì nhịp trò chuyện định kỳ và thỏa thuận rõ cách sắp xếp thời gian bên nhau khi lịch sinh hoạt lệch nhịp.`,
    meaning:
      'Bố cục này lưu ý dễ nảy sinh bất hòa trong sinh hoạt chung hoặc có giai đoạn phải xa cách nhau vì hoàn cảnh. Đây là điểm tham khảo giao tiếp, không dự báo chia ly.',
  },
  {
    palace: 'Phu Thê',
    star: 'Thiên Đồng',
    section: '14.3',
    brightnessRef: '3.3',
    branches: ['Tỵ'],
    brightnesses: ['Đắc'],
    direction: 'undetermined',
    flipDetail:
      'nguồn chỉ nêu đích danh Thiên Đồng đơn thủ tại Tỵ (không tự mở rộng sang Hợi); khác với Mão và Dậu, cũng đổi khi đồng cung chính tinh khác',
    practicalCue: (b) =>
      `Với Thiên Đồng (Đắc) tại Phu Thê ${b}, sau giai đoạn đầu cuốn hút nhanh, nên dành thời gian xây dựng thói quen đồng hành thực tế và cam kết rõ ràng.`,
    meaning:
      'Bố cục này lưu ý quan hệ có xu hướng dễ bén duyên nhanh nhưng cũng dễ giảm gắn kết hoặc xa cách nếu thiếu nền tảng bền vững. Đây là góc nhìn tham khảo, không dự báo tan vỡ.',
  },
];

interface ExtraPairSpec {
  readonly palace: 'Quan Lộc' | 'Phu Thê';
  readonly stars: readonly [string, string];
  readonly section: string;
  readonly branches: readonly string[];
  readonly direction: IndependentDirection;
  readonly flipDetail: string;
  readonly practicalCue: string;
  readonly meaning: string;
}

const EXTRA_PAIR_SPECS: readonly ExtraPairSpec[] = [
  // Quan Lộc (12 pairs)
  {
    palace: 'Quan Lộc',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '8.2',
    branches: ['Thìn', 'Tuất'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi đúng cặp Liêm Trinh – Thiên Phủ đồng cung trực tiếp tại Thìn/Tuất; đổi hướng nếu tách đơn thủ hoặc sang cặp Liêm–Sát/Liêm–Phá/Liêm–Tham',
    practicalCue:
      'Tận dụng lợi thế vừa chặt chẽ trong nguyên tắc vừa bền bỉ trong quản trị nguồn lực để đảm nhận các vị trí điều phối dự án dài hạn.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận kết hợp giữa kỷ luật thực thi và khả năng quản trị nguồn lực bền vững, có cơ sở xây dựng uy tín vững chắc. Đây là góc nhìn tham khảo, không bảo đảm chức vị hay giàu sang.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '8.2',
    branches: ['Mão', 'Dậu'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi đúng cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu; đổi hướng nếu sang cặp Liêm–Phủ, Liêm–Tướng hoặc đơn thủ',
    practicalCue:
      'Cân nhắc ưu tiên các vai trò đo kết quả bằng tay nghề kỹ thuật, thành quả cụ thể hoặc hoạt động thương mại thay vì bám chặt thang bậc hành chính cứng nhắc.',
    meaning:
      'Bố cục này lưu ý con đường hành chính hoặc chức vị thuần túy dễ gây cảm giác gò bó, kém toại nguyện, đồng thời gợi mở hướng thực tế về kỹ thuật chuyên môn hoặc kinh doanh thương mại. Đây là gợi ý đối chiếu, không ấn định giới hạn nghề nghiệp.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '8.3',
    branches: ['Tý'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Tý (đều Vượng); tại Ngọ (đều Hãm) đổi sang hướng kỹ nghệ/doanh thương',
    practicalCue:
      'Có thể phát huy vai trò tham mưu chiến lược, phản biện xây dựng hoặc điều phối chính sách nơi cần góc nhìn điềm tĩnh và khách quan.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho uy tín nghề nghiệp cùng thế mạnh góp ý, tham mưu thẳng thắn và khéo léo với cấp trên. Đây là hướng đối chiếu theo điều kiện sao, không bảo đảm vị trí.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '8.3',
    branches: ['Ngọ'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Ngọ (đều Hãm); khác hẳn vị trí Tý (đều Vượng)',
    practicalCue:
      'Cân nhắc các lĩnh vực kỹ nghệ, sản phẩm dịch vụ hoặc thương mại thực chiến nơi năng lực thực thi được đo trực tiếp bằng giá trị thị trường.',
    meaning:
      'Thế sao gợi hướng thực tế nghiêng về chuyên môn kỹ thuật, sản xuất hoặc kinh doanh thương mại hơn là theo đuổi đường công danh hành chính thuần túy. Đây là gợi mở đối chiếu, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '8.3',
    branches: ['Dần', 'Thân'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Thiên Lương đồng cung tại Dần/Thân; đổi hướng nếu tách đơn thủ',
    practicalCue:
      'Đối chiếu thế mạnh bền bỉ và tinh thần hướng dẫn với các ngành giáo dục, chăm sóc sức khỏe, cố vấn chuyên môn hoặc quản trị tổ chức.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho sự nghiệp ổn định, gợi các nhóm lĩnh vực nặng về chuyên môn phục vụ, đào tạo, y tế hoặc quản trị công. Đây là hướng tham khảo để đối chiếu với nền tảng học tập, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Đồng', 'Cự Môn'],
    section: '8.3',
    branches: ['Sửu', 'Mùi'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi; chỉ đọc theo sắc thái dung hòa thực tế',
    practicalCue:
      'Chủ động tìm cố vấn nghề nghiệp đáng tin cậy và chuẩn hóa trao đổi công việc bằng văn bản rõ ràng để tránh hiểu lầm tích tụ.',
    meaning:
      'Bố cục này lưu ý lộ trình công danh dễ vất vả, cần sự dìu dắt của người đi trước và chú ý giao tiếp minh bạch để hạn chế thị phi nơi làm việc. Đây không phải dự báo tranh chấp pháp lý cố định.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Vũ Khúc', 'Phá Quân'],
    section: '8.4',
    branches: ['Tỵ', 'Hợi'],
    direction: 'undetermined',
    flipDetail:
      'chỉ áp dụng khi đúng cặp Vũ Khúc – Phá Quân đồng cung tại Tỵ/Hợi; đổi hướng khi tách đơn thủ (Thìn/Tuất) hoặc sang cặp Vũ–Phủ/Vũ–Tướng/Vũ–Tham/Vũ–Sát',
    practicalCue:
      'Cân nhắc các vai trò kinh doanh, phát triển thị trường hoặc tự chủ vận hành nơi tinh thần quyết đoán và thực tế được phát huy rõ nét.',
    meaning:
      'Bố cục này lưu ý con đường điều hành cứng nhắc hoặc chức vị truyền thống dễ vất vả, trong khi hướng kinh doanh, thương mại thực tế dễ tạo cảm giác phù hợp và chủ động hơn. Đây là hướng tham khảo, không bảo đảm kết quả kinh doanh.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '8.5',
    branches: ['Dần'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Dần (đều Vượng); tại Thân (Thái Dương Hãm, Cự Môn Đắc) đổi sang nhịp thăng giáng và chậm thành',
    practicalCue:
      'Phát huy khả năng phân tích logic, thuyết trình minh bạch và xét đoán vấn đề trong các vai trò pháp lý, chính sách, kiểm toán hoặc chiến lược.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận nổi bật về uy tín nghề nghiệp cùng thế mạnh lập luận, phân tích và xét đoán rõ ràng, gợi mở các mảng liên quan đến pháp chế, kiểm định hoặc tư vấn chuyên sâu. Đây là hướng đối chiếu, không bảo đảm vị trí.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '8.5',
    branches: ['Thân'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Thân (khác hẳn vị trí Dần đều Vượng)',
    practicalCue:
      'Đặt mục tiêu dài hơi, giữ hồ sơ trao đổi công việc chặt chẽ để tránh thị phi không đáng có khi còn ở chặng tích lũy.',
    meaning:
      'Bố cục này lưu ý nhịp thăng tiến giai đoạn đầu dễ lên xuống thất thường và dễ vướng tranh luận, thị phi, nhưng càng tích lũy lâu dài về hậu vận càng dễ ổn định và hài lòng hơn. Đây là điểm tham khảo theo điều kiện, không ấn định trắc trở.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '8.5',
    branches: ['Mão'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Mão (đều Vượng); tại Dậu (đều Hãm) đổi sang nhịp đến muộn và vất vả hơn',
    practicalCue:
      'Đầu tư bài bản vào nền tảng học thuật hoặc chứng chỉ chuyên sâu ngay từ sớm để tận dụng lợi thế tích lũy uy tín lâu dài.',
    meaning:
      'Bố cục sao mở ra nhịp công danh dễ sớm có dấu ấn, gợi mở các lĩnh vực dựa trên chuyên môn chuẩn mực và uy tín dài hạn như y dược, đào tạo hoặc nghiên cứu. Đây là gợi ý đối chiếu, không chọn nghề thay bạn.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '8.5',
    branches: ['Dậu'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Dậu (đều Hãm); khác hẳn vị trí Mão (đều Vượng)',
    practicalCue:
      'Kiên trì tích lũy chuyên môn sâu có tính ứng dụng bền bỉ thay vì nản lòng khi tốc độ ghi nhận ở chặng đầu chưa nhanh như kỳ vọng.',
    meaning:
      'Bố cục này lưu ý dù có năng lực nhưng nhịp gặp thời thường chậm và giai đoạn đầu dễ vất vả, đồng thời gợi hướng chuyên môn bền vững như y dược, đào tạo hoặc công việc nặng kỹ năng lõi. Đây không phải giới hạn thành tựu.',
  },
  {
    palace: 'Quan Lộc',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '8.6',
    branches: ['Dần'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng cho Thiên Cơ – Thái Âm đồng cung tại Dần (đều Hãm); vị trí Thân có cấu trúc độ sáng khác nên tách riêng',
    practicalCue:
      'Kiên trì trau dồi chuyên môn lõi hoặc kỹ năng kinh doanh thực tế và đặt kế hoạch tích lũy nhiều năm thay vì kỳ vọng kết quả nhanh.',
    meaning:
      'Thế sao gợi mở hướng chuyên môn về y khoa, đào tạo hoặc kinh doanh nhưng lưu ý tại vị trí Dần nhịp tiến thường đến muộn và gặp nhiều trở ngại hơn. Đây là điểm tham khảo để chuẩn bị sức bền dài hạn.',
  },
  // Phu Thê (13 pairs)
  {
    palace: 'Phu Thê',
    stars: ['Tử Vi', 'Tham Lang'],
    section: '14.1',
    branches: ['Mão', 'Dậu'],
    direction: 'friction',
    flipDetail:
      'chỉ áp dụng khi đúng cặp Tử Vi – Tham Lang đồng cung trực tiếp tại Mão/Dậu; đổi hướng nếu tách đơn thủ hoặc sang cặp Tử–Phủ/Tử–Tướng/Tử–Sát/Tử–Phá',
    practicalCue:
      'Xây dựng ranh giới tin cậy minh bạch và trao đổi thẳng thắn khi có bất an cảm xúc thay vì để nghi ngờ tích tụ.',
    meaning:
      'Bố cục sao gợi ý chậm nhịp cam kết để quan hệ thêm chín chắn và lưu ý dễ phát sinh bất hòa do tính nhạy cảm hoặc ghen tuông trong đời sống chung. Đây là điểm tham khảo giao tiếp, không dự báo đổ vỡ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Liêm Trinh', 'Thiên Phủ'],
    section: '14.2',
    branches: ['Thìn', 'Tuất'],
    direction: 'steady',
    flipDetail:
      'chỉ áp dụng khi đúng cặp Liêm Trinh – Thiên Phủ đồng cung tại Thìn/Tuất; đổi hướng nếu tách đơn thủ hoặc sang cặp Liêm–Tướng/Liêm–Sát/Liêm–Phá/Liêm–Tham',
    practicalCue:
      'Tôn trọng lập trường riêng của mỗi người và thống nhất sớm nguyên tắc tài chính – sinh hoạt chung để cá tính mạnh trở thành điểm tựa thay vì va chạm.',
    meaning:
      'Bố cục sao gợi ý chậm nhịp lập gia đình và mô tả cả hai đều có cá tính mạnh, nhưng có nền tảng vững để đồng hành lâu dài và xây dựng đời sống chung ổn định. Đây là góc nhìn tham khảo, không bảo đảm tài sản hay hôn nhân.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Liêm Trinh', 'Phá Quân'],
    section: '14.2',
    branches: ['Mão', 'Dậu'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi đúng cặp Liêm Trinh – Phá Quân đồng cung tại Mão/Dậu; đổi hướng khi sang cặp Liêm–Phủ hoặc đơn thủ',
    practicalCue: 'Thống nhất sớm kế hoạch tài chính chung và giữ thói quen kết nối đều đặn khi công việc đòi hỏi xa nhau.',
    meaning:
      'Bố cục này lưu ý đời sống chung dễ gặp bất hòa, khoảng cách địa lý hoặc áp lực sinh kế cần hai bên chủ động chia sẻ. Đây là điểm thận trọng tham khảo, không dự báo chia ly hay túng thiếu cố định.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thiên Lương'],
    section: '14.3',
    branches: ['Dần', 'Thân'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Thiên Lương đồng cung tại Dần/Thân; đổi hướng khi tách đơn thủ',
    practicalCue: 'Trân trọng những mối quan hệ có nền tảng hiểu biết chung về giá trị sống và gia đình.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho sự hòa hợp, quan hệ thường nảy nở từ môi trường quen biết sẵn có hoặc gia đình thân tình từ trước. Đây là cách đọc tham khảo, không ấn định tuổi kết hôn hay giàu sang.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '14.3',
    branches: ['Tý'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Tý (đều Vượng); tại Ngọ (đều Hãm) chuyển sang gợi ý chậm nhịp cam kết',
    practicalCue: 'Nuôi dưỡng sự lắng nghe, tôn trọng ý kiến của người đồng hành và cùng chia sẻ trách nhiệm chung một cách linh hoạt.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho sự gắn kết tự nhiên và tinh thần tôn trọng, nâng đỡ lẫn nhau trong đời sống chung. Không dùng đoạn sách để gán vai giới tính cố định.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Thái Âm'],
    section: '14.3',
    branches: ['Ngọ'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi Thiên Đồng và Thái Âm đồng cung tại Ngọ (đều Hãm); khác hẳn vị trí Tý (đều Vượng)',
    practicalCue: 'Cho mối quan hệ đủ thời gian trải qua các tình huống thực tế trước khi đưa ra quyết định cam kết dài hạn.',
    meaning:
      'Bố cục sao gợi ý nên chậm nhịp lập gia đình để hai bên có thêm độ chín và hạn chế nguy cơ xa cách. Đây là góc nhìn tham khảo, không dự báo chia ly hay ấn định tuổi kết hôn.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Đồng', 'Cự Môn'],
    section: '14.3',
    branches: ['Sửu', 'Mùi'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi đúng cặp Thiên Đồng – Cự Môn đồng cung tại Sửu/Mùi; chỉ nêu góc nhìn tham khảo, không diễn giải thành kết cục cố định',
    practicalCue: 'Khi cả hai đều nhanh nhạy và có chính kiến riêng, đặt quy ước trao đổi bình tĩnh giúp giảm hiểu lầm kéo dài.',
    meaning:
      'Thế sao khắc họa cả hai đều sắc sảo, thông minh nhưng dễ có giai đoạn xa cách hoặc khác biệt cách biểu đạt cần kiên nhẫn dung hòa. Đây là lưu ý giao tiếp, không dự báo chia ly.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '14.5',
    branches: ['Dần'],
    direction: 'undetermined',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Dần (đều Vượng); tại Thân (Thái Dương Hãm, Cự Môn Đắc) chuyển sang gợi ý chậm nhịp cam kết',
    practicalCue: 'Xem khác biệt quan điểm là cơ hội làm rõ kỳ vọng chung thay vì giữ căng thẳng âm ỉ trong sinh hoạt hằng ngày.',
    meaning:
      'Cấu trúc sao nêu rõ hai bên đôi khi tranh luận hoặc bất đồng quan điểm nhưng vẫn có nền tảng ổn định để gắn bó lâu dài. Đây là góc nhìn tham khảo, không bảo đảm giàu sang hay kết cục hôn nhân.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Cự Môn'],
    section: '14.5',
    branches: ['Thân'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Cự Môn đồng cung tại Thân (khác hẳn vị trí Dần đều Vượng)',
    practicalCue: 'Dành đủ thời gian kiểm chứng sự hòa hợp về cách giao tiếp và xử lý mâu thuẫn trước khi gắn bó dài lâu.',
    meaning:
      'Bố cục sao gợi ý nên chậm nhịp tiến tới cam kết lớn để giảm va chạm và nguy cơ xa cách. Đây là góc nhìn tham khảo, không dự báo chia ly hay ấn định tuổi kết hôn.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '14.12',
    branches: ['Mão'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Mão (đều Vượng); tại Dậu (đều Hãm) chuyển sang lưu ý trắc trở giai đoạn đầu; không dùng nhánh Thiên Lương đơn thủ',
    practicalCue: 'Duy trì sự thẳng thắn, tôn trọng lẫn nhau và cùng vun đắp các mục tiêu gia đình dài hạn.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho sự hòa hợp và gắn bó ổn định lâu dài. Đây là cách đọc tham khảo theo điều kiện sao, không bảo đảm giàu sang hay kết cục quan hệ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thái Dương', 'Thiên Lương'],
    section: '14.12',
    branches: ['Dậu'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi Thái Dương và Thiên Lương đồng cung tại Dậu (đều Hãm); khác hẳn vị trí Mão (đều Vượng)',
    practicalCue: 'Ưu tiên sự kiên nhẫn trong giai đoạn tìm hiểu và thống nhất kế hoạch gia đình rõ ràng trước khi tiến tới bước ngoặt lớn.',
    meaning:
      'Bố cục này lưu ý quá trình tiến tới hôn nhân dễ gặp trắc trở và gợi ý chậm nhịp tìm hiểu để giảm va chạm. Đây không phải dự báo điềm xấu hay tan vỡ.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '14.6',
    branches: ['Thân'],
    direction: 'steady',
    flipDetail: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung tại Thân (đều Vượng); tại Dần (đều Hãm) đổi sang lưu ý trở ngại cưới hỏi và nên chậm nhịp cam kết',
    practicalCue: 'Phát huy sự tôn trọng năng lực riêng của nhau và cùng hoạch định mục tiêu chung dài hạn.',
    meaning:
      'Bố cục sao mở ra dấu hiệu thuận cho sự tương xứng về năng lực và khả năng sớm ổn định nhịp sống chung. Không dùng đoạn sách để gán vai giới tính hay bảo đảm tài sản.',
  },
  {
    palace: 'Phu Thê',
    stars: ['Thiên Cơ', 'Thái Âm'],
    section: '14.6',
    branches: ['Dần'],
    direction: 'friction',
    flipDetail: 'chỉ áp dụng khi Thiên Cơ và Thái Âm đồng cung tại Dần (đều Hãm); khác hẳn vị trí Thân (đều Vượng)',
    practicalCue: 'Giữ giao tiếp bình đẳng, tránh để áp lực công việc hoặc sự cầu toàn gây căng thẳng khi chuẩn bị cam kết dài hạn.',
    meaning:
      'Cấu trúc sao nêu rõ cả hai đều có năng lực riêng nhưng quá trình tiến tới gắn bó dễ có trở ngại, gợi ý chậm nhịp cam kết để giảm bất hòa hoặc xa cách. Không dùng đoạn sách để gán vai giới tính.',
  },
];

export function extractExpandedQuanLocRules(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  pf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const clear = isPalaceClear(palace);

  // 1. Extra single major-star Quan Lộc rules (+6)
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const res = majors[0]!;
    const brVi = kit.formatBrightnessVi(res.brightness);
    if (brVi) {
      const spec = EXTRA_SINGLE_SPECS.find(
        (r) =>
          r.palace === 'Quan Lộc' &&
          r.star === res.name &&
          r.branches.includes(palace.branchVi) &&
          r.brightnesses.includes(brVi),
      );
      if (spec) {
        extraAllowedSourceIds.push(`TB-II.${spec.brightnessRef}`);
        rules.push({
          ruleId: `TB-II.${spec.section}-${kit.slugifyId(spec.star)}-${kit.slugifyId(palace.branchVi)}-${kit.slugifyId(brVi)}`,
          system: 'tuvi-nam-phai',
          section: `II.${spec.section}`,
          sourceId: `TB-II.${spec.section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${spec.section}; đối chiếu độ ${brVi} tại mục ${spec.brightnessRef}`,
          palace: 'Quan Lộc',
          term: spec.star,
          conditionVi: `${spec.star} đơn thủ tại ${palace.branchVi}, độ ${brVi}`,
          placementVi: kit.describePalacePlacement(palace, [spec.star]),
          flipConditionVi: kit.buildFlipCondition(spec.flipDetail),
          practicalCueVi: spec.practicalCue(palace.branchVi),
          meaningVi: spec.meaning,
          direction: spec.direction,
          status: 'matched',
          factIds: factIdsFor(pf, [spec.star]),
        });
      }
    }
  }

  // 2. Extra direct major-star pairs in Quan Lộc (+12)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = EXTRA_PAIR_SPECS.find(
      (r) =>
        r.palace === 'Quan Lộc' &&
        r.branches.includes(palace.branchVi) &&
        majorNames.has(r.stars[0]) &&
        majorNames.has(r.stars[1]),
    );
    if (pair) {
      rules.push({
        ruleId: `TB-II.${pair.section}-${kit.slugifyId(pair.stars[0])}-${kit.slugifyId(pair.stars[1])}-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: `II.${pair.section}`,
        sourceId: `TB-II.${pair.section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${pair.section}`,
        palace: 'Quan Lộc',
        term: `${pair.stars[0]} – ${pair.stars[1]}`,
        conditionVi: `${pair.stars[0]} và ${pair.stars[1]} đồng cung tại ${palace.branchVi}`,
        placementVi: kit.describePalacePlacement(palace, pair.stars),
        flipConditionVi: kit.buildFlipCondition(pair.flipDetail),
        practicalCueVi: pair.practicalCue,
        meaningVi: pair.meaning,
        direction: pair.direction,
        status: 'matched',
        factIds: factIdsFor(pf, pair.stars),
      });
    }
  }

  // 3. II.8.5 Nhật–Nguyệt Sửu/Mùi at Quan Lộc with Tuần/Triệt flip (Hóa Kỵ defers to 8.19)
  if (
    !palace.voChinhDieu &&
    majors.length === 2 &&
    majorNames.has('Thái Dương') &&
    majorNames.has('Thái Âm') &&
    ['Sửu', 'Mùi'].includes(palace.branchVi) &&
    !hasPalaceResident(palace, 'Kình Dương') &&
    !hasPalaceResident(palace, 'Hóa Kỵ')
  ) {
    const hasTT = Boolean(palace.tuanTrung || palace.trietLo);
    const ttLabel = palace.tuanTrung && palace.trietLo
      ? 'Tuần Trung và Triệt Lộ'
      : palace.tuanTrung
        ? 'Tuần Trung'
        : 'Triệt Lộ';
    extraAllowedSourceIds.push('TB-II.3.5', 'TB-II.3.8');
    rules.push({
      ruleId: `TB-II.8.5-nhat-nguyet-${kit.slugifyId(palace.branchVi)}${hasTT ? '-tt' : ''}`,
      system: 'tuvi-nam-phai',
      section: 'II.8.5',
      sourceId: 'TB-II.8.5',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.5; đối chiếu độ sáng mục 3.5 và 3.8',
      palace: 'Quan Lộc',
      term: 'Thái Dương – Thái Âm',
      conditionVi: hasTT
        ? `Thái Dương và Thái Âm đồng cung tại ${palace.branchVi} có Tuần/Triệt án ngữ`
        : `Thái Dương và Thái Âm đồng cung tại ${palace.branchVi} (không Tuần/Triệt)`,
      placementVi: kit.describePalacePlacement(palace, ['Thái Dương', 'Thái Âm']),
      flipConditionVi:
        'Điều kiện làm đổi lời luận: cặp Thái Dương – Thái Âm tại Sửu/Mùi có điểm đảo chiều rõ trong nguồn — không có Tuần/Triệt thì dễ bất đắc chí buổi đầu và chậm đạt danh vị; khi có Tuần hoặc Triệt án ngữ thì bố cục cho thấy ban đầu khó nhưng về sau chuyển mạnh sang thuận lợi nổi bật; nếu có Hóa Kỵ đồng cung (không Tuần/Triệt) thì ưu tiên quy tắc nhánh đối chiếu riêng; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi:
        'Xây dựng chiến lược nghề nghiệp dài hạn theo từng giai đoạn, không lấy độ chậm ở chặng khởi đầu để đánh giá thấp tiềm năng về sau.',
      meaningVi: hasTT
        ? `Ngoại lệ đảo chiều: cặp Thái Dương – Thái Âm tại ${palace.branchVi} có ${ttLabel} án ngữ, bố cục cho thấy giai đoạn khởi đầu nhiều trở ngại nhưng về chặng sau dễ mở ra bước tiến rõ nét. Đây là góc nhìn tham khảo theo điều kiện sao.`
        : `Bố cục này lưu ý cặp Thái Dương – Thái Âm tại ${palace.branchVi} không có Tuần hay Triệt án ngữ nên giai đoạn trẻ dễ lận đận và chậm gặp dịp phát huy năng lực. Đây là góc nhìn tham khảo theo điều kiện sao.`,
      direction: hasTT ? 'undetermined' : 'friction',
      status: 'matched',
      factIds: factIdsFor(pf, ['Thái Dương', 'Thái Âm'], hasTT ? markFactIds(palace, kit.slugifyId) : []),
    });
  }

  // 4. II.8.23 Tham Lang – Xương/Khúc (Hợi/Tý)
  if (
    clear &&
    !palace.voChinhDieu &&
    ['Hợi', 'Tý'].includes(palace.branchVi) &&
    majorNames.has('Tham Lang') &&
    (hasPalaceResident(palace, 'Văn Xương') || hasPalaceResident(palace, 'Văn Khúc'))
  ) {
    const xk = [
      ...(hasPalaceResident(palace, 'Văn Xương') ? ['Văn Xương'] : []),
      ...(hasPalaceResident(palace, 'Văn Khúc') ? ['Văn Khúc'] : []),
    ];
    rules.push({
      ruleId: `TB-II.8.23-tham-lang-xuong-khuc-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.8.23',
      sourceId: 'TB-II.8.23',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.23',
      palace: 'Quan Lộc',
      term: `Tham Lang – ${xk.join('/')}`,
      conditionVi: `Tham Lang đồng cung ${xk.join(' và ')} tại ${palace.branchVi}`,
      placementVi: kit.describePalacePlacement(palace, ['Tham Lang', ...xk]),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng tại chi Hợi hoặc Tý khi Tham Lang đồng cung trực tiếp với Văn Xương hoặc Văn Khúc; khác hẳn Tham Lang đơn thủ tại Tý',
      ),
      practicalCueVi:
        'Kết hợp năng lực kết nối linh hoạt với thế mạnh trình bày, truyền thông hoặc sáng tạo nội dung để gia tăng độ nhận diện nghề nghiệp.',
      meaningVi:
        `Bố cục sao mở ra tổ hợp tại ${palace.branchVi} làm dịu sắc thái biến động của Tham Lang, tạo cơ hội xây dựng uy tín, được nhiều người biết đến và mở rộng nguồn thu nhờ năng lực diễn đạt, giao tiếp. Đây là góc nhìn tham khảo, không bảo đảm danh tiếng hay thu nhập.`,
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pf, ['Tham Lang', ...xk]),
    });
  }

  // 5. II.8.32 Kình Dương – Lực Sĩ đồng cung Quan Lộc
  if (
    !palace.tuanTrung &&
    !palace.trietLo &&
    hasPalaceResident(palace, 'Kình Dương') &&
    hasPalaceResident(palace, 'Lực Sĩ')
  ) {
    rules.push({
      ruleId: `TB-II.8.32-kinh-duong-luc-si-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.8.32',
      sourceId: 'TB-II.8.32',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.32',
      palace: 'Quan Lộc',
      term: 'Kình Dương – Lực Sĩ',
      conditionVi: `Kình Dương và Lực Sĩ đồng cung trực tiếp tại ${palace.branchVi}`,
      placementVi: kit.describePalacePlacement(palace, ['Kình Dương', 'Lực Sĩ']),
      flipConditionVi:
        'Điều kiện làm đổi lời luận: chỉ áp dụng khi cả Kình Dương và Lực Sĩ cùng cư trực tiếp tại Quan Lộc (ở lá số Âm Nam / Dương Nữ, Lực Sĩ đứng cùng Đà La nên không đồng cung Kình Dương); đổi sắc thái theo chính tinh tọa thủ và bị chặn khi gặp Tuần/Triệt, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi:
        'Chủ động lượng hóa thành quả bằng báo cáo rõ mốc và trao đổi minh bạch tiêu chí đánh giá với cấp quản lý để tránh làm nhiều nhưng ít được ghi nhận.',
      meaningVi:
        'Bố cục này lưu ý công sức đóng góp đôi khi chậm được cấp trên ghi nhận tương xứng và nhịp giữ vị trí dễ gặp trắc trở hoặc cảm giác bất đắc chí. Đây là điểm tham khảo để chủ động cách làm việc, không ấn định bế tắc dài hạn.',
      direction: 'friction',
      status: 'matched',
      factIds: factIdsFor(pf, ['Kình Dương', 'Lực Sĩ']),
    });
  }

  // 6. Wave 2B Quan Lộc verified medium combo rules (8.17, 8.20, 8.30, 8.33, 8.34, 8.38, 8.40, 8.41)
  const qIdx = palace.branchIndex;
  const oppIdx = (qIdx + 6) % 12;
  const trineIndices = [(qIdx + 4) % 12, (qIdx + 8) % 12];
  const tamPhuong = [qIdx, oppIdx, ...trineIndices];
  const oppPalace = palacesByBranch.find((p) => p.branchIndex === oppIdx);
  const trinePalaces = trineIndices
    .map((i) => palacesByBranch.find((p) => p.branchIndex === i))
    .filter((p): p is TopicPalaceInput => Boolean(p));
  const illumFact = (target: TopicPalaceInput, starName: string) =>
    target.branchIndex === qIdx
      ? undefined
      : ensureIlluminatingFact(target, starName, kit.slugifyId, extraFacts, seenFactIds);

  // II.8.17 Tả Phụ + Hữu Bật đồng cung (Sửu/Mùi) hoặc cư–xung chiếu (Thìn/Tuất)
  if (clear) {
    const bothDirect = hasPalaceResident(palace, 'Tả Phụ') && hasPalaceResident(palace, 'Hữu Bật');
    const directOpp =
      Boolean(oppPalace) &&
      ((hasPalaceResident(palace, 'Tả Phụ') && hasPalaceResident(oppPalace!, 'Hữu Bật')) ||
        (hasPalaceResident(palace, 'Hữu Bật') && hasPalaceResident(oppPalace!, 'Tả Phụ')));
    if (bothDirect || directOpp) {
      const directStars = [
        ...(hasPalaceResident(palace, 'Tả Phụ') ? ['Tả Phụ'] : []),
        ...(hasPalaceResident(palace, 'Hữu Bật') ? ['Hữu Bật'] : []),
      ];
      const extraIds: string[] = [];
      let oppStar: string | null = null;
      if (!bothDirect && oppPalace) {
        oppStar = hasPalaceResident(palace, 'Tả Phụ') ? 'Hữu Bật' : 'Tả Phụ';
        const f = illumFact(oppPalace, oppStar);
        if (f) extraIds.push(f);
      }
      rules.push({
        ruleId: `TB-8.17-th-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.17',
        sourceId: 'TB-II.8.17',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.17',
        palace: 'Quan Lộc',
        term: 'Tả Phụ – Hữu Bật',
        conditionVi: bothDirect
          ? `Tả Phụ và Hữu Bật đồng cung trực tiếp tại Quan Lộc (${palace.branchVi})`
          : `Quan Lộc (${palace.branchVi}) có ${directStars.join(', ')} tọa thủ và ${oppStar} xung chiếu từ đối cung ${oppPalace!.palaceName} (${oppPalace!.branchVi})`,
        placementVi: bothDirect
          ? kit.describePalacePlacement(palace, directStars)
          : `${stripTrailingPeriod(kit.describePalacePlacement(palace, directStars))}; ${oppStar} xung chiếu từ đối cung ${oppPalace!.palaceName} (${oppPalace!.branchVi}).`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Tả Phụ và Hữu Bật đồng cung tại Quan Lộc (Sửu/Mùi) hoặc cư–xung chiếu (Thìn/Tuất) và sạch Tuần/Triệt/Kình/Kỵ',
        ),
        practicalCueVi: 'Chủ động xây dựng đội nhóm cộng tác và chia sẻ trách nhiệm rõ ràng để nhân rộng hiệu quả công việc.',
        meaningVi:
          'Bố cục sao mở ra dấu hiệu thuận về sự hỗ trợ của đồng nghiệp, cộng sự và khả năng phối hợp tập thể để giữ nhịp công việc ổn định. Đây là diễn ý tham khảo theo tổ hợp phụ tinh.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(pf, directStars, extraIds),
      });
    }
  }

  // II.8.20 Tam Kỳ Gia Hội (Khoa–Quyền–Lộc hội tam phương tứ chính Quan Lộc, >=1 cư trực tiếp)
  if (
    clear &&
    (hasPalaceResident(palace, 'Hóa Khoa') || hasPalaceResident(palace, 'Hóa Quyền') || hasPalaceResident(palace, 'Hóa Lộc'))
  ) {
    const pKhoa = findStarInIndices(palacesByBranch, tamPhuong, 'Hóa Khoa');
    const pQuyen = findStarInIndices(palacesByBranch, tamPhuong, 'Hóa Quyền');
    const pLoc = findStarInIndices(palacesByBranch, tamPhuong, 'Hóa Lộc');
    if (pKhoa && pQuyen && pLoc) {
      const directHoa = (['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'] as const).filter((h) => hasPalaceResident(palace, h));
      const hosts = [
        ...new Set(
          directHoa.map((h) => {
            const hit = [...palace.majorStars, ...palace.minorStars].find((s) => s.name === h || s.sihuaTransform === h);
            return hit?.name ?? h;
          }),
        ),
      ];
      const extraIds = [illumFact(pKhoa, 'Hóa Khoa'), illumFact(pQuyen, 'Hóa Quyền'), illumFact(pLoc, 'Hóa Lộc')].filter(
        (x): x is string => Boolean(x),
      );
      const remoteHoaDesc = (
        [
          [pKhoa, 'Hóa Khoa'],
          [pQuyen, 'Hóa Quyền'],
          [pLoc, 'Hóa Lộc'],
        ] as const
      )
        .filter(([tp]) => tp.branchIndex !== palace.branchIndex)
        .map(([tp, hn]) => `${hn} từ ${tp.palaceName} (${tp.branchVi})`);
      const allThreeDirect = remoteHoaDesc.length === 0;
      rules.push({
        ruleId: `TB-8.20-kql-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.20',
        sourceId: 'TB-II.8.20',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.20',
        palace: 'Quan Lộc',
        term: 'Khoa – Quyền – Lộc (Tam Kỳ)',
        conditionVi: allThreeDirect
          ? `Hóa Khoa, Hóa Quyền và Hóa Lộc đồng cung trực tiếp tại Quan Lộc (${palace.branchVi})`
          : `Quan Lộc (${palace.branchVi}) có ${directHoa.join(', ')} tọa thủ, hội chiếu tam phương tứ chính ${remoteHoaDesc.join(', ')}`,
        placementVi: allThreeDirect
          ? kit.describePalacePlacement(palace, hosts)
          : `${stripTrailingPeriod(kit.describePalacePlacement(palace, hosts))}; hội chiếu tam phương tứ chính: ${remoteHoaDesc.join(', ')}.`,
        flipConditionVi: kit.buildFlipCondition(
          'yêu cầu tối thiểu một hóa tinh cát cư trực tiếp tại Quan Lộc và đủ cả Khoa–Quyền–Lộc trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt/Kình/Kỵ',
        ),
        practicalCueVi: 'Phối hợp đồng bộ chuyên môn (Khoa), quyền chủ động thực thi (Quyền) và giá trị thương mại (Lộc) để tạo bước tiến bền vững.',
        meaningVi:
          'Vị thế sao xếp tổ hợp Khoa–Quyền–Lộc hội tại Quan Lộc là tín hiệu thuận nổi bật về uy tín nghề nghiệp, năng lực tổ chức và cơ hội phát triển lâu dài. Đây là diễn ý tham khảo, không bảo đảm chức vị.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(pf, hosts, extraIds),
      });
    }
  }

  // II.8.30 Lộc – Mã tại Quan Lộc
  if (
    clear &&
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    hasPalaceResident(palace, 'Thiên Mã') &&
    !hasPalaceResident(palace, 'Địa Không') &&
    !hasPalaceResident(palace, 'Địa Kiếp')
  ) {
    const pLt = findStarInIndices(palacesByBranch, tamPhuong, 'Lộc Tồn');
    const pHl = findStarInIndices(palacesByBranch, tamPhuong, 'Hóa Lộc');
    const pLoc = pLt ?? pHl;
    if (pLoc) {
      const locName = pLt ? 'Lộc Tồn' : 'Hóa Lộc';
      const localFocus = ['Thiên Mã'];
      const extraIds: string[] = [];
      const locIsDirect = pLoc.branchIndex === palace.branchIndex;
      if (locIsDirect) {
        const host = locName === 'Hóa Lộc'
          ? [...palace.majorStars, ...palace.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
          : 'Lộc Tồn';
        localFocus.push(host);
      } else {
        const f = illumFact(pLoc, locName);
        if (f) extraIds.push(f);
      }
      const locAspectRel = pLoc.branchIndex === oppIdx ? 'xung chiếu' : 'tam hợp chiếu';
      rules.push({
        ruleId: `TB-8.30-lm-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.30',
        sourceId: 'TB-II.8.30',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.30',
        palace: 'Quan Lộc',
        term: 'Lộc – Thiên Mã',
        conditionVi: locIsDirect
          ? `Thiên Mã và ${locName} đồng cung trực tiếp tại Quan Lộc (${palace.branchVi})`
          : `Thiên Mã tọa thủ Quan Lộc (${palace.branchVi}), hội chiếu ${locName} (${locAspectRel} từ ${pLoc.palaceName} ${pLoc.branchVi})`,
        placementVi: locIsDirect
          ? kit.describePalacePlacement(palace, [...new Set(localFocus)])
          : `${stripTrailingPeriod(kit.describePalacePlacement(palace, ['Thiên Mã']))}; ${locName} ${locAspectRel} từ ${pLoc.palaceName} (${pLoc.branchVi}).`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Quan Lộc (Tứ Sinh) hội Lộc Tồn/Hóa Lộc và sạch Tuần/Triệt/Kình/Kỵ/Địa Không/Địa Kiếp',
        ),
        practicalCueVi: 'Tận dụng các cơ hội công việc gắn với di chuyển, giao thương liên vùng hoặc mở rộng thị trường mới.',
        meaningVi:
          'Bố cục sao mở ra tổ hợp Lộc – Mã hội tại Quan Lộc thuận cho công việc năng động, mở rộng phạm vi hoạt động và tạo nguồn thu qua dịch chuyển, giao dịch. Đây là diễn ý tham khảo, không bảo đảm kết quả.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(pf, [...new Set(localFocus)], extraIds),
      });
    }
  }

  // II.8.33 Kình Dương cư trực tiếp Tứ Mộ (Đắc) + Thiên Mã ở tam hợp
  if (
    ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(palace.branchVi) &&
    !palace.tuanTrung &&
    !palace.trietLo &&
    !hasPalaceResident(palace, 'Hóa Kỵ') &&
    hasPalaceResident(palace, 'Kình Dương')
  ) {
    const pMa = findStarInIndices(palacesByBranch, trineIndices, 'Thiên Mã');
    if (pMa) {
      const f = illumFact(pMa, 'Thiên Mã');
      rules.push({
        ruleId: `TB-8.33-km-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.33',
        sourceId: 'TB-II.8.33',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.33',
        palace: 'Quan Lộc',
        term: 'Kình Dương – Thiên Mã',
        conditionVi: `Kình Dương (Đắc địa) tọa thủ Quan Lộc (${palace.branchVi}, Tứ Mộ), hội chiếu tam hợp Thiên Mã từ ${pMa.palaceName} (${pMa.branchVi})`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(palace, ['Kình Dương']))}; Thiên Mã tam hợp chiếu từ ${pMa.palaceName} (${pMa.branchVi}).`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Kình Dương cư trực tiếp tại Quan Lộc Tứ Mộ (Thìn/Tuất/Sửu/Mùi) và có Thiên Mã ở tam hợp; bị chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ',
          ['Kình Dương'],
        ),
        practicalCueVi: 'Hướng sự quyết liệt và sức bền hành động vào các lĩnh vực thực chiến, kỹ thuật hoặc điều hành dự án có nhịp độ cao.',
        meaningVi:
          'Bố cục sao mở ra tổ hợp Kình Dương Tứ Mộ hội Thiên Mã gợi thiên hướng quyết đoán, chịu được áp lực thực thi cao và phù hợp môi trường cạnh tranh rõ ràng. Đây là diễn ý tham khảo, không định sẵn ngành nghề.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(pf, ['Kình Dương'], f ? [f] : []),
      });
    }
  }

  // II.8.34 Tuế – Hổ – Phù + Xương – Khúc
  if (
    clear &&
    (hasPalaceResident(palace, 'Thái Tuế') || hasPalaceResident(palace, 'Bạch Hổ') || hasPalaceResident(palace, 'Quan Phù'))
  ) {
    const pX = findStarInIndices(palacesByBranch, tamPhuong, 'Văn Xương');
    const pK = findStarInIndices(palacesByBranch, tamPhuong, 'Văn Khúc');
    if (pX && pK) {
      const lead = hasPalaceResident(palace, 'Thái Tuế') ? 'Thái Tuế' : hasPalaceResident(palace, 'Bạch Hổ') ? 'Bạch Hổ' : 'Quan Phù';
      const localFocus = [lead];
      const extraIds: string[] = [];
      const remoteXk: string[] = [];
      for (const [tp, sn] of [[pX, 'Văn Xương'], [pK, 'Văn Khúc']] as const) {
        if (tp.branchIndex === palace.branchIndex) localFocus.push(sn);
        else {
          const f = illumFact(tp, sn);
          if (f) extraIds.push(f);
          remoteXk.push(`${sn} từ ${tp.palaceName} (${tp.branchVi})`);
        }
      }
      const remoteDetail = remoteXk.length > 0
        ? `bộ Tuế–Hổ–Phù tam hợp và ${remoteXk.join(', ')}`
        : 'bộ Tuế–Hổ–Phù tam hợp';
      rules.push({
        ruleId: `TB-8.34-thpxk-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.34',
        sourceId: 'TB-II.8.34',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.34',
        palace: 'Quan Lộc',
        term: 'Tuế Hổ Phù – Xương Khúc',
        conditionVi: `Quan Lộc (${palace.branchVi}) có ${[...new Set(localFocus)].join(', ')} tọa thủ, hội chiếu tam phương tứ chính ${remoteDetail}`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(palace, [...new Set(localFocus)]))}; hội chiếu tam phương tứ chính: ${remoteDetail}.`,
        flipConditionVi: kit.buildFlipCondition(
          'yêu cầu Quan Lộc thuộc tam hợp Tuế–Hổ–Phù và hội đủ cả Văn Xương lẫn Văn Khúc trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt/Kình/Kỵ',
        ),
        practicalCueVi: 'Khai thác thế mạnh lập luận chặt chẽ, tuân thủ quy chuẩn và năng lực diễn đạt trong công việc pháp lý, quản trị hoặc chuyên môn.',
        meaningVi:
          'Bố cục sao mở ra tổ hợp Tuế–Hổ–Phù hội Xương–Khúc tại Quan Lộc nổi bật khả năng lý luận sắc sảo, trình bày mạch lạc và thái độ làm việc chuẩn mực. Đây là diễn ý tham khảo theo tổ hợp phụ tinh.',
        direction: 'steady',
        status: 'matched',
        factIds: factIdsFor(pf, [...new Set(localFocus)], extraIds),
      });
    }
  }

  // II.8.38 Binh – Hình – Tướng – Ấn hội tam phương tứ chính Quan Lộc
  if (
    !palace.tuanTrung &&
    !palace.trietLo &&
    !hasPalaceResident(palace, 'Hóa Kỵ') &&
    ((hasPalaceResident(palace, 'Phục Binh') && Boolean(oppPalace && hasPalaceResident(oppPalace, 'Tướng Quân'))) ||
      (hasPalaceResident(palace, 'Tướng Quân') && Boolean(oppPalace && hasPalaceResident(oppPalace, 'Phục Binh'))))
  ) {
    const pAn = findStarInIndices(palacesByBranch, tamPhuong, 'Quốc Ấn');
    const pHinh = findStarInIndices(palacesByBranch, tamPhuong, 'Thiên Hình');
    if (pAn && pHinh) {
      const lead = hasPalaceResident(palace, 'Tướng Quân') ? 'Tướng Quân' : 'Phục Binh';
      const oppStar = lead === 'Tướng Quân' ? 'Phục Binh' : 'Tướng Quân';
      const localFocus = [lead];
      const extraIds: string[] = [];
      const remoteParts: string[] = [];
      if (oppPalace) {
        const f = illumFact(oppPalace, oppStar);
        if (f) extraIds.push(f);
        remoteParts.push(`${oppStar} xung chiếu từ đối cung ${oppPalace.palaceName} (${oppPalace.branchVi})`);
      }
      for (const [tp, sn] of [[pAn, 'Quốc Ấn'], [pHinh, 'Thiên Hình']] as const) {
        if (tp.branchIndex === palace.branchIndex) localFocus.push(sn);
        else {
          const f = illumFact(tp, sn);
          if (f) extraIds.push(f);
          remoteParts.push(`${sn} từ ${tp.palaceName} (${tp.branchVi})`);
        }
      }
      rules.push({
        ruleId: `TB-8.38-bhta-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.38',
        sourceId: 'TB-II.8.38',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.38',
        palace: 'Quan Lộc',
        term: 'Binh – Hình – Tướng – Ấn',
        conditionVi: `Quan Lộc (${palace.branchVi}) có ${[...new Set(localFocus)].join(', ')} tọa thủ, hội chiếu bộ Phục Binh – Thiên Hình – Tướng Quân – Quốc Ấn (${remoteParts.join(', ')})`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(palace, [...new Set(localFocus)]))}; hội chiếu tam phương tứ chính: ${remoteParts.join(', ')}.`,
        flipConditionVi: kit.buildFlipCondition(
          'yêu cầu trục Phục Binh – Tướng Quân tại Quan Lộc – đối cung đồng thời hội đủ Quốc Ấn và Thiên Hình trong tam phương tứ chính; chặn khi gặp Tuần/Triệt/Hóa Kỵ',
          ['Kình Dương'],
        ),
        practicalCueVi: 'Phù hợp môi trường đề cao phép tắc hành sự, điều hành nhân lực và trách nhiệm quản trị chặt chẽ.',
        meaningVi:
          'Bố cục sao mở ra bộ Binh–Hình–Tướng–Ấn hội tại Quan Lộc gắn với tác phong kỷ luật, năng lực tổ chức và điều hành hệ thống có nguyên tắc rõ ràng. Đây là diễn ý tham khảo, không bảo đảm chức vụ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(pf, [...new Set(localFocus)], extraIds),
      });
    }
  }

  // II.8.40 Hình – Riêu – Y hội tam hợp Quan Lộc
  if (clear) {
    const pHinhTrine = findStarInIndices(palacesByBranch, trineIndices, 'Thiên Hình');
    const pRieuYTrine = trinePalaces.find((p) => hasPalaceResident(p, 'Thiên Riêu') && hasPalaceResident(p, 'Thiên Y'));
    const caseRieuYDirect = hasPalaceResident(palace, 'Thiên Riêu') && hasPalaceResident(palace, 'Thiên Y') && Boolean(pHinhTrine);
    const caseHinhDirect = hasPalaceResident(palace, 'Thiên Hình') && Boolean(pRieuYTrine);
    if (caseRieuYDirect || caseHinhDirect) {
      const directStars = caseRieuYDirect ? ['Thiên Riêu', 'Thiên Y'] : ['Thiên Hình'];
      const convergingDesc = caseRieuYDirect
        ? `Thiên Hình từ cung tam hợp ${pHinhTrine!.palaceName} (${pHinhTrine!.branchVi})`
        : `Thiên Riêu – Thiên Y từ cung tam hợp ${pRieuYTrine!.palaceName} (${pRieuYTrine!.branchVi})`;
      const extraIds = caseRieuYDirect
        ? [illumFact(pHinhTrine!, 'Thiên Hình')].filter((x): x is string => Boolean(x))
        : [illumFact(pRieuYTrine!, 'Thiên Riêu'), illumFact(pRieuYTrine!, 'Thiên Y')].filter((x): x is string => Boolean(x));
      rules.push({
        ruleId: `TB-8.40-hry-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.40',
        sourceId: 'TB-II.8.40',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.40',
        palace: 'Quan Lộc',
        term: 'Hình – Riêu – Y',
        conditionVi: `${directStars.join(' – ')} tọa thủ Quan Lộc (${palace.branchVi}), hội chiếu tam hợp ${convergingDesc}`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(palace, directStars))}; hội chiếu tam hợp ${convergingDesc}.`,
        flipConditionVi: kit.buildFlipCondition(
          'áp dụng theo thế hội tam hợp thực tế (Riêu+Y đồng cung trực tiếp hội Hình tam hợp, hoặc Hình trực tiếp hội Riêu+Y tam hợp); bị chặn khi gặp Tuần/Triệt/Kình/Kỵ',
        ),
        practicalCueVi: 'Có thể tham khảo các mảng công việc đòi hỏi sự tỉ mỉ, chăm sóc, kỹ thuật chuyên sâu hoặc nghiên cứu ứng dụng.',
        meaningVi:
          `${directStars.join(' – ')} tọa thủ Quan Lộc (${palace.branchVi}), hội chiếu ${convergingDesc}; bộ Hình–Riêu–Y gắn với sự tỉ mỉ, kiên nhẫn nghiên cứu chuyên môn và các lĩnh vực chăm sóc hoặc kỹ nghệ. Đây là gợi mở tham khảo, không chọn nghề thay bạn.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(pf, directStars, extraIds),
      });
    }
  }

  // II.8.41 Thiên Mã + Hỏa Tinh & Linh Tinh
  if (
    !palace.tuanTrung &&
    !palace.trietLo &&
    !hasPalaceResident(palace, 'Hóa Kỵ') &&
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    hasPalaceResident(palace, 'Thiên Mã')
  ) {
    const pHoa = findStarInIndices(palacesByBranch, tamPhuong, 'Hỏa Tinh');
    const pLinh = findStarInIndices(palacesByBranch, tamPhuong, 'Linh Tinh');
    if (pHoa && pLinh) {
      const localFocus = ['Thiên Mã'];
      const extraIds: string[] = [];
      const remoteHl: string[] = [];
      for (const [tp, sn] of [[pHoa, 'Hỏa Tinh'], [pLinh, 'Linh Tinh']] as const) {
        if (tp.branchIndex === palace.branchIndex) localFocus.push(sn);
        else {
          const f = illumFact(tp, sn);
          if (f) extraIds.push(f);
          remoteHl.push(`${sn} từ ${tp.palaceName} (${tp.branchVi})`);
        }
      }
      const allDirect = remoteHl.length === 0;
      rules.push({
        ruleId: `TB-8.41-mhl-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.8.41',
        sourceId: 'TB-II.8.41',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.41',
        palace: 'Quan Lộc',
        term: 'Thiên Mã – Hỏa Tinh – Linh Tinh',
        conditionVi: allDirect
          ? `Thiên Mã, Hỏa Tinh và Linh Tinh đồng cung trực tiếp tại Quan Lộc (${palace.branchVi})`
          : `${[...new Set(localFocus)].join(', ')} tọa thủ Quan Lộc (${palace.branchVi}), hội chiếu tam phương tứ chính ${remoteHl.join(', ')}`,
        placementVi: allDirect
          ? kit.describePalacePlacement(palace, [...new Set(localFocus)])
          : `${stripTrailingPeriod(kit.describePalacePlacement(palace, [...new Set(localFocus)]))}; hội chiếu tam phương tứ chính: ${remoteHl.join(', ')}.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Quan Lộc (Tứ Sinh) và hội đủ cả Hỏa Tinh lẫn Linh Tinh trong tam phương tứ chính; bị chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ',
          ['Kình Dương'],
        ),
        practicalCueVi: 'Đặt nhịp nghỉ hợp lý và chia mốc công việc rõ ràng khi theo đuổi môi trường năng động, cường độ cao.',
        meaningVi:
          'Bố cục sao mở ra tổ hợp Thiên Mã hội Hỏa–Linh tại Quan Lộc mang sắc thái cơ động cao, nhịp làm việc nhanh và thiên về các vai trò thực thi ngoài hiện trường hoặc thay đổi bối cảnh thường xuyên. Đây là diễn ý tham khảo.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(pf, [...new Set(localFocus)], extraIds),
      });
    }
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

export function extractExpandedPhuTheRules(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  pf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();
  const majors = palace.majorStars;
  const majorNames = new Set(majors.map((s) => s.name));
  const clear = isPalaceClear(palace);

  // 1. Extra single major-star Phu Thê rules (+2: 14.3 Dậu/Tỵ)
  if (clear && !palace.voChinhDieu && majors.length === 1) {
    const res = majors[0]!;
    const brVi = kit.formatBrightnessVi(res.brightness);
    if (brVi) {
      const spec = EXTRA_SINGLE_SPECS.find(
        (r) =>
          r.palace === 'Phu Thê' &&
          r.star === res.name &&
          r.branches.includes(palace.branchVi) &&
          r.brightnesses.includes(brVi),
      );
      if (spec) {
        extraAllowedSourceIds.push(`TB-II.${spec.brightnessRef}`);
        rules.push({
          ruleId: `TB-II.${spec.section}-${kit.slugifyId(spec.star)}-${kit.slugifyId(palace.branchVi)}-${kit.slugifyId(brVi)}`,
          system: 'tuvi-nam-phai',
          section: `II.${spec.section}`,
          sourceId: `TB-II.${spec.section}`,
          sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${spec.section}; đối chiếu độ ${brVi} tại mục ${spec.brightnessRef}`,
          palace: 'Phu Thê',
          term: spec.star,
          conditionVi: `${spec.star} đơn thủ tại ${palace.branchVi}, độ ${brVi}`,
          placementVi: kit.describePalacePlacement(palace, [spec.star]),
          flipConditionVi: kit.buildFlipCondition(spec.flipDetail),
          practicalCueVi: spec.practicalCue(palace.branchVi),
          meaningVi: spec.meaning,
          direction: spec.direction,
          status: 'matched',
          factIds: factIdsFor(pf, [spec.star]),
        });
      }
    }
  }

  // 2. Extra direct major-star pairs in Phu Thê (+13)
  if (clear && !palace.voChinhDieu && majors.length === 2) {
    const pair = EXTRA_PAIR_SPECS.find(
      (r) =>
        r.palace === 'Phu Thê' &&
        r.branches.includes(palace.branchVi) &&
        majorNames.has(r.stars[0]) &&
        majorNames.has(r.stars[1]),
    );
    if (pair) {
      rules.push({
        ruleId: `TB-II.${pair.section}-${kit.slugifyId(pair.stars[0])}-${kit.slugifyId(pair.stars[1])}-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: `II.${pair.section}`,
        sourceId: `TB-II.${pair.section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần II mục ${pair.section}`,
        palace: 'Phu Thê',
        term: `${pair.stars[0]} – ${pair.stars[1]}`,
        conditionVi: `${pair.stars[0]} và ${pair.stars[1]} đồng cung tại ${palace.branchVi}`,
        placementVi: kit.describePalacePlacement(palace, pair.stars),
        flipConditionVi: kit.buildFlipCondition(pair.flipDetail),
        practicalCueVi: pair.practicalCue,
        meaningVi: pair.meaning,
        direction: pair.direction,
        status: 'matched',
        factIds: factIdsFor(pf, pair.stars),
      });
    }
  }

  // 3. II.14.36 Cự Môn – Hỏa Tinh – Linh Tinh (tam phương tứ chính)
  if (!palace.voChinhDieu && !palace.tuanTrung && !palace.trietLo && majorNames.has('Cự Môn')) {
    const idx = palace.branchIndex;
    const tpIndices = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
    const hoaPalace = findStarInIndices(palacesByBranch, tpIndices, 'Hỏa Tinh');
    const linhPalace = findStarInIndices(palacesByBranch, tpIndices, 'Linh Tinh');
    if (hoaPalace && linhPalace) {
      const extraIds: string[] = [];
      const remoteParts: string[] = [];
      if (hoaPalace.branchIndex !== idx) {
        extraIds.push(ensureIlluminatingFact(hoaPalace, 'Hỏa Tinh', kit.slugifyId, extraFacts, seenFactIds));
        remoteParts.push(`Hỏa Tinh từ ${hoaPalace.palaceName} (${hoaPalace.branchVi})`);
      }
      if (linhPalace.branchIndex !== idx) {
        extraIds.push(ensureIlluminatingFact(linhPalace, 'Linh Tinh', kit.slugifyId, extraFacts, seenFactIds));
        remoteParts.push(`Linh Tinh từ ${linhPalace.palaceName} (${linhPalace.branchVi})`);
      }
      const localStars = [
        'Cự Môn',
        ...(hoaPalace.branchIndex === idx ? ['Hỏa Tinh'] : []),
        ...(linhPalace.branchIndex === idx ? ['Linh Tinh'] : []),
      ];
      const allDirect = remoteParts.length === 0;
      rules.push({
        ruleId: `TB-II.14.36-cu-mon-hoa-linh-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.14.36',
        sourceId: 'TB-II.14.36',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.36',
        palace: 'Phu Thê',
        term: 'Cự Môn – Hỏa Tinh – Linh Tinh',
        conditionVi: allDirect
          ? `Cự Môn, Hỏa Tinh và Linh Tinh đồng cung trực tiếp tại Phu Thê (${palace.branchVi})`
          : `${localStars.join(', ')} tọa thủ Phu Thê (${palace.branchVi}), hội chiếu tam phương tứ chính ${remoteParts.join(', ')}`,
        placementVi: allDirect
          ? kit.describePalacePlacement(palace, localStars)
          : `${stripTrailingPeriod(kit.describePalacePlacement(palace, localStars))}; hội chiếu tam phương tứ chính: ${remoteParts.join(', ')}.`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: cần Cự Môn cư trực tiếp tại Phu Thê và hội đủ cả Hỏa Tinh lẫn Linh Tinh (đồng cung hoặc tam phương tứ chính); thiếu một sao hoặc gặp Tuần/Triệt, sao mượn, thiếu giờ sinh hoặc đổi phái thì không giữ nhánh này.',
        practicalCueVi: 'Làm rõ tiêu chí cốt lõi về sự đồng điệu giá trị sống thay vì bị cuốn vào nhiều lựa chọn vội vã.',
        meaningVi:
          'Bố cục sao gợi mở rằng dù có nhiều cơ hội gặp gỡ hoặc được giới thiệu nhưng vẫn chậm tìm thấy người thật sự đồng điệu để đi đường dài. Đây là điểm tham khảo, không ấn định khó lập gia đình.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(
          pf,
          ['Cự Môn', ...(hoaPalace.branchIndex === idx ? ['Hỏa Tinh'] : []), ...(linhPalace.branchIndex === idx ? ['Linh Tinh'] : [])],
          extraIds,
        ),
      });
    }
  }

  // 4. II.14.48 Hóa Lộc – Thiên Mã – Thanh Long đồng cung Phu Thê (Tứ Sinh)
  if (
    clear &&
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    hasPalaceResident(palace, 'Thiên Mã') &&
    hasPalaceResident(palace, 'Thanh Long') &&
    hasPalaceResident(palace, 'Hóa Lộc')
  ) {
    const locHost = [...palace.majorStars, ...palace.minorStars].find(
      (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
    );
    rules.push({
      ruleId: `TB-II.14.48-hoa-loc-thien-ma-thanh-long-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.14.48',
      sourceId: 'TB-II.14.48',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 14.48',
      palace: 'Phu Thê',
      term: 'Hóa Lộc – Thiên Mã – Thanh Long',
      conditionVi: `Hóa Lộc, Thiên Mã và Thanh Long đồng cung trực tiếp tại ${palace.branchVi}`,
      placementVi: kit.describePalacePlacement(palace, ['Thiên Mã', 'Thanh Long']),
      flipConditionVi: kit.buildFlipCondition(
        'Thanh Long luôn cách Lộc Tồn 2 cung trong vòng Bác Sỹ nên chỉ Hóa Lộc đồng cung trực tiếp được với cả Thiên Mã và Thanh Long tại Tứ Sinh (Dần/Thân/Tỵ/Hợi)',
      ),
      practicalCueVi: 'Cởi mở với những cơ hội kết nối từ môi trường học tập, công việc hoặc hành trình ngoài không gian quen thuộc.',
      meaningVi:
        'Bố cục sao mở ra dấu hiệu thuận cho duyên gặp gỡ ở môi trường xa, quá trình tiến tới gắn bó tương đối nhẹ nhàng và hòa thuận. Đây là hướng tham khảo theo điều kiện sao, không bảo đảm tài chính hay hôn nhân.',
      direction: 'steady',
      status: 'matched',
      factIds: factIdsFor(pf, [locHost?.name ?? 'Hóa Lộc', 'Thiên Mã', 'Thanh Long']),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

// ===========================================================================
// 5. THEO NĂM (22 new III.3.2.* rules — III.3.2.16–18 STRICTLY ABSENT!)
// ===========================================================================

interface AnnualMajorSpec {
  readonly star: string;
  readonly section: string;
  readonly brRef: string;
  readonly branches: readonly string[];
  readonly brightnessMode: 'bright' | 'dim' | 'any';
  readonly extraBlockers?: readonly string[];
  readonly requireEmptyTamKhong?: boolean;
  readonly direction: IndependentDirection;
  readonly meaning: (palace: TopicPalaceInput) => string;
  readonly cue: string;
  readonly flip: string;
}

const ANNUAL_MAJOR_SPECS: readonly AnnualMajorSpec[] = [
  {
    star: 'Thiên Đồng',
    section: 'III.3.2.3',
    brRef: '3.3',
    branches: ['Dần', 'Thân', 'Tý', 'Mão', 'Tỵ', 'Hợi'],
    brightnessMode: 'bright',
    direction: 'steady',
    meaning: (p) =>
      `Thiên Đồng (Nam Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh hay Tuần Triệt đồng cung: mở ra dấu hiệu thay đổi nhịp sắp xếp theo chiều hanh thông cho ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả.`,
    cue: 'Chủ động chuẩn bị cho một nhịp dịch chuyển hoặc làm mới môi trường sống/làm việc, đặc biệt chú ý giai đoạn nửa sau của chu kỳ hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Đồng ở vị trí sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Hóa Kỵ, Tuần/Triệt; nếu Thiên Đồng rơi Hãm (Ngọ/Dậu/Thìn/Tuất/Sửu/Mùi) thì chuyển sang nhịp trước thuận sau trắc trở; Nam Đẩu tinh thường rõ nét hơn về nửa sau giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Đồng',
    section: 'III.3.2.3',
    brRef: '3.3',
    branches: ['Ngọ', 'Dậu', 'Thìn', 'Tuất', 'Sửu', 'Mùi'],
    brightnessMode: 'dim',
    direction: 'friction',
    meaning: (p) =>
      `Thiên Đồng (Nam Đẩu tinh) ở vị trí Hãm tại cung ${p.palaceName} (${p.branchVi}): cần lưu ý vẫn có dấu hiệu thay đổi sắp xếp nhưng dễ theo nhịp ban đầu thuận lợi về sau gặp vướng mắc, đòi hỏi thận trọng về thủ tục lẫn chi tiêu gắn với ${annualPalaceDomainVi(p.palaceName)}. Đây là góc nhìn thận trọng tham khảo, không dự báo thất bại hay mất chức.`,
    cue: 'Khi thay đổi công việc hoặc kế hoạch trong giai đoạn này, nên kiểm tra kỹ hợp đồng, dòng tiền dự phòng và không vội cam kết lớn ở nửa sau chu kỳ.',
    flip: 'Điều kiện làm đổi lời luận: khác hẳn Thiên Đồng ở vị trí sáng (Miếu/Vượng/Đắc); nếu cung nhập hạn có thêm sát tinh, Hóa Kỵ hoặc Tuần/Triệt thì nhánh luận này không áp dụng; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Vũ Khúc',
    section: 'III.3.2.4',
    brRef: '3.4',
    branches: ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Dần', 'Thân', 'Tý', 'Ngọ', 'Mão', 'Dậu'],
    brightnessMode: 'bright',
    direction: 'steady',
    meaning: (p) =>
      `Vũ Khúc (Bắc Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh hay Tuần Triệt đồng cung: mở ra tín hiệu thuận về hiệu quả thực thi và tích lũy cho ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa đầu giai đoạn. Đây là diễn ý tham khảo, không bảo đảm thu nhập.`,
    cue: 'Ưu tiên triển khai các mục tiêu tài chính, thương mại hoặc đầu việc cần tính kỷ luật ngay từ nửa đầu giai đoạn nhập hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Vũ Khúc sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt; nhánh Vũ Khúc Hãm tại Tỵ/Hợi bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Bắc Đẩu tinh thường rõ nét hơn về nửa đầu giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thái Dương',
    section: 'III.3.2.5',
    brRef: '3.5',
    branches: ['Tỵ', 'Ngọ', 'Dần', 'Mão', 'Thìn', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Long Trì', 'Thanh Long', 'Thiên Riêu'],
    direction: 'steady',
    meaning: (p) =>
      `Thái Dương (Nam Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh xung phá đồng cung: mở ra dấu hiệu thuận để củng cố uy tín và tạo đà phát triển cho ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả.`,
    cue: 'Tận dụng lợi thế minh bạch, chủ động chia sẻ năng lực và mở rộng mạng lưới công việc, đặc biệt chú trọng giai đoạn nửa sau của chu kỳ hạn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thái Dương sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt, Long Trì, Thanh Long, Thiên Riêu; nhánh Thái Dương Hãm (Thân/Dậu/Tuất/Hợi/Tý) bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Nam Đẩu tinh rõ hơn nửa sau giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Cơ',
    section: 'III.3.2.6',
    brRef: '3.6',
    branches: ['Thìn', 'Tuất', 'Mão', 'Dậu', 'Tỵ', 'Thân', 'Tý', 'Ngọ', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Thương', 'Thiên Sứ', 'Tang Môn', 'Thiên Khốc', 'Thiên Hư', 'Quả Tú'],
    direction: 'steady',
    meaning: (p) =>
      `Thiên Cơ (Nam Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh xung phá đồng cung: mở ra dấu hiệu thuận cho việc lập kế hoạch, điều phối và gặp người cố vấn cho ${annualPalaceDomainVi(p.palaceName)}, nổi bật hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả.`,
    cue: 'Chú trọng kế hoạch tổ chức, tối ưu quy trình hoặc mở rộng hợp tác thương mại, đồng thời tận dụng sự cố vấn từ người có kinh nghiệm.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Cơ sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt, Thiên Thương, Thiên Sứ, Tang Môn, Thiên Khốc, Thiên Hư, Quả Tú; nhánh Thiên Cơ Hãm (Dần/Hợi) bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Nam Đẩu tinh rõ hơn nửa sau giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Phủ',
    section: 'III.3.2.7',
    brRef: '3.7',
    branches: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
    brightnessMode: 'any',
    extraBlockers: ['Thiên Không'],
    requireEmptyTamKhong: true,
    direction: 'steady',
    meaning: (p) =>
      `Thiên Phủ (Nam Đẩu tinh) tại cung ${p.palaceName} (${p.branchVi}) không vướng Tam Không và sát tinh cản phá: ví như kho tài lộc vững nền, thuận cho việc tích lũy và củng cố ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm tài sản.`,
    cue: 'Tập trung tích lũy bền vững, giữ kỷ luật ngân sách và xây dựng nền tảng dài hạn theo đúng chủ đề cung hạn.',
    flip: 'Điều kiện làm đổi lời luận: Thiên Phủ không có Hãm địa nhưng điều kiện cốt lõi là xa lánh Tam Không (Tuần, Triệt, Địa Không, Thiên Không); nếu cung nhập hạn gặp bất kỳ sao Không nào hoặc sát tinh thì chiều thuận giảm lực rõ rệt; Nam Đẩu tinh rõ nét hơn về nửa sau giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thái Âm',
    section: 'III.3.2.8',
    brRef: '3.8',
    branches: ['Dậu', 'Tuất', 'Hợi', 'Thân', 'Tý', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    extraBlockers: ['Long Trì', 'Thiên Hình'],
    direction: 'steady',
    meaning: (p) =>
      `Thái Âm (Bắc Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh hay Tuần Triệt đồng cung: mở ra dấu hiệu thuận cho tích lũy, sự êm ấm và uy tín gắn với ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa đầu giai đoạn. Đây là diễn ý tham khảo, không bảo đảm mua tậu hay hỉ sự.`,
    cue: 'Có thể tận dụng nửa đầu giai đoạn để rà soát kế hoạch tài chính, sắp xếp chỗ ở hoặc vun đắp chuyện gia đình.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thái Âm sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Long Trì, Thiên Hình, Tuần/Triệt; nhánh Thái Âm Hãm (Dần/Mão/Thìn/Tỵ/Ngọ) bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Bắc Đẩu tinh rõ nét hơn về nửa đầu giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Tham Lang',
    section: 'III.3.2.9',
    brRef: '3.9',
    branches: ['Sửu', 'Mùi', 'Thìn', 'Tuất', 'Dần', 'Thân'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Riêu', 'Bạch Hổ'],
    direction: 'steady',
    meaning: (p) => {
      const tuMoNote = ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(p.branchVi)
        ? ` — đắc thêm thế Tứ Mộ tại chi ${p.branchVi}`
        : '';
      return `Tham Lang (Bắc Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh xung phá đồng cung: mở ra dấu hiệu thuận cho cơ hội mới và tiến độ gắn với ${annualPalaceDomainVi(p.palaceName)}${tuMoNote}, rõ nét hơn về nửa đầu giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả.`;
    },
    cue: 'Chủ động nắm bắt cơ hội giao tiếp hoặc mở rộng đầu việc trong nửa đầu chu kỳ, đi kèm kiểm soát rủi ro và kỷ luật cá nhân rõ ràng.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Tham Lang sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Thiên Riêu, Bạch Hổ, Tuần/Triệt; nhánh Tham Lang Hãm bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Cự Môn',
    section: 'III.3.2.10',
    brRef: '3.10',
    branches: ['Mão', 'Dậu', 'Tý', 'Ngọ', 'Dần', 'Thân', 'Hợi'],
    brightnessMode: 'bright',
    extraBlockers: ['Tang Môn'],
    direction: 'steady',
    meaning: (p) => {
      const hoiLoc =
        p.branchVi === 'Hợi' && (hasPalaceResident(p, 'Lộc Tồn') || hasPalaceResident(p, 'Hóa Lộc'))
          ? ' Riêng tại chi Hợi gặp Lộc, cần lưu ý thêm nên giữ mục tiêu thực tế thay vì ôm đồm quá sức.'
          : '';
      return `Cự Môn (Bắc Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh hay Tuần Triệt đồng cung: mở ra dấu hiệu thuận cho khả năng trình bày, thuyết phục và triển khai kế hoạch gắn với ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa đầu giai đoạn.${hoiLoc} Đây là diễn ý tham khảo, không bảo đảm kết quả.`;
    },
    cue: 'Phát huy thế mạnh lập luận, thương lượng và trình bày minh bạch trong nửa đầu giai đoạn; riêng nếu nhập hạn tại Hợi có Lộc thì nên chia nhỏ mốc mục tiêu để tránh quá tải.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Cự Môn sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tang Môn, Tuần/Triệt; nhánh Cự Môn Hãm (Thìn/Tuất/Sửu/Mùi/Tỵ) bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Thiên Lương',
    section: 'III.3.2.12',
    brRef: '3.12',
    branches: ['Ngọ', 'Thìn', 'Tuất', 'Tý', 'Mão', 'Dần', 'Thân', 'Sửu', 'Mùi'],
    brightnessMode: 'bright',
    direction: 'steady',
    meaning: (p) =>
      `Thiên Lương (Nam Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh hay Tuần Triệt đồng cung: mở ra tính chất che chở, giảm nhẹ vướng mắc và dễ gặp người cố vấn hỗ trợ cho ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa sau giai đoạn. Đây là diễn ý tham khảo, không bảo đảm tránh mọi rủi ro.`,
    cue: 'Duy trì cách làm việc chuẩn mực, thiện chí và chủ động nhờ sự cố vấn từ người có kinh nghiệm khi xử lý điểm nghẽn.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thiên Lương sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Tuần/Triệt; nhánh Hãm bị chặn theo nguyên tắc phân tách vị trí Hãm; Nam Đẩu tinh rõ hơn nửa sau giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
  {
    star: 'Phá Quân',
    section: 'III.3.2.14',
    brRef: '3.14',
    branches: ['Tý', 'Ngọ', 'Sửu', 'Mùi', 'Thìn', 'Tuất'],
    brightnessMode: 'bright',
    extraBlockers: ['Thiên Hình', 'Thái Tuế', 'Quả Tú', 'Phục Binh', 'Thiên Riêu'],
    direction: 'steady',
    meaning: (p) =>
      `Phá Quân (Bắc Đẩu tinh) ở vị trí sáng tại cung ${p.palaceName} (${p.branchVi}), không vướng sát tinh xung phá đồng cung: mở ra dấu hiệu thuận cho sự đổi mới phương án và cải tổ ${annualPalaceDomainVi(p.palaceName)}, rõ nét hơn về nửa đầu giai đoạn. Đây là diễn ý tham khảo, không bảo đảm kết quả.`,
    cue: 'Phù hợp để chủ động cải tổ phương án cũ hoặc tạo bước ngoặt công việc trong nửa đầu chu kỳ, đi kèm phương án dự phòng rõ ràng.',
    flip: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Phá Quân sáng (Miếu/Vượng/Đắc) và sạch sát tinh, Thiên Hình, Thái Tuế, Quả Tú, Phục Binh, Thiên Riêu, Tuần/Triệt; nhánh Phá Quân Hãm bị chặn khi có sao xung phá hoặc rơi vị trí Hãm; Bắc Đẩu tinh rõ hơn nửa đầu giai đoạn; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
  },
];

export function extractExpandedAnnualRulesForTarget(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
  pf: PalaceFactsBundle,
  scopeLabelVi: string,
  scopeSlug: string,
  scopeFactId: string,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  const idx = palace.branchIndex;
  const opp = [(idx + 6) % 12];
  const tamHop = [(idx + 4) % 12, (idx + 8) % 12];
  const tamPhuong = [idx, (idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];

  // 1. Major-star Part III rules (strictly direct-resident — NEVER on VCD!)
  if (!palace.voChinhDieu) {
    // III.3.2.1 Tử Vi (Khôi–Việt tam phương vs giảm lực Tỵ/Hợi/Mão/Dậu)
    const tv = palace.majorStars.find((s) => s.name === 'Tử Vi');
    if (tv && !hasPalaceResident(palace, 'Thiên Không')) {
      const khoiPalace = findStarInIndices(palacesByBranch, tamPhuong, 'Thiên Khôi');
      const vietPalace = findStarInIndices(palacesByBranch, tamPhuong, 'Thiên Việt');
      const brVi = kit.formatBrightnessVi(tv.brightness);
      if (khoiPalace && vietPalace && isTamPhuongClearOfSatAndKhong(palace, palacesByBranch, ['Thiên Không'])) {
        const extraIds = [scopeFactId];
        const remoteKv: string[] = [];
        const localKv = ['Tử Vi'];
        if (khoiPalace.branchIndex !== idx) {
          extraIds.push(ensureIlluminatingFact(khoiPalace, 'Thiên Khôi', kit.slugifyId, extraFacts, seenFactIds));
          remoteKv.push(`Thiên Khôi từ ${khoiPalace.palaceName} (${khoiPalace.branchVi})`);
        } else {
          localKv.push('Thiên Khôi');
        }
        if (vietPalace.branchIndex !== idx) {
          extraIds.push(ensureIlluminatingFact(vietPalace, 'Thiên Việt', kit.slugifyId, extraFacts, seenFactIds));
          remoteKv.push(`Thiên Việt từ ${vietPalace.palaceName} (${vietPalace.branchVi})`);
        } else {
          localKv.push('Thiên Việt');
        }
        extraAllowedSourceIds.push('TB-III.2.1', 'TB-III.3.1', 'TB-II.3.1');
        rules.push({
          ruleId: `TB-III.3.2.1-${scopeSlug}-tu-vi-khoi-viet-${kit.slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'III.3.2.1',
          sourceId: 'TB-III.3.2.1',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.1, 2.1 và 3.1; đối chiếu phần II mục 3.1',
          palace: palace.palaceName,
          term: 'Tử Vi – Khôi Việt',
          conditionVi: remoteKv.length > 0
            ? `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${localKv.join(', ')} tọa thủ, hội chiếu ${remoteKv.join(', ')}`
            : `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Tử Vi, Thiên Khôi và Thiên Việt đồng cung`,
          placementVi: remoteKv.length > 0
            ? `${scopeLabelVi} — ${stripTrailingPeriod(kit.describePalacePlacement(palace, localKv))}; hội chiếu tam phương tứ chính: ${remoteKv.join(', ')}.`
            : `${scopeLabelVi} — ${kit.describePalacePlacement(palace, localKv)}`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: cần Tử Vi cư trực tiếp cung nhập hạn và hội đủ Thiên Khôi, Thiên Việt ở tam phương tứ chính; nếu thiếu một sao, rơi vào cung gặp Tam Không/Kình/Đà/Kiếp/Kỵ hoặc Tuần/Triệt thì nhánh luận này không áp dụng; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi:
            'Có thể chủ động chuẩn bị hồ sơ năng lực, kết nối quý nhân chuyên môn và tranh thủ các mốc đàm phán quan trọng trong phạm vi cung nhập hạn.',
          meaningVi:
            'Tử Vi nhập hạn hội hợp Thiên Khôi và Thiên Việt, sạch sát tinh và Tuần/Triệt: thế sao mở ra dấu hiệu thuận cho việc tạo dựng uy tín và giữ lợi thế khi xử lý cạnh tranh hoặc thương lượng trong phạm vi cung nhập hạn. Đây là diễn ý tham khảo, không bảo đảm kết quả thắng lợi.',
          direction: 'steady',
          status: 'matched',
          factIds: factIdsFor(
            pf,
            ['Tử Vi', ...(khoiPalace.branchIndex === idx ? ['Thiên Khôi'] : []), ...(vietPalace.branchIndex === idx ? ['Thiên Việt'] : [])],
            extraIds,
          ),
        });
      } else if (['Tỵ', 'Hợi', 'Mão', 'Dậu'].includes(palace.branchVi)) {
        extraAllowedSourceIds.push('TB-III.2.1', 'TB-III.3.1', 'TB-II.3.1');
        rules.push({
          ruleId: `TB-III.3.2.1-${scopeSlug}-tu-vi-giam-luc-${kit.slugifyId(palace.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'III.3.2.1',
          sourceId: 'TB-III.3.2.1',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.1, 2.1 và 3.1; đối chiếu phần II mục 3.1',
          palace: palace.palaceName,
          term: 'Tử Vi',
          conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Tử Vi${brVi ? ` độ ${brVi}` : ''}`,
          placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, ['Tử Vi'])}`,
          flipConditionVi:
            'Điều kiện làm đổi lời luận: tại Tỵ/Hợi/Mão/Dậu bố cục nêu Tử Vi giảm bớt vẻ rực rỡ so với Ngọ/Dần/Thân/Thìn/Tuất; nếu hội thêm Thiên Khôi – Thiên Việt thì đổi sang nhánh thuận; nếu gặp Tam Không, Địa Kiếp, Kình/Đà, Hóa Kỵ hoặc Tuần/Triệt thì nhánh luận này không áp dụng; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          practicalCueVi:
            'Trong giai đoạn nhập hạn tại cung có Tử Vi ở nhóm chi giảm lực, ưu tiên giữ nhịp ổn định và củng cố nền tảng hiện có thay vì mở rộng rủi ro đột ngột.',
          meaningVi:
            'Tử Vi vốn không rơi Hãm nhưng khi nhập hạn tại Tỵ, Hợi, Mão hoặc Dậu, thế sao mở ra sắc thái thuận lợi có phần tiết chế, công việc và tài chính thiên về nhịp bình thường hơn là bứt phá. Đây là góc nhìn tham khảo theo phạm vi cung nhập hạn, không ấn định giới hạn thành quả.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsFor(pf, ['Tử Vi'], [scopeFactId]),
        });
      }
    }

    // III.3.2.3–10, 3.2.12, 3.2.14
    for (const rule of ANNUAL_MAJOR_SPECS) {
      const resident = palace.majorStars.find((s) => s.name === rule.star);
      if (!resident || !rule.branches.includes(palace.branchVi)) continue;
      const brRaw = resident.brightness ?? '';
      const brVi = kit.formatBrightnessVi(resident.brightness);
      if (rule.brightnessMode === 'bright' && !BRIGHT_RAW.has(brRaw)) continue;
      if (rule.brightnessMode === 'dim' && !DIM_RAW.has(brRaw)) continue;
      if (rule.requireEmptyTamKhong && (palace.tamKhongTypes?.length ?? 0) > 0) continue;
      const tpClear = isTamPhuongClearOfSatAndKhong(
        palace,
        palacesByBranch,
        rule.requireEmptyTamKhong ? ['Thiên Không'] : [],
      );
      if (rule.requireEmptyTamKhong && !tpClear) {
        continue;
      }
      if (rule.extraBlockers?.some((b) => hasPalaceResident(palace, b))) continue;

      const rawMeaning = rule.meaning(palace);
      const meaningVi = tpClear
        ? rawMeaning
        : rawMeaning
            .replace(
              /không vướng sát tinh(?: xung phá| hay Tuần Triệt)? đồng cung/gi,
              'bản cung sáng không vướng sát tinh đồng cung nhưng tam phương vẫn có sát khí hoặc Tuần Triệt hội chiếu nên độ thuần giảm bớt',
            )
            .replace(
              /không vướng Tam Không và sát tinh cản phá/gi,
              'bản cung không vướng sát tinh đồng cung nhưng tam phương có sát khí hội chiếu nên cần giữ bước chắc tay',
            );

      extraAllowedSourceIds.push('TB-III.2.1', 'TB-III.3.1', `TB-II.${rule.brRef}`);
      rules.push({
        ruleId: `TB-${rule.section}-${scopeSlug}-${kit.slugifyId(rule.star)}-${rule.brightnessMode}-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: rule.section,
        sourceId: `TB-${rule.section}`,
        sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần III mục ${rule.section.replace(/^III\./, '')}, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục ${rule.brRef}`,
        palace: palace.palaceName,
        term: rule.star,
        conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${rule.star}${brVi ? ` độ ${brVi}` : ''}`,
        placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, [rule.star])}`,
        flipConditionVi: rule.flip,
        practicalCueVi: rule.cue,
        meaningVi,
        direction: rule.direction,
        status: 'matched',
        factIds: factIdsFor(pf, [rule.star], [scopeFactId]),
      });
    }
  }

  // 2. Minor-star & Tứ Hóa Part III rules (do NOT require non-VCD; strictly zero III.3.2.16–18!)
  // NOTE: conditional mentions of ungrounded major stars (Vũ Khúc, Tham Lang, Tử Vi, Thiên Phủ)
  // are placed strictly inside flipConditionVi so explanationVi stays 100% grounded in resident stars.

  // III.3.2.20 Lộc Tồn
  if (
    ['Dần', 'Mão', 'Tỵ', 'Ngọ', 'Thân', 'Dậu', 'Hợi', 'Tý'].includes(palace.branchVi) &&
    hasPalaceResident(palace, 'Lộc Tồn') &&
    !hasPalaceResident(palace, 'Thái Tuế')
  ) {
    const kkCheck = collectTamPhuongKhongKiep(palace, palacesByBranch);
    const kkClause = kkCheck.remote.length > 0
      ? `tam phương có ${kkCheck.remote.join(' và ')} hội chiếu nên cần tiết chế chi tiêu và kiểm tra kỹ cam kết`
      : 'không vướng Không–Kiếp và Tuần Triệt cản phá nên mở ra dấu hiệu thuận cho tích lũy và tiến độ';
    extraAllowedSourceIds.push('TB-III.2.1', 'TB-III.3.1');
    rules.push({
      ruleId: `TB-III.3.2.20-${scopeSlug}-loc-ton-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.20',
      sourceId: 'TB-III.3.2.20',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.20, 2.1 và 3.1; đối chiếu phần II mục 3.20',
      palace: palace.palaceName,
      term: 'Lộc Tồn',
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Lộc Tồn cư trực tiếp`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, ['Lộc Tồn'])}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: nếu cung nhập hạn có Địa Không, Địa Kiếp, Thái Tuế, sát tinh khác hoặc Tuần/Triệt thì nhánh luận này không áp dụng; nếu Hóa Lộc đồng cung thay vì xung/hợp chiếu thì cần lưu ý lực thuận dịu bớt; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Ưu tiên củng cố nền tảng và tích lũy bền bỉ trong ${annualPalaceDomainVi(palace.palaceName)} ở nửa đầu giai đoạn hạn.`,
      meaningVi:
        `Lộc Tồn (Bắc Đẩu tinh) tại cung ${palace.palaceName} (${palace.branchVi}) ${kkClause} cho ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không bảo đảm thu nhập.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, ['Lộc Tồn'], [scopeFactId]),
    });
  }

  // III.3.2.22 Văn Xương / Văn Khúc Đắc địa
  if (
    ['Thìn', 'Tuất', 'Sửu', 'Mùi', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    !hasPalaceResident(palace, 'Mộc Dục') &&
    (hasPalaceResident(palace, 'Văn Xương') || hasPalaceResident(palace, 'Văn Khúc'))
  ) {
    const stars = [
      ...(hasPalaceResident(palace, 'Văn Xương') ? ['Văn Xương'] : []),
      ...(hasPalaceResident(palace, 'Văn Khúc') ? ['Văn Khúc'] : []),
    ];
    extraAllowedSourceIds.push('TB-III.3.1');
    rules.push({
      ruleId: `TB-III.3.2.22-${scopeSlug}-xuong-khuc-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.22',
      sourceId: 'TB-III.3.2.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.22 và 3.1; đối chiếu phần II mục 3.17',
      palace: palace.palaceName,
      term: stars.join(' – '),
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${stars.join(' và ')} ở vị trí Đắc địa`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, stars)}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: chỉ áp dụng tại nhóm chi Đắc địa (Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi) và sạch sát tinh, Hóa Kỵ, Mộc Dục, Tuần/Triệt (rõ thêm nếu Văn Khúc đồng cung Vũ Khúc); ở chi Hãm hoặc gặp Mộc Dục, sát tinh thì bị chặn; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Thuận lợi để tập trung hoàn thiện văn bằng, hồ sơ chuyên môn, báo cáo hoặc kế hoạch đòi hỏi tư duy trình bày mạch lạc.',
      meaningVi:
        `${stars.join(' và ')} ở vị trí Đắc địa tại cung ${palace.palaceName} (${palace.branchVi}) không vướng sát tinh hay Hóa Kỵ đồng cung: mở ra dấu hiệu thuận cho học tập, trình bày, thi cử và sắp xếp ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, stars, [scopeFactId]),
    });
  }

  // III.3.2.25 Hóa Lộc
  if (hasPalaceResident(palace, 'Hóa Lộc')) {
    const host = [...palace.majorStars, ...palace.minorStars].find(
      (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
    );
    const focusName = host?.name ?? 'Hóa Lộc';
    const tpClearLoc = isTamPhuongClearOfSatAndKhong(palace, palacesByBranch);
    rules.push({
      ruleId: `TB-III.3.2.25-${scopeSlug}-hoa-loc-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.25',
      sourceId: 'TB-III.3.2.25',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.25; đối chiếu phần II mục 3.23',
      palace: palace.palaceName,
      term: 'Hóa Lộc',
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Hóa Lộc${host && host.name !== 'Hóa Lộc' ? ` (gắn với ${host.name})` : ''}`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, [focusName])}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: nếu cung nhập hạn có sát tinh, Hóa Kỵ hoặc Tuần/Triệt thì cách đọc này bị chặn; cần lưu ý Hóa Lộc nhập hạn gặp Lộc Tồn chiếu thuận hơn đồng cung và càng rõ khi đồng cung Tham Lang hoặc Vũ Khúc; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Chủ động tận dụng nhịp thuận của Hóa Lộc tại cung ${palace.palaceName} (${palace.branchVi}) để nâng chất lượng ${annualPalaceDomainVi(palace.palaceName)}.`,
      meaningVi: tpClearLoc
        ? `Hóa Lộc tại cung ${palace.palaceName} (${palace.branchVi}) không bị sát tinh hay Tuần Triệt cản phá: giúp giảm nhẹ vướng mắc và tạo đà thuận cho ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không bảo đảm thu nhập.`
        : `Hóa Lộc tại cung ${palace.palaceName} (${palace.branchVi}) giúp làm dịu vướng mắc và mở đà thuận cho ${annualPalaceDomainVi(palace.palaceName)}, dù tam phương vẫn có sát khí hội chiếu nên cần giữ kỷ luật quản trị chắc tay. Đây là diễn ý tham khảo, không bảo đảm thu nhập.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, [focusName], [scopeFactId]),
    });
  }

  // III.3.2.27 Hóa Khoa
  if (hasPalaceResident(palace, 'Hóa Khoa')) {
    const host = [...palace.majorStars, ...palace.minorStars].find(
      (s) => s.name === 'Hóa Khoa' || s.sihuaTransform === 'Hóa Khoa',
    );
    const focusName = host?.name ?? 'Hóa Khoa';
    const tpClearKhoa = isTamPhuongClearOfSatAndKhong(palace, palacesByBranch);
    rules.push({
      ruleId: `TB-III.3.2.27-${scopeSlug}-hoa-khoa-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.27',
      sourceId: 'TB-III.3.2.27',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.27; đối chiếu phần II mục 3.25',
      palace: palace.palaceName,
      term: 'Hóa Khoa',
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Hóa Khoa${host && host.name !== 'Hóa Khoa' ? ` (gắn với ${host.name})` : ''}`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, [focusName])}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: nếu cung nhập hạn có sát tinh hoặc Tuần/Triệt thì nhánh luận này không áp dụng; không diễn giải sang cam kết sức khỏe hay y tế; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Thuận để đầu tư học sâu, thi chứng chỉ, công bố công trình hoặc xử lý các vấn đề cần lập luận và uy tín chuyên môn.',
      meaningVi: tpClearKhoa
        ? `Hóa Khoa tại cung ${palace.palaceName} (${palace.branchVi}) không vướng sát tinh cản phá: hỗ trợ giải tỏa vướng mắc, thuận cho học vấn, thi cử và uy tín gắn với ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.`
        : `Hóa Khoa tại cung ${palace.palaceName} (${palace.branchVi}) đóng vai trò giải tỏa vướng mắc cho học vấn và uy tín gắn với ${annualPalaceDomainVi(palace.palaceName)}, dù tam phương vẫn có sát khí hội chiếu nên cần giữ bước chuẩn bị kỹ lưỡng. Đây là diễn ý tham khảo, không bảo đảm kết quả thi cử.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, [focusName], [scopeFactId]),
    });
  }

  // III.3.2.34 Long Trì – Phượng Các (co-resident or opposite)
  const hasLong = hasPalaceResident(palace, 'Long Trì');
  const hasPhuong = hasPalaceResident(palace, 'Phượng Các');
  const oppPhuong = hasLong && !hasPhuong ? findStarInIndices(palacesByBranch, opp, 'Phượng Các') : undefined;
  const oppLong = hasPhuong && !hasLong ? findStarInIndices(palacesByBranch, opp, 'Long Trì') : undefined;
  if (
    ((hasLong && hasPhuong) || Boolean(oppPhuong) || Boolean(oppLong)) &&
    !hasPalaceResident(palace, 'Điếu Khách') &&
    !hasPalaceResident(palace, 'Thai') &&
    !hasPalaceResident(palace, 'Thai Phụ')
  ) {
    const residentStars = [...(hasLong ? ['Long Trì'] : []), ...(hasPhuong ? ['Phượng Các'] : [])];
    const extraIds = [scopeFactId];
    const oppLpDesc = oppPhuong
      ? `Phượng Các xung chiếu từ đối cung ${oppPhuong.palaceName} (${oppPhuong.branchVi})`
      : oppLong
        ? `Long Trì xung chiếu từ đối cung ${oppLong.palaceName} (${oppLong.branchVi})`
        : null;
    if (oppPhuong) extraIds.push(ensureIlluminatingFact(oppPhuong, 'Phượng Các', kit.slugifyId, extraFacts, seenFactIds));
    if (oppLong) extraIds.push(ensureIlluminatingFact(oppLong, 'Long Trì', kit.slugifyId, extraFacts, seenFactIds));
    rules.push({
      ruleId: `TB-III.3.2.34-${scopeSlug}-long-phuong-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.34',
      sourceId: 'TB-III.3.2.34',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.34; đối chiếu phần II mục 3.33',
      palace: palace.palaceName,
      term: 'Long Trì – Phượng Các',
      conditionVi: oppLpDesc
        ? `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${residentStars.join(', ')} tọa thủ, ${oppLpDesc}`
        : `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Long Trì – Phượng Các đồng cung`,
      placementVi: oppLpDesc
        ? `${scopeLabelVi} — ${stripTrailingPeriod(kit.describePalacePlacement(palace, residentStars))}; ${oppLpDesc}.`
        : `${scopeLabelVi} — ${kit.describePalacePlacement(palace, residentStars)}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: nếu cung nhập hạn gặp Địa Không, Địa Kiếp, Điếu Khách, sát tinh khác, Thai, Thai Phụ hoặc Tuần/Triệt thì nhánh luận này không áp dụng khi có sao xung phá hoặc rơi vị trí Hãm; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Tận dụng nhịp tích cực này để hoàn thiện các đầu việc gắn với không gian sống, gia đình hoặc sự kiện đối ngoại quan trọng.',
      meaningVi:
        `Long Trì – Phượng Các hội tại cung ${palace.palaceName} (${palace.branchVi}) không vướng Điếu Khách hay sát tinh đồng cung: mở ra sắc thái tin vui trong nhà và nhịp thuận cho ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không dự báo kết hôn hay hỉ sự cố định.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, residentStars, extraIds),
    });
  }

  // III.3.2.38 Tam Thai – Bát Tọa (direct + same or tam phương tứ chính)
  const hasThai = hasPalaceResident(palace, 'Tam Thai');
  const hasToa = hasPalaceResident(palace, 'Bát Tọa');
  const tpToa = hasThai && !hasToa ? findStarInIndices(palacesByBranch, tamPhuong, 'Bát Tọa') : undefined;
  const tpThai = hasToa && !hasThai ? findStarInIndices(palacesByBranch, tamPhuong, 'Tam Thai') : undefined;
  if ((hasThai && hasToa) || Boolean(tpToa) || Boolean(tpThai)) {
    const residentStars = [...(hasThai ? ['Tam Thai'] : []), ...(hasToa ? ['Bát Tọa'] : [])];
    const extraIds = [scopeFactId];
    const remoteTtDesc = tpToa
      ? `Bát Tọa hội chiếu từ ${tpToa.palaceName} (${tpToa.branchVi})`
      : tpThai
        ? `Tam Thai hội chiếu từ ${tpThai.palaceName} (${tpThai.branchVi})`
        : null;
    if (tpToa) extraIds.push(ensureIlluminatingFact(tpToa, 'Bát Tọa', kit.slugifyId, extraFacts, seenFactIds));
    if (tpThai) extraIds.push(ensureIlluminatingFact(tpThai, 'Tam Thai', kit.slugifyId, extraFacts, seenFactIds));
    rules.push({
      ruleId: `TB-III.3.2.38-${scopeSlug}-tam-thai-bat-toa-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.38',
      sourceId: 'TB-III.3.2.38',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.38; đối chiếu phần II mục 3.34',
      palace: palace.palaceName,
      term: 'Tam Thai – Bát Tọa',
      conditionVi: remoteTtDesc
        ? `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${residentStars.join(', ')} tọa thủ, ${remoteTtDesc}`
        : `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Tam Thai – Bát Tọa đồng cung`,
      placementVi: remoteTtDesc
        ? `${scopeLabelVi} — ${stripTrailingPeriod(kit.describePalacePlacement(palace, residentStars))}; ${remoteTtDesc}.`
        : `${scopeLabelVi} — ${kit.describePalacePlacement(palace, residentStars)}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: cần đủ cặp Tam Thai và Bát Tọa hội tại cung nhập hạn (một sao cư trực tiếp, sao còn lại đồng cung hoặc hội chiếu tam phương tứ chính); nếu thiếu một sao hoặc cung gặp sát tinh, Tuần/Triệt thì nhánh luận này không áp dụng; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Chú trọng xây dựng tác phong đĩnh đạc và giữ sự nhất quán trong các đầu việc đang đảm nhận.',
      meaningVi:
        `Tam Thai – Bát Tọa hội tại cung ${palace.palaceName} (${palace.branchVi}) không bị sát tinh hay Tuần Triệt đồng cung cản trở: tạo thêm điểm tựa về vị thế và sự đĩnh đạc trong ${annualPalaceDomainVi(palace.palaceName)}. Đây là phụ tinh bổ trợ mang tính tham khảo, không bảo đảm danh chức hay thu nhập.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, residentStars, extraIds),
    });
  }

  // III.3.2.43 Thiên Mã (Tứ Sinh; caller isClearOfAnnualSat already blocks Tuần/Triệt & all 6 sát tinh incl. Địa Không, Địa Kiếp, Đà La + Hóa Kỵ; additionally clean of Thái Tuế / Thiên Hình / Tuyệt)
  if (
    ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(palace.branchVi) &&
    hasPalaceResident(palace, 'Thiên Mã') &&
    !hasPalaceResident(palace, 'Thái Tuế') &&
    !hasPalaceResident(palace, 'Thiên Hình') &&
    !hasPalaceResident(palace, 'Tuyệt')
  ) {
    const haoStars = (['Tiểu Hao', 'Đại Hao'] as const).filter((s) => hasPalaceResident(palace, s));
    const tpClearMa = isTamPhuongClearOfSatAndKhong(palace, palacesByBranch);
    const maFocus = ['Thiên Mã', ...haoStars];
    const maConditionNote = haoStars.length > 0
      ? `đang có ${haoStars.join(' và ')} đồng cung nên nhịp dịch chuyển dễ kèm chi phí phát sinh cần dự trù trước`
      : tpClearMa
        ? 'không bị sát tinh cản phá nên mở ra tín hiệu dịch chuyển, đổi lịch trình hoặc đi xa khá thông thoáng'
        : 'bản cung không vướng sát tinh đồng cung nhưng tam phương vẫn có sát khí hội chiếu nên cần lên lộ trình dịch chuyển chặt chẽ';
    rules.push({
      ruleId: `TB-III.3.2.43-${scopeSlug}-thien-ma-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.43',
      sourceId: 'TB-III.3.2.43',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.43; đối chiếu phần II mục 3.30',
      palace: palace.palaceName,
      term: 'Thiên Mã',
      conditionVi: `${scopeLabelVi} kích hoạt cung ${palace.palaceName} (${palace.branchVi}) có Thiên Mã tọa thủ`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, maFocus)}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: nếu cung nhập hạn có Thiên Mã gặp Địa Không, Địa Kiếp, Thái Tuế, Đà La, Thiên Hình, Tuyệt, Tuần hoặc Triệt thì toàn bộ các nhánh rủi ro cực đoan được tách riêng (càng thuận hơn khi đi cùng Tử Vi hoặc Thiên Phủ); không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: buildLuuMaPracticalCue(palace.palaceName, palace.branchVi, false),
      meaningVi:
        `Thiên Mã tại cung ${palace.palaceName} (${palace.branchVi}) ${maConditionNote}, xoay quanh ${annualPalaceDomainVi(palace.palaceName)}. Đây là diễn ý tham khảo, không bảo đảm kết quả dịch chuyển.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, maFocus, [scopeFactId]),
    });
  }

  // III.3.2.44 Thai Phụ – Phong Cáo (always 4 palaces apart in tam hợp)
  const hasThaiPhu = hasPalaceResident(palace, 'Thai Phụ');
  const hasPhongCao = hasPalaceResident(palace, 'Phong Cáo');
  const thPhong = hasThaiPhu ? findStarInIndices(palacesByBranch, tamHop, 'Phong Cáo') : undefined;
  const thThai = hasPhongCao ? findStarInIndices(palacesByBranch, tamHop, 'Thai Phụ') : undefined;
  if (thPhong || thThai) {
    const residentStar = hasThaiPhu ? 'Thai Phụ' : 'Phong Cáo';
    const remoteTpDesc = thPhong
      ? `Phong Cáo từ cung tam hợp ${thPhong.palaceName} (${thPhong.branchVi})`
      : `Thai Phụ từ cung tam hợp ${thThai!.palaceName} (${thThai!.branchVi})`;
    const extraIds = [scopeFactId];
    if (thPhong) extraIds.push(ensureIlluminatingFact(thPhong, 'Phong Cáo', kit.slugifyId, extraFacts, seenFactIds));
    if (thThai) extraIds.push(ensureIlluminatingFact(thThai, 'Thai Phụ', kit.slugifyId, extraFacts, seenFactIds));
    rules.push({
      ruleId: `TB-III.3.2.44-${scopeSlug}-thai-phu-phong-cao-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.44',
      sourceId: 'TB-III.3.2.44',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.44; đối chiếu phần II mục 3.38',
      palace: palace.palaceName,
      term: 'Thai Phụ – Phong Cáo',
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${residentStar} tọa thủ, hội chiếu tam hợp ${remoteTpDesc}`,
      placementVi: `${scopeLabelVi} — ${stripTrailingPeriod(kit.describePalacePlacement(palace, [residentStar]))}; hội chiếu tam hợp ${remoteTpDesc}.`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: Thai Phụ và Phong Cáo luôn cách nhau 4 cung (tam hợp), không bao giờ đồng cung; nhánh luận này không áp dụng nếu cung nhập hạn gặp sát tinh hoặc Tuần/Triệt; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: 'Phù hợp để hoàn thiện hồ sơ chứng nhận, khen thưởng hoặc chuẩn hóa kết quả công việc.',
      meaningVi:
        `Bộ Thai Phụ – Phong Cáo hội tại cung ${palace.palaceName} (${palace.branchVi}) không vướng sát tinh hay Tuần Triệt đồng cung: mang lại điểm cộng nhỏ về uy tín, bằng cấp và sự ghi nhận trong ${annualPalaceDomainVi(palace.palaceName)}. Đây là phụ tinh bổ trợ tham khảo, không bảo đảm chức vụ.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, [residentStar], extraIds),
    });
  }

  // III.3.2.45 Thiên Giải / Địa Giải (strictly distinct from Giải Thần III.3.2.46)
  const giaiStars = [
    ...(hasPalaceResident(palace, 'Thiên Giải') ? ['Thiên Giải'] : []),
    ...(hasPalaceResident(palace, 'Địa Giải') ? ['Địa Giải'] : []),
  ];
  if (giaiStars.length > 0) {
    const bothGiai = giaiStars.length === 2;
    const primaryGiai = giaiStars[0]!;
    const giaiTerm = bothGiai ? 'Thiên Giải – Địa Giải' : primaryGiai;
    const giaiPresenceVi = bothGiai
      ? `Thiên Giải và Địa Giải cùng tọa thủ tại cung ${palace.palaceName} (${palace.branchVi})`
      : `${primaryGiai} tọa thủ tại cung ${palace.palaceName} (${palace.branchVi})`;
    rules.push({
      ruleId: `TB-III.3.2.45-${scopeSlug}-${kit.slugifyId(bothGiai ? 'thien-dia-giai' : primaryGiai)}-${kit.slugifyId(palace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.3.2.45',
      sourceId: 'TB-III.3.2.45',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.45; đối chiếu phần II mục 3.47',
      palace: palace.palaceName,
      term: giaiTerm,
      conditionVi: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có ${giaiStars.join(' và ')} cư trực tiếp`,
      placementVi: `${scopeLabelVi} — ${kit.describePalacePlacement(palace, giaiStars)}`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: Thiên Giải và Địa Giải luôn đứng liền kề nhau nên xét từng sao cư trực tiếp; quy tắc mang tính trợ lực nhẹ và bị chặn nếu cung gặp sát tinh hoặc Tuần/Triệt; tuyệt đối không đồng nhất với Giải Thần; không áp dụng khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Tận dụng lực hóa giải của ${giaiStars.join(' và ')} tại cung ${palace.palaceName} (${palace.branchVi}) để tháo gỡ vướng mắc theo từng bước bình tĩnh thay vì phản ứng vội vàng.`,
      meaningVi: `${giaiPresenceVi}: mở ra tính chất hóa giải và làm dịu trở ngại trong ${annualPalaceDomainVi(palace.palaceName)}. Đây là phụ tinh bổ trợ tham khảo, không bảo đảm loại bỏ hoàn toàn rủi ro.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, giaiStars, [scopeFactId]),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

// ===========================================================================
// 6. SLICE 5C — II.19 PHÂN CỤC (14 verified high-priority patterns)
//    & III.4 SAO LƯU ĐỘNG (5 verified dynamic annual star rules)
//    Strictly blocks III.4.2, fatalistic Lưu Tang/Hổ/Kình/Đà, and all
//    bi_chan II.19 patterns (19.1.1, 19.1.6, 19.2.12/14/15/18, 19.4.*, 19.5).
// ===========================================================================

const PATTERN_SAT_BLOCKERS = [
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
] as const;

function isPatternClear(
  palace: TopicPalaceInput,
  extraBlockers: readonly string[] = [],
  excludeSat: readonly string[] = [],
): boolean {
  if (palace.tuanTrung || palace.trietLo) return false;
  for (const s of PATTERN_SAT_BLOCKERS) {
    if (!excludeSat.includes(s) && hasPalaceResident(palace, s)) return false;
  }
  return !extraBlockers.some((b) => hasPalaceResident(palace, b));
}

function hasDirectMajor(palace: TopicPalaceInput, name: string): boolean {
  return !palace.voChinhDieu && palace.majorStars.some((s) => s.name === name);
}

function hasDirectBrightMajor(palace: TopicPalaceInput, name: string): boolean {
  return !palace.voChinhDieu && palace.majorStars.some((s) => s.name === name && BRIGHT_RAW.has(s.brightness ?? ''));
}

function findMajorInIndices(
  palaces: readonly TopicPalaceInput[],
  indices: readonly number[],
  starName: string,
): TopicPalaceInput | undefined {
  for (const i of indices) {
    const p = palaces.find((x) => x.branchIndex === i);
    if (p && hasDirectMajor(p, starName)) return p;
  }
  return undefined;
}

function normalizeLuuStarName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.startsWith('L.') ? `Lưu ${trimmed.slice(2).trimStart()}` : trimmed;
}

function hasLuuStar(palace: TopicPalaceInput, canonicalName: string): boolean {
  return (palace.luuDongTinh ?? []).some((s) => normalizeLuuStarName(s) === canonicalName);
}

function ensureNatalCompanionFact(
  palace: TopicPalaceInput,
  starName: string,
  slugifyId: (s: string) => string,
  extraFacts: EvidenceFact[],
  seenFactIds: Set<string>,
): string {
  const palaceSlug = slugifyId(palace.palaceName);
  const isMajor = palace.majorStars.some((s) => s.name === starName);
  const fid = `tuvi:${isMajor ? 'major' : 'minor'}:${palaceSlug}:${slugifyId(starName)}`;
  if (!seenFactIds.has(fid)) {
    seenFactIds.add(fid);
    extraFacts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName,
      summaryVi: `${isMajor ? 'Chính tinh' : 'Phụ tinh'} cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${starName}.`,
    });
  }
  return fid;
}

function ensureLuuFact(
  palace: TopicPalaceInput,
  canonicalName: string,
  slugifyId: (s: string) => string,
  extraFacts: EvidenceFact[],
  seenFactIds: Set<string>,
): string {
  const fid = `tuvi:luu:${slugifyId(palace.palaceName)}:${slugifyId(canonicalName)}`;
  if (!seenFactIds.has(fid)) {
    seenFactIds.add(fid);
    extraFacts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: canonicalName,
      summaryVi: `Sao lưu động ${canonicalName} nhập cung ${palace.palaceName} (${palace.branchVi}).`,
    });
  }
  return fid;
}

export function extractExpandedMenhPhanCucRules(
  palacesByBranch: readonly TopicPalaceInput[],
  menh: TopicPalaceInput,
  menhPf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
  than?: TopicPalaceInput,
  thanFactId?: string,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  const byIdx = (i: number) => palacesByBranch.find((p) => p.branchIndex === ((i % 12) + 12) % 12);
  const idx = menh.branchIndex;
  const tamHop = [(idx + 4) % 12, (idx + 8) % 12];
  const oppIdx = (idx + 6) % 12;
  const tamHopAndOpp = [...tamHop, oppIdx];
  const tamPhuongTuChinh = [idx, ...tamHopAndOpp];

  // II.19.1.3 Kim Sán Quang Huy (Mệnh tại Ngọ, Thái Dương đơn thủ Miếu địa)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Ngọ' &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thái Dương' &&
    kit.formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    extraAllowedSourceIds.push('TB-II.3.5');
    rules.push({
      ruleId: 'TB-II.19.1.3-kim-san-quang-huy-menh',
      system: 'tuvi-nam-phai',
      section: 'II.19.1.3',
      sourceId: 'TB-II.19.1.3',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.3; đối chiếu độ Miếu tại mục 3.5',
      palace: 'Mệnh',
      term: 'Cách Kim Sán Quang Huy',
      conditionVi: 'Mệnh an tại Ngọ có Thái Dương đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt',
      placementVi: kit.describePalacePlacement(menh, ['Thái Dương']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Thái Dương đơn thủ Miếu địa tại Ngọ; khác hẳn các chi khác (nhất là Tý Hãm) hoặc khi gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình',
      ),
      practicalCueVi:
        'Tận dụng sự minh bạch, tinh thần dẫn dắt và tính nhất quán để xây dựng uy tín cùng nguồn lực bền vững.',
      meaningVi:
        'Cách Phú cục Kim Sán Quang Huy tại Mệnh (Ngọ, Thái Dương đơn thủ Miếu địa): thế sao mở ra khí chất quang minh, dễ tạo dựng uy tín và tích lũy nền tảng tài chính vững vàng. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức giàu sang.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Thái Dương']),
    });
  }

  // II.19.1.5 Nhật, Nguyệt Chiếu Bích (Mệnh VCD tại Sửu/Mùi có Nhật–Nguyệt đối cung xung chiếu — ZERO borrowed-star promotion!)
  if (
    menh.voChinhDieu &&
    menh.majorStars.length === 0 &&
    ['Sửu', 'Mùi'].includes(menh.branchVi) &&
    isPatternClear(menh)
  ) {
    const opp = byIdx(oppIdx);
    if (
      opp &&
      !opp.voChinhDieu &&
      opp.majorStars.length === 2 &&
      hasDirectMajor(opp, 'Thái Dương') &&
      hasDirectMajor(opp, 'Thái Âm')
    ) {
      const fSun = ensureIlluminatingFact(opp, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds);
      const fMoon = ensureIlluminatingFact(opp, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.1.5-nhat-nguyet-chieu-bich-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.1.5',
        sourceId: 'TB-II.19.1.5',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.5',
        palace: 'Mệnh',
        term: 'Cách Nhật, Nguyệt Chiếu Bích',
        conditionVi: `Mệnh (Vô Chính Diệu) tại ${menh.branchVi} được cặp Thái Dương – Thái Âm từ đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu`,
        placementVi: `Cung Mệnh (${menh.branchVi}, Vô Chính Diệu) được cặp Thái Dương – Thái Âm từ đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu (không tính như sao cư trực tiếp).`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng cho cung Vô Chính Diệu tại Sửu/Mùi có Nhật–Nguyệt đồng cung thực sự xung chiếu từ đối cung (không nâng sao mượn thành sao cư trực tiếp); bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
        ),
        practicalCueVi:
          'Xây nền tảng vững từng bước và tận dụng góc nhìn cân bằng từ môi trường bên ngoài khi quyết định tài chính lớn.',
        meaningVi:
          'Cách Phú cục Nhật, Nguyệt Chiếu Bích tại Mệnh Vô Chính Diệu: thế sao mở ra thế xung chiếu sáng rõ, thuận cho việc tích lũy lâu dài và giữ nền ổn định. Đây là diễn ý theo thế xung chiếu, không bảo đảm sở hữu tài sản.',
        direction: 'undetermined',
        status: 'matched',
        factIds: [menhPf.palaceFactId, fSun, fMoon],
      });
    }
  }

  // II.19.2.2 Tử Phủ Triều Viên
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const phuAspect = hasDirectBrightMajor(menh, 'Tử Vi') && !hasDirectMajor(menh, 'Thiên Phủ')
      ? findMajorInIndices(palacesByBranch, tamHopAndOpp, 'Thiên Phủ')
      : undefined;
    const tuAspect = !phuAspect && hasDirectBrightMajor(menh, 'Thiên Phủ') && !hasDirectMajor(menh, 'Tử Vi')
      ? findMajorInIndices(palacesByBranch, tamHopAndOpp, 'Tử Vi')
      : undefined;
    const aspectPalace = phuAspect ?? tuAspect;
    if (aspectPalace) {
      const leadStar = phuAspect ? 'Tử Vi' : 'Thiên Phủ';
      const aspectStar = phuAspect ? 'Thiên Phủ' : 'Tử Vi';
      const fAspect = ensureIlluminatingFact(aspectPalace, aspectStar, kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.2.2-tu-phu-trieu-vien-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.2',
        sourceId: 'TB-II.19.2.2',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.2',
        palace: 'Mệnh',
        term: 'Cách Tử Phủ Triều Viên',
        conditionVi: `Mệnh có ${leadStar} sáng tọa thủ trực tiếp và có ${aspectStar} hội chiếu (tam hợp/xung chiếu), sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [leadStar]))}; có ${aspectStar} từ cung ${aspectPalace.palaceName} (${aspectPalace.branchVi}) hội chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi Tử Vi hoặc Thiên Phủ ở vị trí sáng (Miếu/Vượng/Đắc, loại Tử Vi Bình ở Tý/Hợi) cư trực tiếp và sao còn lại chiếu từ tam hợp/xung chiếu; khác với đồng cung Tử–Phủ tại Dần/Thân và bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc sao mượn',
        ),
        practicalCueVi:
          'Phát huy năng lực tổ chức, lập kế hoạch bài bản và kết nối tập thể tin cậy để mở rộng tầm ảnh hưởng nghề nghiệp.',
        meaningVi:
          'Cách Quý cục Tử Phủ Triều Viên tại Mệnh: thế sao mở ra thế hỗ trợ đồng bộ giữa khả năng định hướng và năng lực quản trị, thuận cho việc tạo dựng uy tín và vị thế bền vững. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh chức.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [leadStar], [fAspect]),
      });
    }
  }

  // II.19.2.5 Phủ Tướng Triều Viên
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const tuongTrine = hasDirectBrightMajor(menh, 'Thiên Phủ')
      ? findMajorInIndices(palacesByBranch, tamHop, 'Thiên Tướng')
      : undefined;
    const phuTrine = !tuongTrine && hasDirectBrightMajor(menh, 'Thiên Tướng')
      ? findMajorInIndices(palacesByBranch, tamHop, 'Thiên Phủ')
      : undefined;
    const trinePalace = tuongTrine ?? phuTrine;
    if (trinePalace) {
      const leadStar = tuongTrine ? 'Thiên Phủ' : 'Thiên Tướng';
      const trineStar = tuongTrine ? 'Thiên Tướng' : 'Thiên Phủ';
      const fTrine = ensureIlluminatingFact(trinePalace, trineStar, kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.2.5-phu-tuong-trieu-vien-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.5',
        sourceId: 'TB-II.19.2.5',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.5',
        palace: 'Mệnh',
        term: 'Cách Phủ Tướng Triều Viên',
        conditionVi: `Mệnh có ${leadStar} sáng tọa thủ trực tiếp và hội chiếu tam hợp ${trineStar} từ ${trinePalace.palaceName} (${trinePalace.branchVi}), sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [leadStar]))}; có ${trineStar} từ cung ${trinePalace.palaceName} (${trinePalace.branchVi}) tam hợp chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'Thiên Phủ và Thiên Tướng luôn cách nhau 4 cung ở tam hợp, nhưng chỉ thành cách khi sao tọa thủ Mệnh ở vị trí sáng (Miếu/Vượng/Đắc, loại Thiên Phủ Bình tại Mão/Dậu/Sửu và Thiên Tướng Hãm tại Mão/Dậu) và sạch Tuần/Triệt, Không–Kiếp, sát tinh',
        ),
        practicalCueVi: 'Giữ tác phong chuẩn mực, đáng tin cậy và ưu tiên môi trường đề cao kỷ luật phối hợp.',
        meaningVi:
          'Cách Quý cục Phủ Tướng Triều Viên tại Mệnh: thế sao mở ra thế ổn định về uy tín cá nhân, dễ nhận được sự tin cậy trong công việc và quan hệ xã hội. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [leadStar], [fTrine]),
      });
    }
  }

  // II.19.2.7 Cự Cơ Mão Dậu
  if (
    !menh.voChinhDieu &&
    ['Mão', 'Dậu'].includes(menh.branchVi) &&
    menh.majorStars.length === 2 &&
    hasDirectBrightMajor(menh, 'Cự Môn') &&
    hasDirectBrightMajor(menh, 'Thiên Cơ') &&
    isPatternClear(menh)
  ) {
    rules.push({
      ruleId: `TB-II.19.2.7-cu-co-mao-dau-menh-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.2.7',
      sourceId: 'TB-II.19.2.7',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.7',
      palace: 'Mệnh',
      term: 'Cách Cự Cơ Mão Dậu',
      conditionVi: `Mệnh an tại ${menh.branchVi} có Cự Môn và Thiên Cơ đồng cung sáng, sạch sát tinh và Tuần/Triệt`,
      placementVi: kit.describePalacePlacement(menh, ['Cự Môn', 'Thiên Cơ']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Cự Môn và Thiên Cơ đồng cung trực tiếp tại Mão hoặc Dậu (Miếu địa); bị chặn nếu gặp Hóa Kỵ, Kình Dương, sát tinh, Tuần/Triệt hoặc sao mượn',
      ),
      practicalCueVi:
        'Tận dụng lợi thế phân tích sắc bén và diễn đạt mạch lạc, đồng thời giữ thái độ điềm tĩnh trong tranh luận chuyên môn.',
      meaningVi:
        'Cách Quý cục Cự Cơ Mão Dậu tại Mệnh: thế sao mở ra sự sắc sảo về tư duy, khả năng lập luận và tổ chức công việc thuận cho việc gầy dựng tên tuổi, nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Cự Môn', 'Thiên Cơ']),
    });
  }

  // II.19.2.8 Thất Sát Triều Đẩu
  if (
    !menh.voChinhDieu &&
    ['Dần', 'Thân'].includes(menh.branchVi) &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thất Sát' &&
    kit.formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const opp = byIdx(oppIdx);
    if (opp && !opp.voChinhDieu && hasDirectMajor(opp, 'Tử Vi') && hasDirectMajor(opp, 'Thiên Phủ')) {
      const fTu = ensureIlluminatingFact(opp, 'Tử Vi', kit.slugifyId, extraFacts, seenFactIds);
      const fPhu = ensureIlluminatingFact(opp, 'Thiên Phủ', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.2.8-that-sat-trieu-dau-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.8',
        sourceId: 'TB-II.19.2.8',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.8',
        palace: 'Mệnh',
        term: 'Cách Thất Sát Triều Đẩu',
        conditionVi: `Mệnh tại ${menh.branchVi} có Thất Sát đơn thủ Miếu địa và đối cung ${opp.branchVi} có cặp Tử Vi – Thiên Phủ xung chiếu`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, ['Thất Sát']))}; có cặp Tử Vi – Thiên Phủ từ đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng tại Dần/Thân có Thất Sát đơn thủ Miếu địa đối chiếu Tử–Phủ đồng cung; khác với thế Ngưỡng Đẩu tại Tý/Ngọ (đối cung Vũ–Phủ) và bị chặn nếu gặp Thiên Hình, Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
        ),
        practicalCueVi: 'Hướng sự quyết liệt và bản lĩnh xử lý áp lực vào các mục tiêu dài hơi thay vì dàn trải.',
        meaningVi:
          'Cách Quý cục Thất Sát Triều Đẩu tại Mệnh: thế sao mở ra khí chất quyết đoán, có khả năng gánh vác việc lớn và tạo bước tiến vững về uy tín nghề nghiệp. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vụ.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, ['Thất Sát'], [fTu, fPhu]),
      });
    }
  }

  // II.19.2.9 Tham Hỏa Tương Phùng (Tứ Mộ; Hỏa Tinh excluded from sat self-block)
  if (
    !menh.voChinhDieu &&
    ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(menh.branchVi) &&
    menh.majorStars.some(
      (s) => s.name === 'Tham Lang' && ['Miếu', 'Vượng'].includes(kit.formatBrightnessVi(s.brightness) ?? ''),
    ) &&
    hasPalaceResident(menh, 'Hỏa Tinh') &&
    isPatternClear(menh, [], ['Hỏa Tinh'])
  ) {
    rules.push({
      ruleId: `TB-II.19.2.9-tham-hoa-tuong-phung-menh-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.2.9',
      sourceId: 'TB-II.19.2.9',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.9',
      palace: 'Mệnh',
      term: 'Cách Tham Hỏa Tương Phùng',
      conditionVi: `Mệnh an tại ${menh.branchVi} (Tứ Mộ) có Tham Lang sáng gặp Hỏa Tinh đồng cung, sạch Tuần/Triệt và sát tinh khác`,
      placementVi: kit.describePalacePlacement(menh, ['Tham Lang', 'Hỏa Tinh']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Tham Lang (Miếu/Vượng) đồng cung trực tiếp Hỏa Tinh tại Tứ Mộ (Thìn/Tuất/Sửu/Mùi); ngoài Tứ Mộ hoặc khi gặp Tuần/Triệt, Kình/Đà, Không/Kiếp, Hóa Kỵ thì không thành cách',
      ),
      practicalCueVi:
        'Khi gặp thời cơ tăng tốc, nên đi kèm kế hoạch kiểm soát rủi ro để giữ thành quả bền vững thay vì chỉ bộc phát ngắn hạn.',
      meaningVi:
        'Cách Quý cục Tham Hỏa Tương Phùng tại Mệnh (Tứ Mộ): thế sao mở ra động lực bứt phá mạnh mẽ, dễ nắm bắt cơ hội tạo bước ngoặt rõ rệt trong sự nghiệp và tài chính. Đây là diễn ý tham khảo theo cách cục, không bảo đảm kết quả đột biến.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Tham Lang', 'Hỏa Tinh']),
    });
  }

  // II.19.2.10 Nhật Xuất Phù Tang (Mão, Thái Dương Vượng)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Mão' &&
    hasDirectBrightMajor(menh, 'Thái Dương') &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const stars = hasDirectMajor(menh, 'Thiên Lương') ? ['Thái Dương', 'Thiên Lương'] : ['Thái Dương'];
    rules.push({
      ruleId: 'TB-II.19.2.10-nhat-xuat-phu-tang-menh',
      system: 'tuvi-nam-phai',
      section: 'II.19.2.10',
      sourceId: 'TB-II.19.2.10',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.10',
      palace: 'Mệnh',
      term: 'Cách Nhật Xuất Phù Tang',
      conditionVi: 'Mệnh an tại Mão có Thái Dương Vượng địa cư trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: kit.describePalacePlacement(menh, stars),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng tại chi Mão có Thái Dương sáng (Vượng địa, thường đồng cung Thiên Lương); đối lập với chi Dậu Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình',
      ),
      practicalCueVi:
        'Chủ động khởi xướng các kế hoạch dài hạn ngay từ giai đoạn sớm và duy trì tính minh bạch trong hợp tác.',
      meaningVi:
        'Cách Quý cục Nhật Xuất Phù Tang tại Mệnh (Mão): ví như ánh dương buổi sớm, ghi nhận đà phát triển sáng rõ về danh tiếng và nền tảng công việc. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, stars),
    });
  }

  // II.19.2.11 Nguyệt Lãng Thiên Môn (Hợi, Thái Âm đơn thủ Miếu địa)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Hợi' &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Thái Âm' &&
    kit.formatBrightnessVi(menh.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    rules.push({
      ruleId: 'TB-II.19.2.11-nguyet-lang-thien-mon-menh',
      system: 'tuvi-nam-phai',
      section: 'II.19.2.11',
      sourceId: 'TB-II.19.2.11',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.11',
      palace: 'Mệnh',
      term: 'Cách Nguyệt Lãng Thiên Môn',
      conditionVi: 'Mệnh an tại Hợi có Thái Âm đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt',
      placementVi: kit.describePalacePlacement(menh, ['Thái Âm']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng tại chi Hợi có Thái Âm đơn thủ Miếu địa; đối lập hoàn toàn với chi Tỵ Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình',
      ),
      practicalCueVi:
        'Phát huy sự tinh tế, khả năng quan sát sâu và nhịp tích lũy bền bỉ trong chuyên môn lẫn tài chính.',
      meaningVi:
        'Cách Quý cục Nguyệt Lãng Thiên Môn tại Mệnh (Hợi, Thái Âm đơn thủ Miếu địa): thế sao mở ra tư duy sáng rõ, tâm tính ôn hòa mà sâu sắc, thuận cho việc xây dựng uy tín và tích lũy bền vững. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Thái Âm']),
    });
  }

  // II.19.2.13 Nguyệt Sinh Thương Hải (Tý, Thái Âm Vượng)
  if (
    !menh.voChinhDieu &&
    menh.branchVi === 'Tý' &&
    hasDirectBrightMajor(menh, 'Thái Âm') &&
    isPatternClear(menh, ['Thiên Hình'])
  ) {
    const stars = hasDirectMajor(menh, 'Thiên Đồng') ? ['Thái Âm', 'Thiên Đồng'] : ['Thái Âm'];
    rules.push({
      ruleId: 'TB-II.19.2.13-nguyet-sinh-thuong-hai-menh',
      system: 'tuvi-nam-phai',
      section: 'II.19.2.13',
      sourceId: 'TB-II.19.2.13',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.13',
      palace: 'Mệnh',
      term: 'Cách Nguyệt Sinh Thương Hải',
      conditionVi: 'Mệnh an tại Tý có Thái Âm Vượng địa cư trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: kit.describePalacePlacement(menh, stars),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng tại chi Tý có Thái Âm sáng (Vượng địa, thường đồng cung Thiên Đồng); đối lập với chi Ngọ Hãm địa và bị chặn nếu gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình',
      ),
      practicalCueVi: 'Kết hợp sự mềm dẻo, thiện chí với mục tiêu rõ ràng để tạo sức bền dài lâu trong sự nghiệp.',
      meaningVi:
        'Cách Quý cục Nguyệt Sinh Thương Hải tại Mệnh (Tý): thế sao mở ra thế sáng trong và hài hòa, thuận cho việc gây dựng uy tín, công việc ổn định và nguồn lực lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, stars),
    });
  }

  // II.19.2.16 Nhật Nguyệt Giáp Mệnh
  if (!menh.voChinhDieu && isPatternClear(menh)) {
    const names = new Set(menh.majorStars.map((s) => s.name));
    const ty = byIdx(0);
    const dan = byIdx(2);
    const ngo = byIdx(6);
    const than = byIdx(8);
    const suuCase =
      menh.branchVi === 'Sửu' &&
      menh.majorStars.length === 2 &&
      names.has('Vũ Khúc') &&
      names.has('Tham Lang') &&
      Boolean(ty && dan && hasDirectBrightMajor(ty, 'Thái Âm') && hasDirectBrightMajor(dan, 'Thái Dương'));
    const muiCase =
      menh.branchVi === 'Mùi' &&
      menh.majorStars.length === 1 &&
      names.has('Thiên Phủ') &&
      Boolean(ngo && than && hasDirectBrightMajor(ngo, 'Thái Dương') && hasDirectBrightMajor(than, 'Thái Âm'));

    if (suuCase || muiCase) {
      const residentNames = suuCase ? ['Vũ Khúc', 'Tham Lang'] : ['Thiên Phủ'];
      const flankText = suuCase
        ? 'Thái Âm sáng tại Tý và Thái Dương sáng tại Dần giáp cung'
        : 'Thái Dương sáng tại Ngọ và Thái Âm sáng tại Thân giáp cung';
      const f1 = suuCase
        ? ensureIlluminatingFact(ty!, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds)
        : ensureIlluminatingFact(ngo!, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds);
      const f2 = suuCase
        ? ensureIlluminatingFact(dan!, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds)
        : ensureIlluminatingFact(than!, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.2.16-nhat-nguyet-giap-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.16',
        sourceId: 'TB-II.19.2.16',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.16 (L14541–14542; đối chiếu cấu hình mục 19.1.4)',
        palace: 'Mệnh',
        term: 'Cách Nhật Nguyệt Giáp Mệnh',
        conditionVi: `Mệnh tại ${menh.branchVi} (${residentNames.join(' – ')}) có ${flankText}, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, residentNames))}; có ${flankText}.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ khớp đúng 2 cấu hình Nhật–Nguyệt đều sáng giáp cung Mệnh (Sửu Vũ–Tham hoặc Mùi Thiên Phủ); loại trừ trường hợp Nhật–Nguyệt Hãm giáp cung (Sửu Thiên Phủ hoặc Mùi Vũ–Tham) và bị chặn nếu gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
        ),
        practicalCueVi:
          'Trân trọng và nuôi dưỡng mạng lưới hỗ trợ xung quanh song song với việc giữ vững năng lực cốt lõi của bản thân.',
        meaningVi:
          'Cách Quý cục Nhật Nguyệt Giáp Mệnh: thế sao mở ra thế nâng đỡ hai bên sáng rõ, thuận cho uy tín, trọng trách và vị thế chuyên môn. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, residentNames, [f1, f2]),
      });
    }
  }

  // II.19.2.23 Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội)
  if (isPatternClear(menh)) {
    const pKhoa = findStarInIndices(palacesByBranch, tamPhuongTuChinh, 'Hóa Khoa');
    const pQuyen = findStarInIndices(palacesByBranch, tamPhuongTuChinh, 'Hóa Quyền');
    const pLoc = findStarInIndices(palacesByBranch, tamPhuongTuChinh, 'Hóa Lộc');
    if (pKhoa && pQuyen && pLoc) {
      const localFocus: string[] = [];
      const extraIds: string[] = [];
      const menhResidents = [...menh.majorStars, ...menh.minorStars];
      const resolveLocalHost = (transformName: string) =>
        menhResidents.find((s) => s.sihuaTransform === transformName)?.name ??
        menhResidents.find((s) => s.name === transformName)?.name ??
        transformName;
      if (pKhoa.branchIndex === idx) localFocus.push(resolveLocalHost('Hóa Khoa'));
      else extraIds.push(ensureIlluminatingFact(pKhoa, 'Hóa Khoa', kit.slugifyId, extraFacts, seenFactIds));
      if (pQuyen.branchIndex === idx) localFocus.push(resolveLocalHost('Hóa Quyền'));
      else extraIds.push(ensureIlluminatingFact(pQuyen, 'Hóa Quyền', kit.slugifyId, extraFacts, seenFactIds));
      if (pLoc.branchIndex === idx) localFocus.push(resolveLocalHost('Hóa Lộc'));
      else extraIds.push(ensureIlluminatingFact(pLoc, 'Hóa Lộc', kit.slugifyId, extraFacts, seenFactIds));
      rules.push({
        ruleId: `TB-II.19.2.23-khoa-quyen-loc-cung-menh-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.23',
        sourceId: 'TB-II.19.2.23',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.23',
        palace: 'Mệnh',
        term: 'Cách Khoa Quyền Lộc Củng',
        conditionVi: 'Tam phương tứ chính của Mệnh hội đủ cả ba sao Hóa Khoa, Hóa Quyền và Hóa Lộc, sạch sát tinh và Tuần/Triệt',
        placementVi: `Cung Mệnh (${menh.branchVi}) hội đủ Hóa Khoa, Hóa Quyền và Hóa Lộc trong tam phương tứ chính.`,
        flipConditionVi: kit.buildFlipCondition(
          'cần hội đủ cả 3 sao Hóa Khoa, Hóa Quyền và Hóa Lộc trong 4 cung tam phương tứ chính của Mệnh; nếu thiếu một trong ba sao hoặc cung Mệnh gặp Tuần/Triệt, Hóa Kỵ, sát tinh thì không thành cách',
        ),
        practicalCueVi:
          'Kết hợp đồng bộ tri thức chuyên môn (Khoa), năng lực thực thi (Quyền) và tư duy tạo giá trị (Lộc) trong các dự án dài hạn.',
        meaningVi:
          'Cách Quý cục Khoa Quyền Lộc Củng (Tam Kỳ Gia Hội) tại Mệnh: thế sao mở ra sự bổ trợ đồng đều giữa học vấn, năng lực điều hành và cơ hội phát triển nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị hay tài sản.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [...new Set(localFocus)], extraIds),
      });
    }
  }

  // II.19.2.26 Minh Lộc Ám Lộc (nhị hợp (13 - idx) % 12, strictly XOR vs co-resident Song Lộc)
  if (isPatternClear(menh, ['Đại Hao', 'Tiểu Hao'])) {
    const nhiHop = byIdx((13 - idx) % 12);
    if (nhiHop && !nhiHop.tuanTrung && !nhiHop.trietLo) {
      const mHasHoaLoc = hasPalaceResident(menh, 'Hóa Lộc');
      const mHasLocTon = hasPalaceResident(menh, 'Lộc Tồn');
      const caseA = mHasHoaLoc && !mHasLocTon && hasPalaceResident(nhiHop, 'Lộc Tồn');
      const caseB = mHasLocTon && !mHasHoaLoc && hasPalaceResident(nhiHop, 'Hóa Lộc');
      if (caseA || caseB) {
        const mStar = caseA ? 'Hóa Lộc' : 'Lộc Tồn';
        const nhStar = caseA ? 'Lộc Tồn' : 'Hóa Lộc';
        const mHost =
          mStar === 'Hóa Lộc'
            ? [...menh.majorStars, ...menh.minorStars].find(
                (s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc',
              )?.name ?? 'Hóa Lộc'
            : 'Lộc Tồn';
        const fNh = ensureIlluminatingFact(nhiHop, nhStar, kit.slugifyId, extraFacts, seenFactIds);
        rules.push({
          ruleId: `TB-II.19.2.26-minh-loc-am-loc-menh-${kit.slugifyId(menh.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.19.2.26',
          sourceId: 'TB-II.19.2.26',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.26',
          palace: 'Mệnh',
          term: 'Cách Minh Lộc Ám Lộc',
          conditionVi: `Mệnh (${menh.branchVi}) có ${mStar} cư trực tiếp và cung nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}`,
          placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [mHost]))}; nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}.`,
          flipConditionVi: kit.buildFlipCondition(
            'chỉ áp dụng cho quan hệ nhị hợp giữa Hóa Lộc và Lộc Tồn (tách riêng với Song Lộc đồng cung); bị chặn nếu thiếu một sao ở cung nhị hợp hoặc gặp Tuần/Triệt, Không–Kiếp, Đại/Tiểu Hao, sát tinh',
          ),
          practicalCueVi:
            'Chủ động kết nối nguồn lực công khai với các kênh hợp tác hậu thuẫn thầm lặng để tối ưu hiệu quả dài hạn.',
          meaningVi:
            'Cách Minh Lộc Ám Lộc tại Mệnh: thế sao mở ra thế hỗ trợ song song cả phần nổi lẫn phần ngầm, thuận cho việc duy trì dòng nguồn lực và cơ hội phát triển ổn định. Đây là diễn ý tham khảo theo cách cục, không bảo đảm thu nhập.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsFor(menhPf, [mHost], [fNh]),
        });
      }
    }
  }

  // --- Wave 2B: 14 verified medium II.19 Phân cục patterns (100% Web↔Server parity) ---
  const flankPrev = byIdx(idx - 1);
  const flankNext = byIdx(idx + 1);
  const findFlankPair = (a: string, b: string, majorOnly = false): [TopicPalaceInput, TopicPalaceInput] | null => {
    if (!flankPrev || !flankNext) return null;
    const check = (p: TopicPalaceInput, s: string) => (majorOnly ? hasDirectMajor(p, s) : hasPalaceResident(p, s));
    if (check(flankPrev, a) && check(flankNext, b)) return [flankPrev, flankNext];
    if (check(flankPrev, b) && check(flankNext, a)) return [flankNext, flankPrev];
    return null;
  };

  // II.19.1.2 Phủ Ấn Củng Thân
  const resolvedThan = than ?? palacesByBranch.find((p) => p.isThan);
  if (
    resolvedThan &&
    isPatternClear(resolvedThan) &&
    !hasDirectMajor(resolvedThan, 'Thiên Phủ') &&
    !hasDirectMajor(resolvedThan, 'Thiên Tướng')
  ) {
    const tIdx = resolvedThan.branchIndex;
    const thanTrines = [(tIdx + 4) % 12, (tIdx + 8) % 12];
    const pPhu = findMajorInIndices(palacesByBranch, thanTrines, 'Thiên Phủ');
    const pTuong = findMajorInIndices(palacesByBranch, thanTrines, 'Thiên Tướng');
    if (pPhu && pTuong) {
      const fPhu = ensureIlluminatingFact(pPhu, 'Thiên Phủ', kit.slugifyId, extraFacts, seenFactIds);
      const fTuong = ensureIlluminatingFact(pTuong, 'Thiên Tướng', kit.slugifyId, extraFacts, seenFactIds);
      let baseThanFact = thanFactId;
      if (!baseThanFact) {
        if (resolvedThan.branchIndex === menh.branchIndex) {
          baseThanFact = menhPf.palaceFactId;
        } else {
          const thanSlug = kit.slugifyId(resolvedThan.palaceName);
          baseThanFact = `tuvi:palace:${thanSlug}`;
          if (!seenFactIds.has(baseThanFact)) {
            seenFactIds.add(baseThanFact);
            extraFacts.push({
              factId: baseThanFact,
              system: 'tuvi-nam-phai',
              kind: 'palace_placement',
              palace: resolvedThan.palaceName,
              branchVi: resolvedThan.branchVi,
              summaryVi: `Cung Thân đồng cư ${resolvedThan.palaceName} đóng tại chi ${resolvedThan.branchVi}.`,
            });
          }
        }
      }
      rules.push({
        ruleId: `TB-19.1.2-than-${kit.slugifyId(resolvedThan.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.1.2',
        sourceId: 'TB-II.19.1.2',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.2',
        palace: 'Thân',
        term: 'Cách Phủ Ấn Củng Thân',
        conditionVi: `Cung Thân (${resolvedThan.palaceName}, ${resolvedThan.branchVi}) có Thiên Phủ và Thiên Tướng tam hợp chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `Cung Thân đồng cư ${resolvedThan.palaceName} (${resolvedThan.branchVi}): được Thiên Phủ và Thiên Tướng từ hai cung tam hợp chiếu về.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi cung Thân sạch Tuần/Triệt, sát tinh và được cả Thiên Phủ lẫn Thiên Tướng chiếu từ hai cung tam hợp (không tọa thủ trực tiếp ở Thân)',
        ),
        practicalCueVi: 'Về chặng trung vận (từ sau 30 tuổi), ưu tiên xây dựng nền tảng quản trị ổn định và mạng lưới đối tác tin cậy.',
        meaningVi:
          'Cách Phú cục Phủ Ấn Củng Thân tại cung Thân: thế sao mở ra thế hậu thuẫn vững vàng từ tam hợp, thuận cho việc củng cố uy tín và tích lũy bền bỉ theo đường dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.',
        direction: 'undetermined',
        status: 'matched',
        factIds: [baseThanFact, fPhu, fTuong],
      });
    }
  }

  // II.19.2.3 Phụ Bật Củng Chủ
  if (!menh.voChinhDieu && hasDirectBrightMajor(menh, 'Tử Vi') && isPatternClear(menh)) {
    const pTa = findStarInIndices(palacesByBranch, tamHopAndOpp, 'Tả Phụ');
    const pHuu = findStarInIndices(palacesByBranch, tamHopAndOpp, 'Hữu Bật');
    if (pTa && pHuu) {
      const fTa = ensureIlluminatingFact(pTa, 'Tả Phụ', kit.slugifyId, extraFacts, seenFactIds);
      const fHuu = ensureIlluminatingFact(pHuu, 'Hữu Bật', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-19.2.3-pbcc-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.3',
        sourceId: 'TB-II.19.2.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.3',
        palace: 'Mệnh',
        term: 'Cách Phụ Bật Củng Chủ',
        conditionVi: `Mệnh (${menh.branchVi}) có Tử Vi sáng tọa thủ trực tiếp, được cả Tả Phụ và Hữu Bật hội chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, ['Tử Vi']))}; có Tả Phụ và Hữu Bật hội chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'yêu cầu Tử Vi ở vị trí sáng (Miếu/Vượng/Đắc, loại Bình hòa) tọa thủ Mệnh và có đủ cả Tả Phụ lẫn Hữu Bật chiếu từ tam hợp/xung chiếu; chặn khi gặp Tuần/Triệt hoặc sát tinh',
        ),
        practicalCueVi: 'Phát huy năng lực điều phối tập thể, biết ủy quyền rõ ràng để tận dụng đội ngũ hỗ trợ xung quanh.',
        meaningVi:
          'Cách Quý cục Phụ Bật Củng Chủ tại Mệnh: thế sao mở ra thế có người trợ lực và đồng hành đắc lực, thuận cho vai trò điều phối và xây dựng uy tín lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, ['Tử Vi'], [fTa, fHuu]),
      });
    }
  }

  // II.19.2.6 Vũ Khúc Thủ Viên
  if (!menh.voChinhDieu && menh.branchVi === 'Mão' && hasDirectBrightMajor(menh, 'Vũ Khúc') && isPatternClear(menh)) {
    rules.push({
      ruleId: 'TB-19.2.6-vktv-mao',
      system: 'tuvi-nam-phai',
      section: 'II.19.2.6',
      sourceId: 'TB-II.19.2.6',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.6',
      palace: 'Mệnh',
      term: 'Cách Vũ Khúc Thủ Viên',
      conditionVi: 'Mệnh an tại Mão có Vũ Khúc (Đắc địa) tọa thủ trực tiếp, sạch sát tinh và Tuần/Triệt',
      placementVi: kit.describePalacePlacement(menh, ['Vũ Khúc']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Vũ Khúc cư trực tiếp tại Mệnh chi Mão (tinh bàn Tử Vi Mùi); bị chặn khi gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
      ),
      practicalCueVi: 'Dùng tinh thần quyết đoán và thực tế cho mục tiêu dài hạn, đồng thời kiểm soát rủi ro kỹ trước các quyết định lớn.',
      meaningVi:
        'Cách Quý cục Vũ Khúc Thủ Viên tại Mệnh (Mão): thế sao mở ra khí chất quyết đoán, năng lực hành động mạnh và thiên hướng tạo dựng vị thế bằng thực lực. Đây là diễn ý tham khảo chừng mực, không bảo đảm danh vị.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Vũ Khúc']),
    });
  }

  // II.19.2.17 Lộc Mã Bội Ấn
  if (!menh.voChinhDieu && hasDirectBrightMajor(menh, 'Thiên Tướng') && isPatternClear(menh, ['Thiên Hình'])) {
    const pairLt = findFlankPair('Lộc Tồn', 'Thiên Mã');
    const pairHl = pairLt ? null : findFlankPair('Hóa Lộc', 'Thiên Mã');
    const matchedPair = pairLt ?? pairHl;
    if (matchedPair) {
      const locName = pairLt ? 'Lộc Tồn' : 'Hóa Lộc';
      const fLoc = ensureIlluminatingFact(matchedPair[0], locName, kit.slugifyId, extraFacts, seenFactIds);
      const fMa = ensureIlluminatingFact(matchedPair[1], 'Thiên Mã', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-19.2.17-lmba-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.17',
        sourceId: 'TB-II.19.2.17',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.17',
        palace: 'Mệnh',
        term: 'Cách Lộc Mã Bội Ấn',
        conditionVi: `Mệnh (${menh.branchVi}) có Thiên Tướng sáng tọa thủ, giáp hai bên bởi ${locName} và Thiên Mã, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, ['Thiên Tướng']))}; hai cung giáp có ${locName} và Thiên Mã.`,
        flipConditionVi: kit.buildFlipCondition(
          'yêu cầu Thiên Tướng ở vị trí sáng (Miếu/Vượng/Đắc, loại Hãm tại Mão/Dậu) cư trực tiếp và có Lộc (Lộc Tồn hoặc Hóa Lộc) cùng Thiên Mã giáp hai bên cung; chặn khi gặp Thiên Hình, Tuần/Triệt, sát tinh',
        ),
        practicalCueVi: 'Kết hợp sự chuẩn mực trong quản trị cùng tư duy mở rộng thị trường hoặc công việc gắn với sự linh hoạt di chuyển.',
        meaningVi:
          'Cách Quý cục Lộc Mã Bội Ấn tại Mệnh: thế sao mở ra thế cân bằng giữa uy tín quản trị và dòng cơ hội năng động từ bên ngoài, thuận cho phát triển nghề nghiệp và nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm phú quý.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, ['Thiên Tướng'], [fLoc, fMa]),
      });
    }
  }

  // II.19.2.19 Mã Đầu Đới Kiếm
  if (
    menh.branchVi === 'Ngọ' &&
    !menh.tuanTrung &&
    !menh.trietLo &&
    !hasPalaceResident(menh, 'Hóa Kỵ') &&
    hasPalaceResident(menh, 'Kình Dương')
  ) {
    const pHinh = findStarInIndices(palacesByBranch, tamPhuongTuChinh, 'Thiên Hình');
    const pMa = findStarInIndices(palacesByBranch, tamPhuongTuChinh, 'Thiên Mã');
    if (pHinh && pMa) {
      const localFocus: string[] = ['Kình Dương'];
      const extraIds: string[] = [];
      if (pHinh.branchIndex === idx) localFocus.push('Thiên Hình');
      else extraIds.push(ensureIlluminatingFact(pHinh, 'Thiên Hình', kit.slugifyId, extraFacts, seenFactIds));
      if (pMa.branchIndex === idx) localFocus.push('Thiên Mã');
      else extraIds.push(ensureIlluminatingFact(pMa, 'Thiên Mã', kit.slugifyId, extraFacts, seenFactIds));
      rules.push({
        ruleId: 'TB-19.2.19-mddk-ngo',
        system: 'tuvi-nam-phai',
        section: 'II.19.2.19',
        sourceId: 'TB-II.19.2.19',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.19',
        palace: 'Mệnh',
        term: 'Cách Mã Đầu Đới Kiếm',
        conditionVi: 'Mệnh tại Ngọ có Kình Dương cư trực tiếp, hội Thiên Hình và Thiên Mã trong tam phương tứ chính, sạch Tuần/Triệt và Hóa Kỵ',
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, ['Kình Dương']))}; tam phương tứ chính hội Thiên Hình và Thiên Mã.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ xảy ra khi Mệnh an tại Ngọ có Kình Dương cư trực tiếp đồng thời hội đủ Thiên Hình và Thiên Mã trong tam phương tứ chính; chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ',
          ['Kình Dương'],
        ),
        practicalCueVi: 'Chuyển hóa bản lĩnh quyết liệt và tinh thần xông pha vào các nhiệm vụ đòi hỏi kỷ luật cao, tránh nóng vội trong tranh chấp.',
        meaningVi:
          'Cách Mã Đầu Đới Kiếm tại Mệnh (Ngọ): khí chất cho thấy khí chất can trường, dứt khoát và chịu được áp lực lớn khi đảm nhiệm vai trò tiên phong hoặc quản trị kỷ luật. Đây là diễn ý khí chất tham khảo, không suy diễn xung đột hay biến cố.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, localFocus, extraIds),
      });
    }
  }

  // II.19.2.20 Kình Dương Nhập Mệnh
  if (
    ['Thìn', 'Tuất', 'Sửu', 'Mùi'].includes(menh.branchVi) &&
    !menh.tuanTrung &&
    !menh.trietLo &&
    !hasPalaceResident(menh, 'Hóa Kỵ') &&
    hasPalaceResident(menh, 'Kình Dương')
  ) {
    rules.push({
      ruleId: `TB-19.2.20-kdnm-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.2.20',
      sourceId: 'TB-II.19.2.20',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.20',
      palace: 'Mệnh',
      term: 'Cách Kình Dương Nhập Mệnh',
      conditionVi: `Mệnh tại Tứ Mộ (${menh.branchVi}) có Kình Dương (Đắc địa) cư trực tiếp, sạch Tuần/Triệt và Hóa Kỵ`,
      placementVi: kit.describePalacePlacement(menh, ['Kình Dương']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Kình Dương cư trực tiếp Mệnh tại Tứ Mộ (Thìn/Tuất/Sửu/Mùi — chỉ xuất hiện ở năm can Âm); chặn khi gặp Tuần/Triệt hoặc Hóa Kỵ',
        ['Kình Dương'],
      ),
      practicalCueVi: 'Phát huy nghị lực tự thân và sự sắc bén khi xử lý việc khó, đi kèm tiết chế sự cứng rắn trong giao tiếp hằng ngày.',
      meaningVi:
        'Cách Kình Dương Nhập Mệnh tại Tứ Mộ (Đắc địa): thế sao mở ra nghị lực mạnh, tinh thần quyết đoán và sức bền vượt trở ngại trong công việc thực chiến. Đây là diễn ý khí chất tham khảo, không suy diễn bạo lực hay biến cố.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Kình Dương']),
    });
  }

  // II.19.2.21 Tọa Quý Hướng Quý
  if (isPatternClear(menh)) {
    const pViet = hasPalaceResident(menh, 'Thiên Khôi') ? findStarInIndices(palacesByBranch, tamHopAndOpp, 'Thiên Việt') : undefined;
    const pKhoi = !pViet && hasPalaceResident(menh, 'Thiên Việt') ? findStarInIndices(palacesByBranch, tamHopAndOpp, 'Thiên Khôi') : undefined;
    if (pViet || pKhoi) {
      const mStar = pViet ? 'Thiên Khôi' : 'Thiên Việt';
      const aStar = pViet ? 'Thiên Việt' : 'Thiên Khôi';
      const fA = ensureIlluminatingFact((pViet ?? pKhoi)!, aStar, kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-19.2.21-tqhq-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.21',
        sourceId: 'TB-II.19.2.21',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.21',
        palace: 'Mệnh',
        term: 'Cách Tọa Quý Hướng Quý',
        conditionVi: `Mệnh (${menh.branchVi}) có ${mStar} tọa thủ trực tiếp và có ${aStar} hội chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [mStar]))}; có ${aStar} hội chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ xảy ra khi một sao Khôi/Việt cư trực tiếp và sao còn lại chiếu từ tam hợp hoặc đối cung (6/10 can năm); bị chặn khi gặp Tuần/Triệt hoặc sát tinh',
        ),
        practicalCueVi: 'Chủ động giữ chữ tín và mở rộng kết nối học thuật, chuyên môn để tận dụng cơ hội gặp người cố vấn tốt.',
        meaningVi:
          'Cách Quý cục Tọa Quý Hướng Quý tại Mệnh: thế sao mở ra khí chất chín chắn, ham học hỏi và dễ gặp người nâng đỡ, chỉ dẫn đúng lúc trên đường học vấn và công việc. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [mStar], [fA]),
      });
    }
  }

  // II.19.2.22 Văn Tinh Ám Củng
  if (isPatternClear(menh)) {
    const pKhuc =
      hasPalaceResident(menh, 'Văn Xương') && !hasPalaceResident(menh, 'Văn Khúc')
        ? findStarInIndices(palacesByBranch, tamHopAndOpp, 'Văn Khúc')
        : undefined;
    const pXuong =
      !pKhuc && hasPalaceResident(menh, 'Văn Khúc') && !hasPalaceResident(menh, 'Văn Xương')
        ? findStarInIndices(palacesByBranch, tamHopAndOpp, 'Văn Xương')
        : undefined;
    if (pKhuc || pXuong) {
      const mStar = pKhuc ? 'Văn Xương' : 'Văn Khúc';
      const aStar = pKhuc ? 'Văn Khúc' : 'Văn Xương';
      const fA = ensureIlluminatingFact((pKhuc ?? pXuong)!, aStar, kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-19.2.22-vtac-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.22',
        sourceId: 'TB-II.19.2.22',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.22',
        palace: 'Mệnh',
        term: 'Cách Văn Tinh Ám Củng',
        conditionVi: `Mệnh (${menh.branchVi}) có ${mStar} tọa thủ trực tiếp và có ${aStar} hội chiếu, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [mStar]))}; có ${aStar} hội chiếu.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ xảy ra ở 6/12 giờ sinh khi Văn Xương và Văn Khúc ở thế tam hợp hoặc xung chiếu (không đồng cung); bị chặn khi gặp Tuần/Triệt, Hóa Kỵ hoặc sát tinh',
        ),
        practicalCueVi: 'Tận dụng lợi thế diễn đạt, tư duy mạch lạc và khả năng tiếp thu tri thức để xây dựng chiều sâu chuyên môn.',
        meaningVi:
          'Cách Quý cục Văn Tinh Ám Củng tại Mệnh: thế sao mở ra tư duy sáng rõ, có khiếu học thuật, diễn đạt hoặc thẩm mỹ, thuận cho việc xây dựng uy tín bằng tri thức. Đây là diễn ý tham khảo theo cách cục, không bảo đảm khoa bảng.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [mStar], [fA]),
      });
    }
  }

  // II.19.2.24 Quyền Lộc Sinh Phùng
  if (
    isPatternClear(menh) &&
    hasPalaceResident(menh, 'Hóa Quyền') &&
    (hasPalaceResident(menh, 'Hóa Lộc') || hasPalaceResident(menh, 'Lộc Tồn')) &&
    hasPalaceResident(menh, 'Tràng Sinh')
  ) {
    const locStar = hasPalaceResident(menh, 'Hóa Lộc') ? 'Hóa Lộc' : 'Lộc Tồn';
    const qHost = [...menh.majorStars, ...menh.minorStars].find((s) => s.name === 'Hóa Quyền' || s.sihuaTransform === 'Hóa Quyền')?.name ?? 'Hóa Quyền';
    const lHost = locStar === 'Hóa Lộc'
      ? [...menh.majorStars, ...menh.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
      : 'Lộc Tồn';
    const focus = [...new Set([qHost, lHost, 'Tràng Sinh'])];
    rules.push({
      ruleId: `TB-19.2.24-qlsp-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.2.24',
      sourceId: 'TB-II.19.2.24',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.24',
      palace: 'Mệnh',
      term: 'Cách Quyền Lộc Sinh Phùng',
      conditionVi: `Mệnh (${menh.branchVi}) đồng cung Hóa Quyền, ${locStar} và Tràng Sinh, sạch sát tinh và Tuần/Triệt`,
      placementVi: kit.describePalacePlacement(menh, ['Hóa Quyền', locStar, 'Tràng Sinh']),
      flipConditionVi: kit.buildFlipCondition(
        'giữ đúng định nghĩa đồng cung 3 sao Hóa Quyền + Lộc (Hóa Lộc/Lộc Tồn) + Tràng Sinh của Tân Biên; thiếu một sao hoặc gặp Tuần/Triệt, sát tinh thì không thành cách',
      ),
      practicalCueVi: 'Kết hợp năng lực chủ động điều phối với tinh thần nuôi dưỡng giá trị bền vững để mở rộng cơ hội dài hạn.',
      meaningVi:
        'Cách Quý cục Quyền Lộc Sinh Phùng tại Mệnh: thế sao mở ra sự hội tụ đồng bộ giữa năng lực tự chủ, sức bền phát triển và cơ hội tạo nguồn lực. Đây là diễn ý tham khảo theo cách cục, không bảo đảm danh vị hay tài sản.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, focus),
    });
  }

  // II.19.2.25 Khoa Minh Lộc Ám
  if (isPatternClear(menh)) {
    const nhiHop = byIdx((13 - idx) % 12);
    if (nhiHop && !nhiHop.tuanTrung && !nhiHop.trietLo) {
      const mHasKhoa = hasPalaceResident(menh, 'Hóa Khoa');
      const mHasLoc = hasPalaceResident(menh, 'Lộc Tồn') || hasPalaceResident(menh, 'Hóa Lộc');
      const nhHasKhoa = hasPalaceResident(nhiHop, 'Hóa Khoa');
      const nhHasLoc = hasPalaceResident(nhiHop, 'Lộc Tồn') || hasPalaceResident(nhiHop, 'Hóa Lộc');
      const caseA = mHasKhoa && !mHasLoc && nhHasLoc;
      const caseB = mHasLoc && !mHasKhoa && nhHasKhoa;
      if (caseA || caseB) {
        const mStar = caseA ? 'Hóa Khoa' : hasPalaceResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
        const nhStar = caseA ? (hasPalaceResident(nhiHop, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc') : 'Hóa Khoa';
        const mHost =
          mStar === 'Lộc Tồn'
            ? 'Lộc Tồn'
            : [...menh.majorStars, ...menh.minorStars].find((s) => s.name === mStar || s.sihuaTransform === mStar)?.name ?? mStar;
        const fNh = ensureIlluminatingFact(nhiHop, nhStar, kit.slugifyId, extraFacts, seenFactIds);
        rules.push({
          ruleId: `TB-19.2.25-kmla-${kit.slugifyId(menh.branchVi)}`,
          system: 'tuvi-nam-phai',
          section: 'II.19.2.25',
          sourceId: 'TB-II.19.2.25',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.25',
          palace: 'Mệnh',
          term: 'Cách Khoa Minh Lộc Ám',
          conditionVi: `Mệnh (${menh.branchVi}) có ${mStar} cư trực tiếp và cung nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}`,
          placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [mHost]))}; nhị hợp ${nhiHop.palaceName} (${nhiHop.branchVi}) có ${nhStar}.`,
          flipConditionVi: kit.buildFlipCondition(
            'kiểm tra quan hệ nhị hợp (Lục Hợp) giữa Hóa Khoa và Lộc Tồn/Hóa Lộc; bị chặn nếu cung Mệnh hoặc cung nhị hợp gặp Tuần/Triệt, hay Mệnh gặp sát tinh',
          ),
          practicalCueVi: 'Lấy uy tín học thuật, chuyên môn làm mặt nổi và nuôi dưỡng nền tảng tài chính bền vững song hành.',
          meaningVi:
            'Cách Quý cục Khoa Minh Lộc Ám tại Mệnh: thế sao mở ra thế danh tiếng chuyên môn đi cùng nguồn lực hậu thuẫn kín đáo, thuận cho sự bền vững lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm chức vị.',
          direction: 'undetermined',
          status: 'matched',
          factIds: factIdsFor(menhPf, [mHost], [fNh]),
        });
      }
    }
  }

  // II.19.2.27 Tài Ấn Giáp Lộc
  if (['Dần', 'Thân'].includes(menh.branchVi) && isPatternClear(menh) && (hasPalaceResident(menh, 'Lộc Tồn') || hasPalaceResident(menh, 'Hóa Lộc'))) {
    const flankVt = findFlankPair('Vũ Khúc', 'Thiên Tướng', true);
    if (flankVt) {
      const locStar = hasPalaceResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
      const locHost = locStar === 'Hóa Lộc'
        ? [...menh.majorStars, ...menh.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
        : 'Lộc Tồn';
      const fVu = ensureIlluminatingFact(flankVt[0], 'Vũ Khúc', kit.slugifyId, extraFacts, seenFactIds);
      const fTuong = ensureIlluminatingFact(flankVt[1], 'Thiên Tướng', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-19.2.27-tagl-${kit.slugifyId(menh.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.2.27',
        sourceId: 'TB-II.19.2.27',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.2.27',
        palace: 'Mệnh',
        term: 'Cách Tài Ấn Giáp Lộc',
        conditionVi: `Mệnh (${menh.branchVi}) có ${locStar} cư trực tiếp, hai cung giáp có Vũ Khúc và Thiên Tướng, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(menh, [locHost]))}; hai cung giáp có Vũ Khúc và Thiên Tướng.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ xảy ra tại Dần (giáp Sửu–Mão) hoặc Thân (giáp Mùi–Dậu) nơi Vũ Khúc và Thiên Tướng giáp cung; chặn khi gặp Tuần/Triệt hoặc sát tinh',
        ),
        practicalCueVi: 'Tận dụng nền tảng thực tế về quản trị tài chính và chuẩn mực công việc để củng cố vị thế ổn định.',
        meaningVi:
          'Cách Quý cục Tài Ấn Giáp Lộc tại Mệnh: thế sao mở ra thế bao bọc giữa tính thực tế và sự chuẩn mực quanh nguồn lộc, thuận cho tích lũy và uy tín. Đây là diễn ý tham khảo theo cách cục, không bảo đảm giàu sang.',
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(menhPf, [locHost], [fVu, fTuong]),
      });
    }
  }

  // II.19.3.1 Sinh Bất Phùng Thời
  if (
    !menh.voChinhDieu &&
    ['Dần', 'Thân'].includes(menh.branchVi) &&
    menh.majorStars.length === 1 &&
    menh.majorStars[0]?.name === 'Liêm Trinh' &&
    kit.formatBrightnessVi(menh.majorStars[0].brightness) === 'Vượng' &&
    (menh.tuanTrung || menh.trietLo)
  ) {
    const liemTtLabel = menh.tuanTrung && menh.trietLo ? 'Tuần Trung và Triệt Lộ' : menh.tuanTrung ? 'Tuần Trung' : 'Triệt Lộ';
    rules.push({
      ruleId: `TB-19.3.1-sbpt-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.3.1',
      sourceId: 'TB-II.19.3.1',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.1',
      palace: 'Mệnh',
      term: 'Cách Sinh Bất Phùng Thời',
      conditionVi: `Mệnh tại ${menh.branchVi} có Liêm Trinh đơn thủ (Vượng địa) gặp ${liemTtLabel} án ngữ`,
      placementVi: kit.describePalacePlacement(menh, ['Liêm Trinh']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Liêm Trinh đơn thủ Vượng địa tại Dần/Thân gặp Tuần hoặc Triệt án ngữ; nếu sạch Tuần/Triệt sẽ trở về nhánh thuận nhánh đối chiếu riêng',
        ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'],
      ),
      practicalCueVi: 'Giữ sự kiên nhẫn theo đường dài, tích lũy thực lực chờ đúng thời điểm chín muồi thay vì nản chí ở giai đoạn đầu.',
      meaningVi:
        `Bố cục này lưu ý thế Liêm Trinh Vượng tại ${menh.branchVi} gặp ${liemTtLabel} án ngữ dễ tạo cảm giác chậm gặp thời cơ hoặc năng lực chưa được ghi nhận sớm như kỳ vọng. Đây là lời nhắc kiên trì theo nhịp dài hạn, không gán nhãn cố định về thân phận.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Liêm Trinh'], markFactIds(menh, kit.slugifyId)),
    });
  }

  // II.19.3.6 Lộc Phùng Lưỡng Sát
  if (
    (hasPalaceResident(menh, 'Lộc Tồn') || hasPalaceResident(menh, 'Hóa Lộc')) &&
    hasPalaceResident(menh, 'Địa Không') &&
    hasPalaceResident(menh, 'Địa Kiếp')
  ) {
    const locStar = hasPalaceResident(menh, 'Lộc Tồn') ? 'Lộc Tồn' : 'Hóa Lộc';
    const locHost = locStar === 'Hóa Lộc'
      ? [...menh.majorStars, ...menh.minorStars].find((s) => s.name === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Lộc')?.name ?? 'Hóa Lộc'
      : 'Lộc Tồn';
    const focus = [...new Set([locHost, 'Địa Không', 'Địa Kiếp'])];
    rules.push({
      ruleId: `TB-19.3.6-lpls-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.3.6',
      sourceId: 'TB-II.19.3.6',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.6',
      palace: 'Mệnh',
      term: 'Cách Lộc Phùng Lưỡng Sát',
      conditionVi: `Mệnh (${menh.branchVi}) có ${locStar} đồng cung cả Địa Không và Địa Kiếp`,
      placementVi: kit.describePalacePlacement(menh, focus),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Lộc Tồn hoặc Hóa Lộc đồng cung đồng thời cả Địa Không và Địa Kiếp tại Mệnh (xảy ra ở giờ Tý tại Hợi hoặc giờ Ngọ tại Tỵ)',
        ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'],
      ),
      practicalCueVi: 'Ưu tiên quỹ dự phòng tách riêng và quản trị rủi ro chặt khi dòng tiền tăng nhanh để tránh hao hụt đột ngột.',
      meaningVi:
        'Bố cục này lưu ý tổ hợp Lộc đồng cung cả Địa Không và Địa Kiếp tại Mệnh khiến nhịp tích lũy dễ biến động mạnh, kiếm nhanh nhưng khó giữ nếu chủ quan. Đây là điểm nhắc kỷ luật tài chính, không gán nhãn cố định.',
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, focus),
    });
  }

  // II.19.3.8 Mã Lạc Không Vong
  if (['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(menh.branchVi) && hasPalaceResident(menh, 'Thiên Mã') && (menh.tuanTrung || menh.trietLo)) {
    const maTtLabel = menh.tuanTrung && menh.trietLo ? 'Tuần Trung và Triệt Lộ' : menh.tuanTrung ? 'Tuần Trung' : 'Triệt Lộ';
    rules.push({
      ruleId: `TB-19.3.8-mlkv-${kit.slugifyId(menh.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.3.8',
      sourceId: 'TB-II.19.3.8',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.3.8',
      palace: 'Mệnh',
      term: 'Cách Mã Lạc Không Vong',
      conditionVi: `Mệnh tại ${menh.branchVi} có Thiên Mã cư trực tiếp gặp ${maTtLabel} án ngữ`,
      placementVi: kit.describePalacePlacement(menh, ['Thiên Mã']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Thiên Mã cư trực tiếp tại Mệnh (Tứ Sinh Dần/Thân/Tỵ/Hợi) gặp Tuần Trung hoặc Triệt Lộ án ngữ; sạch Tuần/Triệt thì không kích hoạt',
        ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'],
      ),
      practicalCueVi: 'Chuẩn bị kỹ kế hoạch dự phòng trước mỗi lần dịch chuyển, đổi hướng công việc để giảm hao sức ở chặng khởi đầu.',
      meaningVi:
        `Bố cục này lưu ý Thiên Mã tại Mệnh gặp ${maTtLabel} án ngữ dễ khiến nỗ lực bôn ba, xoay chuyển giai đoạn đầu gặp nhiều lực cản hơn dự tính. Đây là lời nhắc chuẩn bị phương án dự phòng, không định mệnh hóa kết cục.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(menhPf, ['Thiên Mã'], markFactIds(menh, kit.slugifyId)),
    });
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

export function extractExpandedWealthPhanCucRules(
  palacesByBranch: readonly TopicPalaceInput[],
  palace: TopicPalaceInput,
  pf: PalaceFactsBundle,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();
  const palaceLabel = palace.palaceName;
  const palaceSlug = kit.slugifyId(palaceLabel);
  const byIdx = (i: number) => palacesByBranch.find((p) => p.branchIndex === ((i % 12) + 12) % 12);

  // II.19.1.3 Kim Sán Quang Huy — Thái Dương đơn thủ Miếu địa tại Ngọ
  if (
    !palace.voChinhDieu &&
    palace.branchVi === 'Ngọ' &&
    palace.majorStars.length === 1 &&
    palace.majorStars[0]?.name === 'Thái Dương' &&
    kit.formatBrightnessVi(palace.majorStars[0].brightness) === 'Miếu' &&
    isPatternClear(palace, ['Thiên Hình'])
  ) {
    extraAllowedSourceIds.push('TB-II.3.5');
    rules.push({
      ruleId: `TB-II.19.1.3-kim-san-quang-huy-${palaceSlug}`,
      system: 'tuvi-nam-phai',
      section: 'II.19.1.3',
      sourceId: 'TB-II.19.1.3',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.3; đối chiếu độ Miếu tại mục 3.5',
      palace: palaceLabel,
      term: 'Cách Kim Sán Quang Huy (Thái Dương Ngọ)',
      conditionVi: `${palaceLabel} an tại Ngọ có Thái Dương đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt`,
      placementVi: kit.describePalacePlacement(palace, ['Thái Dương']),
      flipConditionVi: kit.buildFlipCondition(
        'chỉ áp dụng khi Thái Dương đơn thủ Miếu địa trực tiếp tại Ngọ; khác hẳn các chi khác (nhất là Tý Hãm) hoặc khi gặp Tuần/Triệt, sát tinh, Hóa Kỵ, Thiên Hình',
      ),
      meaningVi: `Cách Phú cục Kim Sán Quang Huy tại ${palaceLabel} (Ngọ, Thái Dương đơn thủ Miếu địa, sạch sát tinh và Tuần/Triệt): thế sao mở ra nền tảng tích lũy minh bạch và cơ hội mở rộng nguồn lực tài chính, cơ nghiệp vững vàng. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: factIdsFor(pf, ['Thái Dương']),
    });
  }

  // II.19.1.4 Nhật, Nguyệt Giáp Tài
  if (!palace.voChinhDieu && isPatternClear(palace)) {
    const names = new Set(palace.majorStars.map((s) => s.name));
    const ty = byIdx(0);
    const dan = byIdx(2);
    const ngo = byIdx(6);
    const than = byIdx(8);
    const suuCase =
      palace.branchVi === 'Sửu' &&
      palace.majorStars.length === 2 &&
      names.has('Vũ Khúc') &&
      names.has('Tham Lang') &&
      Boolean(ty && dan && hasDirectBrightMajor(ty, 'Thái Âm') && hasDirectBrightMajor(dan, 'Thái Dương'));
    const muiCase =
      palace.branchVi === 'Mùi' &&
      palace.majorStars.length === 1 &&
      names.has('Thiên Phủ') &&
      Boolean(ngo && than && hasDirectBrightMajor(ngo, 'Thái Dương') && hasDirectBrightMajor(than, 'Thái Âm'));

    if (suuCase || muiCase) {
      const residentNames = suuCase ? ['Vũ Khúc', 'Tham Lang'] : ['Thiên Phủ'];
      const flankText = suuCase
        ? 'Thái Âm sáng tại Tý và Thái Dương sáng tại Dần giáp cung'
        : 'Thái Dương sáng tại Ngọ và Thái Âm sáng tại Thân giáp cung';
      const f1 = suuCase
        ? ensureIlluminatingFact(ty!, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds)
        : ensureIlluminatingFact(ngo!, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds);
      const f2 = suuCase
        ? ensureIlluminatingFact(dan!, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds)
        : ensureIlluminatingFact(than!, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.1.4-nhat-nguyet-giap-tai-${palaceSlug}-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.1.4',
        sourceId: 'TB-II.19.1.4',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.4',
        palace: palaceLabel,
        term: 'Cách Nhật, Nguyệt Giáp Tài',
        conditionVi: `${palaceLabel} tại ${palace.branchVi} (${residentNames.join(' – ')}) có ${flankText}, sạch sát tinh và Tuần/Triệt`,
        placementVi: `${stripTrailingPeriod(kit.describePalacePlacement(palace, residentNames))}; có ${flankText}.`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ khớp đúng 2 cấu hình Nhật–Nguyệt đều sáng giáp cung (Sửu Vũ–Tham giáp Tý Âm + Dần Dương; Mùi Thiên Phủ giáp Ngọ Dương + Thân Âm); loại trừ hoàn toàn trường hợp Nhật–Nguyệt Hãm giáp cung (Vũ–Tham tại Mùi hoặc Thiên Phủ tại Sửu) và bị chặn khi gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
        ),
        meaningVi: `Cách Phú cục Nhật, Nguyệt Giáp Tài tại ${palaceLabel} (${palace.branchVi}, ${residentNames.join(' – ')} có ${flankText}, sạch sát tinh và Tuần/Triệt): thế sao mở ra thế hỗ trợ hai bên thuận cho việc tích lũy, giữ nền tài chính và gầy dựng cơ nghiệp lâu dài. Đây là diễn ý tham khảo theo cách cục, không bảo đảm mức tài sản.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: factIdsFor(pf, residentNames, [f1, f2]),
      });
    }
  }

  // II.19.1.5 Nhật, Nguyệt Chiếu Bích — strictly VCD Sửu/Mùi + opposite Nhật–Nguyệt (ZERO borrowed-star promotion!)
  if (
    palace.voChinhDieu &&
    palace.majorStars.length === 0 &&
    ['Sửu', 'Mùi'].includes(palace.branchVi) &&
    isPatternClear(palace)
  ) {
    const opp = byIdx(palace.branchIndex + 6);
    if (
      opp &&
      !opp.voChinhDieu &&
      opp.majorStars.length === 2 &&
      hasDirectMajor(opp, 'Thái Dương') &&
      hasDirectMajor(opp, 'Thái Âm')
    ) {
      const fSun = ensureIlluminatingFact(opp, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds);
      const fMoon = ensureIlluminatingFact(opp, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-II.19.1.5-nhat-nguyet-chieu-bich-${palaceSlug}-${kit.slugifyId(palace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'II.19.1.5',
        sourceId: 'TB-II.19.1.5',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 19.1.5',
        palace: palaceLabel,
        term: 'Cách Nhật, Nguyệt Chiếu Bích',
        conditionVi: `${palaceLabel} (${palace.branchVi}, Vô Chính Diệu) được cặp Thái Dương – Thái Âm từ đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu`,
        placementVi: `Cung ${palaceLabel} (${palace.branchVi}, Vô Chính Diệu) được cặp Thái Dương – Thái Âm từ đối cung ${opp.palaceName} (${opp.branchVi}) xung chiếu (không tính như sao cư trực tiếp).`,
        flipConditionVi: kit.buildFlipCondition(
          'chỉ áp dụng khi cung là Vô Chính Diệu tại Sửu/Mùi và đối cung có Thái Dương – Thái Âm đồng cung thực sự xung chiếu (không nâng sao mượn thành sao cư trực tiếp); khác với Nhật–Nguyệt đồng cung trực tiếp và bị chặn nếu cung gặp Tuần/Triệt, sát tinh hoặc Hóa Kỵ',
        ),
      meaningVi: `Cách Phú cục Nhật, Nguyệt Chiếu Bích tại ${palaceLabel} (${palace.branchVi}, Vô Chính Diệu được cặp Thái Dương – Thái Âm từ đối cung ${opp.palaceName} ${opp.branchVi} xung chiếu theo diện sao mượn chiếu, không tính như sao cư trực tiếp): mở ra tín hiệu thuận cho khả năng gây dựng nền nhà đất và tích lũy bền bỉ. Không bảo đảm sở hữu tài sản.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: [pf.palaceFactId, fSun, fMoon],
      });
    }
  }

  // Part C — II.7.63 (VCD Điền Trạch) & II.12.56 (VCD Tài Bạch)
  if (palaceLabel === 'Điền Trạch') {
    const dtVcd = extractTanBienDienTrachVcdRule(palace, pf, palacesByBranch, kit);
    for (const f of dtVcd.extraFacts) {
      if (!seenFactIds.has(f.factId)) {
        seenFactIds.add(f.factId);
        extraFacts.push(f);
      }
    }
    extraAllowedSourceIds.push(...dtVcd.extraAllowedSourceIds);
    rules.push(...dtVcd.rules);
  } else if (palaceLabel === 'Tài Bạch') {
    const tbVcd = extractTanBienTaiBachVcdRule(palace, pf, palacesByBranch, kit);
    for (const f of tbVcd.extraFacts) {
      if (!seenFactIds.has(f.factId)) {
        seenFactIds.add(f.factId);
        extraFacts.push(f);
      }
    }
    extraAllowedSourceIds.push(...tbVcd.extraAllowedSourceIds);
    rules.push(...tbVcd.rules);
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

/**
 * Part C — II.7.63: Vô Chính Diệu tại Điền Trạch (Tài–Điền).
 * Self-built property path (`tự gây dựng cơ nghiệp`) with Tuần/Triệt and bright Nhật–Nguyệt chiếu exceptions.
 * Yields to II.7.33 when both Tuần Trung and Triệt Lộ co-occur. Strictly labels opposite stars as `sao mượn chiếu`.
 */
export function extractTanBienDienTrachVcdRule(
  dienTrach: TopicPalaceInput,
  dtPf: PalaceFactsBundle,
  palacesByBranch: readonly TopicPalaceInput[],
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  if (!dienTrach.voChinhDieu && dienTrach.majorStars.length > 0) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }
  // II.7.33 explicitly subordinates Điền Trạch when both Tuần and Triệt co-occur.
  if (dienTrach.tuanTrung && dienTrach.trietLo) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }

  const opp = palacesByBranch.find((x) => x.branchIndex === (dienTrach.branchIndex + 6) % 12);
  const borrowedNames = dienTrach.borrowedMajorStars.length > 0
    ? dienTrach.borrowedMajorStars.map((s) => s.name)
    : opp && !opp.voChinhDieu
      ? opp.majorStars.map((s) => s.name)
      : [];
  const borrowedFactIds = borrowedNames.map((n) =>
    ensureBorrowedStarFact(dienTrach, n, dtPf, kit.slugifyId, extraFacts, seenFactIds),
  );
  const borrowedClause = borrowedNames.length > 0
    ? `xung chiếu từ đối cung gồm ${borrowedNames.join(' và ')} theo diện sao mượn chiếu, không tính như chính tinh tọa thủ`
    : 'không có chính tinh tọa thủ và phải đọc kết hợp cùng tam phương tứ chính';

  const hasSingleTT = Boolean(dienTrach.tuanTrung) !== Boolean(dienTrach.trietLo);
  const ttLabel = dienTrach.tuanTrung ? 'Tuần Trung' : 'Triệt Lộ';
  const brightSunMoon = findBrightSunMoonIlluminating(dienTrach, palacesByBranch);
  const extraIds: string[] = [...borrowedFactIds];
  if (dienTrach.tuanTrung) extraIds.push(ensureMarkFact(dienTrach, 'tuan-trung', dtPf, kit.slugifyId, extraFacts, seenFactIds));
  if (dienTrach.trietLo) extraIds.push(ensureMarkFact(dienTrach, 'triet-lo', dtPf, kit.slugifyId, extraFacts, seenFactIds));

  let variant: 'tuan-triet' | 'nhat-nguyet-chieu' | 'tu-gay-dung' = 'tu-gay-dung';
  const direction: IndependentDirection = 'undetermined';
  let meaningVi: string;
  let practicalCueVi: string;

  if (hasSingleTT) {
    variant = 'tuan-triet';
    meaningVi = `Điền Trạch tại ${dienTrach.branchVi} thuộc thế Vô Chính Diệu nhưng có ${ttLabel} án ngữ che chắn — tuy hành trình vẫn thiên về tự gây dựng cơ nghiệp và dễ đổi chỗ ở vài lần ở giai đoạn đầu, nhưng về sau có cơ sở an cư vững vàng; các sao ${borrowedClause}. Không bảo đảm sở hữu nhà đất.`;
    practicalCueVi = `Chủ động lên kế hoạch tiết kiệm dài hạn cho chỗ ở riêng và không ngại nhịp chuyển đổi ban đầu khi ${ttLabel} đang án ngữ cung trống Điền Trạch (${dienTrach.branchVi}).`;
  } else if (brightSunMoon) {
    variant = 'nhat-nguyet-chieu';
    extraIds.push(
      ensureIlluminatingFact(brightSunMoon.sunPalace, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds),
      ensureIlluminatingFact(brightSunMoon.moonPalace, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds),
    );
    meaningVi = `Điền Trạch tại ${dienTrach.branchVi} thuộc thế Vô Chính Diệu được Thái Dương sáng và Thái Âm sáng chiếu về theo diện sao mượn chiếu — giúp quá trình tự gây dựng cơ nghiệp nhà đất dễ mở cơ hội cải thiện và ổn định dần, không tính như chính tinh tọa thủ. Không bảo đảm sở hữu nhà đất.`;
    practicalCueVi = 'Kết hợp nguồn lực tự tích lũy với tư vấn pháp lý minh bạch để tận dụng các thời điểm thuận nâng cấp không gian sống.';
  } else {
    meaningVi = `Điền Trạch tại ${dienTrach.branchVi} thuộc thế Vô Chính Diệu không có Tuần hay Triệt án ngữ và không có Nhật Nguyệt sáng chiếu — lộ trình nhà cửa nghiêng hẳn về tự gây dựng cơ nghiệp từng bước thay vì trông vào phần thừa hưởng sẵn, đồng thời cần đọc ${borrowedClause}. Không bảo đảm sở hữu nhà đất.`;
    practicalCueVi = 'Ưu tiên kế hoạch tích lũy đều đặn, giữ giấy tờ nhà đất rạch ròi và chọn phương án chỗ ở vừa sức trước khi mở rộng quy mô.';
  }

  extraAllowedSourceIds.push('TB-II.20.3');
  rules.push({
    ruleId: `TB-II.7.63-vcd-dien-trach-${variant}-${kit.slugifyId(dienTrach.branchVi)}`,
    system: 'tuvi-nam-phai',
    section: 'II.7.63',
    sourceId: 'TB-II.20.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 7.63: Vô Chính Diệu tại Điền Trạch',
    palace: 'Điền Trạch',
    term: 'Vô Chính Diệu tại Điền Trạch',
    conditionVi: `Cung Điền Trạch (${dienTrach.branchVi}) thuộc thế Vô Chính Diệu${hasSingleTT ? ` có ${ttLabel} án ngữ` : brightSunMoon ? ' được Thái Dương – Thái Âm sáng hội chiếu' : ' thiên về tự gây dựng cơ nghiệp'}`,
    placementVi: `Cung Điền Trạch (${dienTrach.branchVi}) Vô Chính Diệu — ${borrowedClause}.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: Điền Trạch Vô Chính Diệu đổi sắc thái khi có Tuần hoặc Triệt án ngữ hoặc được Thái Dương và Thái Âm đều sáng hội chiếu; nếu có đồng thời cả Tuần và Triệt thì chuyển sang nhánh đồng cung riêng; sao đối cung chỉ là sao mượn chiếu, không tính như chính tinh tọa thủ; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
    practicalCueVi,
    meaningVi,
    direction,
    status: 'matched',
    factIds: factIdsFor(dtPf, [], extraIds),
  });

  return { rules, extraAllowedSourceIds, extraFacts };
}

/**
 * Part C — II.12.56: Vô Chính Diệu tại Tài Bạch (Tài–Điền).
 * Steady earned wealth rather than sudden windfall unless aided by Tuần/Triệt (`trước khó sau giàu`)
 * or bright Nhật–Nguyệt chiếu. Strictly labels opposite stars as `sao mượn chiếu`, never `sao cư`.
 */
export function extractTanBienTaiBachVcdRule(
  taiBach: TopicPalaceInput,
  tbPf: PalaceFactsBundle,
  palacesByBranch: readonly TopicPalaceInput[],
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();

  if (!taiBach.voChinhDieu && taiBach.majorStars.length > 0) {
    return { rules, extraAllowedSourceIds, extraFacts };
  }

  const opp = palacesByBranch.find((x) => x.branchIndex === (taiBach.branchIndex + 6) % 12);
  const borrowedNames = taiBach.borrowedMajorStars.length > 0
    ? taiBach.borrowedMajorStars.map((s) => s.name)
    : opp && !opp.voChinhDieu
      ? opp.majorStars.map((s) => s.name)
      : [];
  const borrowedFactIds = borrowedNames.map((n) =>
    ensureBorrowedStarFact(taiBach, n, tbPf, kit.slugifyId, extraFacts, seenFactIds),
  );
  const borrowedClause = borrowedNames.length > 0
    ? `xung chiếu từ đối cung gồm ${borrowedNames.join(' và ')} theo diện sao mượn chiếu, không tính như chính tinh tọa thủ`
    : 'không có chính tinh tọa thủ và phải đọc kết hợp cùng tam phương tứ chính';

  const ttMarks = [
    ...(taiBach.tuanTrung ? ['Tuần Trung'] : []),
    ...(taiBach.trietLo ? ['Triệt Lộ'] : []),
  ];
  const hasTT = ttMarks.length > 0;
  const ttLabel = ttMarks.join(' và ');
  const brightSunMoon = findBrightSunMoonIlluminating(taiBach, palacesByBranch);
  const extraIds: string[] = [...borrowedFactIds];
  if (taiBach.tuanTrung) extraIds.push(ensureMarkFact(taiBach, 'tuan-trung', tbPf, kit.slugifyId, extraFacts, seenFactIds));
  if (taiBach.trietLo) extraIds.push(ensureMarkFact(taiBach, 'triet-lo', tbPf, kit.slugifyId, extraFacts, seenFactIds));

  let variant: 'tuan-triet' | 'nhat-nguyet-chieu' | 'tich-luy-deu' = 'tich-luy-deu';
  const direction: IndependentDirection = 'undetermined';
  let meaningVi: string;
  let practicalCueVi: string;

  if (hasTT) {
    variant = 'tuan-triet';
    meaningVi = `Tài Bạch tại ${taiBach.branchVi} thuộc thế Vô Chính Diệu nhưng có ${ttLabel} án ngữ nên mang nhịp trước khó sau giàu — giai đoạn đầu phải chắt chiu và rèn kỷ luật dòng tiền, càng về sau tích lũy càng vững vàng; các sao ${borrowedClause}. Không bảo đảm mức tài sản.`;
    practicalCueVi = `Giữ kiên nhẫn qua chặng khởi đầu mỏng vốn và duy trì kỷ luật tích lũy đều đặn để hiện thực hóa nhịp trước khó sau giàu tại Tài Bạch (${taiBach.branchVi}).`;
  } else if (brightSunMoon) {
    variant = 'nhat-nguyet-chieu';
    extraIds.push(
      ensureIlluminatingFact(brightSunMoon.sunPalace, 'Thái Dương', kit.slugifyId, extraFacts, seenFactIds),
      ensureIlluminatingFact(brightSunMoon.moonPalace, 'Thái Âm', kit.slugifyId, extraFacts, seenFactIds),
    );
    meaningVi = `Tài Bạch tại ${taiBach.branchVi} thuộc thế Vô Chính Diệu được Thái Dương sáng và Thái Âm sáng chiếu về theo diện sao mượn chiếu — mở ra nguồn thu sáng và bền từ năng lực công việc cùng quan hệ bên ngoài, không tính như chính tinh tọa thủ. Không bảo đảm mức tài sản.`;
    practicalCueVi = 'Phát huy uy tín chuyên môn và mở rộng kênh thu nhập minh bạch, đồng thời giữ ranh giới rõ giữa dòng tiền đều và khoản đầu tư rủi ro.';
  } else {
    meaningVi = `Tài Bạch tại ${taiBach.branchVi} thuộc thế Vô Chính Diệu không có Tuần hay Triệt án ngữ và không có Nhật Nguyệt sáng chiếu — tài lộc thiên về tích lũy bền từ công sức và chuyên môn đều đặn hơn là trông vào khoản thu đột biến, đồng thời phải đọc ${borrowedClause}. Không bảo đảm mức tài sản.`;
    practicalCueVi = 'Ưu tiên nguồn thu bền từ kỹ năng cốt lõi, duy trì quỹ dự phòng thanh khoản và tránh đặt cược vào các kênh lợi nhuận đột biến thiếu kiểm chứng.';
  }

  extraAllowedSourceIds.push('TB-II.20.3');
  rules.push({
    ruleId: `TB-II.12.56-vcd-tai-bach-${variant}-${kit.slugifyId(taiBach.branchVi)}`,
    system: 'tuvi-nam-phai',
    section: 'II.12.56',
    sourceId: 'TB-II.20.3',
    sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.56: Vô Chính Diệu tại Tài Bạch',
    palace: 'Tài Bạch',
    term: 'Vô Chính Diệu tại Tài Bạch',
    conditionVi: `Cung Tài Bạch (${taiBach.branchVi}) thuộc thế Vô Chính Diệu${hasTT ? ` có ${ttLabel} án ngữ` : brightSunMoon ? ' được Thái Dương – Thái Âm sáng hội chiếu' : ' tích lũy đều theo công sức'}`,
    placementVi: `Cung Tài Bạch (${taiBach.branchVi}) Vô Chính Diệu — ${borrowedClause}.`,
    flipConditionVi:
      'Điều kiện làm đổi lời luận: Tài Bạch Vô Chính Diệu khó kỳ vọng phát đột biến trừ khi có Tuần hoặc Triệt án ngữ theo nhịp trước khó sau giàu, hoặc được Thái Dương và Thái Âm đều sáng xung/hợp chiếu; sao đối cung chỉ là sao mượn chiếu, tuyệt đối không tính như chính tinh tọa thủ; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
    practicalCueVi,
    meaningVi,
    direction,
    status: 'matched',
    factIds: factIdsFor(tbPf, [], extraIds),
  });

  return { rules, extraAllowedSourceIds, extraFacts };
}

export function extractExpandedAnnualLuuDongRules(
  palacesByBranch: readonly TopicPalaceInput[],
  annual: TopicAnnualInput,
  scopeFactId: string,
  kit: ExpandedTopicHelperKit,
): ExpandedExtractorOutput {
  const rules: EvidenceMatchedRule[] = [];
  const extraAllowedSourceIds: string[] = [];
  const extraFacts: EvidenceFact[] = [];
  const seenFactIds = new Set<string>();
  const luuScope = `Sao lưu động năm ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}`;

  const ensurePalaceRefFact = (p: TopicPalaceInput): string => {
    const fid = `tuvi:palace:${kit.slugifyId(p.palaceName)}:${kit.slugifyId(p.branchVi)}`;
    if (!seenFactIds.has(fid)) {
      seenFactIds.add(fid);
      extraFacts.push({
        factId: fid,
        system: 'tuvi-nam-phai',
        kind: 'palace_placement',
        palace: p.palaceName,
        branchVi: p.branchVi,
        summaryVi: `Cung ${p.palaceName} đóng tại chi ${p.branchVi}.`,
      });
    }
    return fid;
  };

  // III.4.1 Lưu Thái Tuế focus palace (chart-specific Lưu Niên – Đại Hạn – Tiểu Hạn – Natal Mệnh/Quan/Tài link)
  const luuThaiTuePalace = palacesByBranch.find((p) => hasLuuStar(p, 'Lưu Thái Tuế'));
  if (luuThaiTuePalace) {
    const fLuu = ensureLuuFact(luuThaiTuePalace, 'Lưu Thái Tuế', kit.slugifyId, extraFacts, seenFactIds);
    const lttFactIds: string[] = [scopeFactId, fLuu, ensurePalaceRefFact(luuThaiTuePalace)];

    const daiHanPalace =
      annual.activeDaiHanPalaceBranch != null
        ? palacesByBranch.find((p) => p.branchIndex === annual.activeDaiHanPalaceBranch)
        : undefined;
    const tieuHanPalace =
      annual.tieuHanPalaceBranch != null
        ? palacesByBranch.find((p) => p.branchIndex === annual.tieuHanPalaceBranch)
        : undefined;

    const describeGeoLink = (srcIdx: number, dst: TopicPalaceInput): string => {
      const diff = (dst.branchIndex - srcIdx + 12) % 12;
      if (diff === 0) return `trùng cung ${dst.palaceName} (${dst.branchVi})`;
      if (diff === 6) return `xung chiếu trực tiếp về ${dst.palaceName} (${dst.branchVi})`;
      if (diff === 4 || diff === 8) return `hội tam hợp cùng ${dst.palaceName} (${dst.branchVi})`;
      return `phối trục song song với ${dst.palaceName} (${dst.branchVi})`;
    };

    const layerParts: string[] = [];
    if (daiHanPalace) {
      lttFactIds.push(ensurePalaceRefFact(daiHanPalace));
      layerParts.push(`nền Đại hạn tại ${daiHanPalace.palaceName} (${daiHanPalace.branchVi})`);
    }
    if (tieuHanPalace) {
      lttFactIds.push(ensurePalaceRefFact(tieuHanPalace));
      layerParts.push(
        daiHanPalace && tieuHanPalace.branchIndex === daiHanPalace.branchIndex
          ? `cùng Tiểu hạn chi ${tieuHanPalace.branchVi}`
          : `Tiểu hạn tại ${tieuHanPalace.palaceName} (${tieuHanPalace.branchVi})`,
      );
    }

    const coreNatalTargets = ['Mệnh', 'Quan Lộc', 'Tài Bạch']
      .map((name) => palacesByBranch.find((p) => p.palaceName === name))
      .filter((p): p is TopicPalaceInput => Boolean(p));
    const directNatalLink =
      coreNatalTargets.find((t) => t.branchIndex === luuThaiTuePalace.branchIndex) ??
      coreNatalTargets.find((t) => (t.branchIndex - luuThaiTuePalace.branchIndex + 12) % 12 === 6) ??
      coreNatalTargets.find((t) => {
        const d = (t.branchIndex - luuThaiTuePalace.branchIndex + 12) % 12;
        return d === 4 || d === 8;
      });
    let natalLinkClause = '';
    if (directNatalLink) {
      lttFactIds.push(ensurePalaceRefFact(directNatalLink));
      natalLinkClause = `, đồng thời ${describeGeoLink(luuThaiTuePalace.branchIndex, directNatalLink)} bản mệnh`;
    } else if (daiHanPalace && daiHanPalace.branchIndex !== luuThaiTuePalace.branchIndex) {
      natalLinkClause = `, tạo thế ${describeGeoLink(luuThaiTuePalace.branchIndex, daiHanPalace)}`;
    }

    const layerClause = layerParts.length > 0 ? ` khi đặt trên ${layerParts.join(' và ')}` : '';
    const domainFocus = annualPalaceDomainVi(luuThaiTuePalace.palaceName);
    rules.push({
      ruleId: `TB-III.4.1-luu-thai-tue-${kit.slugifyId(luuThaiTuePalace.branchVi)}`,
      system: 'tuvi-nam-phai',
      section: 'III.4.1',
      sourceId: 'TB-III.4.1',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.1',
      palace: luuThaiTuePalace.palaceName,
      term: `Trục Lưu Niên ${annual.targetYear} tại ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi})`,
      conditionVi: `Năm ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}, Lưu Thái Tuế đi vào cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi})`,
      placementVi: `${luuScope} — Lưu Thái Tuế nhập cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi}).`,
      flipConditionVi:
        'Điều kiện làm đổi lời luận: đổi năm xem hạn làm Lưu Thái Tuế dịch sang cung chi mới và đổi chủ đề trọng tâm của năm; không dùng đoạn đánh giá chung chưa định lượng và tách riêng các nhánh Lưu Tang Môn, Lưu Bạch Hổ; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
      practicalCueVi: `Chốt rõ thứ tự ưu tiên cho ${domainFocus} tại cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi}) trong năm ${annual.targetYear}, khớp nhịp với ${daiHanPalace ? `nền Đại hạn ${daiHanPalace.palaceName}` : 'nhịp Đại hạn hiện hành'}.`,
      meaningVi: `Năm ${annual.targetYear}${annual.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}, Lưu Thái Tuế rơi đúng cung ${luuThaiTuePalace.palaceName} (${luuThaiTuePalace.branchVi}), kéo tâm điểm năm về ${domainFocus}${layerClause}${natalLinkClause}. Đây là cung kích hoạt trọng tâm của năm, cần đối chiếu cùng bộ sao tọa thủ để định chiều thuận – nghịch.`,
      direction: 'undetermined',
      status: 'matched',
      factIds: [...new Set(lttFactIds)],
    });
  }

  // III.4.3 Lưu Lộc Tồn (mutually exclusive drain vs boost; blocked by Tuần/Triệt)
  const luuLocPalace = palacesByBranch.find((p) => hasLuuStar(p, 'Lưu Lộc Tồn'));
  if (luuLocPalace && !luuLocPalace.tuanTrung && !luuLocPalace.trietLo) {
    const drainStars = (['Địa Không', 'Địa Kiếp', 'Đại Hao', 'Tiểu Hao'] as const).filter((s) =>
      hasPalaceResident(luuLocPalace, s),
    );
    const natalBoostStars = (['Lộc Tồn', 'Thiên Mã'] as const).filter((s) =>
      hasPalaceResident(luuLocPalace, s),
    );
    const hasLocBlockers =
      (['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Hóa Kỵ'] as const).some((s) =>
        hasPalaceResident(luuLocPalace, s),
      ) ||
      (['Lưu Kình Dương', 'Lưu Đà La'] as const).some((s) => hasLuuStar(luuLocPalace, s));

    if (drainStars.length > 0) {
      const fLuu = ensureLuuFact(luuLocPalace, 'Lưu Lộc Tồn', kit.slugifyId, extraFacts, seenFactIds);
      const companionIds = drainStars.map((s) =>
        ensureNatalCompanionFact(luuLocPalace, s, kit.slugifyId, extraFacts, seenFactIds),
      );
      rules.push({
        ruleId: `TB-III.4.3-luu-loc-ton-khong-kiep-hao-${kit.slugifyId(luuLocPalace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'III.4.3',
        sourceId: 'TB-III.4.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.3',
        palace: luuLocPalace.palaceName,
        term: 'Lưu Lộc Tồn – Không Kiếp/Song Hao',
        conditionVi: `Năm ${annual.targetYear}, Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) gặp ${drainStars.join(', ')} đồng cung`,
        placementVi: `${luuScope} — Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${drainStars.join(', ')}.`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: khi bỏ Không/Kiếp/Song Hao và có Lộc Tồn hoặc Thiên Mã cố định đồng cung sạch sát tinh thì đảo hẳn sang nhánh thuận; Tuần Trung hoặc Triệt Lộ làm đổi chiều nhánh luận này; đổi Can năm xem hạn làm Lưu Lộc Tồn rời sang cung khác; các nhánh Lưu Kình Dương, Lưu Đà La mang sắc thái cực đoan được tách riêng; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi:
          `Đặt hạn mức chi tiêu rõ ràng, giữ quỹ dự phòng và kiểm tra kỹ điều khoản tài chính trước khi xuất vốn lớn cho ${annualPalaceDomainVi(luuLocPalace.palaceName)}.`,
        meaningVi: `Lưu Lộc Tồn gặp ${drainStars.join(', ')} đồng cung tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}): cần lưu ý dòng tiền dễ phát sinh khoản chi ngoài dự tính hoặc tâm lý bận tâm về tài chính trong ${annualPalaceDomainVi(luuLocPalace.palaceName)} của năm xem hạn. Đây là điểm nhắc quản trị ngân sách, không dự báo thất thoát cố định.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: [...new Set([scopeFactId, fLuu, ...companionIds])],
      });
    } else if (natalBoostStars.length > 0 && !hasLocBlockers) {
      const fLuu = ensureLuuFact(luuLocPalace, 'Lưu Lộc Tồn', kit.slugifyId, extraFacts, seenFactIds);
      const companionIds = natalBoostStars.map((s) =>
        ensureNatalCompanionFact(luuLocPalace, s, kit.slugifyId, extraFacts, seenFactIds),
      );
      const kkLuu = collectTamPhuongKhongKiep(luuLocPalace, palacesByBranch);
      const kkLuuNote = kkLuu.remote.length > 0
        ? `bản cung không gặp Hao hay Tuần Triệt nhưng tam phương có ${kkLuu.remote.join(' và ')} hội chiếu nên cần tiết chế chi tiêu song hành với đà thuận`
        : 'không vướng Không–Kiếp, Song Hao hay Tuần Triệt nên mở ra tín hiệu thuận cho tiến độ và giao dịch';
      rules.push({
        ruleId: `TB-III.4.3-luu-loc-ton-loc-ma-${kit.slugifyId(luuLocPalace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'III.4.3',
        sourceId: 'TB-III.4.3',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.3',
        palace: luuLocPalace.palaceName,
        term: 'Lưu Lộc Tồn – Lộc/Mã',
        conditionVi: `Năm ${annual.targetYear}, Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${natalBoostStars.join(', ')} cố định`,
        placementVi: `${luuScope} — Lưu Lộc Tồn tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) đồng cung ${natalBoostStars.join(', ')}.`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: chỉ áp dụng khi Lưu Lộc Tồn đồng cung Lộc Tồn hoặc Thiên Mã cố định và sạch Không/Kiếp, Song Hao, Kình/Đà (cố định & lưu), Hỏa/Linh, Hóa Kỵ, Tuần/Triệt; nếu cung có Địa Không, Địa Kiếp hoặc Đại/Tiểu Hao thì đảo sang nhánh nhắc quản trị chi tiêu; đổi Can năm làm đổi cung Lưu Lộc Tồn; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi:
          `Chủ động rà soát các cơ hội nâng chất lượng nguồn lực và xử lý gọn các đầu việc gắn với ${annualPalaceDomainVi(luuLocPalace.palaceName)} tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}).`,
        meaningVi: `Lưu Lộc Tồn gặp ${natalBoostStars.join(', ')} cố định đồng cung tại cung ${luuLocPalace.palaceName} (${luuLocPalace.branchVi}) ${kkLuuNote} gắn với ${annualPalaceDomainVi(luuLocPalace.palaceName)} trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không bảo đảm thu nhập.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: [...new Set([scopeFactId, fLuu, ...companionIds])],
      });
    }
  }

  // III.4.4 Lưu Thiên Mã (Tứ Sinh, strictly blocked by Tuần/Triệt L15974)
  const luuMaPalace = palacesByBranch.find(
    (p) => ['Dần', 'Thân', 'Tỵ', 'Hợi'].includes(p.branchVi) && hasLuuStar(p, 'Lưu Thiên Mã'),
  );
  if (luuMaPalace && !luuMaPalace.tuanTrung && !luuMaPalace.trietLo) {
    const hasNatalMa = hasPalaceResident(luuMaPalace, 'Thiên Mã');
    const hasNatalLoc = hasPalaceResident(luuMaPalace, 'Lộc Tồn');
    const hasLuuLoc = hasLuuStar(luuMaPalace, 'Lưu Lộc Tồn');
    const comboParts: string[] = [];
    if (hasNatalMa) comboParts.push('Thiên Mã cố định');
    if (hasNatalLoc) comboParts.push('Lộc Tồn cố định');
    if (hasLuuLoc) comboParts.push('Lưu Lộc Tồn');

    const hasMaSatBlocker =
      (['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Hóa Kỵ'] as const).some((s) =>
        hasPalaceResident(luuMaPalace, s),
      ) ||
      (['Lưu Kình Dương', 'Lưu Đà La'] as const).some((s) => hasLuuStar(luuMaPalace, s));

    if (comboParts.length > 0 && !hasMaSatBlocker) {
      const fLuu = ensureLuuFact(luuMaPalace, 'Lưu Thiên Mã', kit.slugifyId, extraFacts, seenFactIds);
      const companionIds: string[] = [];
      if (hasNatalMa) companionIds.push(ensureNatalCompanionFact(luuMaPalace, 'Thiên Mã', kit.slugifyId, extraFacts, seenFactIds));
      if (hasNatalLoc) companionIds.push(ensureNatalCompanionFact(luuMaPalace, 'Lộc Tồn', kit.slugifyId, extraFacts, seenFactIds));
      if (hasLuuLoc) companionIds.push(ensureLuuFact(luuMaPalace, 'Lưu Lộc Tồn', kit.slugifyId, extraFacts, seenFactIds));
      const maHao = (['Tiểu Hao', 'Đại Hao'] as const).filter((s) => hasPalaceResident(luuMaPalace, s));
      const maHaoClause = maHao.length > 0
        ? `có ${maHao.join(' và ')} đi kèm nên cần dự trù sẵn khoản chi phí đi lại hoặc sắp xếp lại`
        : 'không bị Tuần Triệt hay sát tinh cản phá nên tạo đà chuyển động rõ nét';
      rules.push({
        ruleId: `TB-III.4.4-luu-thien-ma-ma-loc-${kit.slugifyId(luuMaPalace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'III.4.4',
        sourceId: 'TB-III.4.4',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.4',
        palace: luuMaPalace.palaceName,
        term: 'Lưu Thiên Mã – Mã/Lộc',
        conditionVi: `Năm ${annual.targetYear}, Lưu Thiên Mã tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) đồng cung ${comboParts.join(', ')}`,
        placementVi: `${luuScope} — Lưu Thiên Mã tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) đồng cung ${comboParts.join(', ')}.`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: thế sao cho thấy rõ Lưu Thiên Mã rất kỵ gặp Tuần, Triệt án ngữ nên nếu cung này gặp Tuần Trung, Triệt Lộ hoặc Kình/Đà (cố định & lưu), Hỏa/Linh, Không/Kiếp, Hóa Kỵ thì nhánh thuận không áp dụng; nếu không đồng cung Thiên Mã/Lộc Tồn cố định hay Lưu Lộc Tồn thì lùi về tín hiệu dịch chuyển chung; đổi Chi năm sẽ chuyển Lưu Thiên Mã sang chi Tứ Sinh khác; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: buildLuuMaPracticalCue(luuMaPalace.palaceName, luuMaPalace.branchVi, true),
        meaningVi: `Lưu Thiên Mã gặp ${comboParts.join(', ')} đồng cung tại cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) ${maHaoClause} cho ${annualPalaceDomainVi(luuMaPalace.palaceName)} trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không bảo đảm kết quả.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: [...new Set([scopeFactId, fLuu, ...companionIds])],
      });
    } else {
      const fLuu = ensureLuuFact(luuMaPalace, 'Lưu Thiên Mã', kit.slugifyId, extraFacts, seenFactIds);
      rules.push({
        ruleId: `TB-III.4.4-luu-thien-ma-focus-${kit.slugifyId(luuMaPalace.branchVi)}`,
        system: 'tuvi-nam-phai',
        section: 'III.4.4',
        sourceId: 'TB-III.4.4',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần III mục 4.4',
        palace: luuMaPalace.palaceName,
        term: 'Lưu Thiên Mã',
        conditionVi: `Năm ${annual.targetYear}, Lưu Thiên Mã nhập cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) không gặp Tuần Triệt`,
        placementVi: `${luuScope} — Lưu Thiên Mã nhập cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}).`,
        flipConditionVi:
          'Điều kiện làm đổi lời luận: nếu cung có Lưu Thiên Mã gặp Tuần Trung hoặc Triệt Lộ án ngữ thì đà dịch chuyển bị tiết chế mạnh; nếu đồng cung thêm Thiên Mã cố định, Lộc Tồn cố định hoặc Lưu Lộc Tồn sạch sát tinh thì nâng lên nhánh thuận chuyển động mạnh; đổi Chi năm sẽ đổi cung có Lưu Thiên Mã; dừng đọc khi thiếu giờ sinh hoặc đổi phái.',
        practicalCueVi: buildLuuMaPracticalCue(luuMaPalace.palaceName, luuMaPalace.branchVi, false),
        meaningVi: `Lưu Thiên Mã đi vào cung ${luuMaPalace.palaceName} (${luuMaPalace.branchVi}) không bị Tuần Triệt án ngữ: mở ra dấu hiệu đi lại hoặc thay đổi nhịp sắp xếp gắn với ${annualPalaceDomainVi(luuMaPalace.palaceName)} trong năm xem hạn. Đây là diễn ý tham khảo theo năm, không khẳng định biến cố bắt buộc xảy ra.`,
        direction: 'undetermined',
        status: 'matched',
        factIds: [scopeFactId, fLuu],
      });
    }
  }

  return { rules, extraAllowedSourceIds, extraFacts };
}

// ===========================================================================
// 6. II.16.1 (THUẬN MÙA SINH) & II.22 (30/30 NẠP ÂM BẢN MỆNH NGŨ HÀNH)
// Works identically on BOTH known-hour Bản thân AND unknown-hour Day-Only!
// Explicitly separated from Tử Bình Chân Thuyên (Bát Tự) — zero school mixing.
// ===========================================================================

export interface TanBienNapAmEntry {
  readonly canonicalVi: string;
  readonly elementVi: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
  readonly imageryVi: string;
  readonly pillarsVi: string;
}

const TAN_BIEN_NAP_AM_30: readonly TanBienNapAmEntry[] = [
  { canonicalVi: 'Hải Trung Kim', elementVi: 'Kim', imageryVi: 'Vàng dưới biển', pillarsVi: 'Giáp Tý, Ất Sửu' },
  { canonicalVi: 'Lư Trung Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa trong lò', pillarsVi: 'Bính Dần, Đinh Mão' },
  { canonicalVi: 'Đại Lâm Mộc', elementVi: 'Mộc', imageryVi: 'Cây trong rừng lớn', pillarsVi: 'Mậu Thìn, Kỷ Tỵ' },
  { canonicalVi: 'Lộ Bàng Thổ', elementVi: 'Thổ', imageryVi: 'Đất giữa đường', pillarsVi: 'Canh Ngọ, Tân Mùi' },
  { canonicalVi: 'Kiếm Phong Kim', elementVi: 'Kim', imageryVi: 'Vàng ở mũi kiếm', pillarsVi: 'Nhâm Thân, Quý Dậu' },
  { canonicalVi: 'Sơn Đầu Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa trên núi', pillarsVi: 'Giáp Tuất, Ất Hợi' },
  { canonicalVi: 'Giản Hạ Thủy', elementVi: 'Thủy', imageryVi: 'Nước dưới khe', pillarsVi: 'Bính Tý, Đinh Sửu' },
  { canonicalVi: 'Thành Đầu Thổ', elementVi: 'Thổ', imageryVi: 'Đất trên mặt thành', pillarsVi: 'Mậu Dần, Kỷ Mão' },
  { canonicalVi: 'Bạch Lạp Kim', elementVi: 'Kim', imageryVi: 'Vàng trong nến trắng', pillarsVi: 'Canh Thìn, Tân Tỵ' },
  { canonicalVi: 'Dương Liễu Mộc', elementVi: 'Mộc', imageryVi: 'Gỗ cây liễu', pillarsVi: 'Nhâm Ngọ, Quý Mùi' },
  { canonicalVi: 'Tuyền Trung Thủy', elementVi: 'Thủy', imageryVi: 'Nước dưới suối', pillarsVi: 'Giáp Thân, Ất Dậu' },
  { canonicalVi: 'Ốc Thượng Thổ', elementVi: 'Thổ', imageryVi: 'Đất trên nóc nhà', pillarsVi: 'Bính Tuất, Đinh Hợi' },
  { canonicalVi: 'Tích Lịch Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa sấm sét', pillarsVi: 'Mậu Tý, Kỷ Sửu' },
  { canonicalVi: 'Tùng Bách Mộc', elementVi: 'Mộc', imageryVi: 'Gỗ cây tùng, bách', pillarsVi: 'Canh Dần, Tân Mão' },
  { canonicalVi: 'Trường Lưu Thủy', elementVi: 'Thủy', imageryVi: 'Nước chảy dòng lớn', pillarsVi: 'Nhâm Thìn, Quý Tỵ' },
  { canonicalVi: 'Sa Trung Kim', elementVi: 'Kim', imageryVi: 'Vàng trong cát', pillarsVi: 'Giáp Ngọ, Ất Mùi' },
  { canonicalVi: 'Sơn Hạ Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa dưới chân núi', pillarsVi: 'Bính Thân, Đinh Dậu' },
  { canonicalVi: 'Bình Địa Mộc', elementVi: 'Mộc', imageryVi: 'Cây ở đồng bằng', pillarsVi: 'Mậu Tuất, Kỷ Hợi' },
  { canonicalVi: 'Bích Thượng Thổ', elementVi: 'Thổ', imageryVi: 'Đất trên vách', pillarsVi: 'Canh Tý, Tân Sửu' },
  { canonicalVi: 'Kim Bạch Kim', elementVi: 'Kim', imageryVi: 'Vàng pha loài kim sắc trắng', pillarsVi: 'Nhâm Dần, Quý Mão' },
  { canonicalVi: 'Phú Đăng Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa ngọn đèn lớn', pillarsVi: 'Giáp Thìn, Ất Tỵ' },
  { canonicalVi: 'Thiên Hà Thủy', elementVi: 'Thủy', imageryVi: 'Nước ở sông trên trời', pillarsVi: 'Bính Ngọ, Đinh Mùi' },
  { canonicalVi: 'Đại Dịch Thổ', elementVi: 'Thổ', imageryVi: 'Đất thuộc một khu lớn', pillarsVi: 'Mậu Thân, Kỷ Dậu' },
  { canonicalVi: 'Thoa Xuyến Kim', elementVi: 'Kim', imageryVi: 'Vàng làm trang sức', pillarsVi: 'Canh Tuất, Tân Hợi' },
  { canonicalVi: 'Tang Đố Mộc', elementVi: 'Mộc', imageryVi: 'Gỗ cây dâu', pillarsVi: 'Nhâm Tý, Quý Sửu' },
  { canonicalVi: 'Đại Khê Thủy', elementVi: 'Thủy', imageryVi: 'Nước dưới khe lớn', pillarsVi: 'Giáp Dần, Ất Mão' },
  { canonicalVi: 'Sa Trung Thổ', elementVi: 'Thổ', imageryVi: 'Đất lẫn trong cát', pillarsVi: 'Bính Thìn, Đinh Tỵ' },
  { canonicalVi: 'Thiên Thượng Hỏa', elementVi: 'Hỏa', imageryVi: 'Lửa trên trời', pillarsVi: 'Mậu Ngọ, Kỷ Mùi' },
  { canonicalVi: 'Thạch Lựu Mộc', elementVi: 'Mộc', imageryVi: 'Gỗ cây thạch lựu', pillarsVi: 'Canh Thân, Tân Dậu' },
  { canonicalVi: 'Đại Hải Thủy', elementVi: 'Thủy', imageryVi: 'Nước trong biển lớn', pillarsVi: 'Nhâm Tuất, Quý Hợi' },
];

const NAP_AM_ALIASES: Readonly<Record<string, string>> = {
  'lo trung hoa': 'lư trung hỏa',
  'lu trung hoa': 'lư trung hỏa',
  'kim bac kim': 'kim bạch kim',
  'kim bach kim': 'kim bạch kim',
  'dai trach tho': 'đại dịch thổ',
  'dai dich tho': 'đại dịch thổ',
  'binh dia moc': 'bình địa mộc',
  'phuc dang hoa': 'phú đăng hỏa',
  'phu dang hoa': 'phú đăng hỏa',
};

function foldAsciiKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const NAP_AM_BY_KEY: ReadonlyMap<string, TanBienNapAmEntry> = new Map(
  TAN_BIEN_NAP_AM_30.map((entry) => [foldAsciiKey(entry.canonicalVi), entry]),
);

export function lookupTanBienNapAm(rawNapAmVi: string | null | undefined): TanBienNapAmEntry | undefined {
  if (!rawNapAmVi) return undefined;
  const cleaned = rawNapAmVi.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const key = foldAsciiKey(cleaned);
  const direct = NAP_AM_BY_KEY.get(key);
  if (direct) return direct;
  const aliasTarget = Object.prototype.hasOwnProperty.call(NAP_AM_ALIASES, key)
    ? NAP_AM_ALIASES[key]
    : undefined;
  if (aliasTarget) return NAP_AM_BY_KEY.get(foldAsciiKey(aliasTarget));
  return undefined;
}

export interface TanBienBirthContextNote {
  readonly section: 'II.16.1' | 'II.22';
  readonly titleVi: string;
  readonly summaryVi: string;
  readonly detailVi: string;
  readonly flipConditionVi: string;
  readonly sourceVi: string;
  readonly seasonStatus?: 'vuong' | 'tuong' | 'khac_mua';
  readonly napAm?: TanBienNapAmEntry;
}

export interface TanBienBirthContextResult {
  readonly napAmNote: TanBienBirthContextNote | null;
  readonly seasonNote: TanBienBirthContextNote | null;
  readonly sourceSummaryVi: string;
}

const SEASON_TABLE: ReadonlyArray<{
  readonly months: readonly number[];
  readonly seasonVi: 'Xuân' | 'Hạ' | 'Thu' | 'Đông';
  readonly vuong: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
  readonly tuong: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
}> = [
  { months: [1, 2, 3], seasonVi: 'Xuân', vuong: 'Mộc', tuong: 'Hỏa' },
  { months: [4, 5, 6], seasonVi: 'Hạ', vuong: 'Hỏa', tuong: 'Thổ' },
  { months: [7, 8, 9], seasonVi: 'Thu', vuong: 'Kim', tuong: 'Thủy' },
  { months: [10, 11, 12], seasonVi: 'Đông', vuong: 'Thủy', tuong: 'Mộc' },
];

export function buildTanBienBirthContext(input: {
  readonly napAmVi?: string | null | undefined;
  readonly lunarMonth?: number | null | undefined;
  readonly calendarLunarMonth?: number | null | undefined;
  readonly isLeapMonth?: boolean | null | undefined;
  readonly lunarYearCanChiVi?: string | null | undefined;
  readonly silo?: string | null | undefined;
}): TanBienBirthContextResult | null {
  if (input.silo && input.silo !== 'nam-phai') return null;
  const napAm = lookupTanBienNapAm(input.napAmVi);
  if (!napAm) return null;

  const yearTag = input.lunarYearCanChiVi ? `tuổi ${input.lunarYearCanChiVi}` : `nhóm tuổi ${napAm.pillarsVi}`;
  const napAmNote: TanBienBirthContextNote = {
    section: 'II.22',
    titleVi: 'Nguyên thể Bản Mệnh Ngũ Hành (Nạp Âm)',
    summaryVi: `${napAm.canonicalVi} — hành ${napAm.elementVi} (${napAm.imageryVi}).`,
    detailVi: `Theo hệ 30 nguyên thể Bản Mệnh Ngũ Hành cổ điển (${yearTag}), Bản Mệnh thuộc hành ${napAm.elementVi} với hình tượng "${napAm.imageryVi}". Đây là lớp nền ngũ hành biểu tượng để tham chiếu khí chất, không dùng để ấn định cát hung đơn chiều hay so đôi hôn phối.`,
    flipConditionVi:
      'Điều kiện thay đổi: chỉ đổi khi đổi năm sinh Âm lịch (đặc biệt ở ngày cận Tết Âm lịch), không suy diễn quá phạm vi đối chiếu ngũ hành.',
    sourceVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 22.',
    napAm,
  };

  let seasonNote: TanBienBirthContextNote | null = null;
  const seasonMonth =
    typeof input.lunarMonth === 'number' && Number.isInteger(input.lunarMonth) ? input.lunarMonth : null;
  const displayMonth =
    typeof input.calendarLunarMonth === 'number' && Number.isInteger(input.calendarLunarMonth)
      ? input.calendarLunarMonth
      : seasonMonth;
  const season = seasonMonth !== null ? SEASON_TABLE.find((s) => s.months.includes(seasonMonth)) : undefined;
  if (season && seasonMonth !== null && displayMonth !== null) {
    const isVuong = napAm.elementVi === season.vuong;
    const isTuong = napAm.elementVi === season.tuong;
    const seasonStatus: 'vuong' | 'tuong' | 'khac_mua' = isVuong ? 'vuong' : isTuong ? 'tuong' : 'khac_mua';
    const leapCaveat = input.isLeapMonth
      ? displayMonth !== seasonMonth
        ? `; tính mùa theo tháng ${seasonMonth} theo quy ước tháng nhuận đã chọn`
        : '; các phái có thể xử lý ranh giới tháng nhuận khác nhau'
      : '';
    const monthDisplayPhrase = input.isLeapMonth
      ? `tháng ${displayMonth} nhuận Âm lịch${leapCaveat}`
      : `tháng ${displayMonth} Âm lịch`;
    const summaryVi = isVuong
      ? `Thuận mùa sinh — Mệnh Vượng (hành ${napAm.elementVi} gặp mùa ${season.seasonVi}, ${monthDisplayPhrase}).`
      : isTuong
        ? `Thuận mùa sinh — Mệnh Tướng (hành ${napAm.elementVi} gặp mùa ${season.seasonVi}, ${monthDisplayPhrase}).`
        : `Chưa thuộc diện thuận mùa sinh (mùa ${season.seasonVi} — ${monthDisplayPhrase} — vượng hành ${season.vuong}, tướng hành ${season.tuong}; Bản Mệnh thuộc hành ${napAm.elementVi}).`;
    const detailVi =
      isVuong || isTuong
        ? `Bản Mệnh hành ${napAm.elementVi} sinh vào mùa ${season.seasonVi} thuộc thế ${isVuong ? 'Mệnh Vượng' : 'Mệnh Tướng'} (được mùa sinh theo phép Thuận mùa sinh trong Tử Vi), tạo điểm bổ trợ nền bản mệnh mà không đòi hỏi giờ sinh. Đây là nền tham khảo phụ trợ, không thay thế việc luận 12 cung khi có đủ giờ sinh.`
        : `Sinh vào mùa ${season.seasonVi} (vượng ${season.vuong}, tướng ${season.tuong}) khiến Bản Mệnh hành ${napAm.elementVi} không nằm trong nhóm được mùa sinh theo phép Thuận mùa sinh trong Tử Vi. Đây chỉ là yếu tố bối cảnh tham khảo, không kết luận xấu hay bất lợi cố định.`;
    seasonNote = {
      section: 'II.16.1',
      titleVi: 'Đối chiếu mùa sinh Âm lịch (Tử Vi)',
      summaryVi,
      detailVi,
      flipConditionVi:
        'Điều kiện làm đổi nhận định: đổi khi khác tháng sinh Âm lịch (đặc biệt ngày cận chuyển tháng hoặc tháng nhuận) hoặc đổi hành Bản Mệnh theo năm Âm lịch; phép đối chiếu mùa sinh Tử Vi được đọc tách biệt hoàn toàn với nguyệt lệnh tiết khí của Bát Tự.',
      sourceVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 16.1.',
      seasonStatus,
    };
  }

  return {
    napAmNote,
    seasonNote,
    sourceSummaryVi:
      'Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang), phần II mục 16.1 và mục 22 — đọc tách biệt với Bát Tự.',
  };
}
