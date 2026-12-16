/**
 * Tier 3 Shared Engine Composer — Deterministic Discourse Composer (Deep 5-Layer Edition).
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`), Tier 1
 * (`shared/engine/helpers/`), and Tier 2 types (`shared/engine/rules/`).
 * Zero external/Node/DOM deps, zero PII, zero LLM, zero hallucination.
 *
 * Produces deep, authoritative, chart-grounded Vietnamese prose:
 * - 5 core chapters (ban-than, nghe, tai-dien, tinh-cam, theo-nam): ~500–800w each
 * - tat-ach (cultural-only, zero II.11/medical claims): ~380–520w
 * - 5-layer depth: lead synthesis, core structure, Tam Phương Tứ Chính & rules,
 *   Đại Vận & Lưu Niên timing, uncapped independent Bát Tự cross-check, and
 *   chart-grounded practical guidance bullets.
 * - Preserves counterfactual isolation on leadParagraphVi / practicalImplicationVi / packetHash.
 */
import type {
  EvidenceMatchedRule,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../contracts/groundedReadingTypes.js';
import type {
  ChapterBaziBlockV2,
  ChapterChartEvidenceInput,
  ChapterDocumentV2,
  ChapterProvenanceDrawerV2,
  ChapterSubSectionV2,
  ProvenanceRuleItemV2,
  ReadingChapterId,
  ReadingChartMetaInput,
  ReadingPalaceAgeMeta,
  ReadingPalaceSnapshot,
  ReadingSihuaTransformInput,
  ReadingSiloId,
  ReadingTamPhuongSnapshot,
  ReadingTimingContextInput,
  TanBienBirthContextV2,
} from '../../contracts/readingDocument.js';
import type { TopicBaziInput } from '../helpers/baziHelpers.js';
import {
  describeHealthCulturalFacts,
  findPalaceByBranch,
  formatBrightnessVi,
  formatStarLabel,
  getTamHopIndices,
  getXungChieuIndex,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';
import type { CungThongDieuHauResult } from '../rules/baziZbzqEvaluators.js';

export const DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI =
  'Phạm vi văn hóa, không mang tính y khoa: Vận Mệnh chủ động khóa toàn bộ mục bệnh lý. Mục Tật Ách chỉ ghi nhận vị trí sao trên lá số và gợi ý nhịp sinh hoạt điều tiết theo khí hậu ngũ hành để tham khảo văn hóa, tuyệt đối không nhận định thể trạng cơ quan hay thay thế tư vấn chuyên môn y tế.';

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
// Text Normalization, Word Counting, Sanitization & Boilerplate Stripping
// ---------------------------------------------------------------------------

export function countWordsVi(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeReadingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 220));
}

