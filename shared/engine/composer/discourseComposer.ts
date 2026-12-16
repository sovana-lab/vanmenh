/**
 * Tier 3 Shared Engine Composer — Deterministic Discourse Composer (Style A).
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`) and Tier 1
 * (`shared/engine/helpers/`). Zero external/Node/DOM deps, zero PII.
 *
 * Produces cohesive, single-drawer Style A chapters targeting ~150–250 words
 * per chapter (~1,000–1,500 words across 6 chapters) with:
 * - Direct resident stars ordered before borrowed/aspect/cross-palace stars
 * - Natural favorable vs friction contrast bridging
 * - Repeated per-rule legal boilerplate stripped (1 footer at document bottom)
 * - Independent Bát Tự block attached even when Tử Vi has 0 matched rules
 * - Exactly 1 ChapterProvenanceDrawerV2 per chapter
 * - Zero-PII deterministic SHA-256 packetHash (pure TS FIPS 180-4)
 */
import type {
  EvidenceMatchedRule,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../contracts/groundedReadingTypes.js';
import type {
  ChapterBaziBlockV2,
  ChapterDocumentV2,
  ChapterProvenanceDrawerV2,
  ProvenanceRuleItemV2,
  ReadingChapterId,
  ReadingSiloId,
} from '../../contracts/readingDocument.js';
import {
  formatStarLabel,
  stripTrailingPeriod,
  type TopicPalaceInput,
} from '../helpers/palaceHelpers.js';

// ---------------------------------------------------------------------------
// Pure-TS Canonical JSON & FIPS 180-4 SHA-256 (zero external/Node deps)
// ---------------------------------------------------------------------------

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function encodeUtf8Bytes(input: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let cp = input.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (cp < 0x80) {
      bytes.push(cp);
    } else if (cp < 0x800) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256HexUtf8(input: string): string {
  const msg = encodeUtf8Bytes(input);
  const bitLenHi = Math.floor((msg.length * 8) / 0x100000000);
  const bitLenLo = (msg.length * 8) >>> 0;
  const paddedLen = (((msg.length + 9 + 63) >> 6) << 6);
  const padded = new Uint8Array(paddedLen);
  padded.set(msg);
  padded[msg.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export function canonicalJson(value: unknown): string {
  if (
    value === undefined ||
    typeof value === 'function' ||
    typeof value === 'symbol' ||
    typeof value === 'bigint'
  ) {
    throw new TypeError(`canonicalJson: unsupported top-level value of type ${typeof value}`);
  }
  if (value === null || typeof value !== 'object') {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new TypeError(`canonicalJson: value cannot be serialized to JSON`);
    }
    return serialized;
  }
  if (Array.isArray(value)) {
    const items: string[] = [];
    for (let i = 0; i < value.length; i += 1) {
      const item = value[i];
      if (
        !(i in value) ||
        item === undefined ||
        typeof item === 'function' ||
        typeof item === 'symbol'
      ) {
        items.push('null');
      } else {
        items.push(canonicalJson(item));
      }
    }
    return `[${items.join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const pairs: string[] = [];
  for (const k of keys) {
    const v = obj[k];
    if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
    pairs.push(`${JSON.stringify(k)}:${canonicalJson(v)}`);
  }
  return `{${pairs.join(',')}}`;
}

export function computePacketHash(packet: ReadingEvidencePacket): string {
  return sha256HexUtf8(canonicalJson(packet));
}

// ---------------------------------------------------------------------------
// Text Normalization, Word Counting & Boilerplate Disclaimer Stripping
// ---------------------------------------------------------------------------

export function countWordsVi(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const BOILERPLATE_SENTENCE_PATTERNS: readonly RegExp[] = [
  /^Đây là (?:một )?(?:cách đọc|góc nhìn|điểm|hướng|diễn ý|nét|cảnh báo|phạm vi|lưu ý)[^.]*\.?$/i,
  /^Đây không phải[^.]*\.?$/i,
  /^Một (?:yếu tố|sao|phụ tinh)[^.]*(?:không quyết định|không ấn định|không bảo đảm|không thay thế)[^.]*\.?$/i,
  /^Không (?:dùng|suy diễn|diễn giải)[^.]*\.?$/i,
  /^Nó không bảo đảm[^.]*\.?$/i,
  /^Đó không phải[^.]*\.?$/i,
  /^Điều (?:này|đó) không[^.]*\.?$/i,
  /^Vẫn (?:xem đây|giữ ranh giới)[^.]*\.?$/i,
];

const INLINE_DISCLAIMER_SUFFIX_RE =
  /;\s*(?:không\s+(?:bảo\s+đảm|dự\s+báo|ấn\s+định|suy\s+diễn)[^.;]*|vẫn\s+(?:xem|giữ)[^.;]*)\.?$/i;

/**
 * Strips repeated per-rule legal/methodological boilerplate sentences so the
 * chapter reads as cohesive prose while 1 global methodologyFooterVi sits at
 * the bottom of the document.
 */
const INTERNAL_LINE_MARKER_RE =
  /\s*[—–-]\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\(\s*(?:[^()]*\b)?L\d{2,6}(?:\s*[–,/-]\s*L?\d{2,6})*\s*\)|\s*,\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\b(?:theo\s+)?L\d{2,6}(?:\s*[–/-]\s*L?\d{2,6})*/gi;

/**
 * Strips internal corpus line-number annotations (e.g. `(L14877–14927)`, `— L14552–14554`, `L44/L78`)
 * from user-facing Vietnamese prose while preserving readable classical book/section labels.
 */
export function stripInternalCorpusMarkers(raw: string): string {
  return raw
    .replace(/\s*[—–-]\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*/gi, '')
    .replace(INTERNAL_LINE_MARKER_RE, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function stripRepeatedDisclaimers(raw: string): string {
  const trimmed = stripInternalCorpusMarkers(raw);
  if (!trimmed) return '';
  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const kept: string[] = [];
  for (const sent of sentences) {
    if (BOILERPLATE_SENTENCE_PATTERNS.some((re) => re.test(sent))) {
      continue;
    }
    const cleaned = sent.replace(INLINE_DISCLAIMER_SUFFIX_RE, '.').trim();
    if (cleaned.length > 8) kept.push(cleaned);
  }
  const joined = (kept.length > 0 ? kept : sentences).join(' ').replace(/\s+/g, ' ').trim();
  return /[.!?]$/.test(joined) ? joined : `${joined}.`;
}

function ensureSentence(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function lowerFirstVi(text: string): string {
  const t = text.trim();
  if (!t) return t;
  // Keep proper star / palace / book names capitalized
  if (
    /^(?:Tử Vi|Thiên |Thái |Vũ Khúc|Liêm Trinh|Tham Lang|Cự Môn|Thất Sát|Phá Quân|Hóa |Lộc Tồn|Văn |Tả |Hữu |Kình |Đà |Hỏa |Linh |Địa |Tuần|Triệt|Bạch Hổ|Tấu Thư|Đẩu Quân|Ân Quang|Phục Binh|Bát Tự|Tử Bình|Cùng Thông|Cung |Mệnh|Thân|Phúc Đức|Quan Lộc|Tài Bạch|Điền Trạch|Phu Thê|Tật Ách|Đại hạn|Tiểu hạn|Lưu niên|Năm |Với )/.test(
      t,
    )
  ) {
    return t;
  }
  return t.charAt(0).toLowerCase() + t.slice(1);
}

// ---------------------------------------------------------------------------
// Rule Classification & Prioritization (Direct Resident BEFORE Borrowed/Aspect)
// ---------------------------------------------------------------------------

const BORROWED_OR_ASPECT_RE =
  /sao mượn|xung\/hợp chiếu|hội chiếu|tam phương|tam hợp chiếu|đối cung|chiếu sang/i;

const DIRECT_RESIDENT_RE = /cư trực tiếp|tọa thủ/i;

const STRUCTURAL_RULE_RE =
  /phạm vi|đại hạn|tiểu hạn|lưu niên|mùa sinh|nạp âm|nhập cung|hạn năm/i;

export function isRuleBorrowedOrAspect(
  rule: EvidenceMatchedRule,
  primaryPalaces: readonly string[],
): boolean {
  const combined = `${rule.placementVi} ${rule.conditionVi}`;
  if (BORROWED_OR_ASPECT_RE.test(combined)) {
    return true;
  }
  if (DIRECT_RESIDENT_RE.test(rule.placementVi)) {
    if (primaryPalaces.length > 0 && !primaryPalaces.some((p) => rule.palace.includes(p))) {
      return true;
    }
    return false;
  }
  if (primaryPalaces.length > 0 && !primaryPalaces.some((p) => rule.palace.includes(p))) {
    return true;
  }
  return false;
}

function rulePriorityScore(
  rule: EvidenceMatchedRule,
  primaryPalaces: readonly string[],
): number {
  let score = 0;
  const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaces);
  if (!borrowed) score += 100;
  if (primaryPalaces.length > 0 && primaryPalaces[0] && rule.palace === primaryPalaces[0]) {
    score += 30;
  } else if (primaryPalaces.some((p) => rule.palace === p)) {
    score += 20;
  }
  if (rule.direction === 'steady' || rule.direction === 'friction') score += 15;
  if (rule.practicalCueVi && rule.practicalCueVi.trim().length > 20) score += 8;
  // Prefer core palace star sections before structural background/phân cục
  if (/^II\.(?:4\.2|6\.1|7\.|8\.|12\.|14\.)|^III\./.test(rule.section)) score += 10;
  return score;
}

function sortRulesByPriority(
  rules: readonly EvidenceMatchedRule[],
  primaryPalaces: readonly string[],
): EvidenceMatchedRule[] {
  return [...rules].sort((a, b) => {
    const diff = rulePriorityScore(b, primaryPalaces) - rulePriorityScore(a, primaryPalaces);
    if (diff !== 0) return diff;
    return a.ruleId.localeCompare(b.ruleId);
  });
}

function describePalaceFactualHeader(palace: TopicPalaceInput): string {
  const marks = [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` (có ${marks.join(' và ')} án ngữ)` : '';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const majors = palace.majorStars.map(formatStarLabel).join(', ');
    return `cung ${palace.palaceName} tại chi ${palace.branchVi} có ${majors} cư trực tiếp${markSuffix}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
    return `cung ${palace.palaceName} tại chi ${palace.branchVi} thuộc thế Vô Chính Diệu${markSuffix}, tham khảo sao mượn từ đối cung gồm ${borrowed} (chỉ xét chiếu, không tính như sao cư trực tiếp)`;
  }
  return `cung ${palace.palaceName} tại chi ${palace.branchVi} thuộc thế Vô Chính Diệu${markSuffix}`;
}

function isStructuralEvidenceRule(rule: EvidenceMatchedRule): boolean {
  if (/^III\.[12](?:\.|$)/.test(rule.section) || /^II\.(?:16|22)(?:\.|$)/.test(rule.section)) {
    return true;
  }
  return (
    STRUCTURAL_RULE_RE.test(rule.term) ||
    (!DIRECT_RESIDENT_RE.test(rule.placementVi) && STRUCTURAL_RULE_RE.test(rule.placementVi))
  );
}

function formatRuleClause(
  rule: EvidenceMatchedRule,
  isBorrowed: boolean,
): string {
  const meaning = stripRepeatedDisclaimers(rule.meaningVi)
    .replace(/^Nguồn\s+(?:ghi nhận|mô tả|nêu|lưu ý|xếp|xét|gợi|nhấn|đề cập|liên hệ|bàn đến|nhận xét)\s+/i, '')
    .replace(/^Theo cách đọc này,\s*/i, '')
    .replace(/^Cách đọc này\s+/i, '');
  const scopeTag = isStructuralEvidenceRule(rule)
    ? `${rule.term} (${rule.palace})`
    : isBorrowed
      ? `${rule.term} (diện chiếu/liên cung ở ${rule.palace})`
      : `${rule.term} cư trực tiếp tại ${rule.palace}`;
  return ensureSentence(`${scopeTag} cho thấy ${lowerFirstVi(meaning)}`);
}

function trimClauseToWordBudget(text: string, maxWords: number): string {
  const clean = ensureSentence(stripInternalCorpusMarkers(text));
  if (countWordsVi(clean) <= maxWords) return clean;
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const s of sentences) {
      const w = countWordsVi(s);
      if (kept.length > 0 && words + w > maxWords) break;
      kept.push(s);
      words += w;
    }
    const joined = kept.join(' ');
    if (countWordsVi(joined) <= maxWords) return joined;
  }
  const firstSentence = sentences[0] ?? clean;
  const clauses = firstSentence.split(/(?:;\s*|\s+—\s+)/).filter(Boolean);
  if (clauses.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const c of clauses) {
      const w = countWordsVi(c);
      if (kept.length > 0 && words + w > maxWords) break;
      kept.push(c);
      words += w;
    }
    const joinedClauses = ensureSentence(kept.join('; '));
    if (countWordsVi(joinedClauses) <= maxWords) return joinedClauses;
  }
  const commaParts = firstSentence.split(/,\s+/).filter(Boolean);
  if (commaParts.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const part of commaParts) {
      const w = countWordsVi(part);
      if (kept.length > 0 && words + w > maxWords && words >= 16) break;
      kept.push(part);
      words += w;
    }
    if (kept.length < commaParts.length) {
      return ensureSentence(kept.join(', '));
    }
  }
  return ensureSentence(firstSentence);
}

