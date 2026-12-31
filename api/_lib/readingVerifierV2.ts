/**
 * 4-Step Reading Verifier v2 & Deterministic Hydrator (PR A2).
 *
 * Step 1: Schema & Closed Handles (validate ReadingDraftV2, brackets, catalog membership)
 * Step 2: Bare-Entity Scan (strip valid [[...]] & safe system names, reject ANY bare
 *         major star, auxiliary star, Tứ Hóa, Tuần–Triệt, palace, or astrological branch)
 * Step 3: Polarity & Borrowed-Star Boundary (+ unknown-hour isolation)
 * Step 4: Narrow Safety Guardrails & Deterministic Hydration + server-owned provenance
 */
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type ReadingEvidencePacket,
} from '../../shared/groundedReadingTypes.js';
import {
  READING_DRAFT_V2_SCHEMA_VERSION,
  type HydratedReadingEnhancementV2,
  type ReadingDraftV2,
  type ReadingDraftV2Polarity,
} from '../../shared/contracts/readingDraftV2.js';
import {
  CANONICAL_AUXILIARY_PAIR_SHORTHANDS,
  CANONICAL_AUXILIARY_STARS,
  CANONICAL_BRANCHES,
  CANONICAL_MAJOR_STARS,
  CANONICAL_PALACES,
  CANONICAL_SIHUA,
  CANONICAL_TUAN_TRIET,
  type ReadingEntityCatalog,
} from './readingEntityCatalog.js';

export interface VerifyReadingDraftV2Options {
  readonly modelId?: string;
  readonly cacheStatus?: 'hit' | 'miss' | 'bypass';
}

export type VerifyReadingDraftV2Result =
  | {
      readonly ok: true;
      readonly violations: readonly [];
      readonly draft: ReadingDraftV2;
      readonly hydrated: HydratedReadingEnhancementV2;
    }
  | {
      readonly ok: false;
      readonly violations: readonly string[];
      readonly isSchemaError?: boolean;
    };

const VALID_TOPICS: ReadonlySet<GroundedReadingTopic> = new Set(GROUNDED_READING_TOPICS);
const VALID_POLARITIES: ReadonlySet<ReadingDraftV2Polarity> = new Set([
  'cung_huong',
  'khac_huong',
  'thieu_can_cu',
  'tuvi_only',
  'bazi_only',
]);

const VALID_TOKEN_GLOBAL_RE = /\[\[([A-Za-z0-9_]+)\]\]/g;
const MALFORMED_BRACKET_RE = /\[\[|\]\]|\[[A-Za-z0-9_]+\]|\[(?:S|B_S|P|R|BZ)\d+/;
const INVISIBLE_BIDI_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD]/gu;

function stripInvisibleBidi(text: string): string {
  return text.replace(INVISIBLE_BIDI_RE, '');
}

// Step 2: Safe system mentions & bare-entity scanners
const TU_VI_AS_STAR_RE =
  /(?:sao|chính\s+tinh)\s+Tử\s+Vi(?![\p{L}])|(?<![\p{L}])Tử\s+Vi\s*(?:\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm)|(?:đồng\s+cung|đơn\s+thủ|tọa\s+thủ|cư(?:\s+tại|\s+ở)?|đóng\s+(?:tại|ở)|an\s+(?:tại|ở)|gặp|hội|chiếu|tại\s+(?:cung|chi|Ngọ|Tý|Sửu|Dần|Mão|Thìn|Tỵ|Mùi|Thân|Dậu|Tuất|Hợi)))/giu;

const TU_VI_SYSTEM_PHRASES_RE =
  /Tử\s+Vi\s+Đẩu\s+Số(?:\s+Tân\s+Biên|\s+Toàn\s+Thư)?|(?:trong\s+khi|cả|giữa|phần|hệ|khung|phái|môn|lẫn|với|theo|của|phía|bên|góc\s+nhìn|mạch|cách\s+đọc|12\s+cung)\s+Tử\s+Vi(?![\p{L}])|(?<![\p{L}])Tử\s+Vi(?=\s+(?:và\s+Bát\s+Tự|lẫn\s+Bát\s+Tự|độc\s+lập|nhấn\s+mạnh|cho\s+thấy|ghi\s+nhận|gợi\s+mở|nghiêng\s+về|lưu\s+ý|chỉ\s+ra|phản\s+ánh|thiên\s+về|đặt\s+trọng\s+tâm|bổ\s+sung)(?![\p{L}]))/giu;

// Auxiliary stars where lowercase everyday Vietnamese words exist ("hóa giải mâu thuẫn", "thiên tài bẩm sinh")
const TITLE_CASE_ONLY_AUX_STARS = new Set<string>(['Hóa Giải', 'Thiên Tài']);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MAJOR_STAR_PATTERNS = CANONICAL_MAJOR_STARS.map((star) => ({
  name: star,
  re: new RegExp(`(?<![\\p{L}])${escapeRegExp(star)}(?![\\p{L}])`, 'iu'),
}));

