/**
 * Tier 3 Shared Engine Composer — Deterministic Discourse Composer (Gen-2 Mastery Edition).
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`), Tier 1
 * (`shared/engine/helpers/`), and Tier 2 types (`shared/engine/rules/`).
 * Zero external/Node/DOM deps, zero PII, zero LLM, zero hallucination.
 *
 * Gen-2 Architectural Upgrades:
 * - Strict 14-Chính-tinh taxonomy (`MAJOR_STAR_SET`): never mixes Chính tinh into
 *   Phụ tinh Cát/Sát lists; always preserves `(Hóa Kỵ)` paired with its host star.
 * - Multi-layer Hạn & Tứ Hóa separation (`banMenhSihua` · `daiHanSihua` · `luuNienSihua`)
 *   with explicit collision detection (*Trùng Kỵ*, *Song Kỵ*, *Kỵ xung*, *Song Lộc*, *Khoa giải*)
 *   and resident sát/bại tinh surfacing inside active Đại Hạn / Lưu Niên / Tiểu Hạn palaces.
 * - Zero-PII `ChartNarrativeSpineV2` with `nominalAge` / `lifeStage` calibration,
 *   Mệnh–Thân pre-30 vs post-30 arc, single plain-Vietnamese Mệnh–Cục translation,
 *   dedicated VCD + Tuần/Triệt polarity modulation, and 3-ring spatial weighting (50/30/20).
 * - Rock-solid consumer prose sanitizer (`sanitizeConsumerProse`) eliminating all
 *   internal corpus markers, section numbers, safety tags, meta leaks, and raw tuples.
 * - Authentic Vietnamese scholarly cadence with cluster-aware openings, zero Barnum filler,
 *   anti-echo clause deduplication, and counterfactual isolation on Lead / Practical / packetHash.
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
  ReadingBaziDaiVanInput,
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
      throw new TypeError('canonicalJson: value cannot be serialized to JSON');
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
// Word Counting, Sanitization & Rock-Solid Consumer Prose Guard (P0 / DQ5)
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
  /^Đây là (?:một )?(?:phụ tinh|tín hiệu|yếu tố|cách đọc|góc nhìn|điểm|hướng|diễn ý|nét|cảnh báo|phạm vi|lưu ý)[^.]*\.?$/i,
  /^Đây không phải[^.]*\.?$/i,
  /^Một (?:yếu tố|sao|phụ tinh)[^.]*(?:không quyết định|không ấn định|không bảo đảm|không thay thế)[^.]*\.?$/i,
  /^Không (?:dùng|suy diễn|diễn giải)[^.]*\.?$/i,
  /^Nó không bảo đảm[^.]*\.?$/i,
  /^Đó không phải[^.]*\.?$/i,
  /^Điều (?:này|đó) không[^.]*\.?$/i,
  /^Vẫn (?:xem đây|giữ ranh giới)[^.]*\.?$/i,
  /^_?Nguồn khớp:\s*\d+\s*quy tắc[^.]*\.?_?$/i,
  /^Chưa có quy tắc nguồn đã rà[^.]*\.?$/i,
  /^Các quy tắc đơn thủ\/đồng cung yêu cầu cung sạch[^.]*\.?$/i,
];

const INLINE_DISCLAIMER_SUFFIX_RE =
  /;\s*(?:không\s+(?:bảo\s+đảm|dự\s+báo|ấn\s+định|suy\s+diễn)[^.;]*|vẫn\s+(?:xem|giữ)[^.;]*)\.?$/i;

const INTERNAL_LINE_MARKER_RE =
  /\s*[—–-]\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\(\s*(?:[^()]*\b)?L\d{2,6}(?:\s*[–,/-]\s*L?\d{2,6})*\s*\)|\s*,\s*L\d{2,6}(?:\s*[–-]\s*L?\d{2,6})*|\s*\b(?:theo\s+)?L\d{2,6}(?:\s*[–/-]\s*L?\d{2,6})*/gi;

const EXTRA_CORPUS_MARKERS_ASCII_RE =
  /\b(?:Wave\s+\d+|VM-CT-[A-Z0-9._-]+|VM-PT-[A-Z0-9._-]+|TB-II(?:\.\d+)*|TB-III(?:\.\d+)*|II\.11(?:\.\d+)*|III\.3\.2\.(?:16|17|18)|undefined|null)\b|\[\[\s*S\d+\s*\]\]|\(\?\)/gi;

const EXTRA_CORPUS_MARKERS_UNICODE_RE =
  /(?<![\p{L}\p{N}])(?:sót chữ|đảo cực|tách\s+\d+\.\d+)(?![\p{L}\p{N}])/giu;

// Strip section references such as `mục 3.26`, `mục 4.1.1`, `mục III.3.1`, `mục II.4.2`, `phần II mục 8.22`
const SECTION_NUMBER_REF_RE =
  /\s*(?:,\s*)?(?:phần\s+[IVX]+\s*,?\s*)?(?:theo\s+|tại\s+|ở\s+|trong\s+)?mục\s+(?:[IVX]+\.)?\d+(?:\.\d+)*(?:[–-]\d+(?:\.\d+)*)?/gi;

// Strip inline book/section parenthetical citations from body prose (citations belong ONLY in provenance!)
const INLINE_BOOK_CITATION_PAREN_RE =
  /\s*\(\s*(?:(?:Tử Vi Đẩu Số\s+)?Tân Biên(?:\s+[IVX]+(?:\.\d+)*)?|Toàn Thư|Tử Bình Chân Thuyên|Cùng Thông Bảo Giám|phần\s+[IVX]+[^)]*|mục\s+[IVX0-9.]+[^)]*)\s*\)/gi;

// Strip raw safety tags & internal meta labels
const SAFETY_AND_META_LEAK_RE =
  /\s*\(\s*chặn an toàn nội dung\s*\)|\bchặn an toàn nội dung\b|\s*\(\s*không dùng nhánh Tý\/Ngọ\s*\)|(?<![\p{L}\p{N}])không dùng nhánh Tý\/Ngọ(?![\p{L}\p{N}])|_?Nguồn khớp:\s*\d+\s*quy tắc Tân Biên\.?_?|\s*\(\s*tham khảo nền,\s*tách biệt với quy tắc dẫn nguồn\s*\)|(?:,\s*)?tách biệt với quy tắc dẫn nguồn/giu;

// Strip duplicate raw star-pair tuple parentheticals like `(Kình Dương–Địa Kiếp, Hỏa Tinh–Địa Kiếp, Địa Kiếp)`
const RAW_PAIR_TUPLE_PAREN_RE =
  /\s*\((?:[^()]*[–-][^()]*,\s*[^()]*){1,}\)/g;

/**
 * Strips internal corpus line-number annotations and dev markers (`L14877`,
 * `Wave 3`, `VM-CT-`, `TB-II.*`, `[[S1]]`, `sót chữ`, `đảo cực`, `tách x.y`, `(?)`)
 * from any string (safe for both provenance labels and consumer prose).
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

/**
 * Rock-solid consumer prose sanitizer applied across ALL user-facing text fields:
 * hero, leadParagraphVi, sections[].bodyVi/highlightsVi, practicalImplicationVi,
 * guidanceBulletsVi, culturalScopeNoteVi, baziBlock, abstentionVi, palaceDetailsByBranch, dateReading.
 */
