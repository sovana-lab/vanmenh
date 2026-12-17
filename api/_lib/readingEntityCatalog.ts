/**
 * Closed Tokenized Entity Handle Catalog for Reading Verifier v2.
 * Builds deterministic handle tables ([[S*]], [[B_S*]], [[P*]], [[R*]], [[BZ*]])
 * directly from ReadingEvidencePacket and exports canonical astrological entity
 * dictionaries for bare-entity scanning.
 */
import type {
  EvidenceMatchedRule,
  ReadingEvidencePacket,
} from '../../shared/groundedReadingTypes.js';
import type { EntityHandleEntry } from '../../shared/contracts/readingDraftV2.js';

export const CANONICAL_MAJOR_STARS = [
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
] as const;

export const CANONICAL_AUXILIARY_STARS = [
  'Tả Phù',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Không',
  'Thiên Hình',
  'Thiên Riêu',
  'Hồng Loan',
  'Thiên Hỷ',
  'Đào Hoa',
  'Cô Thần',
  'Quả Tú',
  'Phá Toái',
  'Đại Hao',
  'Tiểu Hao',
  'Song Hao',
  'Bạch Hổ',
  'Tang Môn',
  'Thiên Khốc',
  'Thiên Hư',
  'Long Trì',
  'Phượng Các',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
  'Hóa Giải',
  'Tam Thai',
  'Bát Tọa',
  'Thai Phụ',
  'Phong Cáo',
  'Quốc Ấn',
  'Đường Phù',
  'Hoa Cái',
  'Kiếp Sát',
  'Lưu Hà',
  'Phục Binh',
  'Tướng Quân',
  'Thái Tuế',
  'Tuế Phá',
  'Điếu Khách',
  'Thiên Tài',
  'Thiên Thọ',
  'Thiên La',
  'Địa Võng',
  'Thiên Thương',
  'Thiên Sứ',
  'Thiên Y',
  'Đẩu Quân',
  'Thiên Trù',
  'Bác Sỹ',
  'Lực Sỹ',
  'Thanh Long',
  'Quan Phủ',
  'Quan Phù',
  'Tử Phù',
  'Trực Phù',
  'Bệnh Phù',
  'Thiếu Dương',
  'Thiếu Âm',
  'Long Đức',
  'Tấu Thư',
  'Phi Liêm',
  'Hỷ Thần',
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
] as const;

export const CANONICAL_AUXILIARY_PAIR_SHORTHANDS = [
  'Không Kiếp',
  'Kình Đà',
  'Hỏa Linh',
  'Xương Khúc',
  'Tả Hữu',
  'Khôi Việt',
  'Tang Hổ',
  'Khốc Hư',
  'Cô Quả',
  'Hình Riêu',
  'Quang Quý',
  'Long Phượng',
  'Thai Tọa',
  'Song Lộc',
] as const;

export const CANONICAL_SIHUA = [
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
] as const;

export const CANONICAL_TUAN_TRIET = [
  'Tuần Trung',
  'Triệt Lộ',
  'Tuần Không',
  'Triệt Không',
  'Tuần Triệt',
  'Tuần–Triệt',
  'Tuần-Triệt',
  'Tuần/Triệt',
] as const;

export const CANONICAL_PALACES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Giao Hữu',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

export const CANONICAL_BRANCHES = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

const OPPOSITE_PALACE_MAP: Readonly<Record<string, string>> = {
  'Mệnh': 'Thiên Di',
  'Thiên Di': 'Mệnh',
  'Quan Lộc': 'Phu Thê',
  'Phu Thê': 'Quan Lộc',
  'Tài Bạch': 'Phúc Đức',
  'Phúc Đức': 'Tài Bạch',
  'Điền Trạch': 'Tử Tức',
  'Tử Tức': 'Điền Trạch',
  'Phụ Mẫu': 'Tật Ách',
  'Tật Ách': 'Phụ Mẫu',
  'Huynh Đệ': 'Nô Bộc',
  'Nô Bộc': 'Huynh Đệ',
  'Giao Hữu': 'Huynh Đệ',
};