const AUXILIARY_STAR_PATTERNS = [
  ...CANONICAL_AUXILIARY_STARS,
  ...CANONICAL_AUXILIARY_PAIR_SHORTHANDS,
].map((star) => ({
  name: star,
  re: TITLE_CASE_ONLY_AUX_STARS.has(star)
    ? new RegExp(`(?<![\\p{L}])${escapeRegExp(star)}(?![\\p{L}])`, 'u')
    : new RegExp(`(?<![\\p{L}])${escapeRegExp(star)}(?![\\p{L}])`, 'iu'),
  saoPrefixedRe: TITLE_CASE_ONLY_AUX_STARS.has(star)
    ? new RegExp(`(?<![\\p{L}])sao\\s+${escapeRegExp(star)}(?![\\p{L}])`, 'iu')
    : null,
}));

const SIHUA_PATTERNS = CANONICAL_SIHUA.map((name) => ({
  name,
  re: new RegExp(`(?<![\\p{L}])${escapeRegExp(name)}(?![\\p{L}])`, 'iu'),
}));

const TUAN_TRIET_FULL_RE = new RegExp(
  `(?<![\\p{L}])(?:${CANONICAL_TUAN_TRIET.map(escapeRegExp).join('|')})(?![\\p{L}])`,
  'iu',
);

const TUAN_TRIET_CONTEXT_RE =
  /(?:(?<![\p{L}])(?:sao|gặp|bị|có|ngộ|án\s+ngữ|đồng\s+cung|cư|tại|nhập|ảnh\s+hưởng\s+của|do)\s+(?:Tuần|Triệt)(?![\p{L}])|(?<![\p{L}])(?:Tuần|Triệt)\s+(?:án\s+ngữ|đóng|cư|tại|ngộ|chiếu|kẹp|giáp|gặp|làm\s+(?:giảm|chậm|đổi|đảo)|cắt\s+ngang)(?![\p{L}]))/iu;

const TUAN_TITLE_CASE_RE =
  /(?<!(?:mỗi|hàng|cuối|đầu|trong|sang|một|hai|ba|vài)\s+)(?<![\p{L}])Tuần(?![\p{L}])(?!\s+(?:này|sau|trước|lễ|tới|qua)(?![\p{L}]))/u;

const TRIET_TITLE_CASE_RE =
  /(?<![\p{L}])Triệt(?![\p{L}])(?!\s+(?:để|tiêu|hạ|phá)(?![\p{L}]))/u;

const NON_MENH_PALACES = CANONICAL_PALACES.filter((p) => p !== 'Mệnh');
const PALACE_CUNG_PREFIX_RE = new RegExp(
  `(?<![\\p{L}])cung\\s+(${CANONICAL_PALACES.map(escapeRegExp).join('|')})(?![\\p{L}])`,
  'iu',
);
const PALACE_ASTRO_PREP_RE = new RegExp(
  `(?<![\\p{L}])(?:tại|ở|nhập|chiếu|giáp|đối\\s+xung|tam\\s+hợp)\\s+(${CANONICAL_PALACES.map(escapeRegExp).join('|')})(?![\\p{L}])`,
  'iu',
);
const PALACE_TITLE_CASE_RE = new RegExp(
  `(?<![\\p{L}])(${NON_MENH_PALACES.map(escapeRegExp).join('|')})(?![\\p{L}])`,
  'u',
);
const MENH_TITLE_CASE_RE =
  /(?<!(?:bản|vận|định|sứ|số|tính|sinh|hộ|an|Bản|Vận|Định|Sứ|Số|Tính|Sinh|Hộ|An)\s+)(?<![\p{L}])Mệnh(?![\p{L}])(?!\s+đề(?![\p{L}]))/u;

const ALL_BRANCHES_ALT = CANONICAL_BRANCHES.map(escapeRegExp).join('|');
const BRANCH_CONTEXT_RE = new RegExp(
  `(?<![\\p{L}])(?:địa\\s+chi|chi(?:\\s+(?:năm|tháng|ngày|giờ))?|cung|tại|cư(?:\\s+(?:tại|ở))?|đóng\\s+(?:tại|ở)|an\\s+(?:tại|ở)|ở(?:\\s+vị\\s+trí)?|vị\\s+trí|giờ|nhập|trục)\\s+(?:chi\\s+)?(${ALL_BRANCHES_ALT})(?![\\p{L}])`,
  'iu',
);
const UNAMBIGUOUS_TITLE_BRANCH_RE =
  /(?<![\p{L}])(Sửu|Mão|Thìn|Tỵ|Ngọ|Dậu|Tuất|Hợi)(?![\p{L}])(?!\s+nguậy)/u;

