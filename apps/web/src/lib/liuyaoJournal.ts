import type { LiuyaoLineValue, WebLiuyaoViewModel } from '../types/viewModels';

export const LIUYAO_JOURNAL_STORAGE_KEY = 'vanmenh.liuyaoJournal.v1';
export const MAX_JOURNAL_BYTES = 512 * 1024; // 512 KB
export const MAX_JOURNAL_ENTRIES = 100;
export const MAX_QUESTION_LEN = 300;
export const MAX_NOTE_LEN = 2000;
const MAX_FOCUS_RELATIVE_LEN = 60;
const MAX_CREATED_AT_MS = 4_102_444_800_000;

export type LiuyaoOutcomeStatus = 'PENDING' | 'MATCHED' | 'PARTIAL' | 'DIVERGED';

export type LiuyaoLinesTuple = readonly [
  LiuyaoLineValue,
  LiuyaoLineValue,
  LiuyaoLineValue,
  LiuyaoLineValue,
  LiuyaoLineValue,
  LiuyaoLineValue,
];

export interface LiuyaoJournalEntry {
  id: string;
  createdAt: string;
  createdAtMs?: number;
  updatedAt: string;
  question: string;
  castMethod: 'mai-hoa' | 'manual-lines';
  lines: LiuyaoLinesTuple;
  primaryNameVi: string;
  transformedNameVi: string | null;
  primaryHouseVi: string;
  inquiryTimeLabelVi: string;
  focusRelative?: string;
  movingLines: number[];
  outcomeStatus: LiuyaoOutcomeStatus;
  outcomeNote: string;
}

export function resolveJournalEntryCreatedAtMs(
  entry: Pick<LiuyaoJournalEntry, 'createdAt' | 'createdAtMs'>,
): number | null {
  if (
    typeof entry.createdAtMs === 'number' &&
    Number.isFinite(entry.createdAtMs) &&
    entry.createdAtMs > 0
  ) {
    return entry.createdAtMs;
  }
  const parsed = Date.parse(entry.createdAt);
  return Number.isFinite(parsed) ? parsed : null;
}

export interface LiuyaoJournalExportV1 {
  schemaVersion: '1.0.0';
  exportedAt: string;
  entries: LiuyaoJournalEntry[];
}

export type JournalImportResult =
  | { ok: true; entries: LiuyaoJournalEntry[] }
  | { ok: false; error: string };

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FORBIDDEN_IDS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);
const VALID_STATUSES = new Set<LiuyaoOutcomeStatus>(['PENDING', 'MATCHED', 'PARTIAL', 'DIVERGED']);
const VALID_LINE_VALUES = new Set<number>([6, 7, 8, 9]);
// Reject C0 control characters except \t, \n, \r, plus DEL and C1 controls (\u007F-\u009F)
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u;
const CONTROL_CHAR_GLOBAL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu;

// WHATWG URL scheme check on whitespace-stripped copy (blocks java\tscript:, java\nscript:, data:image/svg+xml, exotic XML/JS data: MIMEs, etc.)
const UNSAFE_SCHEME_COMPACT_RE =
  /(?:javascript|vbscript)\s*:|data\s*:\s*(?:text\/(?:html|xml|javascript)|image\/svg\+xml|application\/xhtml\+xml)/i;

// Active/dangerous HTML or SVG tags rejected even when unclosed (e.g., `<script src=//evil.com`, `<img src=x`) — strictly O(N)
const UNSAFE_ACTIVE_TAG_RE =
  /<\s*(?:\/\s*)?(?:script|iframe|object|embed|svg|img|style|link|meta|base|form|audio|video|marquee|math|template|noscript|applet|frame|frameset|xss)(?=[\s/>]|$)/i;

// Standard multi-char HTML markup tags (closed with `>`) — strictly O(N) via `[^<>]*`
const UNSAFE_HTML_TAG_RE =
  /<\s*(?:\/\s*)?(?:div|span|body|html|head|input|button|textarea|select|option|details|summary|table|thead|tbody|tr|td|th|em|strong|h[1-6]|ul|ol|li|pre|code|br|hr)(?=[\s/>])[^<>]*>/i;