export interface ReadingEntityCatalog {
  readonly entries: readonly EntityHandleEntry[];
  readonly byHandle: ReadonlyMap<string, EntityHandleEntry>;
  readonly directStarHandles: readonly EntityHandleEntry[];
  readonly borrowedStarHandles: readonly EntityHandleEntry[];
  readonly palaceHandles: readonly EntityHandleEntry[];
  readonly ruleHandles: readonly EntityHandleEntry[];
  readonly baziHandles: readonly EntityHandleEntry[];
}

function stripTrailingPeriod(text: string): string {
  return text.trim().replace(/\.+$/, '');
}

function formatStarCanonicalLabel(
  starName: string,
  brightnessVi?: string,
  sihuaTransform?: string,
): string {
  const details: string[] = [];
  if (brightnessVi && !starName.includes(brightnessVi)) {
    details.push(brightnessVi);
  }
  if (sihuaTransform && starName !== sihuaTransform && !starName.includes(sihuaTransform)) {
    details.push(sihuaTransform);
  }
  return details.length > 0 ? `${starName} (${details.join(', ')})` : starName;
}

function formatRuleCanonicalLabel(rule: EvidenceMatchedRule): string {
  const trimmedLabel = rule.sourceLabelVi.trim();
  if (trimmedLabel && trimmedLabel.length <= 48) {
    return trimmedLabel;
  }
  if (rule.system === 'tuvi-nam-phai' && rule.section.trim()) {
    const sec = rule.section.trim();
    const normalized = /^(?:I|II|III)\./i.test(sec) ? sec : `II.${sec}`;
    return `Tân Biên ${normalized}`;
  }
  return trimmedLabel || rule.sourceId;
}