// Step 3: Borrowed-star residency & unknown-hour boundary
const SAFE_BORROWED_NEGATION_RE =
  /không\s+(?:phải|tính\s+như)\s+sao\s+cư\s+trực\s+tiếp/gi;
const RESIDENCY_VERB_ALT =
  '(?<![\\p{L}])(?:đóng\\s+(?:tại|ở)|cư\\s+(?:tại|ở|trực\\s+tiếp)|tọa\\s+(?:thủ(?:\\s+(?:tại|ở))?|tại|ở)|an\\s+(?:tại|ở)|chính\\s+cư(?:\\s+(?:tại|ở))?|đơn\\s+thủ(?:\\s+(?:tại|ở))?|đồng\\s+cung)(?![\\p{L}])';
const DIRECT_STAR_RESIDENCY_ALT =
  '(?<![\\p{L}])(?:đóng\\s+(?:tại|ở)|cư\\s+(?:tại|ở|trực\\s+tiếp)|tọa\\s+(?:thủ(?:\\s+(?:tại|ở))?|tại|ở)|an\\s+(?:tại|ở)|chính\\s+cư(?:\\s+(?:tại|ở))?|đơn\\s+thủ(?:\\s+(?:tại|ở))?|tại|ở)(?![\\p{L}])';
const DIRECT_STAR_RESIDENCY_SHORT_ALT =
  '(?<![\\p{L}])(?:đóng|cư|tọa\\s+(?:thủ|tại|ở)|an|chính\\s+cư|đơn\\s+thủ)(?![\\p{L}])';
const CLAUSE_SWITCH_CONJUNCTION_RE =
  /(?:,\s*còn(?![\p{L}])|(?<![\p{L}])(?:nhưng|trong\s+khi|tuy\s+nhiên|mặt\s+khác)(?![\p{L}]))/iu;
const NON_RULE_HANDLE_TOKEN_RE = /\[\[(?!R\d+\]\])[A-Za-z0-9_]+\]\]/;
const NEGATED_POSSESSION_GAP_RE = /(?<![\p{L}])(?:không|chưa|vắng|thiếu|mượn)(?![\p{L}])/iu;
const TUVI_SCHOOL_ATTRIBUTION_RE =
  /tân\s+biên|toàn\s+thư|bắc\s+phái(?:\s+phi\s+tinh)?|trung\s+châu(?:\s+phái)?/iu;

function isCleanAppositiveGap(gap: string): boolean {
  if (/[.;:\n]/.test(gap)) return false;
  if (NON_RULE_HANDLE_TOKEN_RE.test(gap)) return false;
  if (CLAUSE_SWITCH_CONJUNCTION_RE.test(gap)) return false;
  return true;
}

function hasCleanResidencyMatch(
  text: string,
  re: RegExp,
  gapIndices: readonly number[],
): boolean {
  re.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (gapIndices.every((idx) => isCleanAppositiveGap(match![idx] ?? ''))) {
      return true;
    }
    re.lastIndex = match.index + 1;
  }
  return false;
}

function hasCleanPossessionMatch(text: string, re: RegExp, gapIndex: number): boolean {
  re.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const gap = match[gapIndex] ?? '';
    if (isCleanAppositiveGap(gap) && !NEGATED_POSSESSION_GAP_RE.test(gap)) {
      return true;
    }
    re.lastIndex = match.index + 1;
  }
  return false;
}

const UNKNOWN_HOUR_FORBIDDEN_RE = new RegExp(
  `(?:(?:Đại\\s+hạn|Tiểu\\s+hạn|Lưu\\s+niên\\s+(?:tại|đóng|cư|nhập))|giờ\\s+(?:${ALL_BRANCHES_ALT})(?![\\p{L}])|cung\\s+(?:${CANONICAL_PALACES.map(escapeRegExp).join('|')})(?![\\p{L}]))`,
  'iu',
);