export function computeChapterWordCount(parts: {
  readonly leadParagraphVi: string;
  readonly sections?: readonly ChapterSubSectionV2[] | undefined;
  readonly baziBlock?: ChapterBaziBlockV2 | undefined;
  readonly practicalImplicationVi: string;
  readonly guidanceBulletsVi?: readonly string[] | undefined;
  readonly culturalScopeNoteVi?: string | undefined;
  readonly abstentionVi?: string | undefined;
}): number {
  let total =
    countWordsVi(parts.leadParagraphVi) +
    countWordsVi(parts.practicalImplicationVi) +
    (parts.culturalScopeNoteVi ? countWordsVi(parts.culturalScopeNoteVi) : 0) +
    (parts.abstentionVi ? countWordsVi(parts.abstentionVi) : 0);

  if (parts.sections) {
    for (const sec of parts.sections) {
      total += countWordsVi(sec.bodyVi);
      if (sec.highlightsVi) {
        for (const h of sec.highlightsVi) total += countWordsVi(h);
      }
    }
  }

  if (parts.guidanceBulletsVi) {
    for (const b of parts.guidanceBulletsVi) total += countWordsVi(b);
  }

  if (parts.baziBlock) {
    total += countWordsVi(parts.baziBlock.summaryVi);
    if (parts.baziBlock.comparisonSummaryVi) {
      total += countWordsVi(parts.baziBlock.comparisonSummaryVi);
    }
    total += countWordsVi(parts.baziBlock.practicalShiftVi);
    if (
      parts.baziBlock.dieuHauNoteVi &&
      parts.baziBlock.dieuHauNoteVi !== parts.baziBlock.summaryVi
    ) {
      total += countWordsVi(parts.baziBlock.dieuHauNoteVi);
    }
  }

  return total;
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

const INTERNAL_LINE_MARKER_RE =
  /\s*[—–-]\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\(\s*(?:[^()]*\b)?L\d{2,6}(?:\s*[–,/-]\s*L?\d{2,6})*\s*\)|\s*,\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\b(?:theo\s+)?L\d{2,6}(?:\s*[–/-]\s*L?\d{2,6})*/gi;

const EXTRA_CORPUS_MARKERS_ASCII_RE =
  /\b(?:Wave\s+\d+|VM-CT-[A-Z0-9._-]+|TB-II\.11(?:\.\d+)*|II\.11\.\d+|III\.3\.2\.(?:16|17|18))\b|\(\?\)/gi;

const EXTRA_CORPUS_MARKERS_UNICODE_RE =
  /(?<![\p{L}\p{N}])(?:sót chữ|đảo cực|tách\s+\d+\.\d+)(?![\p{L}\p{N}])/giu;

/**
 * Strips internal corpus line-number annotations and dev markers (`L14877`,
 * `Wave 3`, `VM-CT-`, `sót chữ`, `đảo cực`, `tách x.y`, `(?)`) from user-facing prose.
 */
export function stripInternalCorpusMarkers(raw: string): string {
  return raw
    .replace(/\s*[—–-]\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*/gi, '')
    .replace(INTERNAL_LINE_MARKER_RE, '')
    .replace(EXTRA_CORPUS_MARKERS_ASCII_RE, '')
    .replace(EXTRA_CORPUS_MARKERS_UNICODE_RE, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/([.,;:])\1+/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeUserFacingProse(raw: string): string {
  return stripInternalCorpusMarkers(raw)
    .replace(/\bnên làm\b/gi, 'ưu tiên thực hành')
    .replace(/\bnên tránh\b/gi, 'cần hạn chế')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function stripRepeatedDisclaimers(raw: string): string {
  const trimmed = sanitizeUserFacingProse(raw);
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
  const t = sanitizeUserFacingProse(text);
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function lowerFirstVi(text: string): string {
  const t = text.trim();
  if (!t) return t;
  // Keep proper star, ring, palace, book, and classical pattern names capitalized
  if (
    /^(?:Tử Vi|Thiên |Thái |Vũ Khúc|Liêm Trinh|Tham Lang|Cự Môn|Thất Sát|Phá Quân|Hóa |Lộc Tồn|Văn |Tả |Hữu |Kình |Đà |Hỏa |Linh |Địa |Tuần|Triệt|Bạch Hổ|Tấu Thư|Đẩu Quân|Ân Quang|Phục Binh|Long Trì|Phượng Các|Tướng Quân|Quốc Ấn|Đường Phù|Đào Hoa|Hồng Loan|Thanh Long|Hoa Cái|Thai Phụ|Phong Cáo|Tam Thai|Bát Tọa|Giải Thần|Kiếp Sát|Lưu Hà|Cô Thần|Quả Tú|Phá Toái|Phi Liêm|Bệnh Phù|Quan Phủ|Quan Phù|Tử Phù|Tuế Phá|Tang Môn|Điếu Khách|Trực Phù|Thiếu Dương|Thiếu Âm|Long Đức|Song |Đại Hao|Tiểu Hao|Cô Quả|Không Kiếp|Hình Kỵ|Hỏa Linh|Kình Đà|Xương Khúc|Tả Hữu|Khôi Việt|Đào Hồng|Quang Quý|Bát Tự|Tử Bình|Cùng Thông|Cung |Mệnh|Thân|Phúc Đức|Quan Lộc|Tài Bạch|Điền Trạch|Phu Thê|Tật Ách|Phụ Mẫu|Huynh Đệ|Tử Tức|Nô Bộc|Giao Hữu|Đại [Hh]ạn|Đại [Vv]ận|Tiểu [Hh]ạn|Lưu [Nn]iên|Năm |Với |Toàn Thư|Bắc Phái|Nam Phái|Nạp Âm|Mùa sinh|Giờ sinh|Tháng sinh)/.test(
      t,
    )
  ) {
    return t;
  }
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function hasBalancedParens(text: string): boolean {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

const DANGLING_CONCESSIVE_RE = /(?<![\p{L}\p{N}])(?:dù|tuy|mặc dù|dẫu|cho dù)(?![\p{L}\p{N}])/iu;
const CONCESSIVE_RESOLUTION_RE = /(?<![\p{L}\p{N}])(?:nhưng|song|vẫn|lại|bù lại|tuy nhiên)(?![\p{L}\p{N}])/iu;
const DANGLING_CONDITIONAL_RE = /(?<![\p{L}\p{N}])(?:nếu|nếu như|giả sử)(?![\p{L}\p{N}])/iu;
const CONDITIONAL_RESOLUTION_RE = /(?<![\p{L}\p{N}])(?:thì|sẽ|dễ|cần|không giữ)(?![\p{L}\p{N}])/iu;

function isIncompleteClauseCut(candidate: string): boolean {
  if (!hasBalancedParens(candidate)) return true;
  if (DANGLING_CONCESSIVE_RE.test(candidate) && !CONCESSIVE_RESOLUTION_RE.test(candidate)) {
    return true;
  }
  if (DANGLING_CONDITIONAL_RE.test(candidate) && !CONDITIONAL_RESOLUTION_RE.test(candidate)) {
    return true;
  }
  return false;
}

function trimClauseToWordBudget(text: string, maxWords: number): string {
  const clean = ensureSentence(text);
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
    if (countWordsVi(joined) <= maxWords && hasBalancedParens(joined)) return joined;
  }
  const firstSentence = sentences[0] ?? clean;
  if (countWordsVi(firstSentence) <= maxWords) return ensureSentence(firstSentence);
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
    if (countWordsVi(joinedClauses) <= maxWords && !isIncompleteClauseCut(joinedClauses)) {
      return joinedClauses;
    }
  }
  const commaParts = firstSentence.split(/,\s+/).filter(Boolean);
  if (commaParts.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const part of commaParts) {
      const w = countWordsVi(part);
      if (kept.length > 0 && words + w > maxWords && words >= 16) {
        const preview = ensureSentence(kept.join(', '));
        if (!isIncompleteClauseCut(preview)) break;
      }
      kept.push(part);
      words += w;
    }
    if (kept.length < commaParts.length) {
      const candidate = ensureSentence(kept.join(', '));
      if (!isIncompleteClauseCut(candidate)) {
        return candidate;
      }
    }
  }
  return ensureSentence(firstSentence);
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

function joinListVi(items: readonly string[]): string {
  const clean = items.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0]!;
  if (clean.length === 2) return `${clean[0]} và ${clean[1]}`;
  return `${clean.slice(0, -1).join(', ')} cùng ${clean[clean.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Classical Star Archetypes, Brightness & Ring Semantics (School-Neutral Facts)
// ---------------------------------------------------------------------------

type CoreChapterDomain = 'ban-than' | 'nghe' | 'tai-dien' | 'tinh-cam' | 'theo-nam';

const MAJOR_STAR_DOMAIN_TRAITS: Readonly<Record<string, Readonly<Record<CoreChapterDomain, string>>>> = {
  'Tử Vi': {
    'ban-than': 'khí chất chủ động, có ý thức tự trọng cao và xu hướng tự nắm quyền điều phối cục diện',
    'nghe': 'năng lực điều phối hệ thống, dẫn dắt tập thể và giữ chuẩn mực uy tín lâu dài',
    'tai-dien': 'cách quản trị tài sản thiên về nền tảng bền vững, coi trọng quy mô và trật tự hơn lợi ngắn hạn',
    'tinh-cam': 'nhu cầu tôn trọng lẫn nhau rõ rệt, đề cao sự chững chạc và đồng đẳng trong đời sống chung',
    'theo-nam': 'trọng tâm xoay quanh việc củng cố vị thế, rà soát quyền chủ động và nâng chuẩn quyết định',
  },
  'Thiên Cơ': {
    'ban-than': 'tư duy linh hoạt, nhạy bén trước biến chuyển hoàn cảnh và thiên về xoay xở bằng mưu lược',
    'nghe': 'sở trường phân tích, thiết kế giải pháp, kỹ thuật, tham mưu hoặc điều phối các đầu việc biến động',
    'tai-dien': 'dòng tiền vận hành theo sự xoay vòng linh hoạt, cần kỷ luật để tránh phân tán sang quá nhiều nhánh',
    'tinh-cam': 'sự gắn kết dựa nhiều vào đối thoại trí tuệ và nhịp thích ứng linh hoạt với thay đổi hoàn cảnh',
    'theo-nam': 'giai đoạn dễ xuất hiện bước chuyển kế hoạch, mở hướng học hỏi mới hoặc điều chỉnh quỹ đạo',
  },
  'Thái Dương': {
    'ban-than': 'phong thái trực diện, chuộng sự minh bạch, sẵn sàng gánh vác trách nhiệm chung và tạo sức lan tỏa',
    'nghe': 'xu hướng phát huy tốt ở môi trường công khai tiêu chí, công tác đối ngoại, quản trị hoặc truyền đạt',
    'tai-dien': 'nguồn thu gắn chặt với uy tín cá nhân và sức cống hiến; dễ chi rộng cho nghĩa vụ chung',
    'tinh-cam': 'kỳ vọng sự rõ ràng, thẳng thắn và tinh thần nâng đỡ công khai giữa hai người',
    'theo-nam': 'năng lượng vận trình hướng ra bên ngoài, đòi hỏi giữ độ sáng rõ trong cam kết và phân bổ sức lực',
  },
  'Vũ Khúc': {
    'ban-than': 'tính cách cương nghị, thực tế, quyết đoán và thiên về đo lường kết quả bằng hành động cụ thể',
    'nghe': 'lợi thế ở các vai trò cần kỷ luật thực thi, quản trị tài chính, vận hành thực chiến hoặc thương mại',
    'tai-dien': 'trực giác mạnh với dòng tiền thực và tài sản hữu hình, chuộng tích lũy chắc tay từng chặng',
    'tinh-cam': 'tình cảm biểu đạt qua trách nhiệm thiết thực nhiều hơn lời nói mềm mỏng, cần tránh quá cứng nguyên tắc',
    'theo-nam': 'nhịp vận nhấn mạnh tính thực chiến, kiểm toán lại nguồn lực và xử lý dứt điểm việc tồn đọng',
  },
  'Thiên Đồng': {
    'ban-than': 'tâm thế ôn hòa, giàu khả năng đồng cảm, ưa sự uyển chuyển và trưởng thành rõ sau những lần đổi nhịp',
    'nghe': 'phù hợp với môi trường dịch vụ, sáng tạo, chăm sóc cộng đồng hoặc vai trò kết nối nhân sự mềm dẻo',
    'tai-dien': 'tài khí đi theo nhịp tích tụ từ tốn; dễ khởi sắc hơn khi giữ tâm thế điềm tĩnh thay vì nóng vội',
    'tinh-cam': 'đề cao sự ấm áp, sẻ chia trong sinh hoạt đời thường và bầu không khí dễ chịu giữa hai bên',
    'theo-nam': 'vận trình mang sắc thái điều hòa và làm mới nhịp sống, thích hợp gỡ nút thắt bằng đối thoại mềm',
  },
  'Liêm Trinh': {
    'ban-than': 'nội lực mạnh, cá tính rõ nét, coi trọng nguyên tắc danh dự nhưng cũng dễ phản ứng gắt khi bị chạm giới hạn',
    'nghe': 'khả năng bám mục tiêu cao trong quản trị, pháp lý, điều hành kỷ luật hoặc mảng đòi hỏi bản lĩnh xử lý phức tạp',
    'tai-dien': 'tài chính gắn với năng lực cạnh tranh và kỷ luật hợp đồng; cần kiểm soát kỹ điều khoản và biên độ rủi ro',
    'tinh-cam': 'cảm xúc sâu và có tính sở hữu rõ, cần cân bằng giữa sự thẳng thắn và không gian tin cậy',
    'theo-nam': 'vận trình đặt nặng kỷ luật quy trình, giấy tờ và khả năng giữ bình tĩnh trước áp lực cạnh tranh',
  },
  'Thiên Phủ': {
    'ban-than': 'khí chất điềm đạm, thận trọng, có thiên hướng giữ nền ổn định và tích hợp nguồn lực bền bỉ',
    'nghe': 'thế mạnh ở quản trị vận hành, giữ hệ thống, tài chính kế hoạch hoặc phát triển dự án đường dài',
    'tai-dien': 'tính chất kho tàng giữ của, ưu tiên tích lũy điền sản và dự phòng dài hạn hơn đầu cơ mạo hiểm',
    'tinh-cam': 'hướng tới gia đạo vững vàng, coi trọng sự chung thủy và nền nếp sinh hoạt ổn định',
    'theo-nam': 'nhịp vận thiên về củng cố nền tảng hiện có, bảo toàn thành quả và chuẩn bị nguồn lực cho chặng sau',
  },
  'Thái Âm': {
    'ban-than': 'nội tâm tinh tế, giàu chiều sâu quan sát, chuộng cách tiếp cận điềm tĩnh và có khả năng tích lũy âm thầm',
    'nghe': 'phát huy tốt ở lĩnh vực kế hoạch, tài chính, nghiên cứu, thẩm mỹ hoặc quản trị hậu phương tinh gọn',
    'tai-dien': 'mạch tài lộc và điền sản thiên về tích tiểu thành đại, giữ thanh khoản tốt và bền vững theo thời gian',
    'tinh-cam': 'đề cao sự tinh tế, lắng nghe và độ an toàn cảm xúc trong đời sống chung',
    'theo-nam': 'thời điểm thuận cho rà soát nội lực, củng cố tài sản nền và tinh chỉnh kế hoạch dài hơi',
  },
  'Tham Lang': {
    'ban-than': 'sức sống giao tế rộng, ham học hỏi đa lĩnh vực, nhạy với cơ hội mới nhưng dễ phân tán nếu thiếu trục chính',
    'nghe': 'lợi thế trong kinh doanh mở rộng, đối ngoại, thương thuyết, truyền thông hoặc lĩnh vực sáng tạo đa năng',
    'tai-dien': 'nhạy bén với kênh thu nhập mới và cơ hội biến động, đòi hỏi hàng rào kiểm soát chi tiêu và rủi ro',
    'tinh-cam': 'nhiều sắc thái thu hút và trải nghiệm xã giao, cần giữ ranh giới cam kết minh bạch để tạo độ bền',
    'theo-nam': 'mở ra nhiều mối giao tiếp và lời mời hợp tác, cần chọn lọc kỹ trọng tâm tránh dàn trải',
  },
  'Cự Môn': {
    'ban-than': 'óc phản biện sắc, ưa kiểm chứng cặn kẽ từng chi tiết, mạnh về diễn đạt nhưng dễ nảy sinh hoài nghi nếu quá căng',
    'nghe': 'sở trường phân tích, nghiên cứu, tư vấn, luật lệ, giảng dạy hoặc công việc dựa trên lập luận và ngôn ngữ',
    'tai-dien': 'nguồn thu gắn với chuyên môn lập luận và xử lý thông tin; cần minh bạch thỏa thuận để giảm tranh cãi',
    'tinh-cam': 'giao tiếp thẳng thắn là chìa khóa quyết định; cần tiết chế cách nói gay gắt khi bất đồng quan điểm',
    'theo-nam': 'vận trình đòi hỏi sự rõ ràng trong giao kèo, chứng từ và cách trao đổi để hóa giải hiểu lầm',
  },
  'Thiên Tướng': {
    'ban-than': 'tác phong chừng mực, trọng chữ tín, có thiên hướng phò tá công minh và giữ sự cân bằng giữa các bên',
    'nghe': 'phù hợp vai trò điều phối, quản trị trung gian, đại diện tổ chức hoặc chuyên gia giữ chuẩn vận hành',
    'tai-dien': 'tài chính đi theo đường chính quy, bền bỉ từ uy tín nghề nghiệp và các cam kết rõ ràng',
    'tinh-cam': 'coi trọng sự tôn trọng, hình ảnh chỉn chu và thái độ đồng hành có trách nhiệm',
    'theo-nam': 'nhịp vận thuận cho củng cố chữ tín, liên kết đối tác tin cậy và chuẩn hóa vai trò',
  },
  'Thiên Lương': {
    'ban-than': 'tư chất chững chạc, trọng nguyên tắc đạo lý, có xu hướng che chở và nhìn vấn đề theo tầm dài hạn',
    'nghe': 'thế mạnh ở cố vấn, giám sát, đào tạo, quản trị rủi ro hoặc những nghề đề cao uy tín đạo đức',
    'tai-dien': 'đặt sự an toàn và giá trị bền lâu lên trên lợi nhuận nóng; ít hợp các thương vụ thiếu nền tảng',
    'tinh-cam': 'thiên về sự bao dung và chăm lo thực chất, đôi khi cần tránh giọng điệu áp đặt kinh nghiệm',
    'theo-nam': 'vận trình mang sắc thái rà soát rủi ro, chọn bước đi chắc chắn và nhờ kinh nghiệm dẫn đường',
  },
  'Thất Sát': {
    'ban-than': 'ý chí độc lập mạnh, dám đối diện thử thách trực diện và không ngại tự mở lối đi riêng',
    'nghe': 'nổi bật ở môi trường cạnh tranh cao, mở thị trường mới, kỹ thuật chuyên sâu hoặc vai trò cần quyết đoán',
    'tai-dien': 'biên độ lên xuống của dòng tiền rõ hơn mức trung bình, cần quỹ đệm vững khi triển khai quyết định lớn',
    'tinh-cam': 'tính độc lập cao nên dễ xảy ra va chạm cái tôi nếu thiếu phân công không gian và lắng nghe kịp thời',
    'theo-nam': 'giai đoạn kích hoạt tinh thần đột phá và tái cấu trúc, đòi hỏi tính kỹ biên độ an toàn trước khi đổi hướng',
  },
  'Phá Quân': {
    'ban-than': 'tinh thần tiên phong cải tổ, sẵn sàng phá bỏ lối mòn cũ để dựng cấu trúc mới, trải nghiệm nhiều bước ngoặt',
    'nghe': 'mạnh về đổi mới, tái thiết dự án, khởi tạo hướng đi chưa có tiền lệ hơn là lặp lại quy trình cố định',
    'tai-dien': 'dòng tiền có xu hướng vào mạnh – ra mạnh theo từng đợt tái đầu tư, cần khóa chặt phần tích lũy lõi',
    'tinh-cam': 'nhịp cảm xúc chuyển biến rõ nét theo từng chặng đời, cần sự thấu hiểu trước các thay đổi lớn',
    'theo-nam': 'vận trình mang tín hiệu đổi mới cấu trúc hoặc khép lại cách làm cũ để mở vòng chu kỳ kế tiếp',
  },
};

const TRANG_SINH_CONTEXT_VI: Readonly<Record<string, string>> = {
  'Tràng Sinh': 'nhịp khí khởi phát giàu sức sinh trưởng và dư địa mở rộng',
  'Mộc Dục': 'nhịp chuyển tiếp dễ dao động cảm xúc, cần rèn độ ổn định',
  'Quan Đới': 'thế đang trưởng thành và khẳng định vị trí từng bước',
  'Lâm Quan': 'giai đoạn lực thực thi dày dặn, dễ gánh vác việc lớn',
  'Đế Vượng': 'đỉnh thế nội lực mạnh, cần giữ sự tiết chế để tránh quá tải',
  'Suy': 'nhịp chững lại thiên về bảo toàn, chiều sâu và sự thận trọng',
  'Bệnh': 'nhịp đòi hỏi chú ý tái tạo năng lượng và giảm dàn trải',
  'Tử': 'sắc thái trầm lắng, thiên về nội tâm và lọc bỏ yếu tố thừa',
  'Mộ': 'khí chất thu liễm, tích trữ âm thầm và giữ nguồn lực sâu',
  'Tuyệt': 'điểm chuyển pha dứt khoát giữa chu kỳ cũ và hướng mở mới',
  'Thai': 'mầm khởi tạo ý tưởng và sự chuẩn bị cho chặng tiếp nối',
  'Dưỡng': 'nhịp nuôi dưỡng bền bỉ, tích lũy nền tảng dài hơi',
};

const THAI_TUE_CONTEXT_VI: Readonly<Record<string, string>> = {
  'Thái Tuế': 'đề cao lập trường chính danh và tự chịu trách nhiệm trước lựa chọn của mình',
  'Thiếu Dương': 'thiên về sự linh hoạt, mở rộng góc nhìn và xử lý tình huống mềm dẻo',
  'Tang Môn': 'dễ mang tâm thế lo xa, cân nhắc nhiều trước biến động',
  'Thiếu Âm': 'ưa sự nhún nhường, lắng nghe và tránh đối đầu trực diện',
  'Quan Phù': 'nhạy với quy củ, tiêu chuẩn đánh giá và yêu cầu minh bạch',
  'Tử Phù': 'đòi hỏi chú ý kiểm soát rủi ro và giữ kỷ luật chi tiết',
  'Tuế Phá': 'dễ phát sinh xu hướng phản biện mạnh hoặc đổi ngược cách làm cũ',
  'Long Đức': 'có điểm tựa hòa giải, lấy sự mềm mỏng hóa bớt va chạm',
  'Bạch Hổ': 'tạo độ quyết liệt và sức chịu áp lực cao khi vào việc khó',
  'Phúc Đức': 'hướng tới sự dung hòa và giữ tâm thế bao dung trước khác biệt',
  'Điếu Khách': 'tăng nhu cầu giao tiếp và xoay chuyển, cần giữ chừng mực cam kết',
  'Trực Phù': 'thiên về trực diện xử lý vấn đề, nên kiểm chứng kỹ thông tin trước khi chốt',
};

const CAT_TINH_SET = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
]);

const SAT_BAI_TINH_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
  'Thiên Hình',
]);

function describeBrightnessNuance(stars: readonly TopicStarInput[]): string {
  const levels = stars
    .map((s) => formatBrightnessVi(s.brightness))
    .filter((b): b is string => Boolean(b));
  if (levels.length === 0) return '';
  const hasMieuVuong = levels.some((l) => l === 'Miếu' || l === 'Vượng');
  const hasDac = levels.some((l) => l === 'Đắc');
  const hasHam = levels.some((l) => l === 'Hãm');
  const hasBinh = levels.some((l) => l === 'Bình');

  if (hasMieuVuong && !hasHam) {
    return 'Chính tinh ở thế Miếu/Vượng giúp nội lực hiển lộ rõ ràng, nền cung giữ được độ tự chủ và sức nâng đỡ ổn định.';
  }
  if (hasMieuVuong && hasHam) {
    return 'Cung đồng thời mang sao sáng (Miếu/Vượng) và sao Hãm, tạo thế song hành giữa điểm tựa nổi bật và phần góc khuất cần tự điều tiết.';
  }
  if (hasDac && !hasHam) {
    return 'Độ sáng ở mức Đắc địa cho thấy nền cung đủ vững để phát huy năng lực khi đặt vào đúng môi trường và nhịp rèn luyện phù hợp.';
  }
  if (hasHam && !hasMieuVuong) {
    return 'Vì chính tinh rơi vào thế Hãm địa nên năng lượng dễ gặp độ trễ ở giai đoạn đầu, đòi hỏi trải nghiệm thực tế và cát tinh hội chiếu để xoay chuyển sang thế bền.';
  }
  if (hasBinh) {
    return 'Độ sáng ở mức Bình hòa khiến sắc thái cung thiên về nhịp đều, mức khởi sắc phụ thuộc đáng kể vào cát tinh hay sát tinh chiếu về từ tam phương.';
  }
  return '';
}

function describeTuanTrietNuance(palace: TopicPalaceInput): string {
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const hasHam = palace.majorStars.some((s) => formatBrightnessVi(s.brightness) === 'Hãm');
  if (palace.tuanTrung && palace.trietLo) {
    return isVcd
      ? `Cả Tuần Trung lẫn Triệt Lộ cùng đóng tại ${palace.palaceName} khiến cung Vô Chính Diệu mang tính lọc rất mạnh, các lực chiếu vào bị tiết chế rõ rệt ở nửa đầu chu kỳ.`
      : `Sự hiện diện đồng thời của Tuần Trung và Triệt Lộ tại ${palace.palaceName} tạo lực hãm đáng kể ở giai đoạn khởi phát, buộc đương số đi chậm và kiểm chứng chắc thay vì tăng tốc sớm.`;
  }
  if (palace.trietLo) {
    return isVcd || hasHam
      ? `Triệt Lộ án ngữ tại ${palace.palaceName} làm chậm nhịp ban đầu nhưng lại góp phần giảm bớt độ sắc nhọn của thế ${isVcd ? 'Vô Chính Diệu' : 'sao Hãm'}, giúp cục diện bớt chao đảo về hậu vận.`
      : `Triệt Lộ đóng tại ${palace.palaceName} thường tạo độ trễ hoặc bước ngoặt rẽ hướng ở tiền vận, đòi hỏi tích lũy nền thực chất trước khi bước vào chặng phát huy ổn định.`;
  }
  if (palace.tuanTrung) {
    return isVcd || hasHam
      ? `Tuần Trung án ngữ tại ${palace.palaceName} đóng vai trò tiết chế và che chắn cho thế ${isVcd ? 'Vô Chính Diệu' : 'sao Hãm'}, giúp nhịp phát triển đi theo hướng chín muồi dần theo năm tháng.`
      : `Tuần Trung đóng tại ${palace.palaceName} tạo lớp tiết chế kéo dài, khiến thành quả đến theo nhịp tích tụ chậm rãi và yêu cầu sự kiên trì thay vì bùng phát ngắn hạn.`;
  }
  return '';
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

function describeSnapshotBrief(snap: ReadingPalaceSnapshot, includeCung = true): string {
  const prefix = includeCung ? `cung ${snap.palaceName}` : snap.palaceName;
  const marks = [snap.tuanTrung ? 'Tuần Trung' : '', snap.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` [${marks.join(' & ')}]` : '';
  if (!snap.voChinhDieu && snap.directMajorStarsVi.length > 0) {
    return `${prefix} (${snap.branchVi}) có ${snap.directMajorStarsVi.join(', ')}${markSuffix}`;
  }
  if (snap.borrowedMajorStarsVi.length > 0) {
    return `${prefix} (${snap.branchVi}) Vô Chính Diệu, mượn chiếu ${snap.borrowedMajorStarsVi.join(', ')}${markSuffix}`;
  }
  return `${prefix} (${snap.branchVi}) Vô Chính Diệu${markSuffix}`;
}

function snapshotFromPalace(
  palace: TopicPalaceInput,
  ageMeta?: ReadingPalaceAgeMeta,
): ReadingPalaceSnapshot {
  const allStars = [...palace.majorStars, ...palace.minorStars];
  const cat: string[] = [];
  const sat: string[] = [];
  const sihua: string[] = [];
  const seenCat = new Set<string>();
  const seenSat = new Set<string>();
  const seenSihua = new Set<string>();

  for (const s of allStars) {
    if (CAT_TINH_SET.has(s.name) && !seenCat.has(s.name)) {
      seenCat.add(s.name);
      cat.push(s.name);
    }
    if (SAT_BAI_TINH_SET.has(s.name) && !seenSat.has(s.name)) {
      seenSat.add(s.name);
      sat.push(s.name);
    }
    if (s.sihuaTransform) {
      const label = `${s.sihuaTransform} (${s.name})`;
      if (!seenSihua.has(label)) {
        seenSihua.add(label);
        sihua.push(label);
      }
      if (
        (s.sihuaTransform === 'Hóa Lộc' ||
          s.sihuaTransform === 'Hóa Quyền' ||
          s.sihuaTransform === 'Hóa Khoa') &&
        !seenCat.has(s.sihuaTransform)
      ) {
        seenCat.add(s.sihuaTransform);
        cat.push(s.sihuaTransform);
      }
      if (s.sihuaTransform === 'Hóa Kỵ' && !seenSat.has('Hóa Kỵ')) {
        seenSat.add('Hóa Kỵ');
        sat.push('Hóa Kỵ');
      }
    }
  }
  if (palace.tuanTrung && !seenSat.has('Tuần Trung')) sat.push('Tuần Trung');
  if (palace.trietLo && !seenSat.has('Triệt Lộ')) sat.push('Triệt Lộ');

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    palaceName: palace.palaceName,
    ...(palace.isMenh ? { isMenh: true } : {}),
    ...(palace.isThan ? { isThan: true } : {}),
    voChinhDieu: palace.voChinhDieu || palace.majorStars.length === 0,
    tuanTrung: palace.tuanTrung,
    trietLo: palace.trietLo,
    directMajorStarsVi: palace.majorStars.map(formatStarLabel),
    borrowedMajorStarsVi: palace.borrowedMajorStars.map(formatStarLabel),
    catTinhVi: cat,
    satBaiTinhVi: sat,
    sihuaStarsVi: sihua,
    ...(palace.trangSinhLabel ? { trangSinhLabel: palace.trangSinhLabel } : {}),
    ...(palace.thaiTueLabel ? { thaiTueLabel: palace.thaiTueLabel } : {}),
    ...(ageMeta?.daiHanStartAge !== undefined ? { daiHanStartAge: ageMeta.daiHanStartAge } : {}),
    ...(ageMeta?.daiHanEndAge !== undefined ? { daiHanEndAge: ageMeta.daiHanEndAge } : {}),
  };
}

function buildTamPhuongFromPalaces(
  focus: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  ageByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): ReadingTamPhuongSnapshot | undefined {
  if (allPalaces.length < 12) return undefined;
  const oppIdx = getXungChieuIndex(focus.branchIndex);
  const triadIndices = getTamHopIndices(focus.branchIndex);
  const opp = findPalaceByBranch(allPalaces, oppIdx);
  const t1 = findPalaceByBranch(allPalaces, triadIndices[0]);
  const t2 = findPalaceByBranch(allPalaces, triadIndices[1]);

  const oppSnap = opp ? snapshotFromPalace(opp, ageByBranch?.[opp.branchIndex]) : undefined;
  const triadSnaps = [t1, t2]
    .filter((p): p is TopicPalaceInput => Boolean(p))
    .map((p) => snapshotFromPalace(p, ageByBranch?.[p.branchIndex]));

  // Aspecting Tam Phương palaces ONLY (opposite + triads); keep focus-palace residents separate
  const aspectSnaps = [...(oppSnap ? [oppSnap] : []), ...triadSnaps];
  const dedup = (arr: string[]) => [...new Set(arr)];

  return {
    focusBranchIndex: focus.branchIndex,
    oppositeBranchIndex: oppIdx,
    triadBranchIndices: triadIndices,
    ...(oppSnap ? { opposite: oppSnap } : {}),
    triads: triadSnaps,
    catTinhVi: dedup(aspectSnaps.flatMap((s) => [...s.catTinhVi])),
    satBaiTinhVi: dedup(aspectSnaps.flatMap((s) => [...s.satBaiTinhVi])),
    sihuaStarsVi: dedup(aspectSnaps.flatMap((s) => [...s.sihuaStarsVi])),
  };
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

function isStructuralEvidenceRule(rule: EvidenceMatchedRule): boolean {
  if (/^III\.[12](?:\.|$)/.test(rule.section) || /^II\.(?:16|22)(?:\.|$)/.test(rule.section)) {
    return true;
  }
  return (
    STRUCTURAL_RULE_RE.test(rule.term) ||
    (!DIRECT_RESIDENT_RE.test(rule.placementVi) && STRUCTURAL_RULE_RE.test(rule.placementVi))
  );
}

function cleanRuleMeaning(rule: EvidenceMatchedRule): string {
  return stripRepeatedDisclaimers(rule.meaningVi)
    .replace(
      /^(?:Nguồn|Sách|Tân Biên)\s+(?:đánh giá|ghi nhận|mô tả|nêu rõ|nêu|lưu ý|xếp|xét|gợi ý|gợi|nhấn mạnh|nhấn|đề cập|liên hệ|bàn đến|nhận xét|nhìn nhận|cảnh báo|cho rằng|chỉ ra)\s+(?:rằng\s+)?/i,
      '',
    )
    .replace(/^Theo cách đọc này,\s*/i, '')
    .replace(/^Cách đọc này\s+/i, '');
}

function formatRuleClause(rule: EvidenceMatchedRule, isBorrowed: boolean): string {
  const meaning = cleanRuleMeaning(rule);
  const scopeTag = isStructuralEvidenceRule(rule)
    ? `${rule.term} (${rule.palace})`
    : isBorrowed
      ? `${rule.term} (diện chiếu/liên cung ở ${rule.palace})`
      : `${rule.term} cư trực tiếp tại ${rule.palace}`;
  return ensureSentence(`${scopeTag} cho thấy ${lowerFirstVi(meaning)}`);
}

// ---------------------------------------------------------------------------
// Independent Bát Tự Cross-Check Block (Uncapped for Cohesive Reading)
// ---------------------------------------------------------------------------

function buildBaziBlockFromPacket(packet: ReadingEvidencePacket): ChapterBaziBlockV2 | undefined {
  const cc = packet.crossCheck;
  if (!cc) return undefined;
  return {
    verdict: cc.verdict,
    verdictLabelVi: sanitizeUserFacingProse(cc.verdictLabelVi),
    tuviDirection: cc.tuviDirection,
    baziDirection: cc.baziDirection,
    summaryVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.baziSummaryVi), 120),
    ...(cc.comparisonSummaryVi
      ? {
          comparisonSummaryVi: trimClauseToWordBudget(
            stripRepeatedDisclaimers(cc.comparisonSummaryVi),
            110,
          ),
        }
      : {}),
    practicalShiftVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.practicalShiftVi), 100),
    baziSourceId: cc.baziSourceId,
    baziSourceVi: stripInternalCorpusMarkers(cc.baziSourceVi),
    flipConditionVi: stripInternalCorpusMarkers(cc.flipConditionVi),
    ...(cc.dieuHauNoteVi
      ? {
          dieuHauNoteVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.dieuHauNoteVi), 85),
        }
      : {}),
    ...(cc.dieuHauSourceVi ? { dieuHauSourceVi: stripInternalCorpusMarkers(cc.dieuHauSourceVi) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Chapter-Specific Headings & Natural Lead Openings
// ---------------------------------------------------------------------------

function getChapterLeadOpening(
  id: CoreChapterDomain,
  palaces: readonly TopicPalaceInput[],
  targetYear?: number,
): string {
  const primary = palaces[0];
  const secondary = palaces[1];
  if (!primary) {
    switch (id) {
      case 'ban-than':
        return 'Trục cốt cách và nền bản mệnh được đối chiếu trực tiếp từ dữ kiện lá số hiện hành.';
      case 'nghe':
        return 'Trục công việc và định hướng nghề nghiệp được soi chiếu trực tiếp từ cung Quan Lộc.';
      case 'tai-dien':
        return 'Mạch tài chính và tích lũy điền sản được xét trên trục Tài Bạch – Điền Trạch.';
      case 'tinh-cam':
        return 'Bức tranh hôn nhân và đồng hành dài hạn neo vào dữ kiện cung Phu Thê.';
      case 'theo-nam':
        return `Nhịp vận trình năm ${targetYear ?? 'đang xét'} được đọc trên trục Đại Hạn và Tiểu Hạn.`;
    }
  }

  const p1 = describePalaceFactualHeader(primary);
  const p2 = secondary ? describePalaceFactualHeader(secondary) : '';

  switch (id) {
    case 'ban-than':
      return p2
        ? `Nền khí chất và trục bản mệnh của lá số mở đầu từ ${p1}, đồng thời gắn liền với ${p2}.`
        : `Nền khí chất và trục bản mệnh của lá số mở đầu từ ${p1}.`;
    case 'nghe':
      return `Trọng tâm đường nghề và cách tạo lập vị thế công việc neo vào ${p1}.`;
    case 'tai-dien':
      return p2
        ? `Mạch vận hành dòng tiền và nền tích sản được định hình bởi ${p1}, song hành cùng ${p2}.`
        : `Mạch vận hành dòng tiền và nền tích sản được định hình bởi ${p1}.`;
    case 'tinh-cam':
      return `Nhịp gắn kết hôn nhân và cách duy trì mối quan hệ dài hạn phản chiếu trực tiếp qua ${p1}.`;
    case 'theo-nam':
      return p2
        ? `Bước vào năm ${targetYear ?? 'đang xét'}, trục vận hạn mở ra từ ${p1} kết hợp với ${p2}.`
        : `Bước vào năm ${targetYear ?? 'đang xét'}, trọng tâm vận trình dịch chuyển qua ${p1}.`;
  }
}

function getCoreHeading(id: CoreChapterDomain, targetYear?: number): string {
  switch (id) {
    case 'ban-than':
      return 'Cách cục Mệnh – Thân – Phúc Đức & Nền bản mệnh';
    case 'nghe':
      return 'Cách cục chính cung Quan Lộc & Trục sự nghiệp';
    case 'tai-dien':
      return 'Nền cung Tài Bạch – Điền Trạch & Cấu trúc tích lũy';
    case 'tinh-cam':
      return 'Cấu trúc cung Phu Thê & Nền phối ngẫu';
    case 'theo-nam':
      return `Cục diện Đại Hạn hiện hành & Trọng tâm năm ${targetYear ?? ''}`.trim();
  }
}

function getInteractionsHeading(id: CoreChapterDomain): string {
  switch (id) {
    case 'ban-than':
      return 'Hội chiếu Tam Phương Tứ Chính, Phụ tinh & Tứ Hóa';
    case 'nghe':
      return 'Hội chiếu Tam Phương Quan Lộc, Cát – Sát tinh & Tứ Hóa';
    case 'tai-dien':
      return 'Hội chiếu Tam Phương Tài – Điền, Phụ tinh & Điều kiện đổi chiều';
    case 'tinh-cam':
      return 'Hội chiếu Tam Phương Phu Thê, Lực nâng đỡ & Điểm ma sát';
    case 'theo-nam':
      return 'Hội chiếu cung nhập hạn, Phụ tinh & Tín hiệu chuyển biến';
  }
}

// ---------------------------------------------------------------------------
// Layer 1: Lead Paragraph (~110–140 words, Counterfactual-Isolated!)
// ---------------------------------------------------------------------------

function buildStarTraitSentence(
  id: CoreChapterDomain,
  palace: TopicPalaceInput | undefined,
): string {
  if (!palace) return '';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const traits = palace.majorStars
      .slice(0, 2)
      .map((s) => {
        const trait = MAJOR_STAR_DOMAIN_TRAITS[s.name]?.[id];
        return trait ? `${s.name} gợi ${trait}` : '';
      })
      .filter(Boolean);
    if (traits.length > 0) {
      return ensureSentence(
        `Theo nguyên lý cấu trúc sao Tử Vi Đẩu Số cổ điển (tham khảo nền, tách biệt với quy tắc dẫn nguồn), ${traits.join('; trong khi đó ')}`,
      );
    }
  } else if (palace.borrowedMajorStars.length > 0) {
    const first = palace.borrowedMajorStars[0]!;
    const trait = MAJOR_STAR_DOMAIN_TRAITS[first.name]?.[id];
    if (trait) {
      return ensureSentence(
        `Theo nguyên lý cấu trúc sao cổ điển, thế Vô Chính Diệu dựa nhiều vào lực chiếu đối cung; tham khảo chiếu của ${first.name} gợi ${trait} (chỉ mang tính ảnh hưởng gián tiếp)`,
      );
    }
  }
  return '';
}

function buildLeadParagraph(params: {
  readonly id: CoreChapterDomain;
  readonly packet: ReadingEvidencePacket;
  readonly palaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
}): string {
  const { id, packet, palaces, primaryPalaceNames, tuviRules, baziBlock, silo, targetYear } = params;
  const opening = getChapterLeadOpening(id, palaces, targetYear);
  const starTraitNote = buildStarTraitSentence(id, palaces[0]);

  const favorable = tuviRules.filter((r) => r.direction === 'steady');
  const friction = tuviRules.filter((r) => r.direction === 'friction');
  const neutral = tuviRules.filter((r) => r.direction === 'undetermined');

  const baziVerdictLine = baziBlock
    ? baziBlock.verdict === 'cung_huong'
      ? 'Khi đặt song song với Bát Tự theo Tử Bình Chân Thuyên, hai hệ thống độc lập ghi nhận nhịp Cùng hướng, tăng độ chắc cho nhận định tổng quan.'
      : baziBlock.verdict === 'khac_huong'
        ? 'Khi đối chiếu độc lập với Bát Tự theo Tử Bình Chân Thuyên, hai hệ cho tín hiệu Khác hướng nên cần giữ nguyên cả hai góc nhìn thay vì ép về một phía.'
        : 'Phần Bát Tự theo Tử Bình Chân Thuyên bên dưới được đối chiếu độc lập để bổ sung bối cảnh khí hậu và cấu trúc Tứ Trụ cho chương này.'
    : '';

  if (tuviRules.length > 0) {
    if (favorable.length > 0 && friction.length > 0) {
      // Guarantee BOTH 'Về mặt thuận lợi' and 'Ở chiều ngược lại' stay intact without mid-clause cuts or lowercasing star names!
      const favLead = favorable[0]!;
      const favBorrowed = isRuleBorrowedOrAspect(favLead, primaryPalaceNames);
      const favSentence = trimClauseToWordBudget(
        `Về mặt thuận lợi, ${formatRuleClause(favLead, favBorrowed)}`,
        42,
      );
      const fricLead = friction[0]!;
      const fricBorrowed = isRuleBorrowedOrAspect(fricLead, primaryPalaceNames);
      const fricSentence = trimClauseToWordBudget(
        `Ở chiều ngược lại, cần tính trước lực cản khi ${formatRuleClause(fricLead, fricBorrowed)}`,
        42,
      );
      const parts = [trimClauseToWordBudget(opening, 32), favSentence, fricSentence];
      const used = parts.reduce((acc, s) => acc + countWordsVi(s), 0);
      if (baziVerdictLine && used + countWordsVi(baziVerdictLine) <= 135) {
        parts.push(baziVerdictLine);
      }
      return parts.join(' ');
    }

    const sentences: string[] = [opening];
    if (favorable.length > 0) {
      const picked = [...favorable.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(
          idx === 0
            ? `Điểm tựa nổi bật nghiêng về chiều thuận khi ${clause}`
            : `Bổ trợ thêm cho trục này, ${clause}`,
        );
      });
    } else if (friction.length > 0) {
      const picked = [...friction.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(
          idx === 0
            ? `Trục đáng lưu tâm nằm ở yếu tố ma sát khi ${clause}`
            : `Đi kèm theo đó, ${clause}`,
        );
      });
    } else {
      const picked = neutral.slice(0, 2);
      picked.forEach((r, idx) => {
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleClause(r, borrowed);
        sentences.push(idx === 0 ? clause : `Ngoài ra, ${clause}`);
      });
    }
    if (baziVerdictLine) sentences.push(baziVerdictLine);
    return trimSentenceListToWordBudget(sentences, 126);
  }

  if (silo !== 'nam-phai') {
    const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
    const sentences = [
      opening,
      starTraitNote,
      `Trong chế độ ${siloLabel}, hệ thống giữ nguyên ranh giới học phái theo phép an sao riêng và không áp chéo quy tắc Tử Vi Đẩu Số Tân Biên (Nam Phái) sang mục này.`,
      baziVerdictLine,
    ].filter(Boolean);
    return trimSentenceListToWordBudget(sentences, 122);
  }

  // Nam Phái with 0 matched rules
  const blockerSummary = packet.blockedOrAbstained
    .map((b) => stripInternalCorpusMarkers(b.reasonVi))
    .filter(Boolean)
    .slice(0, 1)
    .join(' ');
  const sentences = [
    opening,
    starTraitNote,
    blockerSummary
      ? ensureSentence(blockerSummary)
      : 'Tổ hợp sao và điều kiện tại cung hiện không kích hoạt quy tắc đơn tuyến có sẵn trong Tử Vi Đẩu Số Tân Biên, nên cần đọc sâu theo cấu trúc sao, độ sáng và lực hội chiếu toàn trục.',
    baziVerdictLine,
  ].filter(Boolean);
  return trimSentenceListToWordBudget(sentences, 122);
}

// ---------------------------------------------------------------------------
// Layer 2: Section 1 — Core Palace & Companion Structure (~125–160 words)
// ---------------------------------------------------------------------------

function resolveCompanionPalaces(
  id: CoreChapterDomain,
  allPalaces: readonly TopicPalaceInput[],
  thanPalace: TopicPalaceInput | undefined,
  chapterEvidence: ChapterChartEvidenceInput | undefined,
  ageByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): readonly ReadingPalaceSnapshot[] {
  if (chapterEvidence && chapterEvidence.companionPalaces.length > 0) {
    return chapterEvidence.companionPalaces;
  }
  const byName = (name: string) => allPalaces.find((p) => p.palaceName === name);
  const picked: TopicPalaceInput[] = [];
  const add = (p?: TopicPalaceInput) => {
    if (p && !picked.some((x) => x.branchIndex === p.branchIndex)) picked.push(p);
  };
  switch (id) {
    case 'ban-than':
      add(thanPalace);
      add(byName('Phúc Đức'));
      add(byName('Thiên Di'));
      break;
    case 'nghe':
      add(byName('Mệnh'));
      add(byName('Tài Bạch'));
      add(byName('Thiên Di'));
      break;
    case 'tai-dien':
      add(byName('Điền Trạch'));
      add(byName('Phúc Đức'));
      add(byName('Mệnh'));
      break;
    case 'tinh-cam':
      add(byName('Phúc Đức'));
      add(byName('Quan Lộc'));
      add(thanPalace);
      break;
    case 'theo-nam':
      add(byName('Mệnh'));
      add(thanPalace);
      break;
  }
  return picked.map((p) => snapshotFromPalace(p, ageByBranch?.[p.branchIndex]));
}

function buildCoreSection(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly thanPalace?: TopicPalaceInput | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly tanBienBirthContext?: TanBienBirthContextV2 | undefined;
  readonly targetYear?: number | undefined;
}): ChapterSubSectionV2 {
  const {
    id,
    palaces,
    allPalaces,
    thanPalace,
    chartMeta,
    chapterEvidence,
    palaceAgeByBranch,
    tanBienBirthContext,
    targetYear,
  } = params;

  const primary = palaces[0];
  const secondary = palaces[1];
  const sentences: string[] = [];

  if (primary) {
    const brLevels = primary.majorStars
      .map((s) => formatBrightnessVi(s.brightness))
      .filter((b): b is string => Boolean(b));
    const brTag = brLevels.length > 0 ? `, độ sáng ${[...new Set(brLevels)].join('/')}` : '';

    if (!primary.voChinhDieu && primary.majorStars.length > 0) {
      const firstStar = primary.majorStars[0]!;
      const secondStar = primary.majorStars[1];
      const t1 = MAJOR_STAR_DOMAIN_TRAITS[firstStar.name]?.[id];
      const t2 = secondStar ? MAJOR_STAR_DOMAIN_TRAITS[secondStar.name]?.[id] : undefined;
      const traitBody = t1 && t2
        ? `${firstStar.name} (${t1.split(',')[0]}) phối hợp ${secondStar!.name} (${t2.split(',')[0]})`
        : t1
          ? `${firstStar.name} gợi ${t1}`
          : `${primary.majorStars.map(formatStarLabel).join(', ')} tạo trục chủ đạo`;
      sentences.push(
        trimClauseToWordBudget(
          `Theo nguyên lý cấu trúc sao Tử Vi Đẩu Số cổ điển tại cung ${primary.palaceName} (${primary.branchVi}${brTag}), ${traitBody}`,
          40,
        ),
      );
    } else if (primary.borrowedMajorStars.length > 0) {
      const firstB = primary.borrowedMajorStars[0]!;
      const trait = MAJOR_STAR_DOMAIN_TRAITS[firstB.name]?.[id];
      sentences.push(
        trimClauseToWordBudget(
          `Theo nguyên lý cấu trúc sao cổ điển, cung ${primary.palaceName} (${primary.branchVi}) là thế Vô Chính Diệu không có chính tinh tọa thủ; sao mượn đối cung ${primary.borrowedMajorStars.map(formatStarLabel).join(', ')} chỉ tham khảo chiếu${trait ? `, gợi ${trait}` : ''}`,
          40,
        ),
      );
    } else {
      sentences.push(
        `Cung ${primary.palaceName} (${primary.branchVi}) là thế Vô Chính Diệu, sắc thái thực tế phụ thuộc vào phụ tinh tọa thủ, Tuần – Triệt và lực chiếu từ đối cung.`,
      );
    }

    const ttNuance = describeTuanTrietNuance(primary);
    const brNuance = describeBrightnessNuance(primary.majorStars);
    if (ttNuance) {
      sentences.push(trimClauseToWordBudget(ttNuance, 26));
    } else if (brNuance) {
      sentences.push(trimClauseToWordBudget(brNuance, 24));
    } else if (primary.trangSinhLabel && TRANG_SINH_CONTEXT_VI[primary.trangSinhLabel]) {
      sentences.push(
        `Vòng Tràng Sinh đóng ${primary.trangSinhLabel} tại ${primary.palaceName}, gợi ${TRANG_SINH_CONTEXT_VI[primary.trangSinhLabel]}.`,
      );
    }
  }

  // Secondary primary palace & companion palaces (always included cleanly!)
  if (id === 'ban-than' && thanPalace) {
    const thanLine = thanPalace.palaceName === 'Mệnh'
      ? `Thân đồng cung Mệnh (${thanPalace.branchVi}) giúp khí chất tiền vận và hành động hậu vận nhất quán.`
      : `Thân cư ${thanPalace.palaceName} (${thanPalace.branchVi}) khiến trọng tâm trung – hậu vận dịch rõ về mảng ${thanPalace.palaceName}.`;
    sentences.push(thanLine);
  }
  if (secondary) {
    const secSnap = snapshotFromPalace(secondary, palaceAgeByBranch?.[secondary.branchIndex]);
    sentences.push(
      trimClauseToWordBudget(`Phối chiếu cùng ${describeSnapshotBrief(secSnap)} để giữ độ cân bằng cho toàn trục`, 24),
    );
  } else {
    const companions = resolveCompanionPalaces(id, allPalaces, thanPalace, chapterEvidence, palaceAgeByBranch)
      .filter((c) => !palaces.some((p) => p.branchIndex === c.branchIndex))
      .slice(0, 2);
    if (companions.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Đặt cạnh các cung liên đới gồm ${companions.map((c) => describeSnapshotBrief(c, false)).join(' và ')} để thấy rõ độ nâng đỡ thực tế`,
          28,
        ),
      );
    }
  }

  // Chart-level structural meta (Mệnh-Cục, Nạp Âm, Âm Dương, Mùa sinh)
  const metaBits: string[] = [];
  if (chartMeta?.napAmVi) metaBits.push(`Bản Mệnh ${chartMeta.napAmVi}`);
  if (chartMeta?.cucNameVi) metaBits.push(chartMeta.cucNameVi);
  if (chartMeta?.menhCucRelationVi) metaBits.push(chartMeta.menhCucRelationVi);
  if (chartMeta?.amDuongLyVi) metaBits.push(chartMeta.amDuongLyVi);
  else if (chartMeta?.yinYangLabelVi) metaBits.push(chartMeta.yinYangLabelVi);
  if (chartMeta?.lunarSeasonVi) metaBits.push(`mùa sinh ${chartMeta.lunarSeasonVi}`);

  if (metaBits.length > 0) {
    const seasonExtra =
      id === 'ban-than' && tanBienBirthContext?.items[0]
        ? ` ${trimClauseToWordBudget(stripRepeatedDisclaimers(tanBienBirthContext.items[0].detailVi), 24)}`
        : '';
    sentences.push(
      trimClauseToWordBudget(
        `Nền cục chung ghi nhận ${metaBits.join(', ')}, tạo sắc thái vận hành riêng biệt cho lá số này`,
        26,
      ) + seasonExtra,
    );
  }

  if (sentences.length === 0) {
    sentences.push(
      'Cấu trúc cung chủ và các cung liên đới được tổng hợp trực tiếp từ vị trí an sao thực tế trên bàn số, tách bạch rõ sao tọa thủ với sao mượn đối cung.',
    );
  }

  return {
    id: `${id}-core`,
    kind: 'core',
    headingVi: getCoreHeading(id, targetYear),
    bodyVi: trimSentenceListToWordBudget(sentences, 138),
  };
}