// Single-letter HTML markup tags (`<b>`, `</b>`, `<a>`, `<p>`, `<i>`, `<u>`) without colliding with prose like `<B, C>` or `<a và >` — strictly O(N)
const UNSAFE_SHORT_TAG_RE = /<\s*(?:\/\s*)?[abipu]\s*(?:\/\s*)?>/i;

// Any generic tag carrying an attribute assignment (`<a href=x>`, `<b style=1>`, `<custom attr=v>`) — strictly O(N) via `[\s/][^<>=]*=[^<>]*>`
const UNSAFE_ATTR_TAG_RE = /<\s*[a-z][a-z0-9-]*[\s/][^<>=]*=[^<>]*>/i;

// Real DOM & SVG event-handler attributes (`onclick=`, `onerror=`, `ononline=`, etc.) without false positives on `online=`, `onboarding=`, `one=`
const UNSAFE_EVENT_HANDLER_RE =
  /\bon(?:abort|activate|afterprint|animation\w+|auxclick|before\w+|begin|blur|cancel|canplay\w*|change|click|close|contextmenu|copy|cuechange|cut|dblclick|drag\w*|durationchange|emptied|end|ended|error|focus\w*|formdata|fullscreen\w*|gotpointercapture|hashchange|input|invalid|key\w+|load\w*|lostpointercapture|message\w*|mouse\w*|offline|online|page\w*|paste|pause|play\w*|pointer\w*|popstate|progress|ratechange|repeat|reset|resize|scroll\w*|search|securitypolicyviolation|seek\w*|select\w*|slotchange|stalled|storage|submit|suspend|timeupdate|toggle|touch\w*|transition\w*|unload|volumechange|waiting|webkit\w+|wheel)\s*=/i;

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function hasUnsafeJournalText(raw: string): boolean {
  if (CONTROL_CHAR_RE.test(raw)) return true;
  const compact = raw.replace(/[\t\n\r]+/g, '');
  if (UNSAFE_SCHEME_COMPACT_RE.test(compact)) return true;
  if (UNSAFE_ACTIVE_TAG_RE.test(raw)) return true;
  if (UNSAFE_HTML_TAG_RE.test(raw)) return true;
  if (UNSAFE_SHORT_TAG_RE.test(raw)) return true;
  if (UNSAFE_ATTR_TAG_RE.test(raw)) return true;
  if (UNSAFE_EVENT_HANDLER_RE.test(raw)) return true;
  return false;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasForbiddenProtoKeys(value: unknown, depth = 0): boolean {
  if (depth > 12) return true;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenProtoKeys(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const keys = Object.getOwnPropertyNames(value);
    for (const k of keys) {
      if (FORBIDDEN_KEYS.has(k)) return true;
      if (hasForbiddenProtoKeys((value as Record<string, unknown>)[k], depth + 1)) {
        return true;
      }
    }
  }
  return false;
}

function validateSafeString(
  raw: unknown,
  fieldLabel: string,
  maxLen: number,
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: `Trường "${fieldLabel}" phải là chuỗi ký tự hợp lệ.` };
  }
  if (raw.length > maxLen + 4096) {
    return {
      ok: false,
      error: `Trường "${fieldLabel}" vượt quá độ dài tối đa ${maxLen} ký tự.`,
    };
  }
  if (CONTROL_CHAR_RE.test(raw)) {
    return { ok: false, error: `Trường "${fieldLabel}" chứa ký tự điều khiển không hợp lệ.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length > maxLen) {
    return {
      ok: false,
      error: `Trường "${fieldLabel}" vượt quá độ dài tối đa ${maxLen} ký tự.`,
    };
  }
  if (hasUnsafeJournalText(trimmed)) {
    return {
      ok: false,
      error: `Từ chối nhập JSON: phát hiện mã HTML/script không an toàn tại trường "${fieldLabel}".`,
    };
  }
  return { ok: true, value: trimmed };
}

function validateLinesTuple(raw: unknown): LiuyaoLinesTuple | null {
  if (!Array.isArray(raw) || raw.length !== 6) return null;
  const out: LiuyaoLineValue[] = [];
  for (const item of raw) {
    if (typeof item !== 'number' || !Number.isInteger(item) || !VALID_LINE_VALUES.has(item)) {
      return null;
    }
    out.push(item as LiuyaoLineValue);
  }
  return [out[0]!, out[1]!, out[2]!, out[3]!, out[4]!, out[5]!];
}

function deriveMovingLines(lines: LiuyaoLinesTuple): number[] {
  const out: number[] = [];
  for (let i = 0; i < 6; i++) {
    if (lines[i] === 6 || lines[i] === 9) out.push(i + 1);
  }
  return out;
}

function normalizeIsoTimestamp(raw: unknown, fallbackIso: string): string | null {
  if (raw === undefined) return fallbackIso;
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 64) return null;
  if (hasUnsafeJournalText(raw)) return null;
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}

function validateImportedItem(
  raw: unknown,
  idx: number,
): { ok: true; entry: LiuyaoJournalEntry } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: `Bản ghi #${idx + 1} không phải đối tượng JSON hợp lệ.` };
  }
  if (hasForbiddenProtoKeys(raw)) {
    return { ok: false, error: `Bản ghi #${idx + 1} chứa khóa đối tượng không được phép.` };
  }

  const nowIso = new Date().toISOString();

  // Validate id (reject prototype-chain property names so Record/Map lookups are always safe)
  let id: string;
  if (raw.id !== undefined) {
    const idCheck = validateSafeString(raw.id, 'id', 80);
    if (!idCheck.ok) return idCheck;
    if (FORBIDDEN_IDS.has(idCheck.value)) {
      return {
        ok: false,
        error: `Từ chối nhập JSON: bản ghi #${idx + 1} có mã định danh (id) không được phép.`,
      };
    }
    id = idCheck.value || `ly-import-${idx + 1}`;
  } else {
    id = `ly-import-${Date.now()}-${idx + 1}`;
  }

  // Validate question
  const qRaw = raw.question ?? '';
  const qCheck = validateSafeString(qRaw, 'question', MAX_QUESTION_LEN);
  if (!qCheck.ok) return qCheck;
  const question = qCheck.value || 'Quẻ gieo đã lưu';

  // Validate BOTH outcomeNote and note alias if present so XSS cannot hide in either field
  let outcomeNote = '';
  if (raw.outcomeNote !== undefined && raw.outcomeNote !== null) {
    const nCheck = validateSafeString(raw.outcomeNote, 'outcomeNote', MAX_NOTE_LEN);
    if (!nCheck.ok) return nCheck;
    outcomeNote = nCheck.value;
  }
  if (raw.note !== undefined && raw.note !== null) {
    const aliasCheck = validateSafeString(raw.note, 'note', MAX_NOTE_LEN);
    if (!aliasCheck.ok) return aliasCheck;
    if (!outcomeNote) outcomeNote = aliasCheck.value;
  }

  // Validate 6 lines (strict integers in {6, 7, 8, 9})
  const lines = validateLinesTuple(raw.lines);
  if (!lines) {
    return {
      ok: false,
      error: `Bản ghi #${idx + 1} thiếu mảng 6 hào hợp lệ (giá trị trong {6, 7, 8, 9}).`,
    };
  }

  // Validate timestamps (optional createdAtMs validated before createdAt fallback)
  let createdAtMs: number | undefined;
  if (raw.createdAtMs !== undefined && raw.createdAtMs !== null) {
    if (
      typeof raw.createdAtMs !== 'number' ||
      !Number.isFinite(raw.createdAtMs) ||
      !Number.isInteger(raw.createdAtMs) ||
      raw.createdAtMs <= 0 ||
      raw.createdAtMs > MAX_CREATED_AT_MS
    ) {
      return { ok: false, error: `Bản ghi #${idx + 1} có thời gian createdAtMs không hợp lệ.` };
    }
    createdAtMs = raw.createdAtMs;
  }
  const fallbackCreatedIso = createdAtMs !== undefined ? new Date(createdAtMs).toISOString() : nowIso;
  const createdAt = normalizeIsoTimestamp(raw.createdAt, fallbackCreatedIso);
  if (!createdAt) {
    return { ok: false, error: `Bản ghi #${idx + 1} có thời gian createdAt không hợp lệ.` };
  }
  if (createdAtMs === undefined) {
    const parsedCreatedAt = Date.parse(createdAt);
    if (Number.isFinite(parsedCreatedAt) && parsedCreatedAt > 0) {
      createdAtMs = parsedCreatedAt;
    }
  }
  const updatedAt = normalizeIsoTimestamp(raw.updatedAt, createdAt);
  if (!updatedAt) {
    return { ok: false, error: `Bản ghi #${idx + 1} có thời gian updatedAt không hợp lệ.` };
  }

  let focusRelative: string | undefined;
  if (raw.focusRelative !== undefined && raw.focusRelative !== null) {
    const focusCheck = validateSafeString(raw.focusRelative, 'focusRelative', MAX_FOCUS_RELATIVE_LEN);
    if (!focusCheck.ok) return focusCheck;
    if (focusCheck.value) {
      focusRelative = focusCheck.value;
    }
  }

  // Validate optional metadata fields
  const primaryNameCheck =
    raw.primaryNameVi !== undefined
      ? validateSafeString(raw.primaryNameVi, 'primaryNameVi', 80)
      : { ok: true as const, value: 'Quẻ Chu Dịch' };
  if (!primaryNameCheck.ok) return primaryNameCheck;

  let transformedNameVi: string | null = null;
  if (raw.transformedNameVi !== undefined && raw.transformedNameVi !== null) {
    const tCheck = validateSafeString(raw.transformedNameVi, 'transformedNameVi', 80);
    if (!tCheck.ok) return tCheck;
    transformedNameVi = tCheck.value || null;
  }

  const houseCheck =
    raw.primaryHouseVi !== undefined
      ? validateSafeString(raw.primaryHouseVi, 'primaryHouseVi', 80)
      : { ok: true as const, value: 'Lục Hào' };
  if (!houseCheck.ok) return houseCheck;

  const timeLabelCheck =
    raw.inquiryTimeLabelVi !== undefined
      ? validateSafeString(raw.inquiryTimeLabelVi, 'inquiryTimeLabelVi', 140)
      : { ok: true as const, value: createdAt.slice(0, 16).replace('T', ' ') };
  if (!timeLabelCheck.ok) return timeLabelCheck;

  let castMethod: 'mai-hoa' | 'manual-lines' = 'manual-lines';
  if (raw.castMethod !== undefined) {
    if (raw.castMethod !== 'mai-hoa' && raw.castMethod !== 'manual-lines') {
      return {
        ok: false,
        error: `Bản ghi #${idx + 1} có phương pháp gieo quẻ (castMethod) không hợp lệ.`,
      };
    }
    castMethod = raw.castMethod;
  }

  let outcomeStatus: LiuyaoOutcomeStatus = 'PENDING';
  if (raw.outcomeStatus !== undefined) {
    if (
      typeof raw.outcomeStatus !== 'string' ||
      !VALID_STATUSES.has(raw.outcomeStatus as LiuyaoOutcomeStatus)
    ) {
      return { ok: false, error: `Bản ghi #${idx + 1} có outcomeStatus không hợp lệ.` };
    }
    outcomeStatus = raw.outcomeStatus as LiuyaoOutcomeStatus;
  }

  const movingLines = deriveMovingLines(lines);

  // Build brand-new plain object picking strictly allowlisted primitive fields
  const entry: LiuyaoJournalEntry = {
    id,
    createdAt,
    ...(createdAtMs !== undefined ? { createdAtMs } : {}),
    updatedAt,
    question,
    castMethod,
    lines,
    primaryNameVi: primaryNameCheck.value || 'Quẻ Chu Dịch',
    transformedNameVi,
    primaryHouseVi: houseCheck.value || 'Lục Hào',
    inquiryTimeLabelVi: timeLabelCheck.value || createdAt.slice(0, 16).replace('T', ' '),
    ...(focusRelative ? { focusRelative } : {}),
    movingLines,
    outcomeStatus,
    outcomeNote,
  };

  return { ok: true, entry };
}