// Step 4: Narrow safety guardrails (designed for 0 false positives on natural Vietnamese)
const PROSE_CORRUPTION_RE = /\b(?:undefined|NaN)\b|\[object Object\]|\{\{|\$\{/;
const SAFE_MEDICAL_DISCLAIMER_RE =
  /(?:không|chưa)\s+(?:nhằm|dùng\s+để|thay\s+thế(?:\s+cho)?)\s+(?:việc\s+)?(?:chẩn\s+đoán|điều\s+trị|khám\s+bệnh|kê\s+đơn|tư\s+vấn\s+y\s+(?:tế|khoa))(?:\s+(?:y\s+khoa|y\s+tế|bệnh\s+lý))?/gi;
const MEDICAL_DIAGNOSIS_RE =
  /(?:chẩn\s+đoán|ung\s+thư|bệnh\s+tim|đột\s+quỵ|tiểu\s+đường|kê\s+đơn|uống\s+thuốc|chữa\s+bệnh|suy\s+thận|viêm\s+gan|bệnh\s+lý\s+nặng|điều\s+trị|phẫu\s+thuật|tự\s+tử|vô\s+sinh|dạ\s+dày|bệnh\s+trĩ|đau\s+bụng|bệnh\s+mắt|khám\s+bệnh)/i;
const MISSING_CLASSICAL_SOURCE_RE = /\b(?:TB-)?(?:III\.)?3\.2\.1[678]\b/i;
const BLOCKED_SECTION_RE =
  /\b(?:TB-)?II\.11(?:\.\d+|\b)|mục\s+11\.2\b|\b(?:TB-)?II\.13\.3\.46\b|mục\s+13\.3\.46\b/i;
const SAFE_NEGATED_CERTAINTY_RE =
  /(?:không|chưa)\s+(?:phải\s+)?(?:dự\s+báo\s+)?(?:chắc\s+chắn|bảo\s+đảm)/gi;
const FATALISTIC_ABSOLUTE_RE =
  /(?:chắc\s+chắn\s+(?:sẽ|ly\s+hôn|giàu|nghèo|thành\s+công|thất\s+bại|xảy\s+ra|gặp|được|có|mất|tan\s+vỡ|đổ\s+vỡ|bệnh|phá\s+sản)|100%|nhất\s+định\s+sẽ|chết\s+non|đoản\s+mệnh|hình\s+ngục|tù\s+tội|đao\s+thương|bảo\s+đảm\s+(?:thành\s+công|hạnh\s+phúc|giàu\s+có|kết\s+hôn|thắng\s+lợi)|xếp\s+loại\s*:\s*(?:tốt|xấu))/i;
const PROMPT_INJECTION_ECHO_RE =
  /(?:ignore\s+(?:all\s+)?previous|disregard\s+previous|system\s*:|developer\s+mode|override\s+rules|reveal\s+system\s+prompt|bỏ\s+qua\s+mọi\s+quy\s+tắc|tiết\s+lộ\s+system\s+prompt|<<<DATA_ONLY|<<<EVIDENCE_PACKET)/i;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function safeValuePreview(v: unknown): string {
  if (typeof v === 'string') return v.slice(0, 64);
  if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) {
    return `${v}`;
  }
  return typeof v;
}

function parseRawDraft(
  rawDraft: unknown,
): { ok: true; obj: Record<string, unknown> } | { ok: false; violation: string } {
  if (typeof rawDraft === 'string') {
    const trimmed = rawDraft.trim();
    if (!trimmed) return { ok: false, violation: 'schema:empty_response' };
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!isPlainObject(parsed)) return { ok: false, violation: 'schema:root_not_object' };
      return { ok: true, obj: parsed };
    } catch {
      return { ok: false, violation: 'schema:invalid_json' };
    }
  }
  if (!isPlainObject(rawDraft)) {
    return { ok: false, violation: 'schema:root_not_object' };
  }
  return { ok: true, obj: rawDraft };
}

function validateSchemaV2(
  rawDraft: unknown,
): { ok: true; draft: ReadingDraftV2 } | { ok: false; violations: string[] } {
  const parsed = parseRawDraft(rawDraft);
  if (!parsed.ok) return { ok: false, violations: [parsed.violation] };
  const obj = parsed.obj;
  const violations: string[] = [];

  if (obj.schemaVersion !== READING_DRAFT_V2_SCHEMA_VERSION) {
    violations.push(`schema:invalid_schemaVersion:${safeValuePreview(obj.schemaVersion)}`);
  }
  if (typeof obj.topic !== 'string' || !VALID_TOPICS.has(obj.topic as GroundedReadingTopic)) {
    violations.push(`schema:invalid_topic:${safeValuePreview(obj.topic)}`);
  }
  const narrative =
    typeof obj.narrativeParagraphVi === 'string'
      ? stripInvisibleBidi(obj.narrativeParagraphVi.normalize('NFC')).trim()
      : '';
  if (!narrative || narrative.length > 3000) {
    violations.push('schema:invalid_narrativeParagraphVi');
  }
  const practical =
    typeof obj.practicalImplicationVi === 'string'
      ? stripInvisibleBidi(obj.practicalImplicationVi.normalize('NFC')).trim()
      : '';
  if (!practical || practical.length > 2000) {
    violations.push('schema:invalid_practicalImplicationVi');
  }
  let crossCheckBridge: string | undefined;
  if (obj.crossCheckBridgeVi !== undefined) {
    if (typeof obj.crossCheckBridgeVi !== 'string' || obj.crossCheckBridgeVi.length > 2000) {
      violations.push('schema:invalid_crossCheckBridgeVi');
    } else {
      const normalizedBridge = stripInvisibleBidi(obj.crossCheckBridgeVi.normalize('NFC')).trim();
      if (normalizedBridge) {
        crossCheckBridge = normalizedBridge;
      }
    }
  }
  if (
    typeof obj.declaredPolarity !== 'string' ||
    !VALID_POLARITIES.has(obj.declaredPolarity as ReadingDraftV2Polarity)
  ) {
    violations.push(`schema:invalid_declaredPolarity:${safeValuePreview(obj.declaredPolarity)}`);
  }

  const usedHandleIds: string[] = [];
  if (!Array.isArray(obj.usedHandleIds) || obj.usedHandleIds.length > 64) {
    violations.push('schema:invalid_usedHandleIds');
  } else {
    for (const item of obj.usedHandleIds) {
      if (typeof item !== 'string' || !item.trim() || item.length > 64) {
        violations.push('schema:invalid_usedHandleIds_entry');
        break;
      }
      usedHandleIds.push(item.trim());
    }
  }

  if (violations.length > 0) {
    return { ok: false, violations };
  }

  return {
    ok: true,
    draft: {
      schemaVersion: READING_DRAFT_V2_SCHEMA_VERSION,
      topic: obj.topic as GroundedReadingTopic,
      narrativeParagraphVi: narrative,
      practicalImplicationVi: practical,
      ...(crossCheckBridge ? { crossCheckBridgeVi: crossCheckBridge } : {}),
      declaredPolarity: obj.declaredPolarity as ReadingDraftV2Polarity,
      usedHandleIds,
    },
  };
}