// ---------------------------------------------------------------------------
// Layer 3: Section 2 — Tam Phương Tứ Chính, Minor Stars, Tứ Hóa & Rules (~130–165w + highlights)
// ---------------------------------------------------------------------------

function buildInteractionsSection(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly silo: ReadingSiloId;
  readonly toanThuNotesVi?: readonly string[] | undefined;
}): ChapterSubSectionV2 {
  const {
    id,
    palaces,
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    chapterEvidence,
    palaceAgeByBranch,
    silo,
    toanThuNotesVi,
  } = params;

  const primary = palaces[0];
  const suppliedTp =
    chapterEvidence?.tamPhuong &&
    primary &&
    chapterEvidence.tamPhuong.focusBranchIndex === primary.branchIndex
      ? chapterEvidence.tamPhuong
      : undefined;
  const tp: ReadingTamPhuongSnapshot | undefined =
    suppliedTp ??
    (primary ? buildTamPhuongFromPalaces(primary, allPalaces, palaceAgeByBranch) : undefined);

  const sentences: string[] = [];
  const highlights: string[] = [];

  if (tp && primary) {
    const axisParts: string[] = [];
    if (tp.opposite) {
      axisParts.push(`đối cung ${describeSnapshotBrief(tp.opposite, false)}`);
    }
    if (tp.triads.length > 0) {
      axisParts.push(`tam hợp ${tp.triads.map((t) => describeSnapshotBrief(t, false)).join(' và ')}`);
    }
    if (axisParts.length > 0) {
      sentences.push(
        ensureSentence(`Tam Phương Tứ Chính của ${primary.palaceName} kết nối ${axisParts.join(', cùng ')}`),
      );
    }

    const catList = tp.catTinhVi.slice(0, 4);
    const satList = tp.satBaiTinhVi.slice(0, 4);
    const sihuaList = tp.sihuaStarsVi.slice(0, 3);
    const sihuaTail = sihuaList.length > 0 ? `; Tứ Hóa bản mệnh ghi nhận ${joinListVi(sihuaList)}` : '';

    if (catList.length > 0 && satList.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Phụ tinh hội chiếu mang thế đan xen giữa cát tinh ${joinListVi(catList)} và sát/bại tinh ${joinListVi(satList)}${sihuaTail}`,
          34,
        ),
      );
      highlights.push(`Cát tinh hội chiếu: ${joinListVi(catList.slice(0, 3))}.`);
      highlights.push(`Sát/bại tinh cần canh chừng: ${joinListVi(satList.slice(0, 3))}.`);
    } else if (catList.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Phụ tinh hội chiếu nghiêng về nâng đỡ nhờ ${joinListVi(catList)}${sihuaTail}`,
          30,
        ),
      );
      highlights.push(`Cát tinh nâng đỡ ${primary.palaceName}: ${joinListVi(catList.slice(0, 3))}.`);
    } else if (satList.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Tam phương nổi rõ nhóm sát/bại tinh ${joinListVi(satList)}${sihuaTail}, nhắc giữ biên độ an toàn khi va chạm`,
          32,
        ),
      );
      highlights.push(`Yếu tố ma sát trên tam phương: ${joinListVi(satList.slice(0, 3))}.`);
    } else if (sihuaList.length > 0) {
      sentences.push(
        ensureSentence(`Trên trục tam phương, Tứ Hóa bản mệnh ghi nhận ${joinListVi(sihuaList)} tạo điểm nhấn trực tiếp`),
      );
      highlights.push(`Tứ Hóa bản mệnh trên trục: ${joinListVi(sihuaList)}.`);
    }
  } else if (primary) {
    const localSnap = snapshotFromPalace(primary, palaceAgeByBranch?.[primary.branchIndex]);
    if (localSnap.catTinhVi.length > 0 || localSnap.satBaiTinhVi.length > 0) {
      const catText = localSnap.catTinhVi.length > 0 ? `cát tinh ${joinListVi(localSnap.catTinhVi.slice(0, 4))}` : '';
      const satText = localSnap.satBaiTinhVi.length > 0 ? `sát/bại tinh ${joinListVi(localSnap.satBaiTinhVi.slice(0, 4))}` : '';
      sentences.push(
        ensureSentence(`Tại cung ${primary.palaceName}, phụ tinh đáng chú ý gồm ${[catText, satText].filter(Boolean).join(' song hành với ')}`),
      );
    }
  }

  // Surface matched Tân Biên rules (direct first, aspect/borrowed clearly distinguished) + flip condition
  if (tuviRules.length > 0 && silo === 'nam-phai') {
    const directRules = tuviRules.filter((r) => !isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const aspectRules = tuviRules.filter((r) => isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const showcase = [...directRules.slice(0, 1), ...aspectRules.slice(0, 1)].slice(0, 2);

    for (const rule of showcase) {
      const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaceNames);
      const structural = isStructuralEvidenceRule(rule);
      const clause = formatRuleClause(rule, borrowed);
      sentences.push(trimClauseToWordBudget(clause, 28));
      if (highlights.length < 3) {
        const labelPrefix = structural
          ? `${rule.term} (${rule.palace})`
          : `${rule.term} (${borrowed ? 'diện chiếu' : 'cư trực tiếp'}, ${rule.palace})`;
        highlights.push(
          trimClauseToWordBudget(`${labelPrefix}: ${cleanRuleMeaning(rule)}`, 16),
        );
      }
    }

    const firstFlip = tuviRules[0]?.flipConditionVi;
    if (firstFlip) {
      const cleanFlip = stripInternalCorpusMarkers(firstFlip)
        .replace(/^Điều kiện làm đổi lời luận:\s*/i, '')
        .split('; ngoài ra,')[0]
        ?.trim();
      if (cleanFlip && cleanFlip.length > 12) {
        const fullFlip = ensureSentence(`Điều kiện đổi hướng: ${lowerFirstVi(cleanFlip)}`);
        if (countWordsVi(fullFlip) <= 42 && !isIncompleteClauseCut(fullFlip)) {
          sentences.push(fullFlip);
        } else {
          const trimmedFlip = trimClauseToWordBudget(fullFlip, 36);
          if (countWordsVi(trimmedFlip) <= 38 && !isIncompleteClauseCut(trimmedFlip)) {
            sentences.push(trimmedFlip);
          }
        }
      }
    }
  } else if (silo !== 'nam-phai') {
    const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
    sentences.push(
      `Với hệ phái ${siloLabel}, tương tác sao được đọc theo đúng độ sáng và Tứ Hóa nội tại của hệ phái, tách biệt hoàn toàn khỏi bộ quy tắc Nam Phái Tân Biên.`,
    );
  } else {
    sentences.push(
      'Vì cung không kích hoạt quy tắc đơn tuyến có sẵn trong Tân Biên, cán cân cát – sát trên tam phương quyết định độ thuận hay ma sát thực tế.',
    );
  }

  // Optional divergent Toàn Thư perspective when explicitly provided
  if (toanThuNotesVi && toanThuNotesVi.length > 0) {
    const cleanNote = stripInternalCorpusMarkers(toanThuNotesVi[0]!);
    if (cleanNote) {
      sentences.push(trimClauseToWordBudget(`Đối chiếu dị bản: ${cleanNote}`, 22));
    }
  }

  // Ensure 2–3 concise chart-specific highlights
  if (highlights.length < 2 && primary) {
    highlights.push(
      primary.voChinhDieu || primary.majorStars.length === 0
        ? `Cung ${primary.palaceName} (${primary.branchVi}) Vô Chính Diệu — xét kỹ phụ tinh và đối cung.`
        : `Chính tinh ${primary.palaceName} (${primary.branchVi}): ${primary.majorStars.map(formatStarLabel).join(', ')}.`,
    );
  }
  if (highlights.length < 2 && tp?.opposite) {
    highlights.push(`Đối cung chiếu về: ${describeSnapshotBrief(tp.opposite, false)}.`);
  }

  return {
    id: `${id}-interactions`,
    kind: 'interactions',
    headingVi: getInteractionsHeading(id),
    bodyVi: trimSentenceListToWordBudget(sentences, 138),
    ...(highlights.length > 0 ? { highlightsVi: highlights.slice(0, 3).map((h) => trimClauseToWordBudget(h, 15)) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Layer 4: Section 3 — Đại Vận 10 năm & Lưu Niên Timing (~90–120 words)
// ---------------------------------------------------------------------------

function describeGeometricRelation(
  targetBranch: number | null | undefined,
  focusBranch: number | undefined,
  subjectLabel: string,
  focusPalaceName: string,
): string {
  if (targetBranch == null || focusBranch === undefined) return '';
  const diff = (((targetBranch - focusBranch) % 12) + 12) % 12;
  if (diff === 0) {
    return `${subjectLabel} nhập thẳng cung ${focusPalaceName}, kích hoạt trực tiếp các sao tọa thủ.`;
  }
  if (diff === 6) {
    return `${subjectLabel} xung chiếu thẳng từ đối cung về ${focusPalaceName}, tạo lực tác động rõ từ ngoại cảnh.`;
  }
  if (diff === 4 || diff === 8) {
    return `${subjectLabel} tạo thế tam hợp với ${focusPalaceName}, cộng hưởng gián tiếp vào tiến độ trục này.`;
  }
  return `${subjectLabel} nằm ngoài trục tam phương của ${focusPalaceName}, ưu tiên nguồn lực sang mảng khác trong khi trục này giữ nhịp nền.`;
}

function findAxisSihuaHits(
  transforms: readonly ReadingSihuaTransformInput[] | undefined,
  focusBranch: number | undefined,
): readonly ReadingSihuaTransformInput[] {
  if (!transforms || transforms.length === 0 || focusBranch === undefined) return [];
  const opp = getXungChieuIndex(focusBranch);
  const [t1, t2] = getTamHopIndices(focusBranch);
  const axis = new Set([focusBranch, opp, t1, t2]);
  return transforms.filter((tr) => tr.branchIndex !== undefined && axis.has(tr.branchIndex));
}

function resolveAuthoritativeTimingBranch(
  timing: ReadingTimingContextInput | undefined,
  key: 'daiHanPalaceBranch' | 'luuNienPalaceBranch' | 'tieuHanPalaceBranch',
  annualFallback: number | null | undefined,
): number | null {
  if (timing && key in timing && timing[key] !== undefined) {
    return timing[key] ?? null;
  }
  return annualFallback ?? null;
}

function buildTimingSection(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly targetYear?: number | undefined;
}): ChapterSubSectionV2 {
  const { id, palaces, allPalaces, annual, timing, palaceAgeByBranch, targetYear } = params;
  const year = timing?.targetYear ?? annual?.targetYear ?? targetYear;
  const focus = palaces[0];
  const sentences: string[] = [];

  const dhBranch = resolveAuthoritativeTimingBranch(timing, 'daiHanPalaceBranch', annual?.activeDaiHanPalaceBranch);
  const lnBranch = resolveAuthoritativeTimingBranch(timing, 'luuNienPalaceBranch', annual?.luuNienPalaceBranch);
  const thBranch = resolveAuthoritativeTimingBranch(timing, 'tieuHanPalaceBranch', annual?.tieuHanPalaceBranch);

  const dhPalace = dhBranch != null ? findPalaceByBranch(allPalaces, dhBranch) : undefined;
  const lnPalace = lnBranch != null ? findPalaceByBranch(allPalaces, lnBranch) : undefined;
  const thPalace = thBranch != null ? findPalaceByBranch(allPalaces, thBranch) : undefined;

  const dhStart = timing?.daiHanStartAge ?? (dhBranch != null ? palaceAgeByBranch?.[dhBranch]?.daiHanStartAge : undefined);
  const dhEnd = timing?.daiHanEndAge ?? (dhBranch != null ? palaceAgeByBranch?.[dhBranch]?.daiHanEndAge : undefined);
  const ageSpan = dhStart !== undefined && dhEnd !== undefined ? ` (${dhStart}–${dhEnd} tuổi Âm)` : '';

  if (dhPalace) {
    const dhStars = !dhPalace.voChinhDieu && dhPalace.majorStars.length > 0
      ? `có ${dhPalace.majorStars.map(formatStarLabel).join(', ')} cư trực tiếp`
      : dhPalace.borrowedMajorStars.length > 0
        ? `Vô Chính Diệu (tham khảo chiếu ${dhPalace.borrowedMajorStars.map(formatStarLabel).join(', ')})`
        : 'Vô Chính Diệu';
    sentences.push(
      `Đại Vận 10 năm hiện hành${ageSpan} đóng tại cung ${dhPalace.palaceName} chi ${dhPalace.branchVi}, ${dhStars}.`,
    );
    if (focus && id !== 'theo-nam') {
      const rel = describeGeometricRelation(dhPalace.branchIndex, focus.branchIndex, 'Vòng Đại Vận này', focus.palaceName);
      if (rel) sentences.push(rel);
    }
  } else if (timing?.daiHanPalaceName && timing?.daiHanBranchVi) {
    sentences.push(
      `Đại Vận 10 năm hiện hành${ageSpan} vận hành qua cung ${timing.daiHanPalaceName} tại chi ${timing.daiHanBranchVi}, đặt khung định hướng dài hạn cho toàn bộ biến động thường niên.`,
    );
  }

  const yearTag = year
    ? `năm ${year}${timing?.yearCanChiVi ? ` (${timing.yearCanChiVi})` : annual?.yearCanChiVi ? ` (${annual.yearCanChiVi})` : ''}${timing?.nominalAge ? `, ${timing.nominalAge} tuổi Âm` : ''}`
    : 'năm đang xét';

  if (lnPalace || thPalace) {
    const lnPart = lnPalace ? `Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})` : '';
    const thPart = thPalace
      ? thPalace.branchIndex === lnPalace?.branchIndex
        ? `trùng cung Tiểu Hạn tại ${thPalace.branchVi}`
        : `Tiểu Hạn đi qua cung ${thPalace.palaceName} (${thPalace.branchVi})`
      : '';
    sentences.push(
      ensureSentence(`Trong ${yearTag}, ${[lnPart, thPart].filter(Boolean).join(', ')}`),
    );
    if (focus && id !== 'theo-nam' && lnPalace) {
      const lnRel = describeGeometricRelation(lnPalace.branchIndex, focus.branchIndex, `Lưu Niên ${year ?? ''}`.trim(), focus.palaceName);
      if (lnRel) sentences.push(lnRel);
    }
  }

  // Đại Hạn & Lưu Niên Tứ Hóa interactions
  const dhHits = findAxisSihuaHits(timing?.daiHanSihua, focus?.branchIndex);
  const lnHits = findAxisSihuaHits(timing?.luuNienSihua, focus?.branchIndex);
  const sihuaNotes: string[] = [];
  if (dhHits.length > 0) {
    sihuaNotes.push(
      `Tứ Hóa Đại Hạn chiếu trục gồm ${dhHits.slice(0, 2).map((t) => `${t.transformVi} (${t.starName}${t.palaceName ? ` tại ${t.palaceName}` : ''})`).join(', ')}`,
    );
  } else if (timing?.daiHanSihua && timing.daiHanSihua.length > 0 && id === 'theo-nam') {
    const loc = timing.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
    const ky = timing.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
    const pair = [loc, ky].filter((x): x is ReadingSihuaTransformInput => Boolean(x));
    if (pair.length > 0) {
      sihuaNotes.push(
        `Tứ Hóa Đại Hạn nhấn vào ${pair.map((t) => `${t.transformVi} tại ${t.palaceName ?? t.branchVi ?? t.starName} (${t.starName})`).join(' và ')}`,
      );
    }
  }
  if (lnHits.length > 0) {
    sihuaNotes.push(
      `Tứ Hóa Lưu Niên ${year ?? ''} chạm trục tại ${lnHits.slice(0, 2).map((t) => `${t.transformVi} (${t.starName}${t.palaceName ? ` ở ${t.palaceName}` : ''})`).join(', ')}`,
    );
  } else if (timing?.luuNienSihua && timing.luuNienSihua.length > 0) {
    const lnLoc = timing.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
    const lnKy = timing.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
    const pair = [lnLoc, lnKy].filter((x): x is ReadingSihuaTransformInput => Boolean(x));
    if (pair.length > 0) {
      sihuaNotes.push(
        `Tứ Hóa Lưu Niên ${year ?? ''} định vị ${pair.map((t) => `${t.transformVi} (${t.starName}${t.palaceName ? ` ở ${t.palaceName}` : ''})`).join(' và ')}`,
      );
    }
  }
  if (sihuaNotes.length > 0) {
    sentences.push(ensureSentence(sihuaNotes.join('; đồng thời ')));
  }

  if (timing?.activeBaziDaiVanVi) {
    sentences.push(
      ensureSentence(`Song hành bên hệ Bát Tự, Đại Vận hiện hành mang khí ${timing.activeBaziDaiVanVi}, bổ sung mốc đối chiếu nhịp tiến – giữ cho chặng này`),
    );
  }

  if (sentences.length === 0) {
    sentences.push(
      `Khi đọc vận trình ${yearTag}, nguyên tắc cốt lõi là lấy khung Đại Hạn 10 năm làm nền dài hạn rồi mới soi chiếu mức kích hoạt thực tế của Lưu Niên và Tiểu Hạn lên trục ${focus ? focus.palaceName : 'đang xét'}.`,
    );
  }

  return {
    id: `${id}-timing`,
    kind: 'timing',
    headingVi: year ? `Nhịp Đại Vận 10 năm & Lưu Niên năm ${year}` : 'Nhịp Đại Vận 10 năm & Lưu Niên',
    bodyVi: trimSentenceListToWordBudget(sentences, 95),
  };
}

// ---------------------------------------------------------------------------
// Layer 6: Practical Implication & Chart-Grounded Guidance Bullets
// ---------------------------------------------------------------------------

function buildFallbackPracticalByChapter(
  id: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  hasTuViRules: boolean,
  hasBaziBlock: boolean,
  silo: ReadingSiloId,
  targetYear?: number,
): string {
  const anchor = palaces[0] ? `cung ${palaceLabelShort(palaces[0])}` : 'mục này';
  const markNote = palaces[0] && (palaces[0].tuanTrung || palaces[0].trietLo)
    ? ` Do ${anchor} có ${[palaces[0].tuanTrung ? 'Tuần Trung' : '', palaces[0].trietLo ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ')} án ngữ, tốc độ triển khai ưu tiên nhịp chắc từng chặng thay vì đốt cháy giai đoạn.`
    : '';
  if (silo !== 'nam-phai') {
    const siloName = silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
    return hasBaziBlock
      ? `Khi ứng dụng theo ${siloName}, ưu tiên bám sát cấu trúc sao trực tiếp tại ${anchor} song song với tín hiệu Bát Tự độc lập để giữ mốc kiểm chứng rõ ràng.${markNote}`
      : `Khi ứng dụng theo ${siloName}, ưu tiên bám sát cấu trúc sao trực tiếp tại ${anchor} và tam phương tứ chính trên bàn số để giữ mốc rà soát thực tế thay vì gộp quy tắc khác hệ phái.${markNote}`;
  }
  if (!hasTuViRules) {
    return hasBaziBlock
      ? `Vì ${anchor} hiện không kích hoạt quy tắc đơn tuyến của Tân Biên, có thể lấy tín hiệu Bát Tự độc lập làm trục tham khảo thực tế song song với thế sao trực tiếp tại cung.${markNote}`
      : `Vì ${anchor} hiện không kích hoạt quy tắc đơn tuyến của Tân Biên, ưu tiên đối chiếu trực tiếp thế chính tinh, độ sáng và phụ tinh tại ${anchor} theo bối cảnh thực tế trước khi chốt quyết định lớn.${markNote}`;
  }
  switch (id) {
    case 'ban-than':
      return `Đối chiếu đồng thời nền khí chất tại ${anchor} với trải nghiệm ra quyết định thực tế để phát huy đúng sở trường và chủ động điều tiết điểm dễ quá tải.${markNote}`;
    case 'nghe':
      return `Ưu tiên rà soát môi trường làm việc, phân định rõ vai trò và đặt mốc kiểm chứng tiến độ theo từng chặng để tận dụng thế mạnh tại ${anchor} mà vẫn giữ biên độ an toàn.${markNote}`;
    case 'tai-dien':
      return `Tách bạch dòng tiền vận hành với quỹ dự phòng và kế hoạch tích lũy dài hạn, đặc biệt khi cân nhắc các cam kết tài chính hoặc nhà đất lớn gắn với ${anchor}.${markNote}`;
    case 'tinh-cam':
      return `Chủ động trao đổi thẳng thắn về kỳ vọng chung và cách xử lý khác biệt trong sinh hoạt hằng ngày thay vì để các mâu thuẫn nhỏ tích tụ kéo dài tại ${anchor}.${markNote}`;
    case 'theo-nam':
      return `Trong năm ${targetYear ?? 'đang xét'}, phân bổ nguồn lực theo đúng trọng tâm cung nhập hạn tại ${anchor}, ưu tiên củng cố việc cốt lõi trước khi mở rộng bước ngoặt khó đảo ngược.${markNote}`;
    default:
      return `Dùng các tín hiệu tại ${anchor} làm điểm đối chiếu thực tế theo từng giai đoạn, giữ sự linh hoạt khi bối cảnh thay đổi.${markNote}`;
  }
}

function palaceLabelShort(palace: TopicPalaceInput): string {
  return `${palace.palaceName} (${palace.branchVi})`;
}

function buildPracticalAndGuidance(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
}): {
  readonly practicalImplicationVi: string;
  readonly guidanceBulletsVi: readonly string[];
} {
  const { id, palaces, tuviRules, baziBlock, silo, targetYear, chapterEvidence, timing } = params;
  const primary = palaces[0];

  // Counterfactual-isolated practicalImplicationVi: derives ONLY from tuviRules, primary palaces, baziBlock, silo, targetYear
  const ruleCues = tuviRules
    .map((r) => (r.practicalCueVi ? stripRepeatedDisclaimers(r.practicalCueVi) : ''))
    .filter((c) => c.length > 15);
  const uniqueCues: string[] = [];
  for (const cue of ruleCues) {
    if (!uniqueCues.includes(cue)) uniqueCues.push(cue);
    if (uniqueCues.length >= 2) break;
  }

  const practicalSentences: string[] = [];
  if (uniqueCues.length > 0) {
    practicalSentences.push(...uniqueCues);
  } else {
    practicalSentences.push(
      buildFallbackPracticalByChapter(id, palaces, tuviRules.length > 0, Boolean(baziBlock), silo, targetYear),
    );
  }

  // Add chart-specific primary star / Tuần-Triệt practical lens (still isolated to primary palace)
  if (primary && uniqueCues.length > 0) {
    if (primary.tuanTrung || primary.trietLo) {
      const marks = [primary.tuanTrung ? 'Tuần Trung' : '', primary.trietLo ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ');
      practicalSentences.push(
        `Vì ${palaceLabelShort(primary)} có ${marks} án ngữ, giữ nhịp triển khai từng bước có kiểm chứng sẽ giúp hóa giải độ trễ ban đầu hiệu quả hơn là tăng tốc vội.`,
      );
    } else if (primary.voChinhDieu || primary.majorStars.length === 0) {
      practicalSentences.push(
        `Với thế Vô Chính Diệu tại ${palaceLabelShort(primary)}, việc chọn đúng môi trường và đối tác đồng hành đóng vai trò tạo điểm neo ổn định thay vì tự gồng một mình.`,
      );
    }
  }

  // Counterfactual-isolated practicalImplicationVi: derives ONLY from tuviRules, primary palaces, silo, targetYear
  // (baziBlock.practicalShiftVi is already displayed in full inside baziBlock, so avoid verbatim duplication!)
  const practicalImplicationVi = trimSentenceListToWordBudget(practicalSentences, 72);

  const stripStarMeta = (label: string): string =>
    label
      .replace(/\s*\[[^\]]*\]/g, '')
      .replace(/\s*\([^)]*\)/g, '')
      .trim();

  // Build 3 concrete, domain-tailored, chart-grounded guidanceBulletsVi (ZERO 'nên làm' / 'nên tránh', ZERO mid-sentence truncation)
  const bullets: string[] = [];
  if (primary) {
    const isVcd = primary.voChinhDieu || primary.majorStars.length === 0;
    const starNames = primary.majorStars.map((s) => s.name).join(' – ');
    if (isVcd) {
      const vcdDomainHint =
        id === 'ban-than'
          ? 'chọn môi trường kỷ luật và người đồng hành vững vàng để tạo điểm neo ổn định'
          : id === 'nghe'
            ? 'ưu tiên tổ chức có quy trình minh bạch và vai trò rõ ràng thay vì đơn độc tự xoay xở'
            : id === 'tai-dien'
              ? 'thiết lập quy tắc quản trị dòng tiền cố định và giữ quỹ dự phòng thanh khoản rõ ràng'
              : id === 'tinh-cam'
                ? 'nuôi dưỡng sự lắng nghe và thống nhất nguyên tắc sinh hoạt chung từ sớm'
                : 'bám sát trục đối cung chiếu về và giữ nhịp linh hoạt trước biến động trong năm';
      bullets.push(
        `Vì ${palaceLabelShort(primary)} Vô Chính Diệu, chủ động ${vcdDomainHint}.`,
      );
    } else {
      const starDomainHint =
        id === 'ban-than'
          ? 'rèn sở trường cốt lõi và điều tiết phản ứng khi gặp áp lực'
          : id === 'nghe'
            ? 'tạo lợi thế chuyên môn thay vì dàn trải nhiều hướng thiếu chiều sâu'
            : id === 'tai-dien'
              ? 'định hình chiến lược tích lũy tài sản và kiểm soát biên độ rủi ro'
              : id === 'tinh-cam'
                ? 'giữ nhịp thấu hiểu, dung hòa kỳ vọng và tôn trọng không gian riêng'
                : 'xác lập trọng tâm hành động của năm và phân kỳ nguồn lực hợp lý';
      bullets.push(`Phát huy thế ${starNames} tại ${palaceLabelShort(primary)} để ${starDomainHint}.`);
    }
  } else if (uniqueCues[1]) {
    bullets.push(trimClauseToWordBudget(uniqueCues[1], 24));
  }

  const tpSatRaw =
    chapterEvidence?.tamPhuong &&
    primary &&
    chapterEvidence.tamPhuong.focusBranchIndex === primary.branchIndex
      ? chapterEvidence.tamPhuong.satBaiTinhVi
      : [];
  const tpSatNames = [...new Set(tpSatRaw.map(stripStarMeta).filter(Boolean))].slice(0, 3);
  const firstFlip = tuviRules[0]?.flipConditionVi
    ? stripInternalCorpusMarkers(tuviRules[0].flipConditionVi)
        .replace(/^Điều kiện làm đổi lời luận:\s*/i, '')
        .split('; ngoài ra,')[0]
        ?.trim()
    : '';
  if (tpSatNames.length > 0) {
    const satListText = joinListVi(tpSatNames);
    const satDomainAction =
      id === 'ban-than'
        ? `giữ tâm thế tỉnh táo và kiểm chứng thông tin trước áp lực từ ${satListText}`
        : id === 'nghe'
          ? `rà soát kỹ tiêu chí công việc và cam kết phối hợp trước ma sát từ ${satListText}`
          : id === 'tai-dien'
            ? `khóa chặt quỹ dự phòng và kiểm tra điều khoản giao dịch trước biến động từ ${satListText}`
            : id === 'tinh-cam'
              ? `giảm tranh luận gay gắt và giải tỏa hiểu lầm sớm trước tác động từ ${satListText}`
              : `dành biên độ dự phòng cho các mốc biến động khi ${satListText} hội chiếu trục hạn`;
    bullets.push(ensureSentence(`Chủ động ${satDomainAction}`));
  } else if (firstFlip && firstFlip.length > 12 && !isIncompleteClauseCut(ensureSentence(firstFlip))) {
    const flipBullet = ensureSentence(`Theo sát điều kiện đổi chiều: ${lowerFirstVi(firstFlip)}`);
    if (countWordsVi(flipBullet) <= 30) {
      bullets.push(flipBullet);
    }
  } else if (primary && (primary.tuanTrung || primary.trietLo)) {
    bullets.push(
      `Chia kế hoạch tại trục ${primary.palaceName} thành từng chặng có mốc kiểm chứng để đi qua nhịp tiết chế Tuần – Triệt.`,
    );
  }

  if (timing?.daiHanPalaceName && targetYear) {
    const dhName = timing.daiHanPalaceName;
    const timingBullet =
      id === 'ban-than'
        ? `Cân chỉnh mục tiêu cá nhân năm ${targetYear} hài hòa giữa nền Đại Vận cung ${dhName} và chiều phát triển hậu vận.`
        : id === 'nghe'
          ? `Sắp xếp ưu tiên sự nghiệp năm ${targetYear} theo nhịp Đại Vận cung ${dhName}, củng cố vị thế lõi trước khi mở rộng.`
          : id === 'tai-dien'
            ? `Phân bổ dòng tiền và kế hoạch tích sản năm ${targetYear} trong biên độ an toàn của Đại Vận cung ${dhName}.`
            : id === 'tinh-cam'
              ? `Chủ động điều hòa thời gian cho gia đạo trong năm ${targetYear} khi Đại Vận đang dồn lực vào trục cung ${dhName}.`
              : `Rà soát tiến độ từng quý năm ${targetYear} trên nền Đại Vận cung ${dhName}, ưu tiên dứt điểm việc cốt lõi trước khi đổi hướng.`;
    bullets.push(timingBullet);
  } else if (baziBlock && baziBlock.practicalShiftVi) {
    bullets.push(trimClauseToWordBudget(baziBlock.practicalShiftVi, 26));
  }

  // Fallback 3rd bullet grounded in chapter axis if < 3
  if (bullets.length < 3) {
    const fallbackBullet =
      id === 'ban-than'
        ? 'Định kỳ đối chiếu thế mạnh bẩm sinh tại cung Mệnh với hướng phát triển trung vận của cung Thân.'
        : id === 'nghe'
          ? 'Thiết lập tiêu chí đánh giá công việc rõ ràng và ưu tiên chiều sâu chuyên môn trước khi mở rộng phạm vi.'
          : id === 'tai-dien'
            ? 'Tách riêng quỹ dự phòng an toàn với vốn luân chuyển, kiểm tra thanh khoản trước mọi cam kết tài sản lớn.'
            : id === 'tinh-cam'
              ? 'Duy trì trao đổi thẳng thắn, tôn trọng ranh giới cá nhân và thống nhất cách xử lý bất đồng từ sớm.'
              : `Giữ kỷ luật rà soát kế hoạch theo từng quý năm ${targetYear ?? 'đang xét'}, hoàn tất việc lõi trước khi đổi hướng.`;
    bullets.push(fallbackBullet);
  }

  return {
    practicalImplicationVi,
    guidanceBulletsVi: bullets.slice(0, 3).map((b) => ensureSentence(b)),
  };
}