export function sanitizeConsumerProse(raw: string): string {
  if (!raw) return '';
  let out = stripInternalCorpusMarkers(raw);
  // 1. Remove safety & internal engine meta strings
  out = out.replace(SAFETY_AND_META_LEAK_RE, '');
  // 2. Remove section number leaks (`mục 3.26`, `mục III.3.1`, `mục II.4.2`, `mục 4.1.1`)
  out = out.replace(SECTION_NUMBER_REF_RE, '');
  // 3. Remove inline book/section parenthetical citations from body prose
  out = out.replace(INLINE_BOOK_CITATION_PAREN_RE, '');
  // 4. Fix broken citation parens `(: vận bản mỹ...)` -> clean readable gloss
  out = out.replace(/\(\s*:\s*vận bản mỹ phùng xung tắc khinh\s*\)/gi, '(vận gốc vốn đẹp nhưng gặp xung chiếu thì lực thuận dịu bớt)');
  out = out.replace(/\(\s*:\s*([^)]+)\)/g, '($1)');
  // 5. Fix doubled cultural scope prefix
  out = out.replace(
    /Phạm vi văn hóa\s*:\s*Phạm vi văn hóa(?:,\s*không mang tính y khoa)?\s*:?/gi,
    'Phạm vi văn hóa, không mang tính y khoa:',
  );
  // 6. Strip meta engine phrasing & raw tuple dumps
  out = out
    .replace(/Theo nguyên lý cấu trúc sao Tử Vi Đẩu Số cổ điển(?:\s*\([^)]*\))?,\s*/gi, '')
    .replace(/Theo nguyên lý cấu trúc sao cổ điển,\s*/gi, '')
    .replace(/các quy tắc đơn thủ\/đồng cung yêu cầu cung sạch[^.]*bị chặn[^.]*\.?/gi, '')
    .replace(/không kích hoạt quy tắc đơn tuyến(?: có sẵn)?(?: trong Tử Vi Đẩu Số Tân Biên| của Tân Biên)?/gi, 'mang cấu trúc phối hợp nhiều tầng sao')
    .replace(/chưa có quy tắc nguồn đã rà[^.]*\.?/gi, '')
    .replace(RAW_PAIR_TUPLE_PAREN_RE, '')
    .replace(/Xét trên lá số,?\s*/gi, '');
  // 7. Strip database-dump prefixes inside sentences
  out = out
    .replace(
      /(^|[.!?]\s+)(?:Nguồn|Sách|Tân Biên)\s+(?:đánh giá|ghi nhận|mô tả|nêu rõ|nêu|lưu ý|xếp|xét|gợi ý|gợi|nhấn mạnh|nhấn|đề cập|liên hệ|bàn đến|nhận xét|nhìn nhận|cảnh báo|cho rằng|chỉ ra)\s+(?:rằng\s+)?/gi,
      '$1',
    );
  // 8. Gloss raw classical Hán-Việt formulas when unglossed
  out = out.replace(
    /lão thủy hồng(?!\s*\()/gi,
    'lão thủy hồng (dòng Thủy mùa Đông chảy mạnh cần Thổ đê kè giữ thế)',
  );
  // 9. Eliminate forbidden filler phrases & retired Barnum phrasing
  out = out
    .replace(/(?<![\p{L}\p{N}])nên làm(?![\p{L}\p{N}])/giu, (m) =>
      m[0] === 'N' ? 'Ưu tiên thực hành' : 'ưu tiên thực hành',
    )
    .replace(/(?<![\p{L}\p{N}])nên tránh(?![\p{L}\p{N}])/giu, (m) =>
      m[0] === 'N' ? 'Cần hạn chế' : 'cần hạn chế',
    )
    .replace(/kiểm soát biên độ rủi ro/gi, 'giữ giới hạn an toàn cho các cam kết')
    .replace(/tăng tốc đơn tuyến/gi, 'tăng tốc một chiều');
  // 10. Clean punctuation artifacts & empty parens
  out = out
    .replace(/\(\s*[,;:\-–—]*\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/([.,;:])\s*([.,;:])+/g, '$1')
    .replace(/,\s*\./g, '.')
    .replace(/;\s*\./g, '.')
    .replace(/:\s*\./g, '.')
    .replace(/^\s*[,;:\-–—]+\s*/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Capitalize first letter of string & after sentence stops if lowered by stripping a prefix
  if (out.length > 0 && /^[a-zà-ỹ]/.test(out)) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  out = out.replace(/([.!?]\s+)([a-zà-ỹ])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
  return out;
}

export function stripRepeatedDisclaimers(raw: string): string {
  const trimmed = sanitizeConsumerProse(raw);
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
  if (!joined) return '';
  return /[.!?]$/.test(joined) ? joined : `${joined}.`;
}

function ensureSentence(text: string): string {
  const t = sanitizeConsumerProse(text);
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function lowerFirstVi(text: string): string {
  const t = text.trim();
  if (!t) return t;
  if (
    /^(?:Tử Vi|Thiên |Thái |Vũ Khúc|Liêm Trinh|Tham Lang|Cự Môn|Thất Sát|Phá Quân|Hóa |Lộc Tồn|Văn |Tả |Hữu |Kình |Đà |Hỏa |Linh |Địa |Tuần|Triệt|Bạch Hổ|Tấu Thư|Đẩu Quân|Ân Quang|Phục Binh|Long Trì|Phượng Các|Tướng Quân|Quốc Ấn|Đường Phù|Đào Hoa|Hồng Loan|Thanh Long|Hoa Cái|Thai Phụ|Phong Cáo|Tam Thai|Bát Tọa|Giải Thần|Kiếp Sát|Lưu Hà|Cô Thần|Quả Tú|Phá Toái|Phi Liêm|Bệnh Phù|Quan Phủ|Quan Phù|Tử Phù|Tuế Phá|Tang Môn|Điếu Khách|Trực Phù|Thiếu Dương|Thiếu Âm|Long Đức|Song |Trùng |Tam |Đại Hao|Tiểu Hao|Cô Quả|Không Kiếp|Hình Kỵ|Hỏa Linh|Kình Đà|Xương Khúc|Tả Hữu|Khôi Việt|Đào Hồng|Quang Quý|Bát Tự|Tử Bình|Cùng Thông|Cung |Mệnh|Thân|Phúc Đức|Quan Lộc|Tài Bạch|Điền Trạch|Phu Thê|Tật Ách|Phụ Mẫu|Huynh Đệ|Tử Tức|Nô Bộc|Giao Hữu|Đại [Hh]ạn|Đại [Vv]ận|Tiểu [Hh]ạn|Lưu [Nn]iên|Toàn Thư|Bắc Phái|Nam Phái|Nạp Âm|Mùa sinh|Giờ sinh|Tháng sinh|Vô Chính Diệu|Sát|Phá|Liêm|Tham|Tử|Phủ|Vũ|Tướng|Cơ|Nguyệt|Đồng|Lương)/.test(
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
// Strict 14-Chính-Tinh Taxonomy & Pure Phụ Tinh / Tứ Hóa Classification (P0/DQ1)
// ---------------------------------------------------------------------------

export const MAJOR_STAR_SET: ReadonlySet<string> = new Set([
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

const SIHUA_NAMES_SET: ReadonlySet<string> = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

const PURE_CAT_PHU_TINH_SET: ReadonlySet<string> = new Set([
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
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Thiên Quan',
  'Thiên Phúc',
  'Đào Hoa',
  'Hồng Loan',
  'Thiên Hỷ',
]);

const PURE_SAT_BAI_PHU_TINH_SET: ReadonlySet<string> = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Thiên Không',
  'Kiếp Sát',
  'Đại Hao',
  'Tiểu Hao',
]);

const TUAN_TRIET_LABEL_SET: ReadonlySet<string> = new Set([
  'Tuần Trung',
  'Triệt Lộ',
  'Tuần',
  'Triệt',
]);

function extractBaseStarName(label: string): string {
  return label
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

/**
 * Formats a Tứ Hóa transformation ALWAYS paired with its host star,
 * e.g. `"Thái Âm Hóa Kỵ"`, `"Liêm Trinh Hóa Kỵ"`. Never strips `Hóa Kỵ`!
 */
function formatSihuaHostLabel(starName: string, transformVi: string): string {
  return `${starName.trim()} ${transformVi.trim()}`;
}

/**
 * Filters a list of star labels from snapshots or palaces so ONLY pure Phụ tinh
 * remain — NEVER leaks any of the 14 Chính tinh, standalone Tứ Hóa, or Tuần/Triệt
 * into Phụ tinh Cát/Sát lists!
 */
function filterPurePhuTinhLabels(
  rawLabels: readonly string[],
  kind: 'cat' | 'sat',
): string[] {
  const allowedSet = kind === 'cat' ? PURE_CAT_PHU_TINH_SET : PURE_SAT_BAI_PHU_TINH_SET;
  const out: string[] = [];
  const seenBase = new Set<string>();
  for (const raw of rawLabels) {
    const base = extractBaseStarName(raw);
    if (!base) continue;
    if (MAJOR_STAR_SET.has(base)) continue;
    if (SIHUA_NAMES_SET.has(base)) continue;
    if (TUAN_TRIET_LABEL_SET.has(base)) continue;
    if (!allowedSet.has(base)) continue;
    if (seenBase.has(base)) continue;
    seenBase.add(base);
    // Keep brightness if present, strip raw `[Palace]` bracket clutter for fluid prose
    const clean = raw.replace(/\s*\[[^\]]*\]/g, '').trim();
    // Never leave a stray Hóa Kỵ/Lộc inside a Phụ tinh label; Tứ Hóa is narrated separately
    const withoutSihua = clean
      .replace(/,\s*Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)/gi, '')
      .replace(/\(\s*Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)\s*\)/gi, '')
      .replace(/\(\s*\)/g, '')
      .trim();
    out.push(withoutSihua || base);
  }
  return out;
}

/**
 * Extracts pure resident Phụ tinh (`cat` or `sat`) directly from a palace's `minorStars`
 * (NEVER from `majorStars`, NEVER promoting `Hóa Kỵ` or Tuần/Triệt into Phụ tinh).
 */
function extractResidentPhuTinh(
  palace: TopicPalaceInput,
  kind: 'cat' | 'sat',
): string[] {
  const allowedSet = kind === 'cat' ? PURE_CAT_PHU_TINH_SET : PURE_SAT_BAI_PHU_TINH_SET;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const s of palace.minorStars) {
    if (MAJOR_STAR_SET.has(s.name)) continue;
    if (!allowedSet.has(s.name)) continue;
    if (seen.has(s.name)) continue;
    seen.add(s.name);
    const br = formatBrightnessVi(s.brightness);
    out.push(br ? `${s.name} (${br})` : s.name);
  }
  return out;
}

/**
 * Extracts natal Tứ Hóa items (`starName + transformVi`) from a palace or Tam Phương
 * preserving full host-star pairing (`"Liêm Trinh Hóa Kỵ"`, `"Văn Xương Hóa Khoa"`).
 */
function extractPalaceNatalSihua(palace: TopicPalaceInput): ReadingSihuaTransformInput[] {
  const out: ReadingSihuaTransformInput[] = [];
  for (const s of [...palace.majorStars, ...palace.minorStars]) {
    if (s.sihuaTransform && SIHUA_NAMES_SET.has(s.sihuaTransform)) {
      out.push({
        transformVi: s.sihuaTransform,
        starName: s.name,
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// ChartNarrativeSpineV2 — Zero-PII Pre-Computed Consultation Spine (P1)
// ---------------------------------------------------------------------------

export type LifeStageId = 'youth' | 'building' | 'consolidating' | 'mature';

export type StarClusterArchetype =
  | 'sat-pha-liem-tham'
  | 'tu-phu-vu-tuong'
  | 'co-nguyet-dong-luong'
  | 'cu-nhat'
  | 'vcd'
  | 'mixed';

export interface SihuaCollisionInsight {
  readonly kind: 'trung_ky' | 'ky_xung' | 'song_loc' | 'khoa_giai' | 'dong_can';
  readonly labelVi: string;
  readonly summaryVi: string;
  readonly affectedBranches: readonly number[];
}

export interface ChartNarrativeSpineV2 {
  readonly nominalAge?: number | undefined;
  readonly lifeStage: LifeStageId;
  readonly isPostThirty: boolean;
  readonly menhCluster: StarClusterArchetype;
  readonly menhPalace?: TopicPalaceInput | undefined;
  readonly thanPalace?: TopicPalaceInput | undefined;
  readonly thanDomainChapterId?: CoreChapterDomain | undefined;
  readonly menhThanArcVi: string;
  readonly menhCucPlainVi?: string | undefined;
  readonly banMenhSihua: readonly ReadingSihuaTransformInput[];
  readonly daiHanSihua: readonly ReadingSihuaTransformInput[];
  readonly luuNienSihua: readonly ReadingSihuaTransformInput[];
  readonly daiHanStemVi?: string | undefined;
  readonly luuNienStemVi?: string | undefined;
  readonly natalYearStemVi?: string | undefined;
  readonly sihuaCollisions: readonly SihuaCollisionInsight[];
  readonly activeDaiHanPalace?: TopicPalaceInput | undefined;
  readonly activeLuuNienPalace?: TopicPalaceInput | undefined;
  readonly activeTieuHanPalace?: TopicPalaceInput | undefined;
  readonly activeBaziDaiVan?: ReadingBaziDaiVanInput | undefined;
  readonly activeBaziDaiVanVi?: string | undefined;
  readonly baziPhuUcDungThanVi?: string | undefined;
}

export interface ClauseLedger {
  readonly emittedRuleIds: Set<string>;
  readonly emittedFingerprints: Set<string>;
}

export function createClauseLedger(): ClauseLedger {
  return {
    emittedRuleIds: new Set<string>(),
    emittedFingerprints: new Set<string>(),
  };
}

function fingerprintText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 9)
    .join(' ');
}

function deriveLifeStage(nominalAge?: number): LifeStageId {
  if (typeof nominalAge !== 'number' || !Number.isFinite(nominalAge)) return 'building';
  if (nominalAge <= 25) return 'youth';
  if (nominalAge <= 42) return 'building';
  if (nominalAge <= 55) return 'consolidating';
  return 'mature';
}

function classifyStarCluster(palace: TopicPalaceInput | undefined): StarClusterArchetype {
  if (!palace) return 'mixed';
  if (palace.voChinhDieu || palace.majorStars.length === 0) return 'vcd';
  const names = new Set(palace.majorStars.map((s) => s.name));
  if (names.has('Thất Sát') || names.has('Phá Quân') || names.has('Liêm Trinh') || names.has('Tham Lang')) {
    return 'sat-pha-liem-tham';
  }
  if (names.has('Tử Vi') || names.has('Thiên Phủ') || names.has('Vũ Khúc') || names.has('Thiên Tướng')) {
    return 'tu-phu-vu-tuong';
  }
  if (names.has('Thiên Cơ') || names.has('Thái Âm') || names.has('Thiên Đồng') || names.has('Thiên Lương')) {
    return 'co-nguyet-dong-luong';
  }
  if (names.has('Cự Môn') || names.has('Thái Dương')) {
    return 'cu-nhat';
  }
  return 'mixed';
}

function mapThanPalaceToChapterId(palaceName?: string): CoreChapterDomain | undefined {
  if (!palaceName) return undefined;
  switch (palaceName) {
    case 'Mệnh':
    case 'Phúc Đức':
    case 'Thiên Di':
      return 'ban-than';
    case 'Quan Lộc':
      return 'nghe';
    case 'Tài Bạch':
      return 'tai-dien';
    case 'Phu Thê':
      return 'tinh-cam';
    default:
      return undefined;
  }
}

function translateMenhCucRelationPlain(
  menhCucRelationVi?: string,
  napAmVi?: string,
  cucNameVi?: string,
): string | undefined {
  if (!menhCucRelationVi) return undefined;
  const rel = menhCucRelationVi.toLowerCase();
  const frame = [napAmVi ? `Bản Mệnh ${napAmVi}` : '', cucNameVi ?? ''].filter(Boolean).join(' trên nền ');
  const prefix = frame ? `${frame} tạo thế ${menhCucRelationVi}` : `Thế ${menhCucRelationVi}`;
  if (/cục\s+(?:\S+\s+)?sinh\s+mệnh/i.test(rel)) {
    return `${prefix}: hoàn cảnh dễ nâng đỡ nội lực, giúp hòa nhập môi trường và tìm điểm tựa thuận tay.`;
  }
  if (/mệnh\s+(?:\S+\s+)?sinh\s+cục/i.test(rel)) {
    return `${prefix}: đương số thường dồn tâm sức cống hiến cho hoàn cảnh trước rồi mới gặt quả về sau.`;
  }
  if (/cục\s+(?:\S+\s+)?khắc\s+mệnh/i.test(rel)) {
    return `${prefix}: môi trường đặt sức ép cao hơn mức thường, đòi hỏi giữ sức bền và chọn chỗ đứng kỹ.`;
  }
  if (/mệnh\s+(?:\S+\s+)?khắc\s+cục/i.test(rel)) {
    return `${prefix}: ý chí đủ mạnh để tự cải biến hoàn cảnh, song tốn công mở đường và cần mềm hóa đối thoại.`;
  }
  if (rel.includes('bình hòa') || rel.includes('tỷ hòa')) {
    return `${prefix}: nội lực và hoàn cảnh cân bằng ngang lực, thành quả tỷ lệ thẳng với độ bền bỉ.`;
  }
  return `${prefix}, định hình cách đương số tương tác với hoàn cảnh bên ngoài.`;
}

function buildMenhThanArcText(
  _menh: TopicPalaceInput | undefined,
  than: TopicPalaceInput | undefined,
  lifeStage: LifeStageId,
  nominalAge?: number,
): string {
  if (!than) return '';
  const ageTag = typeof nominalAge === 'number' ? `ở tuổi ${nominalAge}` : '';
  const thanStarsPlain = !than.voChinhDieu && than.majorStars.length > 0
    ? than.majorStars.map((s) => s.name).join(' – ')
    : than.borrowedMajorStars.length > 0
      ? `Vô Chính Diệu, mượn chiếu ${than.borrowedMajorStars.map((s) => s.name).join(' – ')}`
      : 'Vô Chính Diệu';

  if (than.palaceName === 'Mệnh') {
    if (lifeStage === 'mature' || lifeStage === 'consolidating') {
      return `Thân đồng cung Mệnh tại ${than.branchVi} giữ khí chất nhất quán suốt đời; ${ageTag || 'ở trung–hậu vận'}, lập trường càng bám chắc trục cốt lõi ban đầu.`;
    }
    return `Thân đồng cung Mệnh tại ${than.branchVi} khiến bản tính tiên thiên và lựa chọn hậu vận thống nhất một mạch từ sớm đến muộn.`;
  }

  const thanDomainHint: Readonly<Record<string, string>> = {
    'Phúc Đức': 'đời sống tinh thần và độ an định nội tâm',
    'Quan Lộc': 'địa vị nghề nghiệp và chuẩn mực chuyên môn',
    'Tài Bạch': 'năng lực tự chủ tài chính và tích lũy thực tế',
    'Phu Thê': 'đời sống hôn nhân và sự đồng hành gia đạo',
    'Thiên Di': 'môi trường xã hội và biên độ dịch chuyển bên ngoài',
  };
  const domainText = thanDomainHint[than.palaceName] ?? `mảng ${than.palaceName}`;

  if (lifeStage === 'youth') {
    return `Thân cư ${than.palaceName} tại ${than.branchVi} (${thanStarsPlain}): ${ageTag || 'trước ngưỡng 30'}, Mệnh dẫn dắt chính còn Thân dần định hướng hậu vận về ${domainText}.`;
  }
  if (lifeStage === 'building') {
    return `Thân cư ${than.palaceName} tại ${than.branchVi} (${thanStarsPlain}): qua ngưỡng 30 (${ageTag || 'trung vận đầu'}), trọng lực chuyển dần từ Mệnh sang Thân, đặt ${domainText} thành thước đo trưởng thành.`;
  }
  if (lifeStage === 'consolidating') {
    return `Thân cư ${than.palaceName} tại ${than.branchVi} (${thanStarsPlain}): ${ageTag || 'ở trung vận chín muồi'}, cung Thân nắm quyền điều phối chính, tập trung củng cố ${domainText}.`;
  }
  return `Thân cư ${than.palaceName} tại ${than.branchVi} (${thanStarsPlain}): ${ageTag || 'ở hậu vận'}, cung Thân giữ vai trò chủ đạo rõ hơn Mệnh, hướng vào thu hoạch bền vững trên trục ${domainText}.`;
}

/**
 * Detects multi-layer Tứ Hóa collisions across strictly separated layers:
 * Bản Mệnh (`banMenhSihua`), Đại Hạn (`daiHanSihua`), and Lưu Niên (`luuNienSihua`).
 */
function detectMultiLayerSihuaCollisions(params: {
  readonly banMenh: readonly ReadingSihuaTransformInput[];
  readonly daiHan: readonly ReadingSihuaTransformInput[];
  readonly luuNien: readonly ReadingSihuaTransformInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly natalYearStemVi?: string | undefined;
  readonly daiHanStemVi?: string | undefined;
  readonly luuNienStemVi?: string | undefined;
  readonly targetYear?: number | undefined;
}): SihuaCollisionInsight[] {
  const { banMenh, daiHan, luuNien, allPalaces, natalYearStemVi, daiHanStemVi, luuNienStemVi, targetYear } = params;
  const insights: SihuaCollisionInsight[] = [];

  const getByType = (list: readonly ReadingSihuaTransformInput[], type: string) =>
    list.find((t) => t.transformVi === type);

  const bmKy = getByType(banMenh, 'Hóa Kỵ');
  const dhKy = getByType(daiHan, 'Hóa Kỵ');
  const lnKy = getByType(luuNien, 'Hóa Kỵ');

  const bmLoc = getByType(banMenh, 'Hóa Lộc');
  const dhLoc = getByType(daiHan, 'Hóa Lộc');
  const lnLoc = getByType(luuNien, 'Hóa Lộc');

  const bmKhoa = getByType(banMenh, 'Hóa Khoa');
  const dhKhoa = getByType(daiHan, 'Hóa Khoa');
  const lnKhoa = getByType(luuNien, 'Hóa Khoa');

  // 1. Check Stem Coincidence (e.g. Chart 1: Bản Mệnh Bính = Đại Hạn Bính Thân = Lưu Niên Bính Ngọ)
  if (daiHanStemVi && natalYearStemVi && daiHanStemVi === natalYearStemVi) {
    const alsoLuuNien = luuNienStemVi === daiHanStemVi;
    const kyStar = dhKy ?? bmKy;
    const affected = kyStar?.branchIndex !== undefined ? [kyStar.branchIndex] : [];
    const kyNote = kyStar
      ? ` khiến ${formatSihuaHostLabel(kyStar.starName, 'Hóa Kỵ')} tại ${kyStar.palaceName ?? kyStar.branchVi ?? 'cung nhập hạn'} chịu thế ${alsoLuuNien ? 'Tam Trùng Kỵ' : 'Song Trùng Kỵ'}`
      : '';
    insights.push({
      kind: 'dong_can',
      labelVi: alsoLuuNien ? `Đồng can ${daiHanStemVi} cả 3 tầng` : `Đại Hạn đồng can ${daiHanStemVi} với Bản Mệnh`,
      summaryVi: alsoLuuNien
        ? `Can Đại Hạn (${daiHanStemVi}) trùng khớp với cả can Bản Mệnh lẫn Lưu Niên ${targetYear ?? ''} (${luuNienStemVi}), tạo hiệu ứng cộng hưởng ba tầng Tứ Hóa${kyNote} đồng thời nhân mạnh cả Lộc–Quyền–Khoa trên đúng các cung gốc.`
        : `Can Đại Hạn (${daiHanStemVi}) trùng với can Bản Mệnh (${natalYearStemVi}), tạo thế cộng hưởng Tứ Hóa song trùng${kyNote}.`,
      affectedBranches: affected,
    });
  }

  // 2. Trùng Kỵ / Song Kỵ đồng cung (when not already fully explained by 3-layer same stem, OR distinct pair)
  const kyEntries = [
    bmKy ? { layer: 'Bản Mệnh', item: bmKy } : null,
    dhKy ? { layer: 'Đại Hạn', item: dhKy } : null,
    lnKy ? { layer: `Lưu Niên ${targetYear ?? ''}`.trim(), item: lnKy } : null,
  ].filter((x): x is { layer: string; item: ReadingSihuaTransformInput } => Boolean(x));

  const seenKyPairs = new Set<string>();
  for (let i = 0; i < kyEntries.length; i++) {
    for (let j = i + 1; j < kyEntries.length; j++) {
      const a = kyEntries[i]!;
      const b = kyEntries[j]!;
      if (a.item.branchIndex === undefined || b.item.branchIndex === undefined) continue;
      const pairKey = [a.item.branchIndex, b.item.branchIndex].sort((x, y) => x - y).join('-');
      if (a.item.branchIndex === b.item.branchIndex) {
        if (seenKyPairs.has(`same-${pairKey}`)) continue;
        seenKyPairs.add(`same-${pairKey}`);
        // Avoid duplicating exact same sentence if already covered by dong_can
        if (insights.some((ins) => ins.kind === 'dong_can' && ins.affectedBranches.includes(a.item.branchIndex!))) {
          continue;
        }
        const palaceLabel = a.item.palaceName
          ? `cung ${a.item.palaceName} (${a.item.branchVi ?? ''})`.replace(/\(\s*\)/, '').trim()
          : a.item.branchVi ?? 'cùng một cung';
        insights.push({
          kind: 'trung_ky',
          labelVi: `Song Kỵ tụ tại ${a.item.palaceName ?? a.item.branchVi ?? 'cung hạn'}`,
          summaryVi: `Thế Song Kỵ hình thành khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}) hội cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}) ngay tại ${palaceLabel}, đẩy độ nhạy và sức ép dồn nén tại trục này lên rõ rệt.`,
          affectedBranches: [a.item.branchIndex],
        });
      } else if (getXungChieuIndex(a.item.branchIndex) === b.item.branchIndex) {
        if (seenKyPairs.has(`opp-${pairKey}`)) continue;
        seenKyPairs.add(`opp-${pairKey}`);
        insights.push({
          kind: 'ky_xung',
          labelVi: `Kỵ xung đối cung (${a.item.palaceName ?? a.item.branchVi} ↔ ${b.item.palaceName ?? b.item.branchVi})`,
          summaryVi: `Thế Kỵ xung xảy ra trên trục đối xứng giữa ${formatSihuaHostLabel(a.item.starName, 'Hóa Kỵ')} (${a.layer}, tại ${a.item.palaceName ?? a.item.branchVi}) và ${formatSihuaHostLabel(b.item.starName, 'Hóa Kỵ')} (${b.layer}, tại ${b.item.palaceName ?? b.item.branchVi}), nhắc giữ kỷ luật giao kèo và tránh phản ứng vội trước áp lực hai chiều.`,
          affectedBranches: [a.item.branchIndex, b.item.branchIndex],
        });
      }
    }
  }

  // 3. Song Lộc (two layers' Hóa Lộc meeting on same palace/axis, or Hóa Lộc meeting Lộc Tồn)
  const locEntries = [
    bmLoc ? { layer: 'Bản Mệnh', item: bmLoc } : null,
    dhLoc ? { layer: 'Đại Hạn', item: dhLoc } : null,
    lnLoc ? { layer: `Lưu Niên ${targetYear ?? ''}`.trim(), item: lnLoc } : null,
  ].filter((x): x is { layer: string; item: ReadingSihuaTransformInput } => Boolean(x));

  const locTonPalace = allPalaces.find((p) => p.minorStars.some((s) => s.name === 'Lộc Tồn'));
  let foundSongLoc = false;
  for (let i = 0; i < locEntries.length && !foundSongLoc; i++) {
    for (let j = i + 1; j < locEntries.length && !foundSongLoc; j++) {
      const a = locEntries[i]!;
      const b = locEntries[j]!;
      if (a.item.branchIndex === undefined || b.item.branchIndex === undefined) continue;
      const opp = getXungChieuIndex(a.item.branchIndex);
      const [t1, t2] = getTamHopIndices(a.item.branchIndex);
      if (b.item.branchIndex === a.item.branchIndex || b.item.branchIndex === opp || b.item.branchIndex === t1 || b.item.branchIndex === t2) {
        if (insights.some((ins) => ins.kind === 'dong_can') && a.item.branchIndex === b.item.branchIndex) continue;
        foundSongLoc = true;
        const relation = b.item.branchIndex === a.item.branchIndex ? 'đồng cung' : b.item.branchIndex === opp ? 'xung chiếu' : 'tam hợp';
        insights.push({
          kind: 'song_loc',
          labelVi: `Song Lộc ${relation}`,
          summaryVi: `Thế Song Lộc mở nhịp thuận khi ${formatSihuaHostLabel(a.item.starName, 'Hóa Lộc')} (${a.layer}) ${relation} cùng ${formatSihuaHostLabel(b.item.starName, 'Hóa Lộc')} (${b.layer}), tạo cửa sáng cho dòng lực và cơ hội thực tế trên trục ${a.item.palaceName ?? a.item.branchVi}.`,
          affectedBranches: [a.item.branchIndex, b.item.branchIndex],
        });
      }
    }
  }
  if (!foundSongLoc && locTonPalace) {
    const matchingLoc = locEntries.find(
      (e) =>
        e.item.branchIndex !== undefined &&
        (e.item.branchIndex === locTonPalace.branchIndex ||
          getXungChieuIndex(e.item.branchIndex) === locTonPalace.branchIndex),
    );
    if (matchingLoc && matchingLoc.item.branchIndex !== undefined) {
      const isSame = matchingLoc.item.branchIndex === locTonPalace.branchIndex;
      insights.push({
        kind: 'song_loc',
        labelVi: `Song Lộc giao trì (${locTonPalace.palaceName})`,
        summaryVi: `${formatSihuaHostLabel(matchingLoc.item.starName, 'Hóa Lộc')} (${matchingLoc.layer}) ${isSame ? 'đồng cung' : 'xung chiếu'} Lộc Tồn tại ${locTonPalace.palaceName} (${locTonPalace.branchVi}), tạo thế Song Lộc tiếp sức cho nguồn lực nếu không bị Không Kiếp phá vỡ.`,
        affectedBranches: [locTonPalace.branchIndex, matchingLoc.item.branchIndex],
      });
    }
  }

  // 4. Khoa giải Kỵ (any layer's Hóa Khoa sitting in same palace or Tam Phương of a Hóa Kỵ)
  const khoaEntries = [
    bmKhoa ? { layer: 'Bản Mệnh', item: bmKhoa } : null,
    dhKhoa ? { layer: 'Đại Hạn', item: dhKhoa } : null,
    lnKhoa ? { layer: `Lưu Niên ${targetYear ?? ''}`.trim(), item: lnKhoa } : null,
  ].filter((x): x is { layer: string; item: ReadingSihuaTransformInput } => Boolean(x));

  let foundKhoaGiai = false;
  for (const ky of kyEntries) {
    if (foundKhoaGiai || ky.item.branchIndex === undefined) break;
    const axis = new Set([
      ky.item.branchIndex,
      getXungChieuIndex(ky.item.branchIndex),
      ...getTamHopIndices(ky.item.branchIndex),
    ]);
    for (const khoa of khoaEntries) {
      if (khoa.item.branchIndex !== undefined && axis.has(khoa.item.branchIndex)) {
        foundKhoaGiai = true;
        insights.push({
          kind: 'khoa_giai',
          labelVi: `Khoa giải Kỵ (${khoa.item.starName} → ${ky.item.starName})`,
          summaryVi: `Điểm hóa giải quý nằm ở thế Khoa giải Kỵ: ${formatSihuaHostLabel(khoa.item.starName, 'Hóa Khoa')} (${khoa.layer}, tại ${khoa.item.palaceName ?? khoa.item.branchVi}) chiếu về trục của ${formatSihuaHostLabel(ky.item.starName, 'Hóa Kỵ')} (${ky.layer}), giúp chuyển sức ép thành bài toán có thể gỡ bằng phương pháp, tri thức và uy tín minh bạch.`,
          affectedBranches: [ky.item.branchIndex, khoa.item.branchIndex],
        });
        break;
      }
    }
  }

  return insights;
}

export function buildChartNarrativeSpineV2(params: {
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly menhPalace?: TopicPalaceInput | undefined;
  readonly thanPalace?: TopicPalaceInput | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly lunarYearStemVi?: string | undefined;
  readonly targetYear?: number | undefined;
}): ChartNarrativeSpineV2 {
  const { allPalaces, menhPalace, thanPalace, chartMeta, timing, annual, lunarYearStemVi, targetYear } = params;
  const nominalAge = timing?.nominalAge;
  const lifeStage = deriveLifeStage(nominalAge);
  const isPostThirty = typeof nominalAge === 'number' ? nominalAge >= 30 : lifeStage !== 'youth';
  const menhCluster = classifyStarCluster(menhPalace);
  const thanDomainChapterId = mapThanPalaceToChapterId(thanPalace?.palaceName);
  const menhThanArcVi = buildMenhThanArcText(menhPalace, thanPalace, lifeStage, nominalAge);
  const menhCucPlainVi = translateMenhCucRelationPlain(
    chartMeta?.menhCucRelationVi,
    chartMeta?.napAmVi,
    chartMeta?.cucNameVi,
  );

  // Strictly separated 3-layer Tứ Hóa: Bản Mệnh vs Đại Hạn vs Lưu Niên
  const banMenhSihua: readonly ReadingSihuaTransformInput[] =
    timing?.banMenhSihua && timing.banMenhSihua.length > 0
      ? timing.banMenhSihua
      : allPalaces.flatMap(extractPalaceNatalSihua);
  const daiHanSihua: readonly ReadingSihuaTransformInput[] = timing?.daiHanSihua ?? [];
  const luuNienSihua: readonly ReadingSihuaTransformInput[] = timing?.luuNienSihua ?? [];

  const luuNienStemVi = (timing?.yearCanChiVi ?? annual?.yearCanChiVi ?? '').trim().split(/\s+/)[0] || undefined;

  const dhBranch = resolveAuthoritativeTimingBranch(timing, 'daiHanPalaceBranch', annual?.activeDaiHanPalaceBranch);
  const lnBranch = resolveAuthoritativeTimingBranch(timing, 'luuNienPalaceBranch', annual?.luuNienPalaceBranch);
  const thBranch = resolveAuthoritativeTimingBranch(timing, 'tieuHanPalaceBranch', annual?.tieuHanPalaceBranch);

  const activeDaiHanPalace = dhBranch != null ? findPalaceByBranch(allPalaces, dhBranch) : undefined;
  const activeLuuNienPalace = lnBranch != null ? findPalaceByBranch(allPalaces, lnBranch) : undefined;
  const activeTieuHanPalace = thBranch != null ? findPalaceByBranch(allPalaces, thBranch) : undefined;

  const sihuaCollisions = detectMultiLayerSihuaCollisions({
    banMenh: banMenhSihua,
    daiHan: daiHanSihua,
    luuNien: luuNienSihua,
    allPalaces,
    natalYearStemVi: lunarYearStemVi,
    daiHanStemVi: timing?.daiHanStemVi,
    luuNienStemVi,
    targetYear: timing?.targetYear ?? annual?.targetYear ?? targetYear,
  });

  return {
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    lifeStage,
    isPostThirty,
    menhCluster,
    ...(menhPalace ? { menhPalace } : {}),
    ...(thanPalace ? { thanPalace } : {}),
    ...(thanDomainChapterId ? { thanDomainChapterId } : {}),
    menhThanArcVi,
    ...(menhCucPlainVi ? { menhCucPlainVi } : {}),
    banMenhSihua,
    daiHanSihua,
    luuNienSihua,
    ...(timing?.daiHanStemVi ? { daiHanStemVi: timing.daiHanStemVi } : {}),
    ...(luuNienStemVi ? { luuNienStemVi } : {}),
    ...(lunarYearStemVi ? { natalYearStemVi: lunarYearStemVi } : {}),
    sihuaCollisions,
    ...(activeDaiHanPalace ? { activeDaiHanPalace } : {}),
    ...(activeLuuNienPalace ? { activeLuuNienPalace } : {}),
    ...(activeTieuHanPalace ? { activeTieuHanPalace } : {}),
    ...(timing?.activeBaziDaiVan ? { activeBaziDaiVan: timing.activeBaziDaiVan } : {}),
    ...(timing?.activeBaziDaiVanVi ? { activeBaziDaiVanVi: timing.activeBaziDaiVanVi } : {}),
    ...(timing?.baziPhuUcDungThanVi ? { baziPhuUcDungThanVi: timing.baziPhuUcDungThanVi } : {}),
  };
}

// ---------------------------------------------------------------------------
// Classical Star Archetypes, Brightness, VCD & Tuần–Triệt Polarity (P1)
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
    'tai-dien': 'dòng tiền vận hành theo sự xoay vòng linh hoạt, đòi hỏi kỷ luật để tránh phân tán sang quá nhiều nhánh',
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
    'nghe': 'lợi thế ở các vai trò đòi hỏi kỷ luật thực thi, quản trị tài chính, vận hành thực chiến hoặc thương mại',
    'tai-dien': 'trực giác mạnh với dòng tiền thực và tài sản hữu hình, chuộng tích lũy chắc tay từng chặng',
    'tinh-cam': 'tình cảm biểu đạt qua trách nhiệm thiết thực nhiều hơn lời nói mềm mỏng, dễ cứng nếu giữ nguyên tắc quá chặt',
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
    'ban-than': 'nội lực sắc, cá tính rõ nét, coi trọng nguyên tắc danh dự nhưng cũng dễ phản ứng gắt khi bị chạm giới hạn',
    'nghe': 'khả năng bám mục tiêu cao trong quản trị, pháp lý, điều hành kỷ luật hoặc mảng đòi hỏi bản lĩnh xử lý phức tạp',
    'tai-dien': 'tài chính gắn với năng lực cạnh tranh và kỷ luật hợp đồng; mọi khoản cam kết đều đòi hỏi minh bạch điều khoản',
    'tinh-cam': 'cảm xúc sâu và có tính sở hữu rõ, cần giữ cân bằng giữa sự thẳng thắn và khoảng tin cậy',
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
    'tai-dien': 'nhạy bén với kênh thu nhập mới và cơ hội biến động, đòi hỏi hàng rào kiểm soát chi tiêu chặt chẽ',
    'tinh-cam': 'nhiều sắc thái thu hút và trải nghiệm xã giao, đòi hỏi ranh giới cam kết minh bạch để tạo độ bền',
    'theo-nam': 'mở ra nhiều mối giao tiếp và lời mời hợp tác, đòi hỏi chọn lọc trọng tâm thay vì dàn trải',
  },
  'Cự Môn': {
    'ban-than': 'óc phản biện sắc, ưa kiểm chứng cặn kẽ từng chi tiết, mạnh về diễn đạt nhưng dễ nảy sinh hoài nghi khi quá căng',
    'nghe': 'sở trường phân tích, nghiên cứu, tư vấn, luật lệ, giảng dạy hoặc công việc dựa trên lập luận và ngôn ngữ',
    'tai-dien': 'nguồn thu gắn với chuyên môn lập luận và xử lý thông tin; minh bạch thỏa thuận giúp giảm tranh cãi',
    'tinh-cam': 'giao tiếp thẳng thắn là chìa khóa quyết định; tiết chế cách nói gay gắt khi bất đồng giúp giữ hòa khí',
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
    'tinh-cam': 'thiên về sự bao dung và chăm lo thực chất, đôi khi dễ mang giọng điệu chỉ dẫn hơn là lắng nghe',
    'theo-nam': 'vận trình mang sắc thái rà soát rủi ro, chọn bước đi chắc chắn và nhờ kinh nghiệm dẫn đường',
  },
  'Thất Sát': {
    'ban-than': 'ý chí độc lập mạnh, dám đối diện thử thách trực diện và không ngại tự mở lối đi riêng',
    'nghe': 'nổi bật ở môi trường cạnh tranh cao, mở thị trường mới, kỹ thuật chuyên sâu hoặc vai trò cần quyết đoán',
    'tai-dien': 'biên độ lên xuống của dòng tiền rõ hơn mức trung bình, đòi hỏi quỹ đệm vững trước mọi quyết định lớn',
    'tinh-cam': 'tính độc lập cao nên dễ xảy ra va chạm cái tôi nếu thiếu phân định không gian và lắng nghe kịp thời',
    'theo-nam': 'giai đoạn kích hoạt tinh thần đột phá và tái cấu trúc, đòi hỏi tính kỹ biên độ an toàn trước khi đổi hướng',
  },
  'Phá Quân': {
    'ban-than': 'tinh thần tiên phong cải tổ, sẵn sàng phá bỏ lối mòn cũ để dựng cấu trúc mới, trải nghiệm nhiều bước ngoặt',
    'nghe': 'mạnh về đổi mới, tái thiết dự án, khởi tạo hướng đi chưa có tiền lệ hơn là lặp lại quy trình cố định',
    'tai-dien': 'dòng tiền có xu hướng vào mạnh – ra mạnh theo từng đợt tái đầu tư, đòi hỏi khóa chặt phần tích lũy lõi',
    'tinh-cam': 'nhịp cảm xúc chuyển biến rõ nét theo từng chặng đời, cần sự thấu hiểu trước các thay đổi lớn',
    'theo-nam': 'vận trình mang tín hiệu đổi mới cấu trúc hoặc khép lại cách làm cũ để mở vòng chu kỳ kế tiếp',
  },
};

const TRANG_SINH_CONTEXT_VI: Readonly<Record<string, string>> = {
  'Tràng Sinh': 'nhịp khí khởi phát giàu sức sinh trưởng và dư địa mở rộng',
  'Mộc Dục': 'nhịp chuyển tiếp dễ dao động cảm xúc, đòi hỏi giữ độ ổn định nội tâm',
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
  'Tử Phù': 'đòi hỏi giữ kỷ luật chi tiết và kiểm chứng kỹ rủi ro',
  'Tuế Phá': 'dễ phát sinh xu hướng phản biện mạnh hoặc đổi ngược cách làm cũ',
  'Long Đức': 'có điểm tựa hòa giải, lấy sự mềm mỏng hóa bớt va chạm',
  'Bạch Hổ': 'tạo độ quyết liệt và sức chịu áp lực cao khi vào việc khó',
  'Phúc Đức': 'hướng tới sự dung hòa và giữ tâm thế bao dung trước khác biệt',
  'Điếu Khách': 'tăng nhu cầu giao tiếp và xoay chuyển, đòi hỏi giữ chừng mực cam kết',
  'Trực Phù': 'thiên về trực diện xử lý vấn đề, nên kiểm chứng kỹ thông tin trước khi chốt',
};

function describeBrightnessNuance(
  stars: readonly TopicStarInput[],
  lifeStage: LifeStageId,
  palaceName: string,
  domainId: CoreChapterDomain,
): string {
  const levels = stars
    .map((s) => formatBrightnessVi(s.brightness))
    .filter((b): b is string => Boolean(b));
  if (levels.length === 0) return '';
  const hasMieuVuong = levels.some((l) => l === 'Miếu' || l === 'Vượng');
  const hasDac = levels.some((l) => l === 'Đắc');
  const hasHam = levels.some((l) => l === 'Hãm');
  const hasBinh = levels.some((l) => l === 'Bình');

  const domainGoal: Readonly<Record<CoreChapterDomain, string>> = {
    'ban-than': 'nội lực bản mệnh và độ tự chủ',
    nghe: 'năng lực chuyên môn và sức gánh vác công việc',
    'tai-dien': 'khả năng tích lũy tài sản và giữ thanh khoản',
    'tinh-cam': 'sự ổn định cảm xúc và nền nếp gia đạo',
    'theo-nam': 'độ chủ động và sức xoay xở trong chu kỳ hạn',
  };
  const goal = domainGoal[domainId];

  if (hasMieuVuong && !hasHam) {
    return `Chính tinh đắc thế Miếu/Vượng tại ${palaceName} giúp ${goal} hiển lộ sáng rõ và bền tay.`;
  }
  if (hasMieuVuong && hasHam) {
    return `Cung ${palaceName} hội tụ cả sao sáng lẫn sao Hãm, tạo thế song hành giữa mũi nhọn nổi bật và góc khuất cần tự tiết chế cho ${goal}.`;
  }
  if (hasDac && !hasHam) {
    return `Độ sáng Đắc địa tại ${palaceName} tạo nền đủ vững để ${goal} phát huy thực chất khi đặt đúng môi trường và kỷ luật.`;
  }
  if (hasHam && !hasMieuVuong) {
    return lifeStage === 'mature' || lifeStage === 'consolidating'
      ? `Chính tinh ở thế Hãm tại ${palaceName} vốn đòi hỏi trải nghiệm dài hơi mới thuần hóa góc cạnh; ở độ tuổi chín muồi, điểm cốt yếu là giữ sự tỉnh táo cho ${goal}.`
      : `Do chính tinh tọa thế Hãm tại ${palaceName}, nhịp mở cho ${goal} dễ có độ trễ buổi đầu và cần cát tinh hội chiếu để xoay chuyển sang thế vững.`;
  }
  if (hasBinh) {
    return `Độ sáng Bình hòa tại ${palaceName} giữ ${goal} ở nhịp đều, sắc thái nghiêng thuận hay gắt phụ thuộc rõ vào cát – sát chiếu từ tam phương.`;
  }
  return '';
}

/**
 * Dedicated Vô Chính Diệu (VCD) classical analysis:
 * (a) Tuần/Triệt/Tam Không shielding vs unshielded VCD,
 * (b) Đối cung borrowed Chính tinh + brightness (strictly chiếu/mượn chiếu, NEVER cư trực tiếp!),
 * (c) Tam Hợp anchor density (e.g., Toàn Hãm vs Miếu/Vượng wings).
 */
function describeVcdStructure(
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  domainId: CoreChapterDomain,
): string {
  const hasTamKhong =
    palace.tuanTrung ||
    palace.trietLo ||
    (palace.tamKhongTypes && palace.tamKhongTypes.length > 0) ||
    palace.minorStars.some((s) => s.name === 'Địa Không' || s.name === 'Thiên Không');

  const shieldMarks = [
    palace.tuanTrung ? 'Tuần Trung' : '',
    palace.trietLo ? 'Triệt Lộ' : '',
    palace.minorStars.some((s) => s.name === 'Địa Không') ? 'Địa Không' : '',
    palace.minorStars.some((s) => s.name === 'Thiên Không') ? 'Thiên Không' : '',
  ].filter(Boolean);

  const shieldClause = hasTamKhong
    ? `nhờ có ${joinListVi(shieldMarks.length > 0 ? shieldMarks : ['Tam Không'])} án ngữ làm lớp che chắn nên thế Vô Chính Diệu bớt chao đảo trước tác động ngoại cảnh`
    : 'do không có Tuần–Triệt hay Không tinh che chắn nên bản cung khá nhạy với môi trường và phụ thuộc mạnh vào lực chiếu bên ngoài';

  let oppClause = '';
  if (palace.borrowedMajorStars.length > 0) {
    const firstB = palace.borrowedMajorStars[0]!;
    const trait = MAJOR_STAR_DOMAIN_TRAITS[firstB.name]?.[domainId];
    const brLevels = palace.borrowedMajorStars
      .map((s) => formatBrightnessVi(s.brightness))
      .filter((b): b is string => Boolean(b));
    const brHint = brLevels.some((l) => l === 'Miếu' || l === 'Vượng')
      ? 'ở thế sáng (Miếu/Vượng) nên tạo lực kéo định hướng khá rõ'
      : brLevels.some((l) => l === 'Hãm')
        ? 'ở thế Hãm nên lực chiếu gián tiếp dễ mang theo độ chông chênh nếu thiếu kỷ luật giữ trục'
        : 'ở mức Đắc/Bình nên đóng vai trò tham chiếu bổ trợ';
    oppClause = `Đối cung đưa bộ sao mượn chiếu ${palace.borrowedMajorStars.map(formatStarLabel).join(' – ')} (${brHint}${trait ? `, gợi ${trait}` : ''}) — lưu ý đây là lực xung chiếu gián tiếp, không tính như chính tinh cư trực tiếp.`;
  }

  let triadClause = '';
  if (allPalaces.length >= 12) {
    const [t1Idx, t2Idx] = getTamHopIndices(palace.branchIndex);
    const t1 = findPalaceByBranch(allPalaces, t1Idx);
    const t2 = findPalaceByBranch(allPalaces, t2Idx);
    const triadStars = [t1, t2]
      .filter((p): p is TopicPalaceInput => Boolean(p))
      .flatMap((p) => p.majorStars);
    if (triadStars.length > 0) {
      const brightCount = triadStars.filter((s) => {
        const b = formatBrightnessVi(s.brightness);
        return b === 'Miếu' || b === 'Vượng' || b === 'Đắc';
      }).length;
      const hamCount = triadStars.filter((s) => formatBrightnessVi(s.brightness) === 'Hãm').length;
      if (hamCount === triadStars.length) {
        triadClause = `Hai cánh Tam Hợp (${t1?.palaceName ?? ''} – ${t2?.palaceName ?? ''}) đều rơi vào thế Toàn Hãm nên điểm tựa nền khá mỏng, càng đòi hỏi chọn môi trường kỷ luật và tránh quyết định mạo hiểm đơn độc.`;
      } else if (brightCount >= 2 && hamCount === 0) {
        triadClause = `Hai cánh Tam Hợp quy tụ chính tinh sáng (${t1?.palaceName ?? ''} – ${t2?.palaceName ?? ''}), tạo khung nâng đỡ thực chất cho cung Vô Chính Diệu.`;
      } else if (hamCount > 0 && brightCount > 0) {
        triadClause = `Hai cánh Tam Hợp mang thế sáng – tối đan xen, nên mức ổn định phụ thuộc rõ vào cát tinh hội tụ và lựa chọn môi trường thực tế.`;
      }
    }
  }

  return [
    ensureSentence(`Cung ${palace.palaceName} (${palace.branchVi}) thuộc thế Vô Chính Diệu; ${shieldClause}`),
    oppClause,
    triadClause,
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Tuần Trung vs Triệt Lộ Polarity Modulation:
 * - Differentiates Triệt Lộ (strongest cut before ~30, relaxes in post-30/mature life)
 *   vs Tuần Trung (continuous tempering enclosure throughout life).
 * - Distinguishes 3 polarity cases: (1) VCD shielded, (2) Hãm/Sát/Kỵ checked or phản vi kỳ,
 *   (3) Bright Miếu/Vượng damped early.
 */
const HEAVY_SAT_CHECK_SET: ReadonlySet<string> = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
]);

function describeTuanTrietModulation(
  palace: TopicPalaceInput,
  lifeStage: LifeStageId,
  isPostThirty: boolean,
  nominalAge?: number,
): string {
  if (!palace.tuanTrung && !palace.trietLo) return '';
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const hasHam = palace.majorStars.some((s) => formatBrightnessVi(s.brightness) === 'Hãm');
  const hasKy = [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.sihuaTransform === 'Hóa Kỵ' || s.name === 'Hóa Kỵ',
  );
  const residentLucSat = palace.minorStars.filter((s) => HEAVY_SAT_CHECK_SET.has(s.name));
  const hasLucSat = residentLucSat.length > 0;
  const hasThienMa = palace.minorStars.some((s) => s.name === 'Thiên Mã');
  const hasHeavyFriction = hasHam || hasKy || hasLucSat;

  const frictionTag = [
    hasHam ? 'sao Hãm' : '',
    hasLucSat ? 'sát tinh' : '',
    hasKy ? 'Hóa Kỵ' : '',
  ]
    .filter(Boolean)
    .join('/');

  const ageLabel = typeof nominalAge === 'number' ? `ở tuổi ${nominalAge}` : isPostThirty ? 'sau ngưỡng 30 tuổi' : 'ở tiền vận';

  if (palace.tuanTrung && palace.trietLo) {
    if (isVcd) {
      return `Cả Tuần Trung lẫn Triệt Lộ cùng đóng tại ${palace.palaceName} tạo lớp chắn kép cho thế Vô Chính Diệu, lọc mạnh nhiễu bên ngoài nhưng làm nhịp mở đầu đi chậm.`;
    }
    return hasHeavyFriction
      ? `Tuần Trung và Triệt Lộ đồng cung tại ${palace.palaceName} ghìm chặt độ sắc của ${frictionTag}; lực cắt của Triệt dịu dần sau tuổi 30 trong khi Tuần tiếp tục bao bọc để cục diện chín muồi hơn.`
      : `Tuần Trung cùng Triệt Lộ án ngữ tại ${palace.palaceName} tạo độ ghìm kép lên chính tinh sáng; ${isPostThirty ? `khi đã qua tiền vận (${ageLabel}), lực cản của Triệt nới dần nhưng Tuần vẫn đòi hỏi sự bền bỉ đường dài` : 'nửa đầu chu kỳ dễ gặp độ trễ hoặc phải đổi lối trước khi bứt tốc'}.`;
  }

  if (palace.trietLo) {
    if (isVcd) {
      return isPostThirty
        ? `Triệt Lộ đóng tại cung Vô Chính Diệu ${palace.palaceName} từng tạo lớp lọc mạnh thời trẻ; bước sang ${ageLabel}, độ cắt gắt đã dịu đi nhiều, giữ lại sự tỉnh táo hơn là cản trở.`
        : `Triệt Lộ án ngữ tại cung Vô Chính Diệu ${palace.palaceName} vừa đóng vai trò lá chắn giảm chao đảo, vừa tạo bước rẽ rõ ở giai đoạn trước 30 tuổi.`;
    }
    if (hasHeavyFriction) {
      return isPostThirty
        ? `Triệt Lộ tại ${palace.palaceName} làm dịu độ gắt của ${frictionTag} từ sớm; ${lifeStage === 'mature' ? `ở tuổi ${nominalAge ?? 'hậu vận'}, lực cắt của Triệt đã nới lỏng, để lại sự chững chạc đã qua thử thách` : 'càng qua ngưỡng 30, thế cung càng chuyển từ gò bó sang thực tế, vững tay hơn'}.`
        : `Triệt Lộ tại ${palace.palaceName} cắt bớt phần sắc nhọn của ${frictionTag} ngay từ tiền vận, giúp tránh va chạm cực đoan khi chịu đi qua giai đoạn rèn nền ban đầu.`;
    }
    const maNote = hasThienMa ? ' (nhất là khi có Thiên Mã dễ rơi vào thế Mã lạc Không Vong, làm giảm độ bốc tức thời)' : '';
    return isPostThirty
      ? `Triệt Lộ tại ${palace.palaceName}${maNote} vốn gây lực cắt rõ nhất ở giai đoạn trước 30 tuổi; đến ${ageLabel}, độ cản này đã nới dần, cho phép nền chính tinh sáng phát huy thực chất hơn.`
      : `Triệt Lộ án ngữ tại ${palace.palaceName}${maNote} tạo độ ghìm đáng kể ở tiền vận, dễ xuất hiện bước ngoặt đổi hướng trước tuổi 30 rồi mới mở thông ở chặng sau.`;
  }

  // Tuần Trung only
  if (isVcd) {
    return `Tuần Trung bao bọc cung Vô Chính Diệu ${palace.palaceName} đóng vai trò lớp che chắn xuyên suốt, giữ thế cung khỏi dao động quá biên độ và chín muồi dần theo thời gian.`;
  }
  if (hasHeavyFriction) {
    return `Tuần Trung án ngữ tại ${palace.palaceName} hoạt động như vành đai tiết chế liên tục, kiềm bớt độ gắt của ${frictionTag} — mở cửa cho thế phản vi kỳ khi biết giữ kỷ luật và độ lì đường dài.`;
  }
  return `Tuần Trung đóng tại ${palace.palaceName} tạo lớp tiết chế bền bỉ suốt nhiều chặng, làm chính tinh sáng phát lộ theo nhịp tích tụ chậm chắc thay vì bùng phát ngắn hạn.`;
}

function describePalaceFactualHeader(palace: TopicPalaceInput): string {
  const marks = [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` (${marks.join(' và ')} án ngữ)` : '';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const majors = palace.majorStars.map(formatStarLabel).join(' – ');
    return `cung ${palace.palaceName} tại chi ${palace.branchVi} có ${majors} tọa thủ${markSuffix}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map(formatStarLabel).join(' – ');
    return `cung ${palace.palaceName} tại chi ${palace.branchVi} thuộc thế Vô Chính Diệu${markSuffix}, mượn chiếu từ đối cung gồm ${borrowed} (chỉ xét chiếu, không tính như chính tinh cư trực tiếp)`;
  }
  return `cung ${palace.palaceName} tại chi ${palace.branchVi} thuộc thế Vô Chính Diệu${markSuffix}`;
}

function describeSnapshotBrief(snap: ReadingPalaceSnapshot, includeCung = true): string {
  const prefix = includeCung ? `cung ${snap.palaceName}` : snap.palaceName;
  const marks = [snap.tuanTrung ? 'Tuần Trung' : '', snap.trietLo ? 'Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` (${marks.join(' & ')})` : '';
  if (!snap.voChinhDieu && snap.directMajorStarsVi.length > 0) {
    return `${prefix} tại ${snap.branchVi} có ${snap.directMajorStarsVi.join(' – ')}${markSuffix}`;
  }
  if (snap.borrowedMajorStarsVi.length > 0) {
    return `${prefix} tại ${snap.branchVi} Vô Chính Diệu, mượn chiếu ${snap.borrowedMajorStarsVi.join(' – ')}${markSuffix}`;
  }
  return `${prefix} tại ${snap.branchVi} Vô Chính Diệu${markSuffix}`;
}

function snapshotFromPalace(
  palace: TopicPalaceInput,
  ageMeta?: ReadingPalaceAgeMeta,
): ReadingPalaceSnapshot {
  const cat = extractResidentPhuTinh(palace, 'cat');
  const sat = extractResidentPhuTinh(palace, 'sat');
  const sihua = extractPalaceNatalSihua(palace).map((t) => formatSihuaHostLabel(t.starName, t.transformVi));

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
// Rule Classification, Prioritization & Natural Scholarly Phrasing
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

function describeSnapshotCompact(snap: ReadingPalaceSnapshot): string {
  const marks = [snap.tuanTrung ? 'Tuần' : '', snap.trietLo ? 'Triệt' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? ` · ${marks.join(' & ')}` : '';
  if (!snap.voChinhDieu && snap.directMajorStarsVi.length > 0) {
    return `${snap.palaceName} (${snap.branchVi}: ${snap.directMajorStarsVi.join(' – ')}${markSuffix})`;
  }
  if (snap.borrowedMajorStarsVi.length > 0) {
    return `${snap.palaceName} (${snap.branchVi}: Vô Chính Diệu — mượn chiếu ${snap.borrowedMajorStarsVi.join(' – ')}${markSuffix})`;
  }
  return `${snap.palaceName} (${snap.branchVi}: Vô Chính Diệu${markSuffix})`;
}

function cleanRuleMeaning(rule: EvidenceMatchedRule): string {
  return stripRepeatedDisclaimers(rule.meaningVi)
    .replace(
      /^(?:Nguồn|Sách|Tân Biên)\s+(?:đánh giá|ghi nhận|mô tả|nêu rõ|nêu|lưu ý|xếp|xét|gợi ý|gợi|nhấn mạnh|nhấn|đề cập|liên hệ|bàn đến|nhận xét|nhìn nhận|cảnh báo|cho rằng|chỉ ra)\s+(?:rằng\s+)?/i,
      '',
    )
    .replace(
      /^(?:Đây là|Bố cục này\s+(?:lưu ý|cho thấy|gợi ý|mở ra|nhấn mạnh)|Bố cục sao\s+(?:mở ra|cho thấy|lưu ý|gợi ý|nêu rõ)|Thế sao\s+(?:mở ra|cho thấy|lưu ý|gợi ý)|Cấu trúc sao\s+(?:cho thấy|nêu rõ|mở ra|lưu ý|gợi ý)|Cách cục này\s+(?:cho thấy|mở ra|lưu ý))\s+(?:rằng\s+)?/i,
      '',
    )
    .replace(/^Đây là\s+/i, '')
    .replace(/^Theo cách đọc này,\s*/i, '')
    .replace(/^Cách đọc này\s+/i, '')
    .trim();
}

/**
 * Formats a rule into natural scholarly Vietnamese prose — NEVER outputs awkward
 * verb-to-clause collisions (`"mang đến bố cục này lưu ý..."`, `"tạo nên cấu trúc sao..."`)
 * or `"<Star> cư trực tiếp tại <Palace> cho thấy <Star>..."` self-duplication!
 */
function formatRuleNatural(
  rule: EvidenceMatchedRule,
  isBorrowed: boolean,
  variantIndex = 0,
): string {
  const meaning = cleanRuleMeaning(rule);
  if (!meaning) return '';

  const normTerm = rule.term.toLowerCase().trim();
  const normMeaning = meaning.toLowerCase();
  const alreadyMentionsTerm =
    normTerm.length >= 3 &&
    (normMeaning.startsWith(normTerm) || normMeaning.slice(0, 48).includes(normTerm));
  const startsWithFullClause =
    /^(?:cung |tại |dù |nếu |khi |người |nguyên tắc |cực |về |việc |năm |bố cục |cấu trúc |thế sao |đây là |dễ |thường |có thể )/i.test(
      meaning,
    );

  if (isStructuralEvidenceRule(rule)) {
    if (alreadyMentionsTerm) return ensureSentence(meaning);
    return ensureSentence(`Trên trục ${rule.palace}, ${lowerFirstVi(meaning)}`);
  }

  if (isBorrowed) {
    if (alreadyMentionsTerm || startsWithFullClause) {
      return ensureSentence(`Từ diện chiếu sang ${rule.palace}, ${lowerFirstVi(meaning)}`);
    }
    return ensureSentence(`Từ diện chiếu sang ${rule.palace}, ${rule.term} góp thêm ${lowerFirstVi(meaning)}`);
  }

  if (alreadyMentionsTerm) {
    return ensureSentence(meaning);
  }
  if (startsWithFullClause) {
    return ensureSentence(`Tại ${rule.palace} (${rule.term}), ${lowerFirstVi(meaning)}`);
  }

  const connectors = [
    `${rule.term} tại ${rule.palace}: ${lowerFirstVi(meaning)}`,
    `thế ${rule.term} tại ${rule.palace} gợi ${lowerFirstVi(meaning)}`,
    `tại ${rule.palace}, ${rule.term} mang sắc thái ${lowerFirstVi(meaning)}`,
  ];
  return ensureSentence(connectors[variantIndex % connectors.length]!);
}

// ---------------------------------------------------------------------------
// Independent Bát Tự Cross-Check Block (Sanitized & Anti-Echo on Điều Hậu)
// ---------------------------------------------------------------------------

function buildBaziBlockFromPacket(
  packet: ReadingEvidencePacket,
  domainId: CoreChapterDomain,
): ChapterBaziBlockV2 | undefined {
  const cc = packet.crossCheck;
  if (!cc) return undefined;
  // Keep full `dieuHauNoteVi` ONLY in Chapter 1 (`ban-than`) to prevent 3x verbatim echo across `ban-than` / `tat-ach` / `theo-nam`!
  const includeDieuHauNote = domainId === 'ban-than' && Boolean(cc.dieuHauNoteVi);
  return {
    verdict: cc.verdict,
    verdictLabelVi: sanitizeConsumerProse(cc.verdictLabelVi),
    tuviDirection: cc.tuviDirection,
    baziDirection: cc.baziDirection,
    summaryVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.baziSummaryVi), 88),
    ...(cc.comparisonSummaryVi
      ? {
          comparisonSummaryVi: trimClauseToWordBudget(
            stripRepeatedDisclaimers(cc.comparisonSummaryVi),
            58,
          ),
        }
      : {}),
    practicalShiftVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.practicalShiftVi), 55),
    baziSourceId: cc.baziSourceId,
    baziSourceVi: stripInternalCorpusMarkers(cc.baziSourceVi),
    flipConditionVi: sanitizeConsumerProse(cc.flipConditionVi),
    ...(includeDieuHauNote && cc.dieuHauNoteVi
      ? {
          dieuHauNoteVi: trimClauseToWordBudget(stripRepeatedDisclaimers(cc.dieuHauNoteVi), 55),
        }
      : {}),
    ...(cc.dieuHauSourceVi ? { dieuHauSourceVi: stripInternalCorpusMarkers(cc.dieuHauSourceVi) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Layer 1: Lead Paragraph (~105–135w, Cluster-Aware, Zero Cloned Mad-Libs,
//          Counterfactual-Isolated!)
// ---------------------------------------------------------------------------

function getChapterLeadOpening(
  id: CoreChapterDomain,
  palaces: readonly TopicPalaceInput[],
  cluster: StarClusterArchetype,
  targetYear?: number,
): string {
  const primary = palaces[0];
  const secondary = palaces[1];
  if (!primary) {
    switch (id) {
      case 'ban-than':
        return 'Cốt cách và mạch phát triển dài hạn của lá số mở ra từ cấu trúc cung Mệnh và Phúc Đức.';
      case 'nghe':
        return 'Định hướng sự nghiệp và cách tạo lập vị thế công việc neo vào trục cung Quan Lộc.';
      case 'tai-dien':
        return 'Cách vận hành dòng tiền và tích lũy điền sản được đọc trên trục Tài Bạch – Điền Trạch.';
      case 'tinh-cam':
        return 'Bức tranh hôn nhân và sự đồng hành dài hạn phản chiếu trực tiếp qua cung Phu Thê.';
      case 'theo-nam':
        return `Vận trình năm ${targetYear ?? 'đang xét'} mở ra trên nền Đại Hạn hiện hành phối hợp với Lưu Niên và Tiểu Hạn.`;
    }
  }

  const p1 = describePalaceFactualHeader(primary);
  const p2 = secondary ? describePalaceFactualHeader(secondary) : '';

  switch (id) {
    case 'ban-than':
      if (cluster === 'sat-pha-liem-tham') {
        return p2
          ? `Khí chất hành động và sức bật tự thân của lá số đặt nền tại ${p1}, đồng thời lấy hậu thuẫn tinh thần từ ${p2}.`
          : `Khí chất hành động và bản lĩnh tự thân của lá số định hình ngay từ ${p1}.`;
      }
      if (cluster === 'tu-phu-vu-tuong') {
        return p2
          ? `Cốt cách chững chạc và trục tự chủ của đương số khởi nguồn từ ${p1}, song hành cùng nền ${p2}.`
          : `Cốt cách chững chạc và trục tự chủ của đương số khởi nguồn từ ${p1}.`;
      }
      if (cluster === 'vcd') {
        return p2
          ? `Trục bản mệnh mở ra với thế chuyển hóa mềm dẻo từ ${p1}, phối chiếu trực tiếp cùng ${p2}.`
          : `Trục bản mệnh mở ra với thế chuyển hóa mềm dẻo từ ${p1}.`;
      }
      return p2
        ? `Nền khí chất và bản sắc nội tại của lá số định hình từ ${p1}, nối mạch trực tiếp với ${p2}.`
        : `Nền khí chất và bản sắc nội tại của lá số định hình từ ${p1}.`;
    case 'nghe':
      if (cluster === 'sat-pha-liem-tham') {
        return `Trên phương diện sự nghiệp, thế mở đường và sức va đập thực chiến hiện rõ qua ${p1}.`;
      }
      if (cluster === 'vcd') {
        return `Đường công danh của lá số không đi theo khuôn cứng mà tùy biến theo ngoại cảnh, đặt nền trên ${p1}.`;
      }
      return `Trục sự nghiệp và cách khẳng định vị thế chuyên môn neo chặt vào ${p1}.`;
    case 'tai-dien':
      return p2
        ? `Mạch tài khí và khả năng giữ nền điền sản hiện hình qua ${p1}, đặt trong thế soi chiếu cùng ${p2}.`
        : `Mạch tài khí và nền tích sản của đương số hiện hình qua ${p1}.`;
    case 'tinh-cam':
      if (cluster === 'vcd') {
        return `Đời sống tình cảm và cách chọn bạn đời mang độ tùy biến cao, phản chiếu qua ${p1}.`;
      }
      return `Nhịp gắn kết hôn nhân và chuẩn mực đồng hành dài hạn được định sắc từ ${p1}.`;
    case 'theo-nam':
      return p2
        ? `Bước vào năm ${targetYear ?? 'đang xét'}, trọng tâm vận trình dịch chuyển qua ${p1}, cộng hưởng cùng ${p2}.`
        : `Bước vào năm ${targetYear ?? 'đang xét'}, nhịp biến chuyển của lá số dồn lực vào ${p1}.`;
  }
}

function buildMixedContrastSentences(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly favLead: EvidenceMatchedRule;
  readonly fricLead: EvidenceMatchedRule;
  readonly primaryPalaceNames: readonly string[];
}): readonly [string, string] {
  const { id, palaces, favLead, fricLead, primaryPalaceNames } = params;
  const favBorrowed = isRuleBorrowedOrAspect(favLead, primaryPalaceNames);
  const fricBorrowed = isRuleBorrowedOrAspect(fricLead, primaryPalaceNames);
  const favBody = lowerFirstVi(formatRuleNatural(favLead, favBorrowed, 0));
  const fricBody = lowerFirstVi(formatRuleNatural(fricLead, fricBorrowed, 1));

  // Preserve exact contract for synthetic unit test (palaces.length === 0)
  if (palaces.length === 0) {
    return [
      trimClauseToWordBudget(`Về mặt thuận lợi, ${favBody}`, 42),
      trimClauseToWordBudget(`Ở chiều ngược lại, cần tính trước lực cản khi ${fricBody}`, 42),
    ];
  }

  // Distinct scholarly contrast frames per chapter domain — ZERO cloned Mad-Libs!
  switch (id) {
    case 'ban-than':
      return [
        trimClauseToWordBudget(`Điểm tựa sáng của bản mệnh nằm ở chỗ ${favBody}`, 42),
        trimClauseToWordBudget(`Song sức ép nội tại lại hiện lên khi ${fricBody}`, 42),
      ];
    case 'nghe':
      return [
        trimClauseToWordBudget(`Đà tiến sự nghiệp mở ra nhờ ${favBody}`, 42),
        trimClauseToWordBudget(`Tuy vậy, điểm dễ phát sinh ma sát nằm ở chỗ ${fricBody}`, 42),
      ];
    case 'tai-dien':
      return [
        trimClauseToWordBudget(`Nền tích lũy có cửa khởi sắc khi ${favBody}`, 42),
        trimClauseToWordBudget(`Trái lại, biên độ hao tán cần giữ chừng đến từ việc ${fricBody}`, 42),
      ];
    case 'tinh-cam':
      return [
        trimClauseToWordBudget(`Mạch nâng đỡ gia đạo hiển lộ khi ${favBody}`, 42),
        trimClauseToWordBudget(`Bù lại, thử thách trong nhịp chung sống phát sinh từ chỗ ${fricBody}`, 42),
      ];
    case 'theo-nam':
      return [
        trimClauseToWordBudget(`Cửa mở của năm hạn khởi từ chỗ ${favBody}`, 42),
        trimClauseToWordBudget(`Đồng thời, ngưỡng thử thách trong chu kỳ này đòi hỏi lưu tâm khi ${fricBody}`, 42),
      ];
  }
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
  readonly lifeStage: LifeStageId;
  readonly chapterLedger: ClauseLedger;
}): { readonly leadParagraphVi: string } {
  const {
    id,
    palaces,
    primaryPalaceNames,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
    lifeStage,
    chapterLedger,
  } = params;
  const primary = palaces[0];
  const cluster = classifyStarCluster(primary);
  const opening = getChapterLeadOpening(id, palaces, cluster, targetYear);

  const favorable = tuviRules.filter((r) => r.direction === 'steady');
  const friction = tuviRules.filter((r) => r.direction === 'friction');
  const neutral = tuviRules.filter((r) => r.direction === 'undetermined');

  const baziVerdictLine = (() => {
    if (!baziBlock) return '';
    if (baziBlock.verdict === 'cung_huong') {
      const lines: Readonly<Record<CoreChapterDomain, string>> = {
        'ban-than': 'Đặt song song với hệ Bát Tự độc lập, mạch bản mệnh và Tứ Trụ cùng ghi nhận nhịp Cùng hướng.',
        nghe: 'Đối chiếu độc lập với trục nghề nghiệp bên Bát Tự cho thấy hai hệ Cùng hướng, củng cố độ chắc cho định hướng công việc.',
        'tai-dien': 'Cả Tử Vi lẫn mạch Tài tinh bên Bát Tự đều chỉ về nhịp Cùng hướng, giúp nhận định dòng tiền thêm nhất quán.',
        'tinh-cam': 'Khi soi cùng cung phối ngẫu bên Bát Tự, hai hệ thống độc lập gặp nhau ở nhịp Cùng hướng.',
        'theo-nam': 'Nhịp vận trình năm trên Tử Vi và Lưu Niên bên Bát Tự đang đi Cùng hướng, làm rõ trọng tâm chuyển biến.',
      };
      return lines[id];
    }
    if (baziBlock.verdict === 'khac_huong') {
      const lines: Readonly<Record<CoreChapterDomain, string>> = {
        'ban-than': 'Đặt cạnh Bát Tự độc lập, hai hệ cho tín hiệu Khác hướng về nền bản mệnh nên cần đọc tách bạch cả hai góc nhìn.',
        nghe: 'Soi sang Bát Tự sự nghiệp, hai hệ thống cho tín hiệu Khác hướng — nhắc cân nhắc cả điểm sáng lẫn áp lực nền.',
        'tai-dien': 'Giữa trục Tài–Điền Tử Vi và Tài tinh Bát Tự xuất hiện độ lệch Khác hướng, nên giữ hai mốc đối chiếu song song.',
        'tinh-cam': 'Đối chiếu cung Phu Thê với chi ngày bên Bát Tự ghi nhận nhịp Khác hướng, đòi hỏi giữ sự tinh tế khi nhìn nhận gia đạo.',
        'theo-nam': 'Giữa vận hạn Tử Vi và Lưu Niên Bát Tự năm nay có tín hiệu Khác hướng, nên giữ nguyên cả hai lớp tham chiếu thay vì ép một chiều.',
      };
      return lines[id];
    }
    const neutralLines: Readonly<Record<CoreChapterDomain, string>> = {
      'ban-than': 'Bên dưới là đối chiếu độc lập về Nhật chủ và khí hậu ngũ hành từ hệ Bát Tự.',
      nghe: 'Phần Bát Tự bên dưới bổ sung góc nhìn độc lập theo nguyệt lệnh và trục Quan–Ấn cho đường nghề.',
      'tai-dien': 'Phần Bát Tự bên dưới soi chiếu thêm sức gánh Tài tinh và nhịp tích lũy từ Tứ Trụ.',
      'tinh-cam': 'Phần Bát Tự bên dưới đối chiếu độc lập chi ngày và cung phối ngẫu để bổ sung góc nhìn gia đạo.',
      'theo-nam': 'Phần Bát Tự bên dưới đối chiếu riêng Đại Vận và Lưu Niên Tứ Trụ cho mốc thời vận năm nay.',
    };
    return neutralLines[id];
  })();

  const markUsed = (r: EvidenceMatchedRule) => {
    chapterLedger.emittedRuleIds.add(r.ruleId);
    chapterLedger.emittedFingerprints.add(fingerprintText(cleanRuleMeaning(r)));
  };

  if (tuviRules.length > 0) {
    if (favorable.length > 0 && friction.length > 0) {
      const favLead = favorable[0]!;
      const fricLead = friction[0]!;
      markUsed(favLead);
      markUsed(fricLead);
      const [favSentence, fricSentence] = buildMixedContrastSentences({
        id,
        palaces,
        favLead,
        fricLead,
        primaryPalaceNames,
      });
      const parts = [trimClauseToWordBudget(opening, 32), favSentence, fricSentence];
      const used = parts.reduce((acc, s) => acc + countWordsVi(s), 0);
      if (baziVerdictLine && used + countWordsVi(baziVerdictLine) <= 112) {
        parts.push(baziVerdictLine);
      }
      return { leadParagraphVi: parts.join(' ') };
    }

    const sentences: string[] = [opening];
    if (favorable.length > 0) {
      const picked = [...favorable.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx);
        sentences.push(
          idx === 0
            ? `Sắc thái chủ đạo nghiêng về chiều nâng đỡ: ${lowerFirstVi(clause)}`
            : `Bổ trợ thêm cho thế cung, ${lowerFirstVi(clause)}`,
        );
      });
    } else if (friction.length > 0) {
      const picked = [...friction.slice(0, 2), ...neutral.slice(0, 1)];
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx);
        sentences.push(
          idx === 0
            ? `Áp lực đáng chú ý của trục này nằm ở chỗ ${lowerFirstVi(clause)}`
            : `Đi kèm theo đó, ${lowerFirstVi(clause)}`,
        );
      });
    } else {
      const picked = neutral.slice(0, 2);
      picked.forEach((r, idx) => {
        markUsed(r);
        const borrowed = isRuleBorrowedOrAspect(r, primaryPalaceNames);
        const clause = formatRuleNatural(r, borrowed, idx);
        sentences.push(idx === 0 ? clause : `Mở rộng thêm trên trục này, ${lowerFirstVi(clause)}`);
      });
    }
    if (baziVerdictLine) sentences.push(baziVerdictLine);
    return { leadParagraphVi: trimSentenceListToWordBudget(sentences, 102) };
  }

  // Zero matched Nam Phái rules or non-Nam-Phái silo: synthesize crisp structural lead
  // (Reserve detailed Tuần/Triệt & VCD mechanics for Core section so Lead & Core NEVER echo!)
  const starTraitLine = (() => {
    if (!primary) return '';
    if (!primary.voChinhDieu && primary.majorStars.length > 0) {
      const traits = primary.majorStars
        .slice(0, 2)
        .map((s) => {
          const tr = MAJOR_STAR_DOMAIN_TRAITS[s.name]?.[id];
          return tr ? `${s.name} gợi ${tr}` : '';
        })
        .filter(Boolean);
      const line = traits.length > 0 ? ensureSentence(traits.join('; đồng thời ')) : '';
      if (line) chapterLedger.emittedFingerprints.add(fingerprintText(line));
      return line;
    }
    if (primary.borrowedMajorStars.length > 0) {
      const first = primary.borrowedMajorStars[0]!;
      const tr = MAJOR_STAR_DOMAIN_TRAITS[first.name]?.[id];
      const line = tr
        ? ensureSentence(`Do bản cung Vô Chính Diệu, lực xung chiếu từ ${first.name} ở đối cung gợi ${tr} (chỉ mang tính ảnh hưởng gián tiếp)`)
        : '';
      if (line) chapterLedger.emittedFingerprints.add(fingerprintText(line));
      return line;
    }
    return '';
  })();

  if (silo !== 'nam-phai') {
    const siloLabel = silo === 'toan-thu' ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
    const sentences = [
      opening,
      starTraitLine,
      `Trong hệ phái ${siloLabel}, bố cục sao và Tứ Hóa được luận theo chuẩn an sao nội tại của hệ phái, không trộn chéo quy tắc Nam Phái sang mục này.`,
      baziVerdictLine,
    ].filter(Boolean);
    return { leadParagraphVi: trimSentenceListToWordBudget(sentences, 114) };
  }

  // Nam Phái with 0 single-line rules (e.g. VCD or Tuần–Triệt moderated palace): ZERO robotic abstention & ZERO Core echo!
  const pacingHint = primary && (primary.tuanTrung || primary.trietLo)
    ? lifeStage === 'mature'
      ? `Dấu ấn ${palaceMarkLabel(primary)} tại cung này đã qua độ cắt gắt thời trẻ, mở ra nhịp vận hành chững chạc và tỉnh táo hơn ở chặng hiện tại.`
      : `Sự hiện diện của ${palaceMarkLabel(primary)} tại bản cung khiến cách đọc cần đặt trong thế chuyển hóa theo thời vận thay vì phán đoán một chiều.`
    : 'Cấu trúc cung này cần đọc tổng hòa từ thế chính tinh, độ sáng miếu–hãm và lực cát–sát trên toàn trục tam phương.';
  const sentences = [
    opening,
    starTraitLine,
    pacingHint,
    baziVerdictLine,
  ].filter(Boolean);
  return { leadParagraphVi: trimSentenceListToWordBudget(sentences, 114) };
}

// ---------------------------------------------------------------------------
// Layer 2: Section 1 — Core Palace, VCD, Tuần–Triệt, Mệnh–Thân & Mệnh–Cục (~125–155w)
// ---------------------------------------------------------------------------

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
      return 'Hội chiếu Tam Phương Quan Lộc, Phụ tinh & Tứ Hóa';
    case 'tai-dien':
      return 'Hội chiếu Tam Phương Tài – Điền & Điều kiện đổi chiều';
    case 'tinh-cam':
      return 'Hội chiếu Tam Phương Phu Thê, Lực nâng đỡ & Điểm ma sát';
    case 'theo-nam':
      return 'Hội chiếu cung nhập hạn, Tứ Hóa đa tầng & Tín hiệu chuyển biến';
  }
}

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
  readonly spine: ChartNarrativeSpineV2;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly tanBienBirthContext?: TanBienBirthContextV2 | undefined;
  readonly targetYear?: number | undefined;
  readonly chapterLedger?: ClauseLedger | undefined;
}): ChapterSubSectionV2 {
  const {
    id,
    palaces,
    allPalaces,
    thanPalace,
    spine,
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
    const isVcd = primary.voChinhDieu || primary.majorStars.length === 0;
    if (isVcd) {
      // Dedicated VCD structural analysis (shielding + borrowed stars + Tam Hợp anchor density)
      sentences.push(describeVcdStructure(primary, allPalaces, id));
    } else {
      const firstStar = primary.majorStars[0]!;
      const secondStar = primary.majorStars[1];
      const t1 = MAJOR_STAR_DOMAIN_TRAITS[firstStar.name]?.[id];
      const t2 = secondStar ? MAJOR_STAR_DOMAIN_TRAITS[secondStar.name]?.[id] : undefined;
      const brLevels = primary.majorStars
        .map((s) => formatBrightnessVi(s.brightness))
        .filter((b): b is string => Boolean(b));
      const brTag = brLevels.length > 0 ? ` (${[...new Set(brLevels)].join('/')})` : '';

      const rawStarTraitLine = t1 && t2 && secondStar
        ? `Tại bản cung ${primary.palaceName} chi ${primary.branchVi}${brTag}, ${firstStar.name} mang sắc thái ${t1.split(',')[0]} phối hợp với ${secondStar.name} gợi ${t2}`
        : t1
          ? `Tại bản cung ${primary.palaceName} chi ${primary.branchVi}${brTag}, ${firstStar.name} định hình ${t1}`
          : `Bản cung ${primary.palaceName} tại chi ${primary.branchVi} lấy trục ${primary.majorStars.map(formatStarLabel).join(' – ')} làm nòng cốt`;

      // Anti-Echo: if Lead already emitted this exact star trait sentence (0-rule palace), open Core with brightness/structure instead!
      const alreadyInLead = params.chapterLedger?.emittedFingerprints.has(
        fingerprintText(t1 ? `${firstStar.name} gợi ${t1}` : ''),
      );
      if (!alreadyInLead) {
        sentences.push(trimClauseToWordBudget(rawStarTraitLine, 40));
      } else {
        sentences.push(
          ensureSentence(
            `Ở lớp cấu trúc sâu hơn của bản cung ${primary.palaceName} chi ${primary.branchVi}${brTag}, bộ sao ${primary.majorStars.map(formatStarLabel).join(' – ')} giữ trục vận hành chính cho mảng này`,
          ),
        );
      }

      // Surface resident pure sát/bại tinh directly inside primary palace (critical for Chart 4 Đại Hạn Tử Tức Dậu with Kình Dương Hãm!)
      const residentSat = extractResidentPhuTinh(primary, 'sat');
      const residentCat = extractResidentPhuTinh(primary, 'cat');
      if (residentSat.length > 0 && id === 'theo-nam') {
        sentences.push(
          ensureSentence(
            `Ngay tại cung nhập hạn ${primary.palaceName} (${primary.branchVi}) có phụ tinh sát/bại ${joinListVi(residentSat.slice(0, 3))} đồng cung${residentCat.length > 0 ? `, song hành cùng cát tinh ${joinListVi(residentCat.slice(0, 2))}` : ''}, nhắc giữ kỷ luật an toàn khi xử lý biến động`,
          ),
        );
      }

      // Tuần/Triệt polarity modulation OR brightness nuance
      const ttMod = describeTuanTrietModulation(primary, spine.lifeStage, spine.isPostThirty, spine.nominalAge);
      const brNuance = describeBrightnessNuance(primary.majorStars, spine.lifeStage, primary.palaceName, id);
      if (ttMod) {
        sentences.push(trimClauseToWordBudget(ttMod, 36));
      } else if (brNuance) {
        sentences.push(trimClauseToWordBudget(brNuance, 28));
      }
    }

    // Mệnh–Cục plain Vietnamese translation: ALWAYS emitted in Ch 1 (`ban-than`) ONLY, placed right after core traits!
    if (id === 'ban-than' && spine.menhCucPlainVi) {
      sentences.push(trimClauseToWordBudget(spine.menhCucPlainVi, 34));
    }

    // Mệnh–Thân Arc: woven into Ch 1 (`ban-than`) AND into the specific target chapter if Thân resides there!
    if (id === 'ban-than' && spine.menhThanArcVi) {
      sentences.push(ensureSentence(spine.menhThanArcVi));
    } else if (
      thanPalace &&
      spine.thanDomainChapterId === id &&
      id !== 'ban-than' &&
      thanPalace.palaceName !== 'Mệnh'
    ) {
      const postNote = spine.isPostThirty
        ? 'đang bước vào giai đoạn giữ quyền điều phối rõ rệt trên lá số'
        : 'là đích hội tụ dần từ sau ngưỡng 30 tuổi';
      sentences.push(
        ensureSentence(
          `Đáng chú ý, cung Thân cư trực tiếp tại ${thanPalace.palaceName} (${thanPalace.branchVi}), khiến mảng này ${postNote} chứ không chỉ dừng ở một khía cạnh đơn lẻ`,
        ),
      );
    }

    // Tràng Sinh / Thái Tuế atmospheric depth (for non-ban-than or when budget allows)
    if (id !== 'ban-than' && primary.trangSinhLabel && TRANG_SINH_CONTEXT_VI[primary.trangSinhLabel]) {
      const ttTail =
        primary.thaiTueLabel && THAI_TUE_CONTEXT_VI[primary.thaiTueLabel]
          ? `; kết hợp vòng Thái Tuế đóng ${primary.thaiTueLabel} (${THAI_TUE_CONTEXT_VI[primary.thaiTueLabel]})`
          : '';
      sentences.push(
        trimClauseToWordBudget(
          `Vòng Tràng Sinh an ${primary.trangSinhLabel} tại ${primary.palaceName}, tạo ${TRANG_SINH_CONTEXT_VI[primary.trangSinhLabel]}${ttTail}`,
          28,
        ),
      );
    }
  }

  // Secondary palace (e.g., Phúc Đức in Ch 1, Điền Trạch in Ch 3, Tiểu Hạn in Ch 6) or companion cross-palace tension
  if (secondary) {
    const secIsVcd = secondary.voChinhDieu || secondary.majorStars.length === 0;
    const secSnap = snapshotFromPalace(secondary, palaceAgeByBranch?.[secondary.branchIndex]);
    const secSat = extractResidentPhuTinh(secondary, 'sat');
    if (secIsVcd && id === 'ban-than') {
      const secCat = extractResidentPhuTinh(secondary, 'cat');
      const catTag = secCat.length > 0 ? ` nhờ phụ tinh ${joinListVi(secCat.slice(0, 3))}` : '';
      sentences.push(
        trimClauseToWordBudget(
          `Phối chiếu sang ${describeSnapshotBrief(secSnap)}: cung Vô Chính Diệu này bổ sung độ mềm cho nội tâm${catTag}`,
          30,
        ),
      );
    } else {
      const satTail = secSat.length > 0 && id === 'theo-nam' ? ` (cùng ${joinListVi(secSat.slice(0, 2))} tọa thủ)` : '';
      sentences.push(
        trimClauseToWordBudget(`Nối mạch với ${describeSnapshotBrief(secSnap)}${satTail} để thấy trọn chiều sâu toàn trục`, 28),
      );
    }
  } else {
    const companions = resolveCompanionPalaces(id, allPalaces, thanPalace, chapterEvidence, palaceAgeByBranch)
      .filter((c) => !palaces.some((p) => p.branchIndex === c.branchIndex))
      .slice(0, 2);
    if (companions.length > 0) {
      const relationPhrase =
        id === 'nghe'
          ? 'Soi sang các cung trợ lực sự nghiệp gồm'
          : id === 'tinh-cam'
            ? 'Đặt cạnh nền liên đới của gia đạo gồm'
            : 'Liên kết với các cung liên đới gồm';
      sentences.push(
        trimClauseToWordBudget(
          `${relationPhrase} ${companions.map((c) => describeSnapshotBrief(c, false)).join(' và ')}`,
          30,
        ),
      );
    }
  }

  // Fallback Nạp Âm / mùa sinh if Mệnh-Cục relation wasn't available in Ch 1
  if (id === 'ban-than' && !spine.menhCucPlainVi) {
    if (chartMeta?.napAmVi || chartMeta?.cucNameVi) {
      const bits = [chartMeta.napAmVi ? `Bản Mệnh ${chartMeta.napAmVi}` : '', chartMeta.cucNameVi ?? '', chartMeta.lunarSeasonVi ? `mùa sinh ${chartMeta.lunarSeasonVi}` : '']
        .filter(Boolean)
        .join(', ');
      if (bits) sentences.push(ensureSentence(`Khung nền bản mệnh gồm ${bits}`));
    }
    if (tanBienBirthContext?.items[0]) {
      const birthCue = trimClauseToWordBudget(stripRepeatedDisclaimers(tanBienBirthContext.items[0].detailVi), 24);
      if (birthCue) sentences.push(birthCue);
    }
  }

  if (sentences.length === 0) {
    sentences.push(
      'Cấu trúc cung chủ và các cung liên đới được tổng hợp trực tiếp từ vị trí an sao trên lá số, tách bạch rõ chính tinh tọa thủ với sao mượn đối cung.',
    );
  }

  return {
    id: `${id}-core`,
    kind: 'core',
    headingVi: getCoreHeading(id, targetYear),
    bodyVi: trimSentenceListToWordBudget(sentences, 132),
  };
}

// ---------------------------------------------------------------------------
// Layer 3: Section 2 — 3-Ring Spatial Weighting (50/30/20), Pure Phụ Tinh,
//          Tứ Hóa (Host Star Intact!), & Non-Echoed Classical Rules (~130–160w)
// ---------------------------------------------------------------------------

function buildInteractionsSection(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly primaryPalaceNames: readonly string[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly spine: ChartNarrativeSpineV2;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly silo: ReadingSiloId;
  readonly toanThuNotesVi?: readonly string[] | undefined;
  readonly chapterLedger: ClauseLedger;
}): ChapterSubSectionV2 {
  const {
    id,
    palaces,
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    spine,
    chapterEvidence,
    palaceAgeByBranch,
    silo,
    toanThuNotesVi,
    chapterLedger,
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
    // 3-Ring Spatial Weighting: clean separate complete sentences for Đối cung (~30%) + Tam Hợp (~20%) — ZERO truncated predicates!
    if (tp.opposite) {
      sentences.push(
        ensureSentence(
          `Trên trục Tam Phương Tứ Chính của ${primary.palaceName}, đối cung ${describeSnapshotCompact(tp.opposite)} xung chiếu trực diện`,
        ),
      );
    }
    if (tp.triads.length >= 2) {
      sentences.push(
        ensureSentence(
          `Hai cánh tam hợp gồm ${describeSnapshotCompact(tp.triads[0]!)} và ${describeSnapshotCompact(tp.triads[1]!)} cùng tạo khung cộng hưởng nền`,
        ),
      );
    } else if (tp.triads.length === 1) {
      sentences.push(
        ensureSentence(`Cánh tam hợp ${describeSnapshotCompact(tp.triads[0]!)} bổ trợ trực tiếp cho trục cung`),
      );
    }

    // STRICT TAXONOMY: Pure Phụ tinh Cát/Sát ONLY — ZERO Chính tinh, ZERO bare Hóa Kỵ!
    const pureCat = filterPurePhuTinhLabels(tp.catTinhVi, 'cat').slice(0, 4);
    const pureSat = filterPurePhuTinhLabels(tp.satBaiTinhVi, 'sat').slice(0, 4);

    // Tứ Hóa Bản Mệnh on this axis (Bản cung + Tam Phương) — ALWAYS paired with host star!
    const axisBranches = new Set([
      primary.branchIndex,
      tp.oppositeBranchIndex,
      ...tp.triadBranchIndices,
    ]);
    const axisNatalSihua = spine.banMenhSihua.filter(
      (t) => t.branchIndex !== undefined && axisBranches.has(t.branchIndex),
    );
    const sihuaLabels = axisNatalSihua
      .slice(0, 3)
      .map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` (${t.palaceName})` : ''}`);

    const sihuaTail = sihuaLabels.length > 0
      ? `; về Tứ Hóa bản mệnh, trục này đón ${joinListVi(sihuaLabels)}`
      : '';

    if (pureCat.length > 0 && pureSat.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Phụ tinh hội chiếu mang thế đan xen giữa nhóm cát tinh ${joinListVi(pureCat)} và nhóm sát/bại tinh ${joinListVi(pureSat)}${sihuaTail}`,
          38,
        ),
      );
      highlights.push(`Phụ tinh nâng đỡ: ${joinListVi(pureCat.slice(0, 3))}.`);
      highlights.push(`Phụ tinh sát/bại cần canh chừng: ${joinListVi(pureSat.slice(0, 3))}.`);
    } else if (pureCat.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Phụ tinh trên tam phương nghiêng về trợ lực nhờ ${joinListVi(pureCat)}${sihuaTail}`,
          34,
        ),
      );
      highlights.push(`Phụ tinh trợ lực ${primary.palaceName}: ${joinListVi(pureCat.slice(0, 3))}.`);
    } else if (pureSat.length > 0) {
      sentences.push(
        trimClauseToWordBudget(
          `Tam phương nổi rõ nhóm phụ tinh sát/bại ${joinListVi(pureSat)}${sihuaTail}, đòi hỏi giữ kỷ luật an toàn khi gặp biến động`,
          34,
        ),
      );
      highlights.push(`Phụ tinh sát/bại trên trục: ${joinListVi(pureSat.slice(0, 3))}.`);
    } else if (sihuaLabels.length > 0) {
      sentences.push(
        ensureSentence(`Trên trục tam phương, Tứ Hóa bản mệnh nổi bật với ${joinListVi(sihuaLabels)}`),
      );
    }

    if (sihuaLabels.length > 0 && highlights.length < 3) {
      const hlPrefix = id === 'theo-nam'
        ? `Tứ Hóa hội trục hạn (${primary.palaceName})`
        : `Tứ Hóa bản mệnh trục ${primary.palaceName}`;
      highlights.push(`${hlPrefix}: ${joinListVi(sihuaLabels.slice(0, 2))}.`);
    }
  } else if (primary) {
    const localCat = extractResidentPhuTinh(primary, 'cat').slice(0, 4);
    const localSat = extractResidentPhuTinh(primary, 'sat').slice(0, 4);
    if (localCat.length > 0 || localSat.length > 0) {
      const catText = localCat.length > 0 ? `phụ tinh cát ${joinListVi(localCat)}` : '';
      const satText = localSat.length > 0 ? `phụ tinh sát/bại ${joinListVi(localSat)}` : '';
      sentences.push(
        ensureSentence(`Tại cung ${primary.palaceName}, lớp phụ tinh đáng chú ý gồm ${[catText, satText].filter(Boolean).join(' song hành với ')}`),
      );
    }
  }

  // Anti-Echo Rule Showcase: surface matched Tân Biên rules NOT already emitted verbatim in Lead!
  if (tuviRules.length > 0 && silo === 'nam-phai') {
    const unusedRules = tuviRules.filter((r) => {
      if (chapterLedger.emittedRuleIds.has(r.ruleId)) return false;
      const cleaned = cleanRuleMeaning(r);
      if (/^Cung\s+[^\s]+\s*\([^)]+\)\s*thuộc thế Vô Chính Diệu/i.test(cleaned)) return false;
      const fp = fingerprintText(cleaned);
      return !chapterLedger.emittedFingerprints.has(fp);
    });
    const directUnused = unusedRules.filter((r) => !isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const aspectUnused = unusedRules.filter((r) => isRuleBorrowedOrAspect(r, primaryPalaceNames));
    const showcase = [...directUnused.slice(0, 1), ...aspectUnused.slice(0, 1)].slice(0, 2);

    showcase.forEach((rule, idx) => {
      chapterLedger.emittedRuleIds.add(rule.ruleId);
      chapterLedger.emittedFingerprints.add(fingerprintText(cleanRuleMeaning(rule)));
      const borrowed = isRuleBorrowedOrAspect(rule, primaryPalaceNames);
      const clause = formatRuleNatural(rule, borrowed, idx + 1);
      sentences.push(trimClauseToWordBudget(clause, 32));
      if (highlights.length < 3) {
        const structural = isStructuralEvidenceRule(rule);
        const labelPrefix = structural
          ? `${rule.term} (${rule.palace})`
          : `${rule.term} (${borrowed ? 'diện chiếu' : 'tọa thủ'}, ${rule.palace})`;
        highlights.push(
          trimClauseToWordBudget(`${labelPrefix}: ${cleanRuleMeaning(rule)}`, 16),
        );
      }
    });

    // Always include a crisp flip condition (from first rule) so the reader knows what tilts the pattern
    const firstFlip = tuviRules[0]?.flipConditionVi;
    if (firstFlip) {
      const cleanFlip = sanitizeConsumerProse(firstFlip)
        .replace(/^Điều kiện làm đổi lời luận:\s*/i, '')
        .split('; ngoài ra,')[0]
        ?.trim();
      if (cleanFlip && cleanFlip.length > 12) {
        const fullFlip = ensureSentence(`Ngưỡng đổi chiều: ${lowerFirstVi(cleanFlip)}`);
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
      `Với hệ phái ${siloLabel}, tương tác tam phương được đọc theo đúng độ sáng và hệ Tứ Hóa nội tại của hệ phái, tách biệt khỏi bộ quy tắc Nam Phái.`,
    );
  } else {
    sentences.push(
      'Khi bản cung phối hợp nhiều tầng sao cùng lúc, cán cân giữa phụ tinh nâng đỡ và lực ma sát trên tam phương sẽ quyết định độ thuận trong thực tế.',
    );
  }

  // Chapter 6 (`theo-nam`): weave secondary/distinct multi-layer Tứ Hóa collision into Interactions (no echo of Timing's `dong_can`!)
  if (id === 'theo-nam' && spine.sihuaCollisions.length > 0) {
    const interCollision =
      spine.sihuaCollisions.find((c) => c.kind === 'khoa_giai' || c.kind === 'song_loc' || c.kind === 'ky_xung') ??
      (spine.sihuaCollisions.some((c) => c.kind === 'dong_can') ? undefined : spine.sihuaCollisions[0]);
    if (interCollision) {
      sentences.push(trimClauseToWordBudget(interCollision.summaryVi, 42));
      if (highlights.length < 3) {
        highlights.push(ensureSentence(`Tương tác Tứ Hóa đa tầng: ${interCollision.labelVi}`));
      }
    }
  }

  if (toanThuNotesVi && toanThuNotesVi.length > 0) {
    const cleanNote = sanitizeConsumerProse(toanThuNotesVi[0]!);
    if (cleanNote) {
      sentences.push(trimClauseToWordBudget(`Đối chiếu dị bản: ${cleanNote}`, 24));
    }
  }

  // Ensure 2–3 concise chart-specific highlights
  if (highlights.length < 2 && primary) {
    highlights.push(
      primary.voChinhDieu || primary.majorStars.length === 0
        ? `Cung ${primary.palaceName} (${primary.branchVi}) Vô Chính Diệu — lấy đối cung và phụ tinh làm điểm tựa.`
        : `Chính tinh ${primary.palaceName} (${primary.branchVi}): ${primary.majorStars.map(formatStarLabel).join(' – ')}.`,
    );
  }
  if (highlights.length < 2 && tp?.opposite) {
    highlights.push(`Đối cung xung chiếu: ${describeSnapshotBrief(tp.opposite, false)}.`);
  }

  return {
    id: `${id}-interactions`,
    kind: 'interactions',
    headingVi: getInteractionsHeading(id),
    bodyVi: trimSentenceListToWordBudget(sentences, 114),
    ...(highlights.length > 0
      ? { highlightsVi: highlights.slice(0, 3).map((h) => trimClauseToWordBudget(h, 14)) }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Layer 4: Section 3 — Multi-Layer Timing (Deep in Ch 6; Crisp Distinct
//          Axis Intersections in Ch 1–4 — ZERO 5x Copy-Paste!)
// ---------------------------------------------------------------------------

function describeDomainGeometricRelation(
  id: CoreChapterDomain,
  targetBranch: number | null | undefined,
  focusBranch: number | undefined,
  subjectLabel: string,
  focusPalaceName: string,
): string {
  if (targetBranch == null || focusBranch === undefined) return '';
  const diff = (((targetBranch - focusBranch) % 12) + 12) % 12;
  if (diff === 0) {
    const verb =
      id === 'nghe'
        ? 'nhập thẳng cung Quan Lộc, đặt sự nghiệp vào tâm điểm chuyển dịch trực tiếp'
        : id === 'tai-dien'
          ? `nhập thẳng trục ${focusPalaceName}, kích hoạt rõ nhịp biến động dòng tiền và tài sản`
          : id === 'tinh-cam'
            ? 'nhập thẳng cung Phu Thê, đưa đời sống tình cảm và cam kết gia đạo lên tuyến đầu'
            : `nhập thẳng cung ${focusPalaceName}, kích hoạt trực diện các sao tọa thủ`;
    return `${subjectLabel} ${verb}.`;
  }
  if (diff === 6) {
    const verb =
      id === 'nghe'
        ? 'xung chiếu thẳng từ đối cung về Quan Lộc, tạo sức đẩy hoặc đòi hỏi đổi mới từ môi trường công việc'
        : id === 'tai-dien'
          ? `xung chiếu từ đối cung sang ${focusPalaceName}, khiến nguồn thu – chi chịu ảnh hưởng mạnh từ bối cảnh ngoài`
          : id === 'tinh-cam'
            ? 'xung chiếu thẳng vào Phu Thê, đòi hỏi hai phía giữ sự minh bạch trước tác động ngoại cảnh'
            : `xung chiếu trực diện về ${focusPalaceName}, tạo lực tác động rõ từ bên ngoài`;
    return `${subjectLabel} ${verb}.`;
  }
  if (diff === 4 || diff === 8) {
    return `${subjectLabel} đứng thế tam hợp với ${focusPalaceName}, cộng hưởng gián tiếp vào nhịp vận hành của trục này.`;
  }
  const indirect =
    id === 'nghe'
      ? 'đứng ngoài tam phương Quan Lộc, nên tiến độ công việc chủ yếu theo quỹ đạo nền có sẵn'
      : id === 'tai-dien'
        ? `nằm ngoài tam phương ${focusPalaceName}, giữ nhịp tài chính theo cấu trúc gốc thay vì biến động đột ngột`
        : id === 'tinh-cam'
          ? 'nằm ngoài tam phương Phu Thê, trọng lực thời vận hướng sang mảng khác trong khi gia đạo giữ nếp ổn định'
          : `nằm ngoài tam phương ${focusPalaceName}, ưu tiên nguồn lực sang cung nhập hạn trong khi trục này giữ nhịp nền`;
  return `${subjectLabel} ${indirect}.`;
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

function formatBaziDaiVanSummary(
  dv: ReadingBaziDaiVanInput | undefined,
  fallbackVi: string | undefined,
  domain: CoreChapterDomain,
): string {
  if (dv?.labelVi) {
    const ageTag =
      dv.startAge !== undefined && dv.endAge !== undefined
        ? ` (${dv.startAge}–${dv.endAge} tuổi)`
        : '';
    const godTag = dv.tenGodVi ? `, hành khí ${dv.tenGodVi}` : '';
    const domainTail =
      domain === 'theo-nam'
        ? ', tạo khung chuyển vận vĩ mô song song để đối chiếu nhịp tiến – giữ trong năm'
        : domain === 'nghe'
          ? ', bổ sung mốc đối chiếu về nhịp mở rộng hay củng cố vị thế công việc'
          : domain === 'tai-dien'
            ? ', giúp căn chỉnh mức độ mạo hiểm hay bảo toàn dòng tiền'
            : domain === 'tinh-cam'
              ? ', phản chiếu thêm sắc thái điều hòa cảm xúc của chặng hiện tại'
              : ', bổ sung nhịp nền chuyển pha cho tổng cục';
    return ensureSentence(`Bên hệ Bát Tự, Đại Vận ${dv.labelVi}${ageTag}${godTag}${domainTail}`);
  }
  if (fallbackVi) {
    return ensureSentence(`Song hành bên hệ Bát Tự, Đại Vận hiện hành mang khí ${fallbackVi}, giúp đối chiếu nhịp tiến – giữ cho chặng này`);
  }
  return '';
}

function buildTimingSection(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly spine: ChartNarrativeSpineV2;
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly targetYear?: number | undefined;
}): ChapterSubSectionV2 {
  const { id, palaces, allPalaces, spine, annual, timing, palaceAgeByBranch, targetYear } = params;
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
  const dhCanChi = timing?.daiHanStemVi && dhPalace
    ? `${timing.daiHanStemVi} ${dhPalace.branchVi}`
    : timing?.daiHanStemVi && timing?.daiHanBranchVi
      ? `${timing.daiHanStemVi} ${timing.daiHanBranchVi}`
      : dhPalace?.branchVi ?? timing?.daiHanBranchVi ?? '';

  const yearCanChi = timing?.yearCanChiVi ?? annual?.yearCanChiVi;
  const yearTag = year
    ? `năm ${year}${yearCanChi ? ` (${yearCanChi})` : ''}${timing?.nominalAge ? `, ${timing.nominalAge} tuổi Âm` : ''}`
    : 'năm đang xét';

  // CHAPTER 6 (`theo-nam`): Deep, comprehensive multi-layer timing mastery!
  if (id === 'theo-nam') {
    if (dhPalace) {
      const dhStars = !dhPalace.voChinhDieu && dhPalace.majorStars.length > 0
        ? `có ${dhPalace.majorStars.map(formatStarLabel).join(' – ')} tọa thủ`
        : dhPalace.borrowedMajorStars.length > 0
          ? `Vô Chính Diệu, mượn chiếu ${dhPalace.borrowedMajorStars.map((s) => s.name).join(' – ')}`
          : 'Vô Chính Diệu';
      const dhResidentSat = extractResidentPhuTinh(dhPalace, 'sat');
      const dhSatTag = dhResidentSat.length > 0
        ? `, đồng cung sát/bại tinh ${joinListVi(dhResidentSat.slice(0, 3))}`
        : '';
      sentences.push(
        ensureSentence(
          `Đại Vận 10 năm${ageSpan} đóng tại cung ${dhPalace.palaceName} (${dhCanChi || dhPalace.branchVi}), ${dhStars}${dhSatTag}`,
        ),
      );
    } else if (timing?.daiHanPalaceName && timing?.daiHanBranchVi) {
      sentences.push(
        ensureSentence(
          `Đại Vận 10 năm${ageSpan} đi qua cung ${timing.daiHanPalaceName} (${dhCanChi || timing.daiHanBranchVi})`,
        ),
      );
    }

    if (lnPalace || thPalace) {
      const lnResidentSat = lnPalace ? extractResidentPhuTinh(lnPalace, 'sat') : [];
      const lnPart = lnPalace
        ? `Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})${lnResidentSat.length > 0 ? ` gặp ${joinListVi(lnResidentSat.slice(0, 2))}` : ''}`
        : '';
      const thPart = thPalace
        ? thPalace.branchIndex === lnPalace?.branchIndex
          ? `trùng cung Tiểu Hạn tại ${thPalace.branchVi}`
          : `Tiểu Hạn đi qua cung ${thPalace.palaceName} (${thPalace.branchVi})`
        : '';
      sentences.push(ensureSentence(`Trong ${yearTag}, ${[lnPart, thPart].filter(Boolean).join(', ')}`));
    }

    // Strictly separate Đại Hạn Tứ Hóa vs Lưu Niên Tứ Hóa — and spotlight multi-layer stem resonance concisely!
    const dongCanCol = spine.sihuaCollisions.find((c) => c.kind === 'dong_can');
    const sameDhAndLnStem = Boolean(
      timing?.daiHanStemVi &&
        spine.luuNienStemVi &&
        timing.daiHanStemVi === spine.luuNienStemVi &&
        spine.daiHanSihua.length > 0 &&
        spine.luuNienSihua.length > 0,
    );

    if (sameDhAndLnStem && dongCanCol) {
      const dhLoc = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
      const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhKhoa = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Khoa');
      const focalPairs = [dhLoc, dhKy]
        .filter((x): x is ReadingSihuaTransformInput => Boolean(x))
        .map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)} (${t.palaceName ?? t.branchVi ?? ''})`.replace(/\(\s*\)/, '').trim())
        .join(' và ');
      const khoaTail = dhKhoa
        ? `, trong khi ${formatSihuaHostLabel(dhKhoa.starName, 'Hóa Khoa')} mở lối Khoa giải bằng phương pháp và tri thức`
        : '';
      sentences.push(
        ensureSentence(
          `Đáng chú ý, can Đại Hạn (${dhCanChi}) trùng khớp với cả can Bản Mệnh lẫn Lưu Niên ${year ?? ''} (${yearCanChi ?? spine.luuNienStemVi}), tạo thế Tam Trùng Tứ Hóa cộng hưởng cả ba tầng: ${focalPairs} đồng loạt nhân mạnh${khoaTail}`,
        ),
      );
    } else {
      if (spine.daiHanSihua.length > 0) {
        const dhLoc = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Lộc');
        const dhKy = spine.daiHanSihua.find((t) => t.transformVi === 'Hóa Kỵ');
        const dhPairs = [dhLoc, dhKy].filter((x): x is ReadingSihuaTransformInput => Boolean(x));
        if (dhPairs.length > 0) {
          const stemPrefix = timing?.daiHanStemVi
            ? `Tứ Hóa Đại Hạn (can ${timing.daiHanStemVi} — ${dhCanChi})`
            : 'Tứ Hóa Đại Hạn';
          sentences.push(
            ensureSentence(
              `${stemPrefix} nhấn vào ${dhPairs.map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)} tại ${t.palaceName ?? t.branchVi ?? ''}`.trim()).join(' và ')}`,
            ),
          );
        }
      }
      if (spine.luuNienSihua.length > 0) {
        const lnLoc = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Lộc');
        const lnKy = spine.luuNienSihua.find((t) => t.transformVi === 'Hóa Kỵ');
        const lnPairs = [lnLoc, lnKy].filter((x): x is ReadingSihuaTransformInput => Boolean(x));
        if (lnPairs.length > 0) {
          const lnLabel = `Tứ Hóa Lưu Niên ${year ?? ''}${yearCanChi ? ` (${yearCanChi})` : ''}`.trim();
          sentences.push(
            ensureSentence(
              `${lnLabel} kích hoạt ${lnPairs.map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)} tại ${t.palaceName ?? t.branchVi ?? ''}`.trim()).join(' và ')}`,
            ),
          );
        }
      }
      const otherCol = spine.sihuaCollisions.find((c) => c.kind !== 'dong_can') ?? dongCanCol;
      if (otherCol) {
        sentences.push(trimClauseToWordBudget(otherCol.summaryVi, 34));
      }
    }

    const baziDvLine = formatBaziDaiVanSummary(spine.activeBaziDaiVan, spine.activeBaziDaiVanVi, 'theo-nam');
    if (baziDvLine) sentences.push(baziDvLine);

    if (sentences.length === 0) {
      sentences.push(
        `Khi đọc vận trình ${yearTag}, nguyên tắc cốt lõi là lấy khung Đại Hạn 10 năm làm nền dài hạn rồi mới soi chiếu mức kích hoạt thực tế của Lưu Niên và Tiểu Hạn.`,
      );
    }

    return {
      id: `${id}-timing`,
      kind: 'timing',
      headingVi: year ? `Nhịp Đại Vận 10 năm & Lưu Niên năm ${year}` : 'Nhịp Đại Vận 10 năm & Lưu Niên',
      bodyVi: trimSentenceListToWordBudget(sentences, 145),
    };
  }

  // CHAPTERS 1–4 (`ban-than`, `nghe`, `tai-dien`, `tinh-cam`):
  // Crisp, chapter-distinct axis intersection (2–3 sentences) — ZERO 5x verbatim copy-paste!
  if (dhPalace && focus) {
    const dhHeader = `Đại Vận${ageSpan} tại ${dhPalace.palaceName} (${dhPalace.branchVi}${timing?.daiHanStemVi ? `, can ${timing.daiHanStemVi}` : ''})`;
    sentences.push(
      describeDomainGeometricRelation(id, dhPalace.branchIndex, focus.branchIndex, dhHeader, focus.palaceName),
    );
  } else if (timing?.daiHanPalaceName) {
    sentences.push(
      ensureSentence(`Trong khung Đại Vận${ageSpan} tại ${timing.daiHanPalaceName}, trục ${focus?.palaceName ?? 'này'} vận hành theo nhịp điều tiết dài hạn`),
    );
  }

  if (lnPalace || thPalace) {
    const lnPart = lnPalace ? `Lưu Niên nhập cung ${lnPalace.palaceName} (${lnPalace.branchVi})` : '';
    const thPart = thPalace
      ? thPalace.branchIndex === lnPalace?.branchIndex
        ? `trùng Tiểu Hạn tại ${thPalace.branchVi}`
        : `Tiểu Hạn đi qua cung ${thPalace.palaceName} (${thPalace.branchVi})`
      : '';
    const lnAxisNote =
      focus && lnPalace
        ? (() => {
            const diff = (((lnPalace.branchIndex - focus.branchIndex) % 12) + 12) % 12;
            if (diff === 0) return ` — chiếu thẳng vào ${focus.palaceName} nên độ nhạy trong năm tăng rõ`;
            if (diff === 6) return ` — xung chiếu về ${focus.palaceName}, tạo lực thúc đẩy từ ngoại cảnh`;
            if (diff === 4 || diff === 8) return ` — nối tam hợp với ${focus.palaceName}, tiếp nhịp gián tiếp`;
            return ` — giữ trục ${focus.palaceName} ở nhịp củng cố ổn định`;
          })()
        : '';
    sentences.push(
      ensureSentence(`Riêng ${yearTag}, ${[lnPart, thPart].filter(Boolean).join(', ')}${lnAxisNote}`),
    );
  }

  // Axis-specific Tứ Hóa hits (strictly labeled by layer: Đại Hạn vs Lưu Niên!)
  const dhHits = findAxisSihuaHits(spine.daiHanSihua, focus?.branchIndex);
  const lnHits = findAxisSihuaHits(spine.luuNienSihua, focus?.branchIndex);
  const hitBits: string[] = [];
  if (dhHits.length > 0) {
    const dhPrefix = timing?.daiHanStemVi ? `Tứ Hóa Đại Hạn (can ${timing.daiHanStemVi})` : 'Tứ Hóa Đại Hạn';
    hitBits.push(
      `${dhPrefix} chạm trục gồm ${dhHits.slice(0, 2).map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : ''}`).join(', ')}`,
    );
  }
  if (lnHits.length > 0) {
    hitBits.push(
      `Tứ Hóa Lưu Niên ${year ?? ''} tác động lên trục qua ${lnHits.slice(0, 2).map((t) => `${formatSihuaHostLabel(t.starName, t.transformVi)}${t.palaceName ? ` tại ${t.palaceName}` : ''}`).join(', ')}`,
    );
  }
  if (hitBits.length > 0) {
    sentences.push(ensureSentence(hitBits.join('; trong khi ')));
  } else if (id === 'ban-than' || id === 'nghe') {
    const baziDvLine = formatBaziDaiVanSummary(spine.activeBaziDaiVan, spine.activeBaziDaiVanVi, id);
    if (baziDvLine) sentences.push(baziDvLine);
  }

  if (sentences.length === 0) {
    sentences.push(
      `Đặt trục ${focus ? focus.palaceName : 'đang xét'} trong bối cảnh ${yearTag}, nhịp hành động hiệu quả nhất là bám sát khung Đại Vận 10 năm rồi điều chỉnh linh hoạt theo độ kích hoạt của Lưu Niên.`,
    );
  }

  const chapterTimingHeading: Readonly<Record<CoreChapterDomain, string>> = {
    'ban-than': year ? `Điểm chạm Đại Vận & Lưu Niên ${year} lên trục Mệnh – Thân` : 'Điểm chạm Đại Vận & Lưu Niên lên trục Mệnh – Thân',
    nghe: year ? `Điểm chạm Đại Vận & Lưu Niên ${year} lên cung Quan Lộc` : 'Điểm chạm Đại Vận & Lưu Niên lên cung Quan Lộc',
    'tai-dien': year ? `Điểm chạm Đại Vận & Lưu Niên ${year} lên trục Tài – Điền` : 'Điểm chạm Đại Vận & Lưu Niên lên trục Tài – Điền',
    'tinh-cam': year ? `Điểm chạm Đại Vận & Lưu Niên ${year} lên cung Phu Thê` : 'Điểm chạm Đại Vận & Lưu Niên lên cung Phu Thê',
    'theo-nam': year ? `Nhịp Đại Vận 10 năm & Lưu Niên năm ${year}` : 'Nhịp Đại Vận 10 năm & Lưu Niên',
  };

  return {
    id: `${id}-timing`,
    kind: 'timing',
    headingVi: chapterTimingHeading[id],
    bodyVi: trimSentenceListToWordBudget(sentences, 76),
  };
}

// ---------------------------------------------------------------------------
// Layer 6: Practical Implication & Age-Calibrated Mechanism-Specific Bullets
//          (ZERO Barnum padding! ZERO stripped Hóa Kỵ!)
// ---------------------------------------------------------------------------

function palaceLabelShort(palace: TopicPalaceInput): string {
  return `${palace.palaceName} (${palace.branchVi})`;
}

function buildFallbackPracticalByChapter(
  id: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  hasTuViRules: boolean,
  hasBaziBlock: boolean,
  silo: ReadingSiloId,
  lifeStage: LifeStageId,
  targetYear?: number,
): string {
  const anchor = palaces[0] ? `cung ${palaceLabelShort(palaces[0])}` : 'mục này';
  const markNote = palaces[0] && (palaces[0].tuanTrung || palaces[0].trietLo)
    ? lifeStage === 'mature'
      ? ` Với dấu ấn ${[palaceMarkLabel(palaces[0])].filter(Boolean).join('')}, độ chín của tuổi hậu vận cho phép giữ nhịp khoan thai và ưu tiên tính chắc chắn hơn là mở rộng ồ ạt.`
      : ` Do ${anchor} có ${palaceMarkLabel(palaces[0])} án ngữ, cách đi phù hợp là phân kỳ rõ từng mốc kiểm chứng thực tế.`
    : '';
  if (silo !== 'nam-phai') {
    const siloName = silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
    return hasBaziBlock
      ? `Trong khung đối chiếu của ${siloName}, lấy cấu trúc sao tại ${anchor} đặt song song với Bát Tự độc lập làm hai điểm neo tách bạch.${markNote}`
      : `Trong khung đối chiếu của ${siloName}, bám sát chính tinh, độ sáng và hội chiếu tam phương tại ${anchor} mà không trộn quy tắc khác hệ phái.${markNote}`;
  }
  if (!hasTuViRules) {
    return hasBaziBlock
      ? `Trên trục ${anchor}, có thể đọc phối hợp cấu trúc sao trực tiếp cùng tín hiệu Bát Tự độc lập để xác định nhịp tiến – giữ sát bối cảnh thực tế.${markNote}`
      : `Trên trục ${anchor}, đối chiếu trực tiếp độ sáng chính tinh và cán cân phụ tinh tam phương giúp chọn đúng điểm đặt lực cho từng chặng.${markNote}`;
  }
  switch (id) {
    case 'ban-than':
      return lifeStage === 'mature'
        ? `Lấy độ chín kinh nghiệm tại ${anchor} làm nền giữ sức bền tinh thần, tinh giản các cam kết tiêu hao và chuyển dần sang vai trò định hướng.${markNote}`
        : `Dựa trên khí chất thực tại ${anchor} để chọn đúng sân chơi phát huy sở trường, đồng thời nhận diện sớm điểm dễ quá tải cảm xúc.${markNote}`;
    case 'nghe':
      return lifeStage === 'mature'
        ? `Ưu tiên vai trò cố vấn, giám sát hoặc bảo toàn uy tín chuyên môn gắn với ${anchor} thay vì tự ôm đồm nhịp tác nghiệp cường độ cao.${markNote}`
        : `Chọn vai trò có tiêu chí đo lường rõ ràng, khớp đúng khí chất sao tại ${anchor} để tích lũy năng lực thực chiến và vị thế dài hơi.${markNote}`;
    case 'tai-dien':
      return lifeStage === 'mature'
        ? `Đặt trọng tâm vào bảo toàn vốn gốc, tính thanh khoản và sự minh bạch sở hữu điền sản gắn với ${anchor}.${markNote}`
        : `Tách rạch ròi nguồn tiền xoay vòng với lớp tích lũy dài hạn, kiểm chứng kỹ dòng tiền thực trước mọi cam kết tài sản lớn gắn với ${anchor}.${markNote}`;
    case 'tinh-cam':
      return lifeStage === 'mature'
        ? `Chú trọng sự đồng điệu trong nếp sống hằng ngày, chia sẻ trách nhiệm gia đạo nhẹ nhàng và lắng nghe nhau ở chiều sâu của ${anchor}.${markNote}`
        : `Giữ đối thoại thẳng thắn về chuẩn mực sống chung và cách xử lý khác biệt để mạch gắn kết tại ${anchor} không bị dồn nén âm thầm.${markNote}`;
    case 'theo-nam':
      return `Trong năm ${targetYear ?? 'đang xét'}, phân bổ sức lực theo đúng cung nhập hạn tại ${anchor}, xử lý gọn đầu việc trọng yếu trước khi mở bước ngoặt mới.${markNote}`;
    default:
      return `Dùng cấu trúc sao tại ${anchor} làm điểm đối chiếu khách quan theo từng chặng tuổi.${markNote}`;
  }
}

function palaceMarkLabel(palace: TopicPalaceInput): string {
  return [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ');
}

/**
 * Mechanism-specific, star-grounded, life-stage-calibrated Bullet 1
 * (Replaces ALL retired static Barnum bullets!).
 */
function buildStarMechanismBullet(
  id: CoreChapterDomain,
  palace: TopicPalaceInput,
  lifeStage: LifeStageId,
): string {
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const place = palaceLabelShort(palace);
  const cluster = classifyStarCluster(palace);

  if (isVcd) {
    const oppStars = palace.borrowedMajorStars.map((s) => s.name).join(' – ');
    const oppTag = oppStars ? ` (mượn chiếu ${oppStars})` : '';
    switch (id) {
      case 'ban-than':
        return lifeStage === 'mature'
          ? `Vì ${place} Vô Chính Diệu${oppTag}, giữ kết nối với nhóm bạn đạo – cộng đồng tin cậy và nếp sinh hoạt có trật tự để bảo toàn sự an định nội tâm.`
          : `Vì ${place} Vô Chính Diệu${oppTag}, chọn môi trường có kỷ luật rõ và người dẫn đường vững tay để định hình bản lĩnh thay vì tự xoay xở rời rạc.`;
      case 'nghe':
        return lifeStage === 'mature'
          ? `Với thế Vô Chính Diệu tại ${place}${oppTag}, phát huy năng lực điều phối và cố vấn trong tổ chức có quy chuẩn sẵn thay vì đơn độc gánh rủi ro vận hành.`
          : `Với thế Vô Chính Diệu tại ${place}${oppTag}, chọn tổ chức minh bạch quy trình và đội ngũ mạnh để hấp thụ đúng sức chiếu đối cung vào chuyên môn thực chiến.`;
      case 'tai-dien':
        return `Vì ${place} Vô Chính Diệu${oppTag}, thiết lập quy tắc phân bổ tài sản cố định bằng văn bản và ưu tiên kênh tích lũy minh bạch thay vì quyết định theo cảm tính thời điểm.`;
      case 'tinh-cam':
        return lifeStage === 'mature'
          ? `Với thế Vô Chính Diệu tại ${place}${oppTag}, duy trì những thói quen sẻ chia đều đặn và giữ bầu không khí gia đạo ôn hòa để tạo điểm tựa bền vững.`
          : `Với thế Vô Chính Diệu tại ${place}${oppTag}, chú trọng sự tương thích về nhịp sống và cách giải quyết vấn đề thực tế hơn là cảm xúc bộc phát ban đầu.`;
      case 'theo-nam':
        return `Do cung nhập hạn ${place} Vô Chính Diệu${oppTag}, lấy lực chiếu đối cung và chuẩn bị sẵn phương án dự phòng trước các thay đổi đột xuất từ môi trường ngoài.`;
    }
  }

  const starNames = palace.majorStars.map((s) => s.name).join(' – ');

  if (id === 'ban-than') {
    if (lifeStage === 'youth') {
      return cluster === 'sat-pha-liem-tham'
        ? `Biến khí chất quyết liệt của ${starNames} tại ${place} thành sức bền học nghề và kỷ luật tự kiểm soát, tránh để phản ứng nóng làm đứt nhịp tích lũy trước tuổi 25.`
        : `Khai thác trực diện sở trường của ${starNames} tại ${place} qua các dự án thực hành có phản hồi rõ, tạo nền tự tin chắc tay trước ngưỡng 30 tuổi.`;
    }
    if (lifeStage === 'mature') {
      return `Phát huy độ chín trải nghiệm của ${starNames} tại ${place} trong vai trò dẫn dắt – truyền nghề, chủ động buông bớt những việc tiêu hao không còn thiết yếu.`;
    }
    if (lifeStage === 'consolidating') {
      return `Dùng bản lĩnh của ${starNames} tại ${place} để chuẩn hóa phương pháp cá nhân, chuyển trọng tâm từ tự xoay xở sang điều phối hệ thống gọn và chắc.`;
    }
    return `Đặt đúng sở trường của ${starNames} tại ${place} vào các mục tiêu dài hạn đang xây dựng, giữ kỷ luật phản hồi để năng lực biến thành thành quả đo đếm được.`;
  }

  if (id === 'nghe') {
    if (lifeStage === 'youth') {
      return `Nương theo chất sao ${starNames} tại ${place} để dồn sức nắm chắc một mũi nhọn chuyên môn thực chiến trong giai đoạn tạo nền, lấy kết quả cụ thể làm thước đo.`;
    }
    if (lifeStage === 'mature') {
      return `Vận dụng uy tín tích lũy từ ${starNames} tại ${place} vào khâu cố vấn, thẩm định hoặc chuyển giao kinh nghiệm, tránh dàn trải sang các mảng đòi hỏi chạy sức mới.`;
    }
    return cluster === 'sat-pha-liem-tham'
      ? `Đưa sức đột phá của ${starNames} tại ${place} vào những bài toán cải tổ hoặc mở thị trường có giới hạn rủi ro rõ, tránh đổi hướng khi chưa chốt tiêu chí nghiệm thu.`
      : `Khai thác chiều sâu quản trị và chuẩn mực của ${starNames} tại ${place} để xây uy tín bền vững trong vai trò điều phối hoặc chuyên gia nòng cốt.`;
  }

  if (id === 'tai-dien') {
    if (lifeStage === 'mature') {
      return `Nương theo tính chất của ${starNames} tại ${place} để ưu tiên bảo toàn vốn gốc, giữ tỷ trọng tài sản thanh khoản tốt và minh bạch hóa giấy tờ điền sản.`;
    }
    if (lifeStage === 'youth') {
      return `Tập thói quen ghi chép dòng tiền và dựng quỹ dự phòng cơ bản khớp với nhịp ${starNames} tại ${place}, coi kỷ luật tài chính sớm là nền cho chặng 26–35 tuổi.`;
    }
    return cluster === 'sat-pha-liem-tham'
      ? `Vì ${starNames} tại ${place} mang biên độ xoay vòng vốn mạnh, khóa chặt phần tích sản cốt lõi tách riêng khỏi phần vốn thử nghiệm cơ hội mới.`
      : `Dựa trên nhịp tích tụ của ${starNames} tại ${place} để phân kỳ dòng tiền đều đặn vào tài sản bền vững thay vì chạy theo biến động ngắn hạn.`;
  }

  if (id === 'tinh-cam') {
    if (lifeStage === 'youth') {
      return `Hiểu rõ sắc thái của ${starNames} tại ${place} giúp nhận diện kiểu bạn đời đồng điệu về giá trị sống và xây thói quen đối thoại thẳng thắn ngay từ đầu.`;
    }
    if (lifeStage === 'mature') {
      return `Nương theo độ đằm của ${starNames} tại ${place} để nuôi dưỡng sự thấu hiểu trong sinh hoạt thường nhật, chia sẻ nhẹ nhàng trách nhiệm gia đình cùng con cháu.`;
    }
    return `Từ khí chất ${starNames} tại ${place}, giữ sự rõ ràng trong phân công trách nhiệm gia đạo và lắng nghe góc nhìn của bạn đời trước khi chốt các quyết định lớn.`;
  }

  // theo-nam
  return lifeStage === 'mature'
    ? `Bám đúng tính chất ${starNames} tại cung nhập hạn ${place} để chọn việc trọng tâm phù hợp sức bền tuổi hậu vận, giữ sự ung dung trước biến động ngắn hạn.`
    : `Nương theo xung lực của ${starNames} tại cung nhập hạn ${place} để chốt một đến hai mục tiêu mũi nhọn trong năm và kiểm chứng tiến độ theo từng cột mốc cụ thể.`;
}

/**
 * Collects genuine friction factors on the focus palace + Tam Phương:
 * - Pure Phụ tinh sát/bại (NEVER Chính tinh!)
 * - Tứ Hóa Kỵ ALWAYS paired with its host star (e.g. `"Liêm Trinh Hóa Kỵ"`, `"Thái Âm Hóa Kỵ"`) — NEVER stripped!
 */
function collectAxisFrictionFactors(
  primary: TopicPalaceInput | undefined,
  tp: ReadingTamPhuongSnapshot | undefined,
  spine: ChartNarrativeSpineV2,
): string[] {
  const factors: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    const clean = label.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      factors.push(clean);
    }
  };

  // 1. Resident pure sát/bại tinh in primary palace
  if (primary) {
    for (const s of extractResidentPhuTinh(primary, 'sat')) {
      add(extractBaseStarName(s));
    }
  }

  // 2. Natal / Đại Hạn / Lưu Niên Hóa Kỵ hitting this axis — ALWAYS paired with host star!
  if (primary) {
    const opp = getXungChieuIndex(primary.branchIndex);
    const [t1, t2] = getTamHopIndices(primary.branchIndex);
    const axis = new Set([primary.branchIndex, opp, t1, t2]);
    const kyCandidates = [
      ...spine.banMenhSihua,
      ...spine.daiHanSihua,
      ...spine.luuNienSihua,
    ].filter((t) => t.transformVi === 'Hóa Kỵ' && t.branchIndex !== undefined && axis.has(t.branchIndex));
    for (const ky of kyCandidates) {
      add(formatSihuaHostLabel(ky.starName, 'Hóa Kỵ'));
    }
  }

  // 3. Pure Phụ tinh sát/bại from Tam Phương snapshot
  if (tp) {
    for (const s of filterPurePhuTinhLabels(tp.satBaiTinhVi, 'sat')) {
      add(extractBaseStarName(s));
    }
  }

  return factors.slice(0, 3);
}

function buildPracticalAndGuidance(params: {
  readonly id: CoreChapterDomain;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly tuviRules: readonly EvidenceMatchedRule[];
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly silo: ReadingSiloId;
  readonly spine: ChartNarrativeSpineV2;
  readonly targetYear?: number | undefined;
  readonly chapterEvidence?: ChapterChartEvidenceInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly chapterLedger: ClauseLedger;
}): {
  readonly practicalImplicationVi: string;
  readonly guidanceBulletsVi: readonly string[];
} {
  const {
    id,
    palaces,
    allPalaces,
    tuviRules,
    baziBlock,
    silo,
    spine,
    targetYear,
    chapterEvidence,
    timing,
    palaceAgeByBranch,
    chapterLedger,
  } = params;
  const primary = palaces[0];

  const YOUTH_ONLY_CUE_RE =
    /giai đoạn đầu|tích lũy.*(?:kỹ năng|tạo đà)|tạo đà về sau|đốt cháy giai đoạn|khởi đầu sự nghiệp/i;

  // Counterfactual-isolated practicalImplicationVi: derives ONLY from tuviRules, primary palaces,
  // baziBlock existence (not text copy), silo, lifeStage, targetYear.
  // Life-stage filter: NEVER pass youth-only upstream cues to consolidating/mature (e.g. age 59)!
  const ruleCues = tuviRules
    .map((r) => (r.practicalCueVi ? stripRepeatedDisclaimers(r.practicalCueVi) : ''))
    .filter((c) => {
      if (c.length <= 15) return false;
      if (chapterLedger.emittedFingerprints.has(fingerprintText(c))) return false;
      if ((spine.lifeStage === 'mature' || spine.lifeStage === 'consolidating') && YOUTH_ONLY_CUE_RE.test(c)) {
        return false;
      }
      return true;
    });
  const uniqueCues: string[] = [];
  for (const cue of ruleCues) {
    const fp = fingerprintText(cue);
    if (!uniqueCues.some((u) => fingerprintText(u) === fp)) uniqueCues.push(cue);
    if (uniqueCues.length >= 2) break;
  }

  const practicalSentences: string[] = [];
  if (uniqueCues.length > 0) {
    practicalSentences.push(...uniqueCues);
  } else {
    practicalSentences.push(
      buildFallbackPracticalByChapter(
        id,
        palaces,
        tuviRules.length > 0,
        Boolean(baziBlock),
        silo,
        spine.lifeStage,
        targetYear,
      ),
    );
  }

  if (primary && uniqueCues.length > 0) {
    if (primary.tuanTrung || primary.trietLo) {
      const ttAction =
        spine.lifeStage === 'mature'
          ? `Ở độ tuổi ${spine.nominalAge ?? 'hậu vận'}, dấu ấn ${palaceMarkLabel(primary)} tại ${palaceLabelShort(primary)} nhắc ưu tiên sự thư thái và bảo toàn chuẩn mực đã gây dựng.`
          : `Vì ${palaceLabelShort(primary)} có ${palaceMarkLabel(primary)} án ngữ, chia kế hoạch thành từng chặng có mốc nghiệm thu rõ giúp đi qua độ trễ ban đầu vững vàng hơn.`;
      practicalSentences.push(ttAction);
    } else if (primary.voChinhDieu || primary.majorStars.length === 0) {
      practicalSentences.push(
        `Với thế Vô Chính Diệu tại ${palaceLabelShort(primary)}, việc chọn đúng môi trường chuẩn mực và người đồng hành tin cậy đóng vai trò tạo điểm tựa thay vì tự gồng đơn độc.`,
      );
    }
  }

  const practicalImplicationVi = trimSentenceListToWordBudget(practicalSentences, 54);

  // Build 3 concrete, mechanism-specific, star-grounded, lifeStage-calibrated bullets!
  const bullets: string[] = [];

  // Bullet 1: Star/VCD Mechanism × LifeStage × Domain
  if (primary) {
    bullets.push(buildStarMechanismBullet(id, primary, spine.lifeStage));
  } else if (uniqueCues[1]) {
    bullets.push(trimClauseToWordBudget(uniqueCues[1], 28));
  }

  // Bullet 2: Pure Sát/Bại Phụ Tinh + Host-Paired Hóa Kỵ (NEVER stripped!) OR Flip Condition
  const tp =
    chapterEvidence?.tamPhuong &&
    primary &&
    chapterEvidence.tamPhuong.focusBranchIndex === primary.branchIndex
      ? chapterEvidence.tamPhuong
      : primary
        ? buildTamPhuongFromPalaces(primary, allPalaces, palaceAgeByBranch)
        : undefined;
  const frictionFactors = collectAxisFrictionFactors(primary, tp, spine);

  const firstFlip = tuviRules[0]?.flipConditionVi
    ? sanitizeConsumerProse(tuviRules[0].flipConditionVi)
        .replace(/^Điều kiện làm đổi lời luận:\s*/i, '')
        .split('; ngoài ra,')[0]
        ?.trim()
    : '';

  if (frictionFactors.length > 0) {
    const factorText = joinListVi(frictionFactors);
    const cluster = classifyStarCluster(primary);
    const satBullet = (() => {
      switch (id) {
        case 'ban-than':
          if (spine.lifeStage === 'youth') {
            return `Khi ${factorText} kích động tâm lý tranh thắng, tạm lùi một nhịp để kiểm chứng dữ kiện trước khi chốt quyết định quan trọng.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Với độ chín kinh nghiệm sẵn có, nhận diện sớm điểm ma sát ${factorText} bằng tâm thế điềm tĩnh và tránh tranh chấp không đáng có.`;
          }
          if (spine.lifeStage === 'consolidating') {
            return `Coi áp lực từ ${factorText} như bài kiểm tra kỷ luật cá nhân, lọc bỏ những cam kết gây nhiễu ngoài trục chính.`;
          }
          return cluster === 'sat-pha-liem-tham'
            ? `Đặt khoảng dừng ngắn khi gặp va đập từ ${factorText} để giữ quyền kiểm soát nhịp phản ứng thay vì hành động theo xung lực.`
            : `Tách rạch ròi giữa mục tiêu cần dồn sức và nhiễu cảm xúc đến từ ${factorText} để bảo toàn nội lực.`;
        case 'nghe':
          if (spine.lifeStage === 'youth') {
            return `Chủ động nhờ người đi trước phản biện và ghi rõ đầu việc từng chặng để giảm va vấp từ ${factorText}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Đặt rõ ranh giới tư vấn và trách nhiệm pháp lý khi hợp tác để tránh vướng mắc dây chuyền từ ${factorText}.`;
          }
          return cluster === 'tu-phu-vu-tuong'
            ? `Chuẩn hóa biên bản bàn giao và tiêu chí nghiệm thu nhằm khóa sớm ma sát phát sinh quanh ${factorText}.`
            : `Thống nhất phạm vi trách nhiệm rõ ràng với đồng sự để lực cản ${factorText} không kéo chệch tiến độ chuyên môn.`;
        case 'tai-dien':
          if (spine.lifeStage === 'youth') {
            return `Hạn chế vay mượn cảm tính và đối soát kỹ mọi khoản chi bất thường gắn với điểm nhạy ${factorText}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Rà soát chặt giấy tờ sở hữu điền sản và giữ tỷ trọng tiền mặt an toàn trước biến động từ ${factorText}.`;
          }
          return cluster === 'sat-pha-liem-tham'
            ? `Khóa trần giải ngân cho từng đợt đầu tư và dự phòng thanh khoản trước rung lắc đến từ ${factorText}.`
            : `Đọc kỹ điều khoản giao dịch và tách quỹ dự phòng riêng để đứng vững trước lực hao từ ${factorText}.`;
        case 'tinh-cam':
          if (spine.lifeStage === 'youth') {
            return `Giữ ranh giới cảm xúc lành mạnh và trao đổi thẳng thắn về kỳ vọng để tránh hiểu lầm tích tụ quanh ${factorText}.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Giữ nhịp trò chuyện nhẹ nhàng, lắng nghe sâu để hóa giải những khác biệt nhỏ gắn với ${factorText} trong sinh hoạt gia đình.`;
          }
          return `Gỡ nút thắt đối thoại ngay khi mới chớm bất đồng, không để áp lực bên ngoài hòa vào điểm nhạy ${factorText} trong đời sống chung.`;
        case 'theo-nam':
          if (spine.lifeStage === 'youth') {
            return `Chừa khoảng trống thời gian và sức học cho những tháng cao điểm khi ${factorText} kích hoạt trên trục hạn.`;
          }
          if (spine.lifeStage === 'mature') {
            return `Tinh giản các lịch trình dễ phát sinh va chạm và giữ nhịp sinh hoạt vững vàng quanh các mốc chịu tác động của ${factorText}.`;
          }
          return cluster === 'vcd'
            ? `Chuẩn bị phương án dự phòng rõ ràng cho biến số ngoại cảnh khi ${factorText} chạm trục hạn năm nay.`
            : `Phân kỳ nguồn lực thành từng bước ngắn và giữ quỹ đệm an toàn trước sức ép từ ${factorText} trong năm hạn.`;
      }
    })();
    bullets.push(ensureSentence(satBullet));
  } else if (firstFlip && firstFlip.length > 12 && !isIncompleteClauseCut(ensureSentence(firstFlip))) {
    const flipBullet = ensureSentence(`Theo dõi sát ngưỡng đổi chiều: ${lowerFirstVi(firstFlip)}`);
    if (countWordsVi(flipBullet) <= 32) {
      bullets.push(flipBullet);
    }
  } else if (primary && (primary.tuanTrung || primary.trietLo)) {
    bullets.push(
      spine.lifeStage === 'mature'
        ? `Với ${palaceMarkLabel(primary)} tại ${primary.palaceName}, duy trì nhịp làm việc điều độ và chọn lọc cam kết thật sự xứng đáng.`
        : `Phân kỳ mục tiêu trên trục ${primary.palaceName} thành từng chặng ngắn có mốc kiểm chứng để đi qua nhịp tiết chế của ${palaceMarkLabel(primary)}.`,
    );
  }

  // Bullet 3: Timing / Cross-Palace Thân / Bát Tự Đại Vận action — varied by lifeStage & domain!
  if (id === 'ban-than' && spine.thanPalace && spine.thanPalace.palaceName !== 'Mệnh') {
    bullets.push(
      spine.isPostThirty
        ? `Đặt trọng tâm đối chiếu thường xuyên lên cung Thân cư ${spine.thanPalace.palaceName} (${spine.thanPalace.branchVi}), vì đây là trục định hình chất lượng trung – hậu vận rõ nhất.`
        : `Nuôi dưỡng sớm nền tảng cho cung Thân cư ${spine.thanPalace.palaceName} (${spine.thanPalace.branchVi}) ngay trong chặng tạo nền hiện tại để bước chuyển sau tuổi 30 diễn ra mượt mà.`,
    );
  } else if (timing?.daiHanPalaceName && targetYear) {
    const dhName = timing.daiHanPalaceName;
    const baziDvTag = spine.activeBaziDaiVan?.labelVi ? ` song song khí Đại Vận ${spine.activeBaziDaiVan.labelVi}` : '';
    const timingBullet =
      id === 'ban-than'
        ? spine.lifeStage === 'mature'
          ? `Điều chỉnh lịch sống năm ${targetYear} hài hòa với nhịp Đại Vận cung ${dhName}, đặt sự thanh thản và độ bền tinh thần lên trên áp lực thành tích.`
          : `Cân chỉnh mục tiêu rèn luyện năm ${targetYear} khớp với nền Đại Vận cung ${dhName}, giữ vững trục bản thân trước biến động xung quanh.`
        : id === 'nghe'
          ? spine.lifeStage === 'mature'
            ? `Trong năm ${targetYear} trên nền Đại Vận cung ${dhName}, ưu tiên vị trí cố vấn, chuẩn hóa di sản nghề nghiệp và chuyển giao cho lớp kế cận.`
            : spine.lifeStage === 'youth'
              ? `Tận dụng năm ${targetYear} trên nền Đại Vận cung ${dhName} để tích lũy trải nghiệm thực chiến và tìm người thầy dẫn đường đúng chuyên môn.`
              : `Trên nền Đại Vận cung ${dhName} năm ${targetYear}, tập trung dứt điểm đầu việc nâng uy tín chuyên môn trước khi mở thêm nhánh mới.`
          : id === 'tai-dien'
            ? spine.lifeStage === 'mature'
              ? `Giữ cấu trúc tài sản gọn và minh bạch trong năm ${targetYear} theo khung Đại Vận cung ${dhName}, ưu tiên an toàn vốn hơn sinh lời nóng.`
              : `Điều phối dòng tiền và quyết định điền sản năm ${targetYear} trong ngưỡng an toàn của Đại Vận cung ${dhName}, tránh dàn trải vốn sang kênh thiếu kiểm chứng.`
            : id === 'tinh-cam'
              ? spine.lifeStage === 'mature'
                ? `Dành khoảng thời gian chất lượng cho gia đạo trong năm ${targetYear} khi Đại Vận vận hành qua cung ${dhName}, lấy sự lắng nghe làm điểm giữ hòa khí.`
                : `Chủ động cân bằng quỹ thời gian dành cho bạn đời trong năm ${targetYear} khi Đại Vận đang dồn trọng tâm sang cung ${dhName}.`
              : spine.lifeStage === 'youth'
                ? `Lấy năm ${targetYear} làm bước chuẩn bị nền tảng theo chủ đề Đại Vận cung ${dhName}${baziDvTag}, rèn kỹ năng lõi trước chặng chuyển vận kế tiếp.`
                : spine.lifeStage === 'mature'
                  ? `Đi theo nhịp khoan thai của Đại Vận cung ${dhName}${baziDvTag} trong năm ${targetYear}, ưu tiên hoàn tất việc trọng yếu và giữ sự an ổn dài hơi.`
                  : `Sắp xếp thứ tự ưu tiên năm ${targetYear} bám sát trục Đại Vận cung ${dhName}${baziDvTag}, hoàn tất cam kết lõi trước khi mở bước ngoặt mới.`;
    bullets.push(timingBullet);
  } else if (baziBlock && baziBlock.practicalShiftVi) {
    bullets.push(trimClauseToWordBudget(baziBlock.practicalShiftVi, 26));
  }

  // Fallback 3rd bullet grounded in chapter domain & lifeStage if < 3
  if (bullets.length < 3) {
    const fallbackBullet =
      id === 'ban-than'
        ? 'Định kỳ tự soi lại nhịp Mệnh – Thân để giữ sự thống nhất giữa năng lực cốt lõi và lựa chọn thực tế.'
        : id === 'nghe'
          ? 'Đặt chuẩn đo lường đầu ra cụ thể cho từng chặng công việc để uy tín nghề nghiệp tăng vững theo thực lực.'
          : id === 'tai-dien'
            ? 'Giữ tách bạch lớp tài sản phòng vệ với dòng vốn luân chuyển, kiểm tra thanh khoản trước mọi cam kết lớn.'
            : id === 'tinh-cam'
              ? 'Giữ nguyên tắc trao đổi thẳng thắn trên tinh thần tôn trọng và xử lý khác biệt ngay khi còn nhỏ.'
              : `Đối chiếu định kỳ mục tiêu năm ${targetYear ?? 'đang xét'} với nhịp Đại Vận để chủ động giữ thế cân bằng.`;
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
  readonly spine?: ChartNarrativeSpineV2 | undefined;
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
    spine: suppliedSpine,
  } = params;

  const domainId: CoreChapterDomain = id === 'tat-ach' ? 'ban-than' : id;

  const spine: ChartNarrativeSpineV2 =
    suppliedSpine ??
    buildChartNarrativeSpineV2({
      allPalaces,
      menhPalace: allPalaces.find((p) => p.isMenh || p.palaceName === 'Mệnh'),
      thanPalace,
      chartMeta,
      timing,
      annual,
      targetYear,
    });

  const chapterLedger = createClauseLedger();

  const tuviRules = sortRulesByPriority(
    packet.matchedRules.filter((r) => r.system === 'tuvi-nam-phai'),
    primaryPalaceNames,
  );
  const baziBlock = buildBaziBlockFromPacket(packet, domainId);

  // Keep provenance lean & clean (citations belong HERE, never cluttering body prose!)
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

  const { leadParagraphVi } = buildLeadParagraph({
    id: domainId,
    packet,
    palaces,
    primaryPalaceNames,
    tuviRules,
    baziBlock,
    silo,
    targetYear,
    lifeStage: spine.lifeStage,
    chapterLedger,
  });

  const baziWords = baziBlock
    ? countWordsVi(baziBlock.summaryVi) +
      (baziBlock.comparisonSummaryVi ? countWordsVi(baziBlock.comparisonSummaryVi) : 0) +
      countWordsVi(baziBlock.practicalShiftVi) +
      (baziBlock.dieuHauNoteVi && baziBlock.dieuHauNoteVi !== baziBlock.summaryVi
        ? countWordsVi(baziBlock.dieuHauNoteVi)
        : 0)
    : 0;
  const trimForLongBazi = baziWords > 135;

  const coreSectionRaw = buildCoreSection({
    id: domainId,
    palaces,
    allPalaces,
    thanPalace,
    spine,
    chartMeta,
    chapterEvidence,
    palaceAgeByBranch,
    tanBienBirthContext,
    targetYear,
    chapterLedger,
  });
  const coreSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...coreSectionRaw,
        bodyVi: trimSentenceListToWordBudget(
          coreSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
          domainId === 'ban-than' ? 112 : domainId === 'theo-nam' ? 86 : 92,
        ),
      }
    : coreSectionRaw;

  const interactionsSectionRaw = buildInteractionsSection({
    id: domainId,
    palaces,
    allPalaces,
    primaryPalaceNames,
    tuviRules,
    spine,
    chapterEvidence,
    palaceAgeByBranch,
    silo,
    toanThuNotesVi,
    chapterLedger,
  });
  const interactionsSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...interactionsSectionRaw,
        bodyVi: trimSentenceListToWordBudget(
          interactionsSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
          domainId === 'theo-nam' ? 88 : 92,
        ),
      }
    : interactionsSectionRaw;

  const timingSectionRaw = buildTimingSection({
    id: domainId,
    palaces,
    allPalaces,
    spine,
    annual,
    timing,
    palaceAgeByBranch,
    targetYear,
  });
  const timingSection: ChapterSubSectionV2 = trimForLongBazi
    ? {
        ...timingSectionRaw,
        bodyVi: trimSentenceListToWordBudget(
          timingSectionRaw.bodyVi.split(/(?<=[.!?])\s+/),
          domainId === 'theo-nam' ? 136 : 68,
        ),
      }
    : timingSectionRaw;

  const sections: readonly ChapterSubSectionV2[] = [
    coreSection,
    interactionsSection,
    timingSection,
  ];

  const { practicalImplicationVi, guidanceBulletsVi } = buildPracticalAndGuidance({
    id: domainId,
    palaces,
    allPalaces,
    tuviRules,
    baziBlock,
    silo,
    spine,
    targetYear,
    chapterEvidence,
    timing,
    palaceAgeByBranch,
    chapterLedger,
  });

  const hasStructuralFallback = palaces.length > 0 || silo !== 'nam-phai';
  const abstentionVi =
    tuviRules.length === 0 && !baziBlock && !hasStructuralFallback
      ? sanitizeConsumerProse(
          packet.uncertainty.abstentionReasonVi ??
            `Chưa đủ dữ kiện để tổng hợp ${titleVi} ở lá số này.`,
        )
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
// Public Composer API — Cultural-Only Tật Ách Chapter (~360–460 words)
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
  readonly spine?: ChartNarrativeSpineV2 | undefined;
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
    spine,
  } = params;

  const year = timing?.targetYear ?? annual?.targetYear ?? targetYear;
  const lifeStage = spine?.lifeStage ?? deriveLifeStage(timing?.nominalAge);
  const cleanScopeNote = sanitizeConsumerProse(culturalScopeNoteVi);

  const factual = sanitizeConsumerProse(
    describeHealthCulturalFacts(palace) ??
      'Cung Tật Ách được ghi nhận theo đúng vị trí trên lá số; hệ thống giữ nguyên ranh giới tham khảo văn hóa.',
  );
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
    ? ' Ở khía cạnh sắp xếp sinh hoạt hằng ngày, phần bên dưới kết hợp dữ kiện vị trí sao với gợi ý Điều Hậu theo mùa sinh để tham khảo nhịp nghỉ ngơi.'
    : ' Để giữ sự cân bằng đời sống hằng ngày, trọng tâm nằm ở việc quan sát nhịp làm việc, giấc ngủ và khoảng nghỉ hồi phục thực tế.';

  const leadParagraphVi = trimSentenceListToWordBudget(
    [`${factual}${markDetail}${siloNote}`, climateBridge],
    72,
  );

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
      const pureCat = filterPurePhuTinhLabels(tp.catTinhVi, 'cat').slice(0, 4);
      const pureSat = filterPurePhuTinhLabels(tp.satBaiTinhVi, 'sat').slice(0, 4);
      if (pureCat.length > 0 || pureSat.length > 0) {
        coreSentences.push(
          ensureSentence(
            `Các phụ tinh trên trục gồm ${[pureCat.length > 0 ? `nhóm cát tinh ${joinListVi(pureCat)}` : '', pureSat.length > 0 ? `nhóm sao tạo áp lực nhịp độ ${joinListVi(pureSat)}` : ''].filter(Boolean).join(' song hành với ')}, chỉ dùng làm dữ kiện cấu trúc văn hóa`,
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
    bodyVi: trimSentenceListToWordBudget(coreSentences, 68),
  };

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
      'Gợi ý Điều Hậu ngũ hành mang ý nghĩa cân bằng khí hậu môi trường sống và phân bổ giờ giấc làm việc – nghỉ ngơi, hoàn toàn tách biệt với lĩnh vực y tế.',
    );
    if (dieuHau.primaryStemsVi.length > 0) {
      rhythmHighlights.push(
        `Điều Hậu tham khảo: ưu tiên khí ${joinListVi(dieuHau.primaryStemsVi.slice(0, 3))} để giữ nhịp cân bằng.`,
      );
    }
  } else {
    rhythmSentences.push(
      'Nguyên tắc nền tảng vẫn là duy trì giờ ngủ đều, xen kẽ vận động nhẹ và chủ động giảm tải khi lịch công việc dày đặc.',
    );
  }
  if (rhythmHighlights.length < 2) {
    rhythmHighlights.push('Ranh giới nghiêm ngặt: chỉ tham khảo nhịp sống văn hóa, không suy diễn thể trạng.');
  }

  const climateSection: ChapterSubSectionV2 = {
    id: 'tat-ach-climate',
    kind: 'interactions',
    headingVi: 'Cân bằng ngũ hành mùa sinh & Nhịp Điều Hậu',
    bodyVi: trimSentenceListToWordBudget(rhythmSentences, 64),
    highlightsVi: rhythmHighlights.slice(0, 2),
  };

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
      `Theo nhịp Đại Vận và Lưu Niên${year ? ` năm ${year}` : ''}, việc chủ động điều chỉnh cường độ làm việc và duy trì thời gian nghỉ hồi phục đóng vai trò nền tảng để giữ nhịp sống bền bỉ.`,
    );
  }

  const timingSection: ChapterSubSectionV2 = {
    id: 'tat-ach-timing',
    kind: 'timing',
    headingVi: year ? `Nhịp Đại Vận & Lưu Niên điều tiết năm ${year}` : 'Nhịp Đại Vận & Lưu Niên điều tiết',
    bodyVi: trimSentenceListToWordBudget(timingSentences, 58),
  };

  const sections: readonly ChapterSubSectionV2[] = [coreSection, climateSection, timingSection];

  const cleanDieuHauSummary = dieuHau
    ? trimClauseToWordBudget(
        dieuHau.primaryStemsVi.length > 0
          ? `Xét riêng về nhịp sinh hoạt theo khí hậu ngũ hành, hệ Điều Hậu gợi ưu tiên yếu tố ${joinListVi(dieuHau.primaryStemsVi.slice(0, 3))} để giữ cân bằng giữa cường độ làm việc và khoảng nghỉ tái tạo.`
          : sanitizeConsumerProse(dieuHau.summaryVi),
        48,
      )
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

  const practicalImplicationVi = lifeStage === 'mature'
    ? 'Ở giai đoạn hậu vận, ưu tiên giữ nhịp sinh hoạt thư thái, giấc ngủ sâu và vận động vừa sức; mọi vấn đề thể chất cần trao đổi trực tiếp với cơ sở chuyên môn y tế thay vì tra cứu qua lá số.'
    : 'Ưu tiên duy trì lịch sinh hoạt điều độ, cân bằng giữa cường độ làm việc và thời gian hồi phục; mọi vấn đề thể chất cần trao đổi trực tiếp với cơ sở chuyên môn y tế thay vì tra cứu qua lá số.';

  const guidanceBulletsVi: readonly string[] = [
    lifeStage === 'mature'
      ? 'Giữ khung giờ ngủ nghỉ đều đặn, ưu tiên vận động nhẹ bền bỉ và tránh dồn việc căng thẳng vào cuối ngày.'
      : 'Giữ khung giờ ngủ nghỉ cố định và tách rõ khoảng phục hồi giữa các đợt làm việc cường độ cao.',
    season
      ? `Điều chỉnh nhịp sinh hoạt và không gian sống hài hòa với tiết khí mùa sinh ${season}.`
      : 'Theo dõi mức chịu tải thực tế theo từng tuần để kịp thời hạ nhịp trước khi quá sức.',
    'Mọi nhu cầu kiểm tra hay chăm sóc thể chất luôn trao đổi trực tiếp với đội ngũ chuyên môn y tế.',
  ];

  const wordCount = computeChapterWordCount({
    leadParagraphVi,
    sections,
    baziBlock,
    practicalImplicationVi,
    guidanceBulletsVi,
    culturalScopeNoteVi: cleanScopeNote,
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
    culturalScopeNoteVi: cleanScopeNote,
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