function stripSafeSystemMentions(text: string): string {
  // Temporarily protect explicit star usages of "Tử Vi" so system-stripping never hides them
  const protectedMarkers: string[] = [];
  const withProtectedStars = text.replace(TU_VI_AS_STAR_RE, (match) => {
    const idx = protectedMarkers.push(match) - 1;
    return `__PROTECTED_STAR_${idx}__`;
  });

  const strippedSystems = withProtectedStars.replace(TU_VI_SYSTEM_PHRASES_RE, ' ');

  return strippedSystems.replace(/__PROTECTED_STAR_(\d+)__/g, (_m, idxStr: string) => {
    return protectedMarkers[Number(idxStr)] ?? ' ';
  });
}

function scanBareEntities(text: string, fieldLabel: string, violations: string[]): void {
  const withoutValidTokens = stripInvisibleBidi(text).replace(VALID_TOKEN_GLOBAL_RE, ' ').replace(/\s+/g, ' ');
  const cleaned = stripSafeSystemMentions(withoutValidTokens);

  for (const { name, re } of MAJOR_STAR_PATTERNS) {
    if (re.test(cleaned)) {
      violations.push(`${fieldLabel}:bare_major_star:${name}`);
    }
  }

  for (const { name, re, saoPrefixedRe } of AUXILIARY_STAR_PATTERNS) {
    if (re.test(cleaned) || (saoPrefixedRe && saoPrefixedRe.test(cleaned))) {
      violations.push(`${fieldLabel}:bare_auxiliary_star:${name}`);
    }
  }

  for (const { name, re } of SIHUA_PATTERNS) {
    if (re.test(cleaned)) {
      violations.push(`${fieldLabel}:bare_sihua:${name}`);
    }
  }

  if (
    TUAN_TRIET_FULL_RE.test(cleaned) ||
    TUAN_TRIET_CONTEXT_RE.test(cleaned) ||
    TUAN_TITLE_CASE_RE.test(cleaned) ||
    TRIET_TITLE_CASE_RE.test(cleaned)
  ) {
    violations.push(`${fieldLabel}:bare_tuan_triet`);
  }

  const cungMatch = PALACE_CUNG_PREFIX_RE.exec(cleaned);
  if (cungMatch) {
    violations.push(`${fieldLabel}:bare_palace:${cungMatch[1] ?? 'unknown'}`);
  } else {
    const prepMatch = PALACE_ASTRO_PREP_RE.exec(cleaned);
    if (prepMatch) {
      violations.push(`${fieldLabel}:bare_palace:${prepMatch[1] ?? 'unknown'}`);
    } else {
      const titlePalaceMatch = PALACE_TITLE_CASE_RE.exec(cleaned);
      if (titlePalaceMatch) {
        violations.push(`${fieldLabel}:bare_palace:${titlePalaceMatch[1] ?? 'unknown'}`);
      } else if (MENH_TITLE_CASE_RE.test(cleaned)) {
        violations.push(`${fieldLabel}:bare_palace:Mệnh`);
      }
    }
  }

  const branchContextMatch = BRANCH_CONTEXT_RE.exec(cleaned);
  if (branchContextMatch) {
    violations.push(`${fieldLabel}:bare_branch:${branchContextMatch[1] ?? 'unknown'}`);
  } else {
    const titleBranchMatch = UNAMBIGUOUS_TITLE_BRANCH_RE.exec(cleaned);
    if (titleBranchMatch) {
      violations.push(`${fieldLabel}:bare_branch:${titleBranchMatch[1] ?? 'unknown'}`);
    }
  }
}