// ---------------------------------------------------------------------------
// Public Composer API — Core 5 Chapters
// ---------------------------------------------------------------------------

export interface ComposeChapterParams {
  readonly id: ReadingChapterId;
  readonly titleVi: string;
  readonly packet: ReadingEvidencePacket;
  readonly supportingExcerpts: readonly SourceExcerpt[];
  readonly palaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
  readonly allPalaces?: readonly TopicPalaceInput[] | undefined;
  readonly thanPalace?: TopicPalaceInput | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly bazi?: TopicBaziInput | undefined;
  readonly tanBienBirthContext?: TanBienBirthContextV2 | undefined;
  readonly toanThuNotesVi?: readonly string[] | undefined;
}

export function composeChapterFromPacket(params: ComposeChapterParams): ChapterDocumentV2 {
  const {
    id,
    titleVi,
    packet,
    supportingExcerpts,
    palaces,
    primaryPalaceNames,
    silo,
    targetYear,
    allPalaces = [],
    thanPalace,
    chartMeta,
    annual,
    timing,
    chapterEvidence,
    palaceAgeByBranch,
    tanBienBirthContext,
    toanThuNotesVi,
  } = params;

  const domainId: CoreChapterDomain = id === 'tat-ach' ? 'ban-than' : id;

  const tuviRules = sortRulesByPriority(
    packet.matchedRules.filter((r) => r.system === 'tuvi-nam-phai'),
    primaryPalaceNames,
  );
  const baziBlock = buildBaziBlockFromPacket(packet);

  // Keep provenance lean so bundle wire size stays safely under 242 KB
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
            summaryVi: trimClauseToWordBudget(baziBlock.summaryVi, 55),
            flipConditionVi: baziBlock.flipConditionVi,
            ...(baziBlock.dieuHauSourceVi ? { dieuHauSourceVi: baziBlock.dieuHauSourceVi } : {}),
          },
        }
      : {}),
    supportingExcerpts: cleanExcerpts,
  };

  const leadParagraphVi = buildLeadParagraph({
    id: domainId,
    packet,
    palaces,
    primaryPalaceNames,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
  });

  // Dynamic prose budget cushion when independent Bát Tự block is unusually verbose (>190w)
  // so every chapter remains strictly <= 840w while keeping Bát Tự sentences completely unchopped.
  const baziWords = baziBlock
    ? countWordsVi(baziBlock.summaryVi) +
      (baziBlock.comparisonSummaryVi ? countWordsVi(baziBlock.comparisonSummaryVi) : 0) +
      countWordsVi(baziBlock.practicalShiftVi) +
      (baziBlock.dieuHauNoteVi && baziBlock.dieuHauNoteVi !== baziBlock.summaryVi
        ? countWordsVi(baziBlock.dieuHauNoteVi)
        : 0)
    : 0;
  const trimForLongBazi = baziWords > 190;

  const coreSectionRaw = buildCoreSection({
    id: domainId,
    palaces,
    allPalaces,
    thanPalace,
    chartMeta,
    chapterEvidence,
    palaceAgeByBranch,
    tanBienBirthContext,
    targetYear,
  });
  const coreSection: ChapterSubSectionV2 = trimForLongBazi
    ? { ...coreSectionRaw, bodyVi: trimSentenceListToWordBudget(coreSectionRaw.bodyVi.split(/(?<=[.!?])\s+/), 115) }
    : coreSectionRaw;

  const interactionsSectionRaw = buildInteractionsSection({
    id: domainId,
    palaces,
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    chapterEvidence,
    palaceAgeByBranch,
    silo,
    toanThuNotesVi,
  });
  const interactionsSection: ChapterSubSectionV2 = trimForLongBazi
    ? { ...interactionsSectionRaw, bodyVi: trimSentenceListToWordBudget(interactionsSectionRaw.bodyVi.split(/(?<=[.!?])\s+/), 120) }
    : interactionsSectionRaw;

  const timingSectionRaw = buildTimingSection({
    id: domainId,
    palaces,
    allPalaces,
    annual,
    timing,
    palaceAgeByBranch,
    targetYear,
  });
  const timingSection: ChapterSubSectionV2 = trimForLongBazi
    ? { ...timingSectionRaw, bodyVi: trimSentenceListToWordBudget(timingSectionRaw.bodyVi.split(/(?<=[.!?])\s+/), 85) }
    : timingSectionRaw;

  const sections: readonly ChapterSubSectionV2[] = [
    coreSection,
    interactionsSection,
    timingSection,
  ];

  const { practicalImplicationVi, guidanceBulletsVi } = buildPracticalAndGuidance({
    id: domainId,
    palaces,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
    chapterEvidence,
    timing,
  });

  const hasStructuralFallback = palaces.length > 0 || silo !== 'nam-phai';
  const abstentionVi =
    tuviRules.length === 0 && !baziBlock && !hasStructuralFallback
      ? (packet.uncertainty.abstentionReasonVi ??
        `Chưa có đủ dữ kiện nguồn đã đối chiếu cho ${titleVi} ở lá số này.`)
      : undefined;

  const wordCount = computeChapterWordCount({
    leadParagraphVi,
    sections,
    baziBlock,
    practicalImplicationVi,
    guidanceBulletsVi,
    abstentionVi,
  });

  return {
    id,
    titleVi,
    topic: packet.topic,
    hasTuViRules: tuviRules.length > 0,
    hasBaziCrossCheck: Boolean(baziBlock),
    leadParagraphVi,
    sections,
    practicalImplicationVi,
    guidanceBulletsVi,
    ...(baziBlock ? { baziBlock } : {}),
    ...(abstentionVi ? { abstentionVi } : {}),
    provenance,
    packetHash: computePacketHash(packet),
    wordCount,
    readingMinutes: computeReadingMinutes(wordCount),
  };
}