function buildBaziBlockFromPacket(packet: ReadingEvidencePacket): ChapterBaziBlockV2 | undefined {
  const cc = packet.crossCheck;
  if (!cc) return undefined;
  return {
    verdict: cc.verdict,
    verdictLabelVi: cc.verdictLabelVi,
    tuviDirection: cc.tuviDirection,
    baziDirection: cc.baziDirection,
    summaryVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.baziSummaryVi), 48),
    ...(cc.comparisonSummaryVi
      ? { comparisonSummaryVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.comparisonSummaryVi), 40) }
      : {}),
    practicalShiftVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.practicalShiftVi), 40),
    baziSourceId: cc.baziSourceId,
    baziSourceVi: stripInternalCorpusMarkers(cc.baziSourceVi),
    flipConditionVi: stripInternalCorpusMarkers(cc.flipConditionVi),
    ...(cc.dieuHauNoteVi
      ? { dieuHauNoteVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.dieuHauNoteVi), 32) }
      : {}),
    ...(cc.dieuHauSourceVi ? { dieuHauSourceVi: stripInternalCorpusMarkers(cc.dieuHauSourceVi) } : {}),
  };
}

function trimSentenceListToWordBudget(
  sentences: readonly string[],
  maxWords: number,
): string {
  const kept: string[] = [];
  let words = 0;
  for (const s of sentences) {
    const clean = ensureSentence(s);
    if (!clean) continue;
    const w = countWordsVi(clean);
    if (kept.length > 0 && words + w > maxWords) break;
    kept.push(clean);
    words += w;
  }
  return kept.join(' ');
}