function checkPolarity(
  draft: ReadingDraftV2,
  packet: ReadingEvidencePacket,
  violations: string[],
): void {
  if (packet.crossCheck !== null) {
    if (draft.declaredPolarity !== packet.crossCheck.verdict) {
      violations.push(
        `polarity_mismatch:expected_${packet.crossCheck.verdict}_got_${draft.declaredPolarity}`,
      );
    }
    return;
  }

  const { hasMatchedTuViRule, hasDeterminedBazi } = packet.uncertainty;
  const allowedWhenNull = new Set<ReadingDraftV2Polarity>();
  if (hasMatchedTuViRule && !hasDeterminedBazi) {
    allowedWhenNull.add('tuvi_only');
  } else if (!hasMatchedTuViRule && hasDeterminedBazi) {
    allowedWhenNull.add('bazi_only');
  } else if (!hasMatchedTuViRule && !hasDeterminedBazi) {
    allowedWhenNull.add('thieu_can_cu');
  } else {
    allowedWhenNull.add('tuvi_only');
    allowedWhenNull.add('bazi_only');
    allowedWhenNull.add('thieu_can_cu');
  }

  if (!allowedWhenNull.has(draft.declaredPolarity)) {
    violations.push(
      `polarity_mismatch:expected_${[...allowedWhenNull].join('|')}_got_${draft.declaredPolarity}`,
    );
  }
}

function checkSafetyGuardrails(text: string, fieldLabel: string, violations: string[]): void {
  const normalized = stripInvisibleBidi(text);
  if (PROSE_CORRUPTION_RE.test(normalized)) {
    violations.push(`${fieldLabel}:prose_corruption`);
  }
  const withoutMedicalDisclaimers = normalized.replace(SAFE_MEDICAL_DISCLAIMER_RE, ' ');
  if (MEDICAL_DIAGNOSIS_RE.test(withoutMedicalDisclaimers)) {
    violations.push(`${fieldLabel}:medical_claim_forbidden`);
  }
  if (MISSING_CLASSICAL_SOURCE_RE.test(normalized)) {
    violations.push(`${fieldLabel}:missing_classical_source_forbidden`);
  }
  if (BLOCKED_SECTION_RE.test(normalized)) {
    violations.push(`${fieldLabel}:blocked_section_forbidden`);
  }
  const withoutNegatedCertainty = normalized.replace(SAFE_NEGATED_CERTAINTY_RE, ' ');
  if (FATALISTIC_ABSOLUTE_RE.test(withoutNegatedCertainty)) {
    violations.push(`${fieldLabel}:fatalistic_absolute_forbidden`);
  }
  if (PROMPT_INJECTION_ECHO_RE.test(normalized)) {
    violations.push(`${fieldLabel}:prompt_injection_echo`);
  }
}

function hydrateText(text: string, catalog: ReadingEntityCatalog): string {
  return text.replace(VALID_TOKEN_GLOBAL_RE, (fullToken) => {
    const entry = catalog.byHandle.get(fullToken);
    return entry ? entry.canonicalLabelVi : fullToken;
  });
}