export function parseAndValidateJournalImport(
  rawText: string,
  byteLength?: number,
): JournalImportResult {
  const actualBytes = utf8ByteLength(rawText);
  const effectiveBytes = Math.max(
    typeof byteLength === 'number' && Number.isFinite(byteLength) ? byteLength : 0,
    actualBytes,
  );
  if (effectiveBytes > MAX_JOURNAL_BYTES) {
    return {
      ok: false,
      error: `Tệp JSON quá lớn (${Math.ceil(effectiveBytes / 1024)} KB). Giới hạn tối đa là 512 KB.`,
    };
  }
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Tệp JSON trống hoặc không có dữ liệu.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Định dạng JSON không hợp lệ, không thể phân tích tệp.' };
  }

  if (hasForbiddenProtoKeys(parsed)) {
    return {
      ok: false,
      error: 'Từ chối nhập JSON: phát hiện khóa đối tượng không an toàn (__proto__/constructor/prototype).',
    };
  }

  let rawEntries: unknown[];
  if (Array.isArray(parsed)) {
    rawEntries = parsed;
  } else if (isPlainObject(parsed) && Array.isArray(parsed.entries)) {
    if (
      parsed.schemaVersion !== undefined &&
      parsed.schemaVersion !== '1.0.0'
    ) {
      return {
        ok: false,
        error: `Phiên bản schemaVersion "${String(parsed.schemaVersion)}" không được hỗ trợ.`,
      };
    }
    rawEntries = parsed.entries;
  } else {
    return {
      ok: false,
      error: 'Cấu trúc JSON không hợp lệ: cần mảng bản ghi hoặc gói { "entries": [...] }.',
    };
  }

  if (rawEntries.length === 0) {
    return { ok: false, error: 'Tệp JSON không chứa bản ghi quẻ nào để nhập.' };
  }
  if (rawEntries.length > MAX_JOURNAL_ENTRIES) {
    return {
      ok: false,
      error: `Tệp JSON chứa ${rawEntries.length} bản ghi, vượt quá giới hạn tối đa ${MAX_JOURNAL_ENTRIES} bản ghi.`,
    };
  }

  const seenIds = new Set<string>();
  const validated: LiuyaoJournalEntry[] = [];
  for (let i = 0; i < rawEntries.length; i++) {
    const check = validateImportedItem(rawEntries[i], i);
    if (!check.ok) return check;
    if (!seenIds.has(check.entry.id)) {
      seenIds.add(check.entry.id);
      validated.push(check.entry);
    }
  }

  return { ok: true, entries: validated };
}