// ---------------------------------------------------------------------------
// Public Composer API — Cultural-Only Tật Ách Chapter (~380–520 words)
// ZERO medical diagnosis, ZERO organ-disease claims, ZERO II.11.* rules!
// ---------------------------------------------------------------------------

export interface ComposeTatAchParams {
  readonly palace: TopicPalaceInput | undefined;
  readonly allPalaces?: readonly TopicPalaceInput[] | undefined;
  readonly silo: ReadingSiloId;
  readonly targetYear?: number | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly dieuHau?: CungThongDieuHauResult | undefined;
  readonly culturalScopeNoteVi?: string | undefined;
}

const SEASONAL_RHYTHM_VI: Readonly<Record<string, string>> = {
  Xuân: 'Mùa Xuân mang khí Mộc sinh phát, nhịp sinh hoạt phù hợp việc vận động nhẹ ngoài trời vào buổi sáng, giãn cơ đều đặn và giữ giờ ngủ ổn định để không bị cuốn theo cường độ khởi đầu quá nhanh.',
  Hạ: 'Mùa Hạ mang khí Hỏa vượng và dễ tiêu hao sức bền khi làm việc liên tục, nhịp sinh hoạt ưu tiên phân bổ quãng nghỉ giữa ngày, bổ sung nước đầy đủ và hạ nhiệt lịch trình vào cuối buổi chiều.',
  Thu: 'Mùa Thu mang khí Kim thu liễm, nhịp sinh hoạt thuận cho việc tối giản lịch trình, duy trì thói quen hít thở sâu, đi ngủ đúng giờ và giảm áp lực đa nhiệm kéo dài.',
  Đông: 'Mùa Đông mang khí Thủy tàng trữ, nhịp sinh hoạt ưu tiên giữ ấm không gian sống, tiết kiệm năng lượng vào buổi tối và dành thời gian phục hồi sâu hơn giữa các chu kỳ bận rộn.',
};