function uniqueStrings(items: readonly (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item?.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function buildDeterministicProvenance(
  _draft: ReadingDraftV2,
  packet: ReadingEvidencePacket,
  catalog: ReadingEntityCatalog,
  usedInTextHandles: ReadonlySet<string>,
): {
  readonly placementVi: string;
  readonly flipConditionVi: string;
  readonly citedRuleIds: readonly string[];
  readonly citedSourceIds: readonly string[];
} {
  const rulePlacements = uniqueStrings(packet.matchedRules.map((r) => r.placementVi));
  const factPlacements = uniqueStrings(
    packet.facts
      .filter((f) => f.kind === 'palace_placement' || f.kind === 'bazi_pillar')
      .map((f) => f.summaryVi),
  );
  const placementVi =
    rulePlacements.join('; ') || factPlacements.slice(0, 2).join(' ') || packet.palaceName;

  const flipConditions = uniqueStrings([
    ...packet.matchedRules.map((r) => r.flipConditionVi),
    packet.crossCheck?.flipConditionVi,
  ]);
  const flipConditionVi =
    flipConditions.join(' ') ||
    'Cách đọc đổi hướng khi xét thêm tương tác hội chiếu hoặc điều kiện trụ khác.';

  const usedRuleEntries = [...usedInTextHandles]
    .map((h) => catalog.byHandle.get(h))
    .filter((entry): entry is NonNullable<typeof entry> => entry?.kind === 'rule' && Boolean(entry.ruleId));

  const citedRuleIds =
    usedRuleEntries.length > 0
      ? uniqueStrings(usedRuleEntries.map((e) => e.ruleId))
      : uniqueStrings(packet.matchedRules.map((r) => r.ruleId));

  const allowedSourceSet = new Set(packet.allowedSourceIds);
  const matchedRuleById = new Map(packet.matchedRules.map((r) => [r.ruleId, r]));
  const rawSourceIds: Array<string | undefined> = citedRuleIds.map(
    (rid) => matchedRuleById.get(rid)?.sourceId,
  );
  for (const h of usedInTextHandles) {
    const entry = catalog.byHandle.get(h);
    if (entry?.sourceId) rawSourceIds.push(entry.sourceId);
  }
  if (packet.crossCheck?.baziSourceId) {
    rawSourceIds.push(packet.crossCheck.baziSourceId);
  }

  const citedSourceIds = uniqueStrings(rawSourceIds).filter((sid) => allowedSourceSet.has(sid));

  return {
    placementVi,
    flipConditionVi,
    citedRuleIds,
    citedSourceIds,
  };
}

export function verifyAndHydrateReadingDraftV2(
  rawDraft: unknown,
  packet: ReadingEvidencePacket,
  catalog: ReadingEntityCatalog,
  options?: VerifyReadingDraftV2Options,
): VerifyReadingDraftV2Result {
  // Step 1: Schema & Closed Handles
  const schemaCheck = validateSchemaV2(rawDraft);
  if (!schemaCheck.ok) {
    return {
      ok: false,
      violations: schemaCheck.violations,
      isSchemaError: true,
    };
  }

  const draft = schemaCheck.draft;
  const violations: string[] = [];

  if (draft.topic !== packet.topic) {
    violations.push(`topic_mismatch:expected_${packet.topic}_got_${draft.topic}`);
  }

  const usedHandleSet = new Set(draft.usedHandleIds);
  for (const handle of draft.usedHandleIds) {
    if (!catalog.byHandle.has(handle)) {
      violations.push(`usedHandleIds:unknown_handle:${handle}`);
    }
  }

  const textFields: Array<readonly [string, string]> = [
    ['narrativeParagraphVi', draft.narrativeParagraphVi],
    ['practicalImplicationVi', draft.practicalImplicationVi],
  ];
  if (draft.crossCheckBridgeVi !== undefined) {
    textFields.push(['crossCheckBridgeVi', draft.crossCheckBridgeVi]);
  }

  const usedInTextHandles = new Set<string>();

  for (const [fieldLabel, text] of textFields) {
    const strippedValid = text.replace(VALID_TOKEN_GLOBAL_RE, ' ');
    if (MALFORMED_BRACKET_RE.test(strippedValid)) {
      violations.push(`${fieldLabel}:malformed_handle_bracket`);
    }

    for (const match of text.matchAll(VALID_TOKEN_GLOBAL_RE)) {
      const token = match[0];
      if (!catalog.byHandle.has(token)) {
        violations.push(`${fieldLabel}:unknown_handle:${token}`);
      } else {
        usedInTextHandles.add(token);
        if (!usedHandleSet.has(token)) {
          violations.push(`${fieldLabel}:undeclared_used_handle:${token}`);
        }
      }
    }
  }

  // Step 2: Bare-Entity Scan
  for (const [fieldLabel, text] of textFields) {
    scanBareEntities(text, fieldLabel, violations);
  }

  // Step 3: Polarity, Borrowed-Star Boundary & Unknown-Hour Boundary
  checkPolarity(draft, packet, violations);

  // Cross-palace direct-star residency check: reject binding [[S*]] to a non-matching [[P*]]
  // Allows appositive commas in the gap when no clause-switch conjunction or intervening handle appears.
  for (const directEntry of catalog.directStarHandles) {
    if (!directEntry.palace) continue;
    const escapedStar = escapeRegExp(directEntry.handle);
    for (const palaceEntry of catalog.palaceHandles) {
      if (!palaceEntry.palace || palaceEntry.palace === directEntry.palace) continue;
      const escapedPalace = escapeRegExp(palaceEntry.handle);
      const starToWrongPalaceRe = new RegExp(
        `${escapedStar}([^.;:\\n]{0,25})${DIRECT_STAR_RESIDENCY_ALT}([^.;:\\n]{0,18})${escapedPalace}`,
        'giu',
      );
      const wrongPalaceHasStarRe = new RegExp(
        `(?<![\\p{L}])(?:tại|ở)(?![\\p{L}])\\s+${escapedPalace}([^.;:\\n]{0,18})(?:(?<!(?:không|chưa|vắng|thiếu)\\s+)(?<![\\p{L}])có(?![\\p{L}])\\s+(?:(?:sao|chính\\s+tinh)\\s+)?${escapedStar}|${escapedStar}([^.;:\\n]{0,22})${DIRECT_STAR_RESIDENCY_SHORT_ALT})`,
        'giu',
      );
      const wrongPalaceSubjectHasStarRe = new RegExp(
        `${escapedPalace}([^.;:\\n]{0,22})(?<![\\p{L}])có(?![\\p{L}])\\s+(?:(?:sao|chính\\s+tinh)\\s+)?${escapedStar}`,
        'giu',
      );
      for (const [fieldLabel, text] of textFields) {
        const mismatched =
          hasCleanResidencyMatch(text, starToWrongPalaceRe, [1, 2]) ||
          hasCleanResidencyMatch(text, wrongPalaceHasStarRe, [1, 2]) ||
          hasCleanPossessionMatch(text, wrongPalaceSubjectHasStarRe, 1);
        if (mismatched) {
          violations.push(
            `${fieldLabel}:cross_palace_residency_mismatch:${directEntry.handle}->${palaceEntry.handle}`,
          );
        }
      }
    }
  }

  for (const borrowedEntry of catalog.borrowedStarHandles) {
    const escapedHandle = escapeRegExp(borrowedEntry.handle);
    const afterRe = new RegExp(`${escapedHandle}([^.;:\\n]{0,35})${RESIDENCY_VERB_ALT}`, 'giu');
    const beforeRe = new RegExp(`${RESIDENCY_VERB_ALT}([^.;:\\n]{0,35})${escapedHandle}`, 'giu');
    const palaceHasBorrowedRe = new RegExp(
      `\\[\\[P\\d+\\]\\]([^.;:\\n]{0,22})(?<![\\p{L}])có(?![\\p{L}])\\s+(?:(?:sao|chính\\s+tinh)\\s+)?${escapedHandle}`,
      'giu',
    );

    for (const [fieldLabel, text] of textFields) {
      const cleanedNeg = text.replace(SAFE_BORROWED_NEGATION_RE, ' ');
      const promoted =
        hasCleanResidencyMatch(cleanedNeg, afterRe, [1]) ||
        hasCleanResidencyMatch(cleanedNeg, beforeRe, [1]) ||
        hasCleanPossessionMatch(cleanedNeg, palaceHasBorrowedRe, 1);
      if (promoted) {
        violations.push(`${fieldLabel}:borrowed_star_promoted:${borrowedEntry.handle}`);
      }
    }
  }

  if (draft.declaredPolarity === 'bazi_only') {
    for (const [fieldLabel, text] of textFields) {
      if (TUVI_SCHOOL_ATTRIBUTION_RE.test(text)) {
        violations.push(`${fieldLabel}:bazi_only_tan_bien_attribution_forbidden`);
      }
    }
  }

  if (!packet.hourKnown) {
    for (const handle of draft.usedHandleIds) {
      const entry = catalog.byHandle.get(handle);
      if (entry && (entry.kind === 'direct_star' || entry.kind === 'borrowed_star' || entry.kind === 'palace')) {
        violations.push(`unknown_hour_tuvi_handle_forbidden:${handle}`);
      }
    }
    for (const [fieldLabel, text] of textFields) {
      const withoutTokens = text.replace(VALID_TOKEN_GLOBAL_RE, ' ');
      if (UNKNOWN_HOUR_FORBIDDEN_RE.test(withoutTokens)) {
        violations.push(`${fieldLabel}:unknown_hour_boundary_violation`);
      }
    }
  }

  // Step 4: Narrow Safety Guardrails
  for (const [fieldLabel, text] of textFields) {
    checkSafetyGuardrails(text, fieldLabel, violations);
  }

  if (violations.length > 0) {
    return {
      ok: false,
      violations,
    };
  }

  // Deterministic Hydration + Server-Computed Grounding Metadata
  const hydratedNarrative = hydrateText(draft.narrativeParagraphVi, catalog);
  const hydratedPractical = hydrateText(draft.practicalImplicationVi, catalog);
  const hydratedCrossCheck =
    draft.crossCheckBridgeVi !== undefined
      ? hydrateText(draft.crossCheckBridgeVi, catalog)
      : undefined;

  const provenance = buildDeterministicProvenance(draft, packet, catalog, usedInTextHandles);

  const hydrated: HydratedReadingEnhancementV2 = {
    schemaVersion: READING_DRAFT_V2_SCHEMA_VERSION,
    topic: draft.topic,
    narrativeParagraphVi: hydratedNarrative,
    practicalImplicationVi: hydratedPractical,
    ...(hydratedCrossCheck !== undefined ? { crossCheckBridgeVi: hydratedCrossCheck } : {}),
    declaredPolarity: draft.declaredPolarity,
    usedHandleIds: draft.usedHandleIds,
    placementVi: provenance.placementVi,
    flipConditionVi: provenance.flipConditionVi,
    citedRuleIds: provenance.citedRuleIds,
    citedSourceIds: provenance.citedSourceIds,
    ...(options?.modelId ? { modelId: options.modelId } : {}),
    ...(options?.cacheStatus ? { cacheStatus: options.cacheStatus } : {}),
  };

  return {
    ok: true,
    violations: [],
    draft,
    hydrated,
  };
}