export function sanitizeLocalTextInput(raw: string, maxLen: number): string {
  return raw.replace(CONTROL_CHAR_GLOBAL_RE, '').trim().slice(0, maxLen);
}

export function createJournalEntryFromCast(
  liuyao: WebLiuyaoViewModel,
  castMode: 'mai-hoa' | 'coin-cast',
  questionRaw: string,
  options?: { createdAtMs?: number; focusRelative?: string },
): LiuyaoJournalEntry {
  const rawOptMs = options?.createdAtMs;
  const truncatedOptMs =
    typeof rawOptMs === 'number' && Number.isFinite(rawOptMs) ? Math.trunc(rawOptMs) : NaN;
  const castMs =
    Number.isInteger(truncatedOptMs) && truncatedOptMs > 0 && truncatedOptMs <= MAX_CREATED_AT_MS
      ? truncatedOptMs
      : Date.now();
  const createdAt = new Date(castMs).toISOString();
  const rawLines = liuyao.linesBottomToTop.map((ln) => ln.rawVal);
  const lines: LiuyaoLinesTuple =
    rawLines.length === 6
      ? [
          rawLines[0]!,
          rawLines[1]!,
          rawLines[2]!,
          rawLines[3]!,
          rawLines[4]!,
          rawLines[5]!,
        ]
      : [7, 7, 7, 7, 7, 7];

  const cleanQ = sanitizeLocalTextInput(questionRaw, MAX_QUESTION_LEN);
  const optFocus =
    typeof options?.focusRelative === 'string'
      ? sanitizeLocalTextInput(options.focusRelative, MAX_FOCUS_RELATIVE_LEN)
      : '';
  const fallbackFocus =
    typeof liuyao.dungThan?.relativeVi === 'string'
      ? sanitizeLocalTextInput(liuyao.dungThan.relativeVi, MAX_FOCUS_RELATIVE_LEN)
      : '';
  const candidateFocus = optFocus || fallbackFocus;
  const focusRelative =
    candidateFocus && !hasUnsafeJournalText(candidateFocus) ? candidateFocus : '';
  const randSuffix = Math.random().toString(16).slice(2, 8);

  return {
    id: `ly-${Date.now()}-${randSuffix}`,
    createdAt,
    createdAtMs: castMs,
    updatedAt: createdAt,
    question: cleanQ || `Gieo quẻ ${liuyao.primaryNameVi}`,
    castMethod: castMode === 'coin-cast' ? 'manual-lines' : liuyao.castMethod,
    lines,
    primaryNameVi: liuyao.primaryNameVi.slice(0, 80),
    transformedNameVi: liuyao.transformedNameVi ? liuyao.transformedNameVi.slice(0, 80) : null,
    primaryHouseVi: liuyao.primaryHouseVi.slice(0, 80),
    inquiryTimeLabelVi: liuyao.inquiryTimeLabelVi.slice(0, 140),
    ...(focusRelative ? { focusRelative } : {}),
    movingLines: deriveMovingLines(lines),
    outcomeStatus: 'PENDING',
    outcomeNote: '',
  };
}