export function composeTatAchChapter(params: ComposeTatAchParams): ChapterDocumentV2 {
  const {
    palace,
    allPalaces = [],
    silo,
    targetYear,
    chartMeta,
    annual,
    timing,
    chapterEvidence,
    palaceAgeByBranch,
    dieuHau,
    culturalScopeNoteVi = DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
  } = params;

  const year = timing?.targetYear ?? annual?.targetYear ?? targetYear;

  const factual = describeHealthCulturalFacts(palace) ??
    'Cung Tật Ách được ghi nhận theo đúng vị trí trên lá số; hệ thống giữ nguyên ranh giới tham khảo văn hóa.';
  const marks = palace
    ? [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
    : [];
  const markDetail = marks.length > 0
    ? ` Cung hiện có ${marks.join(' và ')} án ngữ trên bàn số.`
    : '';
  const siloNote = silo !== 'nam-phai'
    ? ` Vị trí sao tại đây lấy theo phép an sao của hệ phái ${silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh'}.`
    : '';
  const climateBridge = dieuHau
    ? ' Ở khía cạnh sắp xếp sinh hoạt hằng ngày, phần bên dưới kết hợp dữ kiện vị trí sao với gợi ý Điều Hậu theo mùa sinh từ Cùng Thông Bảo Giám để tham khảo nhịp nghỉ ngơi.'
    : ' Để giữ sự cân bằng đời sống hằng ngày, trọng tâm nằm ở việc quan sát nhịp làm việc, giấc ngủ và khoảng nghỉ hồi phục thực tế.';

  const leadParagraphVi = trimSentenceListToWordBudget(
    [`${factual}${markDetail}${siloNote}`, climateBridge],
    85,
  );

  // Section 1: Factual Tật Ách + Tam Phương Tứ Chính (Phụ Mẫu, Huynh Đệ, Điền Trạch)
  const suppliedTatTp =
    chapterEvidence?.tamPhuong &&
    palace &&
    chapterEvidence.tamPhuong.focusBranchIndex === palace.branchIndex
      ? chapterEvidence.tamPhuong
      : undefined;
  const tp: ReadingTamPhuongSnapshot | undefined =
    suppliedTatTp ??
    (palace ? buildTamPhuongFromPalaces(palace, allPalaces, palaceAgeByBranch) : undefined);

  const coreSentences: string[] = [];
  if (palace) {
    const localSnap = snapshotFromPalace(palace, palaceAgeByBranch?.[palace.branchIndex]);
    coreSentences.push(
      `Trên phương diện an sao thuần túy, ${describeSnapshotBrief(localSnap)} tạo thành điểm neo dữ kiện của mục này.`,
    );
    if (tp) {
      const axisBits: string[] = [];
      if (tp.opposite) axisBits.push(`đối cung ${describeSnapshotBrief(tp.opposite, false)}`);
      if (tp.triads.length > 0) {
        axisBits.push(`tam hợp ${tp.triads.map((t) => describeSnapshotBrief(t, false)).join(' và ')}`);
      }
      if (axisBits.length > 0) {
        coreSentences.push(
          ensureSentence(`Trục Tam Phương Tứ Chính của cung Tật Ách liên kết với ${axisBits.join('; ')}`),
        );
      }
      const cat = tp.catTinhVi.slice(0, 4);
      const sat = tp.satBaiTinhVi.slice(0, 4);
      if (cat.length > 0 || sat.length > 0) {
        coreSentences.push(
          ensureSentence(
            `Các phụ tinh hiện diện trên trục gồm ${[cat.length > 0 ? `nhóm cát tinh ${joinListVi(cat)}` : '', sat.length > 0 ? `nhóm sao tạo áp lực nhịp độ ${joinListVi(sat)}` : ''].filter(Boolean).join(' song hành với ')}, chỉ dùng làm dữ kiện cấu trúc văn hóa`,
          ),
        );
      }
    }
  } else {
    coreSentences.push(
      'Cung Tật Ách cùng trục Tam Phương Tứ Chính (Phụ Mẫu, Huynh Đệ, Điền Trạch) được ghi nhận theo đúng vị trí an sao trên bàn số mà không gán ghép bất kỳ quy nạp y khoa nào.',
    );
  }

  const coreSection: ChapterSubSectionV2 = {
    id: 'tat-ach-core',
    kind: 'core',
    headingVi: 'Vị trí cung Tật Ách & Tam Phương Tứ Chính',
    bodyVi: trimSentenceListToWordBudget(coreSentences, 82),
  };

  // Section 2: Five-Element seasonal & Điều Hậu lifestyle rhythm balance
  const rhythmSentences: string[] = [];
  const rhythmHighlights: string[] = [];
  const season = chartMeta?.lunarSeasonVi;
  if (season && SEASONAL_RHYTHM_VI[season]) {
    rhythmSentences.push(SEASONAL_RHYTHM_VI[season]!);
    rhythmHighlights.push(`Nhịp mùa sinh ${season}: cân đối cường độ sinh hoạt theo khí hậu tự nhiên.`);
  }
  if (chartMeta?.napAmVi || chartMeta?.cucNameVi) {
    const metaDesc = [chartMeta.napAmVi ? `Bản Mệnh ${chartMeta.napAmVi}` : '', chartMeta.cucNameVi ?? '']
      .filter(Boolean)
      .join(' phối hợp ');
    rhythmSentences.push(
      `Trong truyền thống ngũ hành văn hóa, nền ${metaDesc} nhắc giữ sự điều hòa giữa cường độ dồn sức và khoảng nghỉ tái tạo để nhịp sống không rơi vào thái cực căng thẳng kéo dài.`,
    );
  }
  if (dieuHau) {
    rhythmSentences.push(
      'Gợi ý Điều Hậu từ Cùng Thông Bảo Giám mang ý nghĩa cân bằng khí hậu môi trường sống và phân bổ giờ giấc làm việc – nghỉ ngơi, hoàn toàn tách biệt với lĩnh vực y tế.',
    );
    if (dieuHau.primaryStemsVi.length > 0) {
      rhythmHighlights.push(
        `Điều Hậu tham khảo (Cùng Thông Bảo Giám): ưu tiên khí ${joinListVi(dieuHau.primaryStemsVi.slice(0, 3))} để giữ nhịp cân bằng.`,
      );
    }
  } else {
    rhythmSentences.push(
      'Khi chưa cần viện dẫn bảng Điều Hậu chi tiết, nguyên tắc nền tảng vẫn là duy trì giờ ngủ đều, xen kẽ vận động nhẹ và chủ động giảm tải khi lịch công việc dày đặc.',
    );
  }
  if (rhythmHighlights.length < 2) {
    rhythmHighlights.push('Ranh giới nghiêm ngặt: chỉ tham khảo nhịp sống văn hóa, không suy diễn thể trạng.');
  }

  const climateSection: ChapterSubSectionV2 = {
    id: 'tat-ach-climate',
    kind: 'interactions',
    headingVi: 'Cân bằng ngũ hành mùa sinh & Nhịp Điều Hậu',
    bodyVi: trimSentenceListToWordBudget(rhythmSentences, 80),
    highlightsVi: rhythmHighlights.slice(0, 2),
  };

  // Section 3: Đại Vận / Lưu Niên pacing cue (purely workload & rest cadence)
  const timingSentences: string[] = [];
  const dhBranch = resolveAuthoritativeTimingBranch(timing, 'daiHanPalaceBranch', annual?.activeDaiHanPalaceBranch);
  const lnBranch = resolveAuthoritativeTimingBranch(timing, 'luuNienPalaceBranch', annual?.luuNienPalaceBranch);
  const dhPalace = dhBranch != null ? findPalaceByBranch(allPalaces, dhBranch) : undefined;
  const lnPalace = lnBranch != null ? findPalaceByBranch(allPalaces, lnBranch) : undefined;
  const dhStart = timing?.daiHanStartAge ?? (dhBranch != null ? palaceAgeByBranch?.[dhBranch]?.daiHanStartAge : undefined);
  const dhEnd = timing?.daiHanEndAge ?? (dhBranch != null ? palaceAgeByBranch?.[dhBranch]?.daiHanEndAge : undefined);
  const ageSpan = dhStart !== undefined && dhEnd !== undefined ? ` (${dhStart}–${dhEnd} tuổi Âm)` : '';

  if (dhPalace && lnPalace && year) {
    timingSentences.push(
      `Trong năm ${year}, Đại Vận${ageSpan} đi qua cung ${dhPalace.palaceName} (${dhPalace.branchVi}) còn Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi}).`,
    );
    if (palace) {
      const oppIdx = getXungChieuIndex(palace.branchIndex);
      const hitsAxis =
        dhPalace.branchIndex === palace.branchIndex ||
        dhPalace.branchIndex === oppIdx ||
        lnPalace.branchIndex === palace.branchIndex ||
        lnPalace.branchIndex === oppIdx;
      timingSentences.push(
        hitsAxis
          ? `Vì nhịp vận năm ${year} chạm trục Tật Ách – Phụ Mẫu, đây là mốc nhắc chủ động phân kỳ khối lượng công việc, giữ giờ nghỉ ngơi đều đặn và giảm dồn tải kéo dài.`
          : `Nhịp vận năm ${year} dồn trọng tâm sang trục ${lnPalace.palaceName}, do đó giữ thói quen sinh hoạt đều đặn sẽ giúp duy trì sức bền ổn định cho các mục tiêu chính trong năm.`,
      );
    }
  } else {
    timingSentences.push(
      `Theo nhịp Đại Vận và Lưu Niên${year ? ` năm ${year}` : ''}, việc chủ động điều chỉnh cường độ làm việc theo từng quý và duy trì thời gian nghỉ hồi phục đóng vai trò nền tảng để giữ nhịp sống bền bỉ.`,
    );
  }

  const timingSection: ChapterSubSectionV2 = {
    id: 'tat-ach-timing',
    kind: 'timing',
    headingVi: year ? `Nhịp Đại Vận & Lưu Niên điều tiết năm ${year}` : 'Nhịp Đại Vận & Lưu Niên điều tiết',
    bodyVi: trimSentenceListToWordBudget(timingSentences, 68),
  };

  const sections: readonly ChapterSubSectionV2[] = [coreSection, climateSection, timingSection];

  const cleanDieuHauSummary = dieuHau
    ? trimClauseToWordBudget(stripInternalCorpusMarkers(dieuHau.summaryVi), 55)
    : undefined;
  const cleanDieuHauSource = dieuHau ? stripInternalCorpusMarkers(dieuHau.sourceVi) : undefined;
  const baziBlock: ChapterBaziBlockV2 | undefined = dieuHau && cleanDieuHauSummary && cleanDieuHauSource
    ? {
        verdict: 'thieu_can_cu',
        verdictLabelVi: 'Góc nhìn Điều Hậu Bát Tự (tham khảo nhịp sinh hoạt)',
        tuviDirection: 'undetermined',
        baziDirection: 'undetermined',
        summaryVi: cleanDieuHauSummary,
        practicalShiftVi:
          'Chỉ dùng gợi ý Điều Hậu ngũ hành để tham khảo sự cân bằng môi trường sống và nhịp nghỉ ngơi.',
        baziSourceId: dieuHau.sourceId,
        baziSourceVi: cleanDieuHauSource,
        flipConditionVi:
          'Điều kiện thay đổi: bảng Điều Hậu phụ thuộc vào can Nhật chủ và chi tháng tiết khí.',
        dieuHauSourceVi: cleanDieuHauSource,
      }
    : undefined;

  const practicalImplicationVi =
    'Ưu tiên duy trì lịch sinh hoạt điều độ, cân bằng giữa cường độ làm việc và thời gian hồi phục; mọi vấn đề thể chất cần trao đổi trực tiếp với cơ sở chuyên môn y tế thay vì tra cứu qua lá số.';

  const guidanceBulletsVi: readonly string[] = [
    'Giữ khung giờ ngủ nghỉ cố định và tách rõ khoảng phục hồi giữa các đợt làm việc cường độ cao.',
    season
      ? `Điều chỉnh nhịp sinh hoạt và không gian làm việc hài hòa với tiết khí mùa sinh ${season}.`
      : 'Theo dõi mức chịu tải thực tế theo từng tuần để kịp thời hạ nhịp trước khi quá sức.',
    'Mọi nhu cầu kiểm tra hay chăm sóc thể chất luôn trao đổi trực tiếp với đội ngũ chuyên môn y tế.',
  ];

  const wordCount = computeChapterWordCount({
    leadParagraphVi,
    sections,
    baziBlock,
    practicalImplicationVi,
    guidanceBulletsVi,
    culturalScopeNoteVi,
  });

  return {
    id: 'tat-ach',
    titleVi: 'Tật Ách · Phạm vi văn hóa',
    hasTuViRules: false,
    hasBaziCrossCheck: Boolean(baziBlock),
    leadParagraphVi,
    sections,
    practicalImplicationVi,
    guidanceBulletsVi,
    culturalScopeNoteVi,
    ...(baziBlock ? { baziBlock } : {}),
    provenance: {
      ruleCount: 0,
      rules: [],
      ...(baziBlock
        ? {
            baziBasis: {
              sourceId: baziBlock.baziSourceId,
              sourceVi: baziBlock.baziSourceVi,
              summaryVi: baziBlock.summaryVi,
              flipConditionVi: baziBlock.flipConditionVi,
              dieuHauSourceVi: baziBlock.baziSourceVi,
            },
          }
        : {}),
      supportingExcerpts: [],
    },
    wordCount,
    readingMinutes: computeReadingMinutes(wordCount),
  };
}