function buildFallbackPracticalByChapter(
  id: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  hasTuViRules: boolean,
  hasBaziBlock: boolean,
  silo: ReadingSiloId,
  targetYear?: number,
): string {
  const anchor = palaces[0] ? `cung ${palaces[0].palaceName} (${palaces[0].branchVi})` : 'mục này';
  if (silo !== 'nam-phai') {
    const siloName = silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
    return hasBaziBlock
      ? `Khi đối chiếu theo ${siloName}, ưu tiên đọc trực tiếp cấu trúc sao tại ${anchor} trên Toàn bàn 12 cung song song với tín hiệu Bát Tự độc lập, giữ nhịp rà soát theo thực tế thay vì gộp quy tắc khác hệ phái.`
      : `Khi đối chiếu theo ${siloName}, ưu tiên đọc trực tiếp cấu trúc sao tại ${anchor} và tam phương tứ chính trên Toàn bàn 12 cung, giữ nhịp rà soát theo thực tế thay vì gộp quy tắc khác hệ phái.`;
  }
  if (!hasTuViRules) {
    return hasBaziBlock
      ? `Vì ${anchor} hiện không kích hoạt quy tắc nguồn trực tiếp của Tân Biên, giữ kết quả Bát Tự độc lập làm mốc quan sát thực tế và kiểm chứng thêm toàn bộ tam phương tứ chính trên Toàn bàn 12 cung trước khi rút nhận định.`
      : `Vì ${anchor} hiện không kích hoạt quy tắc nguồn trực tiếp của Tân Biên, ưu tiên đối chiếu trực tiếp cấu trúc sao và tam phương tứ chính trên Toàn bàn 12 cung theo bối cảnh thực tế trước khi rút nhận định.`;
  }
  switch (id) {
    case 'ban-than':
      return `Đối chiếu đồng thời nền khí chất tại ${anchor} với trải nghiệm ra quyết định thực tế để phát huy đúng sở trường và chủ động điều tiết điểm dễ quá tải.`;
    case 'nghe':
      return `Ưu tiên rà soát môi trường làm việc, phân định rõ vai trò và đặt mốc kiểm chứng tiến độ theo từng chặng để tận dụng thế mạnh tại ${anchor} mà vẫn giữ biên độ an toàn.`;
    case 'tai-dien':
      return `Tách bạch dòng tiền vận hành với quỹ dự phòng và kế hoạch tích lũy dài hạn, đặc biệt khi cân nhắc các cam kết tài chính hoặc nhà đất lớn.`;
    case 'tinh-cam':
      return `Chủ động trao đổi thẳng thắn về kỳ vọng chung và cách xử lý khác biệt trong sinh hoạt hằng ngày thay vì để các mâu thuẫn nhỏ tích tụ kéo dài.`;
    case 'theo-nam':
      return `Trong năm ${targetYear ?? 'đang xét'}, phân bổ nguồn lực theo đúng trọng tâm cung nhập hạn, ưu tiên củng cố việc cốt lõi trước khi mở rộng bước ngoặt khó đảo ngược.`;
    default:
      return `Dùng các tín hiệu tại ${anchor} làm điểm đối chiếu thực tế theo từng giai đoạn, giữ sự linh hoạt khi bối cảnh thay đổi.`;
  }
}