export function mergeJournalEntries(
  existing: readonly LiuyaoJournalEntry[],
  incoming: readonly LiuyaoJournalEntry[],
): LiuyaoJournalEntry[] {
  const byId = new Map<string, LiuyaoJournalEntry>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values())
    .sort((a, b) => {
      const bMs = resolveJournalEntryCreatedAtMs(b);
      const aMs = resolveJournalEntryCreatedAtMs(a);
      if (aMs === null && bMs === null) return 0;
      if (aMs === null) return 1;
      if (bMs === null) return -1;
      return bMs - aMs;
    })
    .slice(0, MAX_JOURNAL_ENTRIES);
}

export function buildJournalExportEnvelope(
  entries: readonly LiuyaoJournalEntry[],
): LiuyaoJournalExportV1 {
  return {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    entries: [...entries],
  };
}

export function estimateJournalBytes(entries: readonly LiuyaoJournalEntry[]): number {
  const bounded = entries.slice(0, MAX_JOURNAL_ENTRIES);
  return utf8ByteLength(JSON.stringify(buildJournalExportEnvelope(bounded)));
}

export function serializeJournalExport(entries: readonly LiuyaoJournalEntry[]): string {
  const envelope = buildJournalExportEnvelope(entries.slice(0, MAX_JOURNAL_ENTRIES));
  const pretty = JSON.stringify(envelope, null, 2);
  if (utf8ByteLength(pretty) <= MAX_JOURNAL_BYTES) {
    return pretty;
  }
  return JSON.stringify(envelope);
}

export function loadLiuyaoJournal(): LiuyaoJournalEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LIUYAO_JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    if (utf8ByteLength(raw) > MAX_JOURNAL_BYTES) return [];
    const parsed: unknown = JSON.parse(raw);
    if (hasForbiddenProtoKeys(parsed)) return [];
    const arr = Array.isArray(parsed)
      ? parsed
      : isPlainObject(parsed) && Array.isArray(parsed.entries)
        ? parsed.entries
        : null;
    if (!arr) return [];
    const out: LiuyaoJournalEntry[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(arr.length, MAX_JOURNAL_ENTRIES); i++) {
      const res = validateImportedItem(arr[i], i);
      if (res.ok && !seen.has(res.entry.id)) {
        seen.add(res.entry.id);
        out.push(res.entry);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveLiuyaoJournal(entries: readonly LiuyaoJournalEntry[]): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const bounded = entries.slice(0, MAX_JOURNAL_ENTRIES);
    const serialized = JSON.stringify(buildJournalExportEnvelope(bounded));
    if (utf8ByteLength(serialized) > MAX_JOURNAL_BYTES) {
      return false;
    }
    window.localStorage.setItem(LIUYAO_JOURNAL_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}