export function buildReadingEntityCatalog(packet: ReadingEvidencePacket): ReadingEntityCatalog {
  const directStarHandles: EntityHandleEntry[] = [];
  const borrowedStarHandles: EntityHandleEntry[] = [];
  const palaceHandles: EntityHandleEntry[] = [];
  const ruleHandles: EntityHandleEntry[] = [];
  const baziHandles: EntityHandleEntry[] = [];

  const seenDirectStars = new Set<string>();
  const seenBorrowedStars = new Set<string>();
  const seenPalaces = new Set<string>();
  const seenRules = new Set<string>();
  const seenBazi = new Set<string>();

  const pushDirectStar = (entryWithoutHandle: Omit<EntityHandleEntry, 'handle' | 'kind'>, dedupeKey: string) => {
    if (seenDirectStars.has(dedupeKey)) return;
    seenDirectStars.add(dedupeKey);
    const handle = `[[S${directStarHandles.length + 1}]]`;
    directStarHandles.push({
      handle,
      kind: 'direct_star',
      ...entryWithoutHandle,
    });
  };

  const pushBorrowedStar = (entryWithoutHandle: Omit<EntityHandleEntry, 'handle' | 'kind'>, dedupeKey: string) => {
    if (seenBorrowedStars.has(dedupeKey)) return;
    seenBorrowedStars.add(dedupeKey);
    const handle = `[[B_S${borrowedStarHandles.length + 1}]]`;
    borrowedStarHandles.push({
      handle,
      kind: 'borrowed_star',
      ...entryWithoutHandle,
    });
  };

  const pushPalace = (palace: string, branchVi: string | undefined, factId: string | undefined) => {
    const cleanPalace = palace.trim();
    if (!cleanPalace) return;
    const cleanBranch = branchVi?.trim() || undefined;
    const dedupeKey = `${cleanPalace}::${cleanBranch ?? ''}`;
    if (seenPalaces.has(dedupeKey)) return;
    seenPalaces.add(dedupeKey);
    const handle = `[[P${palaceHandles.length + 1}]]`;
    const canonicalLabelVi = cleanBranch ? `cung ${cleanPalace} tại ${cleanBranch}` : `cung ${cleanPalace}`;
    palaceHandles.push({
      handle,
      kind: 'palace',
      canonicalLabelVi,
      rawName: cleanPalace,
      palace: cleanPalace,
      ...(cleanBranch ? { branchVi: cleanBranch } : {}),
      ...(factId ? { factId } : {}),
    });
  };

  const pushBazi = (rawName: string, canonicalLabelVi: string, factId?: string, sourceId?: string) => {
    const label = stripTrailingPeriod(canonicalLabelVi);
    if (!label) return;
    const dedupeKey = `${rawName}::${label}`;
    if (seenBazi.has(dedupeKey)) return;
    seenBazi.add(dedupeKey);
    const handle = `[[BZ${baziHandles.length + 1}]]`;
    baziHandles.push({
      handle,
      kind: 'bazi',
      canonicalLabelVi: label,
      rawName,
      ...(factId ? { factId } : {}),
      ...(sourceId ? { sourceId } : {}),
    });
  };

  // Pass 1: Extract palaces, direct stars, borrowed stars, palace marks, and BaZi facts
  for (const fact of packet.facts) {
    if (fact.system === 'tuvi-nam-phai') {
      // Unknown-hour invariant: never mint 12-palace or Tử Vi star handles when hour is unknown
      if (!packet.hourKnown) continue;

      if (fact.kind === 'palace_placement' && fact.palace) {
        pushPalace(fact.palace, fact.branchVi, fact.factId);
      } else if (fact.kind === 'direct_star' && fact.starName) {
        const label = formatStarCanonicalLabel(fact.starName, fact.brightnessVi, fact.sihuaTransform);
        const dedupeKey = `${fact.starName}::${fact.palace ?? ''}::${fact.brightnessVi ?? ''}::${fact.sihuaTransform ?? ''}`;
        pushDirectStar(
          {
            canonicalLabelVi: label,
            rawName: fact.starName,
            ...(fact.palace ? { palace: fact.palace } : {}),
            ...(fact.branchVi ? { branchVi: fact.branchVi } : {}),
            ...(fact.brightnessVi ? { brightnessVi: fact.brightnessVi } : {}),
            factId: fact.factId,
          },
          dedupeKey,
        );

        // Also register standalone Tứ Hóa handle when attached to a verified direct star
        if (fact.sihuaTransform && fact.sihuaTransform !== fact.starName) {
          pushDirectStar(
            {
              canonicalLabelVi: fact.sihuaTransform,
              rawName: fact.sihuaTransform,
              ...(fact.palace ? { palace: fact.palace } : {}),
              ...(fact.branchVi ? { branchVi: fact.branchVi } : {}),
              factId: fact.factId,
            },
            `sihua::${fact.sihuaTransform}::${fact.palace ?? ''}`,
          );
        }
      } else if (fact.kind === 'borrowed_star' && fact.starName) {
        const baseLabel = formatStarCanonicalLabel(fact.starName, fact.brightnessVi, fact.sihuaTransform);
        const oppositePalace = fact.palace ? OPPOSITE_PALACE_MAP[fact.palace] : undefined;
        const borrowedNote = oppositePalace
          ? `mượn từ cung đối ${oppositePalace}`
          : 'mượn từ cung đối';
        const canonicalLabelVi = `${baseLabel} (${borrowedNote})`;
        const dedupeKey = `${fact.starName}::${fact.palace ?? ''}::${fact.brightnessVi ?? ''}::${fact.sihuaTransform ?? ''}`;
        pushBorrowedStar(
          {
            canonicalLabelVi,
            rawName: fact.starName,
            ...(fact.palace ? { palace: fact.palace } : {}),
            ...(fact.branchVi ? { branchVi: fact.branchVi } : {}),
            ...(fact.brightnessVi ? { brightnessVi: fact.brightnessVi } : {}),
            factId: fact.factId,
          },
          dedupeKey,
        );
      } else if (fact.kind === 'palace_mark') {
        const isTuan = /tuan-trung|tuần\s+trung/i.test(`${fact.factId} ${fact.summaryVi}`);
        const isTriet = /triet-lo|triệt\s+lộ/i.test(`${fact.factId} ${fact.summaryVi}`);
        if (isTuan) {
          pushDirectStar(
            {
              canonicalLabelVi: 'Tuần Trung',
              rawName: 'Tuần Trung',
              ...(fact.palace ? { palace: fact.palace } : {}),
              ...(fact.branchVi ? { branchVi: fact.branchVi } : {}),
              factId: fact.factId,
            },
            `mark::Tuần Trung::${fact.palace ?? ''}`,
          );
        }
        if (isTriet) {
          pushDirectStar(
            {
              canonicalLabelVi: 'Triệt Lộ',
              rawName: 'Triệt Lộ',
              ...(fact.palace ? { palace: fact.palace } : {}),
              ...(fact.branchVi ? { branchVi: fact.branchVi } : {}),
              factId: fact.factId,
            },
            `mark::Triệt Lộ::${fact.palace ?? ''}`,
          );
        }
      }
    } else if (fact.system === 'bazi-zbzq') {
      if (fact.kind === 'bazi_pillar' && fact.pillarRoleVi && fact.stemVi && fact.branchVi) {
        const label = `Trụ ${fact.pillarRoleVi} ${fact.stemVi} ${fact.branchVi}${fact.tenGodVi ? ` (${fact.tenGodVi})` : ''}`;
        pushBazi(
          fact.tenGodVi || `${fact.stemVi} ${fact.branchVi}`,
          label,
          fact.factId,
          packet.crossCheck?.baziSourceId,
        );
      } else if (fact.kind === 'bazi_hidden_stem' && fact.stemVi && fact.tenGodVi) {
        const label = `Tàng can ${fact.stemVi} (${fact.tenGodVi})`;
        pushBazi(fact.tenGodVi, label, fact.factId, packet.crossCheck?.baziSourceId);
      } else if (
        fact.kind === 'bazi_strength' ||
        fact.kind === 'bazi_interaction' ||
        fact.kind === 'bazi_annual'
      ) {
        pushBazi(
          fact.tenGodVi || fact.kind,
          fact.summaryVi,
          fact.factId,
          packet.crossCheck?.baziSourceId,
        );
      }
    }
  }

  // Pass 2: Add any palaces referenced on direct_star/borrowed_star facts if no palace_placement fact existed
  if (packet.hourKnown) {
    for (const fact of packet.facts) {
      if (fact.system === 'tuvi-nam-phai' && fact.palace) {
        const hasPalace = palaceHandles.some((p) => p.palace === fact.palace);
        if (!hasPalace) {
          pushPalace(fact.palace, fact.branchVi, fact.factId);
        }
      }
    }
  }

  // Pass 3: Matched rules -> [[R1]]..[[Rr]]
  for (const rule of packet.matchedRules) {
    if (seenRules.has(rule.ruleId)) continue;
    seenRules.add(rule.ruleId);
    const handle = `[[R${ruleHandles.length + 1}]]`;
    ruleHandles.push({
      handle,
      kind: 'rule',
      canonicalLabelVi: formatRuleCanonicalLabel(rule),
      rawName: rule.term || rule.ruleId,
      palace: rule.palace,
      sourceId: rule.sourceId,
      ruleId: rule.ruleId,
    });
  }

  // Pass 4: Điều Hậu note from crossCheck -> [[BZ*]]
  if (packet.crossCheck?.dieuHauNoteVi?.trim()) {
    pushBazi(
      'Điều Hậu',
      packet.crossCheck.dieuHauNoteVi,
      undefined,
      packet.crossCheck.baziSourceId,
    );
  }

  const entries: EntityHandleEntry[] = [
    ...directStarHandles,
    ...borrowedStarHandles,
    ...palaceHandles,
    ...ruleHandles,
    ...baziHandles,
  ];
  const byHandle = new Map<string, EntityHandleEntry>(entries.map((entry) => [entry.handle, entry]));

  return {
    entries,
    byHandle,
    directStarHandles,
    borrowedStarHandles,
    palaceHandles,
    ruleHandles,
    baziHandles,
  };
}