export interface ComposeChapterParams {
  readonly id: ReadingChapterId;
  readonly titleVi: string;
  readonly packet: ReadingEvidencePacket;
  readonly supportingExcerpts: readonly SourceExcerpt[];
  readonly palaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
}

export function composeChapterFromPacket(params: ComposeChapterParams): ChapterDocumentV2 {
  const { id, titleVi, packet, supportingExcerpts, palaces, primaryPalaceNames, silo, targetYear } = params;

  const tuviRules = sortRulesByPriority(
    packet.matchedRules.filter((r) => r.system === 'tuvi-nam-phai'),
    primaryPalaceNames,
  );
  const baziBlock = buildBaziBlockFromPacket(packet);

  // Build single provenance drawer containing ALL matched Tử Vi rules + Bát Tự basis + excerpts
  const provenanceRules: ProvenanceRuleItemV2[] = tuviRules.map((r) => {
    const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
    return {
      ruleId: r.ruleId,
      section: r.section,
      sourceId: r.sourceId,
      sourceLabelVi: stripInternalCorpusMarkers(r.sourceLabelVi),
      palace: r.palace,
      term: r.term,
      placementVi: stripInternalCorpusMarkers(r.placementVi),
      meaningVi: stripRepeatedDisclaimers(r.meaningVi),
      ...(r.practicalCueVi ? { practicalCueVi: stripRepeatedDisclaimers(r.practicalCueVi) } : {}),
      flipConditionVi: trimClauseToWordBudget(r.flipConditionVi, 45),
      direction: r.direction,
      ...(borrowed ? { isBorrowed: true } : {}),
    };
  });

  const cleanExcerpts: SourceExcerpt[] = supportingExcerpts.slice(0, 2).map((ex) => ({
    ...ex,
    sourceLabelVi: stripInternalCorpusMarkers(ex.sourceLabelVi),
    locatorVi: stripInternalCorpusMarkers(ex.locatorVi),
    excerptVi: stripInternalCorpusMarkers(ex.excerptVi),
  }));

  const provenance: ChapterProvenanceDrawerV2 = {
    ruleCount: provenanceRules.length,
    rules: provenanceRules,
    ...(baziBlock
      ? {
          baziBasis: {
            sourceId: baziBlock.baziSourceId,
            sourceVi: baziBlock.baziSourceVi,
            summaryVi: baziBlock.summaryVi,
            flipConditionVi: baziBlock.flipConditionVi,
            ...(baziBlock.dieuHauSourceVi ? { dieuHauSourceVi: baziBlock.dieuHauSourceVi } : {}),
          },
        }
      : {}),
    supportingExcerpts: cleanExcerpts,
  };

  // Cluster matched Tử Vi rules into favorable vs friction vs neutral
  const favorable = tuviRules.filter((r) => r.direction === 'steady');
  const friction = tuviRules.filter((r) => r.direction === 'friction');
  const neutral = tuviRules.filter((r) => r.direction === 'undetermined');

  const palaceIntros = palaces
    .slice(0, 2)
    .map(describePalaceFactualHeader);
  const factualLead = palaceIntros.length > 0
    ? `Xét trên lá số, ${palaceIntros.join('; kết hợp với ')}.`
    : '';

  let leadParagraphVi = '';
  const hasStructuralFallback = palaces.length > 0 || silo !== 'nam-phai';

  if (tuviRules.length > 0) {
    const sentences: string[] = [];
    if (factualLead) sentences.push(factualLead);

    if (favorable.length > 0 && friction.length > 0) {
      // Reserve 85-word budget room for concise primary palace header + 1 favorable + 1 friction contrast BEFORE adding secondary clauses
      const mixedSentences: string[] = [];
      const conciseLead = palaces[0]
        ? `Xét trên lá số, ${describePalaceFactualHeader(palaces[0])}.`
        : '';
      if (conciseLead) mixedSentences.push(trimClauseToWordBudget(conciseLead, 26));
      const favLead = favorable[0]!;
      const favBorrowed = isRuleBorrowedOrAspect(favLead, primaryPalaceNames);
      const favSentence = trimClauseToWordBudget(
        `Về mặt thuận lợi, ${lowerFirstVi(formatRuleClause(favLead, favBorrowed))}`,
        26,
      );
      const fricLead = friction[0]!;
      const fricBorrowed = isRuleBorrowedOrAspect(fricLead, primaryPalaceNames);
      const fricSentence = trimClauseToWordBudget(
        `Ở chiều ngược lại, cần tính trước lực cản khi ${lowerFirstVi(formatRuleClause(fricLead, fricBorrowed))}`,
        26,
      );
      mixedSentences.push(favSentence, fricSentence);
      const secondary: string[] = [];
      if (favorable[1]) {
        const fav2Borrowed = isRuleBorrowedOrAspect(favorable[1], primaryPalaceNames);
        secondary.push(`Bổ trợ thêm cho trục này, ${lowerFirstVi(formatRuleClause(favorable[1], fav2Borrowed))}`);
      }
      if (friction[1]) {
        const fric2Borrowed = isRuleBorrowedOrAspect(friction[1], primaryPalaceNames);
        secondary.push(`Đồng thời cũng cần lưu ý thêm rằng ${lowerFirstVi(formatRuleClause(friction[1], fric2Borrowed))}`);
      }
      let usedWords = mixedSentences.reduce((sum, s) => sum + countWordsVi(s), 0);
      for (const extra of secondary) {
        const w = countWordsVi(extra);
        if (usedWords + w <= 85) {
          mixedSentences.push(extra);
          usedWords += w;
        }
      }
      // Keep lead paragraph crisp while guaranteeing both favorable and friction clauses stay present
      leadParagraphVi = mixedSentences.join(' ');
    } else if (favorable.length > 0) {
      const picked = [...favorable.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(idx === 0 ? `Trục nổi bật nghiêng về điểm tựa thuận khi ${lowerFirstVi(clause)}` : `Bên cạnh đó, ${lowerFirstVi(clause)}`);
      });
    } else if (friction.length > 0) {
      const picked = [...friction.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(idx === 0 ? `Trục cần đặc biệt lưu ý ở đây là yếu tố ma sát khi ${lowerFirstVi(clause)}` : `Đi kèm theo đó, ${lowerFirstVi(clause)}`);
      });
    } else {
      const picked = neutral.slice(0, 3);
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(idx === 0 ? clause : `Ngoài ra, ${lowerFirstVi(clause)}`);
      });
    }

    // Keep lead paragraph crisp so chapter stays within ~150-250 word window
    if (!leadParagraphVi) {
      leadParagraphVi = trimSentenceListToWordBudget(sentences, 85);
    }
  } else if (silo !== 'nam-phai') {
    const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
    const baseSentence = factualLead
      ? `${factualLead} Ở chế độ ${siloLabel}, hệ thống giữ đúng ranh giới học phái và không đem quy tắc Tử Vi Đẩu Số Tân Biên (Nam Phái) áp sang cung này.`
      : `Ở chế độ ${siloLabel}, hệ thống giữ đúng ranh giới học phái và không áp quy tắc Nam Phái Tân Biên vào chủ đề này.`;
    const baziBridge = baziBlock
      ? ' Phần đối chiếu Bát Tự theo Tử Bình Chân Thuyên bên dưới được tính độc lập từ Tứ Trụ để bạn có thêm góc nhìn tham khảo rõ nguồn.'
      : '';
    leadParagraphVi = `${baseSentence}${baziBridge}`.trim();
  } else {
    // Nam Phái with 0 matched rules (e.g., VCD without exception, Tuần/Triệt/Kình blocker, or uncovered star combo)
    const blockerSummary = packet.blockedOrAbstained
      .map((b) => b.reasonVi)
      .filter(Boolean)
      .slice(0, 1)
      .join(' ');
    const baseSentence = factualLead
      ? `${factualLead}`
      : `Ở phạm vi ${packet.palaceName}, lá số hiện không rơi vào nhóm quy tắc đơn tuyến có sẵn trong tập đối chiếu Nam Phái.`;
    const blockerClause = blockerSummary
      ? ` ${ensureSentence(blockerSummary)}`
      : ' Tổ hợp sao và điều kiện tại cung hiện không kích hoạt quy tắc trực tiếp trong Tử Vi Đẩu Số Tân Biên.';
    const baziBridge = baziBlock
      ? ' Thay vì bỏ trống hay suy diễn thêm sao, hệ thống hiển thị độc lập nhận định Bát Tự từ Tử Bình Chân Thuyên bên dưới để bạn đối chiếu theo một hệ nguồn minh bạch.'
      : '';
    leadParagraphVi = trimSentenceListToWordBudget(
      [baseSentence, blockerClause, baziBridge].filter(Boolean),
      95,
    );
  }

  // Synthesize 1 concise practicalImplicationVi with ZERO repeated disclaimers
  const ruleCues = tuviRules
    .map((r) => (r.practicalCueVi ? stripRepeatedDisclaimers(r.practicalCueVi) : ''))
    .filter((c) => c.length > 15 && !/\b(?:nên làm|nên tránh)\b/i.test(c));
  const uniqueCues: string[] = [];
  for (const cue of ruleCues) {
    if (!uniqueCues.includes(cue)) uniqueCues.push(cue);
    if (uniqueCues.length >= 2) break;
  }

  let practicalImplicationVi = '';
  if (uniqueCues.length > 0) {
    practicalImplicationVi = trimSentenceListToWordBudget(uniqueCues, 45);
  } else {
    practicalImplicationVi = buildFallbackPracticalByChapter(
      id,
      palaces,
      tuviRules.length > 0,
      Boolean(baziBlock),
      silo,
      targetYear,
    );
  }

  // Dual Abstention Guard: abstentionVi is ONLY set when there are NO matched rules, NO Bát Tự block, AND NO structural fallback
  const abstentionVi =
    tuviRules.length === 0 && !baziBlock && !hasStructuralFallback
      ? (packet.uncertainty.abstentionReasonVi ??
        `Chưa có đủ dữ kiện nguồn đã đối chiếu cho ${titleVi} ở lá số này.`)
      : undefined;

  const wordCount =
    countWordsVi(leadParagraphVi) +
    countWordsVi(practicalImplicationVi) +
    (baziBlock
      ? countWordsVi(baziBlock.summaryVi) +
        countWordsVi(baziBlock.practicalShiftVi) +
        (baziBlock.dieuHauNoteVi ? countWordsVi(baziBlock.dieuHauNoteVi) : 0)
      : 0) +
    (abstentionVi ? countWordsVi(abstentionVi) : 0);

  return {
    id,
    titleVi,
    topic: packet.topic,
    hasTuViRules: tuviRules.length > 0,
    hasBaziCrossCheck: Boolean(baziBlock),
    leadParagraphVi,
    practicalImplicationVi,
    ...(baziBlock ? { baziBlock } : {}),
    ...(abstentionVi ? { abstentionVi } : {}),
    provenance,
    packetHash: computePacketHash(packet),
    wordCount,
  };
}
